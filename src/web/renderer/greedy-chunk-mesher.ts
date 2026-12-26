import {
  BlockState as DeepslateBlockState,
  Identifier,
  SpecialRenderers,
  type BlockDefinition,
  type Resources,
} from 'deepslate';
import type { CanonicalBlockState, Vec3, VoxelVolume } from '../../core/types.ts';
import { isAirName } from '../../core/voxel-grid.ts';
import type { MeshBuildProgress, StreamingMeshJob } from './fast-chunk-mesher.ts';
import type { ExtendedResources } from './mcmeta-loader.ts';
import {
  getBlockEmissiveBoost,
  MATERIAL_EMISSIVE,
  MATERIAL_FOLIAGE,
  MATERIAL_GLASS,
  MATERIAL_WATER,
  type VoxelLightingSampler,
} from './voxel-lighting.ts';

/**
 * Interleaved compact WebGL 2 vertex format: 44 bytes (11 uint32 slots) per vertex!
 *   offset  0: pos       (3 x float32  = 12 B)
 *   offset 12: uv        (2 x float32  =  8 B)  (either direct atlas UV or 0..W, 0..H tile coord)
 *   offset 20: uvLimit   (4 x uint16N  =  8 B)  (sprite bounds inside atlas, 1/65535 precision)
 *   offset 28: colorTile (4 x uint8N   =  4 B)  (RGB tint + W: 255 if greedy tiled, 0 if raw UV)
 *   offset 32: normMat   (4 x int8N    =  4 B)  (XYZ normal + W: materialCode * 16)
 *   offset 36: lightSky  (4 x uint8N   =  4 B)  (RGB blockLight + A: skyLight)
 *   offset 40: aoMisc    (4 x uint8N   =  4 B)  (R: corner AO, G: emissiveBoost, B: animFrames/64, A: flags)
 */
export const PACKED_VERTEX_STRIDE = 44;
const FLOATS_PER_LOCAL_VERT = 15; // pos3, col3, uv2, uvLim4, norm3

// Flags packed into aAoMisc.a (as integer byte 0..255 -> decoded in GLSL as floor(a * 255.0 + 0.5))
export const FLAG_NO_SHADE = 1;
export const FLAG_REDSTONE_GLOW = 2;
export const FLAG_BUBBLE_COL = 4;

export interface WebGL2ChunkBucket {
  readonly chunkKey: number;
  readonly transparent: boolean;
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
  readonly quadCount: number;
  /**
   * Sodium-style 7-direction face ranges (14 ints):
   * For d = 0..6 (+Y, -Y, -X, +X, -Z, +Z, unassigned):
   *   faceRanges[d*2]     = firstIndex (in uint32 indices = quadOffset * 6)
   *   faceRanges[d*2 + 1] = indexCount (quads * 6)
   */
  readonly faceRanges: Int32Array;
  readonly vao: WebGLVertexArrayObject;
  readonly vbo: WebGLBuffer;
  /** Optional raw packed vertex bytes for merging into a 4x4x4 Sodium Region VBO (freed once packed). */
  packedBytes?: Uint8Array;
}

export interface SodiumRegionChunkEntry {
  readonly chunkKey: number;
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
  /** Offset-adjusted 7-direction [firstIndex, indexCount] pairs inside the parent Region VBO. */
  readonly faceRanges: Int32Array;
}

export interface SodiumRegionBucket {
  readonly regionKey: number;
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
  readonly totalQuads: number;
  readonly chunks: SodiumRegionChunkEntry[];
  readonly vao: WebGLVertexArrayObject;
  readonly vbo: WebGLBuffer;
}

export interface GreedyMeshStats {
  totalQuads: number;
  greedyMergedFaces: number;
  individualQuads: number;
  chunks: number;
}

interface SimpleFaceProto {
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
  readonly animFrames: number;
}

interface PaletteRenderMeta {
  readonly isAir: boolean;
  readonly opaque: boolean;
  readonly semiTransparent: boolean;
  readonly selfCulling: boolean;
  readonly isWaterFluid: boolean;
  readonly isLavaFluid: boolean;
  readonly isBubbleColumn: boolean;
  readonly waterloggedProp: boolean;
  readonly isChestLike: boolean;
  readonly isUndyedShulker: boolean;
  readonly isRedstoneWire: boolean;
  readonly skipCornerAo: boolean;
  readonly emissiveBoost: number;
  readonly matFlags: number;
  readonly state: CanonicalBlockState;
  readonly dsState: DeepslateBlockState | null;
  readonly id: Identifier | null;
  readonly props: Record<string, string>;
  readonly def: BlockDefinition | null;
  readonly simpleFaces: Array<SimpleFaceProto | null> | null;
}

interface FaceAxisDef {
  readonly normal: [number, number, number];
  readonly dAxis: 0 | 1 | 2;
  readonly uAxis: 0 | 1 | 2;
  readonly vAxis: 0 | 1 | 2;
  readonly sliceOffset: number;
}

export const FACE_AXIS_DEFS: FaceAxisDef[] = [
  { normal: [0, 1, 0], dAxis: 1, uAxis: 0, vAxis: 2, sliceOffset: 1 }, // 0: +Y (up)
  { normal: [0, -1, 0], dAxis: 1, uAxis: 0, vAxis: 2, sliceOffset: 0 }, // 1: -Y (down)
  { normal: [-1, 0, 0], dAxis: 0, uAxis: 2, vAxis: 1, sliceOffset: 0 }, // 2: -X (west)
  { normal: [1, 0, 0], dAxis: 0, uAxis: 2, vAxis: 1, sliceOffset: 1 }, // 3: +X (east)
  { normal: [0, 0, -1], dAxis: 2, uAxis: 0, vAxis: 1, sliceOffset: 0 }, // 4: -Z (north)
  { normal: [0, 0, 1], dAxis: 2, uAxis: 0, vAxis: 1, sliceOffset: 1 }, // 5: +Z (south)
];

export function packChunkKey(cx: number, cy: number, cz: number): number {
  return (cy << 14) | (cz << 7) | cx;
}

export function unpackChunkKey(key: number): [number, number, number] {
  const cx = key & 0x7f;
  const cz = (key >> 7) & 0x7f;
  const cy = (key >> 14) & 0x7f;
  return [cx, cy, cz];
}

/**
 * Pure 2D greedy rectangle merger (unit-tested independently of WebGL!).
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
      let w = 1;
      while (u + w < 16 && mask[v * 16 + u + w] === key) {
        w++;
      }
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

/**
 * Global Sodium-style Shared Static Quad Index Buffer per WebGL 2 context!
 * Every voxel quad shares the identical [0,1,2, 0,2,3, 4,5,6, 4,6,7, ...] topology,
 * eliminating thousands of per-chunk IBO allocations and cutting GPU memory by ~30%.
 */
const sharedQuadIboMap = new WeakMap<
  WebGL2RenderingContext,
  { ibo: WebGLBuffer; maxQuads: number }
>();

