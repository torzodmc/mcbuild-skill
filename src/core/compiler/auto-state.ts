import type { CanonicalBlockState, HorizontalDir, Vec3, VoxelVolume } from '../types.ts';
import type { BlockRegistry } from '../registry/block-registry.ts';
import { sortProperties } from '../registry/block-registry.ts';
import { dirOffset, oppositeDir, rotateHorizontalDir } from '../registry/transform.ts';
import { VoxelGrid, isAirName } from '../voxel-grid.ts';

const HORIZONTAL_DIRS: HorizontalDir[] = ['north', 'east', 'south', 'west'];

const NON_FULL_CUBE_PREFIXES = ['minecraft:potted_'];

const NON_FULL_CUBE_SUFFIXES = [
  '_stairs',
  '_slab',
  '_fence',
  '_fence_gate',
  '_wall',
  '_door',
  '_trapdoor',
  '_pane',
  '_button',
  '_pressure_plate',
  '_sign',
  '_wall_sign',
  '_hanging_sign',
  '_banner',
  '_wall_banner',
  '_bed',
  '_carpet',
  '_torch',
  '_candle',
  '_rail',
  '_grate',
  '_tulip',
  '_orchid',
  '_sapling',
  '_mushroom',
  '_fungus',
  '_roots',
  '_coral',
  '_coral_fan',
  '_coral_wall_fan',
  '_bud',
  '_head',
  '_skull',
  '_anvil',
  '_cauldron',
  '_campfire',
  '_bush',
];

const NON_FULL_CUBES = new Set([
  'minecraft:iron_bars',
  'minecraft:glass_pane',
  'minecraft:chain',
  'minecraft:lantern',
  'minecraft:soul_lantern',
  'minecraft:torch',
  'minecraft:wall_torch',
  'minecraft:soul_torch',
  'minecraft:soul_wall_torch',
  'minecraft:redstone_torch',
  'minecraft:redstone_wall_torch',
  'minecraft:redstone_wire',
  'minecraft:repeater',
  'minecraft:comparator',
  'minecraft:lever',
  'minecraft:tripwire_hook',
  'minecraft:tripwire',
  'minecraft:hopper',
  'minecraft:chest',
  'minecraft:trapped_chest',
  'minecraft:ender_chest',
  'minecraft:enchanting_table',
  'minecraft:brewing_stand',
  'minecraft:flower_pot',
  'minecraft:decorated_pot',
  'minecraft:bell',
  'minecraft:anvil',
  'minecraft:chipped_anvil',
  'minecraft:damaged_anvil',
  'minecraft:grindstone',
  'minecraft:lectern',
  'minecraft:stonecutter',
  'minecraft:composter',
  'minecraft:cauldron',
  'minecraft:water_cauldron',
  'minecraft:lava_cauldron',
  'minecraft:powder_snow_cauldron',
  'minecraft:water',
  'minecraft:lava',
  'minecraft:ladder',
  'minecraft:vine',
  'minecraft:glow_lichen',
  'minecraft:sculk_vein',
  'minecraft:pale_hanging_moss',
  'minecraft:cave_vines',
  'minecraft:cave_vines_plant',
  'minecraft:weeping_vines',
  'minecraft:weeping_vines_plant',
  'minecraft:twisting_vines',
  'minecraft:twisting_vines_plant',
  'minecraft:short_grass',
  'minecraft:tall_grass',
  'minecraft:fern',
  'minecraft:large_fern',
  'minecraft:sugar_cane',
  'minecraft:bamboo',
  'minecraft:bamboo_sapling',
  'minecraft:wheat',
  'minecraft:carrots',
  'minecraft:potatoes',
  'minecraft:beetroots',
  'minecraft:nether_wart',
  'minecraft:cocoa',
  'minecraft:rail',
  'minecraft:powered_rail',
  'minecraft:detector_rail',
  'minecraft:activator_rail',
  'minecraft:poppy',
  'minecraft:dandelion',
  'minecraft:blue_orchid',
  'minecraft:allium',
  'minecraft:azure_bluet',
  'minecraft:oxeye_daisy',
  'minecraft:cornflower',
  'minecraft:lily_of_the_valley',
  'minecraft:wither_rose',
  'minecraft:torchflower',
  'minecraft:pitcher_plant',
  'minecraft:pitcher_crop',
  'minecraft:sunflower',
  'minecraft:lilac',
  'minecraft:peony',
  'minecraft:open_eyeblossom',
  'minecraft:closed_eyeblossom',
  'minecraft:pink_petals',
  'minecraft:wildflowers',
  'minecraft:leaf_litter',
  'minecraft:cactus_flower',
  'minecraft:bush',
  'minecraft:firefly_bush',
  'minecraft:azalea',
  'minecraft:flowering_azalea',
  'minecraft:nether_sprouts',
  'minecraft:lily_pad',
  'minecraft:seagrass',
  'minecraft:tall_seagrass',
  'minecraft:kelp',
  'minecraft:kelp_plant',
  'minecraft:sea_pickle',
  'minecraft:big_dripleaf',
  'minecraft:big_dripleaf_stem',
  'minecraft:small_dripleaf',
  'minecraft:spore_blossom',
  'minecraft:amethyst_cluster',
  'minecraft:pointed_dripstone',
  'minecraft:cobweb',
  'minecraft:cake',
  'minecraft:fire',
  'minecraft:soul_fire',
  'minecraft:campfire',
  'minecraft:soul_campfire',
  'minecraft:snow',
  'minecraft:end_rod',
  'minecraft:lightning_rod',
  'minecraft:conduit',
  'minecraft:beacon',
  'minecraft:scaffolding',
  'minecraft:farmland',
  'minecraft:dirt_path',
  'minecraft:cactus',
  'minecraft:chorus_plant',
  'minecraft:chorus_flower',
  'minecraft:dragon_egg',
  'minecraft:turtle_egg',
  'minecraft:sniffer_egg',
  'minecraft:heavy_core',
  'minecraft:piston_head',
  'minecraft:moving_piston',
  'minecraft:spawner',
  'minecraft:trial_spawner',
  'minecraft:vault',
]);

