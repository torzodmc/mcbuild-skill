import type { CanonicalBlockState, SimMobType, TileEntityItem } from '../types.ts';

export interface MobLootDrop {
  item: string;
  cookedItem?: string;
  min: number;
  max: number;
  chance?: number; // 0..1, default 1.0
  requireUnsheared?: boolean;
}

export interface MobCatalogEntry {
  type: SimMobType;
  label: string;
  width: number;
  height: number;
  babyWidth: number;
  babyHeight: number;
  maxHp: number;
  walkSpeed: number; // blocks per game tick (~0.10 - 0.14)
  hostile: boolean;
  undead: boolean;
  fireImmune: boolean;
  fallImmune: boolean;
  drownImmune: boolean;
  witherImmune: boolean;
  sinksInWater: boolean;
  waterDamages: boolean;
  burnsInSunlight: boolean;
  canRideMinecart: boolean;
  xpMin: number;
  xpMax: number;
  loot: MobLootDrop[];
}

export const MOB_CATALOG: Record<SimMobType, MobCatalogEntry> = {
  zombie: {
    type: 'zombie',
    label: 'Zombie',
    width: 0.6,
    height: 1.95,
    babyWidth: 0.3,
    babyHeight: 0.975,
    maxHp: 20,
    walkSpeed: 0.115,
    hostile: true,
    undead: true,
    fireImmune: false,
    fallImmune: false,
    drownImmune: true,
    witherImmune: false,
    sinksInWater: false,
    waterDamages: false,
    burnsInSunlight: true,
    canRideMinecart: true,
    xpMin: 5,
    xpMax: 5,
    loot: [
      { item: 'minecraft:rotten_flesh', min: 0, max: 2 },
      { item: 'minecraft:iron_ingot', min: 1, max: 1, chance: 0.025 },
    ],
  },
  skeleton: {
    type: 'skeleton',
    label: 'Skeleton',
    width: 0.6,
    height: 1.99,
    babyWidth: 0.6,
    babyHeight: 1.99,
    maxHp: 20,
    walkSpeed: 0.115,
    hostile: true,
    undead: true,
    fireImmune: false,
    fallImmune: false,
    drownImmune: true,
    witherImmune: false,
    sinksInWater: false,
    waterDamages: false,
    burnsInSunlight: true,
    canRideMinecart: true,
    xpMin: 5,
    xpMax: 5,
    loot: [
      { item: 'minecraft:bone', min: 0, max: 2 },
      { item: 'minecraft:arrow', min: 0, max: 2 },
    ],
  },
  creeper: {
    type: 'creeper',
    label: 'Creeper',
    width: 0.6,
    height: 1.7,
    babyWidth: 0.6,
    babyHeight: 1.7,
    maxHp: 20,
    walkSpeed: 0.115,
    hostile: true,
    undead: false,
    fireImmune: false,
    fallImmune: false,
    drownImmune: false,
    witherImmune: false,
    sinksInWater: false,
    waterDamages: false,
    burnsInSunlight: false,
    canRideMinecart: true,
    xpMin: 5,
    xpMax: 5,
    loot: [{ item: 'minecraft:gunpowder', min: 0, max: 2 }],
  },
  spider: {
    type: 'spider',
    label: 'Spider',
    width: 1.4,
    height: 0.9,
    babyWidth: 1.4,
    babyHeight: 0.9,
    maxHp: 16,
    walkSpeed: 0.135,
    hostile: true,
    undead: false,
    fireImmune: false,
    fallImmune: false,
    drownImmune: false,
    witherImmune: false,
    sinksInWater: false,
    waterDamages: false,
    burnsInSunlight: false,
    canRideMinecart: true,
    xpMin: 5,
    xpMax: 5,
    loot: [
      { item: 'minecraft:string', min: 0, max: 2 },
      { item: 'minecraft:spider_eye', min: 1, max: 1, chance: 0.33 },
    ],
  },
  witch: {
    type: 'witch',
    label: 'Witch',
    width: 0.6,
    height: 1.95,
    babyWidth: 0.6,
    babyHeight: 1.95,
    maxHp: 26,
    walkSpeed: 0.11,
    hostile: true,
    undead: false,
    fireImmune: false,
    fallImmune: false,
    drownImmune: false,
    witherImmune: false,
    sinksInWater: false,
    waterDamages: false,
    burnsInSunlight: false,
    canRideMinecart: true,
    xpMin: 5,
    xpMax: 5,
    loot: [
      { item: 'minecraft:redstone', min: 0, max: 2, chance: 0.5 },
      { item: 'minecraft:glowstone_dust', min: 0, max: 2, chance: 0.45 },
      { item: 'minecraft:gunpowder', min: 0, max: 2, chance: 0.45 },
      { item: 'minecraft:sugar', min: 0, max: 2, chance: 0.4 },
      { item: 'minecraft:glass_bottle', min: 0, max: 2, chance: 0.35 },
      { item: 'minecraft:stick', min: 0, max: 2, chance: 0.4 },
    ],
  },
  enderman: {
    type: 'enderman',
    label: 'Enderman',
    width: 0.6,
    height: 2.9,
    babyWidth: 0.6,
    babyHeight: 2.9,
    maxHp: 40,
    walkSpeed: 0.145,
    hostile: true,
    undead: false,
    fireImmune: false,
    fallImmune: false,
    drownImmune: false,
    witherImmune: false,
    sinksInWater: false,
    waterDamages: true,
    burnsInSunlight: false,
    canRideMinecart: true,
    xpMin: 5,
    xpMax: 5,
    loot: [{ item: 'minecraft:ender_pearl', min: 0, max: 1 }],
  },
  iron_golem: {
    type: 'iron_golem',
    label: 'Iron Golem',
    width: 1.4,
    height: 2.7,
    babyWidth: 1.4,
    babyHeight: 2.7,
    maxHp: 100,
    walkSpeed: 0.11,
    hostile: false,
    undead: false,
    fireImmune: false,
    fallImmune: true,
    drownImmune: true,
    witherImmune: false,
    sinksInWater: true,
    waterDamages: false,
    burnsInSunlight: false,
    canRideMinecart: false,
    xpMin: 0,
    xpMax: 0,
    loot: [
      { item: 'minecraft:iron_ingot', min: 3, max: 5 },
      { item: 'minecraft:poppy', min: 0, max: 2 },
    ],
  },
  villager: {
    type: 'villager',
    label: 'Villager',
    width: 0.6,
    height: 1.95,
    babyWidth: 0.3,
    babyHeight: 0.975,
    maxHp: 20,
    walkSpeed: 0.12,
    hostile: false,
    undead: false,
    fireImmune: false,
    fallImmune: false,
    drownImmune: false,
    witherImmune: false,
    sinksInWater: false,
    waterDamages: false,
    burnsInSunlight: false,
    canRideMinecart: true,
    xpMin: 0,
    xpMax: 0,
    loot: [],
  },
  chicken: {
    type: 'chicken',
    label: 'Chicken',
    width: 0.4,
    height: 0.7,
    babyWidth: 0.2,
    babyHeight: 0.35,
    maxHp: 4,
    walkSpeed: 0.1,
    hostile: false,
    undead: false,
    fireImmune: false,
    fallImmune: true,
    drownImmune: false,
    witherImmune: false,
    sinksInWater: false,
    waterDamages: false,
    burnsInSunlight: false,
    canRideMinecart: true,
    xpMin: 1,
    xpMax: 3,
    loot: [
      { item: 'minecraft:chicken', cookedItem: 'minecraft:cooked_chicken', min: 1, max: 1 },
      { item: 'minecraft:feather', min: 0, max: 2 },
    ],
  },
  cow: {
    type: 'cow',
    label: 'Cow',
    width: 0.9,
    height: 1.4,
    babyWidth: 0.45,
    babyHeight: 0.7,
    maxHp: 10,
    walkSpeed: 0.1,
    hostile: false,
    undead: false,
    fireImmune: false,
    fallImmune: false,
    drownImmune: false,
    witherImmune: false,
    sinksInWater: false,
    waterDamages: false,
    burnsInSunlight: false,
    canRideMinecart: true,
    xpMin: 1,
    xpMax: 3,
    loot: [
      { item: 'minecraft:beef', cookedItem: 'minecraft:cooked_beef', min: 1, max: 3 },
      { item: 'minecraft:leather', min: 0, max: 2 },
    ],
  },
  sheep: {
    type: 'sheep',
    label: 'Sheep',
    width: 0.9,
    height: 1.3,
    babyWidth: 0.45,
    babyHeight: 0.65,
    maxHp: 8,
    walkSpeed: 0.1,
    hostile: false,
    undead: false,
    fireImmune: false,
    fallImmune: false,
    drownImmune: false,
    witherImmune: false,
    sinksInWater: false,
    waterDamages: false,
    burnsInSunlight: false,
    canRideMinecart: true,
    xpMin: 1,
    xpMax: 3,
    loot: [
      { item: 'minecraft:mutton', cookedItem: 'minecraft:cooked_mutton', min: 1, max: 2 },
      { item: 'minecraft:white_wool', min: 1, max: 1, requireUnsheared: true },
    ],
  },
  pig: {
    type: 'pig',
    label: 'Pig',
    width: 0.9,
    height: 0.9,
    babyWidth: 0.45,
    babyHeight: 0.45,
    maxHp: 10,
    walkSpeed: 0.1,
    hostile: false,
    undead: false,
    fireImmune: false,
    fallImmune: false,
    drownImmune: false,
    witherImmune: false,
    sinksInWater: false,
    waterDamages: false,
    burnsInSunlight: false,
    canRideMinecart: true,
    xpMin: 1,
    xpMax: 3,
    loot: [{ item: 'minecraft:porkchop', cookedItem: 'minecraft:cooked_porkchop', min: 1, max: 3 }],
  },
  slime: {
    type: 'slime',
    label: 'Slime',
    width: 2.04,
    height: 2.04,
    babyWidth: 0.51,
    babyHeight: 0.51,
    maxHp: 16,
    walkSpeed: 0.11,
    hostile: true,
    undead: false,
    fireImmune: false,
    fallImmune: false,
    drownImmune: false,
    witherImmune: false,
    sinksInWater: false,
    waterDamages: false,
    burnsInSunlight: false,
    canRideMinecart: false,
    xpMin: 1,
    xpMax: 4,
    loot: [{ item: 'minecraft:slime_ball', min: 0, max: 2 }],
  },
  zombified_piglin: {
    type: 'zombified_piglin',
    label: 'Zombified Piglin',
    width: 0.6,
    height: 1.95,
    babyWidth: 0.3,
    babyHeight: 0.975,
    maxHp: 20,
    walkSpeed: 0.125,
    hostile: true,
    undead: true,
    fireImmune: true,
    fallImmune: false,
    drownImmune: true,
    witherImmune: false,
    sinksInWater: false,
    waterDamages: false,
    burnsInSunlight: false,
    canRideMinecart: true,
    xpMin: 5,
    xpMax: 5,
    loot: [
      { item: 'minecraft:rotten_flesh', min: 0, max: 1 },
      { item: 'minecraft:gold_nugget', min: 0, max: 1 },
      { item: 'minecraft:gold_ingot', min: 1, max: 1, chance: 0.025 },
    ],
  },
  blaze: {
    type: 'blaze',
    label: 'Blaze',
    width: 0.6,
    height: 1.8,
    babyWidth: 0.6,
    babyHeight: 1.8,
    maxHp: 20,
    walkSpeed: 0.1,
    hostile: true,
    undead: false,
    fireImmune: true,
    fallImmune: true,
    drownImmune: false,
    witherImmune: false,
    sinksInWater: false,
    waterDamages: true,
    burnsInSunlight: false,
    canRideMinecart: true,
    xpMin: 10,
    xpMax: 10,
    loot: [{ item: 'minecraft:blaze_rod', min: 0, max: 1 }],
  },
  wither_skeleton: {
    type: 'wither_skeleton',
    label: 'Wither Skeleton',
    width: 0.7,
    height: 2.4,
    babyWidth: 0.7,
    babyHeight: 2.4,
    maxHp: 20,
    walkSpeed: 0.12,
    hostile: true,
    undead: true,
    fireImmune: true,
    fallImmune: false,
    drownImmune: true,
    witherImmune: true,
    sinksInWater: false,
    waterDamages: false,
    burnsInSunlight: false,
    canRideMinecart: true,
    xpMin: 5,
    xpMax: 5,
    loot: [
      { item: 'minecraft:coal', min: 0, max: 1 },
      { item: 'minecraft:bone', min: 0, max: 2 },
      { item: 'minecraft:wither_skeleton_skull', min: 1, max: 1, chance: 0.025 },
    ],
  },
  guardian: {
    type: 'guardian',
    label: 'Guardian',
    width: 0.85,
    height: 0.85,
    babyWidth: 0.85,
    babyHeight: 0.85,
    maxHp: 30,
    walkSpeed: 0.11,
    hostile: true,
    undead: false,
    fireImmune: false,
    fallImmune: false,
    drownImmune: true,
    witherImmune: false,
    sinksInWater: true,
    waterDamages: false,
    burnsInSunlight: false,
    canRideMinecart: true,
    xpMin: 10,
    xpMax: 10,
    loot: [
      { item: 'minecraft:prismarine_shard', min: 0, max: 2 },
      { item: 'minecraft:prismarine_crystals', min: 0, max: 1, chance: 0.4 },
      { item: 'minecraft:cod', cookedItem: 'minecraft:cooked_cod', min: 0, max: 1, chance: 0.4 },
    ],
  },
  drowned: {
    type: 'drowned',
    label: 'Drowned',
    width: 0.6,
    height: 1.95,
    babyWidth: 0.3,
    babyHeight: 0.975,
    maxHp: 20,
    walkSpeed: 0.11,
    hostile: true,
    undead: true,
    fireImmune: false,
    fallImmune: false,
    drownImmune: true,
    witherImmune: false,
    sinksInWater: false,
    waterDamages: false,
    burnsInSunlight: true,
    canRideMinecart: true,
    xpMin: 5,
    xpMax: 5,
    loot: [
      { item: 'minecraft:rotten_flesh', min: 0, max: 2 },
      { item: 'minecraft:copper_ingot', min: 1, max: 1, chance: 0.11 },
    ],
  },
  cat: {
    type: 'cat',
    label: 'Cat',
    width: 0.6,
    height: 0.7,
    babyWidth: 0.3,
    babyHeight: 0.35,
    maxHp: 10,
    walkSpeed: 0.12,
    hostile: false,
    undead: false,
    fireImmune: false,
    fallImmune: true,
    drownImmune: false,
    witherImmune: false,
    sinksInWater: false,
    waterDamages: false,
    burnsInSunlight: false,
    canRideMinecart: true,
    xpMin: 1,
    xpMax: 3,
    loot: [{ item: 'minecraft:string', min: 0, max: 2 }],
  },
  snow_golem: {
    type: 'snow_golem',
    label: 'Snow Golem',
    width: 0.7,
    height: 1.9,
    babyWidth: 0.7,
    babyHeight: 1.9,
    maxHp: 4,
    walkSpeed: 0.1,
    hostile: false,
    undead: false,
    fireImmune: false,
    fallImmune: false,
    drownImmune: false,
    witherImmune: false,
    sinksInWater: false,
    waterDamages: true,
    burnsInSunlight: false,
    canRideMinecart: true,
    xpMin: 0,
    xpMax: 0,
    loot: [{ item: 'minecraft:snowball', min: 0, max: 15 }],
  },
  endermite: {
    type: 'endermite',
    label: 'Endermite',
    width: 0.4,
    height: 0.3,
    babyWidth: 0.4,
    babyHeight: 0.3,
    maxHp: 8,
    walkSpeed: 0.11,
    hostile: true,
    undead: false,
    fireImmune: false,
    fallImmune: false,
    drownImmune: false,
    witherImmune: false,
    sinksInWater: false,
    waterDamages: false,
    burnsInSunlight: false,
    canRideMinecart: true,
    xpMin: 3,
    xpMax: 3,
    loot: [],
  },
};