export function ensureSharedQuadIbo(gl: WebGL2RenderingContext, neededQuads: number): WebGLBuffer {
  let entry = sharedQuadIboMap.get(gl);
  if (!entry) {
    const ibo = gl.createBuffer()!;
    entry = { ibo, maxQuads: 0 };
    sharedQuadIboMap.set(gl, entry);
  }
  if (neededQuads <= entry.maxQuads) {
    return entry.ibo;
  }
  let nextCap = Math.max(4096, entry.maxQuads);
  while (nextCap < neededQuads) nextCap *= 2;
  const indices = new Uint32Array(nextCap * 6);
  for (let i = 0; i < nextCap; i++) {
    const v = i * 4;
    const o = i * 6;
    indices[o] = v;
    indices[o + 1] = v + 1;
    indices[o + 2] = v + 2;
    indices[o + 3] = v;
    indices[o + 4] = v + 2;
    indices[o + 5] = v + 3;
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, entry.ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  entry.maxQuads = nextCap;
  return entry.ibo;
}

function bindPackedVoxelAttributes(gl: WebGL2RenderingContext): void {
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
}

function classifyNormalDir(nx: number, ny: number, nz: number): number {
  if (ny > 0.99) return 0; // +Y
  if (ny < -0.99) return 1; // -Y
  if (nx < -0.99) return 2; // -X
  if (nx > 0.99) return 3; // +X
  if (nz < -0.99) return 4; // -Z
  if (nz > 0.99) return 5; // +Z
  return 6; // unassigned (sloped / diagonal)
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

  getUsedBytes(): Uint8Array {
    return new Uint8Array(this.buf, 0, this.quadCount * 4 * PACKED_VERTEX_STRIDE);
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

  expandPoint(x: number, y: number, z: number): void {
    if (x < this.minX) this.minX = x;
    if (y < this.minY) this.minY = y;
    if (z < this.minZ) this.minZ = z;
    if (x > this.maxX) this.maxX = x;
    if (y > this.maxY) this.maxY = y;
    if (z > this.maxZ) this.maxZ = z;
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
    ao: number,
    emissiveBoost = 0,
    animFrames = 1,
    matFlags = 0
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
    this.u8[bOff + 41] = Math.max(0, Math.min(255, Math.round(emissiveBoost * 255)));
    this.u8[bOff + 42] = Math.max(1, Math.min(64, Math.round(animFrames)));
    this.u8[bOff + 43] = Math.max(0, Math.min(255, matFlags));
  }

  upload(
    gl: WebGL2RenderingContext,
    chunkKey: number,
    transparent: boolean,
    keepPackedBytes = false
  ): WebGL2ChunkBucket {
    const q = this.quadCount;
    const sharedIbo = ensureSharedQuadIbo(gl, q);
    const vao = gl.createVertexArray()!;
    const vbo = gl.createBuffer()!;
    const usedView = this.getUsedBytes();

    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, usedView, gl.STATIC_DRAW);
    bindPackedVoxelAttributes(gl);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sharedIbo);
    gl.bindVertexArray(null);

    const faceRanges = new Int32Array(14);
    faceRanges[12] = 0;
    faceRanges[13] = q * 6;

    return {
      chunkKey,
      transparent,
      minX: this.minX,
      minY: this.minY,
      minZ: this.minZ,
      maxX: this.maxX,
      maxY: this.maxY,
      maxZ: this.maxZ,
      quadCount: q,
      faceRanges,
      vao,
      vbo,
      ...(keepPackedBytes ? { packedBytes: new Uint8Array(usedView) } : {}),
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

function uploadDirectionalChunk(
  gl: WebGL2RenderingContext,
  writers: PackedChunkWriter[],
  chunkKey: number,
  keepPackedBytes: boolean
): WebGL2ChunkBucket {
  let totalQuads = 0;
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (let d = 0; d < 7; d++) {
    const w = writers[d];
    if (w.quadCount === 0) continue;
    totalQuads += w.quadCount;
    if (w.minX < minX) minX = w.minX;
    if (w.minY < minY) minY = w.minY;
    if (w.minZ < minZ) minZ = w.minZ;
    if (w.maxX > maxX) maxX = w.maxX;
    if (w.maxY > maxY) maxY = w.maxY;
    if (w.maxZ > maxZ) maxZ = w.maxZ;
  }

  const bytesPerQuad = 4 * PACKED_VERTEX_STRIDE;
  const combined = new Uint8Array(totalQuads * bytesPerQuad);
  const faceRanges = new Int32Array(14);
  let quadCursor = 0;
  for (let d = 0; d < 7; d++) {
    const w = writers[d];
    faceRanges[d * 2] = quadCursor * 6;
    faceRanges[d * 2 + 1] = w.quadCount * 6;
    if (w.quadCount > 0) {
      combined.set(w.getUsedBytes(), quadCursor * bytesPerQuad);
      quadCursor += w.quadCount;
    }
  }

  const sharedIbo = ensureSharedQuadIbo(gl, totalQuads);
  const vao = gl.createVertexArray()!;
  const vbo = gl.createBuffer()!;

  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, combined, gl.STATIC_DRAW);
  bindPackedVoxelAttributes(gl);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sharedIbo);
  gl.bindVertexArray(null);

  return {
    chunkKey,
    transparent: false,
    minX,
    minY,
    minZ,
    maxX,
    maxY,
    maxZ,
    quadCount: totalQuads,
    faceRanges,
    vao,
    vbo,
    ...(keepPackedBytes ? { packedBytes: combined } : {}),
  };
}

/**
 * Packs up to 64 opaque chunks belonging to a single 4x4x4 (64x64x64 block) Sodium Region
 * into ONE unified GPU VBO + VAO sharing the global static quad IBO!
 * Preserves per-chunk frustum AABBs and 7-direction backface-culling ranges for WEBGL_multi_draw!
 */
export function buildSodiumRegionBucket(
  gl: WebGL2RenderingContext,
  regionKey: number,
  chunks: WebGL2ChunkBucket[]
): SodiumRegionBucket | null {
  let totalQuads = 0;
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (let i = 0; i < chunks.length; i++) {
    const c = chunks[i];
    if (c.quadCount === 0 || !c.packedBytes) continue;
    totalQuads += c.quadCount;
    if (c.minX < minX) minX = c.minX;
    if (c.minY < minY) minY = c.minY;
    if (c.minZ < minZ) minZ = c.minZ;
    if (c.maxX > maxX) maxX = c.maxX;
    if (c.maxY > maxY) maxY = c.maxY;
    if (c.maxZ > maxZ) maxZ = c.maxZ;
  }
  if (totalQuads === 0) return null;

  const bytesPerQuad = 4 * PACKED_VERTEX_STRIDE;
  const regionBytes = new Uint8Array(totalQuads * bytesPerQuad);
  const entries: SodiumRegionChunkEntry[] = [];
  let quadOffset = 0;

  for (let i = 0; i < chunks.length; i++) {
    const c = chunks[i];
    if (c.quadCount === 0 || !c.packedBytes) continue;
    regionBytes.set(c.packedBytes, quadOffset * bytesPerQuad);
    const adjRanges = new Int32Array(14);
    const idxOffset = quadOffset * 6;
    for (let d = 0; d < 7; d++) {
      adjRanges[d * 2] = c.faceRanges[d * 2] + idxOffset;
      adjRanges[d * 2 + 1] = c.faceRanges[d * 2 + 1];
    }
    entries.push({
      chunkKey: c.chunkKey,
      minX: c.minX,
      minY: c.minY,
      minZ: c.minZ,
      maxX: c.maxX,
      maxY: c.maxY,
      maxZ: c.maxZ,
      faceRanges: adjRanges,
    });
    quadOffset += c.quadCount;
  }

  const sharedIbo = ensureSharedQuadIbo(gl, totalQuads);
  const vao = gl.createVertexArray()!;
  const vbo = gl.createBuffer()!;

  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, regionBytes, gl.STATIC_DRAW);
  bindPackedVoxelAttributes(gl);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sharedIbo);
  gl.bindVertexArray(null);

  return {
    regionKey,
    minX,
    minY,
    minZ,
    maxX,
    maxY,
    maxZ,
    totalQuads,
    chunks: entries,
    vao,
    vbo,
  };
}

export function disposeWebGL2ChunkBucket(gl: WebGL2RenderingContext, b: WebGL2ChunkBucket): void {
  gl.deleteVertexArray(b.vao);
  gl.deleteBuffer(b.vbo);
  b.packedBytes = undefined;
}

export function disposeSodiumRegionBucket(gl: WebGL2RenderingContext, r: SodiumRegionBucket): void {
  gl.deleteVertexArray(r.vao);
  gl.deleteBuffer(r.vbo);
}

/**
 * Crisp Java Edition redstone dust tint by signal strength 0..15 (vibrant dark ruby -> glowing crimson).
 */
function getRedstoneWireTint(power: number): [number, number, number] {
  const f = Math.max(0, Math.min(15, power)) / 15;
  if (power <= 0) return [0.36, 0.03, 0.03];
  const r = f * 0.6 + 0.4;
  const g = Math.max(0, f * f * 0.65 - 0.35);
  const b = Math.max(0, f * f * 0.45 - 0.35);
  return [Math.min(1, r), Math.min(1, g), Math.min(1, b)];
}

function shouldSkipCornerAo(name: string): boolean {
  return (
    name === 'minecraft:rail' ||
    name === 'minecraft:powered_rail' ||
    name === 'minecraft:detector_rail' ||
    name === 'minecraft:activator_rail' ||
    name === 'minecraft:redstone_wire' ||
    name === 'minecraft:repeater' ||
    name === 'minecraft:comparator' ||
    name === 'minecraft:lever' ||
    name === 'minecraft:tripwire' ||
    name === 'minecraft:tripwire_hook' ||
    name === 'minecraft:torch' ||
    name === 'minecraft:wall_torch' ||
    name === 'minecraft:soul_torch' ||
    name === 'minecraft:soul_wall_torch' ||
    name === 'minecraft:redstone_torch' ||
    name === 'minecraft:redstone_wall_torch' ||
    name === 'minecraft:fire' ||
    name === 'minecraft:soul_fire' ||
    name === 'minecraft:lantern' ||
    name === 'minecraft:soul_lantern' ||
    name.endsWith('_bed') ||
    name.endsWith('_sign') ||
    name.endsWith('_wall_sign') ||
    name.endsWith('_hanging_sign') ||
    name.endsWith('_button') ||
    name.endsWith('_pressure_plate') ||
    name.endsWith('_carpet')
  );
}