const fullSolidNameCache = new Map<string, boolean>();

export function isFullSolidCube(state: CanonicalBlockState): boolean {
  const name = state.name;
  if (isAirName(name)) return false;
  if (name.endsWith('_slab')) return state.properties.type === 'double';
  const cached = fullSolidNameCache.get(name);
  if (cached !== undefined) return cached;

  let full = !NON_FULL_CUBES.has(name);
  if (full) {
    for (let i = 0; i < NON_FULL_CUBE_PREFIXES.length; i++) {
      if (name.startsWith(NON_FULL_CUBE_PREFIXES[i])) {
        full = false;
        break;
      }
    }
  }
  if (full) {
    for (let i = 0; i < NON_FULL_CUBE_SUFFIXES.length; i++) {
      if (name.endsWith(NON_FULL_CUBE_SUFFIXES[i])) {
        full = false;
        break;
      }
    }
  }
  fullSolidNameCache.set(name, full);
  return full;
}

function isFence(name: string): boolean {
  return name.endsWith('_fence');
}

function isFenceGate(name: string): boolean {
  return name.endsWith('_fence_gate');
}

function isWall(name: string): boolean {
  return name.endsWith('_wall');
}

function isPaneOrBars(name: string): boolean {
  return name === 'minecraft:iron_bars' || name === 'minecraft:glass_pane' || name.endsWith('_stained_glass_pane');
}

function isGlassLike(name: string): boolean {
  return name === 'minecraft:glass' || name.endsWith('_stained_glass') || name === 'minecraft:tinted_glass';
}

const NON_CONDUCTOR_FULL_BLOCKS = new Set([
  'minecraft:glass',
  'minecraft:tinted_glass',
  'minecraft:glowstone',
  'minecraft:sea_lantern',
  'minecraft:ice',
  'minecraft:frosted_ice',
  'minecraft:honey_block',
  'minecraft:piston',
  'minecraft:sticky_piston',
  'minecraft:observer',
  'minecraft:tnt',
  'minecraft:redstone_block',
  'minecraft:beacon',
  'minecraft:spawner',
  'minecraft:trial_spawner',
  'minecraft:vault',
  'minecraft:barrier',
  'minecraft:shulker_box',
]);

/**
 * True if a block conducts strong/weak redstone power in Java Edition 1.21.4
 * (and cuts diagonal vertical redstone dust step-ups).
 * Critically excludes glass, glowstone, sea_lantern, regular ice, honey_block,
 * leaves, pistons, observers, single slabs, stairs, hoppers, chests, and TNT,
 * while INCLUDING slime_block, packed_ice, blue_ice, target, soul_sand, mud,
 * dispensers, droppers, crafters, furnaces, redstone_lamps, copper_bulbs, and double slabs!
 */
