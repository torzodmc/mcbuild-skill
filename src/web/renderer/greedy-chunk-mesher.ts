import {
  BlockState as DeepslateBlockState,
  SpecialRenderers,
  type BlockDefinition,
  type Identifier,
  type Resources,
} from 'deepslate';
import type { CanonicalBlockState, Vec3, VoxelVolume } from '../../core/types.ts';
import { isAirName } from '../../core/voxel-grid.ts';
import type { MeshBuildProgress, StreamingMeshJob } from './fast-chunk-mesher.ts';
import { MATERIAL_WATER, type VoxelLightingSampler } from './voxel-lighting.ts';

/**
 * Interleaved compact WebGL 2 vertex format: 44 bytes (11 uint32 slots) per vertex!
 *   offset  0: pos       (3 x float32  = 12 B)
 *   offset 12: uv        (2 x float32  =  8 B)  (either direct atlas UV or 0..W, 0..H tile coord)
 *   offset 20: uvLimit   (4 x uint16N  =  8 B)  (sprite bounds inside atlas, 1/65535 precision)
 *   offset 28: colorTile (4 x uint8N   =  4 B)  (RGB tint + W: 255 if greedy tiled, 0 if raw UV)
 *   offset 32: normMat   (4 x int8N    =  4 B)  (XYZ normal + W: materialCode * 16)
 *   offset 36: lightSky  (4 x uint8N   =  4 B)  (RGB blockLight + A: skyLight)
 *   offset 40: aoMisc    (4 x uint8N   =  4 B)  (R: corner AO, GBA: reserved)
 */
export const PACKED_VERTEX_STRIDE = 44;
const FLOATS_PER_LOCAL_VERT = 15; // pos3, col3, uv2, uvLim4, norm3

export interface WebGL2ChunkBucket {
  readonly transparent: boolean;
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
  readonly quadCount: number;
  readonly vao: WebGLVertexArrayObject;
  readonly vbo: WebGLBuffer;
  readonly ibo: WebGLBuffer;
}

export interface GreedyMeshStats {
  totalQuads: number;
  greedyMergedFaces: number;
  individualQuads: number;
  chunks: number;
}

interface SimpleFaceProto {
  // Single full 1x1 face extracted from deepslate with verified exact UV orientation
  readonly uMin: number;
  readonly vMin: number;
  readonly uMax: number;
  readonly vMax: number;
  readonly colR: number;
  readonly colG: number;
  readonly colB: number;
  readonly flipU: boolean;
  readonly flipV: boolean;
  readonly swapUV: boolean;
}

interface PaletteRenderMeta {
  readonly isAir: boolean;
  readonly opaque: boolean;
  readonly semiTransparent: boolean;
  readonly selfCulling: boolean;
  readonly waterlogged: boolean;
  readonly dsState: DeepslateBlockState | null;
  readonly id: Identifier | null;
  readonly props: Record<string, string>;
  readonly def: BlockDefinition | null;
  readonly simpleFaces: Array<SimpleFaceProto | null> | null; // 6 dirs: +Y,-Y,-X,+X,-Z,+Z
}

// 6 face directions matching cullMask bits: 0:+Y, 1:-Y, 2:-X, 3:+X, 4:-Z, 5:+Z
interface FaceAxisDef {
  readonly normal: [number, number, number];
  readonly dAxis: 0 | 1 | 2; // slice axis
  readonly uAxis: 0 | 1 | 2; // width axis
  readonly vAxis: 0 | 1 | 2; // height axis
  readonly sliceOffset: number; // 1 for positive face, 0 for negative face
}

export const FACE_AXIS_DEFS: FaceAxisDef[] = [
  { normal: [0, 1, 0], dAxis: 1, uAxis: 0, vAxis: 2, sliceOffset: 1 }, // 0: +Y (up)
  { normal: [0, -1, 0], dAxis: 1, uAxis: 0, vAxis: 2, sliceOffset: 0 }, // 1: -Y (down)
  { normal: [-1, 0, 0], dAxis: 0, uAxis: 2, vAxis: 1, sliceOffset: 0 }, // 2: -X (west)
  { normal: [1, 0, 0], dAxis: 0, uAxis: 2, vAxis: 1, sliceOffset: 1 }, // 3: +X (east)
  { normal: [0, 0, -1], dAxis: 2, uAxis: 0, vAxis: 1, sliceOffset: 0 }, // 4: -Z (north)
  { normal: [0, 0, 1], dAxis: 2, uAxis: 0, vAxis: 1, sliceOffset: 1 }, // 5: +Z (south)
];

/**
 * Pure 2D greedy rectangle merger (unit-tested independently of WebGL!).
 * Merges equal non-zero keys in a 16x16 slice mask into maximal axis-aligned rectangles.
 */
export function mergeGreedySlice16(
  mask: Int32Array,
  outRects: number[]
): number {
  outRects.length = 0;
  let count = 0;
  for (let v = 0; v < 16; v++) {
    let u = 0;
    while (u < 16) {
      const key = mask[v * 16 + u];
      if (key === 0) {
        u++;
        continue;
      }
      // Expand width along u
      let w = 1;
      while (u + w < 16 && mask[v * 16 + u + w] === key) {
        w++;
      }
      // Expand height along v
      let h = 1;
      outer: while (v + h < 16) {
        const rowOff = (v + h) * 16 + u;
        for (let k = 0; k < w; k++) {
          if (mask[rowOff + k] !== key) break outer;
        }
        h++;
      }
      outRects.push(u, v, w, h, key);
      count++;
      // Clear merged region
      for (let dv = 0; dv < h; dv++) {
        const rowOff = (v + dv) * 16 + u;
        for (let du = 0; du < w; du++) {
          mask[rowOff + du] = 0;
        }
      }
      u += w;
    }
  }
  return count;
}