function lookupAnimFramesForUv(
  uMin: number,
  vMin: number,
  resources: ExtendedResources
): number {
  const meta = resources.atlasMeta;
  if (!meta) return 1;
  const px = Math.round(uMin * meta.texSize);
  const py = Math.round(vMin * meta.texSize);
  for (const [key, frames] of meta.animFrameCounts.entries()) {
    if (key.startsWith('minecraft:')) continue;
    const rect = meta.rects[key];
    if (rect && rect[0] === px && rect[1] === py) {
      return frames;
    }
  }
  return 1;
}

function extractSimpleCubeFaces(
  def: BlockDefinition | null,
  dsState: DeepslateBlockState,
  id: Identifier,
  props: Record<string, string>,
  resources: ExtendedResources
): Array<SimpleFaceProto | null> | null {
  if (!def) return null;
  const zeroCull = { up: false, down: false, west: false, east: false, north: false, south: false };
  try {
    const spec = SpecialRenderers.getBlockMesh(dsState, undefined, resources, zeroCull);
    if (!spec.isEmpty()) return null;
    const mesh = def.getMesh(id, props, resources, resources, zeroCull);
    if (mesh.quads.length === 0 || mesh.quads.length > 12) return null;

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
        animFrames: lookupAnimFramesForUv(lim[0], lim[1], resources),
      };
      validCount++;
    }
    return validCount > 0 ? faces : null;
  } catch {
    return null;
  }
}

/**
 * Helper to emit an axis-aligned 3D textured box (used for seamless double chests & undyed shulker boxes).
 */
function emitTexturedBox(
  writer: PackedChunkWriter,
  bx: number,
  by: number,
  bz: number,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  uvsByFace: Array<[number, number, number, number]>, // +Y, -Y, -X, +X, -Z, +Z
  colR: number,
  colG: number,
  colB: number,
  mat: number,
  blR: number,
  blG: number,
  blB: number,
  sky: number,
  ao: number
): void {
  const faces: Array<{
    n: [number, number, number];
    pts: Array<[number, number, number]>;
  }> = [
    // 0: +Y
    { n: [0, 1, 0], pts: [[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]] },
    // 1: -Y
    { n: [0, -1, 0], pts: [[x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1]] },
    // 2: -X
    { n: [-1, 0, 0], pts: [[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]] },
    // 3: +X
    { n: [1, 0, 0], pts: [[x1, y1, z1], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0]] },
    // 4: -Z
    { n: [0, 0, -1], pts: [[x1, y1, z0], [x1, y0, z0], [x0, y0, z0], [x0, y1, z0]] },
    // 5: +Z
    { n: [0, 0, 1], pts: [[x0, y1, z1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1]] },
  ];

  writer.ensureCapacity(6);
  for (let fi = 0; fi < 6; fi++) {
    const f = faces[fi];
    const [u0, v0, u1, v1] = uvsByFace[fi];
    const lim0 = Math.min(u0, u1);
    const lim1 = Math.min(v0, v1);
    const lim2 = Math.max(u0, u1);
    const lim3 = Math.max(v0, v1);
    const fUvs: Array<[number, number]> = [
      [u0, v0],
      [u0, v1],
      [u1, v1],
      [u1, v0],
    ];
    const vBase = writer.quadCount++ * 4;
    for (let vi = 0; vi < 4; vi++) {
      const p = f.pts[vi];
      const wx = bx + p[0];
      const wy = by + p[1];
      const wz = bz + p[2];
      writer.expandPoint(wx, wy, wz);
      writer.writeVertex(
        vBase + vi,
        wx,
        wy,
        wz,
        fUvs[vi][0],
        fUvs[vi][1],
        lim0,
        lim1,
        lim2,
        lim3,
        colR,
        colG,
        colB,
        false,
        f.n[0],
        f.n[1],
        f.n[2],
        mat,
        blR,
        blG,
        blB,
        sky,
        ao
      );
    }
  }
}

/**
 * Persistent WebGL 2 Greedy Chunk Mesher Context!
 * Supports both initial streaming build AND sub-millisecond single-chunk live simulation updates.
 */
export class GreedyMesherContext {
  readonly gl: WebGL2RenderingContext;
  readonly volume: VoxelVolume;
  readonly resources: ExtendedResources;
  readonly sampler: VoxelLightingSampler;
  readonly minY: number;
  readonly maxY: number;
  readonly box: {
    minX: number;
    minY: number;
    minZ: number;
    maxX: number;
    maxY: number;
    maxZ: number;
  } | null;

  private readonly palCache: PaletteRenderMeta[] = [];
  private readonly localQuadCache = new Map<number, Float32Array | null>();
  /** 7 Sodium directional face writers (+Y, -Y, -X, +X, -Z, +Z, unassigned) for opaque chunk geometry */
  private readonly opaqueDirWriters: PackedChunkWriter[] = [
    new PackedChunkWriter(128),
    new PackedChunkWriter(128),
    new PackedChunkWriter(128),
    new PackedChunkWriter(128),
    new PackedChunkWriter(128),
    new PackedChunkWriter(128),
    new PackedChunkWriter(128),
  ];
  private readonly transWriter = new PackedChunkWriter(128);
  private readonly sliceMasks: Int32Array[] = [];
  private readonly sliceDirty = new Uint8Array(6 * 16);
  private readonly keyLookup = new Map<string, number>();
  private readonly keyTable: Array<{
    pIdx: number;
    mat: number;
    blR: number;
    blG: number;
    blB: number;
    sky: number;
    ao: number;
  }> = [];
  private readonly mergedRects: number[] = [];

  private readonly waterStillUv: [number, number, number, number];
  private readonly waterFlowUv: [number, number, number, number];
  private readonly lavaStillUv: [number, number, number, number];
  private readonly lavaFlowUv: [number, number, number, number];
  private readonly waterStillFrames: number;
  private readonly waterFlowFrames: number;
  private readonly lavaStillFrames: number;
  private readonly lavaFlowFrames: number;

  foundWater = false;

  constructor(
    gl: WebGL2RenderingContext,
    volume: VoxelVolume,
    resources: ExtendedResources,
    sampler: VoxelLightingSampler,
    minY: number,
    maxY: number,
    visibleBox: { from: Vec3; to: Vec3 } | null
  ) {
    this.gl = gl;
    this.volume = volume;
    this.resources = resources;
    this.sampler = sampler;
    this.minY = minY;
    this.maxY = maxY;
    this.box = visibleBox
      ? {
          minX: Math.min(visibleBox.from[0], visibleBox.to[0]),
          minY: Math.max(minY, Math.min(visibleBox.from[1], visibleBox.to[1])),
          minZ: Math.min(visibleBox.from[2], visibleBox.to[2]),
          maxX: Math.max(visibleBox.from[0], visibleBox.to[0]),
          maxY: Math.min(maxY, Math.max(visibleBox.from[1], visibleBox.to[1])),
          maxZ: Math.max(visibleBox.from[2], visibleBox.to[2]),
        }
      : null;

    for (let i = 0; i < 6 * 16; i++) this.sliceMasks.push(new Int32Array(256));

    const getUv = (tex: string): [number, number, number, number] => {
      const uv = resources.getTextureUV(Identifier.parse(tex));
      return [uv[0], uv[1], uv[2], uv[3]];
    };
    this.waterStillUv = getUv('minecraft:block/water_still');
    this.waterFlowUv = getUv('minecraft:block/water_flow');
    this.lavaStillUv = getUv('minecraft:block/lava_still');
    this.lavaFlowUv = getUv('minecraft:block/lava_flow');
    const fc = resources.atlasMeta?.animFrameCounts;
    this.waterStillFrames = fc?.get('block/water_still') ?? 32;
    this.waterFlowFrames = fc?.get('block/water_flow') ?? 32;
    this.lavaStillFrames = fc?.get('block/lava_still') ?? 20;
    this.lavaFlowFrames = fc?.get('block/lava_flow') ?? 16;

    this.syncPaletteCache();
  }