export function isRedstoneConductor(state: CanonicalBlockState): boolean {
  const n = state.name;
  if (!isFullSolidCube(state)) return false;
  if (NON_CONDUCTOR_FULL_BLOCKS.has(n)) return false;
  if (
    n.endsWith('_stained_glass') ||
    n.endsWith('_leaves') ||
    n.endsWith('_shulker_box')
  ) {
    return false;
  }
  return true;
}

export function hasSturdyTopForDust(state: CanonicalBlockState): boolean {
  const n = state.name;
  if (isAirName(n)) return false;
  if (isFullSolidCube(state)) return true;
  if (n.endsWith('_slab')) return state.properties.type === 'top' || state.properties.type === 'double';
  if (n.endsWith('_stairs')) return state.properties.half === 'top';
  if (n === 'minecraft:hopper') return true;
  return false;
}

export function isRailBlockName(name: string): boolean {
  return (
    name === 'minecraft:rail' ||
    name === 'minecraft:powered_rail' ||
    name === 'minecraft:detector_rail' ||
    name === 'minecraft:activator_rail'
  );
}

function isRedstoneWireTarget(
  neighbor: CanonicalBlockState,
  fromDir: HorizontalDir
): boolean {
  const n = neighbor.name;
  if (n === 'minecraft:redstone_wire') return true;
  if (n === 'minecraft:repeater') {
    const f = neighbor.properties.facing;
    return f === fromDir || f === oppositeDir(fromDir);
  }
  if (n === 'minecraft:comparator') {
    // Java Edition: dust redirects into ALL 4 horizontal sides of a comparator!
    return true;
  }
  if (n === 'minecraft:observer') {
    // Observer outputs from opposite side of its lens (`facing`)
    return neighbor.properties.facing === fromDir;
  }
  return (
    n === 'minecraft:redstone_torch' ||
    n === 'minecraft:redstone_wall_torch' ||
    n === 'minecraft:redstone_block' ||
    n === 'minecraft:lever' ||
    n === 'minecraft:target' ||
    n.endsWith('_button') ||
    n.endsWith('_pressure_plate') ||
    n === 'minecraft:daylight_detector' ||
    n === 'minecraft:tripwire_hook' ||
    n === 'minecraft:detector_rail' ||
    n === 'minecraft:trapped_chest' ||
    n === 'minecraft:lectern' ||
    n === 'minecraft:sculk_sensor' ||
    n === 'minecraft:calibrated_sculk_sensor' ||
    n === 'minecraft:jukebox' ||
    n === 'minecraft:lightning_rod'
  );
}

function canFenceConnect(
  selfName: string,
  neighbor: CanonicalBlockState,
  dir: HorizontalDir
): boolean {
  if (isAirName(neighbor.name)) return false;
  if (isFence(neighbor.name)) {
    // Wooden fences don't connect to nether_brick_fence
    const selfNether = selfName === 'minecraft:nether_brick_fence';
    const otherNether = neighbor.name === 'minecraft:nether_brick_fence';
    return selfNether === otherNether;
  }
  if (isFenceGate(neighbor.name)) {
    const gf = neighbor.properties.facing;
    // Fence gate connects perpendicular to its facing
    return gf === rotateHorizontalDir(dir, 1) || gf === rotateHorizontalDir(dir, 3);
  }
  if (isFullSolidCube(neighbor) && !isGlassLike(neighbor.name)) return true;
  return false;
}

function canPaneConnect(neighbor: CanonicalBlockState): boolean {
  if (isAirName(neighbor.name)) return false;
  return (
    isPaneOrBars(neighbor.name) ||
    isWall(neighbor.name) ||
    isGlassLike(neighbor.name) ||
    isFullSolidCube(neighbor)
  );
}

function canWallConnect(neighbor: CanonicalBlockState, dir: HorizontalDir): boolean {
  if (isAirName(neighbor.name)) return false;
  if (isWall(neighbor.name) || isPaneOrBars(neighbor.name)) return true;
  if (isFenceGate(neighbor.name)) {
    const gf = neighbor.properties.facing;
    return gf === rotateHorizontalDir(dir, 1) || gf === rotateHorizontalDir(dir, 3);
  }
  return isFullSolidCube(neighbor) && !isGlassLike(neighbor.name);
}

