import type { CanonicalBlockState } from '../types.ts';

/**
 * Common LLM hallucinations, singular/plural slip-ups, legacy 1.12/1.19 names,
 * and shorthand names mapped to canonical Minecraft 1.21.4 block IDs (unprefixed).
 */
export const BLOCK_ALIASES: Record<string, string> = {
  // Terrain & Foliage
  grass: 'short_grass',
  grass_block_top: 'grass_block',
  grass_path: 'dirt_path',
  path_block: 'dirt_path',
  vines: 'vine',
  sugar_cane_block: 'sugar_cane',
  sugarcane: 'sugar_cane',
  reeds: 'sugar_cane',
  lilypad: 'lily_pad',
  azalea_leaves_flowering: 'flowering_azalea_leaves',
  hay: 'hay_block',
  haybale: 'hay_block',
  hay_bale: 'hay_block',
  snow_block_full: 'snow_block',
  snow_layer: 'snow',
  clay_block: 'clay',
  moss: 'moss_block',
  mushroom_stem_block: 'mushroom_stem',

  // Stone & Brick Plurals / Trap Variants
  brick: 'bricks',
  brick_block: 'bricks',
  bricks_stairs: 'brick_stairs',
  bricks_slab: 'brick_slab',
  bricks_wall: 'brick_wall',
  stone_brick: 'stone_bricks',
  stone_bricks_block: 'stone_bricks',
  stone_bricks_stairs: 'stone_brick_stairs',
  stone_bricks_slab: 'stone_brick_slab',
  stone_bricks_wall: 'stone_brick_wall',
  mossy_stone_brick: 'mossy_stone_bricks',
  mossy_stone_bricks_stairs: 'mossy_stone_brick_stairs',
  mossy_stone_bricks_slab: 'mossy_stone_brick_slab',
  mossy_stone_bricks_wall: 'mossy_stone_brick_wall',
  cracked_stone_brick: 'cracked_stone_bricks',
  chiseled_stone_brick: 'chiseled_stone_bricks',
  deepslate_brick: 'deepslate_bricks',
  deepslate_bricks_stairs: 'deepslate_brick_stairs',
  deepslate_bricks_slab: 'deepslate_brick_slab',
  deepslate_bricks_wall: 'deepslate_brick_wall',
  cracked_deepslate_brick: 'cracked_deepslate_bricks',
  deepslate_tile: 'deepslate_tiles',
  deepslate_tiles_stairs: 'deepslate_tile_stairs',
  deepslate_tiles_slab: 'deepslate_tile_slab',
  deepslate_tiles_wall: 'deepslate_tile_wall',
  cracked_deepslate_tile: 'cracked_deepslate_tiles',
  polished_deepslate_brick: 'deepslate_bricks',
  tuff_brick: 'tuff_bricks',
  tuff_bricks_stairs: 'tuff_brick_stairs',
  tuff_bricks_slab: 'tuff_brick_slab',
  tuff_bricks_wall: 'tuff_brick_wall',
  mud_brick: 'mud_bricks',
  mud_bricks_stairs: 'mud_brick_stairs',
  mud_bricks_slab: 'mud_brick_slab',
  mud_bricks_wall: 'mud_brick_wall',
  nether_brick: 'nether_bricks',
  nether_brick_block: 'nether_bricks',
  nether_bricks_stairs: 'nether_brick_stairs',
  nether_bricks_slab: 'nether_brick_slab',
  nether_bricks_wall: 'nether_brick_wall',
  nether_bricks_fence: 'nether_brick_fence',
  red_nether_brick: 'red_nether_bricks',
  red_nether_bricks_stairs: 'red_nether_brick_stairs',
  red_nether_bricks_slab: 'red_nether_brick_slab',
  red_nether_bricks_wall: 'red_nether_brick_wall',
  end_stone_brick: 'end_stone_bricks',
  end_stone_bricks_stairs: 'end_stone_brick_stairs',
  end_stone_bricks_slab: 'end_stone_brick_slab',
  end_stone_bricks_wall: 'end_stone_brick_wall',
  prismarine_brick: 'prismarine_bricks',
  prismarine_bricks_stairs: 'prismarine_brick_stairs',
  prismarine_bricks_slab: 'prismarine_brick_slab',
  polished_blackstone_brick: 'polished_blackstone_bricks',
  polished_blackstone_bricks_stairs: 'polished_blackstone_brick_stairs',
  polished_blackstone_bricks_slab: 'polished_blackstone_brick_slab',
  polished_blackstone_bricks_wall: 'polished_blackstone_brick_wall',
  quartz_brick: 'quartz_bricks',
  resin_brick: 'resin_bricks',
  resin_bricks_stairs: 'resin_brick_stairs',
  resin_bricks_slab: 'resin_brick_slab',
  resin_bricks_wall: 'resin_brick_wall',
  cobble: 'cobblestone',
  cobble_stairs: 'cobblestone_stairs',
  cobble_slab: 'cobblestone_slab',
  cobble_wall: 'cobblestone_wall',
  mossy_cobble: 'mossy_cobblestone',
  smooth_stone_stairs: 'stone_stairs',
  quartz: 'quartz_block',
  smooth_quartz_block: 'smooth_quartz',

  // Wood Singular -> Plural & Shorthands
  planks: 'oak_planks',
  wood_planks: 'oak_planks',
  wooden_planks: 'oak_planks',
  oak_plank: 'oak_planks',
  spruce_plank: 'spruce_planks',
  birch_plank: 'birch_planks',
  jungle_plank: 'jungle_planks',
  acacia_plank: 'acacia_planks',
  dark_oak_plank: 'dark_oak_planks',
  mangrove_plank: 'mangrove_planks',
  cherry_plank: 'cherry_planks',
  bamboo_plank: 'bamboo_planks',
  crimson_plank: 'crimson_planks',
  warped_plank: 'warped_planks',
  pale_oak_plank: 'pale_oak_planks',
  wooden_door: 'oak_door',
  wooden_trapdoor: 'oak_trapdoor',
  wooden_fence: 'oak_fence',
  wooden_slab: 'oak_slab',
  wooden_stairs: 'oak_stairs',
  wooden_button: 'oak_button',
  wooden_pressure_plate: 'oak_pressure_plate',
  fence: 'oak_fence',
  fence_gate: 'oak_fence_gate',
  trapdoor: 'oak_trapdoor',
  sign: 'oak_sign',

  // Metals, Copper & Glass
  copper: 'copper_block',
  waxed_copper: 'waxed_copper_block',
  cut_copper_block: 'cut_copper',
  iron_bar: 'iron_bars',
  chain_block: 'chain',
  glass_block: 'glass',
  stained_glass_block: 'white_stained_glass',
  stained_glass_pane: 'white_stained_glass_pane',
  terracotta_block: 'terracotta',
  hardened_clay: 'terracotta',
  concrete_block: 'white_concrete',
  wool_block: 'white_wool',
  glowstone_block: 'glowstone',

  // Redstone & Utility
  redstone_dust: 'redstone_wire',
  redstone: 'redstone_wire',
  redstone_repeater: 'repeater',
  redstone_comparator: 'comparator',
  piston_sticky: 'sticky_piston',
  slime: 'slime_block',
  honey: 'honey_block',
  workbench: 'crafting_table',
  enchantment_table: 'enchanting_table',
  book_shelf: 'bookshelf',
  chest_block: 'chest',
  furnace_block: 'furnace',
  water_source: 'water',
  lava_source: 'lava',
  flower_pot_empty: 'flower_pot',
  cauldron_empty: 'cauldron',
  note_block: 'note_block',
  noteblock: 'note_block',
};

