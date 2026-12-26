import type {
  BlockMask,
  CanonicalBlockState,
  MaterialEntry,
  TileEntityData,
  Vec3,
  VoxelVolume,
} from './types.ts';
import { blockToSurvivalItem } from './registry/aliases.ts';
import { formatBlockState, sortProperties } from './registry/block-registry.ts';

export const AIR_STATE: CanonicalBlockState = {
  name: 'minecraft:air',
  properties: {},
};

export function isAirName(name: string): boolean {
  return name === 'minecraft:air' || name === 'minecraft:cave_air' || name === 'minecraft:void_air';
}

export function matchesBlockMask(current: CanonicalBlockState, mask?: BlockMask): boolean {
  if (!mask || mask === 'replace_all') return true;
  if (mask === 'only_air') return isAirName(current.name);
  if (mask === 'only_solid') return !isAirName(current.name);
  if (typeof mask === 'object') {
    const matchesName = (list: string[]) =>
      list.some((raw) => {
        const m = raw.trim().toLowerCase();
        return m === current.name || `minecraft:${m}` === current.name;
      });
    if (Array.isArray(mask.only) && mask.only.length > 0 && !matchesName(mask.only)) {
      return false;
    }
    if (Array.isArray(mask.except) && mask.except.length > 0 && matchesName(mask.except)) {
      return false;
    }
  }
  return true;
}

export function accumulateMaterialEntry(
  counts: Map<string, { block: string; count: number }>,
  state: CanonicalBlockState
): void {
  const itemSpec = blockToSurvivalItem(state);
  if (!itemSpec) return;
  const cur = counts.get(itemSpec.item);
  if (cur) {
    cur.count += itemSpec.count;
  } else {
    counts.set(itemSpec.item, { block: state.name, count: itemSpec.count });
  }
}

export function finalizeMaterialEntries(
  counts: Map<string, { block: string; count: number }>
): MaterialEntry[] {
  const entries: MaterialEntry[] = [];
  for (const [item, info] of counts.entries()) {
    entries.push({
      block: info.block,
      item,
      count: info.count,
      stacks: Math.floor(info.count / 64),
      remainder: info.count % 64,
      shulkers: Number((info.count / 1728).toFixed(2)),
    });
  }
  entries.sort((a, b) => b.count - a.count || a.item.localeCompare(b.item));
  return entries;
}

export class VoxelGrid implements VoxelVolume {
  readonly size: Vec3;
  readonly data: Uint16Array;
  readonly palette: CanonicalBlockState[];
  private readonly paletteIndex: Map<string, number>;
  private readonly stateObjCache = new WeakMap<CanonicalBlockState, number>();
  readonly tileEntities: Map<number, TileEntityData>;
  private nonAirMinY: number;
  private nonAirMaxY: number;

  constructor(size: Vec3) {
    const sx = Math.max(1, Math.floor(size[0]));
    const sy = Math.max(1, Math.floor(size[1]));
    const sz = Math.max(1, Math.floor(size[2]));
    this.size = [sx, sy, sz];
    this.data = new Uint16Array(sx * sy * sz);
    this.palette = [AIR_STATE];
    this.paletteIndex = new Map([[formatBlockState(AIR_STATE), 0]]);
    this.tileEntities = new Map();
    this.nonAirMinY = sy;
    this.nonAirMaxY = -1;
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
    const layerSize = sx * sz;
    const y = Math.floor(idx / layerSize);
    const rem = idx % layerSize;
    const z = Math.floor(rem / sx);
    const x = rem % sx;
    return [x, y, z];
  }

  private getOrAddPaletteIndex(state: CanonicalBlockState): number {
    if (isAirName(state.name) && state.name === 'minecraft:air') {
      return 0;
    }
    const fastIdx = this.stateObjCache.get(state);
    if (fastIdx !== undefined) return fastIdx;
    const normalized: CanonicalBlockState = {
      name: state.name,
      properties: sortProperties(state.properties),
    };
    const key = formatBlockState(normalized);
    const existing = this.paletteIndex.get(key);
    if (existing !== undefined) {
      this.stateObjCache.set(state, existing);
      return existing;
    }
    const idx = this.palette.length;
    this.palette.push(normalized);
    this.paletteIndex.set(key, idx);
    this.stateObjCache.set(state, idx);
    this.stateObjCache.set(normalized, idx);
    return idx;
  }

  /**
   * Sets a voxel at integer coordinates. Returns true if inside bounds and written,
   * false if skipped by mask or out of bounds.
   */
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

