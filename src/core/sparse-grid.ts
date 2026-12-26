import type {
  BlockMask,
  CanonicalBlockState,
  MaterialEntry,
  TileEntityData,
  Vec3,
  VoxelVolume,
} from './types.ts';
import { formatBlockState, sortProperties } from './registry/block-registry.ts';
import {
  AIR_STATE,
  VoxelGrid,
  accumulateMaterialEntry,
  finalizeMaterialEntries,
  isAirName,
  matchesBlockMask,
} from './voxel-grid.ts';

const CHUNK_SIZE = 16;
const CHUNK_VOLUME = CHUNK_SIZE * CHUNK_SIZE * CHUNK_SIZE; // 4096

/**
 * Sparse 16x16x16 chunked voxel volume supporting builds up to 1024x1024x1024
 * without allocating empty air space.
 */
export class SparseChunkGrid implements VoxelVolume {
  readonly size: Vec3;
  readonly palette: CanonicalBlockState[];
  private readonly paletteIndex: Map<string, number>;
  private readonly chunks = new Map<number, Uint16Array>();
  private readonly chunkCounts = new Map<number, number>();
  readonly tileEntities = new Map<number, TileEntityData>();
  private totalNonAir = 0;

  constructor(size: Vec3) {
    const sx = Math.max(1, Math.floor(size[0]));
    const sy = Math.max(1, Math.floor(size[1]));
    const sz = Math.max(1, Math.floor(size[2]));
    this.size = [sx, sy, sz];
    this.palette = [AIR_STATE];
    this.paletteIndex = new Map([[formatBlockState(AIR_STATE), 0]]);
  }

  get volume(): number {
    return this.size[0] * this.size[1] * this.size[2];
  }

  inBounds(x: number, y: number, z: number): boolean {
    return (
      x >= 0 &&
      y >= 0 &&
      z >= 0 &&
      x < this.size[0] &&
      y < this.size[1] &&
      z < this.size[2]
    );
  }

  index(x: number, y: number, z: number): number {
    return x + z * this.size[0] + y * this.size[0] * this.size[2];
  }

  coordsFromIndex(idx: number): Vec3 {
    const sx = this.size[0];
    const sz = this.size[2];
    const layer = sx * sz;
    const y = Math.floor(idx / layer);
    const rem = idx % layer;
    const z = Math.floor(rem / sx);
    const x = rem % sx;
    return [x, y, z];
  }

  private chunkKey(cx: number, cy: number, cz: number): number {
    // Supports 0..63 chunks per axis -> 1024x1024x1024 inside 18 safe bits
    return (cy << 12) | (cz << 6) | cx;
  }

  private getOrAddPaletteIndex(state: CanonicalBlockState): number {
    if (isAirName(state.name) && state.name === 'minecraft:air') {
      return 0;
    }
    const normalized: CanonicalBlockState = {
      name: state.name,
      properties: sortProperties(state.properties),
    };
    const key = formatBlockState(normalized);
    const existing = this.paletteIndex.get(key);
    if (existing !== undefined) return existing;
    const idx = this.palette.length;
    this.palette.push(normalized);
    this.paletteIndex.set(key, idx);
    return idx;
  }

  set(
    x: number,
    y: number,
    z: number,
    state: CanonicalBlockState,
    mask?: BlockMask
  ): boolean {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (!this.inBounds(ix, iy, iz)) return false;

    const cx = ix >> 4;
    const cy = iy >> 4;
    const cz = iz >> 4;
    const cKey = this.chunkKey(cx, cy, cz);
    const localIdx = (ix & 15) | ((iz & 15) << 4) | ((iy & 15) << 8);

    const chunk = this.chunks.get(cKey);
    const oldPIdx = chunk ? chunk[localIdx] : 0;

    if (mask && mask !== 'replace_all') {
      const current = this.palette[oldPIdx] ?? AIR_STATE;
      if (!matchesBlockMask(current, mask)) return false;
    }

    const pIdx = this.getOrAddPaletteIndex(state);
    if (oldPIdx === pIdx) return true;

    const wasNonAir = oldPIdx !== 0 && !isAirName(this.palette[oldPIdx].name);
    const nowNonAir = pIdx !== 0 && !isAirName(this.palette[pIdx].name);

    if (pIdx === 0) {
      if (!chunk) return true;
      chunk[localIdx] = 0;
      const nextCount = (this.chunkCounts.get(cKey) ?? 0) - 1;
      if (nextCount <= 0) {
        this.chunks.delete(cKey);
        this.chunkCounts.delete(cKey);
      } else {
        this.chunkCounts.set(cKey, nextCount);
      }
    } else {
      let targetChunk = chunk;
      if (!targetChunk) {
        targetChunk = new Uint16Array(CHUNK_VOLUME);
        this.chunks.set(cKey, targetChunk);
      }
      targetChunk[localIdx] = pIdx;
      if (oldPIdx === 0) {
        this.chunkCounts.set(cKey, (this.chunkCounts.get(cKey) ?? 0) + 1);
      }
    }

    const prevName = this.palette[oldPIdx]?.name;
    if (wasNonAir && !nowNonAir) {
      this.totalNonAir--;
      this.tileEntities.delete(this.index(ix, iy, iz));
    } else if (!wasNonAir && nowNonAir) {
      this.totalNonAir++;
    } else if (wasNonAir && nowNonAir && prevName !== state.name) {
      this.tileEntities.delete(this.index(ix, iy, iz));
    }

    return true;
  }

