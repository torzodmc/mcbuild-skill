import { getBlockLightEmission } from '../../core/linter/spatial-linter.ts';
import { isFullSolidCube } from '../../core/compiler/auto-state.ts';
import type { CanonicalBlockState, Vec3, VoxelVolume } from '../../core/types.ts';
import { isAirName } from '../../core/voxel-grid.ts';

export const MATERIAL_SOLID = 0;
export const MATERIAL_EMISSIVE = 1;
export const MATERIAL_WATER = 2;
export const MATERIAL_FOLIAGE = 3;
export const MATERIAL_GLASS = 4;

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
    n === 'minecraft:magma_block'
  ) {
    return [1.0, 0.36, 0.20];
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

export function classifyBlockMaterial(state: CanonicalBlockState): number {
  const n = state.name;
  if (isAirName(n)) return MATERIAL_SOLID;
  if (getEffectiveBlockLightLevel(state) > 0) return MATERIAL_EMISSIVE;
  if (n === 'minecraft:water') return MATERIAL_WATER;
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

  const palLen = volume.palette.length;
  const opaqueLightMask = new Array<boolean>(palLen);
  const opaqueAoMask = new Array<boolean>(palLen);
  const materialMask = new Int8Array(palLen);
  const emitLevelMask = new Uint8Array(palLen);
  const emitColorMask = new Float32Array(palLen * 3);

  for (let i = 0; i < palLen; i++) {
    const st = volume.palette[i];
    if (!st || isAirName(st.name)) {
      opaqueLightMask[i] = false;
      opaqueAoMask[i] = false;
      materialMask[i] = MATERIAL_SOLID;
      emitLevelMask[i] = 0;
      continue;
    }
    opaqueLightMask[i] = isOpaqueLightBlocker(st);
    opaqueAoMask[i] = isAoOccluder(st);
    materialMask[i] = classifyBlockMaterial(st);
    const lvl = getEffectiveBlockLightLevel(st);
    emitLevelMask[i] = lvl;
    if (lvl > 0) {
      const [r, g, b] = getBlockLightColor(st);
      emitColorMask[i * 3] = r;
      emitColorMask[i * 3 + 1] = g;
      emitColorMask[i * 3 + 2] = b;
    }
  }

  const getMaterialCode = (x: number, y: number, z: number): number => {
    if (!volume.inBounds(x, y, z) || !inVisible(x, y, z)) return MATERIAL_SOLID;
    return materialMask[volume.getPaletteIndex(x, y, z)] ?? MATERIAL_SOLID;
  };

  const totalVoxels = sx * sy * sz;
  if (totalVoxels <= DENSE_VOXEL_LIMIT) {
    return createDenseSampler(
      volume,
      inVisible,
      minY,
      maxY,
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
  opaqueLightMask: boolean[],
  opaqueAoMask: boolean[],
  emitLevelMask: Uint8Array,
  emitColorMask: Float32Array,
  getMaterialCode: (x: number, y: number, z: number) => number
): VoxelLightingSampler {
  const [sx, sy, sz] = volume.size;
  const total = sx * sy * sz;
  const idxOf = (x: number, y: number, z: number) => x + z * sx + y * sx * sz;

  const isBlocked = (x: number, y: number, z: number): boolean => {
    if (!inVisible(x, y, z)) return false;
    const pIdx = volume.getPaletteIndex(x, y, z);
    return pIdx > 0 && opaqueLightMask[pIdx];
  };

  // 1. Sky light (top-down column fill + lateral BFS decay)
  const sky = new Uint8Array(total);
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

  const strideZ = sx;
  const strideY = sx * sz;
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

  // 2. RGB Block light BFS (stored in Uint8Array[total * 3] for compact memory & max channel blend)
  const blockRgb = new Uint8Array(total * 3);
  const qx: number[] = [];
  const qy: number[] = [];
  const qz: number[] = [];

  volume.forEachNonAir((x, y, z) => {
    if (!inVisible(x, y, z)) return;
    const pIdx = volume.getPaletteIndex(x, y, z);
    const lvl = emitLevelMask[pIdx];
    if (lvl <= 0) return;
    const r = Math.min(255, Math.round((lvl / 15) * emitColorMask[pIdx * 3] * 255));
    const g = Math.min(255, Math.round((lvl / 15) * emitColorMask[pIdx * 3 + 1] * 255));
    const b = Math.min(255, Math.round((lvl / 15) * emitColorMask[pIdx * 3 + 2] * 255));
    const o = idxOf(x, y, z) * 3;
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
    if (pushed) {
      qx.push(x);
      qy.push(y);
      qz.push(z);
    }
  });

  const dirs: Vec3[] = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];
  const stepDecay = Math.round(255 / 15);
  let head = 0;
  while (head < qx.length) {
    const x = qx[head];
    const y = qy[head];
    const z = qz[head];
    head++;
    const o = idxOf(x, y, z) * 3;
    const nr = blockRgb[o] - stepDecay;
    const ng = blockRgb[o + 1] - stepDecay;
    const nb = blockRgb[o + 2] - stepDecay;
    if (nr <= 0 && ng <= 0 && nb <= 0) continue;

    for (const [dx, dy, dz] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      const nz = z + dz;
      if (nx < 0 || nx >= sx || ny < minY || ny > maxY || nz < 0 || nz >= sz) continue;
      if (isBlocked(nx, ny, nz)) continue;
      const no = idxOf(nx, ny, nz) * 3;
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
      if (updated) {
        qx.push(nx);
        qy.push(ny);
        qz.push(nz);
      }
    }
  }

  return {
    isDense: true,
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
  opaqueLightMask: boolean[],
  opaqueAoMask: boolean[],
  emitLevelMask: Uint8Array,
  emitColorMask: Float32Array,
  getMaterialCode: (x: number, y: number, z: number) => number
): VoxelLightingSampler {
  // Spatial-hash emissives into 16x16x16 buckets + column top heightmap for sky occlusion
  const buckets = new Map<string, LightSourceEntry[]>();
  const topHeight = new Map<string, number>();

  const collect = (x: number, y: number, z: number) => {
    if (!inVisible(x, y, z)) return;
    const pIdx = volume.getPaletteIndex(x, y, z);
    if (pIdx <= 0) return;

    if (opaqueLightMask[pIdx]) {
      const hk = `${x},${z}`;
      const prev = topHeight.get(hk);
      if (prev === undefined || y > prev) topHeight.set(hk, y);
    }

    const lvl = emitLevelMask[pIdx];
    if (lvl > 0) {
      const bx = x >> 4;
      const by = y >> 4;
      const bz = z >> 4;
      const bk = `${bx},${by},${bz}`;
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

  return {
    isDense: false,
    sampleBlockLight(x: number, y: number, z: number): [number, number, number] {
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
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const list = buckets.get(`${cx + dx},${cy + dy},${cz + dz}`);
            if (!list) continue;
            for (const src of list) {
              const dist = Math.abs(ix - src.x) + Math.abs(iy - src.y) + Math.abs(iz - src.z);
              if (dist >= src.level) continue;
              const f = (src.level - dist) / 15;
              if (f * src.r > mr) mr = f * src.r;
              if (f * src.g > mg) mg = f * src.g;
              if (f * src.b > mb) mb = f * src.b;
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
      const roof = topHeight.get(`${ix},${iz}`);
      if (roof === undefined || iy >= roof) return 1.0;
      // Check neighboring open sky columns for bounce near doorways/windows
      let openNeighbors = 0;
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nr = topHeight.get(`${ix + dx},${iz + dz}`);
        if (nr === undefined || iy >= nr) openNeighbors++;
      }
      return openNeighbors > 0 ? 0.58 + openNeighbors * 0.08 : 0.30;
    },
    sampleCornerAo(bx, by, bz, vx, vy, vz, nx, ny, nz): number {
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
