import { getBlockLightEmission } from '../../core/linter/spatial-linter.ts';
import { isFullSolidCube } from '../../core/compiler/auto-state.ts';
import type { CanonicalBlockState, Vec3, VoxelVolume } from '../../core/types.ts';
import { isAirName } from '../../core/voxel-grid.ts';

export const MATERIAL_SOLID = 0;
export const MATERIAL_EMISSIVE = 1;
export const MATERIAL_WATER = 2;
export const MATERIAL_FOLIAGE = 3;
export const MATERIAL_GLASS = 4;
export const MATERIAL_METALLIC = 5;

const DENSE_VOXEL_LIMIT = 2_000_000;

export interface LightSourceEntry {
  x: number;
  y: number;
  z: number;
  level: number;
  r: number;
  g: number;
  b: number;
}

export interface VoxelLightingSampler {
  readonly isDense: boolean;
  sampleBlockLight(x: number, y: number, z: number): [number, number, number];
  sampleSkyLight(x: number, y: number, z: number): number;
  sampleCornerAo(
    bx: number,
    by: number,
    bz: number,
    vx: number,
    vy: number,
    vz: number,
    nx: number,
    ny: number,
    nz: number
  ): number;
  getMaterialCode(x: number, y: number, z: number): number;
  /** Incrementally updates lighting after live simulation voxel mutations; returns extra dirty chunk keys. */
  patchVoxels?(changedPositions: Iterable<Vec3>): Set<number>;
}

export function getBlockLightColor(state: CanonicalBlockState): [number, number, number] {
  const n = state.name;
  if (
    n === 'minecraft:soul_lantern' ||
    n === 'minecraft:soul_torch' ||
    n === 'minecraft:soul_wall_torch' ||
    n === 'minecraft:soul_campfire' ||
    n === 'minecraft:soul_fire'
  ) {
    return [0.36, 0.85, 1.0];
  }
  if (n === 'minecraft:sea_lantern' || n === 'minecraft:beacon' || n === 'minecraft:conduit') {
    return [0.64, 0.94, 1.0];
  }
  if (n === 'minecraft:pearlescent_froglight') {
    return [1.0, 0.78, 0.94];
  }
  if (n === 'minecraft:verdant_froglight') {
    return [0.66, 1.0, 0.74];
  }
  if (n === 'minecraft:end_rod') {
    return [0.95, 0.93, 1.0];
  }
  if (
    n === 'minecraft:redstone_torch' ||
    n === 'minecraft:redstone_wall_torch' ||
    n === 'minecraft:repeater' ||
    n === 'minecraft:magma_block'
  ) {
    return [1.0, 0.28, 0.16];
  }
  if (n === 'minecraft:furnace' || n === 'minecraft:blast_furnace' || n === 'minecraft:smoker') {
    return state.properties.lit === 'true' ? [1.0, 0.58, 0.22] : [0, 0, 0];
  }
  if (n === 'minecraft:copper_bulb' || n.endsWith('_copper_bulb')) {
    return state.properties.lit === 'true' ? [1.0, 0.64, 0.32] : [0, 0, 0];
  }
  if (n === 'minecraft:lava') {
    return [1.0, 0.44, 0.14];
  }
  if (n === 'minecraft:ochre_froglight') {
    return [1.0, 0.86, 0.54];
  }
  return [1.0, 0.74, 0.40];
}

export function getEffectiveBlockLightLevel(state: CanonicalBlockState): number {
  const n = state.name;
  if (n === 'minecraft:copper_bulb' || n.endsWith('_copper_bulb')) {
    if (state.properties.lit !== 'true') return 0;
    if (n.includes('oxidized')) return 4;
    if (n.includes('weathered')) return 8;
    if (n.includes('exposed')) return 12;
    return 15;
  }
  if (n === 'minecraft:soul_fire') return 10;
  if (n === 'minecraft:fire') return 15;
  return getBlockLightEmission(state);
}

/**
 * Computes per-block emissive glow intensity (0..1) packed into packed vertex `aAoMisc.g`.
 * Scales cleanly so light-15 lava/glowstone/lanterns glow warmly, magma stays subtle,
 * and active redstone circuits (dust 1..15, lit repeaters/comparators/observers/powered rails)
 * glow crisp crimson even inside dark rooms and moonlight!
 */