class PackedChunkWriter {
  quadCount = 0;
  minX = Infinity;
  minY = Infinity;
  minZ = Infinity;
  maxX = -Infinity;
  maxY = -Infinity;
  maxZ = -Infinity;

  private capQuads: number;
  private buf: ArrayBuffer;
  private f32: Float32Array;
  private u16: Uint16Array;
  private u8: Uint8Array;
  private i8: Int8Array;

  constructor(initialQuads = 256) {
    this.capQuads = initialQuads;
    this.buf = new ArrayBuffer(initialQuads * 4 * PACKED_VERTEX_STRIDE);
    this.f32 = new Float32Array(this.buf);
    this.u16 = new Uint16Array(this.buf);
    this.u8 = new Uint8Array(this.buf);
    this.i8 = new Int8Array(this.buf);
  }

  ensureCapacity(extraQuads: number): void {
    const needed = this.quadCount + extraQuads;
    if (needed <= this.capQuads) return;
    let nextCap = this.capQuads;
    while (nextCap < needed) nextCap *= 2;
    this.capQuads = nextCap;
    const nextBuf = new ArrayBuffer(nextCap * 4 * PACKED_VERTEX_STRIDE);
    new Uint8Array(nextBuf).set(
      new Uint8Array(this.buf, 0, this.quadCount * 4 * PACKED_VERTEX_STRIDE)
    );
    this.buf = nextBuf;
    this.f32 = new Float32Array(nextBuf);
    this.u16 = new Uint16Array(nextBuf);
    this.u8 = new Uint8Array(nextBuf);
    this.i8 = new Int8Array(nextBuf);
  }

  expandBounds(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    if (x0 < this.minX) this.minX = x0;
    if (y0 < this.minY) this.minY = y0;
    if (z0 < this.minZ) this.minZ = z0;
    if (x1 > this.maxX) this.maxX = x1;
    if (y1 > this.maxY) this.maxY = y1;
    if (z1 > this.maxZ) this.maxZ = z1;
  }

  writeVertex(
    vIndex: number,
    vx: number,
    vy: number,
    vz: number,
    uvX: number,
    uvY: number,
    lim0: number,
    lim1: number,
    lim2: number,
    lim3: number,
    colR: number,
    colG: number,
    colB: number,
    tiled: boolean,
    nx: number,
    ny: number,
    nz: number,
    matCode: number,
    blR: number,
    blG: number,
    blB: number,
    sky: number,
    ao: number
  ): void {
    const bOff = vIndex * PACKED_VERTEX_STRIDE;
    const fOff = bOff >> 2;
    const sOff = bOff >> 1;

    this.f32[fOff] = vx;
    this.f32[fOff + 1] = vy;
    this.f32[fOff + 2] = vz;
    this.f32[fOff + 3] = uvX;
    this.f32[fOff + 4] = uvY;

    this.u16[sOff + 10] = Math.max(0, Math.min(65535, Math.round(lim0 * 65535)));
    this.u16[sOff + 11] = Math.max(0, Math.min(65535, Math.round(lim1 * 65535)));
    this.u16[sOff + 12] = Math.max(0, Math.min(65535, Math.round(lim2 * 65535)));
    this.u16[sOff + 13] = Math.max(0, Math.min(65535, Math.round(lim3 * 65535)));

    this.u8[bOff + 28] = Math.max(0, Math.min(255, Math.round(colR * 255)));
    this.u8[bOff + 29] = Math.max(0, Math.min(255, Math.round(colG * 255)));
    this.u8[bOff + 30] = Math.max(0, Math.min(255, Math.round(colB * 255)));
    this.u8[bOff + 31] = tiled ? 255 : 0;

    this.i8[bOff + 32] = Math.max(-127, Math.min(127, Math.round(nx * 127)));
    this.i8[bOff + 33] = Math.max(-127, Math.min(127, Math.round(ny * 127)));
    this.i8[bOff + 34] = Math.max(-127, Math.min(127, Math.round(nz * 127)));
    this.i8[bOff + 35] = Math.max(0, Math.min(127, matCode * 16));

    this.u8[bOff + 36] = Math.max(0, Math.min(255, Math.round(blR * 255)));
    this.u8[bOff + 37] = Math.max(0, Math.min(255, Math.round(blG * 255)));
    this.u8[bOff + 38] = Math.max(0, Math.min(255, Math.round(blB * 255)));
    this.u8[bOff + 39] = Math.max(0, Math.min(255, Math.round(sky * 255)));

    this.u8[bOff + 40] = Math.max(0, Math.min(255, Math.round(ao * 255)));
    this.u8[bOff + 41] = 0;
    this.u8[bOff + 42] = 0;
    this.u8[bOff + 43] = 0;
  }

  upload(gl: WebGL2RenderingContext, transparent: boolean): WebGL2ChunkBucket {
    const q = this.quadCount;
    const vao = gl.createVertexArray()!;
    const vbo = gl.createBuffer()!;
    const ibo = gl.createBuffer()!;

    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Uint8Array(this.buf, 0, q * 4 * PACKED_VERTEX_STRIDE),
      gl.STATIC_DRAW
    );