    const idx = this.index(ix, iy, iz);
    if (mask && mask !== 'replace_all') {
      const current = this.palette[this.data[idx]];
      if (!matchesBlockMask(current, mask)) return false;
    }

    const prevState = this.palette[this.data[idx]];
    const pIdx = this.getOrAddPaletteIndex(state);
    this.data[idx] = pIdx;
    if (pIdx !== 0) {
      if (iy < this.nonAirMinY) this.nonAirMinY = iy;
      if (iy > this.nonAirMaxY) this.nonAirMaxY = iy;
    }

    // Drop stale tile entity if block was replaced by air or a different block type
    const existingTe = this.tileEntities.get(idx);
    if (existingTe && (isAirName(state.name) || (prevState && prevState.name !== state.name))) {
      this.tileEntities.delete(idx);
    }
    return true;
  }

  getPaletteIndex(x: number, y: number, z: number): number {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (!this.inBounds(ix, iy, iz)) return 0;
    return this.data[this.index(ix, iy, iz)];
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
    const idx = this.index(ix, iy, iz);
    this.tileEntities.set(idx, {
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
    if (this.nonAirMaxY < this.nonAirMinY) return 0;
    const layerSize = this.size[0] * this.size[2];
    const start = this.nonAirMinY * layerSize;
    const end = (this.nonAirMaxY + 1) * layerSize;
    const data = this.data;
    const palette = this.palette;
    let count = 0;
    for (let i = start; i < end; i++) {
      const pIdx = data[i];
      if (pIdx !== 0 && !isAirName(palette[pIdx].name)) {
        count++;
      }
    }
    return count;
  }

  forEachNonAir(
    cb: (x: number, y: number, z: number, state: CanonicalBlockState, idx: number) => void
  ): void {
    if (this.nonAirMaxY < this.nonAirMinY) return;
    const sx = this.size[0];
    const sz = this.size[2];
    const minY = this.nonAirMinY;
    const maxY = this.nonAirMaxY;
    const data = this.data;
    const palette = this.palette;
    let idx = minY * sx * sz;
    for (let y = minY; y <= maxY; y++) {
      for (let z = 0; z < sz; z++) {
        for (let x = 0; x < sx; x++) {
          const pIdx = data[idx];
          if (pIdx !== 0) {
            const state = palette[pIdx];
            if (!isAirName(state.name)) {
              cb(x, y, z, state, idx);
            }
          }
          idx++;
        }
      }
    }
  }

  /**
   * Computes a survival-accurate Bill of Materials, collapsing double slabs (2 items),
   * upper/lower door halves (1 item), bed head/foot (1 item), and wall variants.
   */
  computeBillOfMaterials(): MaterialEntry[] {
    if (this.nonAirMaxY < this.nonAirMinY) return [];
    const counts = new Map<string, { block: string; count: number }>();
    const layerSize = this.size[0] * this.size[2];
    const start = this.nonAirMinY * layerSize;
    const end = (this.nonAirMaxY + 1) * layerSize;
    const data = this.data;
    const palette = this.palette;

    for (let i = start; i < end; i++) {
      const pIdx = data[i];
      if (pIdx === 0) continue;
      accumulateMaterialEntry(counts, palette[pIdx]);
    }

    return finalizeMaterialEntries(counts);
  }

  clone(): VoxelGrid {
    const copy = new VoxelGrid(this.size);
    copy.data.set(this.data);
    copy.nonAirMinY = this.nonAirMinY;
    copy.nonAirMaxY = this.nonAirMaxY;
    copy.palette.length = 0;
    copy.paletteIndex.clear();
    for (let i = 0; i < this.palette.length; i++) {
      const clonedState: CanonicalBlockState = {
        name: this.palette[i].name,
        properties: { ...this.palette[i].properties },
      };
      copy.palette.push(clonedState);
      copy.paletteIndex.set(formatBlockState(clonedState), i);
    }
    for (const [idx, te] of this.tileEntities.entries()) {
      copy.tileEntities.set(idx, {
        ...te,
        pos: [...te.pos] as Vec3,
        signLines: te.signLines ? [...te.signLines] : undefined,
        items: te.items ? te.items.map((it) => ({ ...it })) : undefined,
        disabledSlots: te.disabledSlots ? [...te.disabledSlots] : undefined,
        extraNbt: te.extraNbt ? structuredClone(te.extraNbt) : undefined,
      });
    }
    return copy;
  }
}