  getPaletteIndex(x: number, y: number, z: number): number {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (!this.inBounds(ix, iy, iz)) return 0;
    const chunk = this.chunks.get(this.chunkKey(ix >> 4, iy >> 4, iz >> 4));
    if (!chunk) return 0;
    return chunk[(ix & 15) | ((iz & 15) << 4) | ((iy & 15) << 8)];
  }

  get(x: number, y: number, z: number): CanonicalBlockState {
    const pIdx = this.getPaletteIndex(x, y, z);
    return this.palette[pIdx] ?? AIR_STATE;
  }

  getName(x: number, y: number, z: number): string {
    return this.get(x, y, z).name;
  }

  isAir(x: number, y: number, z: number): boolean {
    return isAirName(this.getName(x, y, z));
  }

  setTileEntity(pos: Vec3, data: Omit<TileEntityData, 'pos'>): void {
    const ix = Math.round(pos[0]);
    const iy = Math.round(pos[1]);
    const iz = Math.round(pos[2]);
    if (!this.inBounds(ix, iy, iz)) return;
    this.tileEntities.set(this.index(ix, iy, iz), {
      ...data,
      pos: [ix, iy, iz],
    });
  }

  getTileEntity(x: number, y: number, z: number): TileEntityData | undefined {
    if (!this.inBounds(x, y, z)) return undefined;
    return this.tileEntities.get(this.index(x, y, z));
  }

  getAllTileEntities(): TileEntityData[] {
    return Array.from(this.tileEntities.values());
  }

  countNonAir(): number {
    return this.totalNonAir;
  }

  getActiveChunkCount(): number {
    return this.chunks.size;
  }

  getActiveChunkCoords(): Vec3[] {
    const out: Vec3[] = [];
    for (const cKey of this.chunks.keys()) {
      const cx = cKey & 63;
      const cz = (cKey >>> 6) & 63;
      const cy = cKey >>> 12;
      out.push([cx, cy, cz]);
    }
    return out;
  }

  getNonAirBounds(): { min: Vec3; max: Vec3 } | null {
    if (this.totalNonAir === 0) return null;
    let minX = Infinity;
    let minY = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let maxZ = -Infinity;

    this.forEachNonAir((x, y, z) => {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (z < minZ) minZ = z;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      if (z > maxZ) maxZ = z;
    });

    if (minX === Infinity) return null;
    return {
      min: [minX, minY, minZ],
      max: [maxX, maxY, maxZ],
    };
  }

  forEachNonAir(
    cb: (x: number, y: number, z: number, state: CanonicalBlockState, idx: number) => void
  ): void {
    const [sx, sy, sz] = this.size;
    for (const [cKey, chunk] of this.chunks.entries()) {
      const bx = (cKey & 63) << 4;
      const bz = ((cKey >>> 6) & 63) << 4;
      const by = (cKey >>> 12) << 4;

      const xLim = Math.min(CHUNK_SIZE, sx - bx);
      const yLim = Math.min(CHUNK_SIZE, sy - by);
      const zLim = Math.min(CHUNK_SIZE, sz - bz);

      for (let ly = 0; ly < yLim; ly++) {
        const wy = by + ly;
        const yOff = ly << 8;
        for (let lz = 0; lz < zLim; lz++) {
          const wz = bz + lz;
          const yzOff = yOff | (lz << 4);
          for (let lx = 0; lx < xLim; lx++) {
            const pIdx = chunk[yzOff | lx];
            if (pIdx === 0) continue;
            const state = this.palette[pIdx];
            if (!isAirName(state.name)) {
              const wx = bx + lx;
              cb(wx, wy, wz, state, this.index(wx, wy, wz));
            }
          }
        }
      }
    }
  }