    // Fixed attribute locations matching GLSL 300 es layout(location = ...)
    // 0: aPos (3 float), 1: aUv (2 float), 2: aUvLimit (4 ushortN),
    // 3: aColorTile (4 ubyteN), 4: aNormMat (4 byteN), 5: aLightSky (4 ubyteN), 6: aAoMisc (4 ubyteN)
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, PACKED_VERTEX_STRIDE, 0);

    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, PACKED_VERTEX_STRIDE, 12);

    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.UNSIGNED_SHORT, true, PACKED_VERTEX_STRIDE, 20);

    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, PACKED_VERTEX_STRIDE, 28);

    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 4, gl.BYTE, true, PACKED_VERTEX_STRIDE, 32);

    gl.enableVertexAttribArray(5);
    gl.vertexAttribPointer(5, 4, gl.UNSIGNED_BYTE, true, PACKED_VERTEX_STRIDE, 36);

    gl.enableVertexAttribArray(6);
    gl.vertexAttribPointer(6, 4, gl.UNSIGNED_BYTE, true, PACKED_VERTEX_STRIDE, 40);

    // Native WebGL 2 32-bit indices (supports unlimited quads per chunk without splitting!)
    const indices = new Uint32Array(q * 6);
    for (let i = 0; i < q; i++) {
      const v = i * 4;
      const o = i * 6;
      indices[o] = v;
      indices[o + 1] = v + 1;
      indices[o + 2] = v + 2;
      indices[o + 3] = v;
      indices[o + 4] = v + 2;
      indices[o + 5] = v + 3;
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    gl.bindVertexArray(null);

    return {
      transparent,
      minX: this.minX,
      minY: this.minY,
      minZ: this.minZ,
      maxX: this.maxX,
      maxY: this.maxY,
      maxZ: this.maxZ,
      quadCount: q,
      vao,
      vbo,
      ibo,
    };
  }

  reset(): void {
    this.quadCount = 0;
    this.minX = Infinity;
    this.minY = Infinity;
    this.minZ = Infinity;
    this.maxX = -Infinity;
    this.maxY = -Infinity;
    this.maxZ = -Infinity;
  }
}

export function disposeWebGL2ChunkBucket(gl: WebGL2RenderingContext, b: WebGL2ChunkBucket): void {
  gl.deleteVertexArray(b.vao);
  gl.deleteBuffer(b.vbo);
  gl.deleteBuffer(b.ibo);
}

/**
 * Inspects a block's unculled deepslate mesh to check whether each of its 6 cardinal faces
 * is a clean single 1x1 full-cube quad eligible for 2D greedy merging (with exact UV orientation).
 */
function extractSimpleCubeFaces(
  def: BlockDefinition | null,
  dsState: DeepslateBlockState,
  id: Identifier,
  props: Record<string, string>,
  resources: Resources
): Array<SimpleFaceProto | null> | null {
  if (!def) return null;
  const zeroCull = { up: false, down: false, west: false, east: false, north: false, south: false };
  try {
    const spec = SpecialRenderers.getBlockMesh(dsState, undefined, resources, zeroCull);
    if (!spec.isEmpty()) return null;
    const mesh = def.getMesh(id, props, resources, resources, zeroCull);
    if (mesh.quads.length === 0 || mesh.quads.length > 12) return null;

    // Group quads by cardinal face direction; any direction with EXACTLY 1 full 1x1 quad
    // (including grass_block's top +Y lawn face!) is eligible for 2D greedy merging!
    const counts = [0, 0, 0, 0, 0, 0];
    const quadByDir: Array<(typeof mesh.quads)[number] | null> = [null, null, null, null, null, null];
    for (const q of mesh.quads) {
      const n = q.normal().components();
      let dirIdx = -1;
      if (n[1] > 0.99) dirIdx = 0;
      else if (n[1] < -0.99) dirIdx = 1;
      else if (n[0] < -0.99) dirIdx = 2;
      else if (n[0] > 0.99) dirIdx = 3;
      else if (n[2] < -0.99) dirIdx = 4;
      else if (n[2] > 0.99) dirIdx = 5;
      if (dirIdx < 0) return null;
      counts[dirIdx]++;
      quadByDir[dirIdx] = q;
    }

    const faces: Array<SimpleFaceProto | null> = [null, null, null, null, null, null];
    const eps = 0.002;
    let validCount = 0;
    for (let dirIdx = 0; dirIdx < 6; dirIdx++) {
      if (counts[dirIdx] !== 1) continue;
      const q = quadByDir[dirIdx]!;
      const axis = FACE_AXIS_DEFS[dirIdx];
      const verts = q.vertices();
      let minU = Infinity;
      let maxU = -Infinity;
      let minV = Infinity;
      let maxV = -Infinity;
      let fits = true;
      for (const v of verts) {
        const p = v.pos.components();
        if (Math.abs(p[axis.dAxis] - axis.sliceOffset) > eps) {
          fits = false;
          break;
        }
        if (p[axis.uAxis] < minU) minU = p[axis.uAxis];
        if (p[axis.uAxis] > maxU) maxU = p[axis.uAxis];
        if (p[axis.vAxis] < minV) minV = p[axis.vAxis];
        if (p[axis.vAxis] > maxV) maxV = p[axis.vAxis];
      }
      if (!fits || minU > eps || maxU < 1 - eps || minV > eps || maxV < 1 - eps) continue;

      const lim = verts[0].textureLimit;
      if (!lim) continue;
      const uSpan = Math.max(1e-7, lim[2] - lim[0]);
      const vSpan = Math.max(1e-7, lim[3] - lim[1]);
      const vc = verts[0].color ?? [1, 1, 1];

      let c00: [number, number] | null = null;
      let c10: [number, number] | null = null;
      let c01: [number, number] | null = null;
      for (const v of verts) {
        const p = v.pos.components();
        const t = v.texture;
        if (!t) {
          c00 = null;
          break;
        }
        const ns = (t[0] - lim[0]) / uSpan;
        const nt = (t[1] - lim[1]) / vSpan;
        const pu = p[axis.uAxis] > 0.5 ? 1 : 0;
        const pv = p[axis.vAxis] > 0.5 ? 1 : 0;
        if (pu === 0 && pv === 0) c00 = [ns, nt];
        else if (pu === 1 && pv === 0) c10 = [ns, nt];
        else if (pu === 0 && pv === 1) c01 = [ns, nt];
      }
      if (!c00 || !c10 || !c01) continue;

      const dsU = c10[0] - c00[0];
      const dtU = c10[1] - c00[1];
      const dsV = c01[0] - c00[0];
      const dtV = c01[1] - c00[1];
      const swapUV = Math.abs(dtU) > Math.abs(dsU);
      const uDelta = swapUV ? dtU : dsU;
      const vDelta = swapUV ? dsV : dtV;
      if (Math.abs(Math.abs(uDelta) - 1) > 0.05 || Math.abs(Math.abs(vDelta) - 1) > 0.05) {
        continue;
      }

      faces[dirIdx] = {
        uMin: lim[0],
        vMin: lim[1],
        uMax: lim[2],
        vMax: lim[3],
        colR: vc[0],
        colG: vc[1],
        colB: vc[2],
        flipU: uDelta < 0,
        flipV: vDelta < 0,
        swapUV,
      };
      validCount++;
    }
    return validCount > 0 ? faces : null;
  } catch {
    return null;
  }
}