  inVisible(x: number, y: number, z: number): boolean {
    if (y < this.minY || y > this.maxY) return false;
    if (!this.box) return true;
    return (
      x >= this.box.minX &&
      x <= this.box.maxX &&
      y >= this.box.minY &&
      y <= this.box.maxY &&
      z >= this.box.minZ &&
      z <= this.box.maxZ
    );
  }

  /**
   * Incrementally populates ONLY newly added palette entries (O(1) per live sim tick!).
   */
  syncPaletteCache(): void {
    const palLen = this.volume.palette.length;
    for (let i = this.palCache.length; i < palLen; i++) {
      const st = this.volume.palette[i];
      if (!st || isAirName(st.name)) {
        this.palCache.push({
          isAir: true,
          opaque: false,
          semiTransparent: false,
          selfCulling: false,
          isWaterFluid: false,
          isLavaFluid: false,
          isBubbleColumn: false,
          waterloggedProp: false,
          isChestLike: false,
          isUndyedShulker: false,
          isRedstoneWire: false,
          skipCornerAo: false,
          emissiveBoost: 0,
          matFlags: 0,
          state: st ?? { name: 'minecraft:air', properties: {} },
          dsState: null,
          id: null,
          props: {},
          def: null,
          simpleFaces: null,
        });
        continue;
      }
      const n = st.name;
      const dsState = new DeepslateBlockState(n, st.properties);
      const id = dsState.getName();
      const flags = this.resources.getBlockFlags(id) ?? {};
      const defaultProps = this.resources.getDefaultBlockProperties(id) ?? {};
      const mergedProps: Record<string, string> = { ...defaultProps, ...dsState.getProperties() };
      const def = this.resources.getBlockDefinition(id);
      const isWaterFluid = n === 'minecraft:water' || n === 'minecraft:bubble_column';
      const isLavaFluid = n === 'minecraft:lava';
      const isBubbleColumn = n === 'minecraft:bubble_column';
      const waterloggedProp = st.properties.waterlogged === 'true';
      const isChestLike =
        n === 'minecraft:chest' || n === 'minecraft:trapped_chest' || n === 'minecraft:ender_chest';
      const isUndyedShulker = n === 'minecraft:shulker_box';
      const isRedstoneWire = n === 'minecraft:redstone_wire';
      const opaque = Boolean(flags.opaque) && !isWaterFluid && !isLavaFluid && !isChestLike && !isUndyedShulker;
      const semiTransparent = Boolean(flags.semi_transparent) || isWaterFluid;
      const simpleFaces =
        opaque && !semiTransparent
          ? extractSimpleCubeFaces(def, dsState, id, mergedProps, this.resources)
          : null;

      const emissiveBoost = getBlockEmissiveBoost(st);
      let matFlags = 0;
      if (isRedstoneWire) matFlags |= FLAG_NO_SHADE;
      if (
        (isRedstoneWire && emissiveBoost > 0) ||
        ((n === 'minecraft:repeater' ||
          n === 'minecraft:comparator' ||
          n === 'minecraft:observer' ||
          n === 'minecraft:powered_rail' ||
          n === 'minecraft:detector_rail' ||
          n === 'minecraft:activator_rail') &&
          emissiveBoost > 0)
      ) {
        matFlags |= FLAG_REDSTONE_GLOW;
      }
      if (isBubbleColumn) matFlags |= FLAG_BUBBLE_COL;

      this.palCache.push({
        isAir: false,
        opaque,
        semiTransparent,
        selfCulling: Boolean(flags.self_culling),
        isWaterFluid,
        isLavaFluid,
        isBubbleColumn,
        waterloggedProp,
        isChestLike,
        isUndyedShulker,
        isRedstoneWire,
        skipCornerAo: shouldSkipCornerAo(n),
        emissiveBoost,
        matFlags,
        state: st,
        dsState,
        id,
        props: mergedProps,
        def,
        simpleFaces,
      });
    }
  }

  getPaletteMeta(pIdx: number): PaletteRenderMeta {
    if (pIdx >= this.palCache.length) this.syncPaletteCache();
    return this.palCache[pIdx] ?? this.palCache[0];
  }

  isOpaqueNeighbor(x: number, y: number, z: number): boolean {
    if (!this.volume.inBounds(x, y, z) || !this.inVisible(x, y, z)) return false;
    const pIdx = this.volume.getPaletteIndex(x, y, z);
    return pIdx > 0 && this.getPaletteMeta(pIdx).opaque;
  }