  forEachNonAirInBox(
    min: Vec3,
    max: Vec3,
    cb: (x: number, y: number, z: number, state: CanonicalBlockState, idx: number) => void
  ): void {
    const x0 = Math.max(0, Math.min(min[0], max[0]));
    const y0 = Math.max(0, Math.min(min[1], max[1]));
    const z0 = Math.max(0, Math.min(min[2], max[2]));
    const x1 = Math.min(this.size[0] - 1, Math.max(min[0], max[0]));
    const y1 = Math.min(this.size[1] - 1, Math.max(min[1], max[1]));
    const z1 = Math.min(this.size[2] - 1, Math.max(min[2], max[2]));
    if (x0 > x1 || y0 > y1 || z0 > z1) return;

    const cx0 = x0 >> 4;
    const cy0 = y0 >> 4;
    const cz0 = z0 >> 4;
    const cx1 = x1 >> 4;
    const cy1 = y1 >> 4;
    const cz1 = z1 >> 4;

    for (let cy = cy0; cy <= cy1; cy++) {
      const by = cy << 4;
      const lyMin = Math.max(0, y0 - by);
      const lyMax = Math.min(15, y1 - by);
      for (let cz = cz0; cz <= cz1; cz++) {
        const bz = cz << 4;
        const lzMin = Math.max(0, z0 - bz);
        const lzMax = Math.min(15, z1 - bz);
        for (let cx = cx0; cx <= cx1; cx++) {
          const chunk = this.chunks.get(this.chunkKey(cx, cy, cz));
          if (!chunk) continue;
          const bx = cx << 4;
          const lxMin = Math.max(0, x0 - bx);
          const lxMax = Math.min(15, x1 - bx);

          for (let ly = lyMin; ly <= lyMax; ly++) {
            const wy = by + ly;
            const yOff = ly << 8;
            for (let lz = lzMin; lz <= lzMax; lz++) {
              const wz = bz + lz;
              const yzOff = yOff | (lz << 4);
              for (let lx = lxMin; lx <= lxMax; lx++) {
                const pIdx = chunk[yzOff | lx];
                if (pIdx === 0) continue;
                const st = this.palette[pIdx];
                if (!isAirName(st.name)) {
                  const wx = bx + lx;
                  cb(wx, wy, wz, st, this.index(wx, wy, wz));
                }
              }
            }
          }
        }
      }
    }
  }

  /**
   * Copies all non-air blocks & tile entities within [from..to] into a normalized dense VoxelGrid [0..w-1, ...].
   */
  extractSubGrid(from: Vec3, to: Vec3): VoxelGrid {
    const x0 = Math.max(0, Math.min(from[0], to[0]));
    const y0 = Math.max(0, Math.min(from[1], to[1]));
    const z0 = Math.max(0, Math.min(from[2], to[2]));
    const x1 = Math.min(this.size[0] - 1, Math.max(from[0], to[0]));
    const y1 = Math.min(this.size[1] - 1, Math.max(from[1], to[1]));
    const z1 = Math.min(this.size[2] - 1, Math.max(from[2], to[2]));

    const sub = new VoxelGrid([
      Math.max(1, x1 - x0 + 1),
      Math.max(1, y1 - y0 + 1),
      Math.max(1, z1 - z0 + 1),
    ]);

    this.forEachNonAirInBox([x0, y0, z0], [x1, y1, z1], (wx, wy, wz, state, idx) => {
      sub.set(wx - x0, wy - y0, wz - z0, state);
      const te = this.tileEntities.get(idx);
      if (te) {
        sub.setTileEntity([wx - x0, wy - y0, wz - z0], {
          id: te.id,
          signLines: te.signLines ? [...te.signLines] : undefined,
          items: te.items ? te.items.map((it) => ({ ...it })) : undefined,
          extraNbt: te.extraNbt ? structuredClone(te.extraNbt) : undefined,
        });
      }
    });

    return sub;
  }

  computeBillOfMaterials(): MaterialEntry[] {
    const counts = new Map<string, { block: string; count: number }>();
    this.forEachNonAir((_x, _y, _z, st) => {
      accumulateMaterialEntry(counts, st);
    });
    return finalizeMaterialEntries(counts);
  }
}