function computeStairShape(grid: VoxelVolume, x: number, y: number, z: number, state: CanonicalBlockState): string {
  const facing = state.properties.facing as HorizontalDir;
  const half = state.properties.half ?? 'bottom';
  if (!facing) return 'straight';

  const leftDir = rotateHorizontalDir(facing, 3);
  const rightDir = rotateHorizontalDir(facing, 1);

  const [fx, , fz] = dirOffset(facing);
  const front = grid.get(x + fx, y, z + fz);
  if (front.name.endsWith('_stairs') && front.properties.half === half) {
    const ff = front.properties.facing as HorizontalDir;
    if (ff === leftDir) {
      const [rx, , rz] = dirOffset(rightDir);
      const side = grid.get(x + rx, y, z + rz);
      if (!(side.name.endsWith('_stairs') && side.properties.half === half && side.properties.facing === facing)) {
        return 'outer_left';
      }
    } else if (ff === rightDir) {
      const [lx, , lz] = dirOffset(leftDir);
      const side = grid.get(x + lx, y, z + lz);
      if (!(side.name.endsWith('_stairs') && side.properties.half === half && side.properties.facing === facing)) {
        return 'outer_right';
      }
    }
  }

  const [bx, , bz] = dirOffset(oppositeDir(facing));
  const back = grid.get(x + bx, y, z + bz);
  if (back.name.endsWith('_stairs') && back.properties.half === half) {
    const bf = back.properties.facing as HorizontalDir;
    if (bf === leftDir) {
      const [lx, , lz] = dirOffset(leftDir);
      const side = grid.get(x + lx, y, z + lz);
      if (!(side.name.endsWith('_stairs') && side.properties.half === half && side.properties.facing === facing)) {
        return 'inner_left';
      }
    } else if (bf === rightDir) {
      const [rx, , rz] = dirOffset(rightDir);
      const side = grid.get(x + rx, y, z + rz);
      if (!(side.name.endsWith('_stairs') && side.properties.half === half && side.properties.facing === facing)) {
        return 'inner_right';
      }
    }
  }

  return 'straight';
}

/**
 * Computes vanilla Java 1.21.4 rail shape (straight, 4 curves for regular rail,
 * and 45-degree ascending_north/south/east/west slopes when a neighboring rail
 * sits at y+1 over a solid block!).
 */
export function computeRailShape(
  grid: VoxelVolume,
  x: number,
  y: number,
  z: number,
  state: CanonicalBlockState,
  preferAlternateCurve = false
): string {
  const canCurve = state.name === 'minecraft:rail';
  const hasRailAt = (rx: number, ry: number, rz: number): boolean =>
    grid.inBounds(rx, ry, rz) && isRailBlockName(grid.getName(rx, ry, rz));

  const hasUpRail = (dir: HorizontalDir): boolean => {
    const [dx, , dz] = dirOffset(dir);
    return (
      hasRailAt(x + dx, y + 1, z + dz) &&
      grid.inBounds(x + dx, y, z + dz) &&
      isFullSolidCube(grid.get(x + dx, y, z + dz))
    );
  };
  const hasAnyRail = (dir: HorizontalDir): boolean => {
    const [dx, , dz] = dirOffset(dir);
    return (
      hasUpRail(dir) ||
      hasRailAt(x + dx, y, z + dz) ||
      hasRailAt(x + dx, y - 1, z + dz)
    );
  };

  const n = hasAnyRail('north');
  const s = hasAnyRail('south');
  const e = hasAnyRail('east');
  const w = hasAnyRail('west');

  const upN = hasUpRail('north');
  const upS = hasUpRail('south');
  const upE = hasUpRail('east');
  const upW = hasUpRail('west');

  // Direct ascending slope priority when aligned along that axis
  if (upE && !upW && !n && !s) return 'ascending_east';
  if (upW && !upE && !n && !s) return 'ascending_west';
  if (upN && !upS && !e && !w) return 'ascending_north';
  if (upS && !upN && !e && !w) return 'ascending_south';

  // Straight along an axis with ascending ramp at one end
  if ((e || w) && !(n || s)) {
    if (upE) return 'ascending_east';
    if (upW) return 'ascending_west';
    return 'east_west';
  }
  if ((n || s) && !(e || w)) {
    if (upN) return 'ascending_north';
    if (upS) return 'ascending_south';
    return 'north_south';
  }

  // Curves & T-junctions (regular minecraft:rail ONLY; powered/detector/activator stay straight!)
  if (canCurve) {
    const count = (n ? 1 : 0) + (s ? 1 : 0) + (e ? 1 : 0) + (w ? 1 : 0);
    if (count === 2) {
      if (s && e) return 'south_east';
      if (s && w) return 'south_west';
      if (n && w) return 'north_west';
      if (n && e) return 'north_east';
    } else if (count >= 3) {
      // T-junction: vanilla South-East priority, toggled by redstone power (preferAlternateCurve)
      if (!n) return preferAlternateCurve ? 'south_west' : 'south_east';
      if (!s) return preferAlternateCurve ? 'north_west' : 'north_east';
      if (!e) return preferAlternateCurve ? 'north_west' : 'south_west';
      if (!w) return preferAlternateCurve ? 'north_east' : 'south_east';
      return preferAlternateCurve ? 'north_west' : 'south_east';
    }
  } else {
    // Non-curving rail with perpendicular neighbors: prefer axis that has an ascending slope or two ends
    if (upE) return 'ascending_east';
    if (upW) return 'ascending_west';
    if (upN) return 'ascending_north';
    if (upS) return 'ascending_south';
    if (e && w) return 'east_west';
    if (n && s) return 'north_south';
    if (e || w) return 'east_west';
    if (n || s) return 'north_south';
  }

  // Isolated rail: keep existing shape if valid
  return state.properties.shape || 'north_south';
}