  private getLocalQuads(pIdx: number, cullMask: number): Float32Array | null {
    const key = (pIdx << 6) | cullMask;
    const cached = this.localQuadCache.get(key);
    if (cached !== undefined) return cached;

    const entry = this.getPaletteMeta(pIdx);
    if (!entry.dsState || !entry.id) {
      this.localQuadCache.set(key, null);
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
        ? entry.def.getMesh(entry.id, entry.props, this.resources, this.resources, cull)
        : null;
      // Do NOT let deepslate's broken liquid/chest special renderer run when our custom mesher handles them!
      const skipSpec = entry.isWaterFluid || entry.isLavaFluid || entry.isChestLike || entry.waterloggedProp;
      const specMesh = skipSpec
        ? null
        : SpecialRenderers.getBlockMesh(entry.dsState, undefined, this.resources, cull);
      const q1 = defMesh ? defMesh.quads : [];
      const q2 = specMesh ? specMesh.quads : [];
      const totalQ = q1.length + q2.length;
      if (totalQ === 0) {
        this.localQuadCache.set(key, null);
        return null;
      }

      const isSign = entry.state.name.endsWith('_sign') && !entry.state.name.endsWith('_wall_sign') && !entry.state.name.endsWith('_hanging_sign');
      const wireTint = entry.isRedstoneWire
        ? getRedstoneWireTint(parseInt(entry.state.properties.power ?? '0', 10) || 0)
        : null;

      const out = new Float32Array(totalQ * 4 * FLOATS_PER_LOCAL_VERT);
      let o = 0;
      const seenRedstoneHeights = new Map<string, number>();

      const writeQuads = (quads: typeof q1) => {
        for (let qi = 0; qi < quads.length; qi++) {
          const q = quads[qi];
          const n = q.normal().components();
          const verts = q.vertices();

          // End redstone dust `#line` + `#overlay` Z-fighting by lifting duplicate coplanar quads +0.002 along normal!
          let zLift = 0;
          if (entry.isRedstoneWire) {
            const p0 = verts[0].pos.components();
            const k = `${Math.round(n[0])},${Math.round(n[1])},${Math.round(n[2])},${Math.round(p0[0] * 16)},${Math.round(p0[1] * 16)},${Math.round(p0[2] * 16)}`;
            const cnt = seenRedstoneHeights.get(k) ?? 0;
            seenRedstoneHeights.set(k, cnt + 1);
            if (cnt > 0) zLift = 0.0025 * cnt;
          }

          for (let vi = 0; vi < 4; vi++) {
            const v = verts[vi];
            const vp = v.pos.components();
            const vc = v.color;
            const vt = v.texture;
            const vl = v.textureLimit;
            let px = vp[0] + n[0] * zLift;
            let py = vp[1] + n[1] * zLift;
            let pz = vp[2] + n[2] * zLift;
            // Clamp standing sign posts slightly up so they never clip below y=0 into floor blocks
            if (isSign && py < 0) py = 0;

            out[o++] = px;
            out[o++] = py;
            out[o++] = pz;
            out[o++] = wireTint ? wireTint[0] : vc ? vc[0] : 1;
            out[o++] = wireTint ? wireTint[1] : vc ? vc[1] : 1;
            out[o++] = wireTint ? wireTint[2] : vc ? vc[2] : 1;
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
      this.localQuadCache.set(key, out);
      return out;
    } catch {
      this.localQuadCache.set(key, null);
      return null;
    }
  }

  private shouldCullFace(
    _entry: PaletteRenderMeta,
    pIdx: number,
    nx: number,
    ny: number,
    nz: number
  ): boolean {
    if (!this.volume.inBounds(nx, ny, nz) || !this.inVisible(nx, ny, nz)) return false;
    const nIdx = this.volume.getPaletteIndex(nx, ny, nz);
    if (nIdx <= 0) return false;
    const nb = this.getPaletteMeta(nIdx);
    if (nIdx === pIdx && nb.selfCulling) return true;
    return nb.opaque;
  }

  /**
   * Custom neighbor-aware Minecraft Fluid Mesher (Water, Bubble Columns, Lava)!
   * Computes smooth vanilla 4-corner averaged heights (`h00, h10, h11, h01`),
   * NEVER leaves gaping vertical side holes between `level=0` and `level=1`,
   * NEVER culls water against lava, and packs animation frame counts for GLSL flow!
   */
  private emitFluidBlock(
    bx: number,
    by: number,
    bz: number,
    isWater: boolean,
    isBubbleCol: boolean,
    writer: PackedChunkWriter
  ): void {
    const isSameFluid = (x: number, y: number, z: number): boolean => {
      if (!this.volume.inBounds(x, y, z) || !this.inVisible(x, y, z)) return false;
      const pIdx = this.volume.getPaletteIndex(x, y, z);
      if (pIdx <= 0) return false;
      const m = this.getPaletteMeta(pIdx);
      return isWater ? m.isWaterFluid || m.waterloggedProp : m.isLavaFluid;
    };

    const fluidHeightAt = (x: number, y: number, z: number): number => {
      if (!this.volume.inBounds(x, y, z) || !this.inVisible(x, y, z)) return -1;
      const pIdx = this.volume.getPaletteIndex(x, y, z);
      if (pIdx <= 0) return -1;
      const m = this.getPaletteMeta(pIdx);
      if (isWater) {
        if (!m.isWaterFluid && !m.waterloggedProp) return -1;
        if (isSameFluid(x, y + 1, z)) return 1.0;
        if (m.isBubbleColumn || m.waterloggedProp) return 0.888;
        const lvl = parseInt(m.state.properties.level ?? '0', 10) || 0;
        if (lvl >= 8) return 1.0;
        return Math.max(0.11, (8 - lvl) / 9);
      } else {
        if (!m.isLavaFluid) return -1;
        if (isSameFluid(x, y + 1, z)) return 1.0;
        const lvl = parseInt(m.state.properties.level ?? '0', 10) || 0;
        if (lvl >= 8) return 1.0;
        return Math.max(0.11, (8 - lvl) / 9);
      }
    };

    // Average fluid height at vertex corner (bx + ox, by, bz + oz) across its 4 surrounding cells
    const cornerHeight = (ox: 0 | 1, oz: 0 | 1): number => {
      let sum = 0;
      let weight = 0;
      for (let dz = -1; dz <= 0; dz++) {
        for (let dx = -1; dx <= 0; dx++) {
          const cx = bx + ox + dx;
          const cz = bz + oz + dz;
          if (isSameFluid(cx, by + 1, cz)) return 1.0;
          const h = fluidHeightAt(cx, by, cz);
          if (h >= 0) {
            const w = h >= 0.88 ? 10 : 1; // source blocks pull corners up smoothly like vanilla!
            sum += h * w;
            weight += w;
          } else if (this.volume.inBounds(cx, by, cz) && !this.getPaletteMeta(this.volume.getPaletteIndex(cx, by, cz)).opaque) {
            weight += 1;
          }
        }
      }
      return weight > 0 ? Math.max(0.11, Math.min(1.0, sum / weight)) : 0.888;
    };

    const sameUp = isSameFluid(bx, by + 1, bz);
    const h00 = sameUp ? 1.0 : cornerHeight(0, 0);
    const h10 = sameUp ? 1.0 : cornerHeight(1, 0);
    const h11 = sameUp ? 1.0 : cornerHeight(1, 1);
    const h01 = sameUp ? 1.0 : cornerHeight(0, 1);

    const isFlowing = Math.abs(h00 - h10) > 0.02 || Math.abs(h00 - h01) > 0.02 || Math.abs(h11 - h00) > 0.02;
    const topUv = isWater
      ? isFlowing
        ? this.waterFlowUv
        : this.waterStillUv
      : isFlowing
        ? this.lavaFlowUv
        : this.lavaStillUv;
    const topFrames = isWater
      ? isFlowing
        ? this.waterFlowFrames
        : this.waterStillFrames
      : isFlowing
        ? this.lavaFlowFrames
        : this.lavaStillFrames;
    const sideUv = isWater ? this.waterFlowUv : this.lavaFlowUv;
    const sideFrames = isWater ? this.waterFlowFrames : this.lavaFlowFrames;

    const [blR, blG, blB] = this.sampler.sampleBlockLight(bx, by, bz);
    const sky = Math.max(this.sampler.sampleSkyLight(bx, by, bz), this.sampler.sampleSkyLight(bx, by + 1, bz));
    const mat = isWater ? MATERIAL_WATER : MATERIAL_EMISSIVE;
    const colR = isWater ? (isBubbleCol ? 0.36 : 0.24) : 1.0;
    const colG = isWater ? (isBubbleCol ? 0.72 : 0.56) : 1.0;
    const colB = isWater ? 1.0 : 1.0;
    const emitBoost = isWater ? 0 : 0.96;
    const flags = isBubbleCol ? FLAG_BUBBLE_COL : 0;

    const emitFluidQuad = (
      pts: Array<[number, number, number]>,
      nx: number,
      ny: number,
      nz: number,
      uvRect: [number, number, number, number],
      frames: number,
      vTopScale = 1.0
    ) => {
      writer.ensureCapacity(1);
      const vBase = writer.quadCount++ * 4;
      const [u0, v0, u1, v1] = uvRect;
      const vMid = v0 + (v1 - v0) * Math.max(0.05, Math.min(1, vTopScale));
      const fUvs: Array<[number, number]> = [
        [u0, v0],
        [u0, vMid],
        [u1, vMid],
        [u1, v0],
      ];
      for (let vi = 0; vi < 4; vi++) {
        const p = pts[vi];
        writer.expandPoint(p[0], p[1], p[2]);
        writer.writeVertex(
          vBase + vi,
          p[0],
          p[1],
          p[2],
          fUvs[vi][0],
          fUvs[vi][1],
          u0,
          v0,
          u1,
          v1,
          colR,
          colG,
          colB,
          false,
          nx,
          ny,
          nz,
          mat,
          blR,
          blG,
          blB,
          sky,
          1.0,
          emitBoost,
          frames,
          flags
        );
      }
    };

    // 1. Top surface (+Y) if no same fluid directly above!
    if (!sameUp) {
      // Compute true sloped top normal via cross product
      const e1x = 0;
      const e1y = h01 - h00;
      const e1z = 1;
      const e2x = 1;
      const e2y = h10 - h00;
      const e2z = 0;
      let tnx = e1y * e2z - e1z * e2y;
      let tny = e1z * e2x - e1x * e2z;
      let tnz = e1x * e2y - e1y * e2x;
      const nLen = Math.hypot(tnx, tny, tnz) || 1;
      tnx /= nLen;
      tny /= nLen;
      tnz /= nLen;

      emitFluidQuad(
        [
          [bx, by + h00, bz],
          [bx, by + h01, bz + 1],
          [bx + 1, by + h11, bz + 1],
          [bx + 1, by + h10, bz],
        ],
        tnx,
        tny,
        tnz,
        topUv,
        topFrames,
        1.0
      );
    }

    // 2. Bottom surface (-Y) if exposed
    if (!isSameFluid(bx, by - 1, bz) && !this.isOpaqueNeighbor(bx, by - 1, bz)) {
      emitFluidQuad(
        [
          [bx, by, bz + 1],
          [bx, by, bz],
          [bx + 1, by, bz],
          [bx + 1, by, bz + 1],
        ],
        0,
        -1,
        0,
        topUv,
        topFrames,
        1.0
      );
    }

    // 3. 4 Side walls — draw whenever neighbor is NOT opaque AND (not same fluid OR neighbor top is lower!)
    const sideDefs: Array<{
      dx: number;
      dz: number;
      nx: number;
      nz: number;
      a: [number, number, number];
      b: [number, number, number];
      c: [number, number, number];
      d: [number, number, number];
      hMax: number;
    }> = [
      // -X (west)
      {
        dx: -1,
        dz: 0,
        nx: -1,
        nz: 0,
        a: [bx, by + h00, bz],
        b: [bx, by, bz],
        c: [bx, by, bz + 1],
        d: [bx, by + h01, bz + 1],
        hMax: Math.max(h00, h01),
      },
      // +X (east)
      {
        dx: 1,
        dz: 0,
        nx: 1,
        nz: 0,
        a: [bx + 1, by + h11, bz + 1],
        b: [bx + 1, by, bz + 1],
        c: [bx + 1, by, bz],
        d: [bx + 1, by + h10, bz],
        hMax: Math.max(h10, h11),
      },
      // -Z (north)
      {
        dx: 0,
        dz: -1,
        nx: 0,
        nz: -1,
        a: [bx + 1, by + h10, bz],
        b: [bx + 1, by, bz],
        c: [bx, by, bz],
        d: [bx, by + h00, bz],
        hMax: Math.max(h00, h10),
      },
      // +Z (south)
      {
        dx: 0,
        dz: 1,
        nx: 0,
        nz: 1,
        a: [bx, by + h01, bz + 1],
        b: [bx, by, bz + 1],
        c: [bx + 1, by, bz + 1],
        d: [bx + 1, by + h11, bz + 1],
        hMax: Math.max(h01, h11),
      },
    ];

    for (const s of sideDefs) {
      const nx = bx + s.dx;
      const nz = bz + s.dz;
      if (this.isOpaqueNeighbor(nx, by, nz)) continue;
      const nbSame = isSameFluid(nx, by, nz);
      if (nbSame) {
        // Still emit exposed drop step if neighbor fluid surface is meaningfully lower!
        const nbH = fluidHeightAt(nx, by, nz);
        if (nbH >= s.hMax - 0.04) continue;
      }
      emitFluidQuad([s.a, s.b, s.c, s.d], s.nx, 0, s.nz, sideUv, sideFrames, s.hMax);
    }
  }

  /**
   * Custom Seamless Chest & Double Chest Mesher (single, left, right — zero 2px gap!)
   * + Undyed Shulker Box mesher!
   */
  private emitChestOrShulker(
    bx: number,
    by: number,
    bz: number,
    entry: PaletteRenderMeta,
    writer: PackedChunkWriter
  ): void {
    const meta = this.resources.atlasMeta;
    const [blR, blG, blB] = this.sampler.sampleBlockLight(bx, by, bz);
    const sky = Math.max(this.sampler.sampleSkyLight(bx, by, bz), this.sampler.sampleSkyLight(bx, by + 1, bz));

    if (entry.isUndyedShulker) {
      const rect = meta?.rects['entity/shulker/shulker'];
      const ts = meta?.texSize ?? 2048;
      const u0 = rect ? rect[0] / ts : 0;
      const v0 = rect ? rect[1] / ts : 0;
      const px = (x: number, y: number, w: number, h: number): [number, number, number, number] => [
        u0 + x / ts,
        v0 + y / ts,
        u0 + (x + w) / ts,
        v0 + (y + h) / ts,
      ];
      emitTexturedBox(
        writer,
        bx,
        by,
        bz,
        0,
        0,
        0,
        1,
        1,
        1,
        [px(16, 0, 16, 16), px(32, 0, 16, 16), px(0, 16, 16, 16), px(32, 16, 16, 16), px(16, 16, 16, 16), px(48, 16, 16, 16)],
        1,
        1,
        1,
        0,
        blR,
        blG,
        blB,
        sky,
        1.0
      );
      return;
    }

    // Chest / Trapped Chest / Ender Chest!
    const n = entry.state.name;
    const type = entry.state.properties.type ?? 'single';
    const facing = entry.state.properties.facing ?? 'south';
    let texKey = 'entity/chest/normal';
    if (n === 'minecraft:ender_chest') texKey = 'entity/chest/ender';
    else if (n === 'minecraft:trapped_chest') {
      texKey = type === 'left' ? 'entity/chest/trapped_left' : type === 'right' ? 'entity/chest/trapped_right' : 'entity/chest/trapped';
    } else {
      texKey = type === 'left' ? 'entity/chest/normal_left' : type === 'right' ? 'entity/chest/normal_right' : 'entity/chest/normal';
    }

    const rect = meta?.rects[texKey] ?? meta?.rects['entity/chest/normal'];
    const ts = meta?.texSize ?? 2048;
    const baseU = rect ? rect[0] / ts : 0;
    const baseV = rect ? rect[1] / ts : 0;
    const sub = (x: number, y: number, w: number, h: number): [number, number, number, number] => [
      baseU + x / ts,
      baseV + y / ts,
      baseU + (x + w) / ts,
      baseV + (y + h) / ts,
    ];

    // Extend seamlessly to 0 or 16 on the joined side of a double chest!
    const pad = 1 / 16;
    let x0 = pad;
    let x1 = 1 - pad;
    let z0 = pad;
    let z1 = 1 - pad;
    if (type === 'left' || type === 'right') {
      // Partner direction matches Mojang ChestBlock.getConnectedDirection (left joins CW, right joins CCW)
      const extendEast = (facing === 'north' && type === 'left') || (facing === 'south' && type === 'right');
      const extendWest = (facing === 'south' && type === 'left') || (facing === 'north' && type === 'right');
      const extendSouth = (facing === 'east' && type === 'left') || (facing === 'west' && type === 'right');
      const extendNorth = (facing === 'west' && type === 'left') || (facing === 'east' && type === 'right');
      if (extendEast) x1 = 1.0;
      if (extendWest) x0 = 0.0;
      if (extendSouth) z1 = 1.0;
      if (extendNorth) z0 = 0.0;
    }

    // Minecraft 64x64 chest atlas layout: lid top (14,0,14x14), body sides (0..56, 33..43), front latch!
    const wPx = type === 'single' ? 14 : 15;
    const topUv = sub(14, 0, wPx, 14);
    const botUv = sub(28, 19, wPx, 14);
    const sideUv = sub(0, 33, 14, 10);
    const frontUv = sub(14, 33, wPx, 10);

    // Map front texture to facing face
    const faceUvs: Array<[number, number, number, number]> = [
      topUv, // +Y
      botUv, // -Y
      facing === 'west' ? frontUv : sideUv, // -X
      facing === 'east' ? frontUv : sideUv, // +X
      facing === 'north' ? frontUv : sideUv, // -Z
      facing === 'south' ? frontUv : sideUv, // +Z
    ];

    // Main chest body + lid (height 14/16 = 0.875)
    emitTexturedBox(
      writer,
      bx,
      by,
      bz,
      x0,
      0,
      z0,
      x1,
      14 / 16,
      z1,
      faceUvs,
      1,
      1,
      1,
      0,
      blR,
      blG,
      blB,
      sky,
      0.95
    );

    // Small golden clasp latch on the front face!
    const latchUv = sub(1, 1, 2, 4);
    let lx0 = 7 / 16;
    let lx1 = 9 / 16;
    let lz0 = 7 / 16;
    let lz1 = 9 / 16;
    if (facing === 'south') {
      lz0 = z1;
      lz1 = z1 + 1 / 16;
      if (type === 'left') { lx0 = 0; lx1 = 1 / 16; }
      else if (type === 'right') { lx0 = 15 / 16; lx1 = 1; }
    } else if (facing === 'north') {
      lz0 = z0 - 1 / 16;
      lz1 = z0;
      if (type === 'left') { lx0 = 15 / 16; lx1 = 1; }
      else if (type === 'right') { lx0 = 0; lx1 = 1 / 16; }
    } else if (facing === 'east') {
      lx0 = x1;
      lx1 = x1 + 1 / 16;
      if (type === 'left') { lz0 = 15 / 16; lz1 = 1; }
      else if (type === 'right') { lz0 = 0; lz1 = 1 / 16; }
    } else {
      lx0 = x0 - 1 / 16;
      lx1 = x0;
      if (type === 'left') { lz0 = 0; lz1 = 1 / 16; }
      else if (type === 'right') { lz0 = 15 / 16; lz1 = 1; }
    }

    emitTexturedBox(
      writer,
      bx,
      by,
      bz,
      lx0,
      7 / 16,
      lz0,
      lx1,
      11 / 16,
      lz1,
      [latchUv, latchUv, latchUv, latchUv, latchUv, latchUv],
      1,
      1,
      1,
      0,
      blR,
      blG,
      blB,
      sky,
      1.0
    );
  }

  private getGreedyKey(
    pIdx: number,
    mat: number,
    blR: number,
    blG: number,
    blB: number,
    sky: number,
    ao: number
  ): number {
    const qR = Math.round(blR * 15);
    const qG = Math.round(blG * 15);
    const qB = Math.round(blB * 15);
    const qSky = Math.round(sky * 15);
    const qAo = Math.round(ao * 10);
    const sig = `${pIdx}|${mat}|${qR}|${qG}|${qB}|${qSky}|${qAo}`;
    let id = this.keyLookup.get(sig);
    if (id === undefined) {
      id = this.keyTable.length + 1;
      this.keyLookup.set(sig, id);
      this.keyTable.push({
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
  }

  private emitGreedyQuad(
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
    entry: PaletteRenderMeta,
    mat: number,
    blR: number,
    blG: number,
    blB: number,
    sky: number,
    ao: number
  ): void {
    const axis = FACE_AXIS_DEFS[dirIdx];
    const [nx, ny, nz] = axis.normal;
    const base = [baseX, baseY, baseZ];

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
        ao,
        entry.emissiveBoost,
        proto.animFrames,
        entry.matFlags
      );
    }
    writer.expandBounds(minX, minY, minZ, maxX, maxY, maxZ);
  }

  private emitSingleFaceWithAo(
    writer: PackedChunkWriter,
    dirIdx: number,
    bx: number,
    by: number,
    bz: number,
    proto: SimpleFaceProto,
    entry: PaletteRenderMeta,
    mat: number,
    blR: number,
    blG: number,
    blB: number,
    sky: number,
    ao00: number,
    ao10: number,
    ao11: number,
    ao01: number
  ): void {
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
        aos[i],
        entry.emissiveBoost,
        proto.animFrames,
        entry.matFlags
      );
    }
    writer.expandBounds(bx, by, bz, bx + 1, by + 1, bz + 1);
  }

  /**
   * Builds opaque & transparent WebGL2ChunkBuckets for a single 16x16x16 chunk from explicit coords!
   */
  buildChunkFromCoords(
    cx: number,
    cy: number,
    cz: number,
    coords: number[],
    stats?: GreedyMeshStats,
    keepPackedBytes = false
  ): WebGL2ChunkBucket[] {
    this.syncPaletteCache();
    for (let d = 0; d < 7; d++) this.opaqueDirWriters[d].reset();
    this.transWriter.reset();
    this.sliceDirty.fill(0);
    this.keyLookup.clear();
    this.keyTable.length = 0;

    const baseX = cx << 4;
    const baseY = cy << 4;
    const baseZ = cz << 4;
    const chunkKey = packChunkKey(cx, cy, cz);

    for (let i = 0; i < coords.length; i += 4) {
      const bx = coords[i];
      const by = coords[i + 1];
      const bz = coords[i + 2];
      const pIdx = coords[i + 3];
      const entry = this.getPaletteMeta(pIdx);
      if (entry.isAir) continue;

      // Custom Neighbor-Aware Fluid Mesher (Water, Bubble Columns, Lava!)
      if (entry.isWaterFluid || entry.isLavaFluid) {
        if (entry.isWaterFluid) this.foundWater = true;
        this.emitFluidBlock(
          bx,
          by,
          bz,
          entry.isWaterFluid,
          entry.isBubbleColumn,
          entry.isWaterFluid ? this.transWriter : this.opaqueDirWriters[6]
        );
        continue;
      }

      // Custom Seamless Chest / Double Chest / Undyed Shulker Box!
      if (entry.isChestLike || entry.isUndyedShulker) {
        this.emitChestOrShulker(bx, by, bz, entry, this.opaqueDirWriters[6]);
        if (entry.waterloggedProp) {
          this.foundWater = true;
          this.emitFluidBlock(bx, by, bz, true, false, this.transWriter);
        }
        continue;
      }

      const cullMask =
        (this.shouldCullFace(entry, pIdx, bx, by + 1, bz) ? 1 : 0) |
        (this.shouldCullFace(entry, pIdx, bx, by - 1, bz) ? 2 : 0) |
        (this.shouldCullFace(entry, pIdx, bx - 1, by, bz) ? 4 : 0) |
        (this.shouldCullFace(entry, pIdx, bx + 1, by, bz) ? 8 : 0) |
        (this.shouldCullFace(entry, pIdx, bx, by, bz - 1) ? 16 : 0) |
        (this.shouldCullFace(entry, pIdx, bx, by, bz + 1) ? 32 : 0);

      if (cullMask === 63 && !entry.waterloggedProp) continue;

      const mat = this.sampler.getMaterialCode(bx, by, bz);
      if (mat === MATERIAL_WATER || entry.waterloggedProp) this.foundWater = true;

      let remainingMask = cullMask;
      if (entry.simpleFaces) {
        const [cR, cG, cB] = this.sampler.sampleBlockLight(bx, by, bz);
        const lx = bx - baseX;
        const ly = by - baseY;
        const lz = bz - baseZ;
        const local = [lx, ly, lz];

        for (let dirIdx = 0; dirIdx < 6; dirIdx++) {
          if ((cullMask & (1 << dirIdx)) !== 0) continue;
          const proto = entry.simpleFaces[dirIdx];
          if (!proto) continue;

          remainingMask |= 1 << dirIdx;

          const axis = FACE_AXIS_DEFS[dirIdx];
          const [nx, ny, nz] = axis.normal;
          const sx = bx + nx;
          const sy = by + ny;
          const sz = bz + nz;
          const [nR, nG, nB] = this.sampler.sampleBlockLight(sx, sy, sz);
          const blR = nR > cR ? nR : cR;
          const blG = nG > cG ? nG : cG;
          const blB = nB > cB ? nB : cB;
          const sky = this.sampler.sampleSkyLight(sx, sy, sz);

          let ao00 = 1.0;
          let ao10 = 1.0;
          let ao11 = 1.0;
          let ao01 = 1.0;
          if (mat !== MATERIAL_EMISSIVE) {
            const sampleC = (du: number, dv: number) => {
              const pt = [bx, by, bz];
              pt[axis.dAxis] += axis.sliceOffset;
              pt[axis.uAxis] += du;
              pt[axis.vAxis] += dv;
              return this.sampler.sampleCornerAo(bx, by, bz, pt[0], pt[1], pt[2], nx, ny, nz);
            };
            ao00 = sampleC(0, 0);
            ao10 = sampleC(1, 0);
            ao11 = sampleC(1, 1);
            ao01 = sampleC(0, 1);
          }

          if (ao00 === ao10 && ao10 === ao11 && ao11 === ao01) {
            const sliceIdx = local[axis.dAxis];
            const slot = dirIdx * 16 + sliceIdx;
            if (this.sliceDirty[slot] === 0) {
              this.sliceMasks[slot].fill(0);
              this.sliceDirty[slot] = 1;
            }
            const u = local[axis.uAxis];
            const v = local[axis.vAxis];
            this.sliceMasks[slot][v * 16 + u] = this.getGreedyKey(pIdx, mat, blR, blG, blB, sky, ao00);
          } else {
            this.emitSingleFaceWithAo(
              this.opaqueDirWriters[dirIdx],
              dirIdx,
              bx,
              by,
              bz,
              proto,
              entry,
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
            if (stats) stats.individualQuads++;
          }
        }
        if (remainingMask === 63) continue;
      }

      // Waterlogged host block: emit contained water fluid cleanly alongside block model!
      if (entry.waterloggedProp) {
        this.emitFluidBlock(bx, by, bz, true, false, this.transWriter);
      }

      // Complex / non-cube / sloped-rail / redstone model path
      const localQuads = this.getLocalQuads(pIdx, remainingMask);
      if (!localQuads || localQuads.length === 0) continue;

      const qCount = localQuads.length / (4 * FLOATS_PER_LOCAL_VERT);
      const isTrans = entry.semiTransparent;
      if (isTrans) this.transWriter.ensureCapacity(qCount);

      const [cR, cG, cB] = this.sampler.sampleBlockLight(bx, by, bz);
      // ALWAYS include centerSky for ALL non-opaque blocks (fixes dark sloped rails, hoppers, ladders, repeaters!)
      const centerSky = !entry.opaque || mat === MATERIAL_FOLIAGE || mat === MATERIAL_GLASS
        ? this.sampler.sampleSkyLight(bx, by, bz)
        : 0;
      const upSky = !entry.opaque ? this.sampler.sampleSkyLight(bx, by + 1, bz) : 0;

      let lo = 0;
      for (let qi = 0; qi < qCount; qi++) {
        const nx = localQuads[lo + 12];
        const ny = localQuads[lo + 13];
        const nz = localQuads[lo + 14];
        const target = isTrans
          ? this.transWriter
          : this.opaqueDirWriters[classifyNormalDir(nx, ny, nz)];
        if (!isTrans) target.ensureCapacity(1);
        const vBase = target.quadCount++ * 4;

        // Non-cardinal sloped normals (45-deg ascending rails, angled torches/levers):
        // NEVER round diagonally into floor block! Sample center & above light cleanly!
        const isSlopedNormal = Math.abs(nx) + Math.abs(ny) + Math.abs(nz) > 1.06;
        const sx = isSlopedNormal ? bx : bx + Math.round(nx);
        const sy = isSlopedNormal ? by + (ny >= -0.2 ? 1 : 0) : by + Math.round(ny);
        const sz = isSlopedNormal ? bz : bz + Math.round(nz);

        const [nR, nG, nB] = this.sampler.sampleBlockLight(sx, sy, sz);
        const blR = nR > cR ? nR : cR;
        const blG = nG > cG ? nG : cG;
        const blB = nB > cB ? nB : cB;
        const nSky = this.sampler.sampleSkyLight(sx, sy, sz);
        const sky = Math.max(nSky, centerSky, isSlopedNormal ? upSky : 0);

        const skipAo = mat === MATERIAL_EMISSIVE || entry.skipCornerAo || isSlopedNormal;
        const animFrames = lookupAnimFramesForUv(localQuads[lo + 8], localQuads[lo + 9], this.resources);

        for (let vi = 0; vi < 4; vi++) {
          const vx = localQuads[lo] + bx;
          const vy = localQuads[lo + 1] + by;
          const vz = localQuads[lo + 2] + bz;
          target.expandPoint(vx, vy, vz);
          const ao = skipAo
            ? 1.0
            : this.sampler.sampleCornerAo(bx, by, bz, vx, vy, vz, nx, ny, nz);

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
            ao,
            entry.emissiveBoost,
            animFrames,
            entry.matFlags
          );
          lo += FLOATS_PER_LOCAL_VERT;
        }
        if (stats) stats.individualQuads++;
      }
    }

    // Flush all 2D greedy-merged slices
    for (let dirIdx = 0; dirIdx < 6; dirIdx++) {
      for (let s = 0; s < 16; s++) {
        const slot = dirIdx * 16 + s;
        if (this.sliceDirty[slot] === 0) continue;
        const nRects = mergeGreedySlice16(this.sliceMasks[slot], this.mergedRects);
        for (let ri = 0; ri < nRects; ri++) {
          const rOff = ri * 5;
          const u0 = this.mergedRects[rOff];
          const v0 = this.mergedRects[rOff + 1];
          const w = this.mergedRects[rOff + 2];
          const h = this.mergedRects[rOff + 3];
          const keyId = this.mergedRects[rOff + 4];
          const entryKey = this.keyTable[keyId - 1];
          const palMeta = this.getPaletteMeta(entryKey.pIdx);
          const proto = palMeta.simpleFaces?.[dirIdx];
          if (!proto) continue;
          this.emitGreedyQuad(
            this.opaqueDirWriters[dirIdx],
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
            palMeta,
            entryKey.mat,
            entryKey.blR,
            entryKey.blG,
            entryKey.blB,
            entryKey.sky,
            entryKey.ao
          );
          if (stats) stats.greedyMergedFaces += w * h;
        }
      }
    }

    const out: WebGL2ChunkBucket[] = [];
    let opaqueTotal = 0;
    for (let d = 0; d < 7; d++) opaqueTotal += this.opaqueDirWriters[d].quadCount;
    if (opaqueTotal > 0) {
      if (stats) stats.totalQuads += opaqueTotal;
      out.push(uploadDirectionalChunk(this.gl, this.opaqueDirWriters, chunkKey, keepPackedBytes));
    }
    if (this.transWriter.quadCount > 0) {
      if (stats) stats.totalQuads += this.transWriter.quadCount;
      out.push(this.transWriter.upload(this.gl, chunkKey, true, false));
    }
    if (stats) stats.chunks++;
    return out;
  }

  /**
   * Synchronously remeshes a SINGLE 16x16x16 chunk for live 20 TPS simulation ticks (< 0.4ms)!
   */
  remeshSingleChunk(cx: number, cy: number, cz: number): WebGL2ChunkBucket[] {
    this.syncPaletteCache();
    const [sx, sy, sz] = this.volume.size;
    const x0 = Math.max(0, cx << 4);
    const y0 = Math.max(this.minY, cy << 4);
    const z0 = Math.max(0, cz << 4);
    const x1 = Math.min(sx - 1, x0 + 15);
    const y1 = Math.min(this.maxY, Math.min(sy - 1, (cy << 4) + 15));
    const z1 = Math.min(sz - 1, z0 + 15);

    const coords: number[] = [];
    for (let y = y0; y <= y1; y++) {
      for (let z = z0; z <= z1; z++) {
        for (let x = x0; x <= x1; x++) {
          if (!this.inVisible(x, y, z)) continue;
          const pIdx = this.volume.getPaletteIndex(x, y, z);
          if (pIdx <= 0) continue;
          const entry = this.getPaletteMeta(pIdx);
          if (entry.isAir) continue;
          if (
            entry.opaque &&
            this.isOpaqueNeighbor(x + 1, y, z) &&
            this.isOpaqueNeighbor(x - 1, y, z) &&
            this.isOpaqueNeighbor(x, y + 1, z) &&
            this.isOpaqueNeighbor(x, y - 1, z) &&
            this.isOpaqueNeighbor(x, y, z + 1) &&
            this.isOpaqueNeighbor(x, y, z - 1)
          ) {
            continue;
          }
          coords.push(x, y, z, pIdx);
        }
      }
    }

    if (coords.length === 0) return [];
    return this.buildChunkFromCoords(cx, cy, cz, coords);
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
  onContextReady?: (ctx: GreedyMesherContext) => void;
}

export function startWebGL2GreedyMesh(params: WebGL2StreamingParams): StreamingMeshJob {
  const { gl, volume, resources, sampler, minY, maxY, visibleBox, onBucketsBatch, onProgress, onContextReady } =
    params;

  let cancelled = false;
  let rafHandle: number | null = null;

  const ctx = new GreedyMesherContext(
    gl,
    volume,
    resources as ExtendedResources,
    sampler,
    minY,
    maxY,
    visibleBox
  );
  onContextReady?.(ctx);

  // Group surface-exposed blocks by 16x16x16 chunk
  const chunkBuckets = new Map<number, { cx: number; cy: number; cz: number; coords: number[] }>();
  let visibleBlocks = 0;

  const collectBlock = (x: number, y: number, z: number) => {
    if (!ctx.inVisible(x, y, z)) return;
    const pIdx = volume.getPaletteIndex(x, y, z);
    if (pIdx <= 0) return;
    const entry = ctx.getPaletteMeta(pIdx);
    if (entry.isAir) return;
    if (
      entry.opaque &&
      ctx.isOpaqueNeighbor(x + 1, y, z) &&
      ctx.isOpaqueNeighbor(x - 1, y, z) &&
      ctx.isOpaqueNeighbor(x, y + 1, z) &&
      ctx.isOpaqueNeighbor(x, y - 1, z) &&
      ctx.isOpaqueNeighbor(x, y, z + 1) &&
      ctx.isOpaqueNeighbor(x, y, z - 1)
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
  if (ctx.box && typeof maybeBoxIter.forEachNonAirInBox === 'function') {
    maybeBoxIter.forEachNonAirInBox(
      [ctx.box.minX, ctx.box.minY, ctx.box.minZ],
      [ctx.box.maxX, ctx.box.maxY, ctx.box.maxZ],
      collectBlock
    );
  } else {
    volume.forEachNonAir(collectBlock);
  }

  const chunkList = Array.from(chunkBuckets.values());
  const totalChunks = chunkList.length;
  let chunkCursor = 0;
  const stats: GreedyMeshStats = {
    totalQuads: 0,
    greedyMergedFaces: 0,
    individualQuads: 0,
    chunks: 0,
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
  const keepPackedForRegions = totalChunks > 48;

  const stepSlice = () => {
    if (cancelled) return;
    const t0 = performance.now();
    const batch: WebGL2ChunkBucket[] = [];

    while (chunkCursor < totalChunks) {
      const ch = chunkList[chunkCursor++];
      const built = ctx.buildChunkFromCoords(
        ch.cx,
        ch.cy,
        ch.cz,
        ch.coords,
        stats,
        keepPackedForRegions
      );
      for (let i = 0; i < built.length; i++) batch.push(built[i]);
      if (chunkCursor < totalChunks && performance.now() - t0 >= budgetMs) {
        break;
      }
    }

    const done = chunkCursor >= totalChunks;
    onBucketsBatch(batch, ctx.foundWater, done, { ...stats });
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