const WOOD_TYPES = [
  'oak',
  'spruce',
  'birch',
  'jungle',
  'acacia',
  'dark_oak',
  'mangrove',
  'cherry',
  'bamboo',
  'crimson',
  'warped',
  'pale_oak',
];

const DYE_COLORS = [
  'white',
  'orange',
  'magenta',
  'light_blue',
  'yellow',
  'lime',
  'pink',
  'gray',
  'light_gray',
  'cyan',
  'purple',
  'blue',
  'brown',
  'green',
  'red',
  'black',
];

/**
 * Resolves contextual block variants when a property implies a distinct Mojang block ID
 * (e.g., `torch[facing=north]` -> `wall_torch[facing=north]`, `oak_sign[facing=south]` -> `oak_wall_sign[facing=south]`).
 */
export function resolveContextualBlockId(
  unprefixedId: string,
  props: Record<string, string>
): { id: string; props: Record<string, string> } {
  const nextProps = { ...props };

  if (unprefixedId === 'torch' && 'facing' in nextProps) {
    return { id: 'wall_torch', props: nextProps };
  }
  if (unprefixedId === 'soul_torch' && 'facing' in nextProps) {
    return { id: 'soul_wall_torch', props: nextProps };
  }
  if (unprefixedId === 'redstone_torch' && 'facing' in nextProps) {
    return { id: 'redstone_wall_torch', props: nextProps };
  }

  for (const wood of WOOD_TYPES) {
    if (unprefixedId === `${wood}_sign` && 'facing' in nextProps) {
      return { id: `${wood}_wall_sign`, props: nextProps };
    }
    if (unprefixedId === `${wood}_hanging_sign` && 'facing' in nextProps) {
      return { id: `${wood}_wall_hanging_sign`, props: nextProps };
    }
  }

  for (const color of DYE_COLORS) {
    if (unprefixedId === `${color}_banner` && 'facing' in nextProps) {
      return { id: `${color}_wall_banner`, props: nextProps };
    }
  }

  // Common property synonym rewrites
  if (unprefixedId.endsWith('_slab')) {
    if (nextProps.half === 'top' || nextProps.half === 'bottom' || nextProps.half === 'double') {
      nextProps.type = nextProps.half;
      delete nextProps.half;
    }
  }
  if (unprefixedId.endsWith('_stairs')) {
    if (nextProps.half === 'upper') nextProps.half = 'top';
    if (nextProps.half === 'lower') nextProps.half = 'bottom';
  }
  if (unprefixedId.endsWith('_door')) {
    if (nextProps.half === 'top') nextProps.half = 'upper';
    if (nextProps.half === 'bottom') nextProps.half = 'lower';
  }

  return { id: unprefixedId, props: nextProps };
}