function resolveAutoStateAt(
  target: VoxelVolume,
  lookup: VoxelVolume,
  x: number,
  y: number,
  z: number,
  state: CanonicalBlockState,
  idx: number,
  explicitLocks: Map<number, Set<string>>,
  registry: BlockRegistry
): void {
  const locks = explicitLocks.get(idx);
  const props = { ...state.properties };
  let changed = false;

  const setIfUnlocked = (key: string, val: string) => {
    if (locks?.has(key)) return;
    if (props[key] !== val) {
      props[key] = val;
      changed = true;
    }
  };

  if (isFence(state.name)) {
    for (const dir of HORIZONTAL_DIRS) {
      const [dx, , dz] = dirOffset(dir);
      const nb = lookup.get(x + dx, y, z + dz);
      setIfUnlocked(dir, canFenceConnect(state.name, nb, dir) ? 'true' : 'false');
    }
  } else if (isPaneOrBars(state.name)) {
    for (const dir of HORIZONTAL_DIRS) {
      const [dx, , dz] = dirOffset(dir);
      const nb = lookup.get(x + dx, y, z + dz);
      setIfUnlocked(dir, canPaneConnect(nb) ? 'true' : 'false');
    }
  } else if (isWall(state.name)) {
    const above = lookup.get(x, y + 1, z);
    const aboveSolid = isFullSolidCube(above);
    const conn: Record<HorizontalDir, boolean> = {
      north: false,
      east: false,
      south: false,
      west: false,
    };
    for (const dir of HORIZONTAL_DIRS) {
      const [dx, , dz] = dirOffset(dir);
      const nb = lookup.get(x + dx, y, z + dz);
      const c = canWallConnect(nb, dir);
      conn[dir] = c;
      if (!c) {
        setIfUnlocked(dir, 'none');
      } else {
        const nbAbove = lookup.get(x + dx, y + 1, z + dz);
        const tall = aboveSolid || isWall(above.name) || isFullSolidCube(nbAbove);
        setIfUnlocked(dir, tall ? 'tall' : 'low');
      }
    }
    const straightNS = conn.north && conn.south && !conn.east && !conn.west;
    const straightEW = conn.east && conn.west && !conn.north && !conn.south;
    const shouldUp = !((straightNS || straightEW) && isAirName(above.name));
    setIfUnlocked('up', shouldUp ? 'true' : 'false');
  } else if (state.name.endsWith('_stairs')) {
    const shape = computeStairShape(lookup, x, y, z, state);
    setIfUnlocked('shape', shape);
  } else if (isRailBlockName(state.name)) {
    const shape = computeRailShape(lookup, x, y, z, state);
    setIfUnlocked('shape', shape);
  } else if (state.name === 'minecraft:chest' || state.name === 'minecraft:trapped_chest') {
    // Auto-merge adjacent unlocked chests with identical facing and type
    if (!locks?.has('type')) {
      const facing = (state.properties.facing ?? 'north') as HorizontalDir;
      const rightDir = rotateHorizontalDir(facing, 1); // CW from facing = right neighbor
      const leftDir = rotateHorizontalDir(facing, 3); // CCW from facing = left neighbor
      const [rx, , rz] = dirOffset(rightDir);
      const [lx, , lz] = dirOffset(leftDir);
      const rNb = lookup.inBounds(x + rx, y, z + rz) ? lookup.get(x + rx, y, z + rz) : null;
      const lNb = lookup.inBounds(x + lx, y, z + lz) ? lookup.get(x + lx, y, z + lz) : null;
      const matchRight = rNb && rNb.name === state.name && rNb.properties.facing === facing;
      const matchLeft = lNb && lNb.name === state.name && lNb.properties.facing === facing;
      if (matchRight && !matchLeft) {
        setIfUnlocked('type', 'left');
      } else if (matchLeft && !matchRight) {
        setIfUnlocked('type', 'right');
      } else if (!matchLeft && !matchRight) {
        setIfUnlocked('type', 'single');
      }
    }
  } else if (state.name === 'minecraft:redstone_wire') {
    const above = lookup.get(x, y + 1, z);
    // Java Edition: only redstone CONDUCTORS cut diagonal step-up connections (glass/glowstone/slabs do NOT!)
    const aboveCutsWire = isRedstoneConductor(above);

    const rawConn: Record<HorizontalDir, 'none' | 'side' | 'up'> = {
      north: 'none',
      east: 'none',
      south: 'none',
      west: 'none',
    };

    for (const dir of HORIZONTAL_DIRS) {
      const [dx, , dz] = dirOffset(dir);
      const side = lookup.get(x + dx, y, z + dz);
      const sideUp = lookup.get(x + dx, y + 1, z + dz);
      const sideDown = lookup.get(x + dx, y - 1, z + dz);

      if (!aboveCutsWire && hasSturdyTopForDust(side) && sideUp.name === 'minecraft:redstone_wire') {
        rawConn[dir] = 'up';
      } else if (isRedstoneWireTarget(side, dir)) {
        rawConn[dir] = 'side';
      } else if (!isRedstoneConductor(side) && sideDown.name === 'minecraft:redstone_wire') {
        rawConn[dir] = 'side';
      } else {
        rawConn[dir] = 'none';
      }
    }

    // Java 1.16+ wire shape rules:
    // - 1 connection -> extend opposite side to 'side' (straight line across block)
    // - 0 connections -> default to cross (all 4 = 'side') unless explicitly locked
    const connectedDirs = HORIZONTAL_DIRS.filter((d) => rawConn[d] !== 'none');
    if (connectedDirs.length === 1) {
      const opp = oppositeDir(connectedDirs[0]);
      if (rawConn[opp] === 'none') rawConn[opp] = 'side';
    } else if (connectedDirs.length === 0) {
      const anyLocked = HORIZONTAL_DIRS.some((d) => locks?.has(d));
      if (!anyLocked) {
        rawConn.north = 'side';
        rawConn.east = 'side';
        rawConn.south = 'side';
        rawConn.west = 'side';
      }
    }

    for (const dir of HORIZONTAL_DIRS) {
      setIfUnlocked(dir, rawConn[dir]);
    }
  }

  if (changed) {
    const allowed = registry.getAllowedProperties(state.name);
    const filtered: Record<string, string> = {};
    for (const [k, v] of Object.entries(props)) {
      if (k in allowed && allowed[k].includes(v)) {
        filtered[k] = v;
      }
    }
    target.set(x, y, z, {
      name: state.name,
      properties: sortProperties(filtered),
    });
  }
}