export function getBlockEmissiveBoost(state: CanonicalBlockState): number {
  const n = state.name;
  if (n === 'minecraft:redstone_wire') {
    const p = parseInt(state.properties.power ?? '0', 10) || 0;
    return p > 0 ? 0.28 + (p / 15) * 0.72 : 0;
  }
  if (n === 'minecraft:repeater' || n === 'minecraft:comparator') {
    return state.properties.powered === 'true' ? 0.58 : 0;
  }
  if (n === 'minecraft:observer') {
    return state.properties.powered === 'true' ? 0.52 : 0;
  }
  if (n === 'minecraft:powered_rail' || n === 'minecraft:detector_rail' || n === 'minecraft:activator_rail') {
    return state.properties.powered === 'true' ? 0.45 : 0;
  }
  const lvl = getEffectiveBlockLightLevel(state);
  if (lvl <= 0) return 0;
  if (n === 'minecraft:magma_block') return 0.34;
  return Math.max(0.28, Math.min(1.0, lvl / 15));
}

export function classifyBlockMaterial(state: CanonicalBlockState): number {
  const n = state.name;
  if (isAirName(n)) return MATERIAL_SOLID;
  if (getEffectiveBlockLightLevel(state) > 0) return MATERIAL_EMISSIVE;
  if (n === 'minecraft:water' || n === 'minecraft:bubble_column') return MATERIAL_WATER;
  if (
    n === 'minecraft:glass' ||
    n === 'minecraft:tinted_glass' ||
    n === 'minecraft:glass_pane' ||
    n.endsWith('_stained_glass') ||
    n.endsWith('_stained_glass_pane') ||
    n === 'minecraft:ice' ||
    n === 'minecraft:frosted_ice'
  ) {
    return MATERIAL_GLASS;
  }
  if (
    n.endsWith('_leaves') ||
    n === 'minecraft:short_grass' ||
    n === 'minecraft:tall_grass' ||
    n === 'minecraft:fern' ||
    n === 'minecraft:large_fern' ||
    n === 'minecraft:vine' ||
    n === 'minecraft:pale_hanging_moss' ||
    n === 'minecraft:azalea' ||
    n === 'minecraft:flowering_azalea' ||
    n === 'minecraft:sweet_berry_bush' ||
    n === 'minecraft:lily_pad' ||
    n === 'minecraft:sugar_cane' ||
    n === 'minecraft:bamboo' ||
    n === 'minecraft:wheat' ||
    n === 'minecraft:poppy' ||
    n === 'minecraft:dandelion' ||
    n === 'minecraft:cornflower' ||
    n === 'minecraft:oxeye_daisy' ||
    n === 'minecraft:blue_orchid' ||
    n === 'minecraft:allium' ||
    n === 'minecraft:lily_of_the_valley' ||
    n === 'minecraft:closed_eyeblossom' ||
    n === 'minecraft:open_eyeblossom' ||
    n === 'minecraft:rose_bush' ||
    n === 'minecraft:peony' ||
    n === 'minecraft:lilac' ||
    n === 'minecraft:sunflower' ||
    n.endsWith('_tulip') ||
    n.endsWith('_sapling')
  ) {
    return MATERIAL_FOLIAGE;
  }
  if (
    n.includes('copper') ||
    n.includes('iron_') ||
    n === 'minecraft:iron_block' ||
    n === 'minecraft:gold_block' ||
    n === 'minecraft:raw_gold_block' ||
    n === 'minecraft:diamond_block' ||
    n === 'minecraft:emerald_block' ||
    n === 'minecraft:netherite_block' ||
    n === 'minecraft:amethyst_block' ||
    n === 'minecraft:budding_amethyst' ||
    n === 'minecraft:prismarine_bricks' ||
    n === 'minecraft:dark_prismarine' ||
    n === 'minecraft:chain' ||
    n === 'minecraft:anvil' ||
    n === 'minecraft:bell' ||
    n === 'minecraft:gilded_blackstone' ||
    n.startsWith('minecraft:polished_') ||
    n.startsWith('minecraft:smooth_quartz') ||
    n === 'minecraft:quartz_block' ||
    n === 'minecraft:quartz_pillar' ||
    n === 'minecraft:glazed_terracotta' ||
    n.endsWith('_glazed_terracotta')
  ) {
    return MATERIAL_METALLIC;
  }
  return MATERIAL_SOLID;
}