export interface WebGL2StreamingParams {
  gl: WebGL2RenderingContext;
  volume: VoxelVolume;
  resources: Resources;
  sampler: VoxelLightingSampler;
  minY: number;
  maxY: number;
  visibleBox: { from: Vec3; to: Vec3 } | null;
  onBucketsBatch: (
    newBuckets: WebGL2ChunkBucket[],
    hasWater: boolean,
    isFinal: boolean,
    stats: GreedyMeshStats
  ) => void;
  onProgress?: (progress: MeshBuildProgress) => void;
}

/**
 * WebGL 2 "Sodium-style" Streaming Greedy Chunk Mesher:
 * - 2D Greedy Meshes all uniform-light full-cube opaque faces (cuts walls/floors/lawns/courtyards 5x-20x!)
 * - Preserves 100% exact Minecraft corner AO gradients on edges + exact vanilla UV orientation
 * - Uses memoized (paletteIndex, 6-bit cullMask) cache for stairs/slabs/flowers/doors/water
 * - Uploads 1 interleaved 44-byte packed VBO + 1 VAO + native 32-bit indices per chunk
 */
export function startWebGL2GreedyMesh(params: WebGL2StreamingParams): StreamingMeshJob {
  const { gl, volume, resources, sampler, minY, maxY, visibleBox, onBucketsBatch, onProgress } =
    params;

  let cancelled = false;
  let rafHandle: number | null = null;

  const box = visibleBox
    ? {
        minX: Math.min(visibleBox.from[0], visibleBox.to[0]),
        minY: Math.max(minY, Math.min(visibleBox.from[1], visibleBox.to[1])),
        minZ: Math.min(visibleBox.from[2], visibleBox.to[2]),
        maxX: Math.max(visibleBox.from[0], visibleBox.to[0]),
        maxY: Math.min(maxY, Math.max(visibleBox.from[1], visibleBox.to[1])),
        maxZ: Math.max(visibleBox.from[2], visibleBox.to[2]),
      }
    : null;

  const inVisible = (x: number, y: number, z: number): boolean => {
    if (y < minY || y > maxY) return false;
    if (!box) return true;
    return (
      x >= box.minX &&
      x <= box.maxX &&
      y >= box.minY &&
      y <= box.maxY &&
      z >= box.minZ &&
      z <= box.maxZ
    );
  };

  // 1. Pre-cache per-palette metadata & simple-cube greedy prototypes once!
  const palLen = volume.palette.length;
  const palCache = new Array<PaletteRenderMeta>(palLen);
  for (let i = 0; i < palLen; i++) {
    const st = volume.palette[i];
    if (!st || isAirName(st.name)) {
      palCache[i] = {
        isAir: true,
        opaque: false,
        semiTransparent: false,
        selfCulling: false,
        waterlogged: false,
        dsState: null,
        id: null,
        props: {},
        def: null,
        simpleFaces: null,
      };
      continue;
    }
    const dsState = new DeepslateBlockState(st.name, st.properties);
    const id = dsState.getName();
    const flags = resources.getBlockFlags(id) ?? {};
    const defaultProps = resources.getDefaultBlockProperties(id) ?? {};
    const mergedProps: Record<string, string> = { ...defaultProps, ...dsState.getProperties() };
    const def = resources.getBlockDefinition(id);
    const opaque = Boolean(flags.opaque);
    const semiTransparent = Boolean(flags.semi_transparent);
    const simpleFaces =
      opaque && !semiTransparent
        ? extractSimpleCubeFaces(def, dsState, id, mergedProps, resources)
        : null;

    palCache[i] = {
      isAir: false,
      opaque,
      semiTransparent,
      selfCulling: Boolean(flags.self_culling),
      waterlogged: dsState.isWaterlogged(),
      dsState,
      id,
      props: mergedProps,
      def,
      simpleFaces,
    };
  }

  // 2. Group surface-exposed blocks by 16x16x16 chunk
  const chunkBuckets = new Map<number, { cx: number; cy: number; cz: number; coords: number[] }>();
  const packChunkKey = (cx: number, cy: number, cz: number): number =>
    (cy << 14) | (cz << 7) | cx;

  const isOpaqueNeighbor = (x: number, y: number, z: number): boolean => {
    if (!volume.inBounds(x, y, z) || !inVisible(x, y, z)) return false;
    const pIdx = volume.getPaletteIndex(x, y, z);
    return pIdx > 0 && palCache[pIdx].opaque;
  };

  let visibleBlocks = 0;
  const collectBlock = (x: number, y: number, z: number) => {
    if (!inVisible(x, y, z)) return;
    const pIdx = volume.getPaletteIndex(x, y, z);
    if (pIdx <= 0) return;
    const entry = palCache[pIdx];
    if (entry.isAir) return;
    if (
      entry.opaque &&
      isOpaqueNeighbor(x + 1, y, z) &&
      isOpaqueNeighbor(x - 1, y, z) &&
      isOpaqueNeighbor(x, y + 1, z) &&
      isOpaqueNeighbor(x, y - 1, z) &&
      isOpaqueNeighbor(x, y, z + 1) &&
      isOpaqueNeighbor(x, y, z - 1)
    ) {
      return;
    }
    const cx = x >> 4;
    const cy = y >> 4;
    const cz = z >> 4;
    const ck = packChunkKey(cx, cy, cz);
    let bucket = chunkBuckets.get(ck);
    if (!bucket) {
      bucket = { cx, cy, cz, coords: [] };
      chunkBuckets.set(ck, bucket);
    }
    bucket.coords.push(x, y, z, pIdx);
    visibleBlocks++;
  };

  const maybeBoxIter = volume as VoxelVolume & {
    forEachNonAirInBox?: (
      min: Vec3,
      max: Vec3,
      cb: (x: number, y: number, z: number, st: CanonicalBlockState, idx: number) => void
    ) => void;
  };
  if (box && typeof maybeBoxIter.forEachNonAirInBox === 'function') {
    maybeBoxIter.forEachNonAirInBox(
      [box.minX, box.minY, box.minZ],
      [box.maxX, box.maxY, box.maxZ],
      collectBlock
    );
  } else {
    volume.forEachNonAir(collectBlock);
  }

  const chunkList = Array.from(chunkBuckets.values());
  const totalChunks = chunkList.length;

  // Memoize non-greedy complex models by (paletteIndex << 6 | cullMask)
  const localQuadCache = new Map<number, Float32Array | null>();
  const getLocalQuads = (pIdx: number, cullMask: number): Float32Array | null => {
    const key = (pIdx << 6) | cullMask;
    const cached = localQuadCache.get(key);
    if (cached !== undefined) return cached;

    const entry = palCache[pIdx];
    if (!entry.dsState || !entry.id) {
      localQuadCache.set(key, null);
      return null;
    }
    const cull = {
      up: (cullMask & 1) !== 0,
      down: (cullMask & 2) !== 0,
      west: (cullMask & 4) !== 0,
      east: (cullMask & 8) !== 0,
      north: (cullMask & 16) !== 0,
      south: (cullMask & 32) !== 0,
    };
    try {
      const defMesh = entry.def
        ? entry.def.getMesh(entry.id, entry.props, resources, resources, cull)
        : null;
      const specMesh = SpecialRenderers.getBlockMesh(entry.dsState, undefined, resources, cull);
      const q1 = defMesh ? defMesh.quads : [];
      const q2 = specMesh.quads;
      const totalQ = q1.length + q2.length;
      if (totalQ === 0) {
        localQuadCache.set(key, null);
        return null;
      }
      const out = new Float32Array(totalQ * 4 * FLOATS_PER_LOCAL_VERT);
      let o = 0;
      const writeQuads = (quads: typeof q1) => {
        for (let qi = 0; qi < quads.length; qi++) {
          const q = quads[qi];
          const n = q.normal().components();
          const verts = q.vertices();
          for (let vi = 0; vi < 4; vi++) {
            const v = verts[vi];
            const vp = v.pos.components();
            const vc = v.color;
            const vt = v.texture;
            const vl = v.textureLimit;
            out[o++] = vp[0];
            out[o++] = vp[1];
            out[o++] = vp[2];
            out[o++] = vc ? vc[0] : 1;
            out[o++] = vc ? vc[1] : 1;
            out[o++] = vc ? vc[2] : 1;
            out[o++] = vt ? vt[0] : 0;
            out[o++] = vt ? vt[1] : 0;
            out[o++] = vl ? vl[0] : 0;
            out[o++] = vl ? vl[1] : 0;
            out[o++] = vl ? vl[2] : 1;
            out[o++] = vl ? vl[3] : 1;
            out[o++] = n[0];
            out[o++] = n[1];
            out[o++] = n[2];
          }
        }
      };
      if (q1.length > 0) writeQuads(q1);
      if (q2.length > 0) writeQuads(q2);
      localQuadCache.set(key, out);
      return out;
    } catch {
      localQuadCache.set(key, null);
      return null;
    }
  };

  const shouldCullFace = (
    entry: PaletteRenderMeta,
    pIdx: number,
    nx: number,
    ny: number,
    nz: number,
    isUp: boolean
  ): boolean => {
    if (!volume.inBounds(nx, ny, nz) || !inVisible(nx, ny, nz)) return false;
    const nIdx = volume.getPaletteIndex(nx, ny, nz);
    if (nIdx <= 0) return false;
    const nb = palCache[nIdx];
    if (nIdx === pIdx && nb.selfCulling) return true;
    if (nb.opaque) return !(isUp && entry.waterlogged);
    return entry.waterlogged && nb.waterlogged;
  };

  const opaqueWriter = new PackedChunkWriter(512);
  const transWriter = new PackedChunkWriter(128);

  // Reusable per-chunk scratch buffers for 6 directions * 16 slices * 16x16 cells
  // Greedy key table maps compact integer ID -> face state tuple for merging
  const sliceMasks: Int32Array[] = [];
  for (let i = 0; i < 6 * 16; i++) sliceMasks.push(new Int32Array(256));
  const sliceDirty = new Uint8Array(6 * 16);
  const keyLookup = new Map<string, number>();
  const keyTable: Array<{
    pIdx: number;
    mat: number;
    blR: number;
    blG: number;
    blB: number;
    sky: number;
    ao: number;
  }> = [];
  const mergedRects: number[] = [];

  const getGreedyKey = (
    pIdx: number,
    mat: number,
    blR: number,
    blG: number,
    blB: number,
    sky: number,
    ao: number
  ): number => {
    const qR = Math.round(blR * 15);
    const qG = Math.round(blG * 15);
    const qB = Math.round(blB * 15);
    const qSky = Math.round(sky * 15);
    const qAo = Math.round(ao * 10);
    const sig = `${pIdx}|${mat}|${qR}|${qG}|${qB}|${qSky}|${qAo}`;
    let id = keyLookup.get(sig);
    if (id === undefined) {
      id = keyTable.length + 1;
      keyLookup.set(sig, id);
      keyTable.push({
        pIdx,
        mat,
        blR: qR / 15,
        blG: qG / 15,
        blB: qB / 15,
        sky: qSky / 15,
        ao,
      });
    }
    return id;
  };

  let chunkCursor = 0;
  let foundWater = false;
  const stats: GreedyMeshStats = {
    totalQuads: 0,
    greedyMergedFaces: 0,
    individualQuads: 0,
    chunks: 0,
  };

  const emitGreedyQuad = (
    writer: PackedChunkWriter,
    dirIdx: number,
    baseX: number,
    baseY: number,
    baseZ: number,
    sliceIdx: number,
    u0: number,
    v0: number,
    w: number,
    h: number,
    proto: SimpleFaceProto,
    mat: number,
    blR: number,
    blG: number,
    blB: number,
    sky: number,
    ao: number
  ) => {
    const axis = FACE_AXIS_DEFS[dirIdx];
    const [nx, ny, nz] = axis.normal;
    const base = [baseX, baseY, baseZ];

    // Compute 4 world corners in CCW winding matching outward face normal
    const corner = (du: number, dv: number): [number, number, number] => {
      const p: [number, number, number] = [base[0], base[1], base[2]];
      p[axis.dAxis] += sliceIdx + axis.sliceOffset;
      p[axis.uAxis] += u0 + du;
      p[axis.vAxis] += v0 + dv;
      return p;
    };

    const p00 = corner(0, 0);
    const p10 = corner(w, 0);
    const p11 = corner(w, h);
    const p01 = corner(0, h);

    // Verify CCW winding against outward normal via cross((p10-p00), (p01-p00)) . normal
    const e1x = p10[0] - p00[0];
    const e1y = p10[1] - p00[1];
    const e1z = p10[2] - p00[2];
    const e2x = p01[0] - p00[0];
    const e2y = p01[1] - p00[1];
    const e2z = p01[2] - p00[2];
    const cx = e1y * e2z - e1z * e2y;
    const cy = e1z * e2x - e1x * e2z;
    const cz = e1x * e2y - e1y * e2x;
    const ccw = cx * nx + cy * ny + cz * nz >= 0;

    const tileUv = (du: number, dv: number): [number, number] => {
      const tu = proto.flipU ? w - du : du;
      const tv = proto.flipV ? h - dv : dv;
      return proto.swapUV ? [tv, tu] : [tu, tv];
    };

    const uv00 = tileUv(0, 0);
    const uv10 = tileUv(w, 0);
    const uv11 = tileUv(w, h);
    const uv01 = tileUv(0, h);

    const pts = ccw ? [p00, p10, p11, p01] : [p00, p01, p11, p10];
    const uvs = ccw ? [uv00, uv10, uv11, uv01] : [uv00, uv01, uv11, uv10];

    writer.ensureCapacity(1);
    const vBase = writer.quadCount++ * 4;
    let minX = Infinity;
    let minY = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let maxZ = -Infinity;

    for (let i = 0; i < 4; i++) {
      const pt = pts[i];
      if (pt[0] < minX) minX = pt[0];
      if (pt[1] < minY) minY = pt[1];
      if (pt[2] < minZ) minZ = pt[2];
      if (pt[0] > maxX) maxX = pt[0];
      if (pt[1] > maxY) maxY = pt[1];
      if (pt[2] > maxZ) maxZ = pt[2];

      writer.writeVertex(
        vBase + i,
        pt[0],
        pt[1],
        pt[2],
        uvs[i][0],
        uvs[i][1],
        proto.uMin,
        proto.vMin,
        proto.uMax,
        proto.vMax,
        proto.colR,
        proto.colG,
        proto.colB,
        true,
        nx,
        ny,
        nz,
        mat,
        blR,
        blG,
        blB,
        sky,
        ao
      );
    }
    writer.expandBounds(minX, minY, minZ, maxX, maxY, maxZ);
  };

  const emitSingleFaceWithAo = (
    writer: PackedChunkWriter,
    dirIdx: number,
    bx: number,
    by: number,
    bz: number,
    proto: SimpleFaceProto,
    mat: number,
    blR: number,
    blG: number,
    blB: number,
    sky: number,
    ao00: number,
    ao10: number,
    ao11: number,
    ao01: number
  ) => {
    const axis = FACE_AXIS_DEFS[dirIdx];
    const [nx, ny, nz] = axis.normal;
    const corner = (du: number, dv: number): [number, number, number] => {
      const p: [number, number, number] = [bx, by, bz];
      p[axis.dAxis] += axis.sliceOffset;
      p[axis.uAxis] += du;
      p[axis.vAxis] += dv;
      return p;
    };
    const p00 = corner(0, 0);
    const p10 = corner(1, 0);
    const p11 = corner(1, 1);
    const p01 = corner(0, 1);

    const e1x = p10[0] - p00[0];
    const e1y = p10[1] - p00[1];
    const e1z = p10[2] - p00[2];
    const e2x = p01[0] - p00[0];
    const e2y = p01[1] - p00[1];
    const e2z = p01[2] - p00[2];
    const ccw =
      (e1y * e2z - e1z * e2y) * nx +
        (e1z * e2x - e1x * e2z) * ny +
        (e1x * e2y - e1y * e2x) * nz >=
      0;

    const uvOf = (du: number, dv: number): [number, number] => {
      const tu = proto.flipU ? 1 - du : du;
      const tv = proto.flipV ? 1 - dv : dv;
      const s = proto.swapUV ? tv : tu;
      const t = proto.swapUV ? tu : tv;
      return [
        proto.uMin + s * (proto.uMax - proto.uMin),
        proto.vMin + t * (proto.vMax - proto.vMin),
      ];
    };

    const uv00 = uvOf(0, 0);
    const uv10 = uvOf(1, 0);
    const uv11 = uvOf(1, 1);
    const uv01 = uvOf(0, 1);

    // Flip quad diagonal when opposing AO corners are darker to eliminate Minecraft AO anisotropy!
    const flipDiag = ao00 + ao11 < ao10 + ao01;
    let pts: [number, number, number][];
    let uvs: [number, number][];
    let aos: number[];
    if (ccw) {
      pts = flipDiag ? [p10, p11, p01, p00] : [p00, p10, p11, p01];
      uvs = flipDiag ? [uv10, uv11, uv01, uv00] : [uv00, uv10, uv11, uv01];
      aos = flipDiag ? [ao10, ao11, ao01, ao00] : [ao00, ao10, ao11, ao01];
    } else {
      pts = flipDiag ? [p01, p11, p10, p00] : [p00, p01, p11, p10];
      uvs = flipDiag ? [uv01, uv11, uv10, uv00] : [uv00, uv01, uv11, uv10];
      aos = flipDiag ? [ao01, ao11, ao10, ao00] : [ao00, ao01, ao11, ao10];
    }

    writer.ensureCapacity(1);
    const vBase = writer.quadCount++ * 4;
    for (let i = 0; i < 4; i++) {
      writer.writeVertex(
        vBase + i,
        pts[i][0],
        pts[i][1],
        pts[i][2],
        uvs[i][0],
        uvs[i][1],
        proto.uMin,
        proto.vMin,
        proto.uMax,
        proto.vMax,
        proto.colR,
        proto.colG,
        proto.colB,
        false,
        nx,
        ny,
        nz,
        mat,
        blR,
        blG,
        blB,
        sky,
        aos[i]
      );
    }
    writer.expandBounds(bx, by, bz, bx + 1, by + 1, bz + 1);
  };

  const processChunk = (
    chunk: { cx: number; cy: number; cz: number; coords: number[] },
    outBuckets: WebGL2ChunkBucket[]
  ) => {
    opaqueWriter.reset();
    transWriter.reset();
    sliceDirty.fill(0);
    keyLookup.clear();
    keyTable.length = 0;

    const baseX = chunk.cx << 4;
    const baseY = chunk.cy << 4;
    const baseZ = chunk.cz << 4;
    const coords = chunk.coords;

    for (let i = 0; i < coords.length; i += 4) {
      const bx = coords[i];
      const by = coords[i + 1];
      const bz = coords[i + 2];
      const pIdx = coords[i + 3];
      const entry = palCache[pIdx];

      const cullMask =
        (shouldCullFace(entry, pIdx, bx, by + 1, bz, true) ? 1 : 0) |
        (shouldCullFace(entry, pIdx, bx, by - 1, bz, false) ? 2 : 0) |
        (shouldCullFace(entry, pIdx, bx - 1, by, bz, false) ? 4 : 0) |
        (shouldCullFace(entry, pIdx, bx + 1, by, bz, false) ? 8 : 0) |
        (shouldCullFace(entry, pIdx, bx, by, bz - 1, false) ? 16 : 0) |
        (shouldCullFace(entry, pIdx, bx, by, bz + 1, false) ? 32 : 0);

      if (cullMask === 63) continue;

      const mat = sampler.getMaterialCode(bx, by, bz);
      if (mat === MATERIAL_WATER) foundWater = true;

      // Fast path: 2D greedy-eligible opaque faces (e.g. stone, planks, grass_block top lawn!)
      // Any face direction without a simple 1x1 face (e.g. grass_block 2-layer side overlay)
      // falls through cleanly to the complex model path ONLY for those remaining exposed faces!
      let remainingMask = cullMask;
      if (entry.simpleFaces) {
        const [cR, cG, cB] = sampler.sampleBlockLight(bx, by, bz);
        const lx = bx - baseX;
        const ly = by - baseY;
        const lz = bz - baseZ;
        const local = [lx, ly, lz];

        for (let dirIdx = 0; dirIdx < 6; dirIdx++) {
          if ((cullMask & (1 << dirIdx)) !== 0) continue;
          const proto = entry.simpleFaces[dirIdx];
          if (!proto) continue;

          // Mark this face direction as handled so fallback won't emit it twice
          remainingMask |= 1 << dirIdx;

          const axis = FACE_AXIS_DEFS[dirIdx];
          const [nx, ny, nz] = axis.normal;
          const sx = bx + nx;
          const sy = by + ny;
          const sz = bz + nz;
          const [nR, nG, nB] = sampler.sampleBlockLight(sx, sy, sz);
          const blR = nR > cR ? nR : cR;
          const blG = nG > cG ? nG : cG;
          const blB = nB > cB ? nB : cB;
          const sky = sampler.sampleSkyLight(sx, sy, sz);

          let ao00 = 1.0;
          let ao10 = 1.0;
          let ao11 = 1.0;
          let ao01 = 1.0;
          if (mat !== 1) {
            const sampleC = (du: number, dv: number) => {
              const pt = [bx, by, bz];
              pt[axis.dAxis] += axis.sliceOffset;
              pt[axis.uAxis] += du;
              pt[axis.vAxis] += dv;
              return sampler.sampleCornerAo(bx, by, bz, pt[0], pt[1], pt[2], nx, ny, nz);
            };
            ao00 = sampleC(0, 0);
            ao10 = sampleC(1, 0);
            ao11 = sampleC(1, 1);
            ao01 = sampleC(0, 1);
          }

          if (ao00 === ao10 && ao10 === ao11 && ao11 === ao01) {
            const sliceIdx = local[axis.dAxis];
            const slot = dirIdx * 16 + sliceIdx;
            if (sliceDirty[slot] === 0) {
              sliceMasks[slot].fill(0);
              sliceDirty[slot] = 1;
            }
            const u = local[axis.uAxis];
            const v = local[axis.vAxis];
            sliceMasks[slot][v * 16 + u] = getGreedyKey(pIdx, mat, blR, blG, blB, sky, ao00);
          } else {
            emitSingleFaceWithAo(
              opaqueWriter,
              dirIdx,
              bx,
              by,
              bz,
              proto,
              mat,
              blR,
              blG,
              blB,
              sky,
              ao00,
              ao10,
              ao11,
              ao01
            );
            stats.individualQuads++;
          }
        }
        if (remainingMask === 63) continue;
      }

      // Complex model path (stairs, slabs, fences, panes, flowers, doors, water, glass, grass sides)
      const localQuads = getLocalQuads(pIdx, remainingMask);
      if (!localQuads || localQuads.length === 0) continue;

      const qCount = localQuads.length / (4 * FLOATS_PER_LOCAL_VERT);
      const target = entry.semiTransparent ? transWriter : opaqueWriter;
      target.ensureCapacity(qCount);
      target.expandBounds(bx, by, bz, bx + 1, by + 1, bz + 1);

      const [cR, cG, cB] = sampler.sampleBlockLight(bx, by, bz);
      const centerSky = mat === 3 || mat === 4 ? sampler.sampleSkyLight(bx, by, bz) : 0;

      let lo = 0;
      for (let qi = 0; qi < qCount; qi++) {
        const vBase = target.quadCount++ * 4;
        const nx = localQuads[lo + 12];
        const ny = localQuads[lo + 13];
        const nz = localQuads[lo + 14];
        const sx = bx + Math.round(nx);
        const sy = by + Math.round(ny);
        const sz = bz + Math.round(nz);

        const [nR, nG, nB] = sampler.sampleBlockLight(sx, sy, sz);
        const blR = nR > cR ? nR : cR;
        const blG = nG > cG ? nG : cG;
        const blB = nB > cB ? nB : cB;
        const nSky = sampler.sampleSkyLight(sx, sy, sz);
        const sky = nSky > centerSky ? nSky : centerSky;

        for (let vi = 0; vi < 4; vi++) {
          const vx = localQuads[lo] + bx;
          const vy = localQuads[lo + 1] + by;
          const vz = localQuads[lo + 2] + bz;
          const ao =
            mat === 1 ? 1.0 : sampler.sampleCornerAo(bx, by, bz, vx, vy, vz, nx, ny, nz);

          target.writeVertex(
            vBase + vi,
            vx,
            vy,
            vz,
            localQuads[lo + 6],
            localQuads[lo + 7],
            localQuads[lo + 8],
            localQuads[lo + 9],
            localQuads[lo + 10],
            localQuads[lo + 11],
            localQuads[lo + 3],
            localQuads[lo + 4],
            localQuads[lo + 5],
            false,
            nx,
            ny,
            nz,
            mat,
            blR,
            blG,
            blB,
            sky,
            ao
          );
          lo += FLOATS_PER_LOCAL_VERT;
        }
        stats.individualQuads++;
      }
    }

    // Flush all 2D greedy-merged slices for this chunk!
    for (let dirIdx = 0; dirIdx < 6; dirIdx++) {
      for (let s = 0; s < 16; s++) {
        const slot = dirIdx * 16 + s;
        if (sliceDirty[slot] === 0) continue;
        const nRects = mergeGreedySlice16(sliceMasks[slot], mergedRects);
        for (let ri = 0; ri < nRects; ri++) {
          const rOff = ri * 5;
          const u0 = mergedRects[rOff];
          const v0 = mergedRects[rOff + 1];
          const w = mergedRects[rOff + 2];
          const h = mergedRects[rOff + 3];
          const keyId = mergedRects[rOff + 4];
          const entry = keyTable[keyId - 1];
          const proto = palCache[entry.pIdx].simpleFaces?.[dirIdx];
          if (!proto) continue;
          emitGreedyQuad(
            opaqueWriter,
            dirIdx,
            baseX,
            baseY,
            baseZ,
            s,
            u0,
            v0,
            w,
            h,
            proto,
            entry.mat,
            entry.blR,
            entry.blG,
            entry.blB,
            entry.sky,
            entry.ao
          );
          stats.greedyMergedFaces += w * h;
        }
      }
    }

    if (opaqueWriter.quadCount > 0) {
      stats.totalQuads += opaqueWriter.quadCount;
      outBuckets.push(opaqueWriter.upload(gl, false));
    }
    if (transWriter.quadCount > 0) {
      stats.totalQuads += transWriter.quadCount;
      outBuckets.push(transWriter.upload(gl, true));
    }
    stats.chunks++;
  };

  if (totalChunks === 0) {
    onBucketsBatch([], false, true, stats);
    onProgress?.({
      phase: 'done',
      percent: 100,
      processedChunks: 0,
      totalChunks: 0,
      visibleBlocks: 0,
    });
    return { cancel() {} };
  }

  const budgetMs = visibleBlocks <= 4500 ? 60 : 26;

  const stepSlice = () => {
    if (cancelled) return;
    const t0 = performance.now();
    const batch: WebGL2ChunkBucket[] = [];

    while (chunkCursor < totalChunks) {
      processChunk(chunkList[chunkCursor++], batch);
      if (chunkCursor < totalChunks && performance.now() - t0 >= budgetMs) {
        break;
      }
    }

    const done = chunkCursor >= totalChunks;
    onBucketsBatch(batch, foundWater, done, { ...stats });
    onProgress?.({
      phase: done ? 'done' : 'meshing',
      percent: done ? 100 : Math.min(99, Math.round((chunkCursor / totalChunks) * 100)),
      processedChunks: chunkCursor,
      totalChunks,
      visibleBlocks,
    });

    if (!done && !cancelled) {
      rafHandle = requestAnimationFrame(stepSlice);
    }
  };

  stepSlice();

  return {
    cancel() {
      cancelled = true;
      if (rafHandle !== null) {
        cancelAnimationFrame(rafHandle);
        rafHandle = null;
      }
    },
  };
}