/**
 * Live single-coordinate auto-state update for simulation ticks (rails, wire, fences, stairs, chests).
 */
export function resolveAutoStateAtCoord(
  grid: VoxelVolume,
  x: number,
  y: number,
  z: number,
  registry: BlockRegistry
): void {
  if (!grid.inBounds(x, y, z)) return;
  const st = grid.get(x, y, z);
  if (isAirName(st.name)) return;
  resolveAutoStateAt(grid, grid, x, y, z, st, grid.index(x, y, z), new Map(), registry);
}

function isAutoStatePaletteCandidate(name: string): boolean {
  if (isAirName(name)) return false;
  if (
    name === 'minecraft:redstone_wire' ||
    name === 'minecraft:iron_bars' ||
    name === 'minecraft:glass_pane' ||
    name === 'minecraft:chest' ||
    name === 'minecraft:trapped_chest' ||
    isRailBlockName(name)
  ) {
    return true;
  }
  return (
    name.endsWith('_fence') ||
    name.endsWith('_pane') ||
    name.endsWith('_wall') ||
    name.endsWith('_stairs')
  );
}

/**
 * Post-compilation pass that computes vanilla Minecraft neighbor-dependent states
 * (fences, iron bars, glass panes, walls, corner stairs, rails, double chests, redstone wire)
 * while strictly respecting any property keys explicitly set by the author.
 */