function isOpaqueLightBlocker(state: CanonicalBlockState): boolean {
  const n = state.name;
  if (isAirName(n)) return false;
  if (
    n === 'minecraft:glass' ||
    n === 'minecraft:glass_pane' ||
    n.endsWith('_stained_glass') ||
    n.endsWith('_stained_glass_pane') ||
    n.endsWith('_leaves') ||
    n === 'minecraft:water' ||
    n === 'minecraft:bubble_column' ||
    n === 'minecraft:ice' ||
    n.endsWith('_grate') ||
    n === 'minecraft:iron_bars' ||
    n === 'minecraft:chain' ||
    n.endsWith('_fence') ||
    n.endsWith('_fence_gate')
  ) {
    return false;
  }
  return isFullSolidCube(state);
}

function isAoOccluder(state: CanonicalBlockState): boolean {
  const n = state.name;
  if (isAirName(n)) return false;
  if (
    n === 'minecraft:water' ||
    n === 'minecraft:bubble_column' ||
    n === 'minecraft:lava' ||
    n === 'minecraft:glass' ||
    n === 'minecraft:glass_pane' ||
    n.endsWith('_stained_glass') ||
    n.endsWith('_stained_glass_pane') ||
    n === 'minecraft:ice'
  ) {
    return false;
  }
  return isFullSolidCube(state);
}

const AO_CURVE = [0.40, 0.62, 0.82, 1.0];

function computeCornerAoFromVolume(
  volume: VoxelVolume,
  inVisible: (x: number, y: number, z: number) => boolean,
  opaqueMask: boolean[],
  bx: number,
  by: number,
  bz: number,
  vx: number,
  vy: number,
  vz: number,
  nx: number,
  ny: number,
  nz: number
): number {
  const anX = Math.abs(nx);
  const anY = Math.abs(ny);
  const anZ = Math.abs(nz);

  let stepX = 0;
  let stepY = 0;
  let stepZ = 0;
  if (anX >= anY && anX >= anZ) {
    stepX = nx >= 0 ? 1 : -1;
  } else if (anY >= anX && anY >= anZ) {
    stepY = ny >= 0 ? 1 : -1;
  } else {
    stepZ = nz >= 0 ? 1 : -1;
  }

  const fx = bx + stepX;
  const fy = by + stepY;
  const fz = bz + stepZ;

  // Determine the two tangent axes perpendicular to the dominant normal
  let u: Vec3;
  let v: Vec3;
  let su: number;
  let sv: number;
  if (stepX !== 0) {
    u = [0, 1, 0];
    v = [0, 0, 1];
    su = vy > by + 0.5 ? 1 : -1;
    sv = vz > bz + 0.5 ? 1 : -1;
  } else if (stepY !== 0) {
    u = [1, 0, 0];
    v = [0, 0, 1];
    su = vx > bx + 0.5 ? 1 : -1;
    sv = vz > bz + 0.5 ? 1 : -1;
  } else {
    u = [1, 0, 0];
    v = [0, 1, 0];
    su = vx > bx + 0.5 ? 1 : -1;
    sv = vy > by + 0.5 ? 1 : -1;
  }

  const solidAt = (x: number, y: number, z: number): number => {
    if (!volume.inBounds(x, y, z) || !inVisible(x, y, z)) return 0;
    const pIdx = volume.getPaletteIndex(x, y, z);
    return pIdx > 0 && opaqueMask[pIdx] ? 1 : 0;
  };

  const s1 = solidAt(fx + u[0] * su, fy + u[1] * su, fz + u[2] * su);
  const s2 = solidAt(fx + v[0] * sv, fy + v[1] * sv, fz + v[2] * sv);
  const c =
    s1 && s2
      ? 1
      : solidAt(
          fx + u[0] * su + v[0] * sv,
          fy + u[1] * su + v[1] * sv,
          fz + u[2] * su + v[2] * sv
        );
  const level = s1 && s2 ? 0 : 3 - (s1 + s2 + c);
  return AO_CURVE[level];
}

export interface LightingBuildOptions {
  minY?: number;
  maxY?: number;
  visibleBox?: { from: Vec3; to: Vec3 } | null;
}