const STACK_16_ITEMS = new Set([
  'minecraft:ender_pearl',
  'minecraft:egg',
  'minecraft:snowball',
  'minecraft:bucket',
  'minecraft:honey_bottle',
  'minecraft:armor_stand',
  'minecraft:writable_book',
  'minecraft:written_book',
]);

const STACK_1_ITEMS = new Set([
  'minecraft:shears',
  'minecraft:water_bucket',
  'minecraft:lava_bucket',
  'minecraft:milk_bucket',
  'minecraft:powder_snow_bucket',
  'minecraft:flint_and_steel',
  'minecraft:minecart',
  'minecraft:hopper_minecart',
  'minecraft:chest_minecart',
  'minecraft:tnt_minecart',
  'minecraft:furnace_minecart',
  'minecraft:saddle',
  'minecraft:cake',
  'minecraft:potion',
  'minecraft:splash_potion',
  'minecraft:lingering_potion',
  'minecraft:bow',
  'minecraft:crossbow',
  'minecraft:trident',
  'minecraft:fishing_rod',
  'minecraft:shield',
  'minecraft:elytra',
  'minecraft:totem_of_undying',
  'minecraft:shulker_box',
]);

export function getItemMaxStack(rawId: string): number {
  const id = rawId.startsWith('minecraft:') ? rawId : `minecraft:${rawId}`;
  if (STACK_1_ITEMS.has(id)) return 1;
  if (
    id.endsWith('_sword') ||
    id.endsWith('_pickaxe') ||
    id.endsWith('_axe') ||
    id.endsWith('_shovel') ||
    id.endsWith('_hoe') ||
    id.endsWith('_helmet') ||
    id.endsWith('_chestplate') ||
    id.endsWith('_leggings') ||
    id.endsWith('_boots') ||
    id.endsWith('_boat') ||
    id.endsWith('_chest_boat') ||
    id.endsWith('_bed') ||
    id.endsWith('_shulker_box') ||
    id.startsWith('minecraft:music_disc_')
  ) {
    return 1;
  }
  if (
    STACK_16_ITEMS.has(id) ||
    id.endsWith('_sign') ||
    id.endsWith('_hanging_sign') ||
    id.endsWith('_banner')
  ) {
    return 16;
  }
  return 64;
}