export function resolveAutoStates(
  grid: VoxelGrid,
  explicitLocks: Map<number, Set<string>>,
  registry: BlockRegistry
): void {
  const palLen = grid.palette.length;
  const candMask = new Uint8Array(palLen);
  let anyCandidate = false;
  for (let i = 1; i < palLen; i++) {
    if (isAutoStatePaletteCandidate(grid.palette[i].name)) {
      candMask[i] = 1;
      anyCandidate = true;
    }
  }
  if (!anyCandidate) return;

  const snapshot = grid.clone();
  const data = snapshot.data;
  const palette = snapshot.palette;
  const sx = snapshot.size[0];
  const sy = snapshot.size[1];
  const sz = snapshot.size[2];
  let idx = 0;
  for (let y = 0; y < sy; y++) {
    for (let z = 0; z < sz; z++) {
      for (let x = 0; x < sx; x++) {
        const pIdx = data[idx];
        if (pIdx !== 0 && candMask[pIdx] === 1) {
          resolveAutoStateAt(grid, snapshot, x, y, z, palette[pIdx], idx, explicitLocks, registry);
        }
        idx++;
      }
    }
  }
}

/**
 * Resolves auto-states cleanly on specific world seam coordinates inside a large
 * SparseChunkGrid without cloning the entire world volume.
 */
export function resolveSparseAutoStatesAtCoords(
  world: VoxelVolume,
  coords: Iterable<Vec3>,
  explicitLocks: Map<number, Set<string>>,
  registry: BlockRegistry
): void {
  const snapshotMap = new Map<number, CanonicalBlockState>();
  const uniqueCoords: Array<{ pos: Vec3; idx: number }> = [];

  for (const [rawX, rawY, rawZ] of coords) {
    const x = Math.round(rawX);
    const y = Math.round(rawY);
    const z = Math.round(rawZ);
    if (!world.inBounds(x, y, z)) continue;
    const idx = world.index(x, y, z);
    if (snapshotMap.has(idx)) continue;
    const st = world.get(x, y, z);
    snapshotMap.set(idx, { name: st.name, properties: { ...st.properties } });
    if (!isAirName(st.name)) {
      uniqueCoords.push({ pos: [x, y, z], idx });
    }
  }

  const lookupView: VoxelVolume = {
    size: world.size,
    volume: world.volume,
    palette: world.palette,
    inBounds: (x, y, z) => world.inBounds(x, y, z),
    index: (x, y, z) => world.index(x, y, z),
    getPaletteIndex: (x, y, z) => world.getPaletteIndex(x, y, z),
    get: (x, y, z) => {
      if (!world.inBounds(x, y, z)) return world.get(x, y, z);
      const cached = snapshotMap.get(world.index(x, y, z));
      return cached ?? world.get(x, y, z);
    },
    getName: (x, y, z) => lookupView.get(x, y, z).name,
    isAir: (x, y, z) => isAirName(lookupView.get(x, y, z).name),
    set: (...args) => world.set(...args),
    setTileEntity: (...args) => world.setTileEntity(...args),
    getTileEntity: (...args) => world.getTileEntity(...args),
    getAllTileEntities: () => world.getAllTileEntities(),
    countNonAir: () => world.countNonAir(),
    forEachNonAir: (cb) => world.forEachNonAir(cb),
    computeBillOfMaterials: () => world.computeBillOfMaterials(),
  };

  for (const { pos: [x, y, z], idx } of uniqueCoords) {
    const st = snapshotMap.get(idx)!;
    resolveAutoStateAt(world, lookupView, x, y, z, st, idx, explicitLocks, registry);
  }
}
