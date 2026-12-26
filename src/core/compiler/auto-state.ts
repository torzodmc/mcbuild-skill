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

function isRedstoneWireTarget(
  neighbor: CanonicalBlockState,
  fromDir: HorizontalDir
): boolean {
  const n = neighbor.name;
  if (n === 'minecraft:redstone_wire') return true;
  if (n === 'minecraft:repeater' || n === 'minecraft:comparator') {
    const f = neighbor.properties.facing;
    return f === fromDir || f === oppositeDir(fromDir);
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
    n === 'minecraft:tripwire_hook'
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
  } else if (state.name === 'minecraft:redstone_wire') {
    const above = lookup.get(x, y + 1, z);
    const aboveBlocksStepUp = isFullSolidCube(above);

    for (const dir of HORIZONTAL_DIRS) {
      const [dx, , dz] = dirOffset(dir);
      const side = lookup.get(x + dx, y, z + dz);
      const sideUp = lookup.get(x + dx, y + 1, z + dz);
      const sideDown = lookup.get(x + dx, y - 1, z + dz);

      if (!aboveBlocksStepUp && isFullSolidCube(side) && sideUp.name === 'minecraft:redstone_wire') {
        setIfUnlocked(dir, 'up');
      } else if (isRedstoneWireTarget(side, dir)) {
        setIfUnlocked(dir, 'side');
      } else if (!isFullSolidCube(side) && sideDown.name === 'minecraft:redstone_wire') {
        setIfUnlocked(dir, 'side');
      } else {
        setIfUnlocked(dir, 'none');
      }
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
 * Post-compilation pass that computes vanilla Minecraft neighbor-dependent states
 * (fences, iron bars, glass panes, walls, corner stairs, redstone wire connections)
 * while strictly respecting any property keys explicitly set by the author.
 */
export function resolveAutoStates(
  grid: VoxelGrid,
  explicitLocks: Map<number, Set<string>>,
  registry: BlockRegistry
): void {
  const snapshot = grid.clone();
  snapshot.forEachNonAir((x, y, z, state, idx) => {
    resolveAutoStateAt(grid, snapshot, x, y, z, state, idx, explicitLocks, registry);
  });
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