export function isFireproofItem(rawId: string): boolean {
  const id = rawId.startsWith('minecraft:') ? rawId : `minecraft:${rawId}`;
  return id.includes('netherite') || id === 'minecraft:ancient_debris';
}

export function getContainerSlotCount(blockName: string): number {
  const n = blockName.startsWith('minecraft:') ? blockName : `minecraft:${blockName}`;
  if (n === 'minecraft:hopper') return 5;
  if (n === 'minecraft:dispenser' || n === 'minecraft:dropper' || n === 'minecraft:crafter') return 9;
  if (n === 'minecraft:chest' || n === 'minecraft:trapped_chest' || n === 'minecraft:barrel') return 27;
  if (n === 'minecraft:shulker_box' || n.endsWith('_shulker_box')) return 27;
  if (n === 'minecraft:furnace' || n === 'minecraft:blast_furnace' || n === 'minecraft:smoker') return 3;
  if (n === 'minecraft:brewing_stand') return 5;
  if (n === 'minecraft:decorated_pot') return 1;
  return 0;
}

export function isContainerBlock(blockName: string): boolean {
  return getContainerSlotCount(blockName) > 0;
}

/**
 * Exact Mojang Java 1.21.4 Container -> Comparator signal strength formula (0..15).
 * Empty -> 0; Non-empty -> floor(1 + (sum(count_i / maxStack_i) / totalSlots) * 14).
 */