export function buildVoxelLightingSampler(
  volume: VoxelVolume,
  options?: LightingBuildOptions
): VoxelLightingSampler {
  const [sx, sy, sz] = volume.size;
  const minY = Math.max(0, options?.minY ?? 0);
  const maxY = Math.min(sy - 1, options?.maxY ?? sy - 1);
  const box = options?.visibleBox
    ? {
        minX: Math.min(options.visibleBox.from[0], options.visibleBox.to[0]),
        minY: Math.min(options.visibleBox.from[1], options.visibleBox.to[1]),
        minZ: Math.min(options.visibleBox.from[2], options.visibleBox.to[2]),
        maxX: Math.max(options.visibleBox.from[0], options.visibleBox.to[0]),
        maxY: Math.max(options.visibleBox.from[1], options.visibleBox.to[1]),
        maxZ: Math.max(options.visibleBox.from[2], options.visibleBox.to[2]),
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

  const opaqueLightMask: boolean[] = [];
  const opaqueAoMask: boolean[] = [];
  const materialMask: number[] = [];
  const emitLevelMask: number[] = [];
  const emitColorMask: number[] = [];

  const syncPaletteMasks = () => {
    const palLen = volume.palette.length;
    for (let i = opaqueLightMask.length; i < palLen; i++) {
      const st = volume.palette[i];
      if (!st || isAirName(st.name)) {
        opaqueLightMask.push(false);
        opaqueAoMask.push(false);
        materialMask.push(MATERIAL_SOLID);
        emitLevelMask.push(0);
        emitColorMask.push(0, 0, 0);
        continue;
      }
      opaqueLightMask.push(isOpaqueLightBlocker(st));
      opaqueAoMask.push(isAoOccluder(st));
      materialMask.push(classifyBlockMaterial(st));
      const lvl = getEffectiveBlockLightLevel(st);
      emitLevelMask.push(lvl);
      if (lvl > 0) {
        const [r, g, b] = getBlockLightColor(st);
        emitColorMask.push(r, g, b);
      } else {
        emitColorMask.push(0, 0, 0);
      }
    }
  };
  syncPaletteMasks();

  const getMaterialCode = (x: number, y: number, z: number): number => {
    if (!volume.inBounds(x, y, z) || !inVisible(x, y, z)) return MATERIAL_SOLID;
    syncPaletteMasks();
    return materialMask[volume.getPaletteIndex(x, y, z)] ?? MATERIAL_SOLID;
  };

  const totalVoxels = sx * sy * sz;
  if (totalVoxels <= DENSE_VOXEL_LIMIT) {
    return createDenseSampler(
      volume,
      inVisible,
      minY,
      maxY,
      syncPaletteMasks,
      opaqueLightMask,
      opaqueAoMask,
      emitLevelMask,
      emitColorMask,
      getMaterialCode
    );
  }

  return createSparseSampler(
    volume,
    inVisible,
    minY,
    maxY,
    box,
    syncPaletteMasks,
    opaqueLightMask,
    opaqueAoMask,
    emitLevelMask,
    emitColorMask,
    getMaterialCode
  );
}

function createDenseSampler(
  volume: VoxelVolume,
  inVisible: (x: number, y: number, z: number) => boolean,
  minY: number,
  maxY: number,
  syncPaletteMasks: () => void,
  opaqueLightMask: boolean[],
  opaqueAoMask: boolean[],
  emitLevelMask: number[],
  emitColorMask: number[],
  getMaterialCode: (x: number, y: number, z: number) => number
): VoxelLightingSampler {
  const [sx, sy, sz] = volume.size;
  const total = sx * sy * sz;
  const idxOf = (x: number, y: number, z: number) => x + z * sx + y * sx * sz;
  const packChunkKey = (cx: number, cy: number, cz: number): number =>
    (cy << 14) | (cz << 7) | cx;

  const isBlocked = (x: number, y: number, z: number): boolean => {
    if (!inVisible(x, y, z)) return false;
    const pIdx = volume.getPaletteIndex(x, y, z);
    return pIdx > 0 && opaqueLightMask[pIdx];
  };

  const sky = new Uint8Array(total);
  const blockRgb = new Uint8Array(total * 3);
  const strideZ = sx;
  const strideY = sx * sz;

  const recomputeDenseLight = () => {
    syncPaletteMasks();
    sky.fill(0);
    blockRgb.fill(0);

    // 1. Sky light (top-down column fill + lateral BFS decay)
    const skyQ = new Int32Array(total);
    let skyTail = 0;

    for (let z = 0; z < sz; z++) {
      for (let x = 0; x < sx; x++) {
        for (let y = maxY; y >= minY; y--) {
          if (isBlocked(x, y, z)) break;
          const idx = idxOf(x, y, z);
          sky[idx] = 15;
          skyQ[skyTail++] = idx;
        }
      }
    }

    let skyHead = 0;
    while (skyHead < skyTail) {
      const cur = skyQ[skyHead++];
      const curLvl = sky[cur];
      if (curLvl <= 1) continue;
      const nextLvl = curLvl - 1;
      const y = Math.floor(cur / strideY);
      const rem = cur - y * strideY;
      const z = Math.floor(rem / sx);
      const x = rem - z * sx;

      const tryPush = (nx: number, ny: number, nz: number, nIdx: number) => {
        if (isBlocked(nx, ny, nz)) return;
        if (nextLvl > sky[nIdx]) {
          sky[nIdx] = nextLvl;
          skyQ[skyTail++] = nIdx;
        }
      };
      if (x + 1 < sx) tryPush(x + 1, y, z, cur + 1);
      if (x > 0) tryPush(x - 1, y, z, cur - 1);
      if (z + 1 < sz) tryPush(x, y, z + 1, cur + strideZ);
      if (z > 0) tryPush(x, y, z - 1, cur - strideZ);
      if (y + 1 <= maxY) tryPush(x, y + 1, z, cur + strideY);
      if (y > minY) tryPush(x, y - 1, z, cur - strideY);
    }

    // 2. RGB Block light BFS
    const blockQ = new Int32Array(Math.min(total * 2, 4_000_000));
    let qTail = 0;

    volume.forEachNonAir((x, y, z) => {
      if (!inVisible(x, y, z)) return;
      const pIdx = volume.getPaletteIndex(x, y, z);
      const lvl = emitLevelMask[pIdx];
      if (lvl <= 0) return;
      const r = Math.min(255, Math.round((lvl / 15) * emitColorMask[pIdx * 3] * 255));
      const g = Math.min(255, Math.round((lvl / 15) * emitColorMask[pIdx * 3 + 1] * 255));
      const b = Math.min(255, Math.round((lvl / 15) * emitColorMask[pIdx * 3 + 2] * 255));
      const idx = idxOf(x, y, z);
      const o = idx * 3;
      let pushed = false;
      if (r > blockRgb[o]) {
        blockRgb[o] = r;
        pushed = true;
      }
      if (g > blockRgb[o + 1]) {
        blockRgb[o + 1] = g;
        pushed = true;
      }
      if (b > blockRgb[o + 2]) {
        blockRgb[o + 2] = b;
        pushed = true;
      }
      if (pushed && qTail < blockQ.length) {
        blockQ[qTail++] = idx;
      }
    });

    const stepDecay = Math.round(255 / 15);
    let head = 0;
    while (head < qTail) {
      const cur = blockQ[head++];
      const o = cur * 3;
      const nr = blockRgb[o] - stepDecay;
      const ng = blockRgb[o + 1] - stepDecay;
      const nb = blockRgb[o + 2] - stepDecay;
      if (nr <= 0 && ng <= 0 && nb <= 0) continue;

      const y = Math.floor(cur / strideY);
      const rem = cur - y * strideY;
      const z = Math.floor(rem / sx);
      const x = rem - z * sx;

      const tryLight = (nx: number, ny: number, nz: number, nIdx: number) => {
        if (isBlocked(nx, ny, nz)) return;
        const no = nIdx * 3;
        let updated = false;
        if (nr > blockRgb[no]) {
          blockRgb[no] = nr;
          updated = true;
        }
        if (ng > blockRgb[no + 1]) {
          blockRgb[no + 1] = ng;
          updated = true;
        }
        if (nb > blockRgb[no + 2]) {
          blockRgb[no + 2] = nb;
          updated = true;
        }
        if (updated && qTail < blockQ.length) {
          blockQ[qTail++] = nIdx;
        }
      };
      if (x + 1 < sx) tryLight(x + 1, y, z, cur + 1);
      if (x > 0) tryLight(x - 1, y, z, cur - 1);
      if (z + 1 < sz) tryLight(x, y, z + 1, cur + strideZ);
      if (z > 0) tryLight(x, y, z - 1, cur - strideZ);
      if (y + 1 <= maxY) tryLight(x, y + 1, z, cur + strideY);
      if (y > minY) tryLight(x, y - 1, z, cur - strideY);
    }
  };

  recomputeDenseLight();

  return {
    isDense: true,
    patchVoxels(changedPositions: Iterable<Vec3>): Set<number> {
      syncPaletteMasks();
      const extraChunks = new Set<number>();
      let any = false;
      for (const [x, y, z] of changedPositions) {
        any = true;
        const cx0 = Math.max(0, (x - 15) >> 4);
        const cx1 = Math.min((sx - 1) >> 4, (x + 15) >> 4);
        const cy0 = Math.max(0, (y - 15) >> 4);
        const cy1 = Math.min((sy - 1) >> 4, (y + 15) >> 4);
        const cz0 = Math.max(0, (z - 15) >> 4);
        const cz1 = Math.min((sz - 1) >> 4, (z + 15) >> 4);
        for (let cy = cy0; cy <= cy1; cy++) {
          for (let cz = cz0; cz <= cz1; cz++) {
            for (let cx = cx0; cx <= cx1; cx++) {
              extraChunks.add(packChunkKey(cx, cy, cz));
            }
          }
        }
      }
      if (any) recomputeDenseLight();
      return extraChunks;
    },
    sampleBlockLight(x: number, y: number, z: number): [number, number, number] {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      const iz = Math.floor(z);
      if (ix < 0 || ix >= sx || iy < 0 || iy >= sy || iz < 0 || iz >= sz) return [0, 0, 0];
      const o = idxOf(ix, iy, iz) * 3;
      return [blockRgb[o] / 255, blockRgb[o + 1] / 255, blockRgb[o + 2] / 255];
    },
    sampleSkyLight(x: number, y: number, z: number): number {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      const iz = Math.floor(z);
      if (ix < 0 || ix >= sx || iy < 0 || iy >= sy || iz < 0 || iz >= sz) return 1.0;
      if (iy > maxY) return 1.0;
      if (iy < minY) return 0.25;
      return sky[idxOf(ix, iy, iz)] / 15;
    },
    sampleCornerAo(bx, by, bz, vx, vy, vz, nx, ny, nz): number {
      syncPaletteMasks();
      return computeCornerAoFromVolume(
        volume,
        inVisible,
        opaqueAoMask,
        bx,
        by,
        bz,
        vx,
        vy,
        vz,
        nx,
        ny,
        nz
      );
    },
    getMaterialCode,
  };
}

function createSparseSampler(
  volume: VoxelVolume,
  inVisible: (x: number, y: number, z: number) => boolean,
  minY: number,
  maxY: number,
  box: { minX: number; minY: number; minZ: number; maxX: number; maxY: number; maxZ: number } | null,
  syncPaletteMasks: () => void,
  opaqueLightMask: boolean[],
  opaqueAoMask: boolean[],
  emitLevelMask: number[],
  emitColorMask: number[],
  getMaterialCode: (x: number, y: number, z: number) => number
): VoxelLightingSampler {
  // Zero-string-GC integer spatial hash (16x16x16 buckets) + flat Int16Array heightmap!
  const [sx, , sz] = volume.size;
  const buckets = new Map<number, LightSourceEntry[]>();
  const flatHeightSize = sx * sz;
  const useFlatHeight = flatHeightSize <= 2_000_000;
  const flatTopHeight = useFlatHeight ? new Int16Array(flatHeightSize).fill(-1) : null;
  const mapTopHeight = useFlatHeight ? null : new Map<number, number>();

  // Pack signed/unsigned chunk coords up to 1024x1024x1024 cleanly inside 24 bits (0..63 per axis)
  const bucketKey = (cx: number, cy: number, cz: number): number =>
    ((cy + 2) << 14) | ((cz + 2) << 7) | (cx + 2);
  const colKey = (x: number, z: number): number => (z << 12) | x;

  const getRoofY = (x: number, z: number): number => {
    if (x < 0 || x >= sx || z < 0 || z >= sz) return -1;
    if (flatTopHeight) return flatTopHeight[x + z * sx];
    return mapTopHeight!.get(colKey(x, z)) ?? -1;
  };

  const collect = (x: number, y: number, z: number) => {
    if (!inVisible(x, y, z)) return;
    const pIdx = volume.getPaletteIndex(x, y, z);
    if (pIdx <= 0) return;

    if (opaqueLightMask[pIdx]) {
      if (flatTopHeight) {
        const hi = x + z * sx;
        if (y > flatTopHeight[hi]) flatTopHeight[hi] = y;
      } else {
        const hk = colKey(x, z);
        const prev = mapTopHeight!.get(hk);
        if (prev === undefined || y > prev) mapTopHeight!.set(hk, y);
      }
    }

    const lvl = emitLevelMask[pIdx];
    if (lvl > 0) {
      const bk = bucketKey(x >> 4, y >> 4, z >> 4);
      let list = buckets.get(bk);
      if (!list) {
        list = [];
        buckets.set(bk, list);
      }
      if (list.length < 32) {
        list.push({
          x,
          y,
          z,
          level: lvl,
          r: emitColorMask[pIdx * 3],
          g: emitColorMask[pIdx * 3 + 1],
          b: emitColorMask[pIdx * 3 + 2],
        });
      }
    }
  };

  const maybeBox = volume as VoxelVolume & {
    forEachNonAirInBox?: (
      min: Vec3,
      max: Vec3,
      cb: (x: number, y: number, z: number, st: CanonicalBlockState, idx: number) => void
    ) => void;
  };
  if (box && typeof maybeBox.forEachNonAirInBox === 'function') {
    maybeBox.forEachNonAirInBox(
      [box.minX, Math.max(box.minY, minY), box.minZ],
      [box.maxX, Math.min(box.maxY, maxY), box.maxZ],
      collect
    );
  } else {
    volume.forEachNonAir(collect);
  }

  const hasAnyEmissives = buckets.size > 0;

  return {
    isDense: false,
    sampleBlockLight(x: number, y: number, z: number): [number, number, number] {
      if (!hasAnyEmissives) return [0, 0, 0];
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      const iz = Math.floor(z);
      const cx = ix >> 4;
      const cy = iy >> 4;
      const cz = iz >> 4;
      let mr = 0;
      let mg = 0;
      let mb = 0;
      for (let dz = -1; dz <= 1; dz++) {
        const ncz = cz + dz;
        if (ncz < -1) continue;
        for (let dy = -1; dy <= 1; dy++) {
          const ncy = cy + dy;
          if (ncy < -1) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const ncx = cx + dx;
            if (ncx < -1) continue;
            const list = buckets.get(bucketKey(ncx, ncy, ncz));
            if (!list) continue;
            for (let i = 0; i < list.length; i++) {
              const src = list[i];
              const dist = Math.abs(ix - src.x) + Math.abs(iy - src.y) + Math.abs(iz - src.z);
              if (dist >= src.level) continue;
              const f = (src.level - dist) / 15;
              const fr = f * src.r;
              const fg = f * src.g;
              const fb = f * src.b;
              if (fr > mr) mr = fr;
              if (fg > mg) mg = fg;
              if (fb > mb) mb = fb;
            }
          }
        }
      }
      return [mr, mg, mb];
    },
    sampleSkyLight(x: number, y: number, z: number): number {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      const iz = Math.floor(z);
      if (iy > maxY) return 1.0;
      const roof = getRoofY(ix, iz);
      if (roof < 0 || iy >= roof) return 1.0;
      // Check neighboring open sky columns for bounce near doorways/windows
      let openNeighbors = 0;
      if (getRoofY(ix + 1, iz) < 0 || iy >= getRoofY(ix + 1, iz)) openNeighbors++;
      if (getRoofY(ix - 1, iz) < 0 || iy >= getRoofY(ix - 1, iz)) openNeighbors++;
      if (getRoofY(ix, iz + 1) < 0 || iy >= getRoofY(ix, iz + 1)) openNeighbors++;
      if (getRoofY(ix, iz - 1) < 0 || iy >= getRoofY(ix, iz - 1)) openNeighbors++;
      return openNeighbors > 0 ? 0.58 + openNeighbors * 0.08 : 0.30;
    },
    sampleCornerAo(bx, by, bz, vx, vy, vz, nx, ny, nz): number {
      syncPaletteMasks();
      return computeCornerAoFromVolume(
        volume,
        inVisible,
        opaqueAoMask,
        bx,
        by,
        bz,
        vx,
        vy,
        vz,
        nx,
        ny,
        nz
      );
    },
    getMaterialCode,
  };
}