/**
 * Maps a placed blockstate into the survival inventory item needed to build it.
 * Returns null for non-item technical parts or second halves of multi-block items (door upper, bed head, etc.).
 */
export function blockToSurvivalItem(state: CanonicalBlockState): { item: string; count: number } | null {
  const short = state.name.startsWith('minecraft:') ? state.name.slice('minecraft:'.length) : state.name;

  if (
    short === 'air' ||
    short === 'cave_air' ||
    short === 'void_air' ||
    short === 'piston_head' ||
    short === 'moving_piston' ||
    short === 'fire' ||
    short === 'soul_fire' ||
    short === 'nether_portal' ||
    short === 'end_portal' ||
    short === 'bubble_column'
  ) {
    return null;
  }

  // Only count lower half of doors & foot of beds & tall plants
  if (state.properties.half === 'upper') return null;
  if (short.endsWith('_bed') && state.properties.part === 'head') return null;

  // Double slabs require 2 slab items
  if (short.endsWith('_slab') && state.properties.type === 'double') {
    return { item: `minecraft:${short}`, count: 2 };
  }

  // Candles / sea pickles / turtle eggs can stack up to 4 per voxel
  if (short === 'candle' || short.endsWith('_candle')) {
    const c = parseInt(state.properties.candles ?? '1', 10);
    return { item: `minecraft:${short}`, count: Number.isFinite(c) ? c : 1 };
  }
  if (short === 'sea_pickle') {
    const c = parseInt(state.properties.pickles ?? '1', 10);
    return { item: `minecraft:${short}`, count: Number.isFinite(c) ? c : 1 };
  }

  // Water/lava only count source blocks (level=0)
  if (short === 'water') {
    return state.properties.level === '0' ? { item: 'minecraft:water_bucket', count: 1 } : null;
  }
  if (short === 'lava') {
    return state.properties.level === '0' ? { item: 'minecraft:lava_bucket', count: 1 } : null;
  }

  // Block IDs whose survival item name differs
  const itemRenames: Record<string, string> = {
    redstone_wire: 'redstone',
    wall_torch: 'torch',
    soul_wall_torch: 'soul_torch',
    redstone_wall_torch: 'redstone_torch',
    wheat: 'wheat_seeds',
    carrots: 'carrot',
    potatoes: 'potato',
    beetroots: 'beetroot_seeds',
    melon_stem: 'melon_seeds',
    attached_melon_stem: 'melon_seeds',
    pumpkin_stem: 'pumpkin_seeds',
    attached_pumpkin_stem: 'pumpkin_seeds',
    tripwire: 'string',
    bamboo_sapling: 'bamboo',
    sweet_berry_bush: 'sweet_berries',
    cocoa: 'cocoa_beans',
    powder_snow: 'powder_snow_bucket',
  };
  if (short in itemRenames) {
    return { item: `minecraft:${itemRenames[short]}`, count: 1 };
  }

  if (short.includes('_wall_sign')) {
    return { item: `minecraft:${short.replace('_wall_sign', '_sign')}`, count: 1 };
  }
  if (short.includes('_wall_hanging_sign')) {
    return { item: `minecraft:${short.replace('_wall_hanging_sign', '_hanging_sign')}`, count: 1 };
  }
  if (short.includes('_wall_banner')) {
    return { item: `minecraft:${short.replace('_wall_banner', '_banner')}`, count: 1 };
  }
  if (short.startsWith('potted_')) {
    // Potted plant requires both flower_pot and the plant, approximate as flower_pot + plant?
    // Return plant item string grouped cleanly, or "minecraft:" + plant. Keeping block->flower_pot simple:
    return { item: 'minecraft:flower_pot', count: 1 };
  }

  return { item: `minecraft:${short}`, count: 1 };
}