export function computeContainerComparatorSignal(
  items: ReadonlyArray<TileEntityItem>,
  totalSlots: number
): number {
  if (totalSlots <= 0) return 0;
  let fillSum = 0;
  let nonEmpty = false;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (it.count <= 0) continue;
    nonEmpty = true;
    const maxStack = getItemMaxStack(it.id);
    fillSum += Math.min(it.count, maxStack) / maxStack;
  }
  if (!nonEmpty) return 0;
  const ratio = fillSum / totalSlots;
  return Math.max(1, Math.min(15, Math.floor(1 + ratio * 14)));
}

/**
 * Common Minecraft 1.21.4 Crafter & farm compression recipes (item id -> { needed, output, outputCount }).
 */
export function resolveCrafterRecipe(
  gridSlots: Array<string | null>
): { output: string; count: number } | null {
  const counts = new Map<string, number>();
  let filled = 0;
  for (let i = 0; i < 9; i++) {
    const id = gridSlots[i];
    if (!id) continue;
    filled++;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  if (filled === 0) return null;

  // 3x3 full compression blocks (9 identical items)
  if (filled === 9 && counts.size === 1) {
    const [only] = counts.keys();
    const map9: Record<string, string> = {
      'minecraft:iron_ingot': 'minecraft:iron_block',
      'minecraft:iron_nugget': 'minecraft:iron_ingot',
      'minecraft:gold_ingot': 'minecraft:gold_block',
      'minecraft:gold_nugget': 'minecraft:gold_ingot',
      'minecraft:copper_ingot': 'minecraft:copper_block',
      'minecraft:redstone': 'minecraft:redstone_block',
      'minecraft:coal': 'minecraft:coal_block',
      'minecraft:diamond': 'minecraft:diamond_block',
      'minecraft:emerald': 'minecraft:emerald_block',
      'minecraft:lapis_lazuli': 'minecraft:lapis_block',
      'minecraft:slime_ball': 'minecraft:slime_block',
      'minecraft:bone_meal': 'minecraft:bone_block',
      'minecraft:wheat': 'minecraft:hay_block',
      'minecraft:dried_kelp': 'minecraft:dried_kelp_block',
      'minecraft:melon_slice': 'minecraft:melon',
      'minecraft:bamboo': 'minecraft:bamboo_block',
    };
    if (only in map9) return { output: map9[only], count: 1 };
  }

  // 2x2 recipes (4 identical items)
  if (filled === 4 && counts.size === 1) {
    const [only] = counts.keys();
    const map4: Record<string, { output: string; count: number }> = {
      'minecraft:honey_bottle': { output: 'minecraft:honey_block', count: 1 },
      'minecraft:quartz': { output: 'minecraft:quartz_block', count: 1 },
      'minecraft:snowball': { output: 'minecraft:snow_block', count: 1 },
      'minecraft:clay_ball': { output: 'minecraft:clay', count: 1 },
      'minecraft:glowstone_dust': { output: 'minecraft:glowstone', count: 1 },
      'minecraft:prismarine_shard': { output: 'minecraft:prismarine', count: 1 },
      'minecraft:stone': { output: 'minecraft:stone_bricks', count: 4 },
      'minecraft:cobblestone': { output: 'minecraft:stone_bricks', count: 4 },
      'minecraft:string': { output: 'minecraft:white_wool', count: 1 },
    };
    if (only in map4) return map4[only];
  }

  // 3-item horizontal row (e.g. 3 sugar_cane -> 3 paper, 3 wheat -> 1 bread)
  if (filled === 3 && counts.size === 1) {
    const [only] = counts.keys();
    if (only === 'minecraft:sugar_cane') return { output: 'minecraft:paper', count: 3 };
    if (only === 'minecraft:wheat') return { output: 'minecraft:bread', count: 1 };
  }

  // Single-item decomposition (1 bone -> 3 bone_meal, 1 sugar_cane -> 1 sugar, 1 iron_block -> 9 iron_ingot)
  if (filled === 1) {
    const [only] = counts.keys();
    if (only === 'minecraft:bone') return { output: 'minecraft:bone_meal', count: 3 };
    if (only === 'minecraft:sugar_cane') return { output: 'minecraft:sugar', count: 1 };
    if (only === 'minecraft:iron_block') return { output: 'minecraft:iron_ingot', count: 9 };
    if (only === 'minecraft:gold_block') return { output: 'minecraft:gold_ingot', count: 9 };
    if (only === 'minecraft:bamboo_block') return { output: 'minecraft:bamboo_planks', count: 2 };
    if (only.endsWith('_log')) return { output: only.replace('_log', '_planks'), count: 4 };
  }

  return null;
}

export function getAnalogBlockOutput(
  state: CanonicalBlockState,
  items?: ReadonlyArray<TileEntityItem>,
  disabledSlots?: ReadonlyArray<number>,
  lecternPage?: number,
  extraSignal?: number
): number {
  const n = state.name;
  if (n === 'minecraft:crafter') {
    const occupied = new Set<number>();
    if (items) {
      for (const it of items) {
        if (it.count > 0) occupied.add(it.slot);
      }
    }
    const disabled = new Set(disabledSlots ?? []);
    let sum = 0;
    for (let s = 0; s < 9; s++) {
      if (occupied.has(s) || disabled.has(s)) sum++;
    }
    return Math.min(9, sum);
  }
  if (n === 'minecraft:copper_bulb' || n.endsWith('_copper_bulb')) {
    return state.properties.lit === 'true' ? 15 : 0;
  }
  if (n === 'minecraft:composter') {
    return Math.max(0, Math.min(8, parseInt(state.properties.level ?? '0', 10) || 0));
  }
  if (n === 'minecraft:water_cauldron' || n === 'minecraft:powder_snow_cauldron') {
    return Math.max(1, Math.min(3, parseInt(state.properties.level ?? '1', 10) || 1));
  }
  if (n === 'minecraft:lava_cauldron') return 3;
  if (n === 'minecraft:cake') {
    const bites = parseInt(state.properties.bites ?? '0', 10) || 0;
    return Math.max(0, (7 - bites) * 2);
  }
  if (n === 'minecraft:beehive' || n === 'minecraft:bee_nest') {
    return Math.max(0, Math.min(5, parseInt(state.properties.honey_level ?? '0', 10) || 0));
  }
  if (n === 'minecraft:respawn_anchor') {
    const ch = parseInt(state.properties.charges ?? '0', 10) || 0;
    return [0, 3, 7, 11, 15][Math.max(0, Math.min(4, ch))];
  }
  if (n === 'minecraft:lectern') {
    if (lecternPage !== undefined) return Math.max(1, Math.min(15, lecternPage + 1));
    return state.properties.has_book === 'true' ? 1 : 0;
  }
  if (n === 'minecraft:jukebox') {
    return state.properties.has_record === 'true' ? (extraSignal ?? 15) : 0;
  }
  if (extraSignal !== undefined && extraSignal > 0) {
    return Math.max(0, Math.min(15, extraSignal));
  }
  return 0;
}
