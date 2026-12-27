import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/cli/index.ts
import { existsSync, mkdirSync, readFileSync, statSync, watch, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { basename, dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

// src/core/types.ts
var MC_DATA_VERSIONS = {
  "1.21.4": 4189,
  "1.21.1": 3955,
  "1.20.4": 3700,
  "1.20.1": 3465
};

// src/core/registry/aliases.ts
var BLOCK_ALIASES = {
  // Terrain & Foliage
  grass: "short_grass",
  grass_block_top: "grass_block",
  grass_path: "dirt_path",
  path_block: "dirt_path",
  vines: "vine",
  sugar_cane_block: "sugar_cane",
  sugarcane: "sugar_cane",
  reeds: "sugar_cane",
  lilypad: "lily_pad",
  azalea_leaves_flowering: "flowering_azalea_leaves",
  hay: "hay_block",
  haybale: "hay_block",
  hay_bale: "hay_block",
  snow_block_full: "snow_block",
  snow_layer: "snow",
  clay_block: "clay",
  moss: "moss_block",
  mushroom_stem_block: "mushroom_stem",
  // Stone & Brick Plurals / Trap Variants
  brick: "bricks",
  brick_block: "bricks",
  bricks_stairs: "brick_stairs",
  bricks_slab: "brick_slab",
  bricks_wall: "brick_wall",
  stone_brick: "stone_bricks",
  stone_bricks_block: "stone_bricks",
  stone_bricks_stairs: "stone_brick_stairs",
  stone_bricks_slab: "stone_brick_slab",
  stone_bricks_wall: "stone_brick_wall",
  mossy_stone_brick: "mossy_stone_bricks",
  mossy_stone_bricks_stairs: "mossy_stone_brick_stairs",
  mossy_stone_bricks_slab: "mossy_stone_brick_slab",
  mossy_stone_bricks_wall: "mossy_stone_brick_wall",
  cracked_stone_brick: "cracked_stone_bricks",
  chiseled_stone_brick: "chiseled_stone_bricks",
  deepslate_brick: "deepslate_bricks",
  deepslate_bricks_stairs: "deepslate_brick_stairs",
  deepslate_bricks_slab: "deepslate_brick_slab",
  deepslate_bricks_wall: "deepslate_brick_wall",
  cracked_deepslate_brick: "cracked_deepslate_bricks",
  deepslate_tile: "deepslate_tiles",
  deepslate_tiles_stairs: "deepslate_tile_stairs",
  deepslate_tiles_slab: "deepslate_tile_slab",
  deepslate_tiles_wall: "deepslate_tile_wall",
  cracked_deepslate_tile: "cracked_deepslate_tiles",
  polished_deepslate_brick: "deepslate_bricks",
  tuff_brick: "tuff_bricks",
  tuff_bricks_stairs: "tuff_brick_stairs",
  tuff_bricks_slab: "tuff_brick_slab",
  tuff_bricks_wall: "tuff_brick_wall",
  mud_brick: "mud_bricks",
  mud_bricks_stairs: "mud_brick_stairs",
  mud_bricks_slab: "mud_brick_slab",
  mud_bricks_wall: "mud_brick_wall",
  nether_brick: "nether_bricks",
  nether_brick_block: "nether_bricks",
  nether_bricks_stairs: "nether_brick_stairs",
  nether_bricks_slab: "nether_brick_slab",
  nether_bricks_wall: "nether_brick_wall",
  nether_bricks_fence: "nether_brick_fence",
  red_nether_brick: "red_nether_bricks",
  red_nether_bricks_stairs: "red_nether_brick_stairs",
  red_nether_bricks_slab: "red_nether_brick_slab",
  red_nether_bricks_wall: "red_nether_brick_wall",
  end_stone_brick: "end_stone_bricks",
  end_stone_bricks_stairs: "end_stone_brick_stairs",
  end_stone_bricks_slab: "end_stone_brick_slab",
  end_stone_bricks_wall: "end_stone_brick_wall",
  prismarine_brick: "prismarine_bricks",
  prismarine_bricks_stairs: "prismarine_brick_stairs",
  prismarine_bricks_slab: "prismarine_brick_slab",
  polished_blackstone_brick: "polished_blackstone_bricks",
  polished_blackstone_bricks_stairs: "polished_blackstone_brick_stairs",
  polished_blackstone_bricks_slab: "polished_blackstone_brick_slab",
  polished_blackstone_bricks_wall: "polished_blackstone_brick_wall",
  quartz_brick: "quartz_bricks",
  resin_brick: "resin_bricks",
  resin_bricks_stairs: "resin_brick_stairs",
  resin_bricks_slab: "resin_brick_slab",
  resin_bricks_wall: "resin_brick_wall",
  cobble: "cobblestone",
  cobble_stairs: "cobblestone_stairs",
  cobble_slab: "cobblestone_slab",
  cobble_wall: "cobblestone_wall",
  mossy_cobble: "mossy_cobblestone",
  smooth_stone_stairs: "stone_stairs",
  quartz: "quartz_block",
  smooth_quartz_block: "smooth_quartz",
  // Wood Singular -> Plural & Shorthands
  planks: "oak_planks",
  wood_planks: "oak_planks",
  wooden_planks: "oak_planks",
  oak_plank: "oak_planks",
  spruce_plank: "spruce_planks",
  birch_plank: "birch_planks",
  jungle_plank: "jungle_planks",
  acacia_plank: "acacia_planks",
  dark_oak_plank: "dark_oak_planks",
  mangrove_plank: "mangrove_planks",
  cherry_plank: "cherry_planks",
  bamboo_plank: "bamboo_planks",
  crimson_plank: "crimson_planks",
  warped_plank: "warped_planks",
  pale_oak_plank: "pale_oak_planks",
  wooden_door: "oak_door",
  wooden_trapdoor: "oak_trapdoor",
  wooden_fence: "oak_fence",
  wooden_slab: "oak_slab",
  wooden_stairs: "oak_stairs",
  wooden_button: "oak_button",
  wooden_pressure_plate: "oak_pressure_plate",
  fence: "oak_fence",
  fence_gate: "oak_fence_gate",
  trapdoor: "oak_trapdoor",
  sign: "oak_sign",
  // Metals, Copper & Glass
  copper: "copper_block",
  waxed_copper: "waxed_copper_block",
  cut_copper_block: "cut_copper",
  iron_bar: "iron_bars",
  chain_block: "chain",
  glass_block: "glass",
  stained_glass_block: "white_stained_glass",
  stained_glass_pane: "white_stained_glass_pane",
  terracotta_block: "terracotta",
  hardened_clay: "terracotta",
  concrete_block: "white_concrete",
  wool_block: "white_wool",
  glowstone_block: "glowstone",
  // Redstone & Utility
  redstone_dust: "redstone_wire",
  redstone: "redstone_wire",
  redstone_repeater: "repeater",
  redstone_comparator: "comparator",
  piston_sticky: "sticky_piston",
  slime: "slime_block",
  honey: "honey_block",
  workbench: "crafting_table",
  enchantment_table: "enchanting_table",
  book_shelf: "bookshelf",
  chest_block: "chest",
  furnace_block: "furnace",
  water_source: "water",
  lava_source: "lava",
  flower_pot_empty: "flower_pot",
  cauldron_empty: "cauldron",
  note_block: "note_block",
  noteblock: "note_block"
};
var WOOD_TYPES = [
  "oak",
  "spruce",
  "birch",
  "jungle",
  "acacia",
  "dark_oak",
  "mangrove",
  "cherry",
  "bamboo",
  "crimson",
  "warped",
  "pale_oak"
];
var DYE_COLORS = [
  "white",
  "orange",
  "magenta",
  "light_blue",
  "yellow",
  "lime",
  "pink",
  "gray",
  "light_gray",
  "cyan",
  "purple",
  "blue",
  "brown",
  "green",
  "red",
  "black"
];
function resolveContextualBlockId(unprefixedId, props) {
  const nextProps = { ...props };
  if (unprefixedId === "torch" && "facing" in nextProps) {
    return { id: "wall_torch", props: nextProps };
  }
  if (unprefixedId === "soul_torch" && "facing" in nextProps) {
    return { id: "soul_wall_torch", props: nextProps };
  }
  if (unprefixedId === "redstone_torch" && "facing" in nextProps) {
    return { id: "redstone_wall_torch", props: nextProps };
  }
  for (const wood of WOOD_TYPES) {
    if (unprefixedId === `${wood}_sign` && "facing" in nextProps) {
      return { id: `${wood}_wall_sign`, props: nextProps };
    }
    if (unprefixedId === `${wood}_hanging_sign` && "facing" in nextProps) {
      return { id: `${wood}_wall_hanging_sign`, props: nextProps };
    }
  }
  for (const color of DYE_COLORS) {
    if (unprefixedId === `${color}_banner` && "facing" in nextProps) {
      return { id: `${color}_wall_banner`, props: nextProps };
    }
  }
  if (unprefixedId.endsWith("_slab")) {
    if (nextProps.half === "top" || nextProps.half === "bottom" || nextProps.half === "double") {
      nextProps.type = nextProps.half;
      delete nextProps.half;
    }
  }
  if (unprefixedId.endsWith("_stairs")) {
    if (nextProps.half === "upper") nextProps.half = "top";
    if (nextProps.half === "lower") nextProps.half = "bottom";
  }
  if (unprefixedId.endsWith("_door")) {
    if (nextProps.half === "top") nextProps.half = "upper";
    if (nextProps.half === "bottom") nextProps.half = "lower";
  }
  return { id: unprefixedId, props: nextProps };
}
function blockToSurvivalItem(state) {
  const short = state.name.startsWith("minecraft:") ? state.name.slice("minecraft:".length) : state.name;
  if (short === "air" || short === "cave_air" || short === "void_air" || short === "piston_head" || short === "moving_piston" || short === "fire" || short === "soul_fire" || short === "nether_portal" || short === "end_portal" || short === "bubble_column") {
    return null;
  }
  if (state.properties.half === "upper") return null;
  if (short.endsWith("_bed") && state.properties.part === "head") return null;
  if (short.endsWith("_slab") && state.properties.type === "double") {
    return { item: `minecraft:${short}`, count: 2 };
  }
  if (short === "candle" || short.endsWith("_candle")) {
    const c = parseInt(state.properties.candles ?? "1", 10);
    return { item: `minecraft:${short}`, count: Number.isFinite(c) ? c : 1 };
  }
  if (short === "sea_pickle") {
    const c = parseInt(state.properties.pickles ?? "1", 10);
    return { item: `minecraft:${short}`, count: Number.isFinite(c) ? c : 1 };
  }
  if (short === "water") {
    return state.properties.level === "0" ? { item: "minecraft:water_bucket", count: 1 } : null;
  }
  if (short === "lava") {
    return state.properties.level === "0" ? { item: "minecraft:lava_bucket", count: 1 } : null;
  }
  const itemRenames = {
    redstone_wire: "redstone",
    wall_torch: "torch",
    soul_wall_torch: "soul_torch",
    redstone_wall_torch: "redstone_torch",
    wheat: "wheat_seeds",
    carrots: "carrot",
    potatoes: "potato",
    beetroots: "beetroot_seeds",
    melon_stem: "melon_seeds",
    attached_melon_stem: "melon_seeds",
    pumpkin_stem: "pumpkin_seeds",
    attached_pumpkin_stem: "pumpkin_seeds",
    tripwire: "string",
    bamboo_sapling: "bamboo",
    sweet_berry_bush: "sweet_berries",
    cocoa: "cocoa_beans",
    powder_snow: "powder_snow_bucket"
  };
  if (short in itemRenames) {
    return { item: `minecraft:${itemRenames[short]}`, count: 1 };
  }
  if (short.includes("_wall_sign")) {
    return { item: `minecraft:${short.replace("_wall_sign", "_sign")}`, count: 1 };
  }
  if (short.includes("_wall_hanging_sign")) {
    return { item: `minecraft:${short.replace("_wall_hanging_sign", "_hanging_sign")}`, count: 1 };
  }
  if (short.includes("_wall_banner")) {
    return { item: `minecraft:${short.replace("_wall_banner", "_banner")}`, count: 1 };
  }
  if (short.startsWith("potted_")) {
    return { item: "minecraft:flower_pot", count: 1 };
  }
  return { item: `minecraft:${short}`, count: 1 };
}

// src/core/registry/block-registry.ts
var BlockValidationError = class extends Error {
  rawInput;
  suggestions;
  validValues;
  constructor(message, rawInput, suggestions = [], validValues) {
    super(message);
    this.name = "BlockValidationError";
    this.rawInput = rawInput;
    this.suggestions = suggestions;
    this.validValues = validValues;
  }
};
function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = new Uint16Array(n + 1);
  for (let j = 0; j <= n; j++) dp[j] = j;
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j];
      const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = tmp;
    }
  }
  return dp[n];
}
function sortProperties(props) {
  const keys = Object.keys(props).sort();
  const out = {};
  for (const k of keys) {
    out[k] = props[k];
  }
  return out;
}
function formatBlockState(state) {
  const keys = Object.keys(state.properties).sort();
  if (keys.length === 0) return state.name;
  const pairs = keys.map((k) => `${k}=${state.properties[k]}`);
  return `${state.name}[${pairs.join(",")}]`;
}
var BlockRegistry = class {
  rawBlocks;
  allIds;
  parseCache = /* @__PURE__ */ new Map();
  constructor(rawBlocksJson) {
    this.rawBlocks = rawBlocksJson;
    this.allIds = Object.keys(rawBlocksJson).sort();
  }
  get blockCount() {
    return this.allIds.length;
  }
  stripNamespace(rawId) {
    const trimmed = rawId.trim().toLowerCase();
    return trimmed.startsWith("minecraft:") ? trimmed.slice("minecraft:".length) : trimmed;
  }
  hasBlock(rawId) {
    const short = this.stripNamespace(rawId);
    return short in this.rawBlocks || short in BLOCK_ALIASES;
  }
  getAllowedProperties(rawId) {
    const short = this.resolveUnprefixedName(rawId);
    if (!short) return {};
    return this.rawBlocks[short][0];
  }
  getDefaultProperties(rawId) {
    const short = this.resolveUnprefixedName(rawId);
    if (!short) return {};
    return { ...this.rawBlocks[short][1] };
  }
  resolveUnprefixedName(rawId) {
    const short = this.stripNamespace(rawId);
    if (short in this.rawBlocks) return short;
    if (short in BLOCK_ALIASES && BLOCK_ALIASES[short] in this.rawBlocks) {
      return BLOCK_ALIASES[short];
    }
    return null;
  }
  suggestBlocks(input, limit = 5) {
    const query = this.stripNamespace(input);
    const scored = this.allIds.map((id) => {
      let score = levenshtein(query, id);
      if (id.includes(query) || query.includes(id)) {
        score -= 4;
      }
      const queryTokens = query.split("_");
      const idTokens = new Set(id.split("_"));
      let overlap = 0;
      for (const t of queryTokens) {
        if (t && idTokens.has(t)) overlap++;
      }
      score -= overlap * 1.5;
      return { id, score };
    });
    scored.sort((a, b) => a.score - b.score || a.id.localeCompare(b.id));
    return scored.slice(0, limit).map((s) => `minecraft:${s.id}`);
  }
  searchBlocks(query, limit = 40) {
    const q = this.stripNamespace(query);
    const matches = this.allIds.filter((id) => id.includes(q));
    return matches.slice(0, limit).map((id) => ({
      name: `minecraft:${id}`,
      properties: this.rawBlocks[id][0],
      defaults: this.rawBlocks[id][1]
    }));
  }
  /**
   * Parses a block string such as "oak_stairs[facing=north,half=top]" or an alias like "grass".
   * Returns canonicalized "minecraft:<id>" and full sorted properties merged with Mojang defaults,
   * plus the set of property keys explicitly specified in the string.
   */
  parseBlockStateWithMeta(raw) {
    const cached = this.parseCache.get(raw);
    if (cached) return cached;
    const trimmed = raw.trim();
    if (!trimmed) {
      throw new BlockValidationError("Block string cannot be empty", raw, ["minecraft:air"]);
    }
    const bracketIdx = trimmed.indexOf("[");
    let rawIdPart = trimmed;
    const rawProps = {};
    const explicitKeys = /* @__PURE__ */ new Set();
    if (bracketIdx !== -1) {
      if (!trimmed.endsWith("]")) {
        throw new BlockValidationError(
          `Malformed blockstate brackets in "${raw}" (missing closing ']')`,
          raw
        );
      }
      rawIdPart = trimmed.slice(0, bracketIdx).trim();
      const inside = trimmed.slice(bracketIdx + 1, -1).trim();
      if (inside.length > 0) {
        for (const pair of inside.split(",")) {
          const eqIdx = pair.indexOf("=");
          if (eqIdx === -1) {
            throw new BlockValidationError(
              `Malformed blockstate property "${pair.trim()}" in "${raw}" (expected key=value)`,
              raw
            );
          }
          const key = pair.slice(0, eqIdx).trim().toLowerCase();
          const val = pair.slice(eqIdx + 1).trim().toLowerCase();
          rawProps[key] = val;
        }
      }
    }
    const stripped = this.stripNamespace(rawIdPart);
    const aliased = BLOCK_ALIASES[stripped] ?? stripped;
    const contextual = resolveContextualBlockId(aliased, rawProps);
    const resolvedShort = contextual.id in this.rawBlocks ? contextual.id : BLOCK_ALIASES[contextual.id] ?? contextual.id;
    if (!(resolvedShort in this.rawBlocks)) {
      const suggestions = this.suggestBlocks(rawIdPart, 3);
      throw new BlockValidationError(
        `Unknown block "${rawIdPart}". Did you mean: ${suggestions.join(", ")}?`,
        raw,
        suggestions
      );
    }
    const [allowedProps, defaultProps] = this.rawBlocks[resolvedShort];
    const finalProps = { ...defaultProps };
    for (const [propKey, propVal] of Object.entries(contextual.props)) {
      if (!(propKey in allowedProps)) {
        const validKeys = Object.keys(allowedProps);
        throw new BlockValidationError(
          `Block "minecraft:${resolvedShort}" does not have property "${propKey}". Valid properties: [${validKeys.join(", ")}]`,
          raw,
          [],
          validKeys
        );
      }
      const allowedValues = allowedProps[propKey];
      if (!allowedValues.includes(propVal)) {
        throw new BlockValidationError(
          `Invalid value "${propVal}" for "${propKey}" on "minecraft:${resolvedShort}". Valid values: [${allowedValues.join(", ")}]`,
          raw,
          [],
          allowedValues
        );
      }
      finalProps[propKey] = propVal;
      explicitKeys.add(propKey);
    }
    const result = {
      state: {
        name: `minecraft:${resolvedShort}`,
        properties: sortProperties(finalProps)
      },
      explicitKeys
    };
    this.parseCache.set(raw, result);
    return result;
  }
  parseBlockState(raw) {
    return this.parseBlockStateWithMeta(raw).state;
  }
  /**
   * Builds a canonical BlockState directly from a name and partial property map,
   * validating against the Mojang registry (used when reading NBT schematics).
   */
  resolveState(rawName, properties = {}) {
    const short = this.resolveUnprefixedName(rawName);
    if (!short) {
      const suggestions = this.suggestBlocks(rawName, 3);
      throw new BlockValidationError(
        `Unknown block "${rawName}". Did you mean: ${suggestions.join(", ")}?`,
        rawName,
        suggestions
      );
    }
    const [allowedProps, defaultProps] = this.rawBlocks[short];
    const merged = { ...defaultProps };
    for (const [k, v] of Object.entries(properties)) {
      const kl = k.toLowerCase();
      const vl = String(v).toLowerCase();
      if (kl in allowedProps && allowedProps[kl].includes(vl)) {
        merged[kl] = vl;
      }
    }
    return {
      name: `minecraft:${short}`,
      properties: sortProperties(merged)
    };
  }
};

// node_modules/zod/v3/external.js
var external_exports = {};
__export(external_exports, {
  BRAND: () => BRAND,
  DIRTY: () => DIRTY,
  EMPTY_PATH: () => EMPTY_PATH,
  INVALID: () => INVALID,
  NEVER: () => NEVER,
  OK: () => OK,
  ParseStatus: () => ParseStatus,
  Schema: () => ZodType,
  ZodAny: () => ZodAny,
  ZodArray: () => ZodArray,
  ZodBigInt: () => ZodBigInt,
  ZodBoolean: () => ZodBoolean,
  ZodBranded: () => ZodBranded,
  ZodCatch: () => ZodCatch,
  ZodDate: () => ZodDate,
  ZodDefault: () => ZodDefault,
  ZodDiscriminatedUnion: () => ZodDiscriminatedUnion,
  ZodEffects: () => ZodEffects,
  ZodEnum: () => ZodEnum,
  ZodError: () => ZodError,
  ZodFirstPartyTypeKind: () => ZodFirstPartyTypeKind,
  ZodFunction: () => ZodFunction,
  ZodIntersection: () => ZodIntersection,
  ZodIssueCode: () => ZodIssueCode,
  ZodLazy: () => ZodLazy,
  ZodLiteral: () => ZodLiteral,
  ZodMap: () => ZodMap,
  ZodNaN: () => ZodNaN,
  ZodNativeEnum: () => ZodNativeEnum,
  ZodNever: () => ZodNever,
  ZodNull: () => ZodNull,
  ZodNullable: () => ZodNullable,
  ZodNumber: () => ZodNumber,
  ZodObject: () => ZodObject,
  ZodOptional: () => ZodOptional,
  ZodParsedType: () => ZodParsedType,
  ZodPipeline: () => ZodPipeline,
  ZodPromise: () => ZodPromise,
  ZodReadonly: () => ZodReadonly,
  ZodRecord: () => ZodRecord,
  ZodSchema: () => ZodType,
  ZodSet: () => ZodSet,
  ZodString: () => ZodString,
  ZodSymbol: () => ZodSymbol,
  ZodTransformer: () => ZodEffects,
  ZodTuple: () => ZodTuple,
  ZodType: () => ZodType,
  ZodUndefined: () => ZodUndefined,
  ZodUnion: () => ZodUnion,
  ZodUnknown: () => ZodUnknown,
  ZodVoid: () => ZodVoid,
  addIssueToContext: () => addIssueToContext,
  any: () => anyType,
  array: () => arrayType,
  bigint: () => bigIntType,
  boolean: () => booleanType,
  coerce: () => coerce,
  custom: () => custom,
  date: () => dateType,
  datetimeRegex: () => datetimeRegex,
  defaultErrorMap: () => en_default,
  discriminatedUnion: () => discriminatedUnionType,
  effect: () => effectsType,
  enum: () => enumType,
  function: () => functionType,
  getErrorMap: () => getErrorMap,
  getParsedType: () => getParsedType,
  instanceof: () => instanceOfType,
  intersection: () => intersectionType,
  isAborted: () => isAborted,
  isAsync: () => isAsync,
  isDirty: () => isDirty,
  isValid: () => isValid,
  late: () => late,
  lazy: () => lazyType,
  literal: () => literalType,
  makeIssue: () => makeIssue,
  map: () => mapType,
  nan: () => nanType,
  nativeEnum: () => nativeEnumType,
  never: () => neverType,
  null: () => nullType,
  nullable: () => nullableType,
  number: () => numberType,
  object: () => objectType,
  objectUtil: () => objectUtil,
  oboolean: () => oboolean,
  onumber: () => onumber,
  optional: () => optionalType,
  ostring: () => ostring,
  pipeline: () => pipelineType,
  preprocess: () => preprocessType,
  promise: () => promiseType,
  quotelessJson: () => quotelessJson,
  record: () => recordType,
  set: () => setType,
  setErrorMap: () => setErrorMap,
  strictObject: () => strictObjectType,
  string: () => stringType,
  symbol: () => symbolType,
  transformer: () => effectsType,
  tuple: () => tupleType,
  undefined: () => undefinedType,
  union: () => unionType,
  unknown: () => unknownType,
  util: () => util,
  void: () => voidType
});

// node_modules/zod/v3/helpers/util.js
var util;
(function(util2) {
  util2.assertEqual = (_) => {
  };
  function assertIs(_arg) {
  }
  util2.assertIs = assertIs;
  function assertNever(_x) {
    throw new Error();
  }
  util2.assertNever = assertNever;
  util2.arrayToEnum = (items) => {
    const obj = {};
    for (const item of items) {
      obj[item] = item;
    }
    return obj;
  };
  util2.getValidEnumValues = (obj) => {
    const validKeys = util2.objectKeys(obj).filter((k) => typeof obj[obj[k]] !== "number");
    const filtered = {};
    for (const k of validKeys) {
      filtered[k] = obj[k];
    }
    return util2.objectValues(filtered);
  };
  util2.objectValues = (obj) => {
    return util2.objectKeys(obj).map(function(e) {
      return obj[e];
    });
  };
  util2.objectKeys = typeof Object.keys === "function" ? (obj) => Object.keys(obj) : (object) => {
    const keys = [];
    for (const key in object) {
      if (Object.prototype.hasOwnProperty.call(object, key)) {
        keys.push(key);
      }
    }
    return keys;
  };
  util2.find = (arr, checker) => {
    for (const item of arr) {
      if (checker(item))
        return item;
    }
    return void 0;
  };
  util2.isInteger = typeof Number.isInteger === "function" ? (val) => Number.isInteger(val) : (val) => typeof val === "number" && Number.isFinite(val) && Math.floor(val) === val;
  function joinValues(array, separator = " | ") {
    return array.map((val) => typeof val === "string" ? `'${val}'` : val).join(separator);
  }
  util2.joinValues = joinValues;
  util2.jsonStringifyReplacer = (_, value) => {
    if (typeof value === "bigint") {
      return value.toString();
    }
    return value;
  };
})(util || (util = {}));
var objectUtil;
(function(objectUtil2) {
  objectUtil2.mergeShapes = (first, second) => {
    return {
      ...first,
      ...second
      // second overwrites first
    };
  };
})(objectUtil || (objectUtil = {}));
var ZodParsedType = util.arrayToEnum([
  "string",
  "nan",
  "number",
  "integer",
  "float",
  "boolean",
  "date",
  "bigint",
  "symbol",
  "function",
  "undefined",
  "null",
  "array",
  "object",
  "unknown",
  "promise",
  "void",
  "never",
  "map",
  "set"
]);
var getParsedType = (data) => {
  const t = typeof data;
  switch (t) {
    case "undefined":
      return ZodParsedType.undefined;
    case "string":
      return ZodParsedType.string;
    case "number":
      return Number.isNaN(data) ? ZodParsedType.nan : ZodParsedType.number;
    case "boolean":
      return ZodParsedType.boolean;
    case "function":
      return ZodParsedType.function;
    case "bigint":
      return ZodParsedType.bigint;
    case "symbol":
      return ZodParsedType.symbol;
    case "object":
      if (Array.isArray(data)) {
        return ZodParsedType.array;
      }
      if (data === null) {
        return ZodParsedType.null;
      }
      if (data.then && typeof data.then === "function" && data.catch && typeof data.catch === "function") {
        return ZodParsedType.promise;
      }
      if (typeof Map !== "undefined" && data instanceof Map) {
        return ZodParsedType.map;
      }
      if (typeof Set !== "undefined" && data instanceof Set) {
        return ZodParsedType.set;
      }
      if (typeof Date !== "undefined" && data instanceof Date) {
        return ZodParsedType.date;
      }
      return ZodParsedType.object;
    default:
      return ZodParsedType.unknown;
  }
};

// node_modules/zod/v3/ZodError.js
var ZodIssueCode = util.arrayToEnum([
  "invalid_type",
  "invalid_literal",
  "custom",
  "invalid_union",
  "invalid_union_discriminator",
  "invalid_enum_value",
  "unrecognized_keys",
  "invalid_arguments",
  "invalid_return_type",
  "invalid_date",
  "invalid_string",
  "too_small",
  "too_big",
  "invalid_intersection_types",
  "not_multiple_of",
  "not_finite"
]);
var quotelessJson = (obj) => {
  const json = JSON.stringify(obj, null, 2);
  return json.replace(/"([^"]+)":/g, "$1:");
};
var ZodError = class _ZodError extends Error {
  get errors() {
    return this.issues;
  }
  constructor(issues) {
    super();
    this.issues = [];
    this.addIssue = (sub) => {
      this.issues = [...this.issues, sub];
    };
    this.addIssues = (subs = []) => {
      this.issues = [...this.issues, ...subs];
    };
    const actualProto = new.target.prototype;
    if (Object.setPrototypeOf) {
      Object.setPrototypeOf(this, actualProto);
    } else {
      this.__proto__ = actualProto;
    }
    this.name = "ZodError";
    this.issues = issues;
  }
  format(_mapper) {
    const mapper = _mapper || function(issue) {
      return issue.message;
    };
    const fieldErrors = { _errors: [] };
    const processError = (error) => {
      for (const issue of error.issues) {
        if (issue.code === "invalid_union") {
          issue.unionErrors.map(processError);
        } else if (issue.code === "invalid_return_type") {
          processError(issue.returnTypeError);
        } else if (issue.code === "invalid_arguments") {
          processError(issue.argumentsError);
        } else if (issue.path.length === 0) {
          fieldErrors._errors.push(mapper(issue));
        } else {
          let curr = fieldErrors;
          let i = 0;
          while (i < issue.path.length) {
            const el = issue.path[i];
            const terminal = i === issue.path.length - 1;
            if (!terminal) {
              curr[el] = curr[el] || { _errors: [] };
            } else {
              curr[el] = curr[el] || { _errors: [] };
              curr[el]._errors.push(mapper(issue));
            }
            curr = curr[el];
            i++;
          }
        }
      }
    };
    processError(this);
    return fieldErrors;
  }
  static assert(value) {
    if (!(value instanceof _ZodError)) {
      throw new Error(`Not a ZodError: ${value}`);
    }
  }
  toString() {
    return this.message;
  }
  get message() {
    return JSON.stringify(this.issues, util.jsonStringifyReplacer, 2);
  }
  get isEmpty() {
    return this.issues.length === 0;
  }
  flatten(mapper = (issue) => issue.message) {
    const fieldErrors = {};
    const formErrors = [];
    for (const sub of this.issues) {
      if (sub.path.length > 0) {
        const firstEl = sub.path[0];
        fieldErrors[firstEl] = fieldErrors[firstEl] || [];
        fieldErrors[firstEl].push(mapper(sub));
      } else {
        formErrors.push(mapper(sub));
      }
    }
    return { formErrors, fieldErrors };
  }
  get formErrors() {
    return this.flatten();
  }
};
ZodError.create = (issues) => {
  const error = new ZodError(issues);
  return error;
};

// node_modules/zod/v3/locales/en.js
var errorMap = (issue, _ctx) => {
  let message;
  switch (issue.code) {
    case ZodIssueCode.invalid_type:
      if (issue.received === ZodParsedType.undefined) {
        message = "Required";
      } else {
        message = `Expected ${issue.expected}, received ${issue.received}`;
      }
      break;
    case ZodIssueCode.invalid_literal:
      message = `Invalid literal value, expected ${JSON.stringify(issue.expected, util.jsonStringifyReplacer)}`;
      break;
    case ZodIssueCode.unrecognized_keys:
      message = `Unrecognized key(s) in object: ${util.joinValues(issue.keys, ", ")}`;
      break;
    case ZodIssueCode.invalid_union:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_union_discriminator:
      message = `Invalid discriminator value. Expected ${util.joinValues(issue.options)}`;
      break;
    case ZodIssueCode.invalid_enum_value:
      message = `Invalid enum value. Expected ${util.joinValues(issue.options)}, received '${issue.received}'`;
      break;
    case ZodIssueCode.invalid_arguments:
      message = `Invalid function arguments`;
      break;
    case ZodIssueCode.invalid_return_type:
      message = `Invalid function return type`;
      break;
    case ZodIssueCode.invalid_date:
      message = `Invalid date`;
      break;
    case ZodIssueCode.invalid_string:
      if (typeof issue.validation === "object") {
        if ("includes" in issue.validation) {
          message = `Invalid input: must include "${issue.validation.includes}"`;
          if (typeof issue.validation.position === "number") {
            message = `${message} at one or more positions greater than or equal to ${issue.validation.position}`;
          }
        } else if ("startsWith" in issue.validation) {
          message = `Invalid input: must start with "${issue.validation.startsWith}"`;
        } else if ("endsWith" in issue.validation) {
          message = `Invalid input: must end with "${issue.validation.endsWith}"`;
        } else {
          util.assertNever(issue.validation);
        }
      } else if (issue.validation !== "regex") {
        message = `Invalid ${issue.validation}`;
      } else {
        message = "Invalid";
      }
      break;
    case ZodIssueCode.too_small:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `more than`} ${issue.minimum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `over`} ${issue.minimum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "bigint")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${new Date(Number(issue.minimum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.too_big:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `less than`} ${issue.maximum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `under`} ${issue.maximum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "bigint")
        message = `BigInt must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly` : issue.inclusive ? `smaller than or equal to` : `smaller than`} ${new Date(Number(issue.maximum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.custom:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_intersection_types:
      message = `Intersection results could not be merged`;
      break;
    case ZodIssueCode.not_multiple_of:
      message = `Number must be a multiple of ${issue.multipleOf}`;
      break;
    case ZodIssueCode.not_finite:
      message = "Number must be finite";
      break;
    default:
      message = _ctx.defaultError;
      util.assertNever(issue);
  }
  return { message };
};
var en_default = errorMap;

// node_modules/zod/v3/errors.js
var overrideErrorMap = en_default;
function setErrorMap(map) {
  overrideErrorMap = map;
}
function getErrorMap() {
  return overrideErrorMap;
}

// node_modules/zod/v3/helpers/parseUtil.js
var makeIssue = (params) => {
  const { data, path, errorMaps, issueData } = params;
  const fullPath = [...path, ...issueData.path || []];
  const fullIssue = {
    ...issueData,
    path: fullPath
  };
  if (issueData.message !== void 0) {
    return {
      ...issueData,
      path: fullPath,
      message: issueData.message
    };
  }
  let errorMessage = "";
  const maps = errorMaps.filter((m) => !!m).slice().reverse();
  for (const map of maps) {
    errorMessage = map(fullIssue, { data, defaultError: errorMessage }).message;
  }
  return {
    ...issueData,
    path: fullPath,
    message: errorMessage
  };
};
var EMPTY_PATH = [];
function addIssueToContext(ctx, issueData) {
  const overrideMap = getErrorMap();
  const issue = makeIssue({
    issueData,
    data: ctx.data,
    path: ctx.path,
    errorMaps: [
      ctx.common.contextualErrorMap,
      // contextual error map is first priority
      ctx.schemaErrorMap,
      // then schema-bound map if available
      overrideMap,
      // then global override map
      overrideMap === en_default ? void 0 : en_default
      // then global default map
    ].filter((x) => !!x)
  });
  ctx.common.issues.push(issue);
}
var ParseStatus = class _ParseStatus {
  constructor() {
    this.value = "valid";
  }
  dirty() {
    if (this.value === "valid")
      this.value = "dirty";
  }
  abort() {
    if (this.value !== "aborted")
      this.value = "aborted";
  }
  static mergeArray(status, results) {
    const arrayValue = [];
    for (const s of results) {
      if (s.status === "aborted")
        return INVALID;
      if (s.status === "dirty")
        status.dirty();
      arrayValue.push(s.value);
    }
    return { status: status.value, value: arrayValue };
  }
  static async mergeObjectAsync(status, pairs) {
    const syncPairs = [];
    for (const pair of pairs) {
      const key = await pair.key;
      const value = await pair.value;
      syncPairs.push({
        key,
        value
      });
    }
    return _ParseStatus.mergeObjectSync(status, syncPairs);
  }
  static mergeObjectSync(status, pairs) {
    const finalObject = {};
    for (const pair of pairs) {
      const { key, value } = pair;
      if (key.status === "aborted")
        return INVALID;
      if (value.status === "aborted")
        return INVALID;
      if (key.status === "dirty")
        status.dirty();
      if (value.status === "dirty")
        status.dirty();
      if (key.value !== "__proto__" && (typeof value.value !== "undefined" || pair.alwaysSet)) {
        finalObject[key.value] = value.value;
      }
    }
    return { status: status.value, value: finalObject };
  }
};
var INVALID = Object.freeze({
  status: "aborted"
});
var DIRTY = (value) => ({ status: "dirty", value });
var OK = (value) => ({ status: "valid", value });
var isAborted = (x) => x.status === "aborted";
var isDirty = (x) => x.status === "dirty";
var isValid = (x) => x.status === "valid";
var isAsync = (x) => typeof Promise !== "undefined" && x instanceof Promise;

// node_modules/zod/v3/helpers/errorUtil.js
var errorUtil;
(function(errorUtil2) {
  errorUtil2.errToObj = (message) => typeof message === "string" ? { message } : message || {};
  errorUtil2.toString = (message) => typeof message === "string" ? message : message?.message;
})(errorUtil || (errorUtil = {}));

// node_modules/zod/v3/types.js
var ParseInputLazyPath = class {
  constructor(parent, value, path, key) {
    this._cachedPath = [];
    this.parent = parent;
    this.data = value;
    this._path = path;
    this._key = key;
  }
  get path() {
    if (!this._cachedPath.length) {
      if (Array.isArray(this._key)) {
        this._cachedPath.push(...this._path, ...this._key);
      } else {
        this._cachedPath.push(...this._path, this._key);
      }
    }
    return this._cachedPath;
  }
};
var handleResult = (ctx, result) => {
  if (isValid(result)) {
    return { success: true, data: result.value };
  } else {
    if (!ctx.common.issues.length) {
      throw new Error("Validation failed but no issues detected.");
    }
    return {
      success: false,
      get error() {
        if (this._error)
          return this._error;
        const error = new ZodError(ctx.common.issues);
        this._error = error;
        return this._error;
      }
    };
  }
};
function processCreateParams(params) {
  if (!params)
    return {};
  const { errorMap: errorMap2, invalid_type_error, required_error, description } = params;
  if (errorMap2 && (invalid_type_error || required_error)) {
    throw new Error(`Can't use "invalid_type_error" or "required_error" in conjunction with custom error map.`);
  }
  if (errorMap2)
    return { errorMap: errorMap2, description };
  const customMap = (iss, ctx) => {
    const { message } = params;
    if (iss.code === "invalid_enum_value") {
      return { message: message ?? ctx.defaultError };
    }
    if (typeof ctx.data === "undefined") {
      return { message: message ?? required_error ?? ctx.defaultError };
    }
    if (iss.code !== "invalid_type")
      return { message: ctx.defaultError };
    return { message: message ?? invalid_type_error ?? ctx.defaultError };
  };
  return { errorMap: customMap, description };
}
var ZodType = class {
  get description() {
    return this._def.description;
  }
  _getType(input) {
    return getParsedType(input.data);
  }
  _getOrReturnCtx(input, ctx) {
    return ctx || {
      common: input.parent.common,
      data: input.data,
      parsedType: getParsedType(input.data),
      schemaErrorMap: this._def.errorMap,
      path: input.path,
      parent: input.parent
    };
  }
  _processInputParams(input) {
    return {
      status: new ParseStatus(),
      ctx: {
        common: input.parent.common,
        data: input.data,
        parsedType: getParsedType(input.data),
        schemaErrorMap: this._def.errorMap,
        path: input.path,
        parent: input.parent
      }
    };
  }
  _parseSync(input) {
    const result = this._parse(input);
    if (isAsync(result)) {
      throw new Error("Synchronous parse encountered promise.");
    }
    return result;
  }
  _parseAsync(input) {
    const result = this._parse(input);
    return Promise.resolve(result);
  }
  parse(data, params) {
    const result = this.safeParse(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  safeParse(data, params) {
    const ctx = {
      common: {
        issues: [],
        async: params?.async ?? false,
        contextualErrorMap: params?.errorMap
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const result = this._parseSync({ data, path: ctx.path, parent: ctx });
    return handleResult(ctx, result);
  }
  "~validate"(data) {
    const ctx = {
      common: {
        issues: [],
        async: !!this["~standard"].async
      },
      path: [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    if (!this["~standard"].async) {
      try {
        const result = this._parseSync({ data, path: [], parent: ctx });
        return isValid(result) ? {
          value: result.value
        } : {
          issues: ctx.common.issues
        };
      } catch (err2) {
        if (err2?.message?.toLowerCase()?.includes("encountered")) {
          this["~standard"].async = true;
        }
        ctx.common = {
          issues: [],
          async: true
        };
      }
    }
    return this._parseAsync({ data, path: [], parent: ctx }).then((result) => isValid(result) ? {
      value: result.value
    } : {
      issues: ctx.common.issues
    });
  }
  async parseAsync(data, params) {
    const result = await this.safeParseAsync(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  async safeParseAsync(data, params) {
    const ctx = {
      common: {
        issues: [],
        contextualErrorMap: params?.errorMap,
        async: true
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const maybeAsyncResult = this._parse({ data, path: ctx.path, parent: ctx });
    const result = await (isAsync(maybeAsyncResult) ? maybeAsyncResult : Promise.resolve(maybeAsyncResult));
    return handleResult(ctx, result);
  }
  refine(check, message) {
    const getIssueProperties = (val) => {
      if (typeof message === "string" || typeof message === "undefined") {
        return { message };
      } else if (typeof message === "function") {
        return message(val);
      } else {
        return message;
      }
    };
    return this._refinement((val, ctx) => {
      const result = check(val);
      const setError = () => ctx.addIssue({
        code: ZodIssueCode.custom,
        ...getIssueProperties(val)
      });
      if (typeof Promise !== "undefined" && result instanceof Promise) {
        return result.then((data) => {
          if (!data) {
            setError();
            return false;
          } else {
            return true;
          }
        });
      }
      if (!result) {
        setError();
        return false;
      } else {
        return true;
      }
    });
  }
  refinement(check, refinementData) {
    return this._refinement((val, ctx) => {
      if (!check(val)) {
        ctx.addIssue(typeof refinementData === "function" ? refinementData(val, ctx) : refinementData);
        return false;
      } else {
        return true;
      }
    });
  }
  _refinement(refinement) {
    return new ZodEffects({
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "refinement", refinement }
    });
  }
  superRefine(refinement) {
    return this._refinement(refinement);
  }
  constructor(def) {
    this.spa = this.safeParseAsync;
    this._def = def;
    this.parse = this.parse.bind(this);
    this.safeParse = this.safeParse.bind(this);
    this.parseAsync = this.parseAsync.bind(this);
    this.safeParseAsync = this.safeParseAsync.bind(this);
    this.spa = this.spa.bind(this);
    this.refine = this.refine.bind(this);
    this.refinement = this.refinement.bind(this);
    this.superRefine = this.superRefine.bind(this);
    this.optional = this.optional.bind(this);
    this.nullable = this.nullable.bind(this);
    this.nullish = this.nullish.bind(this);
    this.array = this.array.bind(this);
    this.promise = this.promise.bind(this);
    this.or = this.or.bind(this);
    this.and = this.and.bind(this);
    this.transform = this.transform.bind(this);
    this.brand = this.brand.bind(this);
    this.default = this.default.bind(this);
    this.catch = this.catch.bind(this);
    this.describe = this.describe.bind(this);
    this.pipe = this.pipe.bind(this);
    this.readonly = this.readonly.bind(this);
    this.isNullable = this.isNullable.bind(this);
    this.isOptional = this.isOptional.bind(this);
    this["~standard"] = {
      version: 1,
      vendor: "zod",
      validate: (data) => this["~validate"](data)
    };
  }
  optional() {
    return ZodOptional.create(this, this._def);
  }
  nullable() {
    return ZodNullable.create(this, this._def);
  }
  nullish() {
    return this.nullable().optional();
  }
  array() {
    return ZodArray.create(this);
  }
  promise() {
    return ZodPromise.create(this, this._def);
  }
  or(option) {
    return ZodUnion.create([this, option], this._def);
  }
  and(incoming) {
    return ZodIntersection.create(this, incoming, this._def);
  }
  transform(transform) {
    return new ZodEffects({
      ...processCreateParams(this._def),
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "transform", transform }
    });
  }
  default(def) {
    const defaultValueFunc = typeof def === "function" ? def : () => def;
    return new ZodDefault({
      ...processCreateParams(this._def),
      innerType: this,
      defaultValue: defaultValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodDefault
    });
  }
  brand() {
    return new ZodBranded({
      typeName: ZodFirstPartyTypeKind.ZodBranded,
      type: this,
      ...processCreateParams(this._def)
    });
  }
  catch(def) {
    const catchValueFunc = typeof def === "function" ? def : () => def;
    return new ZodCatch({
      ...processCreateParams(this._def),
      innerType: this,
      catchValue: catchValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodCatch
    });
  }
  describe(description) {
    const This = this.constructor;
    return new This({
      ...this._def,
      description
    });
  }
  pipe(target) {
    return ZodPipeline.create(this, target);
  }
  readonly() {
    return ZodReadonly.create(this);
  }
  isOptional() {
    return this.safeParse(void 0).success;
  }
  isNullable() {
    return this.safeParse(null).success;
  }
};
var cuidRegex = /^c[^\s-]{8,}$/i;
var cuid2Regex = /^[0-9a-z]+$/;
var ulidRegex = /^[0-9A-HJKMNP-TV-Z]{26}$/i;
var uuidRegex = /^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/i;
var nanoidRegex = /^[a-z0-9_-]{21}$/i;
var jwtRegex = /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/;
var durationRegex = /^[-+]?P(?!$)(?:(?:[-+]?\d+Y)|(?:[-+]?\d+[.,]\d+Y$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:(?:[-+]?\d+W)|(?:[-+]?\d+[.,]\d+W$))?(?:(?:[-+]?\d+D)|(?:[-+]?\d+[.,]\d+D$))?(?:T(?=[\d+-])(?:(?:[-+]?\d+H)|(?:[-+]?\d+[.,]\d+H$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:[-+]?\d+(?:[.,]\d+)?S)?)??$/;
var emailRegex = /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-\.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9\-]*\.)+[A-Z]{2,}$/i;
var _emojiRegex = `^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`;
var emojiRegex;
var ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
var ipv4CidrRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/(3[0-2]|[12]?[0-9])$/;
var ipv6Regex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
var ipv6CidrRegex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
var base64Regex = /^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$/;
var base64urlRegex = /^([0-9a-zA-Z-_]{4})*(([0-9a-zA-Z-_]{2}(==)?)|([0-9a-zA-Z-_]{3}(=)?))?$/;
var dateRegexSource = `((\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-((0[13578]|1[02])-(0[1-9]|[12]\\d|3[01])|(0[469]|11)-(0[1-9]|[12]\\d|30)|(02)-(0[1-9]|1\\d|2[0-8])))`;
var dateRegex = new RegExp(`^${dateRegexSource}$`);
function timeRegexSource(args) {
  let secondsRegexSource = `[0-5]\\d`;
  if (args.precision) {
    secondsRegexSource = `${secondsRegexSource}\\.\\d{${args.precision}}`;
  } else if (args.precision == null) {
    secondsRegexSource = `${secondsRegexSource}(\\.\\d+)?`;
  }
  const secondsQuantifier = args.precision ? "+" : "?";
  return `([01]\\d|2[0-3]):[0-5]\\d(:${secondsRegexSource})${secondsQuantifier}`;
}
function timeRegex(args) {
  return new RegExp(`^${timeRegexSource(args)}$`);
}
function datetimeRegex(args) {
  let regex = `${dateRegexSource}T${timeRegexSource(args)}`;
  const opts = [];
  opts.push(args.local ? `Z?` : `Z`);
  if (args.offset)
    opts.push(`([+-]\\d{2}:?\\d{2})`);
  regex = `${regex}(${opts.join("|")})`;
  return new RegExp(`^${regex}$`);
}
function isValidIP(ip, version) {
  if ((version === "v4" || !version) && ipv4Regex.test(ip)) {
    return true;
  }
  if ((version === "v6" || !version) && ipv6Regex.test(ip)) {
    return true;
  }
  return false;
}
function isValidJWT(jwt, alg) {
  if (!jwtRegex.test(jwt))
    return false;
  try {
    const [header] = jwt.split(".");
    if (!header)
      return false;
    const base64 = header.replace(/-/g, "+").replace(/_/g, "/").padEnd(header.length + (4 - header.length % 4) % 4, "=");
    const decoded = JSON.parse(atob(base64));
    if (typeof decoded !== "object" || decoded === null)
      return false;
    if ("typ" in decoded && decoded?.typ !== "JWT")
      return false;
    if (!decoded.alg)
      return false;
    if (alg && decoded.alg !== alg)
      return false;
    return true;
  } catch {
    return false;
  }
}
function isValidCidr(ip, version) {
  if ((version === "v4" || !version) && ipv4CidrRegex.test(ip)) {
    return true;
  }
  if ((version === "v6" || !version) && ipv6CidrRegex.test(ip)) {
    return true;
  }
  return false;
}
var ZodString = class _ZodString extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = String(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.string) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.string,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.length < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.length > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "length") {
        const tooBig = input.data.length > check.value;
        const tooSmall = input.data.length < check.value;
        if (tooBig || tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          if (tooBig) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              maximum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          } else if (tooSmall) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              minimum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          }
          status.dirty();
        }
      } else if (check.kind === "email") {
        if (!emailRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "email",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "emoji") {
        if (!emojiRegex) {
          emojiRegex = new RegExp(_emojiRegex, "u");
        }
        if (!emojiRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "emoji",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "uuid") {
        if (!uuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "uuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "nanoid") {
        if (!nanoidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "nanoid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid") {
        if (!cuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid2") {
        if (!cuid2Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid2",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ulid") {
        if (!ulidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ulid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "url") {
        try {
          new URL(input.data);
        } catch {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "regex") {
        check.regex.lastIndex = 0;
        const testResult = check.regex.test(input.data);
        if (!testResult) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "regex",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "trim") {
        input.data = input.data.trim();
      } else if (check.kind === "includes") {
        if (!input.data.includes(check.value, check.position)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { includes: check.value, position: check.position },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "toLowerCase") {
        input.data = input.data.toLowerCase();
      } else if (check.kind === "toUpperCase") {
        input.data = input.data.toUpperCase();
      } else if (check.kind === "startsWith") {
        if (!input.data.startsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { startsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "endsWith") {
        if (!input.data.endsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { endsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "datetime") {
        const regex = datetimeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "datetime",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "date") {
        const regex = dateRegex;
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "date",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "time") {
        const regex = timeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "time",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "duration") {
        if (!durationRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "duration",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ip") {
        if (!isValidIP(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ip",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "jwt") {
        if (!isValidJWT(input.data, check.alg)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "jwt",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cidr") {
        if (!isValidCidr(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cidr",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64") {
        if (!base64Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64url") {
        if (!base64urlRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _regex(regex, validation, message) {
    return this.refinement((data) => regex.test(data), {
      validation,
      code: ZodIssueCode.invalid_string,
      ...errorUtil.errToObj(message)
    });
  }
  _addCheck(check) {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  email(message) {
    return this._addCheck({ kind: "email", ...errorUtil.errToObj(message) });
  }
  url(message) {
    return this._addCheck({ kind: "url", ...errorUtil.errToObj(message) });
  }
  emoji(message) {
    return this._addCheck({ kind: "emoji", ...errorUtil.errToObj(message) });
  }
  uuid(message) {
    return this._addCheck({ kind: "uuid", ...errorUtil.errToObj(message) });
  }
  nanoid(message) {
    return this._addCheck({ kind: "nanoid", ...errorUtil.errToObj(message) });
  }
  cuid(message) {
    return this._addCheck({ kind: "cuid", ...errorUtil.errToObj(message) });
  }
  cuid2(message) {
    return this._addCheck({ kind: "cuid2", ...errorUtil.errToObj(message) });
  }
  ulid(message) {
    return this._addCheck({ kind: "ulid", ...errorUtil.errToObj(message) });
  }
  base64(message) {
    return this._addCheck({ kind: "base64", ...errorUtil.errToObj(message) });
  }
  base64url(message) {
    return this._addCheck({
      kind: "base64url",
      ...errorUtil.errToObj(message)
    });
  }
  jwt(options) {
    return this._addCheck({ kind: "jwt", ...errorUtil.errToObj(options) });
  }
  ip(options) {
    return this._addCheck({ kind: "ip", ...errorUtil.errToObj(options) });
  }
  cidr(options) {
    return this._addCheck({ kind: "cidr", ...errorUtil.errToObj(options) });
  }
  datetime(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "datetime",
        precision: null,
        offset: false,
        local: false,
        message: options
      });
    }
    return this._addCheck({
      kind: "datetime",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      offset: options?.offset ?? false,
      local: options?.local ?? false,
      ...errorUtil.errToObj(options?.message)
    });
  }
  date(message) {
    return this._addCheck({ kind: "date", message });
  }
  time(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "time",
        precision: null,
        message: options
      });
    }
    return this._addCheck({
      kind: "time",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      ...errorUtil.errToObj(options?.message)
    });
  }
  duration(message) {
    return this._addCheck({ kind: "duration", ...errorUtil.errToObj(message) });
  }
  regex(regex, message) {
    return this._addCheck({
      kind: "regex",
      regex,
      ...errorUtil.errToObj(message)
    });
  }
  includes(value, options) {
    return this._addCheck({
      kind: "includes",
      value,
      position: options?.position,
      ...errorUtil.errToObj(options?.message)
    });
  }
  startsWith(value, message) {
    return this._addCheck({
      kind: "startsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  endsWith(value, message) {
    return this._addCheck({
      kind: "endsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  min(minLength, message) {
    return this._addCheck({
      kind: "min",
      value: minLength,
      ...errorUtil.errToObj(message)
    });
  }
  max(maxLength, message) {
    return this._addCheck({
      kind: "max",
      value: maxLength,
      ...errorUtil.errToObj(message)
    });
  }
  length(len, message) {
    return this._addCheck({
      kind: "length",
      value: len,
      ...errorUtil.errToObj(message)
    });
  }
  /**
   * Equivalent to `.min(1)`
   */
  nonempty(message) {
    return this.min(1, errorUtil.errToObj(message));
  }
  trim() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "trim" }]
    });
  }
  toLowerCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toLowerCase" }]
    });
  }
  toUpperCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toUpperCase" }]
    });
  }
  get isDatetime() {
    return !!this._def.checks.find((ch) => ch.kind === "datetime");
  }
  get isDate() {
    return !!this._def.checks.find((ch) => ch.kind === "date");
  }
  get isTime() {
    return !!this._def.checks.find((ch) => ch.kind === "time");
  }
  get isDuration() {
    return !!this._def.checks.find((ch) => ch.kind === "duration");
  }
  get isEmail() {
    return !!this._def.checks.find((ch) => ch.kind === "email");
  }
  get isURL() {
    return !!this._def.checks.find((ch) => ch.kind === "url");
  }
  get isEmoji() {
    return !!this._def.checks.find((ch) => ch.kind === "emoji");
  }
  get isUUID() {
    return !!this._def.checks.find((ch) => ch.kind === "uuid");
  }
  get isNANOID() {
    return !!this._def.checks.find((ch) => ch.kind === "nanoid");
  }
  get isCUID() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid");
  }
  get isCUID2() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid2");
  }
  get isULID() {
    return !!this._def.checks.find((ch) => ch.kind === "ulid");
  }
  get isIP() {
    return !!this._def.checks.find((ch) => ch.kind === "ip");
  }
  get isCIDR() {
    return !!this._def.checks.find((ch) => ch.kind === "cidr");
  }
  get isBase64() {
    return !!this._def.checks.find((ch) => ch.kind === "base64");
  }
  get isBase64url() {
    return !!this._def.checks.find((ch) => ch.kind === "base64url");
  }
  get minLength() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxLength() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodString.create = (params) => {
  return new ZodString({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodString,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
function floatSafeRemainder(val, step) {
  const valDecCount = (val.toString().split(".")[1] || "").length;
  const stepDecCount = (step.toString().split(".")[1] || "").length;
  const decCount = valDecCount > stepDecCount ? valDecCount : stepDecCount;
  const valInt = Number.parseInt(val.toFixed(decCount).replace(".", ""));
  const stepInt = Number.parseInt(step.toFixed(decCount).replace(".", ""));
  return valInt % stepInt / 10 ** decCount;
}
var ZodNumber = class _ZodNumber extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
    this.step = this.multipleOf;
  }
  _parse(input) {
    if (this._def.coerce) {
      input.data = Number(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.number) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.number,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "int") {
        if (!util.isInteger(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: "integer",
            received: "float",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (floatSafeRemainder(input.data, check.value) !== 0) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "finite") {
        if (!Number.isFinite(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_finite,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodNumber({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodNumber({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  int(message) {
    return this._addCheck({
      kind: "int",
      message: errorUtil.toString(message)
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  finite(message) {
    return this._addCheck({
      kind: "finite",
      message: errorUtil.toString(message)
    });
  }
  safe(message) {
    return this._addCheck({
      kind: "min",
      inclusive: true,
      value: Number.MIN_SAFE_INTEGER,
      message: errorUtil.toString(message)
    })._addCheck({
      kind: "max",
      inclusive: true,
      value: Number.MAX_SAFE_INTEGER,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
  get isInt() {
    return !!this._def.checks.find((ch) => ch.kind === "int" || ch.kind === "multipleOf" && util.isInteger(ch.value));
  }
  get isFinite() {
    let max = null;
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "finite" || ch.kind === "int" || ch.kind === "multipleOf") {
        return true;
      } else if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      } else if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return Number.isFinite(min) && Number.isFinite(max);
  }
};
ZodNumber.create = (params) => {
  return new ZodNumber({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodNumber,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodBigInt = class _ZodBigInt extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
  }
  _parse(input) {
    if (this._def.coerce) {
      try {
        input.data = BigInt(input.data);
      } catch {
        return this._getInvalidInput(input);
      }
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.bigint) {
      return this._getInvalidInput(input);
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            type: "bigint",
            minimum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            type: "bigint",
            maximum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (input.data % check.value !== BigInt(0)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _getInvalidInput(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.bigint,
      received: ctx.parsedType
    });
    return INVALID;
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodBigInt({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodBigInt({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodBigInt.create = (params) => {
  return new ZodBigInt({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodBigInt,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
var ZodBoolean = class extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = Boolean(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.boolean) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.boolean,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodBoolean.create = (params) => {
  return new ZodBoolean({
    typeName: ZodFirstPartyTypeKind.ZodBoolean,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodDate = class _ZodDate extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = new Date(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.date) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.date,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    if (Number.isNaN(input.data.getTime())) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_date
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.getTime() < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            message: check.message,
            inclusive: true,
            exact: false,
            minimum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.getTime() > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            message: check.message,
            inclusive: true,
            exact: false,
            maximum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return {
      status: status.value,
      value: new Date(input.data.getTime())
    };
  }
  _addCheck(check) {
    return new _ZodDate({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  min(minDate, message) {
    return this._addCheck({
      kind: "min",
      value: minDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  max(maxDate, message) {
    return this._addCheck({
      kind: "max",
      value: maxDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  get minDate() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min != null ? new Date(min) : null;
  }
  get maxDate() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max != null ? new Date(max) : null;
  }
};
ZodDate.create = (params) => {
  return new ZodDate({
    checks: [],
    coerce: params?.coerce || false,
    typeName: ZodFirstPartyTypeKind.ZodDate,
    ...processCreateParams(params)
  });
};
var ZodSymbol = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.symbol) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.symbol,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodSymbol.create = (params) => {
  return new ZodSymbol({
    typeName: ZodFirstPartyTypeKind.ZodSymbol,
    ...processCreateParams(params)
  });
};
var ZodUndefined = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.undefined,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodUndefined.create = (params) => {
  return new ZodUndefined({
    typeName: ZodFirstPartyTypeKind.ZodUndefined,
    ...processCreateParams(params)
  });
};
var ZodNull = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.null) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.null,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodNull.create = (params) => {
  return new ZodNull({
    typeName: ZodFirstPartyTypeKind.ZodNull,
    ...processCreateParams(params)
  });
};
var ZodAny = class extends ZodType {
  constructor() {
    super(...arguments);
    this._any = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodAny.create = (params) => {
  return new ZodAny({
    typeName: ZodFirstPartyTypeKind.ZodAny,
    ...processCreateParams(params)
  });
};
var ZodUnknown = class extends ZodType {
  constructor() {
    super(...arguments);
    this._unknown = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodUnknown.create = (params) => {
  return new ZodUnknown({
    typeName: ZodFirstPartyTypeKind.ZodUnknown,
    ...processCreateParams(params)
  });
};
var ZodNever = class extends ZodType {
  _parse(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.never,
      received: ctx.parsedType
    });
    return INVALID;
  }
};
ZodNever.create = (params) => {
  return new ZodNever({
    typeName: ZodFirstPartyTypeKind.ZodNever,
    ...processCreateParams(params)
  });
};
var ZodVoid = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.void,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodVoid.create = (params) => {
  return new ZodVoid({
    typeName: ZodFirstPartyTypeKind.ZodVoid,
    ...processCreateParams(params)
  });
};
var ZodArray = class _ZodArray extends ZodType {
  _parse(input) {
    const { ctx, status } = this._processInputParams(input);
    const def = this._def;
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (def.exactLength !== null) {
      const tooBig = ctx.data.length > def.exactLength.value;
      const tooSmall = ctx.data.length < def.exactLength.value;
      if (tooBig || tooSmall) {
        addIssueToContext(ctx, {
          code: tooBig ? ZodIssueCode.too_big : ZodIssueCode.too_small,
          minimum: tooSmall ? def.exactLength.value : void 0,
          maximum: tooBig ? def.exactLength.value : void 0,
          type: "array",
          inclusive: true,
          exact: true,
          message: def.exactLength.message
        });
        status.dirty();
      }
    }
    if (def.minLength !== null) {
      if (ctx.data.length < def.minLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.minLength.message
        });
        status.dirty();
      }
    }
    if (def.maxLength !== null) {
      if (ctx.data.length > def.maxLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.maxLength.message
        });
        status.dirty();
      }
    }
    if (ctx.common.async) {
      return Promise.all([...ctx.data].map((item, i) => {
        return def.type._parseAsync(new ParseInputLazyPath(ctx, item, ctx.path, i));
      })).then((result2) => {
        return ParseStatus.mergeArray(status, result2);
      });
    }
    const result = [...ctx.data].map((item, i) => {
      return def.type._parseSync(new ParseInputLazyPath(ctx, item, ctx.path, i));
    });
    return ParseStatus.mergeArray(status, result);
  }
  get element() {
    return this._def.type;
  }
  min(minLength, message) {
    return new _ZodArray({
      ...this._def,
      minLength: { value: minLength, message: errorUtil.toString(message) }
    });
  }
  max(maxLength, message) {
    return new _ZodArray({
      ...this._def,
      maxLength: { value: maxLength, message: errorUtil.toString(message) }
    });
  }
  length(len, message) {
    return new _ZodArray({
      ...this._def,
      exactLength: { value: len, message: errorUtil.toString(message) }
    });
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodArray.create = (schema, params) => {
  return new ZodArray({
    type: schema,
    minLength: null,
    maxLength: null,
    exactLength: null,
    typeName: ZodFirstPartyTypeKind.ZodArray,
    ...processCreateParams(params)
  });
};
function deepPartialify(schema) {
  if (schema instanceof ZodObject) {
    const newShape = {};
    for (const key in schema.shape) {
      const fieldSchema = schema.shape[key];
      newShape[key] = ZodOptional.create(deepPartialify(fieldSchema));
    }
    return new ZodObject({
      ...schema._def,
      shape: () => newShape
    });
  } else if (schema instanceof ZodArray) {
    return new ZodArray({
      ...schema._def,
      type: deepPartialify(schema.element)
    });
  } else if (schema instanceof ZodOptional) {
    return ZodOptional.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodNullable) {
    return ZodNullable.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodTuple) {
    return ZodTuple.create(schema.items.map((item) => deepPartialify(item)));
  } else {
    return schema;
  }
}
var ZodObject = class _ZodObject extends ZodType {
  constructor() {
    super(...arguments);
    this._cached = null;
    this.nonstrict = this.passthrough;
    this.augment = this.extend;
  }
  _getCached() {
    if (this._cached !== null)
      return this._cached;
    const shape = this._def.shape();
    const keys = util.objectKeys(shape);
    this._cached = { shape, keys };
    return this._cached;
  }
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.object) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const { status, ctx } = this._processInputParams(input);
    const { shape, keys: shapeKeys } = this._getCached();
    const extraKeys = [];
    if (!(this._def.catchall instanceof ZodNever && this._def.unknownKeys === "strip")) {
      for (const key in ctx.data) {
        if (!shapeKeys.includes(key)) {
          extraKeys.push(key);
        }
      }
    }
    const pairs = [];
    for (const key of shapeKeys) {
      const keyValidator = shape[key];
      const value = ctx.data[key];
      pairs.push({
        key: { status: "valid", value: key },
        value: keyValidator._parse(new ParseInputLazyPath(ctx, value, ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (this._def.catchall instanceof ZodNever) {
      const unknownKeys = this._def.unknownKeys;
      if (unknownKeys === "passthrough") {
        for (const key of extraKeys) {
          pairs.push({
            key: { status: "valid", value: key },
            value: { status: "valid", value: ctx.data[key] }
          });
        }
      } else if (unknownKeys === "strict") {
        if (extraKeys.length > 0) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.unrecognized_keys,
            keys: extraKeys
          });
          status.dirty();
        }
      } else if (unknownKeys === "strip") {
      } else {
        throw new Error(`Internal ZodObject error: invalid unknownKeys value.`);
      }
    } else {
      const catchall = this._def.catchall;
      for (const key of extraKeys) {
        const value = ctx.data[key];
        pairs.push({
          key: { status: "valid", value: key },
          value: catchall._parse(
            new ParseInputLazyPath(ctx, value, ctx.path, key)
            //, ctx.child(key), value, getParsedType(value)
          ),
          alwaysSet: key in ctx.data
        });
      }
    }
    if (ctx.common.async) {
      return Promise.resolve().then(async () => {
        const syncPairs = [];
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          syncPairs.push({
            key,
            value,
            alwaysSet: pair.alwaysSet
          });
        }
        return syncPairs;
      }).then((syncPairs) => {
        return ParseStatus.mergeObjectSync(status, syncPairs);
      });
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get shape() {
    return this._def.shape();
  }
  strict(message) {
    errorUtil.errToObj;
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strict",
      ...message !== void 0 ? {
        errorMap: (issue, ctx) => {
          const defaultError = this._def.errorMap?.(issue, ctx).message ?? ctx.defaultError;
          if (issue.code === "unrecognized_keys")
            return {
              message: errorUtil.errToObj(message).message ?? defaultError
            };
          return {
            message: defaultError
          };
        }
      } : {}
    });
  }
  strip() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strip"
    });
  }
  passthrough() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "passthrough"
    });
  }
  // const AugmentFactory =
  //   <Def extends ZodObjectDef>(def: Def) =>
  //   <Augmentation extends ZodRawShape>(
  //     augmentation: Augmentation
  //   ): ZodObject<
  //     extendShape<ReturnType<Def["shape"]>, Augmentation>,
  //     Def["unknownKeys"],
  //     Def["catchall"]
  //   > => {
  //     return new ZodObject({
  //       ...def,
  //       shape: () => ({
  //         ...def.shape(),
  //         ...augmentation,
  //       }),
  //     }) as any;
  //   };
  extend(augmentation) {
    return new _ZodObject({
      ...this._def,
      shape: () => ({
        ...this._def.shape(),
        ...augmentation
      })
    });
  }
  /**
   * Prior to zod@1.0.12 there was a bug in the
   * inferred type of merged objects. Please
   * upgrade if you are experiencing issues.
   */
  merge(merging) {
    const merged = new _ZodObject({
      unknownKeys: merging._def.unknownKeys,
      catchall: merging._def.catchall,
      shape: () => ({
        ...this._def.shape(),
        ...merging._def.shape()
      }),
      typeName: ZodFirstPartyTypeKind.ZodObject
    });
    return merged;
  }
  // merge<
  //   Incoming extends AnyZodObject,
  //   Augmentation extends Incoming["shape"],
  //   NewOutput extends {
  //     [k in keyof Augmentation | keyof Output]: k extends keyof Augmentation
  //       ? Augmentation[k]["_output"]
  //       : k extends keyof Output
  //       ? Output[k]
  //       : never;
  //   },
  //   NewInput extends {
  //     [k in keyof Augmentation | keyof Input]: k extends keyof Augmentation
  //       ? Augmentation[k]["_input"]
  //       : k extends keyof Input
  //       ? Input[k]
  //       : never;
  //   }
  // >(
  //   merging: Incoming
  // ): ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"],
  //   NewOutput,
  //   NewInput
  // > {
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  setKey(key, schema) {
    return this.augment({ [key]: schema });
  }
  // merge<Incoming extends AnyZodObject>(
  //   merging: Incoming
  // ): //ZodObject<T & Incoming["_shape"], UnknownKeys, Catchall> = (merging) => {
  // ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"]
  // > {
  //   // const mergedShape = objectUtil.mergeShapes(
  //   //   this._def.shape(),
  //   //   merging._def.shape()
  //   // );
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  catchall(index) {
    return new _ZodObject({
      ...this._def,
      catchall: index
    });
  }
  pick(mask) {
    const shape = {};
    for (const key of util.objectKeys(mask)) {
      if (mask[key] && this.shape[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  omit(mask) {
    const shape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (!mask[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  /**
   * @deprecated
   */
  deepPartial() {
    return deepPartialify(this);
  }
  partial(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      const fieldSchema = this.shape[key];
      if (mask && !mask[key]) {
        newShape[key] = fieldSchema;
      } else {
        newShape[key] = fieldSchema.optional();
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  required(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (mask && !mask[key]) {
        newShape[key] = this.shape[key];
      } else {
        const fieldSchema = this.shape[key];
        let newField = fieldSchema;
        while (newField instanceof ZodOptional) {
          newField = newField._def.innerType;
        }
        newShape[key] = newField;
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  keyof() {
    return createZodEnum(util.objectKeys(this.shape));
  }
};
ZodObject.create = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.strictCreate = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strict",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.lazycreate = (shape, params) => {
  return new ZodObject({
    shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
var ZodUnion = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const options = this._def.options;
    function handleResults(results) {
      for (const result of results) {
        if (result.result.status === "valid") {
          return result.result;
        }
      }
      for (const result of results) {
        if (result.result.status === "dirty") {
          ctx.common.issues.push(...result.ctx.common.issues);
          return result.result;
        }
      }
      const unionErrors = results.map((result) => new ZodError(result.ctx.common.issues));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return Promise.all(options.map(async (option) => {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        return {
          result: await option._parseAsync({
            data: ctx.data,
            path: ctx.path,
            parent: childCtx
          }),
          ctx: childCtx
        };
      })).then(handleResults);
    } else {
      let dirty = void 0;
      const issues = [];
      for (const option of options) {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        const result = option._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: childCtx
        });
        if (result.status === "valid") {
          return result;
        } else if (result.status === "dirty" && !dirty) {
          dirty = { result, ctx: childCtx };
        }
        if (childCtx.common.issues.length) {
          issues.push(childCtx.common.issues);
        }
      }
      if (dirty) {
        ctx.common.issues.push(...dirty.ctx.common.issues);
        return dirty.result;
      }
      const unionErrors = issues.map((issues2) => new ZodError(issues2));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
  }
  get options() {
    return this._def.options;
  }
};
ZodUnion.create = (types, params) => {
  return new ZodUnion({
    options: types,
    typeName: ZodFirstPartyTypeKind.ZodUnion,
    ...processCreateParams(params)
  });
};
var getDiscriminator = (type) => {
  if (type instanceof ZodLazy) {
    return getDiscriminator(type.schema);
  } else if (type instanceof ZodEffects) {
    return getDiscriminator(type.innerType());
  } else if (type instanceof ZodLiteral) {
    return [type.value];
  } else if (type instanceof ZodEnum) {
    return type.options;
  } else if (type instanceof ZodNativeEnum) {
    return util.objectValues(type.enum);
  } else if (type instanceof ZodDefault) {
    return getDiscriminator(type._def.innerType);
  } else if (type instanceof ZodUndefined) {
    return [void 0];
  } else if (type instanceof ZodNull) {
    return [null];
  } else if (type instanceof ZodOptional) {
    return [void 0, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodNullable) {
    return [null, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodBranded) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodReadonly) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodCatch) {
    return getDiscriminator(type._def.innerType);
  } else {
    return [];
  }
};
var ZodDiscriminatedUnion = class _ZodDiscriminatedUnion extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const discriminator = this.discriminator;
    const discriminatorValue = ctx.data[discriminator];
    const option = this.optionsMap.get(discriminatorValue);
    if (!option) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union_discriminator,
        options: Array.from(this.optionsMap.keys()),
        path: [discriminator]
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return option._parseAsync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    } else {
      return option._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    }
  }
  get discriminator() {
    return this._def.discriminator;
  }
  get options() {
    return this._def.options;
  }
  get optionsMap() {
    return this._def.optionsMap;
  }
  /**
   * The constructor of the discriminated union schema. Its behaviour is very similar to that of the normal z.union() constructor.
   * However, it only allows a union of objects, all of which need to share a discriminator property. This property must
   * have a different value for each object in the union.
   * @param discriminator the name of the discriminator property
   * @param types an array of object schemas
   * @param params
   */
  static create(discriminator, options, params) {
    const optionsMap = /* @__PURE__ */ new Map();
    for (const type of options) {
      const discriminatorValues = getDiscriminator(type.shape[discriminator]);
      if (!discriminatorValues.length) {
        throw new Error(`A discriminator value for key \`${discriminator}\` could not be extracted from all schema options`);
      }
      for (const value of discriminatorValues) {
        if (optionsMap.has(value)) {
          throw new Error(`Discriminator property ${String(discriminator)} has duplicate value ${String(value)}`);
        }
        optionsMap.set(value, type);
      }
    }
    return new _ZodDiscriminatedUnion({
      typeName: ZodFirstPartyTypeKind.ZodDiscriminatedUnion,
      discriminator,
      options,
      optionsMap,
      ...processCreateParams(params)
    });
  }
};
function mergeValues(a, b) {
  const aType = getParsedType(a);
  const bType = getParsedType(b);
  if (a === b) {
    return { valid: true, data: a };
  } else if (aType === ZodParsedType.object && bType === ZodParsedType.object) {
    const bKeys = util.objectKeys(b);
    const sharedKeys = util.objectKeys(a).filter((key) => bKeys.indexOf(key) !== -1);
    const newObj = { ...a, ...b };
    for (const key of sharedKeys) {
      const sharedValue = mergeValues(a[key], b[key]);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newObj[key] = sharedValue.data;
    }
    return { valid: true, data: newObj };
  } else if (aType === ZodParsedType.array && bType === ZodParsedType.array) {
    if (a.length !== b.length) {
      return { valid: false };
    }
    const newArray = [];
    for (let index = 0; index < a.length; index++) {
      const itemA = a[index];
      const itemB = b[index];
      const sharedValue = mergeValues(itemA, itemB);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newArray.push(sharedValue.data);
    }
    return { valid: true, data: newArray };
  } else if (aType === ZodParsedType.date && bType === ZodParsedType.date && +a === +b) {
    return { valid: true, data: a };
  } else {
    return { valid: false };
  }
}
var ZodIntersection = class extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const handleParsed = (parsedLeft, parsedRight) => {
      if (isAborted(parsedLeft) || isAborted(parsedRight)) {
        return INVALID;
      }
      const merged = mergeValues(parsedLeft.value, parsedRight.value);
      if (!merged.valid) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_intersection_types
        });
        return INVALID;
      }
      if (isDirty(parsedLeft) || isDirty(parsedRight)) {
        status.dirty();
      }
      return { status: status.value, value: merged.data };
    };
    if (ctx.common.async) {
      return Promise.all([
        this._def.left._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        }),
        this._def.right._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        })
      ]).then(([left, right]) => handleParsed(left, right));
    } else {
      return handleParsed(this._def.left._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }), this._def.right._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }));
    }
  }
};
ZodIntersection.create = (left, right, params) => {
  return new ZodIntersection({
    left,
    right,
    typeName: ZodFirstPartyTypeKind.ZodIntersection,
    ...processCreateParams(params)
  });
};
var ZodTuple = class _ZodTuple extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (ctx.data.length < this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_small,
        minimum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      return INVALID;
    }
    const rest = this._def.rest;
    if (!rest && ctx.data.length > this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_big,
        maximum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      status.dirty();
    }
    const items = [...ctx.data].map((item, itemIndex) => {
      const schema = this._def.items[itemIndex] || this._def.rest;
      if (!schema)
        return null;
      return schema._parse(new ParseInputLazyPath(ctx, item, ctx.path, itemIndex));
    }).filter((x) => !!x);
    if (ctx.common.async) {
      return Promise.all(items).then((results) => {
        return ParseStatus.mergeArray(status, results);
      });
    } else {
      return ParseStatus.mergeArray(status, items);
    }
  }
  get items() {
    return this._def.items;
  }
  rest(rest) {
    return new _ZodTuple({
      ...this._def,
      rest
    });
  }
};
ZodTuple.create = (schemas, params) => {
  if (!Array.isArray(schemas)) {
    throw new Error("You must pass an array of schemas to z.tuple([ ... ])");
  }
  return new ZodTuple({
    items: schemas,
    typeName: ZodFirstPartyTypeKind.ZodTuple,
    rest: null,
    ...processCreateParams(params)
  });
};
var ZodRecord = class _ZodRecord extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const pairs = [];
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    for (const key in ctx.data) {
      pairs.push({
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, key)),
        value: valueType._parse(new ParseInputLazyPath(ctx, ctx.data[key], ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (ctx.common.async) {
      return ParseStatus.mergeObjectAsync(status, pairs);
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get element() {
    return this._def.valueType;
  }
  static create(first, second, third) {
    if (second instanceof ZodType) {
      return new _ZodRecord({
        keyType: first,
        valueType: second,
        typeName: ZodFirstPartyTypeKind.ZodRecord,
        ...processCreateParams(third)
      });
    }
    return new _ZodRecord({
      keyType: ZodString.create(),
      valueType: first,
      typeName: ZodFirstPartyTypeKind.ZodRecord,
      ...processCreateParams(second)
    });
  }
};
var ZodMap = class extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.map) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.map,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    const pairs = [...ctx.data.entries()].map(([key, value], index) => {
      return {
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, [index, "key"])),
        value: valueType._parse(new ParseInputLazyPath(ctx, value, ctx.path, [index, "value"]))
      };
    });
    if (ctx.common.async) {
      const finalMap = /* @__PURE__ */ new Map();
      return Promise.resolve().then(async () => {
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          if (key.status === "aborted" || value.status === "aborted") {
            return INVALID;
          }
          if (key.status === "dirty" || value.status === "dirty") {
            status.dirty();
          }
          finalMap.set(key.value, value.value);
        }
        return { status: status.value, value: finalMap };
      });
    } else {
      const finalMap = /* @__PURE__ */ new Map();
      for (const pair of pairs) {
        const key = pair.key;
        const value = pair.value;
        if (key.status === "aborted" || value.status === "aborted") {
          return INVALID;
        }
        if (key.status === "dirty" || value.status === "dirty") {
          status.dirty();
        }
        finalMap.set(key.value, value.value);
      }
      return { status: status.value, value: finalMap };
    }
  }
};
ZodMap.create = (keyType, valueType, params) => {
  return new ZodMap({
    valueType,
    keyType,
    typeName: ZodFirstPartyTypeKind.ZodMap,
    ...processCreateParams(params)
  });
};
var ZodSet = class _ZodSet extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.set) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.set,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const def = this._def;
    if (def.minSize !== null) {
      if (ctx.data.size < def.minSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.minSize.message
        });
        status.dirty();
      }
    }
    if (def.maxSize !== null) {
      if (ctx.data.size > def.maxSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.maxSize.message
        });
        status.dirty();
      }
    }
    const valueType = this._def.valueType;
    function finalizeSet(elements2) {
      const parsedSet = /* @__PURE__ */ new Set();
      for (const element of elements2) {
        if (element.status === "aborted")
          return INVALID;
        if (element.status === "dirty")
          status.dirty();
        parsedSet.add(element.value);
      }
      return { status: status.value, value: parsedSet };
    }
    const elements = [...ctx.data.values()].map((item, i) => valueType._parse(new ParseInputLazyPath(ctx, item, ctx.path, i)));
    if (ctx.common.async) {
      return Promise.all(elements).then((elements2) => finalizeSet(elements2));
    } else {
      return finalizeSet(elements);
    }
  }
  min(minSize, message) {
    return new _ZodSet({
      ...this._def,
      minSize: { value: minSize, message: errorUtil.toString(message) }
    });
  }
  max(maxSize, message) {
    return new _ZodSet({
      ...this._def,
      maxSize: { value: maxSize, message: errorUtil.toString(message) }
    });
  }
  size(size, message) {
    return this.min(size, message).max(size, message);
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodSet.create = (valueType, params) => {
  return new ZodSet({
    valueType,
    minSize: null,
    maxSize: null,
    typeName: ZodFirstPartyTypeKind.ZodSet,
    ...processCreateParams(params)
  });
};
var ZodFunction = class _ZodFunction extends ZodType {
  constructor() {
    super(...arguments);
    this.validate = this.implement;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.function) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.function,
        received: ctx.parsedType
      });
      return INVALID;
    }
    function makeArgsIssue(args, error) {
      return makeIssue({
        data: args,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_arguments,
          argumentsError: error
        }
      });
    }
    function makeReturnsIssue(returns, error) {
      return makeIssue({
        data: returns,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_return_type,
          returnTypeError: error
        }
      });
    }
    const params = { errorMap: ctx.common.contextualErrorMap };
    const fn = ctx.data;
    if (this._def.returns instanceof ZodPromise) {
      const me = this;
      return OK(async function(...args) {
        const error = new ZodError([]);
        const parsedArgs = await me._def.args.parseAsync(args, params).catch((e) => {
          error.addIssue(makeArgsIssue(args, e));
          throw error;
        });
        const result = await Reflect.apply(fn, this, parsedArgs);
        const parsedReturns = await me._def.returns._def.type.parseAsync(result, params).catch((e) => {
          error.addIssue(makeReturnsIssue(result, e));
          throw error;
        });
        return parsedReturns;
      });
    } else {
      const me = this;
      return OK(function(...args) {
        const parsedArgs = me._def.args.safeParse(args, params);
        if (!parsedArgs.success) {
          throw new ZodError([makeArgsIssue(args, parsedArgs.error)]);
        }
        const result = Reflect.apply(fn, this, parsedArgs.data);
        const parsedReturns = me._def.returns.safeParse(result, params);
        if (!parsedReturns.success) {
          throw new ZodError([makeReturnsIssue(result, parsedReturns.error)]);
        }
        return parsedReturns.data;
      });
    }
  }
  parameters() {
    return this._def.args;
  }
  returnType() {
    return this._def.returns;
  }
  args(...items) {
    return new _ZodFunction({
      ...this._def,
      args: ZodTuple.create(items).rest(ZodUnknown.create())
    });
  }
  returns(returnType) {
    return new _ZodFunction({
      ...this._def,
      returns: returnType
    });
  }
  implement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  strictImplement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  static create(args, returns, params) {
    return new _ZodFunction({
      args: args ? args : ZodTuple.create([]).rest(ZodUnknown.create()),
      returns: returns || ZodUnknown.create(),
      typeName: ZodFirstPartyTypeKind.ZodFunction,
      ...processCreateParams(params)
    });
  }
};
var ZodLazy = class extends ZodType {
  get schema() {
    return this._def.getter();
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const lazySchema = this._def.getter();
    return lazySchema._parse({ data: ctx.data, path: ctx.path, parent: ctx });
  }
};
ZodLazy.create = (getter, params) => {
  return new ZodLazy({
    getter,
    typeName: ZodFirstPartyTypeKind.ZodLazy,
    ...processCreateParams(params)
  });
};
var ZodLiteral = class extends ZodType {
  _parse(input) {
    if (input.data !== this._def.value) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_literal,
        expected: this._def.value
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
  get value() {
    return this._def.value;
  }
};
ZodLiteral.create = (value, params) => {
  return new ZodLiteral({
    value,
    typeName: ZodFirstPartyTypeKind.ZodLiteral,
    ...processCreateParams(params)
  });
};
function createZodEnum(values, params) {
  return new ZodEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodEnum,
    ...processCreateParams(params)
  });
}
var ZodEnum = class _ZodEnum extends ZodType {
  _parse(input) {
    if (typeof input.data !== "string") {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(this._def.values);
    }
    if (!this._cache.has(input.data)) {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get options() {
    return this._def.values;
  }
  get enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Values() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  extract(values, newDef = this._def) {
    return _ZodEnum.create(values, {
      ...this._def,
      ...newDef
    });
  }
  exclude(values, newDef = this._def) {
    return _ZodEnum.create(this.options.filter((opt) => !values.includes(opt)), {
      ...this._def,
      ...newDef
    });
  }
};
ZodEnum.create = createZodEnum;
var ZodNativeEnum = class extends ZodType {
  _parse(input) {
    const nativeEnumValues = util.getValidEnumValues(this._def.values);
    const ctx = this._getOrReturnCtx(input);
    if (ctx.parsedType !== ZodParsedType.string && ctx.parsedType !== ZodParsedType.number) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(util.getValidEnumValues(this._def.values));
    }
    if (!this._cache.has(input.data)) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get enum() {
    return this._def.values;
  }
};
ZodNativeEnum.create = (values, params) => {
  return new ZodNativeEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodNativeEnum,
    ...processCreateParams(params)
  });
};
var ZodPromise = class extends ZodType {
  unwrap() {
    return this._def.type;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.promise && ctx.common.async === false) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.promise,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const promisified = ctx.parsedType === ZodParsedType.promise ? ctx.data : Promise.resolve(ctx.data);
    return OK(promisified.then((data) => {
      return this._def.type.parseAsync(data, {
        path: ctx.path,
        errorMap: ctx.common.contextualErrorMap
      });
    }));
  }
};
ZodPromise.create = (schema, params) => {
  return new ZodPromise({
    type: schema,
    typeName: ZodFirstPartyTypeKind.ZodPromise,
    ...processCreateParams(params)
  });
};
var ZodEffects = class extends ZodType {
  innerType() {
    return this._def.schema;
  }
  sourceType() {
    return this._def.schema._def.typeName === ZodFirstPartyTypeKind.ZodEffects ? this._def.schema.sourceType() : this._def.schema;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const effect = this._def.effect || null;
    const checkCtx = {
      addIssue: (arg) => {
        addIssueToContext(ctx, arg);
        if (arg.fatal) {
          status.abort();
        } else {
          status.dirty();
        }
      },
      get path() {
        return ctx.path;
      }
    };
    checkCtx.addIssue = checkCtx.addIssue.bind(checkCtx);
    if (effect.type === "preprocess") {
      const processed = effect.transform(ctx.data, checkCtx);
      if (ctx.common.async) {
        return Promise.resolve(processed).then(async (processed2) => {
          if (status.value === "aborted")
            return INVALID;
          const result = await this._def.schema._parseAsync({
            data: processed2,
            path: ctx.path,
            parent: ctx
          });
          if (result.status === "aborted")
            return INVALID;
          if (result.status === "dirty")
            return DIRTY(result.value);
          if (status.value === "dirty")
            return DIRTY(result.value);
          return result;
        });
      } else {
        if (status.value === "aborted")
          return INVALID;
        const result = this._def.schema._parseSync({
          data: processed,
          path: ctx.path,
          parent: ctx
        });
        if (result.status === "aborted")
          return INVALID;
        if (result.status === "dirty")
          return DIRTY(result.value);
        if (status.value === "dirty")
          return DIRTY(result.value);
        return result;
      }
    }
    if (effect.type === "refinement") {
      const executeRefinement = (acc) => {
        const result = effect.refinement(acc, checkCtx);
        if (ctx.common.async) {
          return Promise.resolve(result);
        }
        if (result instanceof Promise) {
          throw new Error("Async refinement encountered during synchronous parse operation. Use .parseAsync instead.");
        }
        return acc;
      };
      if (ctx.common.async === false) {
        const inner = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inner.status === "aborted")
          return INVALID;
        if (inner.status === "dirty")
          status.dirty();
        executeRefinement(inner.value);
        return { status: status.value, value: inner.value };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((inner) => {
          if (inner.status === "aborted")
            return INVALID;
          if (inner.status === "dirty")
            status.dirty();
          return executeRefinement(inner.value).then(() => {
            return { status: status.value, value: inner.value };
          });
        });
      }
    }
    if (effect.type === "transform") {
      if (ctx.common.async === false) {
        const base = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (!isValid(base))
          return INVALID;
        const result = effect.transform(base.value, checkCtx);
        if (result instanceof Promise) {
          throw new Error(`Asynchronous transform encountered during synchronous parse operation. Use .parseAsync instead.`);
        }
        return { status: status.value, value: result };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((base) => {
          if (!isValid(base))
            return INVALID;
          return Promise.resolve(effect.transform(base.value, checkCtx)).then((result) => ({
            status: status.value,
            value: result
          }));
        });
      }
    }
    util.assertNever(effect);
  }
};
ZodEffects.create = (schema, effect, params) => {
  return new ZodEffects({
    schema,
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    effect,
    ...processCreateParams(params)
  });
};
ZodEffects.createWithPreprocess = (preprocess, schema, params) => {
  return new ZodEffects({
    schema,
    effect: { type: "preprocess", transform: preprocess },
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    ...processCreateParams(params)
  });
};
var ZodOptional = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.undefined) {
      return OK(void 0);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodOptional.create = (type, params) => {
  return new ZodOptional({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodOptional,
    ...processCreateParams(params)
  });
};
var ZodNullable = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.null) {
      return OK(null);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodNullable.create = (type, params) => {
  return new ZodNullable({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodNullable,
    ...processCreateParams(params)
  });
};
var ZodDefault = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    let data = ctx.data;
    if (ctx.parsedType === ZodParsedType.undefined) {
      data = this._def.defaultValue();
    }
    return this._def.innerType._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  removeDefault() {
    return this._def.innerType;
  }
};
ZodDefault.create = (type, params) => {
  return new ZodDefault({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodDefault,
    defaultValue: typeof params.default === "function" ? params.default : () => params.default,
    ...processCreateParams(params)
  });
};
var ZodCatch = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const newCtx = {
      ...ctx,
      common: {
        ...ctx.common,
        issues: []
      }
    };
    const result = this._def.innerType._parse({
      data: newCtx.data,
      path: newCtx.path,
      parent: {
        ...newCtx
      }
    });
    if (isAsync(result)) {
      return result.then((result2) => {
        return {
          status: "valid",
          value: result2.status === "valid" ? result2.value : this._def.catchValue({
            get error() {
              return new ZodError(newCtx.common.issues);
            },
            input: newCtx.data
          })
        };
      });
    } else {
      return {
        status: "valid",
        value: result.status === "valid" ? result.value : this._def.catchValue({
          get error() {
            return new ZodError(newCtx.common.issues);
          },
          input: newCtx.data
        })
      };
    }
  }
  removeCatch() {
    return this._def.innerType;
  }
};
ZodCatch.create = (type, params) => {
  return new ZodCatch({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodCatch,
    catchValue: typeof params.catch === "function" ? params.catch : () => params.catch,
    ...processCreateParams(params)
  });
};
var ZodNaN = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.nan) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.nan,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
};
ZodNaN.create = (params) => {
  return new ZodNaN({
    typeName: ZodFirstPartyTypeKind.ZodNaN,
    ...processCreateParams(params)
  });
};
var BRAND = /* @__PURE__ */ Symbol("zod_brand");
var ZodBranded = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const data = ctx.data;
    return this._def.type._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  unwrap() {
    return this._def.type;
  }
};
var ZodPipeline = class _ZodPipeline extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.common.async) {
      const handleAsync = async () => {
        const inResult = await this._def.in._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inResult.status === "aborted")
          return INVALID;
        if (inResult.status === "dirty") {
          status.dirty();
          return DIRTY(inResult.value);
        } else {
          return this._def.out._parseAsync({
            data: inResult.value,
            path: ctx.path,
            parent: ctx
          });
        }
      };
      return handleAsync();
    } else {
      const inResult = this._def.in._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
      if (inResult.status === "aborted")
        return INVALID;
      if (inResult.status === "dirty") {
        status.dirty();
        return {
          status: "dirty",
          value: inResult.value
        };
      } else {
        return this._def.out._parseSync({
          data: inResult.value,
          path: ctx.path,
          parent: ctx
        });
      }
    }
  }
  static create(a, b) {
    return new _ZodPipeline({
      in: a,
      out: b,
      typeName: ZodFirstPartyTypeKind.ZodPipeline
    });
  }
};
var ZodReadonly = class extends ZodType {
  _parse(input) {
    const result = this._def.innerType._parse(input);
    const freeze = (data) => {
      if (isValid(data)) {
        data.value = Object.freeze(data.value);
      }
      return data;
    };
    return isAsync(result) ? result.then((data) => freeze(data)) : freeze(result);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodReadonly.create = (type, params) => {
  return new ZodReadonly({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodReadonly,
    ...processCreateParams(params)
  });
};
function cleanParams(params, data) {
  const p = typeof params === "function" ? params(data) : typeof params === "string" ? { message: params } : params;
  const p2 = typeof p === "string" ? { message: p } : p;
  return p2;
}
function custom(check, _params = {}, fatal) {
  if (check)
    return ZodAny.create().superRefine((data, ctx) => {
      const r = check(data);
      if (r instanceof Promise) {
        return r.then((r2) => {
          if (!r2) {
            const params = cleanParams(_params, data);
            const _fatal = params.fatal ?? fatal ?? true;
            ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
          }
        });
      }
      if (!r) {
        const params = cleanParams(_params, data);
        const _fatal = params.fatal ?? fatal ?? true;
        ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
      }
      return;
    });
  return ZodAny.create();
}
var late = {
  object: ZodObject.lazycreate
};
var ZodFirstPartyTypeKind;
(function(ZodFirstPartyTypeKind2) {
  ZodFirstPartyTypeKind2["ZodString"] = "ZodString";
  ZodFirstPartyTypeKind2["ZodNumber"] = "ZodNumber";
  ZodFirstPartyTypeKind2["ZodNaN"] = "ZodNaN";
  ZodFirstPartyTypeKind2["ZodBigInt"] = "ZodBigInt";
  ZodFirstPartyTypeKind2["ZodBoolean"] = "ZodBoolean";
  ZodFirstPartyTypeKind2["ZodDate"] = "ZodDate";
  ZodFirstPartyTypeKind2["ZodSymbol"] = "ZodSymbol";
  ZodFirstPartyTypeKind2["ZodUndefined"] = "ZodUndefined";
  ZodFirstPartyTypeKind2["ZodNull"] = "ZodNull";
  ZodFirstPartyTypeKind2["ZodAny"] = "ZodAny";
  ZodFirstPartyTypeKind2["ZodUnknown"] = "ZodUnknown";
  ZodFirstPartyTypeKind2["ZodNever"] = "ZodNever";
  ZodFirstPartyTypeKind2["ZodVoid"] = "ZodVoid";
  ZodFirstPartyTypeKind2["ZodArray"] = "ZodArray";
  ZodFirstPartyTypeKind2["ZodObject"] = "ZodObject";
  ZodFirstPartyTypeKind2["ZodUnion"] = "ZodUnion";
  ZodFirstPartyTypeKind2["ZodDiscriminatedUnion"] = "ZodDiscriminatedUnion";
  ZodFirstPartyTypeKind2["ZodIntersection"] = "ZodIntersection";
  ZodFirstPartyTypeKind2["ZodTuple"] = "ZodTuple";
  ZodFirstPartyTypeKind2["ZodRecord"] = "ZodRecord";
  ZodFirstPartyTypeKind2["ZodMap"] = "ZodMap";
  ZodFirstPartyTypeKind2["ZodSet"] = "ZodSet";
  ZodFirstPartyTypeKind2["ZodFunction"] = "ZodFunction";
  ZodFirstPartyTypeKind2["ZodLazy"] = "ZodLazy";
  ZodFirstPartyTypeKind2["ZodLiteral"] = "ZodLiteral";
  ZodFirstPartyTypeKind2["ZodEnum"] = "ZodEnum";
  ZodFirstPartyTypeKind2["ZodEffects"] = "ZodEffects";
  ZodFirstPartyTypeKind2["ZodNativeEnum"] = "ZodNativeEnum";
  ZodFirstPartyTypeKind2["ZodOptional"] = "ZodOptional";
  ZodFirstPartyTypeKind2["ZodNullable"] = "ZodNullable";
  ZodFirstPartyTypeKind2["ZodDefault"] = "ZodDefault";
  ZodFirstPartyTypeKind2["ZodCatch"] = "ZodCatch";
  ZodFirstPartyTypeKind2["ZodPromise"] = "ZodPromise";
  ZodFirstPartyTypeKind2["ZodBranded"] = "ZodBranded";
  ZodFirstPartyTypeKind2["ZodPipeline"] = "ZodPipeline";
  ZodFirstPartyTypeKind2["ZodReadonly"] = "ZodReadonly";
})(ZodFirstPartyTypeKind || (ZodFirstPartyTypeKind = {}));
var instanceOfType = (cls, params = {
  message: `Input not instance of ${cls.name}`
}) => custom((data) => data instanceof cls, params);
var stringType = ZodString.create;
var numberType = ZodNumber.create;
var nanType = ZodNaN.create;
var bigIntType = ZodBigInt.create;
var booleanType = ZodBoolean.create;
var dateType = ZodDate.create;
var symbolType = ZodSymbol.create;
var undefinedType = ZodUndefined.create;
var nullType = ZodNull.create;
var anyType = ZodAny.create;
var unknownType = ZodUnknown.create;
var neverType = ZodNever.create;
var voidType = ZodVoid.create;
var arrayType = ZodArray.create;
var objectType = ZodObject.create;
var strictObjectType = ZodObject.strictCreate;
var unionType = ZodUnion.create;
var discriminatedUnionType = ZodDiscriminatedUnion.create;
var intersectionType = ZodIntersection.create;
var tupleType = ZodTuple.create;
var recordType = ZodRecord.create;
var mapType = ZodMap.create;
var setType = ZodSet.create;
var functionType = ZodFunction.create;
var lazyType = ZodLazy.create;
var literalType = ZodLiteral.create;
var enumType = ZodEnum.create;
var nativeEnumType = ZodNativeEnum.create;
var promiseType = ZodPromise.create;
var effectsType = ZodEffects.create;
var optionalType = ZodOptional.create;
var nullableType = ZodNullable.create;
var preprocessType = ZodEffects.createWithPreprocess;
var pipelineType = ZodPipeline.create;
var ostring = () => stringType().optional();
var onumber = () => numberType().optional();
var oboolean = () => booleanType().optional();
var coerce = {
  string: ((arg) => ZodString.create({ ...arg, coerce: true })),
  number: ((arg) => ZodNumber.create({ ...arg, coerce: true })),
  boolean: ((arg) => ZodBoolean.create({
    ...arg,
    coerce: true
  })),
  bigint: ((arg) => ZodBigInt.create({ ...arg, coerce: true })),
  date: ((arg) => ZodDate.create({ ...arg, coerce: true }))
};
var NEVER = INVALID;

// src/core/schema.ts
var NumExprSchema = external_exports.union([external_exports.number(), external_exports.string().min(1)]);
var IntExprSchema = external_exports.union([external_exports.number().int(), external_exports.string().min(1)]);
var Vec3Schema = external_exports.tuple([external_exports.number().int(), external_exports.number().int(), external_exports.number().int()]);
var Vec3ExprSchema = external_exports.tuple([IntExprSchema, IntExprSchema, IntExprSchema]);
var HorizontalDirSchema = external_exports.enum(["north", "south", "east", "west"]);
var Dir6Schema = external_exports.enum(["north", "south", "east", "west", "up", "down"]);
var AxisSchema = external_exports.enum(["x", "y", "z"]);
var RotationSchema = external_exports.union([external_exports.literal(0), external_exports.literal(90), external_exports.literal(180), external_exports.literal(270)]);
var MirrorAxisSchema = external_exports.enum(["none", "x", "z"]);
var BlockMaskSchema = external_exports.union([
  external_exports.enum(["replace_all", "only_air", "only_solid"]),
  external_exports.object({
    only: external_exports.array(external_exports.string().min(1)).min(1).optional(),
    except: external_exports.array(external_exports.string().min(1)).min(1).optional()
  }).refine((v) => Boolean(v.only || v.except), {
    message: 'Block mask object must specify at least "only" or "except"'
  })
]);
var BlockSpecSchema = external_exports.union([
  external_exports.string().min(1),
  external_exports.array(
    external_exports.object({
      block: external_exports.string().min(1),
      weight: external_exports.number().positive()
    })
  ).min(1)
]);
var BaseOpFields = {
  mask: BlockMaskSchema.optional(),
  seed: external_exports.number().int().optional()
};
var SetOpSchema = external_exports.object({
  op: external_exports.literal("set"),
  pos: Vec3ExprSchema,
  block: BlockSpecSchema,
  ...BaseOpFields
});
var PointsOpSchema = external_exports.object({
  op: external_exports.literal("points"),
  entries: external_exports.array(external_exports.tuple([IntExprSchema, IntExprSchema, IntExprSchema, BlockSpecSchema])),
  ...BaseOpFields
});
var BoxOpSchema = external_exports.object({
  op: external_exports.literal("box"),
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  block: BlockSpecSchema,
  mode: external_exports.enum(["solid", "hollow", "walls", "frame"]).default("solid"),
  wallThickness: external_exports.number().int().min(1).default(1),
  ...BaseOpFields
});
var PlaneOpSchema = external_exports.object({
  op: external_exports.literal("plane"),
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  block: BlockSpecSchema,
  ...BaseOpFields
});
var LineOpSchema = external_exports.object({
  op: external_exports.literal("line"),
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  block: BlockSpecSchema,
  radius: external_exports.number().min(0).default(0),
  ...BaseOpFields
});
var CylinderOpSchema = external_exports.object({
  op: external_exports.literal("cylinder"),
  center: Vec3ExprSchema,
  radius: external_exports.union([external_exports.number().positive(), external_exports.tuple([external_exports.number().positive(), external_exports.number().positive()])]),
  height: IntExprSchema,
  axis: AxisSchema.default("y"),
  hollow: external_exports.boolean().default(false),
  thickness: external_exports.number().min(0.5).default(1),
  block: BlockSpecSchema,
  ...BaseOpFields
});
var SphereOrDomeOpSchema = external_exports.object({
  op: external_exports.enum(["sphere", "dome"]),
  center: Vec3ExprSchema,
  radius: external_exports.union([
    external_exports.number().positive(),
    external_exports.tuple([external_exports.number().positive(), external_exports.number().positive(), external_exports.number().positive()])
  ]),
  hollow: external_exports.boolean().default(false),
  thickness: external_exports.number().min(0.5).default(1.2),
  hemisphere: external_exports.enum(["full", "top", "bottom"]).optional(),
  block: BlockSpecSchema,
  ...BaseOpFields
});
var ConeOrPyramidOpSchema = external_exports.object({
  op: external_exports.enum(["cone", "pyramid"]),
  baseCenter: Vec3ExprSchema,
  radius: external_exports.number().positive(),
  height: IntExprSchema,
  hollow: external_exports.boolean().default(false),
  curve: external_exports.number().positive().default(1),
  block: BlockSpecSchema,
  ...BaseOpFields
});
var BezierTubeOpSchema = external_exports.object({
  op: external_exports.literal("bezier_tube"),
  points: external_exports.array(Vec3ExprSchema).min(2),
  radiusStart: external_exports.number().min(0).default(1),
  radiusEnd: external_exports.number().min(0).default(0.5),
  block: BlockSpecSchema,
  ...BaseOpFields
});
var GableRoofOpSchema = external_exports.object({
  op: external_exports.literal("gable_roof"),
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  ridgeAxis: external_exports.enum(["x", "z"]),
  pitch: external_exports.enum(["normal", "steep", "shallow"]).default("normal"),
  overhang: external_exports.number().int().min(0).max(3).default(1),
  stairsBlock: BlockSpecSchema,
  slabBlock: BlockSpecSchema,
  gableWallBlock: BlockSpecSchema.optional(),
  soffitTrimBlock: BlockSpecSchema.optional(),
  backingBlock: BlockSpecSchema.optional(),
  openGables: external_exports.array(HorizontalDirSchema).optional(),
  watertight: external_exports.boolean().optional(),
  ...BaseOpFields
});
var HipRoofOpSchema = external_exports.object({
  op: external_exports.literal("hip_roof"),
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  overhang: external_exports.number().int().min(0).max(3).default(1),
  stairsBlock: BlockSpecSchema,
  slabBlock: BlockSpecSchema,
  backingBlock: BlockSpecSchema.optional(),
  watertight: external_exports.boolean().optional(),
  ...BaseOpFields
});
var CompoundRoofSectionSchema = external_exports.object({
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  style: external_exports.enum(["gable", "hip"]).default("gable"),
  ridgeAxis: external_exports.enum(["x", "z"]).optional(),
  pitch: external_exports.enum(["normal", "steep", "shallow"]).default("normal"),
  overhang: external_exports.number().int().min(0).max(3).default(1),
  openGables: external_exports.array(HorizontalDirSchema).optional()
});
var CompoundRoofOpSchema = external_exports.object({
  op: external_exports.literal("compound_roof"),
  sections: external_exports.array(CompoundRoofSectionSchema).min(1),
  stairsBlock: BlockSpecSchema,
  slabBlock: BlockSpecSchema,
  gableWallBlock: BlockSpecSchema.optional(),
  backingBlock: BlockSpecSchema.optional(),
  soffitTrimBlock: BlockSpecSchema.optional(),
  ...BaseOpFields
});
var ArchOpSchema = external_exports.object({
  op: external_exports.literal("arch"),
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  style: external_exports.enum(["round", "pointed_gothic", "segmental"]).default("round"),
  block: BlockSpecSchema,
  trimStairs: BlockSpecSchema.optional(),
  carveInterior: external_exports.boolean().default(true),
  ...BaseOpFields
});
var StairsRunOpSchema = external_exports.object({
  op: external_exports.literal("stairs_run"),
  from: Vec3ExprSchema,
  direction: HorizontalDirSchema,
  steps: IntExprSchema,
  width: external_exports.number().int().min(1).default(1),
  stairsBlock: BlockSpecSchema,
  supportBlock: BlockSpecSchema.optional(),
  headroomClear: external_exports.number().int().min(0).default(3),
  landingStart: external_exports.number().int().min(0).max(3).optional(),
  landingEnd: external_exports.number().int().min(0).max(3).optional(),
  railingBlock: BlockSpecSchema.optional(),
  protectClearance: external_exports.boolean().optional(),
  ...BaseOpFields
});
var SpiralStairsOpSchema = external_exports.object({
  op: external_exports.literal("spiral_stairs"),
  center: Vec3ExprSchema,
  height: IntExprSchema,
  radius: external_exports.number().int().min(2).max(8).default(2),
  clockwise: external_exports.boolean().default(true),
  stepsPerTurn: external_exports.number().int().min(6).max(16).optional(),
  floors: external_exports.array(external_exports.number().int()).optional(),
  exitDirs: external_exports.array(HorizontalDirSchema).optional(),
  railingBlock: BlockSpecSchema.optional(),
  protectClearance: external_exports.boolean().optional(),
  startAngle: external_exports.number().optional(),
  pillarBlock: BlockSpecSchema,
  stairsBlock: BlockSpecSchema,
  slabBlock: BlockSpecSchema.optional(),
  ...BaseOpFields
});
var DoorOpSchema = external_exports.object({
  op: external_exports.literal("door"),
  pos: Vec3ExprSchema,
  block: external_exports.string().min(1),
  facing: HorizontalDirSchema,
  hinge: external_exports.enum(["left", "right"]).default("left"),
  open: external_exports.boolean().default(false),
  lintelBlock: BlockSpecSchema.optional(),
  openHeader: external_exports.boolean().optional(),
  ...BaseOpFields
});
var BedOpSchema = external_exports.object({
  op: external_exports.literal("bed"),
  footPos: Vec3ExprSchema,
  facing: HorizontalDirSchema,
  color: external_exports.string().default("red"),
  ...BaseOpFields
});
var ItemStackSchema = external_exports.object({
  slot: external_exports.number().int().min(0).max(53).optional(),
  item: external_exports.string().min(1).optional(),
  id: external_exports.string().min(1).optional(),
  count: external_exports.number().int().min(1).max(64).default(1),
  customName: external_exports.string().min(1).optional()
}).refine((v) => Boolean(v.item || v.id), {
  message: 'Item stack must specify "item" (or legacy "id")'
}).transform(({ item, id, ...rest }) => ({
  ...rest,
  id: item ?? id
}));
var DoubleChestOpSchema = external_exports.object({
  op: external_exports.literal("double_chest"),
  leftPos: Vec3ExprSchema,
  facing: HorizontalDirSchema,
  trapped: external_exports.boolean().default(false),
  items: external_exports.array(ItemStackSchema).optional(),
  ...BaseOpFields
});
var SignOpSchema = external_exports.object({
  op: external_exports.literal("sign"),
  pos: Vec3ExprSchema,
  block: external_exports.string().default("oak_sign"),
  facing: HorizontalDirSchema.optional(),
  rotation: external_exports.number().int().min(0).max(15).optional(),
  lines: external_exports.array(external_exports.string()).max(4),
  ...BaseOpFields
});
var ContainerOpSchema = external_exports.object({
  op: external_exports.literal("container"),
  pos: Vec3ExprSchema,
  block: external_exports.string().min(1),
  facing: Dir6Schema.optional(),
  items: external_exports.array(ItemStackSchema),
  ...BaseOpFields
});
var RedstoneComponentOpSchema = external_exports.object({
  op: external_exports.literal("redstone_component"),
  kind: external_exports.enum([
    "repeater",
    "comparator",
    "observer",
    "piston",
    "sticky_piston",
    "dispenser",
    "dropper",
    "hopper",
    "crafter",
    "copper_bulb"
  ]),
  pos: Vec3ExprSchema,
  signalDir: HorizontalDirSchema.optional(),
  delay: external_exports.union([external_exports.literal(1), external_exports.literal(2), external_exports.literal(3), external_exports.literal(4)]).optional(),
  locked: external_exports.boolean().optional(),
  readsFrom: HorizontalDirSchema.optional(),
  mode: external_exports.enum(["compare", "subtract"]).optional(),
  watches: Dir6Schema.optional(),
  pushesTo: Dir6Schema.optional(),
  firesTo: Dir6Schema.optional(),
  outputsTo: external_exports.enum(["down", "north", "south", "east", "west"]).optional(),
  lit: external_exports.boolean().optional(),
  powered: external_exports.boolean().optional(),
  items: external_exports.array(ItemStackSchema).optional(),
  disabledSlots: external_exports.array(external_exports.number().int().min(0).max(8)).optional(),
  ...BaseOpFields
});
var RailTrackOpSchema = external_exports.object({
  op: external_exports.literal("rail_track"),
  path: external_exports.array(Vec3ExprSchema).min(1),
  poweredIndices: external_exports.array(external_exports.number().int().min(0)).optional(),
  detectorIndices: external_exports.array(external_exports.number().int().min(0)).optional(),
  activatorIndices: external_exports.array(external_exports.number().int().min(0)).optional(),
  supportBlock: BlockSpecSchema.optional(),
  ...BaseOpFields
});
var HopperChainOpSchema = external_exports.object({
  op: external_exports.literal("hopper_chain"),
  path: external_exports.array(Vec3ExprSchema).min(1),
  into: Vec3ExprSchema,
  ...BaseOpFields
});
var WaterStreamOpSchema = external_exports.object({
  op: external_exports.literal("water_stream"),
  source: Vec3ExprSchema,
  direction: HorizontalDirSchema,
  length: external_exports.number().int().min(1).max(8).default(8),
  channelBlock: BlockSpecSchema.optional(),
  ...BaseOpFields
});
var PlaceOpSchema = external_exports.object({
  op: external_exports.literal("place"),
  component: external_exports.string().min(1),
  at: Vec3ExprSchema,
  rotate: RotationSchema.default(0),
  mirror: MirrorAxisSchema.default("none"),
  ...BaseOpFields
});
var PolarRepeatOpSchema = external_exports.object({
  op: external_exports.literal("polar_repeat"),
  component: external_exports.string().min(1),
  center: Vec3ExprSchema,
  radius: external_exports.number().int().min(0),
  count: external_exports.union([external_exports.literal(4), external_exports.literal(8)]).default(4),
  baseRotate: RotationSchema.default(0),
  ...BaseOpFields
});
var MirrorOpSchema = external_exports.object({
  op: external_exports.literal("mirror"),
  box: external_exports.object({
    from: Vec3ExprSchema,
    to: Vec3ExprSchema
  }),
  axis: external_exports.enum(["x", "z"]),
  planeCoord: IntExprSchema,
  ...BaseOpFields
});
var ReplaceOpSchema = external_exports.object({
  op: external_exports.literal("replace"),
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  target: external_exports.union([external_exports.string().min(1), external_exports.array(external_exports.string().min(1)).min(1)]),
  with: BlockSpecSchema,
  chance: external_exports.number().min(0).max(1).default(1),
  ...BaseOpFields
});
var ScatterOpSchema = external_exports.object({
  op: external_exports.literal("scatter"),
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  onTopOf: external_exports.array(external_exports.string().min(1)).min(1),
  block: BlockSpecSchema,
  density: external_exports.number().min(0).max(1).default(0.25),
  ...BaseOpFields
});
var ClearanceOpSchema = external_exports.object({
  op: external_exports.literal("clearance"),
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  label: external_exports.string().default("reserved_airspace"),
  enforce: external_exports.enum(["block", "warn"]).default("block"),
  carve: external_exports.boolean().default(true),
  ...BaseOpFields
});
var LayersOpSchema = external_exports.object({
  op: external_exports.literal("layers"),
  at: Vec3ExprSchema,
  key: external_exports.record(external_exports.string().length(1), BlockSpecSchema),
  layers: external_exports.array(external_exports.array(external_exports.string())).min(1),
  rotate: RotationSchema.default(0),
  mirror: MirrorAxisSchema.default("none"),
  ...BaseOpFields
});
var ZoneAnchorSchema = external_exports.enum([
  "north_wall",
  "south_wall",
  "east_wall",
  "west_wall",
  "nw_corner",
  "ne_corner",
  "sw_corner",
  "se_corner",
  "center",
  "ceiling_center"
]);
var PlaceInZoneOpSchema = external_exports.object({
  op: external_exports.literal("place_in_zone"),
  zone: external_exports.string().min(1).optional(),
  component: external_exports.string().min(1),
  anchor: ZoneAnchorSchema,
  align: external_exports.enum(["start", "center", "end"]).default("center"),
  offsetAlong: IntExprSchema.default(0),
  inset: IntExprSchema.default(0),
  yOffset: IntExprSchema.default(0),
  front: HorizontalDirSchema.optional(),
  mirror: MirrorAxisSchema.default("none"),
  avoidOpenings: external_exports.boolean().default(true),
  avoidWindows: external_exports.boolean().default(true),
  allowFloating: external_exports.boolean().optional(),
  ...BaseOpFields
});
var RoomTrimOpSchema = external_exports.object({
  op: external_exports.literal("room_trim"),
  zone: external_exports.string().min(1).optional(),
  floorBorderBlock: BlockSpecSchema.optional(),
  baseboardBlock: BlockSpecSchema.optional(),
  wainscotBlock: BlockSpecSchema.optional(),
  wainscotHeight: external_exports.number().int().min(1).max(3).default(1),
  cornerPillarBlock: BlockSpecSchema.optional(),
  ceilingBeamBlock: BlockSpecSchema.optional(),
  beamAxis: external_exports.enum(["x", "z", "auto"]).default("auto"),
  beamSpacing: external_exports.number().int().min(2).max(8).default(3),
  corniceStairsBlock: BlockSpecSchema.optional(),
  skipOpenings: external_exports.boolean().default(true),
  skipWindows: external_exports.boolean().default(true),
  ...BaseOpFields
});
var RepeatOpSchema = external_exports.object({
  op: external_exports.literal("repeat"),
  count: Vec3ExprSchema,
  step: Vec3ExprSchema,
  component: external_exports.string().min(1).optional(),
  at: Vec3ExprSchema.optional(),
  rotate: RotationSchema.optional(),
  mirror: MirrorAxisSchema.optional(),
  template: external_exports.lazy(() => BuildOpSchema).optional(),
  ops: external_exports.array(external_exports.lazy(() => BuildOpSchema)).optional(),
  ...BaseOpFields
});
var InZoneOpSchema = external_exports.object({
  op: external_exports.literal("in_zone"),
  zone: external_exports.string().min(1),
  ops: external_exports.array(external_exports.lazy(() => BuildOpSchema)),
  clip: external_exports.enum(["none", "bounds", "interior"]).optional(),
  protectShell: external_exports.boolean().optional(),
  protectOpenings: external_exports.boolean().optional(),
  ...BaseOpFields
});
var BuildOpSchema = external_exports.discriminatedUnion("op", [
  SetOpSchema,
  PointsOpSchema,
  BoxOpSchema,
  PlaneOpSchema,
  LineOpSchema,
  CylinderOpSchema,
  SphereOrDomeOpSchema,
  ConeOrPyramidOpSchema,
  BezierTubeOpSchema,
  GableRoofOpSchema,
  HipRoofOpSchema,
  CompoundRoofOpSchema,
  ArchOpSchema,
  StairsRunOpSchema,
  SpiralStairsOpSchema,
  DoorOpSchema,
  BedOpSchema,
  DoubleChestOpSchema,
  SignOpSchema,
  ContainerOpSchema,
  RedstoneComponentOpSchema,
  RailTrackOpSchema,
  HopperChainOpSchema,
  WaterStreamOpSchema,
  PlaceOpSchema,
  RepeatOpSchema,
  InZoneOpSchema,
  PolarRepeatOpSchema,
  MirrorOpSchema,
  ReplaceOpSchema,
  ScatterOpSchema,
  ClearanceOpSchema,
  LayersOpSchema,
  PlaceInZoneOpSchema,
  RoomTrimOpSchema
]);
var OPENING_KIND_SYNONYMS = {
  arch: "archway",
  archway: "archway",
  passage: "archway",
  opening: "archway",
  corridor: "archway",
  tunnel: "archway",
  portal: "archway",
  door: "door",
  doorway: "door",
  gate: "door",
  entrance: "door",
  exit: "door",
  trapdoor: "door",
  hatch: "door",
  stair_entry: "stair_entry",
  stairway: "stair_entry",
  stairs: "stair_entry",
  stair: "stair_entry",
  staircase: "stair_entry",
  ladder: "stair_entry",
  stair_exit: "stair_exit",
  landing: "stair_exit",
  stair_top: "stair_exit",
  window: "window",
  balcony: "window"
};
var ZONE_KIND_SYNONYMS = {
  room: "room",
  chamber: "room",
  bedroom: "room",
  kitchen: "room",
  study: "room",
  library: "room",
  basement: "room",
  attic: "room",
  cellar: "room",
  storage: "room",
  workshop: "room",
  tower: "room",
  hall: "room",
  interior: "room",
  hallway: "hallway",
  corridor: "hallway",
  foyer: "hallway",
  entry: "hallway",
  entryway: "hallway",
  landing: "hallway",
  passage: "hallway",
  gallery: "hallway",
  stairwell: "stairwell",
  stairs: "stairwell",
  staircase: "stairwell",
  stairway: "stairwell",
  farm_bay: "farm_bay",
  farm: "farm_bay",
  redstone: "farm_bay",
  storage_bay: "farm_bay",
  machine: "farm_bay",
  exterior: "exterior",
  garden: "exterior",
  courtyard: "exterior",
  patio: "exterior",
  porch: "exterior",
  balcony: "exterior",
  terrace: "exterior",
  roof: "exterior",
  yard: "exterior"
};
function normalizeEnumAlias(val, table) {
  if (typeof val !== "string") return val;
  const key = val.trim().toLowerCase();
  return table[key] ?? val.trim();
}
var ZoneOpeningSchema = external_exports.object({
  id: external_exports.string().min(1).optional(),
  pos: Vec3ExprSchema,
  facing: HorizontalDirSchema.default("south"),
  width: external_exports.number().int().min(1).max(8).default(1),
  height: external_exports.number().int().min(2).max(8).default(2),
  kind: external_exports.preprocess(
    (v) => normalizeEnumAlias(v, OPENING_KIND_SYNONYMS),
    external_exports.enum(["door", "archway", "stair_entry", "stair_exit", "window"]).default("door")
  ),
  connectsTo: external_exports.string().min(1).optional(),
  connect: external_exports.string().min(1).optional()
}).transform(({ connect, connectsTo, ...rest }) => ({
  ...rest,
  ...connectsTo ?? connect ? { connectsTo: connectsTo ?? connect } : {}
}));
var ZoneDefSchema = external_exports.object({
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  kind: external_exports.preprocess(
    (v) => normalizeEnumAlias(v, ZONE_KIND_SYNONYMS),
    external_exports.enum(["room", "hallway", "stairwell", "farm_bay", "exterior"]).default("room")
  ),
  floorY: IntExprSchema.optional(),
  parent: external_exports.string().min(1).optional(),
  allowOverlap: external_exports.boolean().optional(),
  openings: external_exports.array(ZoneOpeningSchema).optional()
});
var ComponentDefSchema = external_exports.object({
  size: Vec3Schema.optional(),
  ops: external_exports.array(BuildOpSchema).optional(),
  key: external_exports.record(external_exports.string().length(1), BlockSpecSchema).optional(),
  layers: external_exports.array(external_exports.array(external_exports.string())).min(1).optional(),
  front: HorizontalDirSchema.default("south")
}).refine(
  (c) => Boolean(c.size) && Boolean(c.ops) || Boolean(c.key) && Boolean(c.layers),
  {
    message: "Component must specify either { size, ops } or { key, layers }"
  }
);
var BuildPassSchema = external_exports.object({
  id: external_exports.string().min(1),
  description: external_exports.string().default(""),
  ops: external_exports.array(BuildOpSchema)
});
var AreaBlueprintSchema = external_exports.object({
  version: external_exports.literal("1.0").default("1.0"),
  zone: external_exports.string().min(1),
  clip: external_exports.enum(["bounds", "interior"]).default("bounds"),
  protectShell: external_exports.boolean().default(true),
  protectOpenings: external_exports.boolean().default(true),
  vars: external_exports.record(external_exports.string(), external_exports.union([external_exports.number(), external_exports.string()])).default({}),
  palettes: external_exports.record(external_exports.string(), BlockSpecSchema).default({}),
  components: external_exports.record(external_exports.string(), ComponentDefSchema).default({}),
  passes: external_exports.array(BuildPassSchema).min(1)
});
var BlockEntityEntrySchema = external_exports.object({
  pos: Vec3ExprSchema,
  items: external_exports.array(ItemStackSchema).optional(),
  signLines: external_exports.array(external_exports.string()).max(4).optional(),
  signText: external_exports.array(external_exports.string()).max(4).optional(),
  spawnerMob: external_exports.string().min(1).optional(),
  crafterDisabledSlots: external_exports.array(external_exports.number().int().min(0).max(8)).optional(),
  lecternPage: external_exports.number().int().min(0).optional(),
  jukeboxRecord: external_exports.string().min(1).optional(),
  comparatorSignal: external_exports.number().int().min(0).max(15).optional()
}).transform(({ signText, signLines, ...rest }) => ({
  ...rest,
  ...signLines ?? signText ? { signLines: signLines ?? signText } : {}
}));
var SimMobTypeSchema = external_exports.enum([
  "zombie",
  "skeleton",
  "creeper",
  "spider",
  "witch",
  "enderman",
  "iron_golem",
  "villager",
  "chicken",
  "cow",
  "sheep",
  "pig",
  "slime",
  "zombified_piglin",
  "blaze",
  "wither_skeleton",
  "guardian",
  "drowned",
  "cat",
  "snow_golem",
  "endermite"
]);
var SimEntityTypeSchema = external_exports.union([
  SimMobTypeSchema,
  external_exports.enum(["minecart", "hopper_minecart", "chest_minecart", "tnt_minecart", "item"])
]);
var SimSpawnerSchema = external_exports.object({
  id: external_exports.string().min(1),
  type: external_exports.enum(["point", "zone", "dark_room", "villager_golem", "cage"]).default("point"),
  mob: external_exports.union([SimMobTypeSchema, external_exports.array(SimMobTypeSchema).min(1)]).default("zombie"),
  pos: Vec3ExprSchema.optional(),
  from: Vec3ExprSchema.optional(),
  to: Vec3ExprSchema.optional(),
  intervalTicks: external_exports.number().int().min(1).max(24e3).default(60),
  count: external_exports.number().int().min(1).max(16).default(1),
  maxNearby: external_exports.number().int().min(1).max(128).default(16),
  baby: external_exports.boolean().optional(),
  woolColor: external_exports.string().optional(),
  lightMax: external_exports.number().int().min(0).max(15).optional(),
  requireSolidFloor: external_exports.boolean().optional(),
  enabled: external_exports.boolean().default(true)
});
var SimInitialEntitySchema = external_exports.object({
  id: external_exports.string().min(1).optional(),
  type: SimEntityTypeSchema,
  pos: external_exports.tuple([NumExprSchema, NumExprSchema, NumExprSchema]),
  facing: HorizontalDirSchema.optional(),
  velocity: external_exports.tuple([external_exports.number(), external_exports.number(), external_exports.number()]).optional(),
  baby: external_exports.boolean().optional(),
  woolColor: external_exports.string().optional(),
  sheared: external_exports.boolean().optional(),
  sitting: external_exports.boolean().optional(),
  inMinecart: external_exports.boolean().optional(),
  nameTag: external_exports.string().optional(),
  slimeSize: external_exports.union([external_exports.literal(1), external_exports.literal(2), external_exports.literal(4)]).optional(),
  item: external_exports.string().min(1).optional(),
  count: external_exports.number().int().min(1).max(64).optional(),
  items: external_exports.array(ItemStackSchema).optional()
});
var SimTriggerSchema = external_exports.object({
  id: external_exports.string().min(1),
  label: external_exports.string().min(1),
  action: external_exports.enum(["pulse_button", "toggle_lever", "inject_items", "trigger_spawner", "grow_crops"]),
  pos: Vec3ExprSchema.optional(),
  items: external_exports.array(ItemStackSchema).optional(),
  spawnerId: external_exports.string().optional()
});
var SimulationConfigSchema = external_exports.object({
  enabled: external_exports.boolean().default(true),
  autoStart: external_exports.boolean().default(false),
  tickRate: external_exports.number().min(1).max(100).default(20),
  randomTickSpeed: external_exports.number().int().min(0).max(300).default(30),
  mobGriefing: external_exports.boolean().default(true),
  dayTime: external_exports.number().int().min(0).max(24e3).default(6e3),
  dimension: external_exports.enum(["overworld", "nether", "end"]).default("overworld"),
  maxEntities: external_exports.number().int().min(1).max(500).default(120),
  spawners: external_exports.array(SimSpawnerSchema).default([]),
  entities: external_exports.array(SimInitialEntitySchema).default([]),
  triggers: external_exports.array(SimTriggerSchema).default([])
});
var BuildBlueprintSchema = external_exports.object({
  version: external_exports.enum(["1.0", "1.1", "1.2"]).default("1.0"),
  meta: external_exports.object({
    name: external_exports.string().min(1),
    author: external_exports.string().default("MCBuild Architect"),
    description: external_exports.string().default(""),
    style: external_exports.string().default("custom"),
    mode: external_exports.enum(["aesthetic", "technical", "hybrid"]).default("aesthetic"),
    size: external_exports.tuple([
      external_exports.number().int().min(1).max(256),
      external_exports.number().int().min(1).max(256),
      external_exports.number().int().min(1).max(256)
    ]),
    front: HorizontalDirSchema.default("south"),
    mcDataVersion: external_exports.number().int().default(4189)
  }),
  vars: external_exports.record(external_exports.string(), external_exports.union([external_exports.number(), external_exports.string()])).default({}),
  zones: external_exports.record(external_exports.string(), ZoneDefSchema).default({}),
  areaFiles: external_exports.record(external_exports.string().min(1), external_exports.string().min(1)).optional(),
  palettes: external_exports.record(external_exports.string(), BlockSpecSchema).default({}),
  components: external_exports.record(external_exports.string(), ComponentDefSchema).default({}),
  passes: external_exports.array(BuildPassSchema).min(1),
  blockEntities: external_exports.array(BlockEntityEntrySchema).optional(),
  containers: external_exports.array(BlockEntityEntrySchema).optional(),
  simulation: SimulationConfigSchema.optional()
});
var BlueprintValidationError = class extends Error {
  issues;
  constructor(issues) {
    super(`Invalid .mcbuild.json blueprint:
${issues.map((i) => `  - ${i}`).join("\n")}`);
    this.name = "BlueprintValidationError";
    this.issues = issues;
  }
};
function parseBuildBlueprint(input) {
  const result = BuildBlueprintSchema.safeParse(input);
  if (!result.success) {
    const formatted = result.error.issues.map((iss) => {
      const pathStr = iss.path.length > 0 ? iss.path.join(".") : "<root>";
      return `[${pathStr}] ${iss.message}`;
    });
    throw new BlueprintValidationError(formatted);
  }
  return result.data;
}
function parseAreaBlueprint(input) {
  const result = AreaBlueprintSchema.safeParse(input);
  if (!result.success) {
    const formatted = result.error.issues.map((iss) => {
      const pathStr = iss.path.length > 0 ? iss.path.join(".") : "<root>";
      return `[${pathStr}] ${iss.message}`;
    });
    throw new BlueprintValidationError(formatted);
  }
  return result.data;
}

// src/core/expr.ts
var ALLOWED_FNS = /* @__PURE__ */ new Set(["floor", "ceil", "min", "max", "abs", "round"]);
function tokenize(expr) {
  const tokens = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (ch === " " || ch === "	" || ch === "\n" || ch === "\r") {
      i++;
      continue;
    }
    if (ch >= "0" && ch <= "9" || ch === "." && i + 1 < expr.length && expr[i + 1] >= "0" && expr[i + 1] <= "9") {
      let end = i;
      while (end < expr.length && (expr[end] >= "0" && expr[end] <= "9" || expr[end] === ".")) {
        end++;
      }
      const num = Number(expr.slice(i, end));
      if (!Number.isFinite(num)) {
        throw new Error(`Invalid number "${expr.slice(i, end)}" in expression "${expr}"`);
      }
      tokens.push({ kind: "num", value: num });
      i = end;
      continue;
    }
    if (ch === "$") {
      let end = i + 1;
      while (end < expr.length && /[a-zA-Z0-9_]/.test(expr[end])) {
        end++;
      }
      if (end === i + 1) {
        throw new Error(`Empty variable name "$" in expression "${expr}"`);
      }
      tokens.push({ kind: "var", name: expr.slice(i + 1, end) });
      i = end;
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let end = i + 1;
      while (end < expr.length && /[a-zA-Z0-9_]/.test(expr[end])) {
        end++;
      }
      const ident = expr.slice(i, end);
      if (ALLOWED_FNS.has(ident)) {
        tokens.push({
          kind: "fn",
          name: ident
        });
      } else {
        tokens.push({ kind: "var", name: ident });
      }
      i = end;
      continue;
    }
    if (ch === "+" || ch === "-" || ch === "*" || ch === "/" || ch === "%") {
      tokens.push({ kind: "op", value: ch });
      i++;
      continue;
    }
    if (ch === "(" || ch === ")") {
      tokens.push({ kind: "paren", value: ch });
      i++;
      continue;
    }
    if (ch === ",") {
      tokens.push({ kind: "comma" });
      i++;
      continue;
    }
    throw new Error(`Unexpected character "${ch}" in expression "${expr}"`);
  }
  return tokens;
}
var ExprParser = class {
  tokens;
  scope;
  raw;
  pos = 0;
  constructor(tokens, scope, raw) {
    this.tokens = tokens;
    this.scope = scope;
    this.raw = raw;
  }
  peek() {
    return this.tokens[this.pos];
  }
  consume() {
    return this.tokens[this.pos++];
  }
  parseAddSub() {
    let left = this.parseMulDiv();
    while (true) {
      const tok = this.peek();
      if (tok?.kind === "op" && (tok.value === "+" || tok.value === "-")) {
        this.consume();
        const right = this.parseMulDiv();
        left = tok.value === "+" ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }
  parseMulDiv() {
    let left = this.parseUnary();
    while (true) {
      const tok = this.peek();
      if (tok?.kind === "op" && (tok.value === "*" || tok.value === "/" || tok.value === "%")) {
        this.consume();
        const right = this.parseUnary();
        if ((tok.value === "/" || tok.value === "%") && right === 0) {
          throw new Error(`Division by zero in expression "${this.raw}"`);
        }
        if (tok.value === "*") left *= right;
        else if (tok.value === "/") left /= right;
        else left %= right;
      } else {
        break;
      }
    }
    return left;
  }
  parseUnary() {
    const tok = this.peek();
    if (tok?.kind === "op" && tok.value === "-") {
      this.consume();
      return -this.parseUnary();
    }
    if (tok?.kind === "op" && tok.value === "+") {
      this.consume();
      return this.parseUnary();
    }
    return this.parsePrimary();
  }
  parsePrimary() {
    const tok = this.peek();
    if (!tok) {
      throw new Error(`Unexpected end of expression "${this.raw}"`);
    }
    if (tok.kind === "num") {
      this.consume();
      return tok.value;
    }
    if (tok.kind === "var") {
      this.consume();
      if (tok.name in this.scope) {
        return this.scope[tok.name];
      }
      if (`$${tok.name}` in this.scope) {
        return this.scope[`$${tok.name}`];
      }
      const available = Object.keys(this.scope).map((k) => k.startsWith("$") ? k : `$${k}`);
      throw new Error(
        `Unknown variable "$${tok.name}" in expression "${this.raw}". Defined vars: [${available.join(", ")}]`
      );
    }
    if (tok.kind === "fn") {
      this.consume();
      const open = this.consume();
      if (open?.kind !== "paren" || open.value !== "(") {
        throw new Error(`Expected '(' after function "${tok.name}" in "${this.raw}"`);
      }
      const args = [];
      if (this.peek()?.kind !== "paren" || this.peek()?.value !== ")") {
        args.push(this.parseAddSub());
        while (this.peek()?.kind === "comma") {
          this.consume();
          args.push(this.parseAddSub());
        }
      }
      const close = this.consume();
      if (close?.kind !== "paren" || close.value !== ")") {
        throw new Error(`Expected ')' closing function "${tok.name}" in "${this.raw}"`);
      }
      if (args.length === 0) {
        throw new Error(`Function "${tok.name}()" requires at least 1 argument in "${this.raw}"`);
      }
      switch (tok.name) {
        case "floor":
          return Math.floor(args[0]);
        case "ceil":
          return Math.ceil(args[0]);
        case "round":
          return Math.round(args[0]);
        case "abs":
          return Math.abs(args[0]);
        case "min":
          return Math.min(...args);
        case "max":
          return Math.max(...args);
      }
    }
    if (tok.kind === "paren" && tok.value === "(") {
      this.consume();
      const val = this.parseAddSub();
      const close = this.consume();
      if (close?.kind !== "paren" || close.value !== ")") {
        throw new Error(`Missing closing ')' in expression "${this.raw}"`);
      }
      return val;
    }
    throw new Error(`Unexpected token in expression "${this.raw}"`);
  }
  parseComplete() {
    const result = this.parseAddSub();
    if (this.pos < this.tokens.length) {
      throw new Error(`Unexpected trailing tokens in expression "${this.raw}"`);
    }
    return result;
  }
};
function evalNumExpr(value, scope = {}) {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new Error(`Invalid numeric expression value: ${value}`);
    }
    return value;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error("Expression string cannot be empty");
  }
  const tokens = tokenize(trimmed);
  const parser = new ExprParser(tokens, scope, trimmed);
  return parser.parseComplete();
}
function evalIntExpr(value, scope = {}) {
  return Math.round(evalNumExpr(value, scope));
}
function resolveVec3Expr(vec, scope = {}, originOffset = [0, 0, 0]) {
  return [
    evalIntExpr(vec[0], scope) + originOffset[0],
    evalIntExpr(vec[1], scope) + originOffset[1],
    evalIntExpr(vec[2], scope) + originOffset[2]
  ];
}

// src/core/voxel-grid.ts
var AIR_STATE = {
  name: "minecraft:air",
  properties: {}
};
function isAirName(name) {
  return name === "minecraft:air" || name === "minecraft:cave_air" || name === "minecraft:void_air";
}
function matchesBlockMask(current, mask) {
  if (!mask || mask === "replace_all") return true;
  if (mask === "only_air") return isAirName(current.name);
  if (mask === "only_solid") return !isAirName(current.name);
  if (typeof mask === "object") {
    const matchesName = (list) => list.some((raw) => {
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
function accumulateMaterialEntry(counts, state) {
  const itemSpec = blockToSurvivalItem(state);
  if (!itemSpec) return;
  const cur = counts.get(itemSpec.item);
  if (cur) {
    cur.count += itemSpec.count;
  } else {
    counts.set(itemSpec.item, { block: state.name, count: itemSpec.count });
  }
}
function finalizeMaterialEntries(counts) {
  const entries = [];
  for (const [item, info] of counts.entries()) {
    entries.push({
      block: info.block,
      item,
      count: info.count,
      stacks: Math.floor(info.count / 64),
      remainder: info.count % 64,
      shulkers: Number((info.count / 1728).toFixed(2))
    });
  }
  entries.sort((a, b) => b.count - a.count || a.item.localeCompare(b.item));
  return entries;
}
var VoxelGrid = class _VoxelGrid {
  size;
  data;
  palette;
  paletteIndex;
  stateObjCache = /* @__PURE__ */ new WeakMap();
  tileEntities;
  nonAirMinY;
  nonAirMaxY;
  constructor(size) {
    const sx = Math.max(1, Math.floor(size[0]));
    const sy = Math.max(1, Math.floor(size[1]));
    const sz = Math.max(1, Math.floor(size[2]));
    this.size = [sx, sy, sz];
    this.data = new Uint16Array(sx * sy * sz);
    this.palette = [AIR_STATE];
    this.paletteIndex = /* @__PURE__ */ new Map([[formatBlockState(AIR_STATE), 0]]);
    this.tileEntities = /* @__PURE__ */ new Map();
    this.nonAirMinY = sy;
    this.nonAirMaxY = -1;
  }
  get volume() {
    return this.size[0] * this.size[1] * this.size[2];
  }
  inBounds(x, y, z) {
    return x >= 0 && y >= 0 && z >= 0 && x < this.size[0] && y < this.size[1] && z < this.size[2];
  }
  index(x, y, z) {
    return x + z * this.size[0] + y * this.size[0] * this.size[2];
  }
  coordsFromIndex(idx) {
    const sx = this.size[0];
    const sz = this.size[2];
    const layerSize = sx * sz;
    const y = Math.floor(idx / layerSize);
    const rem = idx % layerSize;
    const z = Math.floor(rem / sx);
    const x = rem % sx;
    return [x, y, z];
  }
  getOrAddPaletteIndex(state) {
    if (isAirName(state.name) && state.name === "minecraft:air") {
      return 0;
    }
    const fastIdx = this.stateObjCache.get(state);
    if (fastIdx !== void 0) return fastIdx;
    const normalized = {
      name: state.name,
      properties: sortProperties(state.properties)
    };
    const key = formatBlockState(normalized);
    const existing = this.paletteIndex.get(key);
    if (existing !== void 0) {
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
  set(x, y, z, state, mask) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (!this.inBounds(ix, iy, iz)) return false;
    const idx = this.index(ix, iy, iz);
    if (mask && mask !== "replace_all") {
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
    const existingTe = this.tileEntities.get(idx);
    if (existingTe && (isAirName(state.name) || prevState && prevState.name !== state.name)) {
      this.tileEntities.delete(idx);
    }
    return true;
  }
  getPaletteIndex(x, y, z) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (!this.inBounds(ix, iy, iz)) return 0;
    return this.data[this.index(ix, iy, iz)];
  }
  get(x, y, z) {
    const pIdx = this.getPaletteIndex(x, y, z);
    return this.palette[pIdx] ?? AIR_STATE;
  }
  getName(x, y, z) {
    return this.get(x, y, z).name;
  }
  isAir(x, y, z) {
    return isAirName(this.getName(x, y, z));
  }
  setTileEntity(pos, data) {
    const ix = Math.round(pos[0]);
    const iy = Math.round(pos[1]);
    const iz = Math.round(pos[2]);
    if (!this.inBounds(ix, iy, iz)) return;
    const idx = this.index(ix, iy, iz);
    this.tileEntities.set(idx, {
      ...data,
      pos: [ix, iy, iz]
    });
  }
  getTileEntity(x, y, z) {
    if (!this.inBounds(x, y, z)) return void 0;
    return this.tileEntities.get(this.index(x, y, z));
  }
  getAllTileEntities() {
    return Array.from(this.tileEntities.values());
  }
  countNonAir() {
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
  forEachNonAir(cb) {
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
  computeBillOfMaterials() {
    if (this.nonAirMaxY < this.nonAirMinY) return [];
    const counts = /* @__PURE__ */ new Map();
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
  clone() {
    const copy = new _VoxelGrid(this.size);
    copy.data.set(this.data);
    copy.nonAirMinY = this.nonAirMinY;
    copy.nonAirMaxY = this.nonAirMaxY;
    copy.palette.length = 0;
    copy.paletteIndex.clear();
    for (let i = 0; i < this.palette.length; i++) {
      const clonedState = {
        name: this.palette[i].name,
        properties: { ...this.palette[i].properties }
      };
      copy.palette.push(clonedState);
      copy.paletteIndex.set(formatBlockState(clonedState), i);
    }
    for (const [idx, te] of this.tileEntities.entries()) {
      copy.tileEntities.set(idx, {
        ...te,
        pos: [...te.pos],
        signLines: te.signLines ? [...te.signLines] : void 0,
        items: te.items ? te.items.map((it) => ({ ...it })) : void 0,
        disabledSlots: te.disabledSlots ? [...te.disabledSlots] : void 0,
        extraNbt: te.extraNbt ? structuredClone(te.extraNbt) : void 0
      });
    }
    return copy;
  }
};

// src/core/rng.ts
var SeededRng = class {
  state;
  constructor(seed) {
    this.state = seed >>> 0;
    if (this.state === 0) {
      this.state = 1831565813;
    }
  }
  /** Returns a float in [0, 1). */
  next() {
    let t = this.state += 1831565813;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  nextInt(maxExclusive) {
    if (maxExclusive <= 1) return 0;
    return Math.floor(this.next() * maxExclusive);
  }
  pickWeighted(items) {
    if (items.length === 0) {
      throw new Error("Cannot pickWeighted from an empty array");
    }
    let total = 0;
    for (const entry of items) {
      if (entry.weight > 0) total += entry.weight;
    }
    if (total <= 0) return items[0].item;
    let roll = this.next() * total;
    for (const entry of items) {
      if (entry.weight <= 0) continue;
      roll -= entry.weight;
      if (roll <= 0) return entry.item;
    }
    return items[items.length - 1].item;
  }
};
function hashCoords(seed, x, y, z) {
  let h = (seed ^ 2166136261) >>> 0;
  h = Math.imul(h ^ (x | 0), 16777619) >>> 0;
  h = Math.imul(h ^ (y | 0), 16777619) >>> 0;
  h = Math.imul(h ^ (z | 0), 16777619) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}
function spatialFloat(seed, x, y, z) {
  return new SeededRng(hashCoords(seed, x, y, z)).next();
}

// src/core/compiler/compile-context.ts
var CompileContext = class {
  registry;
  palettes;
  components;
  /** Maps grid voxel index -> property keys explicitly specified by the author (protected from auto-state) */
  explicitLocks = /* @__PURE__ */ new Map();
  /** Maps grid voxel index -> protected airspace reservation */
  protectedAir = /* @__PURE__ */ new Map();
  /** Resolved numeric variables in scope */
  vars = {};
  /** Local coordinate origin added by enclosing in_zone op */
  originOffset = [0, 0, 0];
  /** Active zone name when executing inside an in_zone block */
  activeZoneName = null;
  /** Optional world-coordinate clip box enforced inside boundary-locked in_zone/area blocks */
  activeClip = null;
  /** Optional snapshot of structural shell/partition voxels locked against accidental overwrite */
  shellLockedIndices = null;
  /** Resolved build zones for spatial QA & summary reporting */
  resolvedZones = {};
  warnings = [];
  oobWarnCount = 0;
  clearanceWarnCount = 0;
  boundaryErrorCount = 0;
  shellErrorCount = 0;
  expandedMaskCache = /* @__PURE__ */ new WeakMap();
  weightedSpecCache = /* @__PURE__ */ new WeakMap();
  constructor(registry, palettes, components, vars = {}, resolvedZones = {}) {
    this.registry = registry;
    this.palettes = palettes;
    this.components = components;
    this.vars = { ...vars };
    this.resolvedZones = { ...resolvedZones };
  }
  expandSpecBlockNames(entry, depth = 0) {
    if (depth > 8) return [];
    const trimmed = entry.trim();
    if (trimmed.startsWith("$")) {
      const ref = this.palettes[trimmed] ?? this.palettes[trimmed.slice(1)];
      if (!ref) return [];
      if (typeof ref === "string") return this.expandSpecBlockNames(ref, depth + 1);
      return ref.flatMap((w) => this.expandSpecBlockNames(w.block, depth + 1));
    }
    const base = trimmed.split("[")[0].trim();
    if (this.registry.hasBlock(base)) {
      return [this.registry.parseBlockState(base).name];
    }
    return [base.startsWith("minecraft:") ? base : `minecraft:${base}`];
  }
  expandMask(mask) {
    if (!mask || typeof mask !== "object") return mask;
    const cached = this.expandedMaskCache.get(mask);
    if (cached) return cached;
    const expanded = {
      only: mask.only ? mask.only.flatMap((s) => this.expandSpecBlockNames(s)) : void 0,
      except: mask.except ? mask.except.flatMap((s) => this.expandSpecBlockNames(s)) : void 0
    };
    this.expandedMaskCache.set(mask, expanded);
    return expanded;
  }
  registerClearance(grid, x, y, z, label, enforce = "block") {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (!grid.inBounds(ix, iy, iz)) return;
    this.protectedAir.set(grid.index(ix, iy, iz), { label, enforce });
  }
  resolveBlockSpec(spec, seed, x, y, z, depth = 0) {
    if (depth > 8) {
      throw new Error(`Circular palette reference detected for "${String(spec)}"`);
    }
    let chosenStr;
    if (typeof spec === "string") {
      if (spec.startsWith("$")) {
        const ref = this.palettes[spec] ?? this.palettes[spec.slice(1)];
        if (!ref) {
          throw new Error(
            `Unknown palette reference "${spec}". Defined palettes: [${Object.keys(this.palettes).join(", ")}]`
          );
        }
        return this.resolveBlockSpec(ref, seed, x, y, z, depth + 1);
      }
      chosenStr = spec;
    } else {
      let weighted = this.weightedSpecCache.get(spec);
      if (!weighted) {
        weighted = spec.map((entry) => ({ item: entry.block, weight: entry.weight }));
        this.weightedSpecCache.set(spec, weighted);
      }
      const rng = new SeededRng(hashCoords(seed, x, y, z));
      chosenStr = rng.pickWeighted(weighted);
      if (chosenStr.startsWith("$")) {
        return this.resolveBlockSpec(chosenStr, seed, x, y, z, depth + 1);
      }
    }
    return this.registry.parseBlockStateWithMeta(chosenStr);
  }
  recordOutOfBounds(pos, label) {
    if (this.oobWarnCount < 15) {
      this.warnings.push({
        severity: "warning",
        code: "OUT_OF_BOUNDS_CLIP",
        pos,
        message: `${label} wrote outside grid bounds at [${pos.join(", ")}] and was clipped.`,
        suggestion: "Increase meta.size or shift the op coordinates inward."
      });
    }
    this.oobWarnCount++;
  }
  checkClearanceCollision(grid, ix, iy, iz, stateName, opLabel) {
    if (isAirName(stateName)) return false;
    const idx = grid.index(ix, iy, iz);
    const guard = this.protectedAir.get(idx);
    if (!guard) return false;
    if (this.clearanceWarnCount < 25) {
      this.warnings.push({
        severity: guard.enforce === "block" ? "warning" : "error",
        code: "CLEARANCE_COLLISION",
        pos: [ix, iy, iz],
        block: stateName,
        message: `${opLabel} tried to place ${stateName} inside protected airspace "${guard.label}" at [${ix}, ${iy}, ${iz}].`,
        suggestion: guard.enforce === "block" ? "The write was blocked to preserve passable headroom; adjust your floor/wall mask or bounds." : 'Leave stairwell/doorway clearance open or use mask: "only_air".'
      });
    }
    this.clearanceWarnCount++;
    return guard.enforce === "block";
  }
  snapshotShellLock(grid) {
    const locked = /* @__PURE__ */ new Set();
    grid.forEachNonAir((_x, _y, _z, _st, idx) => {
      locked.add(idx);
    });
    return locked;
  }
  checkIsolationConstraints(grid, ix, iy, iz, stateName, mask, opLabel) {
    if (this.activeClip) {
      const { min, max, zoneName } = this.activeClip;
      if (ix < min[0] || ix > max[0] || iy < min[1] || iy > max[1] || iz < min[2] || iz > max[2]) {
        if (this.boundaryErrorCount < 25) {
          this.warnings.push({
            severity: "error",
            code: "ZONE_BOUNDARY_VIOLATION",
            pos: [ix, iy, iz],
            block: stateName,
            message: `${opLabel} inside zone "${zoneName}" wrote ${stateName} outside clipped bounds [${min.join(",")}..${max.join(",")}] at [${ix}, ${iy}, ${iz}].`,
            suggestion: "Keep coordinates inside 0..$zw-1, 0..$zh-1, 0..$zd-1 or expand zone bounds."
          });
        }
        this.boundaryErrorCount++;
        return true;
      }
    }
    if (this.shellLockedIndices) {
      const idx = grid.index(ix, iy, iz);
      if (this.shellLockedIndices.has(idx) && !grid.isAir(ix, iy, iz)) {
        if (mask === "only_air") {
          return true;
        }
        if (!(mask && typeof mask === "object" && mask.only)) {
          if (this.shellErrorCount < 25) {
            const zoneLabel = this.activeClip?.zoneName ?? "protected_zone";
            this.warnings.push({
              severity: "error",
              code: "SHELL_BORDER_VIOLATION",
              pos: [ix, iy, iz],
              block: stateName,
              message: `${opLabel} inside "${zoneLabel}" attempted to overwrite locked shell/partition block ${grid.getName(ix, iy, iz)} at [${ix}, ${iy}, ${iz}].`,
              suggestion: 'Inset interior furnishings inside wall borders or use mask: "only_air".'
            });
          }
          this.shellErrorCount++;
          return true;
        }
      }
    }
    return false;
  }
  placeSpec(grid, x, y, z, spec, seed, mask, overrideProps, lockOverrides, opLabel = "op") {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (!grid.inBounds(ix, iy, iz)) {
      this.recordOutOfBounds([ix, iy, iz], opLabel);
      return false;
    }
    const parsed = this.resolveBlockSpec(spec, seed, ix, iy, iz);
    if (this.checkIsolationConstraints(grid, ix, iy, iz, parsed.state.name, mask, opLabel)) {
      return false;
    }
    if (this.checkClearanceCollision(grid, ix, iy, iz, parsed.state.name, opLabel)) {
      return false;
    }
    let finalState = parsed.state;
    let locks = parsed.explicitKeys;
    if (overrideProps || lockOverrides) {
      const mergedProps = { ...parsed.state.properties };
      locks = new Set(parsed.explicitKeys);
      if (overrideProps) {
        const allowed = this.registry.getAllowedProperties(parsed.state.name);
        for (const [k, v] of Object.entries(overrideProps)) {
          if (k in allowed && allowed[k].includes(v)) {
            mergedProps[k] = v;
          }
        }
      }
      if (lockOverrides) {
        for (const k of lockOverrides) locks.add(k);
      }
      finalState = {
        name: parsed.state.name,
        properties: sortProperties(mergedProps)
      };
    }
    const resolvedMask = this.expandMask(mask);
    const placed = grid.set(ix, iy, iz, finalState, resolvedMask);
    if (placed) {
      const idx = grid.index(ix, iy, iz);
      if (locks.size > 0) {
        this.explicitLocks.set(idx, locks === parsed.explicitKeys ? new Set(locks) : locks);
      } else if (this.explicitLocks.size > 0) {
        this.explicitLocks.delete(idx);
      }
    }
    return placed;
  }
  placeState(grid, x, y, z, state, mask, explicitKeys, opLabel = "op") {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (!grid.inBounds(ix, iy, iz)) {
      this.recordOutOfBounds([ix, iy, iz], opLabel);
      return false;
    }
    if (this.checkIsolationConstraints(grid, ix, iy, iz, state.name, mask, opLabel)) {
      return false;
    }
    if (this.checkClearanceCollision(grid, ix, iy, iz, state.name, opLabel)) {
      return false;
    }
    const resolvedMask = this.expandMask(mask);
    const placed = grid.set(ix, iy, iz, state, resolvedMask);
    if (placed) {
      const idx = grid.index(ix, iy, iz);
      const locks = new Set(explicitKeys ?? []);
      if (locks.size > 0) {
        this.explicitLocks.set(idx, locks);
      } else {
        this.explicitLocks.delete(idx);
      }
    }
    return placed;
  }
};
function normalizeBoxBounds(from, to) {
  return {
    minX: Math.min(from[0], to[0]),
    maxX: Math.max(from[0], to[0]),
    minY: Math.min(from[1], to[1]),
    maxY: Math.max(from[1], to[1]),
    minZ: Math.min(from[2], to[2]),
    maxZ: Math.max(from[2], to[2])
  };
}

// src/core/compiler/ops-primitives.ts
function paintSphereBrush(grid, cx, cy, cz, radius, block, seed, ctx, mask, label) {
  if (radius <= 0.4) {
    ctx.placeSpec(grid, cx, cy, cz, block, seed, mask, void 0, void 0, label);
    return;
  }
  const rCeil = Math.ceil(radius);
  const r2 = radius * radius;
  for (let dy = -rCeil; dy <= rCeil; dy++) {
    for (let dz = -rCeil; dz <= rCeil; dz++) {
      for (let dx = -rCeil; dx <= rCeil; dx++) {
        if (dx * dx + dy * dy + dz * dz <= r2 + 0.25) {
          ctx.placeSpec(
            grid,
            cx + dx,
            cy + dy,
            cz + dz,
            block,
            seed,
            mask,
            void 0,
            void 0,
            label
          );
        }
      }
    }
  }
}
function executeSetOp(grid, op, ctx, seed) {
  const [x, y, z] = op.pos;
  ctx.placeSpec(grid, x, y, z, op.block, seed, op.mask, void 0, void 0, "set");
}
function executePointsOp(grid, op, ctx, seed) {
  for (const [x, y, z, block] of op.entries) {
    ctx.placeSpec(grid, x, y, z, block, seed, op.mask, void 0, void 0, "points");
  }
}
function executeBoxOp(grid, op, ctx, seed) {
  const { minX, maxX, minY, maxY, minZ, maxZ } = normalizeBoxBounds(op.from, op.to);
  const t = Math.max(1, op.wallThickness ?? 1);
  for (let y = minY; y <= maxY; y++) {
    for (let z = minZ; z <= maxZ; z++) {
      for (let x = minX; x <= maxX; x++) {
        const onXEdge = x - minX < t || maxX - x < t;
        const onYEdge = y - minY < t || maxY - y < t;
        const onZEdge = z - minZ < t || maxZ - z < t;
        if (op.mode === "hollow") {
          if (!onXEdge && !onYEdge && !onZEdge) continue;
        } else if (op.mode === "walls") {
          if (!onXEdge && !onZEdge) continue;
        } else if (op.mode === "frame") {
          const edgeCount = (onXEdge ? 1 : 0) + (onYEdge ? 1 : 0) + (onZEdge ? 1 : 0);
          if (edgeCount < 2) continue;
          let autoAxis;
          if (onXEdge && onZEdge && !onYEdge) autoAxis = "y";
          else if (onYEdge && onZEdge && !onXEdge) autoAxis = "x";
          else if (onXEdge && onYEdge && !onZEdge) autoAxis = "z";
          else autoAxis = "y";
          ctx.placeSpec(
            grid,
            x,
            y,
            z,
            op.block,
            seed,
            op.mask,
            { axis: autoAxis },
            ["axis"],
            "box(frame)"
          );
          continue;
        }
        ctx.placeSpec(grid, x, y, z, op.block, seed, op.mask, void 0, void 0, "box");
      }
    }
  }
}
function executePlaneOp(grid, op, ctx, seed) {
  const { minX, maxX, minY, maxY, minZ, maxZ } = normalizeBoxBounds(op.from, op.to);
  for (let y = minY; y <= maxY; y++) {
    for (let z = minZ; z <= maxZ; z++) {
      for (let x = minX; x <= maxX; x++) {
        ctx.placeSpec(grid, x, y, z, op.block, seed, op.mask, void 0, void 0, "plane");
      }
    }
  }
}
function paintSphereBrushVisited(grid, cx, cy, cz, radius, block, seed, ctx, mask, label, visited, bMinX, bMinY, bMinZ, bw, bh, bd) {
  if (radius <= 0.4) {
    const lx = cx - bMinX;
    const ly = cy - bMinY;
    const lz = cz - bMinZ;
    if (lx >= 0 && lx < bw && ly >= 0 && ly < bh && lz >= 0 && lz < bd) {
      const vi = lx + lz * bw + ly * bw * bd;
      if (visited[vi]) return;
      visited[vi] = 1;
    }
    ctx.placeSpec(grid, cx, cy, cz, block, seed, mask, void 0, void 0, label);
    return;
  }
  const rCeil = Math.ceil(radius);
  const r2Lim = radius * radius + 0.25;
  const x0 = Math.max(-rCeil, bMinX - cx);
  const x1 = Math.min(rCeil, bMinX + bw - 1 - cx);
  const y0 = Math.max(-rCeil, bMinY - cy);
  const y1 = Math.min(rCeil, bMinY + bh - 1 - cy);
  const z0 = Math.max(-rCeil, bMinZ - cz);
  const z1 = Math.min(rCeil, bMinZ + bd - 1 - cz);
  const layerStride = bw * bd;
  for (let dy = y0; dy <= y1; dy++) {
    const dy2 = dy * dy;
    const wy = cy + dy;
    const yOff = (wy - bMinY) * layerStride;
    for (let dz = z0; dz <= z1; dz++) {
      const dyz2 = dy2 + dz * dz;
      if (dyz2 > r2Lim) continue;
      const wz = cz + dz;
      const yzOff = yOff + (wz - bMinZ) * bw;
      for (let dx = x0; dx <= x1; dx++) {
        if (dyz2 + dx * dx <= r2Lim) {
          const wx = cx + dx;
          const vi = yzOff + (wx - bMinX);
          if (visited[vi]) continue;
          visited[vi] = 1;
          ctx.placeSpec(grid, wx, wy, wz, block, seed, mask, void 0, void 0, label);
        }
      }
    }
  }
}
function executeLineOp(grid, op, ctx, seed) {
  const [x1, y1, z1] = op.from;
  const [x2, y2, z2] = op.to;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dy, dz);
  const radius = op.radius ?? 0;
  const stepDist = radius >= 2 ? Math.max(0.5, Math.min(1.5, radius * 0.25)) : 0.5;
  const steps = Math.max(Math.ceil(len / stepDist), 1);
  if (radius >= 1.5) {
    const rPad = Math.ceil(radius) + 1;
    const bMinX = Math.max(0, Math.min(x1, x2) - rPad);
    const bMaxX = Math.min(grid.size[0] - 1, Math.max(x1, x2) + rPad);
    const bMinY = Math.max(0, Math.min(y1, y2) - rPad);
    const bMaxY = Math.min(grid.size[1] - 1, Math.max(y1, y2) + rPad);
    const bMinZ = Math.max(0, Math.min(z1, z2) - rPad);
    const bMaxZ = Math.min(grid.size[2] - 1, Math.max(z1, z2) + rPad);
    const bw = bMaxX - bMinX + 1;
    const bh = bMaxY - bMinY + 1;
    const bd = bMaxZ - bMinZ + 1;
    if (bw > 0 && bh > 0 && bd > 0 && bw * bh * bd <= 8e6) {
      const visited = new Uint8Array(bw * bh * bd);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        paintSphereBrushVisited(
          grid,
          Math.round(x1 + dx * t),
          Math.round(y1 + dy * t),
          Math.round(z1 + dz * t),
          radius,
          op.block,
          seed,
          ctx,
          op.mask,
          "line",
          visited,
          bMinX,
          bMinY,
          bMinZ,
          bw,
          bh,
          bd
        );
      }
      return;
    }
  }
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = Math.round(x1 + dx * t);
    const cy = Math.round(y1 + dy * t);
    const cz = Math.round(z1 + dz * t);
    paintSphereBrush(grid, cx, cy, cz, radius, op.block, seed, ctx, op.mask, "line");
  }
}
function executeCylinderOp(grid, op, ctx, seed) {
  const [cx, cy, cz] = op.center;
  const [r1, r2] = Array.isArray(op.radius) ? op.radius : [op.radius, op.radius];
  const axis = op.axis ?? "y";
  const hollow = op.hollow ?? false;
  const thickness = op.thickness ?? 1;
  const innerR1 = Math.max(0, r1 - thickness);
  const innerR2 = Math.max(0, r2 - thickness);
  const maxR1 = Math.ceil(r1);
  const maxR2 = Math.ceil(r2);
  for (let h = 0; h < op.height; h++) {
    for (let b = -maxR2; b <= maxR2; b++) {
      for (let a = -maxR1; a <= maxR1; a++) {
        const normOuter = a * a / (r1 * r1) + b * b / (r2 * r2);
        if (normOuter > 1.04) continue;
        if (hollow && innerR1 > 0 && innerR2 > 0) {
          const normInner = a * a / (innerR1 * innerR1) + b * b / (innerR2 * innerR2);
          if (normInner < 0.96) continue;
        }
        let wx = cx;
        let wy = cy;
        let wz = cz;
        if (axis === "y") {
          wx += a;
          wy += h;
          wz += b;
        } else if (axis === "x") {
          wx += h;
          wy += a;
          wz += b;
        } else {
          wx += a;
          wy += b;
          wz += h;
        }
        ctx.placeSpec(grid, wx, wy, wz, op.block, seed, op.mask, void 0, void 0, "cylinder");
      }
    }
  }
}
function executeSphereOrDomeOp(grid, op, ctx, seed) {
  const [cx, cy, cz] = op.center;
  const [rx, ry, rz] = Array.isArray(op.radius) ? op.radius : [op.radius, op.radius, op.radius];
  const hemi = op.hemisphere ?? (op.op === "dome" ? "top" : "full");
  const hollow = op.hollow ?? false;
  const thickness = op.thickness ?? 1.2;
  const yStart = hemi === "top" ? 0 : -Math.ceil(ry);
  const yEnd = hemi === "bottom" ? 0 : Math.ceil(ry);
  const xLim = Math.ceil(rx);
  const zLim = Math.ceil(rz);
  const irx = Math.max(0.01, rx - thickness);
  const iry = Math.max(0.01, ry - thickness);
  const irz = Math.max(0.01, rz - thickness);
  for (let dy = yStart; dy <= yEnd; dy++) {
    for (let dz = -zLim; dz <= zLim; dz++) {
      for (let dx = -xLim; dx <= xLim; dx++) {
        const dOuter = dx * dx / (rx * rx) + dy * dy / (ry * ry) + dz * dz / (rz * rz);
        if (dOuter > 1.03) continue;
        if (hollow) {
          const dInner = dx * dx / (irx * irx) + dy * dy / (iry * iry) + dz * dz / (irz * irz);
          if (dInner < 0.96) {
            const onSurface = (dx + 1) * (dx + 1) / (rx * rx) + dy * dy / (ry * ry) + dz * dz / (rz * rz) > 1.03 || (dx - 1) * (dx - 1) / (rx * rx) + dy * dy / (ry * ry) + dz * dz / (rz * rz) > 1.03 || dx * dx / (rx * rx) + (dy + 1) * (dy + 1) / (ry * ry) + dz * dz / (rz * rz) > 1.03 || dx * dx / (rx * rx) + (dy - 1) * (dy - 1) / (ry * ry) + dz * dz / (rz * rz) > 1.03 || dx * dx / (rx * rx) + dy * dy / (ry * ry) + (dz + 1) * (dz + 1) / (rz * rz) > 1.03 || dx * dx / (rx * rx) + dy * dy / (ry * ry) + (dz - 1) * (dz - 1) / (rz * rz) > 1.03;
            if (!onSurface) continue;
          }
        }
        ctx.placeSpec(
          grid,
          cx + dx,
          cy + dy,
          cz + dz,
          op.block,
          seed,
          op.mask,
          void 0,
          void 0,
          op.op
        );
      }
    }
  }
}
function executeConeOrPyramidOp(grid, op, ctx, seed) {
  const [cx, cy, cz] = op.baseCenter;
  const isPyramid = op.op === "pyramid";
  const hollow = op.hollow ?? false;
  const curve = op.curve ?? 1;
  const radiusAt = (layerY) => {
    const t = op.height <= 1 ? 0 : layerY / (op.height - 1);
    return op.radius * Math.pow(Math.max(0, 1 - t), curve);
  };
  for (let dy = 0; dy < op.height; dy++) {
    const localR = radiusAt(dy);
    const prevR = dy > 0 ? radiusAt(dy - 1) : localR;
    const nextR = dy < op.height - 1 ? radiusAt(dy + 1) : 0;
    const rCeil = Math.ceil(localR);
    const innerR = Math.max(0, Math.min(localR - 1.25, Math.min(prevR, nextR) - 0.35));
    for (let dz = -rCeil; dz <= rCeil; dz++) {
      for (let dx = -rCeil; dx <= rCeil; dx++) {
        const dist = isPyramid ? Math.max(Math.abs(dx), Math.abs(dz)) : Math.hypot(dx, dz);
        if (dist > localR + 0.35) continue;
        if (hollow && dy > 0 && dy < op.height - 1 && dist < innerR) continue;
        ctx.placeSpec(
          grid,
          cx + dx,
          cy + dy,
          cz + dz,
          op.block,
          seed,
          op.mask,
          void 0,
          void 0,
          op.op
        );
      }
    }
  }
}
function evalBezierPoint(pts, t) {
  let curr = pts.map(([x, y, z]) => [x, y, z]);
  while (curr.length > 1) {
    const next = [];
    for (let i = 0; i < curr.length - 1; i++) {
      next.push([
        curr[i][0] + (curr[i + 1][0] - curr[i][0]) * t,
        curr[i][1] + (curr[i + 1][1] - curr[i][1]) * t,
        curr[i][2] + (curr[i + 1][2] - curr[i][2]) * t
      ]);
    }
    curr = next;
  }
  return curr[0];
}
function executeBezierTubeOp(grid, op, ctx, seed) {
  let approxLen = 0;
  for (let i = 0; i < op.points.length - 1; i++) {
    const a = op.points[i];
    const b = op.points[i + 1];
    approxLen += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  const rStart = op.radiusStart ?? 1;
  const rEnd = op.radiusEnd ?? 0.5;
  const minR = Math.min(rStart, rEnd);
  const maxR = Math.max(rStart, rEnd);
  const stepDist = minR >= 3 ? Math.max(0.5, Math.min(1.5, minR * 0.25)) : 0.4;
  const steps = Math.max(Math.ceil(approxLen / stepDist), 16);
  const samples = new Array(steps + 1);
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const [px, py, pz] = evalBezierPoint(op.points, t);
    const rx = Math.round(px);
    const ry = Math.round(py);
    const rz = Math.round(pz);
    const radius = rStart + (rEnd - rStart) * t;
    samples[i] = [rx, ry, rz, radius];
    if (rx < minX) minX = rx;
    if (rx > maxX) maxX = rx;
    if (ry < minY) minY = ry;
    if (ry > maxY) maxY = ry;
    if (rz < minZ) minZ = rz;
    if (rz > maxZ) maxZ = rz;
  }
  const rPad = Math.ceil(maxR) + 1;
  const bMinX = Math.max(0, minX - rPad);
  const bMaxX = Math.min(grid.size[0] - 1, maxX + rPad);
  const bMinY = Math.max(0, minY - rPad);
  const bMaxY = Math.min(grid.size[1] - 1, maxY + rPad);
  const bMinZ = Math.max(0, minZ - rPad);
  const bMaxZ = Math.min(grid.size[2] - 1, maxZ + rPad);
  const bw = bMaxX - bMinX + 1;
  const bh = bMaxY - bMinY + 1;
  const bd = bMaxZ - bMinZ + 1;
  if (bw > 0 && bh > 0 && bd > 0 && bw * bh * bd <= 8e6) {
    const visited = new Uint8Array(bw * bh * bd);
    for (let i = 0; i <= steps; i++) {
      const [rx, ry, rz, radius] = samples[i];
      paintSphereBrushVisited(
        grid,
        rx,
        ry,
        rz,
        radius,
        op.block,
        seed,
        ctx,
        op.mask,
        "bezier_tube",
        visited,
        bMinX,
        bMinY,
        bMinZ,
        bw,
        bh,
        bd
      );
    }
    return;
  }
  for (let i = 0; i <= steps; i++) {
    const [rx, ry, rz, radius] = samples[i];
    paintSphereBrush(grid, rx, ry, rz, radius, op.block, seed, ctx, op.mask, "bezier_tube");
  }
}

// src/core/registry/transform.ts
var CW_HORIZONTAL = {
  north: "east",
  east: "south",
  south: "west",
  west: "north"
};
function rotateHorizontalDir(dir, stepsCW) {
  const normalized = (stepsCW % 4 + 4) % 4;
  let cur = dir;
  for (let i = 0; i < normalized; i++) {
    cur = CW_HORIZONTAL[cur];
  }
  return cur;
}
function oppositeDir(dir) {
  switch (dir) {
    case "north":
      return "south";
    case "south":
      return "north";
    case "east":
      return "west";
    case "west":
      return "east";
  }
}
function dirOffset(dir) {
  switch (dir) {
    case "north":
      return [0, 0, -1];
    case "south":
      return [0, 0, 1];
    case "east":
      return [1, 0, 0];
    case "west":
      return [-1, 0, 0];
    case "up":
      return [0, 1, 0];
    case "down":
      return [0, -1, 0];
  }
}
function transformSize(localSize, rotate) {
  if (rotate === 90 || rotate === 270) {
    return [localSize[2], localSize[1], localSize[0]];
  }
  return [localSize[0], localSize[1], localSize[2]];
}
function transformCoord(localPos, localSize, rotate, mirror) {
  let [x, y, z] = localPos;
  const [sx, , sz] = localSize;
  if (mirror === "x") {
    x = sx - 1 - x;
  } else if (mirror === "z") {
    z = sz - 1 - z;
  }
  switch (rotate) {
    case 0:
      return [x, y, z];
    case 90:
      return [sz - 1 - z, y, x];
    case 180:
      return [sx - 1 - x, y, sz - 1 - z];
    case 270:
      return [z, y, sx - 1 - x];
  }
}
function flipLeftRightWord(val) {
  if (val === "left") return "right";
  if (val === "right") return "left";
  if (val === "inner_left") return "inner_right";
  if (val === "inner_right") return "inner_left";
  if (val === "outer_left") return "outer_right";
  if (val === "outer_right") return "outer_left";
  return val;
}
function mirrorHorizontalProperty(val, mirror) {
  if (mirror === "x") {
    if (val === "east") return "west";
    if (val === "west") return "east";
  } else if (mirror === "z") {
    if (val === "north") return "south";
    if (val === "south") return "north";
  }
  return val;
}
function transformHorizontalDir(dir, rotate, mirror) {
  const mirrored = mirrorHorizontalProperty(dir, mirror);
  const stepsCW = rotate / 90 % 4;
  return rotateHorizontalDir(mirrored, stepsCW);
}
function rotateRailShape(shape, stepsCW) {
  let cur = shape;
  const rot1 = (s) => {
    switch (s) {
      case "north_south":
        return "east_west";
      case "east_west":
        return "north_south";
      case "ascending_north":
        return "ascending_east";
      case "ascending_east":
        return "ascending_south";
      case "ascending_south":
        return "ascending_west";
      case "ascending_west":
        return "ascending_north";
      case "north_east":
        return "south_east";
      case "south_east":
        return "south_west";
      case "south_west":
        return "north_west";
      case "north_west":
        return "north_east";
      default:
        return s;
    }
  };
  for (let i = 0; i < (stepsCW % 4 + 4) % 4; i++) {
    cur = rot1(cur);
  }
  return cur;
}
function mirrorRailShape(shape, mirror) {
  if (mirror === "x") {
    switch (shape) {
      case "ascending_east":
        return "ascending_west";
      case "ascending_west":
        return "ascending_east";
      case "north_east":
        return "north_west";
      case "north_west":
        return "north_east";
      case "south_east":
        return "south_west";
      case "south_west":
        return "south_east";
    }
  } else if (mirror === "z") {
    switch (shape) {
      case "ascending_north":
        return "ascending_south";
      case "ascending_south":
        return "ascending_north";
      case "north_east":
        return "south_east";
      case "south_east":
        return "north_east";
      case "north_west":
        return "south_west";
      case "south_west":
        return "north_west";
    }
  }
  return shape;
}
var HORIZONTAL_SET = /* @__PURE__ */ new Set(["north", "south", "east", "west"]);
function transformBlockState(state, rotate, mirror) {
  if (rotate === 0 && mirror === "none") {
    return { name: state.name, properties: { ...state.properties } };
  }
  let props = { ...state.properties };
  const isStairs = state.name.endsWith("_stairs");
  const isRail = state.name.endsWith("rail");
  const isChest = state.name === "minecraft:chest" || state.name === "minecraft:trapped_chest";
  const isDoor = state.name.endsWith("_door");
  if (mirror !== "none") {
    if ("facing" in props && HORIZONTAL_SET.has(props.facing)) {
      props.facing = mirrorHorizontalProperty(props.facing, mirror);
    }
    if (mirror === "x" && ("east" in props || "west" in props)) {
      const e = props.east;
      const w = props.west;
      if (e !== void 0 && w !== void 0) {
        props.east = w;
        props.west = e;
      }
    }
    if (mirror === "z" && ("north" in props || "south" in props)) {
      const n = props.north;
      const s = props.south;
      if (n !== void 0 && s !== void 0) {
        props.north = s;
        props.south = n;
      }
    }
    if (isStairs && "shape" in props) {
      props.shape = flipLeftRightWord(props.shape);
    }
    if (isDoor && "hinge" in props) {
      props.hinge = flipLeftRightWord(props.hinge);
    }
    if (isChest && "type" in props && (props.type === "left" || props.type === "right")) {
      props.type = flipLeftRightWord(props.type);
    }
    if (isRail && "shape" in props) {
      props.shape = mirrorRailShape(props.shape, mirror);
    }
    if ("orientation" in props) {
      const parts = props.orientation.split("_");
      if (parts.length === 2) {
        const newFront = HORIZONTAL_SET.has(parts[0]) ? mirrorHorizontalProperty(parts[0], mirror) : parts[0];
        const newTop = HORIZONTAL_SET.has(parts[1]) ? mirrorHorizontalProperty(parts[1], mirror) : parts[1];
        props.orientation = `${newFront}_${newTop}`;
      }
    }
    if ("rotation" in props) {
      const rot = parseInt(props.rotation, 10);
      if (!Number.isNaN(rot)) {
        props.rotation = String((mirror === "x" ? 16 - rot : 8 - rot + 16) % 16);
      }
    }
  }
  const stepsCW = rotate / 90 % 4;
  if (stepsCW !== 0) {
    if ("facing" in props && HORIZONTAL_SET.has(props.facing)) {
      props.facing = rotateHorizontalDir(props.facing, stepsCW);
    }
    if ("axis" in props && (stepsCW === 1 || stepsCW === 3)) {
      if (props.axis === "x") props.axis = "z";
      else if (props.axis === "z") props.axis = "x";
    }
    if ("north" in props && "east" in props && "south" in props && "west" in props) {
      const dirs = ["north", "east", "south", "west"];
      const orig = {
        north: props.north,
        east: props.east,
        south: props.south,
        west: props.west
      };
      for (const d of dirs) {
        const target = rotateHorizontalDir(d, stepsCW);
        props[target] = orig[d];
      }
    }
    if (isRail && "shape" in props) {
      props.shape = rotateRailShape(props.shape, stepsCW);
    }
    if ("orientation" in props) {
      const parts = props.orientation.split("_");
      if (parts.length === 2) {
        const newFront = HORIZONTAL_SET.has(parts[0]) ? rotateHorizontalDir(parts[0], stepsCW) : parts[0];
        const newTop = HORIZONTAL_SET.has(parts[1]) ? rotateHorizontalDir(parts[1], stepsCW) : parts[1];
        props.orientation = `${newFront}_${newTop}`;
      }
    }
    if ("rotation" in props) {
      const rot = parseInt(props.rotation, 10);
      if (!Number.isNaN(rot)) {
        props.rotation = String((rot + stepsCW * 4) % 16);
      }
    }
  }
  return {
    name: state.name,
    properties: sortProperties(props)
  };
}

// src/core/compiler/ops-architecture.ts
function computeSlopeAndBacking(ctx, grid, x, y, z, backingSpec, seed, label) {
  if (!backingSpec) return;
  ctx.placeSpec(grid, x, y - 1, z, backingSpec, seed, "only_air", void 0, void 0, label);
}
function executeGableRoofOp(grid, op, ctx, seed) {
  const { minX, maxX, minY, minZ, maxZ } = normalizeBoxBounds(op.from, op.to);
  const overhang = op.overhang ?? 1;
  const pitch = op.pitch ?? "normal";
  const soffitSpec = op.soffitTrimBlock ?? op.stairsBlock;
  const watertight = op.watertight !== false;
  const openSet = new Set(op.openGables ?? []);
  const backingSpec = op.backingBlock ?? op.gableWallBlock;
  const spanMin = (op.ridgeAxis === "z" ? minX : minZ) - overhang;
  const spanMax = (op.ridgeAxis === "z" ? maxX : maxZ) + overhang;
  const alongMin = (op.ridgeAxis === "z" ? minZ : minX) - overhang;
  const alongMax = (op.ridgeAxis === "z" ? maxZ : maxX) + overhang;
  const endWallMin = op.ridgeAxis === "z" ? minZ : minX;
  const endWallMax = op.ridgeAxis === "z" ? maxZ : maxX;
  const wallMin = op.ridgeAxis === "z" ? minX : minZ;
  const wallMax = op.ridgeAxis === "z" ? maxX : maxZ;
  const minAlongDir = op.ridgeAxis === "z" ? "north" : "west";
  const maxAlongDir = op.ridgeAxis === "z" ? "south" : "east";
  const center = (spanMin + spanMax) / 2;
  const maxDist = Math.floor((spanMax - spanMin) / 2);
  for (let u = alongMin; u <= alongMax; u++) {
    if (u < endWallMin && openSet.has(minAlongDir)) continue;
    if (u > endWallMax && openSet.has(maxAlongDir)) continue;
    const isEndMinWall = u === endWallMin && !openSet.has(minAlongDir);
    const isEndMaxWall = u === endWallMax && !openSet.has(maxAlongDir);
    const isEndWall = isEndMinWall || isEndMaxWall;
    for (let s = spanMin; s <= spanMax; s++) {
      const distLeft = s - spanMin;
      const distRight = spanMax - s;
      const dist = Math.min(distLeft, distRight);
      const isLeftSide = s < center;
      const isApex = Math.abs(s - center) < 0.25;
      const insideBuilding = s >= wallMin && s <= wallMax && u >= endWallMin && u <= endWallMax;
      const stairFacing = op.ridgeAxis === "z" ? isLeftSide ? "east" : "west" : isLeftSide ? "south" : "north";
      const placeAtSU = (sCoord, yCoord, uCoord, spec, props, locks, maskOverride = op.mask) => {
        const wx = op.ridgeAxis === "z" ? sCoord : uCoord;
        const wz = op.ridgeAxis === "z" ? uCoord : sCoord;
        ctx.placeSpec(grid, wx, yCoord, wz, spec, seed, maskOverride, props, locks, "gable_roof");
      };
      let slopeY = minY + dist;
      if (pitch === "steep") slopeY = minY + dist * 2;
      else if (pitch === "shallow") slopeY = minY + Math.floor(dist / 2);
      if (op.gableWallBlock && isEndWall && s >= wallMin && s <= wallMax) {
        for (let gy = minY; gy <= slopeY - 1; gy++) {
          placeAtSU(s, gy, u, op.gableWallBlock);
        }
      }
      if (isApex && (spanMax - spanMin) % 2 === 0) {
        if (pitch === "shallow") {
          const isTopHalf = dist % 2 === 1;
          placeAtSU(s, slopeY, u, op.slabBlock, { type: isTopHalf ? "top" : "bottom" }, ["type"]);
        } else {
          if (op.gableWallBlock) {
            placeAtSU(s, slopeY - 1, u, op.gableWallBlock);
          } else {
            placeAtSU(s, slopeY - 1, u, op.slabBlock, { type: "double" }, ["type"]);
          }
          placeAtSU(s, slopeY, u, op.slabBlock, { type: "bottom" }, ["type"]);
        }
        continue;
      }
      if (pitch === "shallow") {
        const isTopHalf = dist % 2 === 1;
        placeAtSU(s, slopeY, u, op.slabBlock, { type: isTopHalf ? "top" : "bottom" }, ["type"]);
        if (watertight && insideBuilding && slopeY - 1 >= minY && backingSpec) {
          placeAtSU(s, slopeY - 1, u, backingSpec, void 0, void 0, "only_air");
        }
      } else if (pitch === "steep") {
        if (op.gableWallBlock && dist > 0) {
          placeAtSU(s, slopeY - 1, u, op.gableWallBlock);
        } else if (watertight && insideBuilding && dist > 0 && backingSpec) {
          placeAtSU(s, slopeY - 1, u, backingSpec, void 0, void 0, "only_air");
        }
        placeAtSU(
          s,
          slopeY,
          u,
          op.stairsBlock,
          { facing: stairFacing, half: "bottom" },
          ["facing", "half"]
        );
      } else {
        placeAtSU(
          s,
          slopeY,
          u,
          op.stairsBlock,
          { facing: stairFacing, half: "bottom" },
          ["facing", "half"]
        );
        if (watertight && insideBuilding && dist >= overhang && slopeY - 1 >= minY) {
          const wx = op.ridgeAxis === "z" ? s : u;
          const wz = op.ridgeAxis === "z" ? u : s;
          computeSlopeAndBacking(ctx, grid, wx, slopeY, wz, backingSpec, seed, "gable_roof(backing)");
        }
        if (dist === 0 && overhang > 0 && minY - 1 >= 0) {
          placeAtSU(
            s,
            slopeY - 1,
            u,
            soffitSpec,
            { facing: stairFacing, half: "top" },
            ["facing", "half"]
          );
        } else if ((u === alongMin || u === alongMax) && dist > 0 && dist <= maxDist) {
          placeAtSU(
            s,
            slopeY - 1,
            u,
            soffitSpec,
            { facing: oppositeDir(stairFacing), half: "top" },
            ["facing", "half"]
          );
        }
      }
    }
  }
}
function executeHipRoofOp(grid, op, ctx, seed) {
  const { minX, maxX, minY, minZ, maxZ } = normalizeBoxBounds(op.from, op.to);
  const overhang = op.overhang ?? 1;
  const watertight = op.watertight !== false;
  const backingSpec = op.backingBlock ?? op.slabBlock;
  const x0 = minX - overhang;
  const x1 = maxX + overhang;
  const z0 = minZ - overhang;
  const z1 = maxZ + overhang;
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      const dxLeft = x - x0;
      const dxRight = x1 - x;
      const dzNorth = z - z0;
      const dzSouth = z1 - z;
      const distX = Math.min(dxLeft, dxRight);
      const distZ = Math.min(dzNorth, dzSouth);
      const dist = Math.min(distX, distZ);
      const y = minY + dist;
      const insideWalls = x >= minX && x <= maxX && z >= minZ && z <= maxZ;
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      const isCenterX = Math.abs(x - cx) < 0.25;
      const isCenterZ = Math.abs(z - cz) < 0.25;
      if (isCenterX && distX <= distZ || isCenterZ && distZ <= distX) {
        if (isCenterX && (x1 - x0) % 2 === 0 && dist === distX || isCenterZ && (z1 - z0) % 2 === 0 && dist === distZ) {
          if (watertight && insideWalls && op.backingBlock) {
            ctx.placeSpec(grid, x, y - 1, z, op.backingBlock, seed, "only_air", void 0, void 0, "hip_roof(backing)");
          }
          ctx.placeSpec(grid, x, y, z, op.slabBlock, seed, op.mask, { type: "bottom" }, ["type"], "hip_roof");
          continue;
        }
      }
      let facing;
      if (distX <= distZ) {
        facing = dxLeft <= dxRight ? "east" : "west";
      } else {
        facing = dzNorth <= dzSouth ? "south" : "north";
      }
      ctx.placeSpec(
        grid,
        x,
        y,
        z,
        op.stairsBlock,
        seed,
        op.mask,
        { facing, half: "bottom" },
        ["facing", "half"],
        "hip_roof"
      );
      if (watertight && insideWalls && dist >= overhang && y - 1 >= minY) {
        if (op.backingBlock) {
          ctx.placeSpec(grid, x, y - 1, z, op.backingBlock, seed, "only_air", void 0, void 0, "hip_roof(backing)");
        } else if (backingSpec) {
          ctx.placeSpec(grid, x, y - 1, z, backingSpec, seed, "only_air", { type: "double" }, ["type"], "hip_roof(backing)");
        }
      }
    }
  }
}
function executeCompoundRoofOp(grid, op, ctx, seed) {
  const soffitSpec = op.soffitTrimBlock ?? op.stairsBlock;
  const backingSpec = op.backingBlock ?? op.gableWallBlock;
  const sectionsMeta = op.sections.map((sec, idx) => {
    const b = normalizeBoxBounds(sec.from, sec.to);
    const ov = sec.overhang ?? 1;
    const ridgeAxis = sec.ridgeAxis ?? (b.maxX - b.minX >= b.maxZ - b.minZ ? "x" : "z");
    return {
      idx,
      ...b,
      overhang: ov,
      style: sec.style ?? "gable",
      pitch: sec.pitch ?? "normal",
      ridgeAxis,
      openSet: new Set(sec.openGables ?? [])
    };
  });
  const envelope = /* @__PURE__ */ new Map();
  const coordsMap = /* @__PURE__ */ new Map();
  const isInsideAnyWallFootprint = (x, z) => sectionsMeta.some((s) => x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ);
  const isInsideOtherWallFootprint = (x, z, selfIdx) => sectionsMeta.some(
    (s) => s.idx !== selfIdx && x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ
  );
  for (const sec of sectionsMeta) {
    const ov = sec.overhang;
    const x0 = sec.minX - ov;
    const x1 = sec.maxX + ov;
    const z0 = sec.minZ - ov;
    const z1 = sec.maxZ + ov;
    if (sec.style === "hip") {
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      for (let z = z0; z <= z1; z++) {
        for (let x = x0; x <= x1; x++) {
          const dxLeft = x - x0;
          const dxRight = x1 - x;
          const dzNorth = z - z0;
          const dzSouth = z1 - z;
          const distX = Math.min(dxLeft, dxRight);
          const distZ = Math.min(dzNorth, dzSouth);
          const dist = Math.min(distX, distZ);
          const y = sec.minY + dist;
          const isCenterX = Math.abs(x - cx) < 0.25;
          const isCenterZ = Math.abs(z - cz) < 0.25;
          const isRidge = (isCenterX && (x1 - x0) % 2 === 0 && dist === distX || isCenterZ && (z1 - z0) % 2 === 0 && dist === distZ) && (isCenterX && distX <= distZ || isCenterZ && distZ <= distX);
          const facing = distX <= distZ ? dxLeft <= dxRight ? "east" : "west" : dzNorth <= dzSouth ? "south" : "north";
          const cand = {
            y,
            kind: isRidge ? "ridge_slab" : "stair",
            facing,
            slabType: isRidge ? "bottom" : void 0,
            isOuterEave: dist === 0 && ov > 0,
            isVergeEdge: false,
            insideSectionFootprint: x >= sec.minX && x <= sec.maxX && z >= sec.minZ && z <= sec.maxZ,
            sectionIdx: sec.idx
          };
          const key = `${x},${z}`;
          coordsMap.set(key, [x, z]);
          const prev = envelope.get(key);
          if (!prev || cand.y > prev.y || cand.y === prev.y && cand.kind === "ridge_slab") {
            envelope.set(key, cand);
          }
        }
      }
    } else {
      const spanMin = (sec.ridgeAxis === "z" ? sec.minX : sec.minZ) - ov;
      const spanMax = (sec.ridgeAxis === "z" ? sec.maxX : sec.maxZ) + ov;
      const alongMin = (sec.ridgeAxis === "z" ? sec.minZ : sec.minX) - ov;
      const alongMax = (sec.ridgeAxis === "z" ? sec.maxZ : sec.maxX) + ov;
      const endMin = sec.ridgeAxis === "z" ? sec.minZ : sec.minX;
      const endMax = sec.ridgeAxis === "z" ? sec.maxZ : sec.maxX;
      const minAlongDir = sec.ridgeAxis === "z" ? "north" : "west";
      const maxAlongDir = sec.ridgeAxis === "z" ? "south" : "east";
      const center = (spanMin + spanMax) / 2;
      for (let u = alongMin; u <= alongMax; u++) {
        if (u < endMin && sec.openSet.has(minAlongDir)) continue;
        if (u > endMax && sec.openSet.has(maxAlongDir)) continue;
        for (let s = spanMin; s <= spanMax; s++) {
          const wx = sec.ridgeAxis === "z" ? s : u;
          const wz = sec.ridgeAxis === "z" ? u : s;
          const distLeft = s - spanMin;
          const distRight = spanMax - s;
          const dist = Math.min(distLeft, distRight);
          const isLeftSide = s < center;
          const isApex = Math.abs(s - center) < 0.25 && (spanMax - spanMin) % 2 === 0;
          const facing = sec.ridgeAxis === "z" ? isLeftSide ? "east" : "west" : isLeftSide ? "south" : "north";
          let slopeY = sec.minY + dist;
          if (sec.pitch === "steep") slopeY = sec.minY + dist * 2;
          else if (sec.pitch === "shallow") slopeY = sec.minY + Math.floor(dist / 2);
          const kind = isApex ? "ridge_slab" : sec.pitch === "shallow" ? "slab" : sec.pitch === "steep" ? "steep_stair" : "stair";
          const cand = {
            y: slopeY,
            kind,
            facing,
            slabType: kind === "ridge_slab" ? "bottom" : kind === "slab" ? dist % 2 === 1 ? "top" : "bottom" : void 0,
            isOuterEave: dist === 0 && ov > 0 && kind === "stair",
            isVergeEdge: (u === alongMin || u === alongMax) && dist > 0 && kind === "stair",
            insideSectionFootprint: wx >= sec.minX && wx <= sec.maxX && wz >= sec.minZ && wz <= sec.maxZ,
            sectionIdx: sec.idx
          };
          const key = `${wx},${wz}`;
          coordsMap.set(key, [wx, wz]);
          const prev = envelope.get(key);
          if (!prev || cand.y > prev.y || cand.y === prev.y && cand.insideSectionFootprint && !prev.insideSectionFootprint) {
            envelope.set(key, cand);
          }
        }
      }
    }
  }
  const dirs4 = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1]
  ];
  for (const [key, cell] of envelope.entries()) {
    const [x, z] = coordsMap.get(key);
    const insideUnion = isInsideAnyWallFootprint(x, z);
    const baseMinY = sectionsMeta[cell.sectionIdx].minY;
    if (cell.kind === "ridge_slab") {
      if (backingSpec && cell.y - 1 >= baseMinY) {
        ctx.placeSpec(grid, x, cell.y - 1, z, backingSpec, seed, "only_air", void 0, void 0, "compound_roof");
      } else if (cell.y - 1 >= baseMinY) {
        ctx.placeSpec(grid, x, cell.y - 1, z, op.slabBlock, seed, "only_air", { type: "double" }, ["type"], "compound_roof");
      }
      ctx.placeSpec(grid, x, cell.y, z, op.slabBlock, seed, op.mask, { type: "bottom" }, ["type"], "compound_roof");
    } else if (cell.kind === "slab") {
      ctx.placeSpec(grid, x, cell.y, z, op.slabBlock, seed, op.mask, { type: cell.slabType ?? "bottom" }, ["type"], "compound_roof");
      if (insideUnion && backingSpec && cell.y - 1 >= baseMinY) {
        ctx.placeSpec(grid, x, cell.y - 1, z, backingSpec, seed, "only_air", void 0, void 0, "compound_roof");
      }
    } else {
      ctx.placeSpec(
        grid,
        x,
        cell.y,
        z,
        op.stairsBlock,
        seed,
        op.mask,
        { facing: cell.facing ?? "north", half: "bottom" },
        ["facing", "half"],
        "compound_roof"
      );
      let minNeighborY = cell.y;
      for (const [dx, dz] of dirs4) {
        const nb = envelope.get(`${x + dx},${z + dz}`);
        if (nb && nb.y < minNeighborY) minNeighborY = nb.y;
      }
      const dropDepth = cell.y - minNeighborY;
      if (dropDepth > 1 || insideUnion && cell.y > baseMinY) {
        const fillBottom = dropDepth > 1 ? minNeighborY : cell.y - 1;
        for (let fy = Math.max(baseMinY, fillBottom); fy <= cell.y - 1; fy++) {
          if (backingSpec) {
            ctx.placeSpec(grid, x, fy, z, backingSpec, seed, "only_air", void 0, void 0, "compound_roof(backing)");
          } else {
            ctx.placeSpec(grid, x, fy, z, op.slabBlock, seed, "only_air", { type: "double" }, ["type"], "compound_roof(backing)");
          }
        }
      }
      if (!insideUnion && cell.isOuterEave && cell.y - 1 >= 0 && cell.facing) {
        ctx.placeSpec(
          grid,
          x,
          cell.y - 1,
          z,
          soffitSpec,
          seed,
          "only_air",
          { facing: cell.facing, half: "top" },
          ["facing", "half"],
          "compound_roof(soffit)"
        );
      } else if (!insideUnion && cell.isVergeEdge && cell.y - 1 >= 0 && cell.facing) {
        ctx.placeSpec(
          grid,
          x,
          cell.y - 1,
          z,
          soffitSpec,
          seed,
          "only_air",
          { facing: oppositeDir(cell.facing), half: "top" },
          ["facing", "half"],
          "compound_roof(soffit)"
        );
      }
    }
  }
  if (op.gableWallBlock) {
    for (const sec of sectionsMeta) {
      if (sec.style !== "gable") continue;
      const minAlongDir = sec.ridgeAxis === "z" ? "north" : "west";
      const maxAlongDir = sec.ridgeAxis === "z" ? "south" : "east";
      const endWalls = [];
      if (!sec.openSet.has(minAlongDir)) {
        endWalls.push(sec.ridgeAxis === "z" ? sec.minZ : sec.minX);
      }
      if (!sec.openSet.has(maxAlongDir)) {
        endWalls.push(sec.ridgeAxis === "z" ? sec.maxZ : sec.maxX);
      }
      const wallMin = sec.ridgeAxis === "z" ? sec.minX : sec.minZ;
      const wallMax = sec.ridgeAxis === "z" ? sec.maxX : sec.maxZ;
      for (const u of endWalls) {
        for (let s = wallMin; s <= wallMax; s++) {
          const wx = sec.ridgeAxis === "z" ? s : u;
          const wz = sec.ridgeAxis === "z" ? u : s;
          if (isInsideOtherWallFootprint(wx, wz, sec.idx)) continue;
          const win = envelope.get(`${wx},${wz}`);
          if (!win) continue;
          for (let gy = sec.minY; gy <= win.y - 1; gy++) {
            ctx.placeSpec(grid, wx, gy, wz, op.gableWallBlock, seed, op.mask, void 0, void 0, "compound_roof(gable)");
          }
        }
      }
    }
  }
}
function executeArchOp(grid, op, ctx, seed) {
  const { minX, maxX, minY, maxY, minZ, maxZ } = normalizeBoxBounds(op.from, op.to);
  const spanAlongX = maxX - minX >= maxZ - minZ;
  const spanMin = spanAlongX ? minX : minZ;
  const spanMax = spanAlongX ? maxX : maxZ;
  const depthMin = spanAlongX ? minZ : minX;
  const depthMax = spanAlongX ? maxZ : maxX;
  const halfSpan = Math.max(1, (spanMax - spanMin) / 2);
  const centerS = (spanMin + spanMax) / 2;
  const archHeight = Math.max(1, maxY - minY);
  const springY = minY + Math.floor(archHeight * 0.45);
  const curveH = Math.max(1, maxY - springY);
  for (let d = depthMin; d <= depthMax; d++) {
    for (let s = spanMin; s <= spanMax; s++) {
      const normX = Math.abs(s - centerS) / halfSpan;
      let archY;
      if (op.style === "pointed_gothic") {
        archY = springY + curveH * Math.pow(Math.max(0, 1 - normX), 0.72);
      } else if (op.style === "segmental") {
        archY = springY + curveH * Math.sqrt(Math.max(0, 1 - normX * normX * 0.75));
      } else {
        archY = springY + curveH * Math.sqrt(Math.max(0, 1 - normX * normX));
      }
      const archIntY = Math.round(archY);
      for (let y = minY; y <= maxY; y++) {
        const wx = spanAlongX ? s : d;
        const wz = spanAlongX ? d : s;
        const isJamb = s === spanMin || s === spanMax;
        if (isJamb || y > archIntY) {
          ctx.placeSpec(grid, wx, y, wz, op.block, seed, op.mask, void 0, void 0, "arch");
        } else if (y === archIntY && op.trimStairs && s !== spanMin && s !== spanMax && Math.abs(s - centerS) >= 0.8) {
          const trimFacing = spanAlongX ? s < centerS ? "west" : "east" : s < centerS ? "north" : "south";
          ctx.placeSpec(
            grid,
            wx,
            y,
            wz,
            op.trimStairs,
            seed,
            op.mask,
            { facing: trimFacing, half: "top" },
            ["facing", "half"],
            "arch"
          );
        } else if (op.carveInterior !== false && y < archIntY) {
          ctx.placeState(grid, wx, y, wz, AIR_STATE, op.mask, void 0, "arch");
        }
      }
    }
  }
}
function executeStairsRunOp(grid, op, ctx, seed) {
  const [fx, fy, fz] = op.from;
  const [dx, , dz] = dirOffset(op.direction);
  const sideDir = rotateHorizontalDir(op.direction, 1);
  const [sx, , sz] = dirOffset(sideDir);
  const width = op.width ?? 1;
  const headroom = op.headroomClear ?? 3;
  const landingStart = op.landingStart ?? 0;
  const landingEnd = op.landingEnd ?? 0;
  const protect = op.protectClearance !== false;
  for (let l = 1; l <= landingStart; l++) {
    const lx = fx - dx * l;
    const lz = fz - dz * l;
    for (let w = 0; w < width; w++) {
      const wx = lx + sx * w;
      const wz = lz + sz * w;
      if (op.supportBlock && fy - 1 >= 0) {
        ctx.placeSpec(grid, wx, fy - 1, wz, op.supportBlock, seed, op.mask, void 0, void 0, "stairs_run(landing)");
      }
      for (let h = 0; h < Math.max(2, headroom); h++) {
        ctx.placeState(grid, wx, fy + h, wz, AIR_STATE, void 0, void 0, "stairs_run");
        if (protect) ctx.registerClearance(grid, wx, fy + h, wz, "stairs_run entry landing", "block");
      }
    }
  }
  for (let i = 0; i < op.steps; i++) {
    const cx = fx + dx * i;
    const cy = fy + i;
    const cz = fz + dz * i;
    for (let w = 0; w < width; w++) {
      const wx = cx + sx * w;
      const wz = cz + sz * w;
      if (op.supportBlock) {
        for (let sy = fy; sy < cy; sy++) {
          ctx.placeSpec(grid, wx, sy, wz, op.supportBlock, seed, op.mask, void 0, void 0, "stairs_run");
        }
      }
      ctx.placeSpec(
        grid,
        wx,
        cy,
        wz,
        op.stairsBlock,
        seed,
        op.mask,
        { facing: op.direction, half: "bottom" },
        ["facing", "half"],
        "stairs_run"
      );
      for (let h = 1; h <= headroom; h++) {
        ctx.placeState(grid, wx, cy + h, wz, AIR_STATE, void 0, void 0, "stairs_run");
        if (protect) {
          ctx.registerClearance(grid, wx, cy + h, wz, "stairs_run headroom", "block");
        }
      }
    }
    if (op.railingBlock) {
      const leftRailX = cx - sx;
      const leftRailZ = cz - sz;
      const rightRailX = cx + sx * width;
      const rightRailZ = cz + sz * width;
      ctx.placeSpec(grid, leftRailX, cy + 1, leftRailZ, op.railingBlock, seed, "only_air", void 0, void 0, "stairs_run(rail)");
      ctx.placeSpec(grid, rightRailX, cy + 1, rightRailZ, op.railingBlock, seed, "only_air", void 0, void 0, "stairs_run(rail)");
    }
  }
  const topY = fy + op.steps - 1;
  for (let l = 0; l < landingEnd; l++) {
    const lx = fx + dx * (op.steps + l);
    const lz = fz + dz * (op.steps + l);
    for (let w = 0; w < width; w++) {
      const wx = lx + sx * w;
      const wz = lz + sz * w;
      if (op.supportBlock) {
        ctx.placeSpec(grid, wx, topY, wz, op.supportBlock, seed, op.mask, void 0, void 0, "stairs_run(top_landing)");
      }
      for (let h = 1; h <= Math.max(2, headroom); h++) {
        ctx.placeState(grid, wx, topY + h, wz, AIR_STATE, void 0, void 0, "stairs_run");
        if (protect) ctx.registerClearance(grid, wx, topY + h, wz, "stairs_run exit landing", "block");
      }
    }
  }
}
function tangentToFacing(dx, dz, cw) {
  const tx = cw ? -dz : dz;
  const tz = cw ? dx : -dx;
  if (Math.abs(tx) >= Math.abs(tz)) {
    return tx >= 0 ? "east" : "west";
  }
  return tz >= 0 ? "south" : "north";
}
function executeSpiralStairsOp(grid, op, ctx, seed) {
  const [cx, cy, cz] = op.center;
  const radius = op.radius ?? 2;
  const cw = op.clockwise !== false;
  const stepsPerTurn = op.stepsPerTurn ?? (radius <= 2 ? 8 : 12);
  const protect = op.protectClearance !== false;
  const startAngleRad = (op.startAngle ?? 0) * Math.PI / 180;
  const floorSet = new Set(op.floors ?? []);
  const maxFloorDy = op.floors && op.floors.length > 0 ? Math.max(...op.floors.map((fy) => fy - cy)) : -1;
  const totalLevels = Math.max(op.height, maxFloorDy + 1);
  for (let dy = 0; dy < totalLevels; dy++) {
    ctx.placeSpec(grid, cx, cy + dy, cz, op.pillarBlock, seed, op.mask, void 0, void 0, "spiral_stairs");
  }
  const detectExitDirsAtFloor = (stepY) => {
    if (op.exitDirs && op.exitDirs.length > 0) return op.exitDirs;
    const dirs = /* @__PURE__ */ new Set();
    const cardinals = [
      { dir: "north", dx: 0, dz: -1 },
      { dir: "south", dx: 0, dz: 1 },
      { dir: "east", dx: 1, dz: 0 },
      { dir: "west", dx: -1, dz: 0 }
    ];
    for (const z of Object.values(ctx.resolvedZones)) {
      for (const opn of z.openings ?? []) {
        if (opn.kind === "window") continue;
        if (Math.abs(opn.pos[1] - (stepY + 1)) > 1 && Math.abs(opn.pos[1] - stepY) > 1) continue;
        const ox = opn.pos[0] - cx;
        const oz = opn.pos[2] - cz;
        if (Math.hypot(ox, oz) > radius + 3.5) continue;
        if (Math.abs(ox) >= Math.abs(oz)) {
          dirs.add(ox >= 0 ? "east" : "west");
        } else {
          dirs.add(oz >= 0 ? "south" : "north");
        }
      }
    }
    let solidSides = 0;
    const openCandidates = [];
    for (const c of cardinals) {
      let wallBlocked = false;
      let hasOpening = false;
      for (const dist of [radius + 1, radius + 2]) {
        const ex = cx + c.dx * dist;
        const ez = cz + c.dz * dist;
        if (!grid.inBounds(ex, stepY + 1, ez) || !grid.inBounds(ex, stepY + 2, ez)) continue;
        const b1 = grid.getName(ex, stepY + 1, ez);
        const b2 = grid.getName(ex, stepY + 2, ez);
        const pass1 = b1 === "minecraft:air" || b1.endsWith("_door");
        const pass2 = b2 === "minecraft:air" || b2.endsWith("_door");
        const hasRoomFloor = grid.inBounds(cx + c.dx * (radius + 2), stepY, cz + c.dz * (radius + 2)) && !grid.isAir(cx + c.dx * (radius + 2), stepY, cz + c.dz * (radius + 2));
        if (!pass1 || !pass2) {
          wallBlocked = true;
          break;
        }
        if (pass1 && pass2 && hasRoomFloor) {
          hasOpening = true;
        }
      }
      if (wallBlocked) solidSides++;
      else if (hasOpening) openCandidates.push(c.dir);
    }
    if (solidSides >= 2) {
      for (const d of openCandidates) dirs.add(d);
    }
    return Array.from(dirs);
  };
  const sectors = Array.from({ length: stepsPerTurn }, () => []);
  const rMax = Math.ceil(radius + 0.35);
  for (let dz = -rMax; dz <= rMax; dz++) {
    for (let dx = -rMax; dx <= rMax; dx++) {
      const dist = Math.hypot(dx, dz);
      if (dist <= 0.5 || dist > radius + 0.35) continue;
      let theta = Math.atan2(dx, -dz);
      if (!cw) theta = -theta;
      theta -= startAngleRad;
      const twoPi = Math.PI * 2;
      const norm = (theta % twoPi + twoPi) % twoPi;
      const sector = Math.floor(norm / twoPi * stepsPerTurn) % stepsPerTurn;
      sectors[sector].push({
        dx,
        dz,
        dist,
        facing: tangentToFacing(dx, dz, cw)
      });
    }
  }
  const exitClearKeys = /* @__PURE__ */ new Set();
  const deferredClearances = [];
  for (let dy = 0; dy < totalLevels; dy++) {
    const s = dy % stepsPerTurn;
    const stepY = cy + dy;
    const cells = sectors[s];
    const isFloorLanding = floorSet.has(stepY);
    for (const cell of cells) {
      const tx = cx + cell.dx;
      const tz = cz + cell.dz;
      for (let h = 1; h <= 3; h++) {
        ctx.placeState(grid, tx, stepY + h, tz, AIR_STATE, void 0, void 0, "spiral_stairs");
        if (protect) {
          deferredClearances.push([tx, stepY + h, tz, "spiral_stairs headroom"]);
        }
      }
      if (isFloorLanding) {
        const landingBlock = op.slabBlock ?? op.pillarBlock;
        ctx.placeSpec(
          grid,
          tx,
          stepY,
          tz,
          landingBlock,
          seed,
          op.mask,
          op.slabBlock ? { type: "double" } : void 0,
          op.slabBlock ? ["type"] : void 0,
          "spiral_stairs(landing)"
        );
      } else if (cell.dist <= 1.55 || !op.slabBlock) {
        ctx.placeSpec(
          grid,
          tx,
          stepY,
          tz,
          op.stairsBlock,
          seed,
          op.mask,
          { facing: cell.facing, half: "bottom" },
          ["facing", "half"],
          "spiral_stairs"
        );
      } else {
        ctx.placeSpec(
          grid,
          tx,
          stepY,
          tz,
          op.slabBlock,
          seed,
          op.mask,
          { type: "bottom" },
          ["type"],
          "spiral_stairs"
        );
      }
      if (dy > 0 && stepY - 1 >= cy) {
        const underBlock = op.slabBlock ?? op.stairsBlock;
        ctx.placeSpec(
          grid,
          tx,
          stepY - 1,
          tz,
          underBlock,
          seed,
          "only_air",
          op.slabBlock ? { type: "top" } : { facing: cell.facing, half: "top" },
          op.slabBlock ? ["type"] : ["facing", "half"],
          "spiral_stairs(underside)"
        );
      }
    }
    if (isFloorLanding) {
      const bridgeBlock = op.slabBlock ?? op.pillarBlock;
      const exitDirs = detectExitDirsAtFloor(stepY);
      const hasLowerSteps = dy > 0;
      const hasUpperSteps = dy + 1 < totalLevels;
      const blockedSectors = /* @__PURE__ */ new Set();
      if (hasLowerSteps) {
        blockedSectors.add((s - 1 + stepsPerTurn) % stepsPerTurn);
        blockedSectors.add((s - 2 + stepsPerTurn) % stepsPerTurn);
        blockedSectors.add((s - 3 + stepsPerTurn) % stepsPerTurn);
      }
      if (hasUpperSteps) {
        blockedSectors.add((s + 1) % stepsPerTurn);
        blockedSectors.add((s + 2) % stepsPerTurn);
        blockedSectors.add((s + 3) % stepsPerTurn);
      }
      if (exitDirs.length > 0) {
        for (let secIdx = 0; secIdx < stepsPerTurn; secIdx++) {
          if (blockedSectors.has(secIdx)) continue;
          for (const lcell of sectors[secIdx]) {
            const lx = cx + lcell.dx;
            const lz = cz + lcell.dz;
            ctx.placeSpec(
              grid,
              lx,
              stepY,
              lz,
              bridgeBlock,
              seed,
              op.mask,
              op.slabBlock ? { type: "double" } : void 0,
              op.slabBlock ? ["type"] : void 0,
              "spiral_stairs(landing_ring)"
            );
            for (let h = 1; h <= 3; h++) {
              ctx.placeState(grid, lx, stepY + h, lz, AIR_STATE, void 0, void 0, "spiral_stairs(landing_ring)");
              if (protect) {
                deferredClearances.push([lx, stepY + h, lz, "spiral_stairs landing headroom"]);
              }
            }
          }
        }
        for (const ed of exitDirs) {
          const [edx, , edz] = dirOffset(ed);
          for (let dist = radius; dist <= radius + 1; dist++) {
            const bx = cx + edx * dist;
            const bz = cz + edz * dist;
            if (dist === radius && hasLowerSteps) {
              const bBelow1 = grid.inBounds(bx, stepY - 1, bz) && grid.getName(bx, stepY - 1, bz).endsWith("_stairs");
              const bBelow2 = grid.inBounds(bx, stepY - 2, bz) && grid.getName(bx, stepY - 2, bz).endsWith("_stairs");
              if (bBelow1 || bBelow2) continue;
            }
            exitClearKeys.add(`${bx},${stepY + 1},${bz}`);
            exitClearKeys.add(`${bx},${stepY + 2},${bz}`);
            ctx.placeSpec(
              grid,
              bx,
              stepY,
              bz,
              bridgeBlock,
              seed,
              op.mask,
              op.slabBlock ? { type: "double" } : void 0,
              op.slabBlock ? ["type"] : void 0,
              "spiral_stairs(exit)"
            );
            for (let h = 1; h <= 3; h++) {
              ctx.placeState(grid, bx, stepY + h, bz, AIR_STATE, void 0, void 0, "spiral_stairs(exit)");
              if (protect) {
                deferredClearances.push([bx, stepY + h, bz, "spiral_stairs floor exit"]);
              }
            }
          }
        }
      } else {
        const midAngle = (s + 0.5) / stepsPerTurn * Math.PI * 2;
        const effAngle = (cw ? midAngle : -midAngle) + startAngleRad;
        const ex = cx + Math.round(Math.sin(effAngle) * (radius + 1));
        const ez = cz + Math.round(-Math.cos(effAngle) * (radius + 1));
        exitClearKeys.add(`${ex},${stepY + 1},${ez}`);
        ctx.placeSpec(
          grid,
          ex,
          stepY,
          ez,
          bridgeBlock,
          seed,
          op.mask,
          op.slabBlock ? { type: "double" } : void 0,
          op.slabBlock ? ["type"] : void 0,
          "spiral_stairs(exit)"
        );
        for (let h = 1; h <= 3; h++) {
          ctx.placeState(grid, ex, stepY + h, ez, AIR_STATE, void 0, void 0, "spiral_stairs(exit)");
          if (protect) {
            deferredClearances.push([ex, stepY + h, ez, "spiral_stairs floor exit"]);
          }
        }
      }
    }
    if (op.railingBlock && !isFloorLanding) {
      const nearFloorExit = floorSet.has(stepY) || floorSet.has(stepY + 1) || floorSet.has(stepY - 1);
      if (!nearFloorExit) {
        for (const cell of cells) {
          if (cell.dist >= radius - 0.35) {
            const nx = Math.sign(cell.dx);
            const nz = Math.sign(cell.dz);
            const rx = cx + cell.dx + nx;
            const rz = cz + cell.dz + nz;
            if (exitClearKeys.has(`${rx},${stepY + 1},${rz}`)) continue;
            ctx.placeSpec(grid, rx, stepY + 1, rz, op.railingBlock, seed, "only_air", void 0, void 0, "spiral_stairs(rail)");
          }
        }
      }
    }
  }
  for (const [qx, qy, qz, label] of deferredClearances) {
    if (grid.inBounds(qx, qy, qz) && grid.isAir(qx, qy, qz)) {
      ctx.registerClearance(grid, qx, qy, qz, label, "block");
    }
  }
}
function executeDoorOp(grid, op, ctx, seed) {
  const [x, y, z] = op.pos;
  const baseProps = {
    facing: op.facing,
    hinge: op.hinge ?? "left",
    open: op.open ? "true" : "false"
  };
  ctx.placeSpec(
    grid,
    x,
    y,
    z,
    op.block,
    seed,
    op.mask,
    { ...baseProps, half: "lower" },
    ["facing", "hinge", "open", "half"],
    "door"
  );
  ctx.placeSpec(
    grid,
    x,
    y + 1,
    z,
    op.block,
    seed,
    op.mask,
    { ...baseProps, half: "upper" },
    ["facing", "hinge", "open", "half"],
    "door"
  );
  if (!op.openHeader && grid.inBounds(x, y + 2, z) && grid.isAir(x, y + 2, z)) {
    const wallAlongX = op.facing === "north" || op.facing === "south";
    const perpOffsets = wallAlongX ? [[-1, 0], [1, 0], [-2, 0], [2, 0]] : [[0, -1], [0, 1], [0, -2], [0, 2]];
    let flankingWallState = null;
    for (const [pdx, pdz] of perpOffsets) {
      const fx2 = x + pdx;
      const fz2 = z + pdz;
      if (!grid.inBounds(fx2, y + 2, fz2)) continue;
      const cand = grid.get(fx2, y + 2, fz2);
      if (cand.name !== "minecraft:air" && !cand.name.endsWith("_door") && !cand.name.endsWith("_pane") && !cand.name.endsWith("_carpet") && !cand.name.includes("torch")) {
        flankingWallState = cand;
        break;
      }
    }
    if (op.lintelBlock) {
      ctx.placeSpec(grid, x, y + 2, z, op.lintelBlock, seed, "only_air", void 0, void 0, "door(lintel)");
    } else if (flankingWallState) {
      ctx.placeState(grid, x, y + 2, z, flankingWallState, "only_air", void 0, "door(lintel)");
    }
  }
  const [fx, , fz] = dirOffset(op.facing);
  const [bx, , bz] = dirOffset(oppositeDir(op.facing));
  for (const [px, pz] of [
    [x + fx, z + fz],
    [x + bx, z + bz]
  ]) {
    ctx.registerClearance(grid, px, y, pz, `door entry [${x},${y},${z}]`, "warn");
    ctx.registerClearance(grid, px, y + 1, pz, `door entry [${x},${y},${z}]`, "warn");
  }
}
function executeBedOp(grid, op, ctx, seed) {
  const [fx, fy, fz] = op.footPos;
  const [dx, , dz] = dirOffset(op.facing);
  const bedId = op.color.endsWith("_bed") ? op.color : `${op.color}_bed`;
  ctx.placeSpec(
    grid,
    fx,
    fy,
    fz,
    bedId,
    seed,
    op.mask,
    { facing: op.facing, part: "foot" },
    ["facing", "part"],
    "bed"
  );
  ctx.placeSpec(
    grid,
    fx + dx,
    fy,
    fz + dz,
    bedId,
    seed,
    op.mask,
    { facing: op.facing, part: "head" },
    ["facing", "part"],
    "bed"
  );
}
function executeDoubleChestOp(grid, op, ctx, seed) {
  const [lx, ly, lz] = op.leftPos;
  const partnerDir = rotateHorizontalDir(op.facing, 1);
  const [dx, , dz] = dirOffset(partnerDir);
  const chestId = op.trapped ? "minecraft:trapped_chest" : "minecraft:chest";
  ctx.placeSpec(
    grid,
    lx,
    ly,
    lz,
    chestId,
    seed,
    op.mask,
    { facing: op.facing, type: "left" },
    ["facing", "type"],
    "double_chest"
  );
  ctx.placeSpec(
    grid,
    lx + dx,
    ly,
    lz + dz,
    chestId,
    seed,
    op.mask,
    { facing: op.facing, type: "right" },
    ["facing", "type"],
    "double_chest"
  );
  if (op.items && op.items.length > 0) {
    const used = /* @__PURE__ */ new Set();
    for (const it of op.items) {
      if (it.slot !== void 0) used.add(it.slot);
    }
    let nextSlot = 0;
    const rightItems = [];
    const leftItems = [];
    for (const it of op.items) {
      let slot = it.slot;
      if (slot === void 0) {
        while (used.has(nextSlot) && nextSlot < 54) nextSlot++;
        slot = Math.min(nextSlot, 53);
        used.add(slot);
        nextSlot++;
      }
      const normId = it.id.startsWith("minecraft:") ? it.id : `minecraft:${it.id}`;
      const entry = {
        slot: slot < 27 ? slot : slot - 27,
        id: normId,
        count: it.count,
        ...it.customName ? { customName: it.customName } : {}
      };
      if (slot < 27) rightItems.push(entry);
      else leftItems.push(entry);
    }
    if (rightItems.length > 0) {
      grid.setTileEntity([lx + dx, ly, lz + dz], { id: chestId, items: rightItems });
    }
    if (leftItems.length > 0) {
      grid.setTileEntity([lx, ly, lz], { id: chestId, items: leftItems });
    }
  }
}

// src/core/compiler/ops-redstone.ts
function canonicalBlockEntityId(blockName) {
  const n = blockName.startsWith("minecraft:") ? blockName : `minecraft:${blockName}`;
  if (n.endsWith("_shulker_box") || n === "minecraft:shulker_box") return "minecraft:shulker_box";
  if (n === "minecraft:spawner") return "minecraft:mob_spawner";
  if (n.endsWith("_hanging_sign")) return "minecraft:hanging_sign";
  if (n.endsWith("_sign")) return "minecraft:sign";
  if (n.endsWith("_banner")) return "minecraft:banner";
  if (n.endsWith("_bed")) return "minecraft:bed";
  return n;
}
function normalizeItemStacks(rawItems, maxSlots = 54) {
  const used = /* @__PURE__ */ new Set();
  for (const it of rawItems) {
    if (it.slot !== void 0) used.add(it.slot);
  }
  let nextSlot = 0;
  const out = [];
  for (const it of rawItems) {
    let slot = it.slot;
    if (slot === void 0) {
      while (used.has(nextSlot) && nextSlot < maxSlots) nextSlot++;
      slot = Math.min(nextSlot, maxSlots - 1);
      used.add(slot);
      nextSlot++;
    }
    out.push({
      slot,
      id: it.id.startsWith("minecraft:") ? it.id : `minecraft:${it.id}`,
      count: it.count,
      ...it.customName ? { customName: it.customName } : {}
    });
  }
  return out;
}
function deltaToDir6(dx, dy, dz) {
  if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) !== 1) return null;
  if (dx === 1) return "east";
  if (dx === -1) return "west";
  if (dy === 1) return "up";
  if (dy === -1) return "down";
  if (dz === 1) return "south";
  if (dz === -1) return "north";
  return null;
}
function executeSignOp(grid, op, ctx, seed) {
  const [x, y, z] = op.pos;
  const props = {};
  const locks = [];
  if (op.facing) {
    props.facing = op.facing;
    locks.push("facing");
  } else if (op.rotation !== void 0) {
    props.rotation = String(op.rotation);
    locks.push("rotation");
  }
  const propStr = Object.entries(props).map(([k, v]) => `${k}=${v}`).join(",");
  const rawBlock = propStr ? `${op.block}[${propStr}]` : op.block;
  const placed = ctx.placeSpec(grid, x, y, z, rawBlock, seed, op.mask, void 0, locks, "sign");
  if (placed) {
    const isHanging = op.block.includes("hanging_sign");
    grid.setTileEntity([x, y, z], {
      id: isHanging ? "minecraft:hanging_sign" : "minecraft:sign",
      signLines: [...op.lines, "", "", "", ""].slice(0, 4)
    });
  }
}
function executeContainerOp(grid, op, ctx, seed) {
  const [x, y, z] = op.pos;
  const overrideProps = {};
  const locks = [];
  if (op.facing) {
    overrideProps.facing = op.facing;
    locks.push("facing");
  }
  const placed = ctx.placeSpec(
    grid,
    x,
    y,
    z,
    op.block,
    seed,
    op.mask,
    overrideProps,
    locks,
    "container"
  );
  if (placed) {
    const placedState = grid.get(x, y, z);
    grid.setTileEntity([x, y, z], {
      id: canonicalBlockEntityId(placedState.name),
      items: normalizeItemStacks(op.items)
    });
  }
}
function executeRedstoneComponentOp(grid, op, ctx, seed) {
  const [x, y, z] = op.pos;
  switch (op.kind) {
    case "repeater": {
      const sigDir = op.signalDir ?? "north";
      const facing = oppositeDir(sigDir);
      ctx.placeSpec(
        grid,
        x,
        y,
        z,
        "minecraft:repeater",
        seed,
        op.mask,
        {
          facing,
          delay: String(op.delay ?? 1),
          locked: op.locked ? "true" : "false"
        },
        ["facing", "delay", "locked"],
        "redstone_component(repeater)"
      );
      break;
    }
    case "comparator": {
      const facing = op.readsFrom ?? (op.signalDir ? oppositeDir(op.signalDir) : "north");
      ctx.placeSpec(
        grid,
        x,
        y,
        z,
        "minecraft:comparator",
        seed,
        op.mask,
        {
          facing,
          mode: op.mode ?? "compare"
        },
        ["facing", "mode"],
        "redstone_component(comparator)"
      );
      break;
    }
    case "observer": {
      const facing = op.watches ?? "north";
      ctx.placeSpec(
        grid,
        x,
        y,
        z,
        "minecraft:observer",
        seed,
        op.mask,
        { facing },
        ["facing"],
        "redstone_component(observer)"
      );
      break;
    }
    case "piston":
    case "sticky_piston": {
      const facing = op.pushesTo ?? op.signalDir ?? "north";
      ctx.placeSpec(
        grid,
        x,
        y,
        z,
        `minecraft:${op.kind}`,
        seed,
        op.mask,
        { facing },
        ["facing"],
        `redstone_component(${op.kind})`
      );
      break;
    }
    case "dispenser":
    case "dropper": {
      const facing = op.firesTo ?? op.pushesTo ?? op.signalDir ?? "north";
      const placed = ctx.placeSpec(
        grid,
        x,
        y,
        z,
        `minecraft:${op.kind}`,
        seed,
        op.mask,
        { facing },
        ["facing"],
        `redstone_component(${op.kind})`
      );
      if (placed && op.items && op.items.length > 0) {
        grid.setTileEntity([x, y, z], {
          id: `minecraft:${op.kind}`,
          items: normalizeItemStacks(op.items, 9)
        });
      }
      break;
    }
    case "hopper": {
      const facing = op.outputsTo ?? "down";
      const placed = ctx.placeSpec(
        grid,
        x,
        y,
        z,
        "minecraft:hopper",
        seed,
        op.mask,
        { facing },
        ["facing"],
        "redstone_component(hopper)"
      );
      if (placed && op.items && op.items.length > 0) {
        grid.setTileEntity([x, y, z], {
          id: "minecraft:hopper",
          items: normalizeItemStacks(op.items, 5)
        });
      }
      break;
    }
    case "crafter": {
      const front = op.firesTo ?? op.pushesTo ?? "north";
      const orientation = front === "up" ? "up_north" : front === "down" ? "down_north" : `${front}_up`;
      const placed = ctx.placeSpec(
        grid,
        x,
        y,
        z,
        "minecraft:crafter",
        seed,
        op.mask,
        { orientation },
        ["orientation"],
        "redstone_component(crafter)"
      );
      if (placed && (op.items && op.items.length > 0 || op.disabledSlots && op.disabledSlots.length > 0)) {
        grid.setTileEntity([x, y, z], {
          id: "minecraft:crafter",
          items: op.items ? normalizeItemStacks(op.items, 9) : [],
          disabledSlots: op.disabledSlots ? [...op.disabledSlots] : void 0
        });
      }
      break;
    }
    case "copper_bulb": {
      const props = { lit: op.lit ? "true" : "false" };
      const locks = ["lit"];
      if (op.powered !== void 0) {
        props.powered = op.powered ? "true" : "false";
        locks.push("powered");
      }
      ctx.placeSpec(
        grid,
        x,
        y,
        z,
        "minecraft:copper_bulb",
        seed,
        op.mask,
        props,
        locks,
        "redstone_component(copper_bulb)"
      );
      break;
    }
  }
}
function executeRailTrackOp(grid, op, ctx, seed) {
  const poweredSet = new Set(op.poweredIndices ?? []);
  const detectorSet = new Set(op.detectorIndices ?? []);
  const activatorSet = new Set(op.activatorIndices ?? []);
  for (let i = 0; i < op.path.length; i++) {
    const [rx, ry, rz] = op.path[i];
    if (op.supportBlock && ry > 0) {
      ctx.placeSpec(
        grid,
        rx,
        ry - 1,
        rz,
        op.supportBlock,
        seed + i,
        "only_air",
        void 0,
        void 0,
        "rail_track(support)"
      );
    }
    let railBlock = "minecraft:rail";
    if (poweredSet.has(i)) railBlock = "minecraft:powered_rail";
    else if (detectorSet.has(i)) railBlock = "minecraft:detector_rail";
    else if (activatorSet.has(i)) railBlock = "minecraft:activator_rail";
    ctx.placeSpec(
      grid,
      rx,
      ry,
      rz,
      railBlock,
      seed + i,
      op.mask,
      void 0,
      void 0,
      "rail_track"
    );
  }
}
function executeHopperChainOp(grid, op, ctx, seed) {
  for (let i = 0; i < op.path.length; i++) {
    const cur = op.path[i];
    const nextTarget = i < op.path.length - 1 ? op.path[i + 1] : op.into;
    const dx = nextTarget[0] - cur[0];
    const dy = nextTarget[1] - cur[1];
    const dz = nextTarget[2] - cur[2];
    const dir = deltaToDir6(dx, dy, dz);
    if (!dir || dir === "up") {
      ctx.warnings.push({
        severity: "error",
        code: "INVALID_HOPPER_CHAIN",
        pos: cur,
        block: "minecraft:hopper",
        message: dir === "up" ? `Hopper at [${cur.join(", ")}] cannot push upward into [${nextTarget.join(", ")}].` : `Hopper at [${cur.join(", ")}] is not orthogonally adjacent to target [${nextTarget.join(", ")}].`,
        suggestion: "Ensure consecutive hopper_chain coordinates differ by 1 step on X, Z, or -Y."
      });
      continue;
    }
    ctx.placeSpec(
      grid,
      cur[0],
      cur[1],
      cur[2],
      "minecraft:hopper",
      seed,
      op.mask,
      { facing: dir },
      ["facing"],
      "hopper_chain"
    );
  }
}
function executeWaterStreamOp(grid, op, ctx, seed) {
  const [sx, sy, sz] = op.source;
  const [dx, , dz] = dirOffset(op.direction);
  const length = op.length ?? 8;
  for (let i = 0; i < length; i++) {
    const wx = sx + dx * i;
    const wz = sz + dz * i;
    if (op.channelBlock) {
      ctx.placeSpec(
        grid,
        wx,
        sy - 1,
        wz,
        op.channelBlock,
        seed,
        op.mask,
        void 0,
        void 0,
        "water_stream(channel)"
      );
    }
    ctx.placeSpec(
      grid,
      wx,
      sy,
      wz,
      "minecraft:water",
      seed,
      op.mask,
      { level: String(i) },
      ["level"],
      "water_stream"
    );
  }
}

// src/core/compiler/ops-interior.ts
function isWindowBlockName(name) {
  return name === "minecraft:glass" || name === "minecraft:tinted_glass" || name.endsWith("_stained_glass") || name === "minecraft:glass_pane" || name.endsWith("_stained_glass_pane") || name === "minecraft:iron_bars";
}
function isDoorOrOpeningBlockName(name) {
  return name.endsWith("_door") || name.endsWith("_fence_gate");
}
function isStairBlockName(name) {
  return name.endsWith("_stairs");
}
function isWalkableFloorStair(state) {
  return state.name.endsWith("_stairs") && state.properties.half !== "top";
}
function computeLayersSize(layers) {
  const sy = Math.max(1, layers.length);
  let sz = 1;
  let sx = 1;
  for (let y = 0; y < layers.length; y++) {
    const slice = layers[y];
    if (slice.length > sz) sz = slice.length;
    for (let z = 0; z < slice.length; z++) {
      if (slice[z].length > sx) sx = slice[z].length;
    }
  }
  return [sx, sy, sz];
}
function resolveComponentDefinition(comp) {
  const front = comp.front ?? "south";
  if (comp.layers && comp.key) {
    const size = comp.size ?? computeLayersSize(comp.layers);
    const layerOp = {
      op: "layers",
      at: [0, 0, 0],
      key: comp.key,
      layers: comp.layers,
      rotate: 0,
      mirror: "none"
    };
    const ops = comp.ops ? [layerOp, ...comp.ops] : [layerOp];
    return { size, ops, front };
  }
  return {
    size: comp.size ?? [1, 1, 1],
    ops: comp.ops ?? [],
    front
  };
}
function executeLayersOp(grid, op, ctx, seed) {
  const size = computeLayersSize(op.layers);
  const rot = op.rotate ?? 0;
  const mir = op.mirror ?? "none";
  for (let dy = 0; dy < op.layers.length; dy++) {
    const slice = op.layers[dy];
    for (let dz = 0; dz < slice.length; dz++) {
      const row = slice[dz];
      for (let dx = 0; dx < row.length; dx++) {
        const ch = row[dx];
        if (ch === "." || ch === " ") continue;
        const [tx, ty, tz] = transformCoord([dx, dy, dz], size, rot, mir);
        const wx = op.at[0] + tx;
        const wy = op.at[1] + ty;
        const wz = op.at[2] + tz;
        if (ch === "_") {
          ctx.placeState(grid, wx, wy, wz, AIR_STATE, op.mask, void 0, "layers");
          continue;
        }
        const spec = op.key[ch];
        if (!spec) {
          throw new Error(
            `Unknown symbol "${ch}" in layers op at (layer ${dy}, row ${dz}, col ${dx}). Defined keys: [${Object.keys(op.key).join(", ")}]`
          );
        }
        const parsed = ctx.resolveBlockSpec(spec, seed, wx, wy, wz);
        const transformed = transformBlockState(parsed.state, rot, mir);
        ctx.placeState(grid, wx, wy, wz, transformed, op.mask, parsed.explicitKeys, "layers");
      }
    }
  }
}
function xzKey(x, z) {
  return `${x},${z}`;
}
function isCeilingBlocker(name) {
  if (isAirName(name)) return false;
  if (name === "minecraft:chain" || name === "minecraft:lantern" || name === "minecraft:soul_lantern" || name.includes("torch") || name.endsWith("_carpet") || name.endsWith("_banner") || name.endsWith("_sign") || name.endsWith("candle") || name === "minecraft:end_rod") {
    return false;
  }
  return true;
}
function analyzeZoneShell(grid, zone) {
  const [x0, y0, z0] = zone.from;
  const [x1, y1, z1] = zone.to;
  const rawFloorY = zone.floorY ?? y0;
  const scanTopY = Math.min(grid.size[1] - 1, Math.max(y1, rawFloorY + 2));
  const probeWallTopY = Math.min(scanTopY, rawFloorY + 3);
  const probeWallStartY = Math.min(probeWallTopY, rawFloorY + 1);
  const hasWallOnPlane = (side) => {
    let total = 0;
    let nonAir = 0;
    if (side === "north" || side === "south") {
      const wz = side === "north" ? z0 : z1;
      for (let x = x0 + 1; x <= x1 - 1; x++) {
        for (let y = probeWallStartY; y <= probeWallTopY; y++) {
          total++;
          if (grid.inBounds(x, y, wz) && !grid.isAir(x, y, wz)) nonAir++;
        }
      }
    } else {
      const wx = side === "west" ? x0 : x1;
      for (let z = z0 + 1; z <= z1 - 1; z++) {
        for (let y = probeWallStartY; y <= probeWallTopY; y++) {
          total++;
          if (grid.inBounds(wx, y, z) && !grid.isAir(wx, y, z)) nonAir++;
        }
      }
    }
    return total > 0 && nonAir / total >= 0.35;
  };
  const hasNorth = z1 - z0 >= 2 && hasWallOnPlane("north");
  const hasSouth = z1 - z0 >= 2 && hasWallOnPlane("south");
  const hasWest = x1 - x0 >= 2 && hasWallOnPlane("west");
  const hasEast = x1 - x0 >= 2 && hasWallOnPlane("east");
  const innerMinX = hasWest ? x0 + 1 : x0;
  const innerMaxX = hasEast ? x1 - 1 : x1;
  const innerMinZ = hasNorth ? z0 + 1 : z0;
  const innerMaxZ = hasSouth ? z1 - 1 : z1;
  let floorDeckY = rawFloorY - 1;
  let floorY = rawFloorY;
  {
    let sampleTotal = 0;
    let solidAtRaw = 0;
    let passableAboveRaw = 0;
    for (let z = innerMinZ; z <= innerMaxZ; z++) {
      for (let x = innerMinX; x <= innerMaxX; x++) {
        if (!grid.inBounds(x, rawFloorY, z)) continue;
        sampleTotal++;
        const stRaw = grid.get(x, rawFloorY, z);
        if (!isAirName(stRaw.name) && !stRaw.name.endsWith("_carpet") && !isDoorOrOpeningBlockName(stRaw.name)) {
          solidAtRaw++;
        }
        if (grid.inBounds(x, rawFloorY + 1, z)) {
          const stAbove = grid.get(x, rawFloorY + 1, z);
          if (isAirName(stAbove.name) || stAbove.name.endsWith("_carpet")) {
            passableAboveRaw++;
          }
        }
      }
    }
    if (sampleTotal > 0 && solidAtRaw / sampleTotal >= 0.5 && passableAboveRaw / sampleTotal >= 0.5) {
      floorDeckY = rawFloorY;
      floorY = rawFloorY + 1;
    }
  }
  const windowAdjKeys = /* @__PURE__ */ new Set();
  const openingApronKeys = /* @__PURE__ */ new Set();
  const stairKeys = /* @__PURE__ */ new Set();
  const stairScanTopY = Math.min(scanTopY, floorY + 2);
  for (let y = floorY; y <= stairScanTopY; y++) {
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        if (!grid.inBounds(x, y, z)) continue;
        const st = grid.get(x, y, z);
        if (isWalkableFloorStair(st)) {
          if (y > floorY) {
            stairKeys.add(xzKey(x, z));
          } else {
            let hasUpperNeighbor = false;
            for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              if (grid.inBounds(x + dx, y + 1, z + dz) && isWalkableFloorStair(grid.get(x + dx, y + 1, z + dz))) {
                hasUpperNeighbor = true;
                break;
              }
            }
            if (hasUpperNeighbor) {
              stairKeys.add(xzKey(x, z));
            }
          }
        }
      }
    }
  }
  for (const op of zone.openings ?? []) {
    const [ox, , oz] = op.pos;
    const [fx, , fz] = dirOffset(op.facing);
    const [bx, , bz] = dirOffset(oppositeDir(op.facing));
    if (op.kind === "window") {
      windowAdjKeys.add(xzKey(ox, oz));
      windowAdjKeys.add(xzKey(ox + bx, oz + bz));
      windowAdjKeys.add(xzKey(ox + fx, oz + fz));
    } else {
      openingApronKeys.add(xzKey(ox, oz));
      openingApronKeys.add(xzKey(ox + fx, oz + fz));
      openingApronKeys.add(xzKey(ox + bx, oz + bz));
      openingApronKeys.add(xzKey(ox + bx * 2, oz + bz * 2));
      openingApronKeys.add(xzKey(ox + fx * 2, oz + fz * 2));
    }
  }
  const analyzeSide = (side, hasShellWall) => {
    const wallCoord = side === "north" ? hasShellWall ? z0 : z0 - 1 : side === "south" ? hasShellWall ? z1 : z1 + 1 : side === "west" ? hasShellWall ? x0 : x0 - 1 : hasShellWall ? x1 : x1 + 1;
    const innerCoord = side === "north" ? innerMinZ : side === "south" ? innerMaxZ : side === "west" ? innerMinX : innerMaxX;
    const windowInteriorKeys = /* @__PURE__ */ new Set();
    const openingInteriorKeys = /* @__PURE__ */ new Set();
    const alongStart = side === "north" || side === "south" ? innerMinX : innerMinZ;
    const alongEnd = side === "north" || side === "south" ? innerMaxX : innerMaxZ;
    const spans = [];
    let curKind = null;
    let curStart = alongStart;
    for (let u = alongStart; u <= alongEnd; u++) {
      const wx = side === "north" || side === "south" ? u : wallCoord;
      const wz = side === "north" || side === "south" ? wallCoord : u;
      const ix = side === "north" || side === "south" ? u : innerCoord;
      const iz = side === "north" || side === "south" ? innerCoord : u;
      let hasWin = false;
      let hasDoor = false;
      let passableAtFeetAndHead = true;
      for (let y = floorY; y <= Math.min(scanTopY, floorY + 3); y++) {
        if (!grid.inBounds(wx, y, wz)) continue;
        const nm = grid.getName(wx, y, wz);
        if (isWindowBlockName(nm)) hasWin = true;
        if (isDoorOrOpeningBlockName(nm)) hasDoor = true;
        if (y <= floorY + 1 && !isAirName(nm) && !isDoorOrOpeningBlockName(nm)) {
          passableAtFeetAndHead = false;
        }
      }
      if (!hasWin) {
        const [ox, , oz] = dirOffset(side);
        for (let y = floorY + 1; y <= Math.min(scanTopY, floorY + 3); y++) {
          if (grid.inBounds(wx + ox, y, wz + oz) && isWindowBlockName(grid.getName(wx + ox, y, wz + oz))) {
            hasWin = true;
            break;
          }
        }
      }
      let cellKind = "solid";
      if (hasDoor || hasShellWall && passableAtFeetAndHead && !hasWin || openingApronKeys.has(xzKey(wx, wz))) {
        cellKind = "opening";
        openingInteriorKeys.add(xzKey(ix, iz));
        openingApronKeys.add(xzKey(ix, iz));
        const [inDx, , inDz] = dirOffset(oppositeDir(side));
        openingApronKeys.add(xzKey(ix + inDx, iz + inDz));
      } else if (hasWin || windowAdjKeys.has(xzKey(ix, iz))) {
        cellKind = "window";
        windowInteriorKeys.add(xzKey(ix, iz));
        windowAdjKeys.add(xzKey(ix, iz));
      }
      if (curKind === null) {
        curKind = cellKind;
        curStart = u;
      } else if (cellKind !== curKind) {
        spans.push({ start: curStart, end: u - 1, kind: curKind });
        curKind = cellKind;
        curStart = u;
      }
    }
    if (curKind !== null && alongStart <= alongEnd) {
      spans.push({ start: curStart, end: alongEnd, kind: curKind });
    }
    return {
      side,
      wallCoord,
      innerCoord,
      hasShellWall,
      windowInteriorKeys,
      openingInteriorKeys,
      spans
    };
  };
  const walls = {
    north: analyzeSide("north", hasNorth),
    south: analyzeSide("south", hasSouth),
    east: analyzeSide("east", hasEast),
    west: analyzeSide("west", hasWest)
  };
  const ceilingYAt = (x, z) => {
    const deckY = y1 + 1;
    if (grid.inBounds(x, deckY, z) && isCeilingBlocker(grid.getName(x, deckY, z))) {
      return deckY;
    }
    const maxScan = Math.min(grid.size[1] - 1, Math.max(y1 + 2, floorY + 12));
    let roofTop = -1;
    for (let y = maxScan; y >= floorY + 2; y--) {
      if (!grid.inBounds(x, y, z)) continue;
      if (isCeilingBlocker(grid.getName(x, y, z))) {
        roofTop = y;
        break;
      }
    }
    if (roofTop < 0) return deckY;
    let roofUnderside = roofTop;
    for (let y = roofTop - 1; y >= floorY + 2; y--) {
      if (!grid.inBounds(x, y, z) || !isCeilingBlocker(grid.getName(x, y, z))) {
        break;
      }
      roofUnderside = y;
    }
    return roofUnderside;
  };
  let minCeilY = Infinity;
  let maxCeilY = 0;
  for (let z = innerMinZ; z <= innerMaxZ; z++) {
    for (let x = innerMinX; x <= innerMaxX; x++) {
      const cy = ceilingYAt(x, z);
      if (cy < minCeilY) minCeilY = cy;
      if (cy > maxCeilY) maxCeilY = cy;
    }
  }
  if (!Number.isFinite(minCeilY)) {
    minCeilY = y1 + 1;
    maxCeilY = y1 + 1;
  }
  return {
    zone,
    floorY,
    floorDeckY,
    innerMinX,
    innerMaxX,
    innerMinZ,
    innerMaxZ,
    minCeilY,
    maxCeilY,
    walls,
    windowAdjKeys,
    openingApronKeys,
    stairKeys,
    ceilingYAt
  };
}
function rotationToFace(fromDir, targetDir) {
  for (let steps = 0; steps < 4; steps++) {
    if (rotateHorizontalDir(fromDir, steps) === targetDir) {
      return steps * 90;
    }
  }
  return 0;
}
function defaultDesiredFacingForAnchor(anchor) {
  switch (anchor) {
    case "north_wall":
    case "nw_corner":
    case "ne_corner":
      return "south";
    case "south_wall":
    case "sw_corner":
    case "se_corner":
      return "north";
    case "east_wall":
      return "west";
    case "west_wall":
      return "east";
    case "center":
    case "ceiling_center":
      return "south";
  }
}
function executePlaceInZoneOp(grid, op, ctx, seed, runOps) {
  const zoneName = op.zone ?? ctx.activeZoneName;
  if (!zoneName) {
    throw new Error(
      `place_in_zone requires "zone" when used outside an in_zone block.`
    );
  }
  const zone = ctx.resolvedZones[zoneName];
  if (!zone) {
    throw new Error(
      `Unknown zone "${zoneName}" in place_in_zone. Defined zones: [${Object.keys(ctx.resolvedZones).join(", ")}]`
    );
  }
  const compDef = ctx.components[op.component];
  if (!compDef) {
    throw new Error(
      `Unknown component "${op.component}" in place_in_zone. Defined components: [${Object.keys(ctx.components).join(", ")}]`
    );
  }
  const comp = resolveComponentDefinition(compDef);
  const shell = analyzeZoneShell(grid, zone);
  const desiredFacing = op.front ?? defaultDesiredFacingForAnchor(op.anchor);
  const rotate = rotationToFace(comp.front, desiredFacing);
  const mirror = op.mirror ?? "none";
  const [rw, rh, rd] = transformSize(comp.size, rotate);
  const offsetAlong = evalIntExpr(op.offsetAlong ?? 0, ctx.vars);
  const inset = evalIntExpr(op.inset ?? 0, ctx.vars);
  const yOffset = evalIntExpr(op.yOffset ?? 0, ctx.vars);
  const align = op.align ?? "center";
  const alignCoord = (minC, maxC, span) => {
    if (align === "start") return minC + offsetAlong;
    if (align === "end") return maxC - span + 1 + offsetAlong;
    return Math.floor((minC + maxC + 1 - span) / 2) + offsetAlong;
  };
  let ax = alignCoord(shell.innerMinX, shell.innerMaxX, rw);
  let az = alignCoord(shell.innerMinZ, shell.innerMaxZ, rd);
  let ay = shell.floorY + yOffset;
  if (op.anchor !== "ceiling_center" && !op.allowFloating && yOffset > 0 && ay > shell.floorY) {
    let anySupportBelow = false;
    for (let dz = 0; dz < rd && !anySupportBelow; dz++) {
      for (let dx = 0; dx < rw && !anySupportBelow; dx++) {
        const sx = ax + dx;
        const sz = az + dz;
        if (grid.inBounds(sx, ay - 1, sz) && !grid.isAir(sx, ay - 1, sz)) {
          anySupportBelow = true;
        }
      }
    }
    if (!anySupportBelow) {
      ay = shell.floorY;
    }
  }
  switch (op.anchor) {
    case "north_wall":
      az = shell.innerMinZ + inset;
      break;
    case "south_wall":
      az = shell.innerMaxZ - rd + 1 - inset;
      break;
    case "west_wall":
      ax = shell.innerMinX + inset;
      break;
    case "east_wall":
      ax = shell.innerMaxX - rw + 1 - inset;
      break;
    case "nw_corner":
      ax = shell.innerMinX + inset + offsetAlong;
      az = shell.innerMinZ + inset;
      break;
    case "ne_corner":
      ax = shell.innerMaxX - rw + 1 - inset + offsetAlong;
      az = shell.innerMinZ + inset;
      break;
    case "sw_corner":
      ax = shell.innerMinX + inset + offsetAlong;
      az = shell.innerMaxZ - rd + 1 - inset;
      break;
    case "se_corner":
      ax = shell.innerMaxX - rw + 1 - inset + offsetAlong;
      az = shell.innerMaxZ - rd + 1 - inset;
      break;
    case "center":
      break;
    case "ceiling_center": {
      let localMinCeil = Infinity;
      for (let dz = 0; dz < rd; dz++) {
        for (let dx = 0; dx < rw; dx++) {
          const cy = shell.ceilingYAt(ax + dx, az + dz);
          if (cy < localMinCeil) localMinCeil = cy;
        }
      }
      if (!Number.isFinite(localMinCeil)) localMinCeil = shell.minCeilY;
      ay = localMinCeil - rh + yOffset;
      break;
    }
  }
  const avoidWindows = op.avoidWindows !== false && op.anchor !== "ceiling_center";
  const avoidOpenings = op.avoidOpenings !== false && op.anchor !== "ceiling_center";
  const hasConflictAt = (candX, candZ) => {
    if (candX < shell.innerMinX || candX + rw - 1 > shell.innerMaxX || candZ < shell.innerMinZ || candZ + rd - 1 > shell.innerMaxZ) {
      return "out_of_inner_bounds";
    }
    for (let dz = 0; dz < rd; dz++) {
      for (let dx = 0; dx < rw; dx++) {
        const wx = candX + dx;
        const wz = candZ + dz;
        const key = xzKey(wx, wz);
        if (avoidOpenings && (shell.openingApronKeys.has(key) || shell.stairKeys.has(key))) {
          return "opening_or_stair";
        }
        if (avoidWindows && shell.windowAdjKeys.has(key)) {
          if (ay + rh - 1 >= shell.floorY + 1) {
            return "window";
          }
        }
        for (let dy = 0; dy < rh; dy++) {
          const wy = ay + dy;
          if (!grid.inBounds(wx, wy, wz)) continue;
          const existing = grid.getName(wx, wy, wz);
          if (!isAirName(existing) && !existing.endsWith("_carpet")) {
            return "existing_furniture";
          }
        }
      }
    }
    return null;
  };
  let finalX = ax;
  let finalZ = az;
  let conflict = hasConflictAt(finalX, finalZ);
  if (conflict && (op.anchor === "north_wall" || op.anchor === "south_wall" || op.anchor === "east_wall" || op.anchor === "west_wall")) {
    const alongX = op.anchor === "north_wall" || op.anchor === "south_wall";
    const maxShift = alongX ? shell.innerMaxX - shell.innerMinX + 1 : shell.innerMaxZ - shell.innerMinZ + 1;
    let found = false;
    for (let step = 1; step <= maxShift && !found; step++) {
      for (const dir of [1, -1]) {
        const cx = alongX ? ax + step * dir : ax;
        const cz = alongX ? az : az + step * dir;
        if (hasConflictAt(cx, cz) === null) {
          finalX = cx;
          finalZ = cz;
          conflict = null;
          found = true;
          break;
        }
      }
    }
  } else if (conflict === "existing_furniture" && op.anchor === "center") {
    const maxRad = Math.max(shell.innerMaxX - shell.innerMinX, shell.innerMaxZ - shell.innerMinZ);
    let found = false;
    for (let r = 1; r <= maxRad && !found; r++) {
      for (const [dx, dz] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, r], [r, -r], [-r, -r]]) {
        if (hasConflictAt(ax + dx, az + dz) === null) {
          finalX = ax + dx;
          finalZ = az + dz;
          conflict = null;
          found = true;
          break;
        }
      }
    }
  }
  if (conflict && conflict !== "out_of_inner_bounds") {
    ctx.warnings.push({
      severity: "warning",
      code: "INTERIOR_ANCHOR_BLOCKED",
      pos: [finalX, ay, finalZ],
      message: `place_in_zone("${op.component}" @ ${op.anchor} in "${zoneName}") could not fit without blocking a ${conflict.replace(/_/g, " ")} \u2014 placement skipped to keep the room clear.`,
      suggestion: "Use a smaller custom component, pick another wall anchor, or set avoidWindows/avoidOpenings: false if intentional."
    });
    return;
  }
  const prevOrigin = ctx.originOffset;
  ctx.originOffset = [0, 0, 0];
  try {
    executePlaceOp(
      grid,
      {
        op: "place",
        component: op.component,
        at: [finalX, ay, finalZ],
        rotate,
        mirror,
        mask: op.mask,
        seed
      },
      ctx,
      seed,
      runOps
    );
  } finally {
    ctx.originOffset = prevOrigin;
  }
}
function executeRoomTrimOp(grid, op, ctx, seed) {
  const zoneName = op.zone ?? ctx.activeZoneName;
  if (!zoneName) {
    throw new Error(`room_trim requires "zone" when used outside an in_zone block.`);
  }
  const zone = ctx.resolvedZones[zoneName];
  if (!zone) {
    throw new Error(
      `Unknown zone "${zoneName}" in room_trim. Defined zones: [${Object.keys(ctx.resolvedZones).join(", ")}]`
    );
  }
  const shell = analyzeZoneShell(grid, zone);
  const skipOpenings = op.skipOpenings !== false;
  const skipWindows = op.skipWindows !== false;
  const { innerMinX, innerMaxX, innerMinZ, innerMaxZ, floorY } = shell;
  if (innerMinX > innerMaxX || innerMinZ > innerMaxZ) return;
  const isBlockedXZ = (x, z, checkWin) => {
    const k = xzKey(x, z);
    if (shell.stairKeys.has(k)) return true;
    if (skipOpenings && shell.openingApronKeys.has(k)) return true;
    if (checkWin && skipWindows && shell.windowAdjKeys.has(k)) return true;
    return false;
  };
  if (op.floorBorderBlock && shell.floorDeckY >= 0) {
    const fy = shell.floorDeckY;
    for (let z = innerMinZ; z <= innerMaxZ; z++) {
      for (let x = innerMinX; x <= innerMaxX; x++) {
        const isEdge = x === innerMinX || x === innerMaxX || z === innerMinZ || z === innerMaxZ;
        if (!isEdge) continue;
        if (shell.stairKeys.has(xzKey(x, z))) continue;
        if (!grid.inBounds(x, fy, z) || grid.isAir(x, fy, z)) continue;
        const curName = grid.getName(x, fy, z);
        if (isStairBlockName(curName) || isDoorOrOpeningBlockName(curName)) continue;
        ctx.placeSpec(
          grid,
          x,
          fy,
          z,
          op.floorBorderBlock,
          seed ^ 257,
          op.mask ?? "only_solid",
          void 0,
          void 0,
          "room_trim:floorBorder"
        );
      }
    }
  }
  if (op.cornerPillarBlock) {
    const corners = [
      [innerMinX, innerMinZ],
      [innerMaxX, innerMinZ],
      [innerMinX, innerMaxZ],
      [innerMaxX, innerMaxZ]
    ];
    for (const [cx, cz] of corners) {
      if (isBlockedXZ(cx, cz, true)) continue;
      const topY = Math.min(zone.to[1], shell.ceilingYAt(cx, cz) - 1);
      for (let y = floorY; y <= topY; y++) {
        if (!grid.inBounds(cx, y, cz)) continue;
        if (isStairBlockName(grid.getName(cx, y, cz)) || isDoorOrOpeningBlockName(grid.getName(cx, y, cz))) {
          continue;
        }
        ctx.placeSpec(
          grid,
          cx,
          y,
          cz,
          op.cornerPillarBlock,
          seed ^ 514,
          op.mask ?? "only_air",
          { axis: "y" },
          ["axis"],
          "room_trim:cornerPillar"
        );
      }
    }
  }
  const trimSpec = op.wainscotBlock ?? op.baseboardBlock;
  if (trimSpec) {
    const trimH = op.wainscotBlock ? Math.max(1, Math.min(3, op.wainscotHeight ?? 1)) : 1;
    const sides = ["north", "south", "west", "east"];
    for (const side of sides) {
      const w = shell.walls[side];
      if (!w.hasShellWall) continue;
      const alongStart = side === "north" || side === "south" ? innerMinX : innerMinZ;
      const alongEnd = side === "north" || side === "south" ? innerMaxX : innerMaxZ;
      for (let u = alongStart; u <= alongEnd; u++) {
        const x = side === "north" || side === "south" ? u : w.innerCoord;
        const z = side === "north" || side === "south" ? w.innerCoord : u;
        if (isBlockedXZ(x, z, false)) continue;
        const winAdj = skipWindows && shell.windowAdjKeys.has(xzKey(x, z));
        for (let dy = 0; dy < trimH; dy++) {
          const y = floorY + dy;
          if (winAdj && dy >= 1) continue;
          if (winAdj && grid.inBounds(side === "north" || side === "south" ? u : w.wallCoord, y, side === "north" || side === "south" ? w.wallCoord : u) && isWindowBlockName(grid.getName(side === "north" || side === "south" ? u : w.wallCoord, y, side === "north" || side === "south" ? w.wallCoord : u))) {
            continue;
          }
          if (y >= shell.ceilingYAt(x, z)) continue;
          ctx.placeSpec(
            grid,
            x,
            y,
            z,
            trimSpec,
            seed ^ 771,
            op.mask ?? "only_air",
            void 0,
            void 0,
            "room_trim:wainscot"
          );
        }
      }
    }
  }
  if (op.ceilingBeamBlock) {
    const innerW = innerMaxX - innerMinX + 1;
    const innerD = innerMaxZ - innerMinZ + 1;
    const axis = op.beamAxis === "auto" ? innerW <= innerD ? "x" : "z" : op.beamAxis ?? "x";
    const spacing = Math.max(2, Math.min(8, op.beamSpacing ?? 3));
    if (axis === "z") {
      for (let x = innerMinX + spacing - 1; x <= innerMaxX - 1; x += spacing) {
        for (let z = innerMinZ; z <= innerMaxZ; z++) {
          if (shell.stairKeys.has(xzKey(x, z))) continue;
          const cy = shell.ceilingYAt(x, z);
          if (cy - floorY < 4) continue;
          const by = cy - 1;
          ctx.placeSpec(
            grid,
            x,
            by,
            z,
            op.ceilingBeamBlock,
            seed ^ 1028,
            op.mask ?? "only_air",
            { axis: "z" },
            ["axis"],
            "room_trim:ceilingBeam"
          );
        }
      }
    } else {
      for (let z = innerMinZ + spacing - 1; z <= innerMaxZ - 1; z += spacing) {
        for (let x = innerMinX; x <= innerMaxX; x++) {
          if (shell.stairKeys.has(xzKey(x, z))) continue;
          const cy = shell.ceilingYAt(x, z);
          if (cy - floorY < 4) continue;
          const by = cy - 1;
          ctx.placeSpec(
            grid,
            x,
            by,
            z,
            op.ceilingBeamBlock,
            seed ^ 1028,
            op.mask ?? "only_air",
            { axis: "x" },
            ["axis"],
            "room_trim:ceilingBeam"
          );
        }
      }
    }
  }
  if (op.corniceStairsBlock) {
    const sides = ["north", "south", "west", "east"];
    for (const side of sides) {
      const w = shell.walls[side];
      if (!w.hasShellWall) continue;
      const alongStart = side === "north" || side === "south" ? innerMinX : innerMinZ;
      const alongEnd = side === "north" || side === "south" ? innerMaxX : innerMaxZ;
      for (let u = alongStart; u <= alongEnd; u++) {
        const x = side === "north" || side === "south" ? u : w.innerCoord;
        const z = side === "north" || side === "south" ? w.innerCoord : u;
        if (shell.stairKeys.has(xzKey(x, z))) continue;
        if (skipWindows && shell.windowAdjKeys.has(xzKey(x, z))) continue;
        const cy = shell.ceilingYAt(x, z);
        if (cy - floorY < 4) continue;
        const by = cy - 1;
        ctx.placeSpec(
          grid,
          x,
          by,
          z,
          op.corniceStairsBlock,
          seed ^ 1285,
          op.mask ?? "only_air",
          { facing: side, half: "top" },
          ["facing", "half"],
          "room_trim:cornice"
        );
      }
    }
  }
}

// src/core/compiler/ops-composition.ts
function shiftNumExpr(val, delta) {
  if (delta === 0) return val;
  if (typeof val === "number") return val + delta;
  return `(${val}) + (${delta})`;
}
function shiftVecExpr(v, off) {
  return [
    shiftNumExpr(v[0], off[0]),
    shiftNumExpr(v[1], off[1]),
    shiftNumExpr(v[2], off[2])
  ];
}
function offsetBuildOp(op, off) {
  if (off[0] === 0 && off[1] === 0 && off[2] === 0) return op;
  switch (op.op) {
    case "set":
    case "door":
    case "sign":
    case "container":
    case "redstone_component":
      return { ...op, pos: shiftVecExpr(op.pos, off) };
    case "points":
      return {
        ...op,
        entries: op.entries.map(([x, y, z, b]) => [
          shiftNumExpr(x, off[0]),
          shiftNumExpr(y, off[1]),
          shiftNumExpr(z, off[2]),
          b
        ])
      };
    case "box":
    case "plane":
    case "line":
    case "gable_roof":
    case "hip_roof":
    case "arch":
    case "replace":
    case "scatter":
    case "clearance":
      return { ...op, from: shiftVecExpr(op.from, off), to: shiftVecExpr(op.to, off) };
    case "compound_roof":
      return {
        ...op,
        sections: op.sections.map((sec) => ({
          ...sec,
          from: shiftVecExpr(sec.from, off),
          to: shiftVecExpr(sec.to, off)
        }))
      };
    case "cylinder":
    case "sphere":
    case "dome":
    case "spiral_stairs":
    case "polar_repeat":
      return { ...op, center: shiftVecExpr(op.center, off) };
    case "cone":
    case "pyramid":
      return { ...op, baseCenter: shiftVecExpr(op.baseCenter, off) };
    case "bezier_tube":
      return { ...op, points: op.points.map((p) => shiftVecExpr(p, off)) };
    case "stairs_run":
      return { ...op, from: shiftVecExpr(op.from, off) };
    case "bed":
      return { ...op, footPos: shiftVecExpr(op.footPos, off) };
    case "double_chest":
      return { ...op, leftPos: shiftVecExpr(op.leftPos, off) };
    case "hopper_chain":
      return {
        ...op,
        path: op.path.map((p) => shiftVecExpr(p, off)),
        into: shiftVecExpr(op.into, off)
      };
    case "rail_track":
      return {
        ...op,
        path: op.path.map((p) => shiftVecExpr(p, off))
      };
    case "water_stream":
      return { ...op, source: shiftVecExpr(op.source, off) };
    case "place":
    case "layers":
      return { ...op, at: shiftVecExpr(op.at, off) };
    case "place_in_zone":
    case "room_trim":
      return op;
    case "repeat":
      return {
        ...op,
        at: op.at ? shiftVecExpr(op.at, off) : void 0,
        template: op.template ? offsetBuildOp(op.template, off) : void 0,
        ops: op.ops ? op.ops.map((sub) => offsetBuildOp(sub, off)) : void 0
      };
    case "in_zone":
      return {
        ...op,
        ops: op.ops.map((sub) => offsetBuildOp(sub, off))
      };
    case "mirror":
      return {
        ...op,
        box: {
          from: shiftVecExpr(op.box.from, off),
          to: shiftVecExpr(op.box.to, off)
        },
        planeCoord: shiftNumExpr(op.planeCoord, op.axis === "x" ? off[0] : off[2])
      };
  }
}
function executePlaceOp(grid, op, ctx, seed, runOps) {
  const compDef = ctx.components[op.component];
  if (!compDef) {
    throw new Error(
      `Unknown component "${op.component}". Defined components: [${Object.keys(ctx.components).join(", ")}]`
    );
  }
  const comp = resolveComponentDefinition(compDef);
  const subGrid = new VoxelGrid(comp.size);
  const subCtx = new CompileContext(
    ctx.registry,
    ctx.palettes,
    ctx.components,
    ctx.vars,
    ctx.resolvedZones
  );
  runOps(subGrid, comp.ops, subCtx, seed);
  for (const w of subCtx.warnings) {
    const transformed = transformCoord(w.pos, comp.size, op.rotate, op.mirror);
    ctx.warnings.push({
      ...w,
      pos: [transformed[0] + op.at[0], transformed[1] + op.at[1], transformed[2] + op.at[2]]
    });
  }
  const rot = op.rotate ?? 0;
  const mir = op.mirror ?? "none";
  for (const [subIdx, guard] of subCtx.protectedAir.entries()) {
    const [lx, ly, lz] = subGrid.coordsFromIndex(subIdx);
    const [tx, ty, tz] = transformCoord([lx, ly, lz], comp.size, rot, mir);
    ctx.registerClearance(grid, op.at[0] + tx, op.at[1] + ty, op.at[2] + tz, guard.label, guard.enforce);
  }
  subGrid.forEachNonAir((lx, ly, lz, state, subIdx) => {
    const [tx, ty, tz] = transformCoord([lx, ly, lz], comp.size, rot, mir);
    const wx = op.at[0] + tx;
    const wy = op.at[1] + ty;
    const wz = op.at[2] + tz;
    const transformedState = transformBlockState(state, rot, mir);
    const locks = subCtx.explicitLocks.get(subIdx);
    const placed = ctx.placeState(
      grid,
      wx,
      wy,
      wz,
      transformedState,
      op.mask,
      locks,
      `place(${op.component})`
    );
    if (placed) {
      const te = subGrid.getTileEntity(lx, ly, lz);
      if (te) {
        grid.setTileEntity([wx, wy, wz], {
          ...te,
          signLines: te.signLines ? [...te.signLines] : void 0,
          items: te.items ? te.items.map((it) => ({ ...it })) : void 0,
          disabledSlots: te.disabledSlots ? [...te.disabledSlots] : void 0,
          extraNbt: te.extraNbt ? structuredClone(te.extraNbt) : void 0
        });
      }
    }
  });
}
function executeRepeatOp(grid, op, ctx, seed, runOps) {
  const [nx, ny, nz] = resolveVec3Expr(op.count, ctx.vars);
  const [dx, dy, dz] = resolveVec3Expr(op.step, ctx.vars);
  for (let iy = 0; iy < ny; iy++) {
    for (let iz = 0; iz < nz; iz++) {
      for (let ix = 0; ix < nx; ix++) {
        const offset = [ix * dx, iy * dy, iz * dz];
        const iterSeed = seed ^ (ix * 73856093 ^ iy * 19349663 ^ iz * 83492791);
        if (op.component) {
          const baseAt = op.at ? resolveVec3Expr(op.at, ctx.vars, ctx.originOffset) : [...ctx.originOffset];
          executePlaceOp(
            grid,
            {
              op: "place",
              component: op.component,
              at: [baseAt[0] + offset[0], baseAt[1] + offset[1], baseAt[2] + offset[2]],
              rotate: op.rotate ?? 0,
              mirror: op.mirror ?? "none",
              mask: op.mask,
              seed: iterSeed
            },
            ctx,
            iterSeed,
            runOps
          );
        }
        if (op.template) {
          runOps(grid, [offsetBuildOp(op.template, offset)], ctx, iterSeed);
        }
        if (op.ops && op.ops.length > 0) {
          runOps(
            grid,
            op.ops.map((sub) => offsetBuildOp(sub, offset)),
            ctx,
            iterSeed
          );
        }
      }
    }
  }
}
function executeInZoneOp(grid, op, ctx, seed, runOps) {
  const zone = ctx.resolvedZones[op.zone];
  if (!zone) {
    throw new Error(
      `Unknown zone "${op.zone}". Defined zones: [${Object.keys(ctx.resolvedZones).join(", ")}]`
    );
  }
  const prevOffset = ctx.originOffset;
  const prevZoneName = ctx.activeZoneName;
  const prevVars = ctx.vars;
  const prevClip = ctx.activeClip;
  const prevShellLock = ctx.shellLockedIndices;
  const zw = zone.to[0] - zone.from[0] + 1;
  const zh = zone.to[1] - zone.from[1] + 1;
  const zd = zone.to[2] - zone.from[2] + 1;
  ctx.originOffset = [
    prevOffset[0] + zone.from[0],
    prevOffset[1] + zone.from[1],
    prevOffset[2] + zone.from[2]
  ];
  ctx.activeZoneName = op.zone;
  ctx.vars = {
    ...prevVars,
    zw,
    zh,
    zd,
    zcx: Math.floor((zw - 1) / 2),
    zcz: Math.floor((zd - 1) / 2)
  };
  if (op.clip === "bounds") {
    ctx.activeClip = {
      min: [...zone.from],
      max: [...zone.to],
      zoneName: op.zone
    };
  } else if (op.clip === "interior") {
    ctx.activeClip = {
      min: [
        zone.from[0] + (zw >= 3 ? 1 : 0),
        zone.from[1],
        zone.from[2] + (zd >= 3 ? 1 : 0)
      ],
      max: [
        zone.to[0] - (zw >= 3 ? 1 : 0),
        zone.to[1],
        zone.to[2] - (zd >= 3 ? 1 : 0)
      ],
      zoneName: op.zone
    };
  }
  if (op.protectShell) {
    ctx.shellLockedIndices = prevShellLock ?? ctx.snapshotShellLock(grid);
  }
  const protectOpenings = op.protectOpenings ?? (op.clip !== void 0 && op.clip !== "none");
  if (protectOpenings && zone.openings && zone.openings.length > 0) {
    for (const opening of zone.openings) {
      const [ox, oy, oz] = opening.pos;
      const [fx, , fz] = dirOffset(opening.facing);
      const [bx, , bz] = dirOffset(oppositeDir(opening.facing));
      const maxH = Math.max(2, opening.height);
      const offsets = opening.kind === "window" ? [[bx, bz]] : [
        [0, 0],
        [fx, fz],
        [bx, bz]
      ];
      for (const [dx, dz] of offsets) {
        for (let dy = 0; dy < maxH; dy++) {
          ctx.registerClearance(grid, ox + dx, oy + dy, oz + dz, `zone_opening:${opening.id}`, "block");
        }
      }
    }
  }
  try {
    runOps(grid, op.ops, ctx, seed);
  } finally {
    ctx.originOffset = prevOffset;
    ctx.activeZoneName = prevZoneName;
    ctx.vars = prevVars;
    ctx.activeClip = prevClip;
    ctx.shellLockedIndices = prevShellLock;
  }
}
function executeClearanceOp(grid, op, ctx) {
  const { minX, maxX, minY, maxY, minZ, maxZ } = normalizeBoxBounds(op.from, op.to);
  for (let y = minY; y <= maxY; y++) {
    for (let z = minZ; z <= maxZ; z++) {
      for (let x = minX; x <= maxX; x++) {
        if (op.carve !== false) {
          grid.set(x, y, z, AIR_STATE);
        }
        ctx.registerClearance(grid, x, y, z, op.label, op.enforce);
      }
    }
  }
}
function executePolarRepeatOp(grid, op, ctx, seed, runOps) {
  const comp = ctx.components[op.component];
  if (!comp) {
    throw new Error(
      `Unknown component "${op.component}" in polar_repeat. Defined: [${Object.keys(ctx.components).join(", ")}]`
    );
  }
  const [cx, cy, cz] = op.center;
  const count = op.count ?? 4;
  const baseRot = op.baseRotate ?? 0;
  const entries = [
    { dx: 0, dz: -op.radius, rot: (0 + baseRot) % 360 },
    { dx: op.radius, dz: 0, rot: (90 + baseRot) % 360 },
    { dx: 0, dz: op.radius, rot: (180 + baseRot) % 360 },
    { dx: -op.radius, dz: 0, rot: (270 + baseRot) % 360 }
  ];
  if (count === 8) {
    const diag = Math.round(op.radius * Math.SQRT1_2);
    entries.push(
      { dx: diag, dz: -diag, rot: (0 + baseRot) % 360 },
      { dx: diag, dz: diag, rot: (90 + baseRot) % 360 },
      { dx: -diag, dz: diag, rot: (180 + baseRot) % 360 },
      { dx: -diag, dz: -diag, rot: (270 + baseRot) % 360 }
    );
  }
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const resolvedComp = resolveComponentDefinition(comp);
    const [rsx, , rsz] = transformSize(resolvedComp.size, e.rot);
    const at = [
      cx + e.dx - Math.floor(rsx / 2),
      cy,
      cz + e.dz - Math.floor(rsz / 2)
    ];
    executePlaceOp(
      grid,
      {
        op: "place",
        component: op.component,
        at,
        rotate: e.rot,
        mirror: "none",
        mask: op.mask,
        seed: seed + i * 997
      },
      ctx,
      seed + i * 997,
      runOps
    );
  }
}
function executeMirrorOp(grid, op, ctx) {
  const { minX, maxX, minY, maxY, minZ, maxZ } = normalizeBoxBounds(op.box.from, op.box.to);
  const planeCoord = evalIntExpr(op.planeCoord, ctx.vars);
  const snapshot = [];
  for (let y = minY; y <= maxY; y++) {
    for (let z = minZ; z <= maxZ; z++) {
      for (let x = minX; x <= maxX; x++) {
        if (!grid.inBounds(x, y, z) || grid.isAir(x, y, z)) continue;
        const idx = grid.index(x, y, z);
        snapshot.push({
          pos: [x, y, z],
          state: grid.get(x, y, z),
          locks: ctx.explicitLocks.get(idx),
          te: grid.getTileEntity(x, y, z)
        });
      }
    }
  }
  for (const item of snapshot) {
    const [sx, sy, sz] = item.pos;
    const tx = op.axis === "x" ? 2 * planeCoord - sx : sx;
    const tz = op.axis === "z" ? 2 * planeCoord - sz : sz;
    const mirroredState = transformBlockState(item.state, 0, op.axis);
    const placed = ctx.placeState(
      grid,
      tx,
      sy,
      tz,
      mirroredState,
      op.mask,
      item.locks,
      "mirror"
    );
    if (placed && item.te) {
      grid.setTileEntity([tx, sy, tz], {
        ...item.te,
        signLines: item.te.signLines ? [...item.te.signLines] : void 0,
        items: item.te.items ? item.te.items.map((it) => ({ ...it })) : void 0,
        disabledSlots: item.te.disabledSlots ? [...item.te.disabledSlots] : void 0,
        extraNbt: item.te.extraNbt ? structuredClone(item.te.extraNbt) : void 0
      });
    }
  }
}
function normalizeTargetSet(target) {
  const arr = Array.isArray(target) ? target : [target];
  const out = /* @__PURE__ */ new Set();
  for (const raw of arr) {
    const t = raw.trim().toLowerCase();
    out.add(t.startsWith("minecraft:") ? t : `minecraft:${t}`);
  }
  return out;
}
function executeReplaceOp(grid, op, ctx, seed) {
  const { minX, maxX, minY, maxY, minZ, maxZ } = normalizeBoxBounds(op.from, op.to);
  const targets = normalizeTargetSet(op.target);
  const chance = op.chance ?? 1;
  for (let y = minY; y <= maxY; y++) {
    for (let z = minZ; z <= maxZ; z++) {
      for (let x = minX; x <= maxX; x++) {
        if (!grid.inBounds(x, y, z)) continue;
        const curName = grid.getName(x, y, z);
        if (!targets.has(curName)) continue;
        if (chance < 1 && spatialFloat(seed, x, y, z) > chance) continue;
        ctx.placeSpec(grid, x, y, z, op.with, seed, op.mask, void 0, void 0, "replace");
      }
    }
  }
}
function executeScatterOp(grid, op, ctx, seed) {
  const { minX, maxX, minY, maxY, minZ, maxZ } = normalizeBoxBounds(op.from, op.to);
  const supportTargets = normalizeTargetSet(op.onTopOf);
  const density = op.density ?? 0.25;
  for (let y = minY; y <= maxY; y++) {
    for (let z = minZ; z <= maxZ; z++) {
      for (let x = minX; x <= maxX; x++) {
        if (!grid.inBounds(x, y, z) || y <= 0) continue;
        if (!grid.isAir(x, y, z)) continue;
        const belowName = grid.getName(x, y - 1, z);
        if (!supportTargets.has(belowName)) continue;
        if (spatialFloat(seed ^ 2654435769, x, y, z) > density) continue;
        ctx.placeSpec(grid, x, y, z, op.block, seed, op.mask, void 0, void 0, "scatter");
      }
    }
  }
}

// src/core/compiler/auto-state.ts
var HORIZONTAL_DIRS = ["north", "east", "south", "west"];
var NON_FULL_CUBE_PREFIXES = ["minecraft:potted_"];
var NON_FULL_CUBE_SUFFIXES = [
  "_stairs",
  "_slab",
  "_fence",
  "_fence_gate",
  "_wall",
  "_door",
  "_trapdoor",
  "_pane",
  "_button",
  "_pressure_plate",
  "_sign",
  "_wall_sign",
  "_hanging_sign",
  "_banner",
  "_wall_banner",
  "_bed",
  "_carpet",
  "_torch",
  "_candle",
  "_rail",
  "_grate",
  "_tulip",
  "_orchid",
  "_sapling",
  "_mushroom",
  "_fungus",
  "_roots",
  "_coral",
  "_coral_fan",
  "_coral_wall_fan",
  "_bud",
  "_head",
  "_skull",
  "_anvil",
  "_cauldron",
  "_campfire",
  "_bush"
];
var NON_FULL_CUBES = /* @__PURE__ */ new Set([
  "minecraft:iron_bars",
  "minecraft:glass_pane",
  "minecraft:chain",
  "minecraft:lantern",
  "minecraft:soul_lantern",
  "minecraft:torch",
  "minecraft:wall_torch",
  "minecraft:soul_torch",
  "minecraft:soul_wall_torch",
  "minecraft:redstone_torch",
  "minecraft:redstone_wall_torch",
  "minecraft:redstone_wire",
  "minecraft:repeater",
  "minecraft:comparator",
  "minecraft:lever",
  "minecraft:tripwire_hook",
  "minecraft:tripwire",
  "minecraft:hopper",
  "minecraft:chest",
  "minecraft:trapped_chest",
  "minecraft:ender_chest",
  "minecraft:enchanting_table",
  "minecraft:brewing_stand",
  "minecraft:flower_pot",
  "minecraft:decorated_pot",
  "minecraft:bell",
  "minecraft:anvil",
  "minecraft:chipped_anvil",
  "minecraft:damaged_anvil",
  "minecraft:grindstone",
  "minecraft:lectern",
  "minecraft:stonecutter",
  "minecraft:composter",
  "minecraft:cauldron",
  "minecraft:water_cauldron",
  "minecraft:lava_cauldron",
  "minecraft:powder_snow_cauldron",
  "minecraft:water",
  "minecraft:lava",
  "minecraft:ladder",
  "minecraft:vine",
  "minecraft:glow_lichen",
  "minecraft:sculk_vein",
  "minecraft:pale_hanging_moss",
  "minecraft:cave_vines",
  "minecraft:cave_vines_plant",
  "minecraft:weeping_vines",
  "minecraft:weeping_vines_plant",
  "minecraft:twisting_vines",
  "minecraft:twisting_vines_plant",
  "minecraft:short_grass",
  "minecraft:tall_grass",
  "minecraft:fern",
  "minecraft:large_fern",
  "minecraft:sugar_cane",
  "minecraft:bamboo",
  "minecraft:bamboo_sapling",
  "minecraft:wheat",
  "minecraft:carrots",
  "minecraft:potatoes",
  "minecraft:beetroots",
  "minecraft:nether_wart",
  "minecraft:cocoa",
  "minecraft:rail",
  "minecraft:powered_rail",
  "minecraft:detector_rail",
  "minecraft:activator_rail",
  "minecraft:poppy",
  "minecraft:dandelion",
  "minecraft:blue_orchid",
  "minecraft:allium",
  "minecraft:azure_bluet",
  "minecraft:oxeye_daisy",
  "minecraft:cornflower",
  "minecraft:lily_of_the_valley",
  "minecraft:wither_rose",
  "minecraft:torchflower",
  "minecraft:pitcher_plant",
  "minecraft:pitcher_crop",
  "minecraft:sunflower",
  "minecraft:lilac",
  "minecraft:peony",
  "minecraft:open_eyeblossom",
  "minecraft:closed_eyeblossom",
  "minecraft:pink_petals",
  "minecraft:wildflowers",
  "minecraft:leaf_litter",
  "minecraft:cactus_flower",
  "minecraft:bush",
  "minecraft:firefly_bush",
  "minecraft:azalea",
  "minecraft:flowering_azalea",
  "minecraft:nether_sprouts",
  "minecraft:lily_pad",
  "minecraft:seagrass",
  "minecraft:tall_seagrass",
  "minecraft:kelp",
  "minecraft:kelp_plant",
  "minecraft:sea_pickle",
  "minecraft:big_dripleaf",
  "minecraft:big_dripleaf_stem",
  "minecraft:small_dripleaf",
  "minecraft:spore_blossom",
  "minecraft:amethyst_cluster",
  "minecraft:pointed_dripstone",
  "minecraft:cobweb",
  "minecraft:cake",
  "minecraft:fire",
  "minecraft:soul_fire",
  "minecraft:campfire",
  "minecraft:soul_campfire",
  "minecraft:snow",
  "minecraft:end_rod",
  "minecraft:lightning_rod",
  "minecraft:conduit",
  "minecraft:beacon",
  "minecraft:scaffolding",
  "minecraft:farmland",
  "minecraft:dirt_path",
  "minecraft:cactus",
  "minecraft:chorus_plant",
  "minecraft:chorus_flower",
  "minecraft:dragon_egg",
  "minecraft:turtle_egg",
  "minecraft:sniffer_egg",
  "minecraft:heavy_core",
  "minecraft:piston_head",
  "minecraft:moving_piston",
  "minecraft:spawner",
  "minecraft:trial_spawner",
  "minecraft:vault"
]);
var fullSolidNameCache = /* @__PURE__ */ new Map();
function isFullSolidCube(state) {
  const name = state.name;
  if (isAirName(name)) return false;
  if (name.endsWith("_slab")) return state.properties.type === "double";
  const cached = fullSolidNameCache.get(name);
  if (cached !== void 0) return cached;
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
function isFence(name) {
  return name.endsWith("_fence");
}
function isFenceGate(name) {
  return name.endsWith("_fence_gate");
}
function isWall(name) {
  return name.endsWith("_wall");
}
function isPaneOrBars(name) {
  return name === "minecraft:iron_bars" || name === "minecraft:glass_pane" || name.endsWith("_stained_glass_pane");
}
function isGlassLike(name) {
  return name === "minecraft:glass" || name.endsWith("_stained_glass") || name === "minecraft:tinted_glass";
}
var NON_CONDUCTOR_FULL_BLOCKS = /* @__PURE__ */ new Set([
  "minecraft:glass",
  "minecraft:tinted_glass",
  "minecraft:glowstone",
  "minecraft:sea_lantern",
  "minecraft:ice",
  "minecraft:frosted_ice",
  "minecraft:honey_block",
  "minecraft:piston",
  "minecraft:sticky_piston",
  "minecraft:observer",
  "minecraft:tnt",
  "minecraft:redstone_block",
  "minecraft:beacon",
  "minecraft:spawner",
  "minecraft:trial_spawner",
  "minecraft:vault",
  "minecraft:barrier",
  "minecraft:shulker_box"
]);
function isRedstoneConductor(state) {
  const n = state.name;
  if (!isFullSolidCube(state)) return false;
  if (NON_CONDUCTOR_FULL_BLOCKS.has(n)) return false;
  if (n.endsWith("_stained_glass") || n.endsWith("_leaves") || n.endsWith("_shulker_box")) {
    return false;
  }
  return true;
}
function hasSturdyTopForDust(state) {
  const n = state.name;
  if (isAirName(n)) return false;
  if (isFullSolidCube(state)) return true;
  if (n.endsWith("_slab")) return state.properties.type === "top" || state.properties.type === "double";
  if (n.endsWith("_stairs")) return state.properties.half === "top";
  if (n === "minecraft:hopper") return true;
  return false;
}
function isRailBlockName(name) {
  return name === "minecraft:rail" || name === "minecraft:powered_rail" || name === "minecraft:detector_rail" || name === "minecraft:activator_rail";
}
function isRedstoneWireTarget(neighbor, fromDir) {
  const n = neighbor.name;
  if (n === "minecraft:redstone_wire") return true;
  if (n === "minecraft:repeater") {
    const f = neighbor.properties.facing;
    return f === fromDir || f === oppositeDir(fromDir);
  }
  if (n === "minecraft:comparator") {
    return true;
  }
  if (n === "minecraft:observer") {
    return neighbor.properties.facing === fromDir;
  }
  return n === "minecraft:redstone_torch" || n === "minecraft:redstone_wall_torch" || n === "minecraft:redstone_block" || n === "minecraft:lever" || n === "minecraft:target" || n.endsWith("_button") || n.endsWith("_pressure_plate") || n === "minecraft:daylight_detector" || n === "minecraft:tripwire_hook" || n === "minecraft:detector_rail" || n === "minecraft:trapped_chest" || n === "minecraft:lectern" || n === "minecraft:sculk_sensor" || n === "minecraft:calibrated_sculk_sensor" || n === "minecraft:jukebox" || n === "minecraft:lightning_rod";
}
function canFenceConnect(selfName, neighbor, dir) {
  if (isAirName(neighbor.name)) return false;
  if (isFence(neighbor.name)) {
    const selfNether = selfName === "minecraft:nether_brick_fence";
    const otherNether = neighbor.name === "minecraft:nether_brick_fence";
    return selfNether === otherNether;
  }
  if (isFenceGate(neighbor.name)) {
    const gf = neighbor.properties.facing;
    return gf === rotateHorizontalDir(dir, 1) || gf === rotateHorizontalDir(dir, 3);
  }
  if (isFullSolidCube(neighbor) && !isGlassLike(neighbor.name)) return true;
  return false;
}
function canPaneConnect(neighbor) {
  if (isAirName(neighbor.name)) return false;
  return isPaneOrBars(neighbor.name) || isWall(neighbor.name) || isGlassLike(neighbor.name) || isFullSolidCube(neighbor);
}
function canWallConnect(neighbor, dir) {
  if (isAirName(neighbor.name)) return false;
  if (isWall(neighbor.name) || isPaneOrBars(neighbor.name)) return true;
  if (isFenceGate(neighbor.name)) {
    const gf = neighbor.properties.facing;
    return gf === rotateHorizontalDir(dir, 1) || gf === rotateHorizontalDir(dir, 3);
  }
  return isFullSolidCube(neighbor) && !isGlassLike(neighbor.name);
}
function computeStairShape(grid, x, y, z, state) {
  const facing = state.properties.facing;
  const half = state.properties.half ?? "bottom";
  if (!facing) return "straight";
  const leftDir = rotateHorizontalDir(facing, 3);
  const rightDir = rotateHorizontalDir(facing, 1);
  const [fx, , fz] = dirOffset(facing);
  const front = grid.get(x + fx, y, z + fz);
  if (front.name.endsWith("_stairs") && front.properties.half === half) {
    const ff = front.properties.facing;
    if (ff === leftDir) {
      const [rx, , rz] = dirOffset(rightDir);
      const side = grid.get(x + rx, y, z + rz);
      if (!(side.name.endsWith("_stairs") && side.properties.half === half && side.properties.facing === facing)) {
        return "outer_left";
      }
    } else if (ff === rightDir) {
      const [lx, , lz] = dirOffset(leftDir);
      const side = grid.get(x + lx, y, z + lz);
      if (!(side.name.endsWith("_stairs") && side.properties.half === half && side.properties.facing === facing)) {
        return "outer_right";
      }
    }
  }
  const [bx, , bz] = dirOffset(oppositeDir(facing));
  const back = grid.get(x + bx, y, z + bz);
  if (back.name.endsWith("_stairs") && back.properties.half === half) {
    const bf = back.properties.facing;
    if (bf === leftDir) {
      const [lx, , lz] = dirOffset(leftDir);
      const side = grid.get(x + lx, y, z + lz);
      if (!(side.name.endsWith("_stairs") && side.properties.half === half && side.properties.facing === facing)) {
        return "inner_left";
      }
    } else if (bf === rightDir) {
      const [rx, , rz] = dirOffset(rightDir);
      const side = grid.get(x + rx, y, z + rz);
      if (!(side.name.endsWith("_stairs") && side.properties.half === half && side.properties.facing === facing)) {
        return "inner_right";
      }
    }
  }
  return "straight";
}
function computeRailShape(grid, x, y, z, state, preferAlternateCurve = false) {
  const canCurve = state.name === "minecraft:rail";
  const hasRailAt = (rx, ry, rz) => grid.inBounds(rx, ry, rz) && isRailBlockName(grid.getName(rx, ry, rz));
  const hasUpRail = (dir) => {
    const [dx, , dz] = dirOffset(dir);
    return hasRailAt(x + dx, y + 1, z + dz) && grid.inBounds(x + dx, y, z + dz) && isFullSolidCube(grid.get(x + dx, y, z + dz));
  };
  const hasAnyRail = (dir) => {
    const [dx, , dz] = dirOffset(dir);
    return hasUpRail(dir) || hasRailAt(x + dx, y, z + dz) || hasRailAt(x + dx, y - 1, z + dz);
  };
  const n = hasAnyRail("north");
  const s = hasAnyRail("south");
  const e = hasAnyRail("east");
  const w = hasAnyRail("west");
  const upN = hasUpRail("north");
  const upS = hasUpRail("south");
  const upE = hasUpRail("east");
  const upW = hasUpRail("west");
  if (upE && !upW && !n && !s) return "ascending_east";
  if (upW && !upE && !n && !s) return "ascending_west";
  if (upN && !upS && !e && !w) return "ascending_north";
  if (upS && !upN && !e && !w) return "ascending_south";
  if ((e || w) && !(n || s)) {
    if (upE) return "ascending_east";
    if (upW) return "ascending_west";
    return "east_west";
  }
  if ((n || s) && !(e || w)) {
    if (upN) return "ascending_north";
    if (upS) return "ascending_south";
    return "north_south";
  }
  if (canCurve) {
    const count = (n ? 1 : 0) + (s ? 1 : 0) + (e ? 1 : 0) + (w ? 1 : 0);
    if (count === 2) {
      if (s && e) return "south_east";
      if (s && w) return "south_west";
      if (n && w) return "north_west";
      if (n && e) return "north_east";
    } else if (count >= 3) {
      if (!n) return preferAlternateCurve ? "south_west" : "south_east";
      if (!s) return preferAlternateCurve ? "north_west" : "north_east";
      if (!e) return preferAlternateCurve ? "north_west" : "south_west";
      if (!w) return preferAlternateCurve ? "north_east" : "south_east";
      return preferAlternateCurve ? "north_west" : "south_east";
    }
  } else {
    if (upE) return "ascending_east";
    if (upW) return "ascending_west";
    if (upN) return "ascending_north";
    if (upS) return "ascending_south";
    if (e && w) return "east_west";
    if (n && s) return "north_south";
    if (e || w) return "east_west";
    if (n || s) return "north_south";
  }
  return state.properties.shape || "north_south";
}
function resolveAutoStateAt(target, lookup, x, y, z, state, idx, explicitLocks, registry) {
  const locks = explicitLocks.get(idx);
  const props = { ...state.properties };
  let changed = false;
  const setIfUnlocked = (key, val) => {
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
      setIfUnlocked(dir, canFenceConnect(state.name, nb, dir) ? "true" : "false");
    }
  } else if (isPaneOrBars(state.name)) {
    for (const dir of HORIZONTAL_DIRS) {
      const [dx, , dz] = dirOffset(dir);
      const nb = lookup.get(x + dx, y, z + dz);
      setIfUnlocked(dir, canPaneConnect(nb) ? "true" : "false");
    }
  } else if (isWall(state.name)) {
    const above = lookup.get(x, y + 1, z);
    const aboveSolid = isFullSolidCube(above);
    const conn = {
      north: false,
      east: false,
      south: false,
      west: false
    };
    for (const dir of HORIZONTAL_DIRS) {
      const [dx, , dz] = dirOffset(dir);
      const nb = lookup.get(x + dx, y, z + dz);
      const c = canWallConnect(nb, dir);
      conn[dir] = c;
      if (!c) {
        setIfUnlocked(dir, "none");
      } else {
        const nbAbove = lookup.get(x + dx, y + 1, z + dz);
        const tall = aboveSolid || isWall(above.name) || isFullSolidCube(nbAbove);
        setIfUnlocked(dir, tall ? "tall" : "low");
      }
    }
    const straightNS = conn.north && conn.south && !conn.east && !conn.west;
    const straightEW = conn.east && conn.west && !conn.north && !conn.south;
    const shouldUp = !((straightNS || straightEW) && isAirName(above.name));
    setIfUnlocked("up", shouldUp ? "true" : "false");
  } else if (state.name.endsWith("_stairs")) {
    const shape = computeStairShape(lookup, x, y, z, state);
    setIfUnlocked("shape", shape);
  } else if (isRailBlockName(state.name)) {
    const shape = computeRailShape(lookup, x, y, z, state);
    setIfUnlocked("shape", shape);
  } else if (state.name === "minecraft:chest" || state.name === "minecraft:trapped_chest") {
    if (!locks?.has("type")) {
      const facing = state.properties.facing ?? "north";
      const rightDir = rotateHorizontalDir(facing, 1);
      const leftDir = rotateHorizontalDir(facing, 3);
      const [rx, , rz] = dirOffset(rightDir);
      const [lx, , lz] = dirOffset(leftDir);
      const rNb = lookup.inBounds(x + rx, y, z + rz) ? lookup.get(x + rx, y, z + rz) : null;
      const lNb = lookup.inBounds(x + lx, y, z + lz) ? lookup.get(x + lx, y, z + lz) : null;
      const matchRight = rNb && rNb.name === state.name && rNb.properties.facing === facing;
      const matchLeft = lNb && lNb.name === state.name && lNb.properties.facing === facing;
      if (matchRight && !matchLeft) {
        setIfUnlocked("type", "left");
      } else if (matchLeft && !matchRight) {
        setIfUnlocked("type", "right");
      } else if (!matchLeft && !matchRight) {
        setIfUnlocked("type", "single");
      }
    }
  } else if (state.name === "minecraft:redstone_wire") {
    const above = lookup.get(x, y + 1, z);
    const aboveCutsWire = isRedstoneConductor(above);
    const rawConn = {
      north: "none",
      east: "none",
      south: "none",
      west: "none"
    };
    for (const dir of HORIZONTAL_DIRS) {
      const [dx, , dz] = dirOffset(dir);
      const side = lookup.get(x + dx, y, z + dz);
      const sideUp = lookup.get(x + dx, y + 1, z + dz);
      const sideDown = lookup.get(x + dx, y - 1, z + dz);
      if (!aboveCutsWire && hasSturdyTopForDust(side) && sideUp.name === "minecraft:redstone_wire") {
        rawConn[dir] = "up";
      } else if (isRedstoneWireTarget(side, dir)) {
        rawConn[dir] = "side";
      } else if (!isRedstoneConductor(side) && sideDown.name === "minecraft:redstone_wire") {
        rawConn[dir] = "side";
      } else {
        rawConn[dir] = "none";
      }
    }
    const connectedDirs = HORIZONTAL_DIRS.filter((d) => rawConn[d] !== "none");
    if (connectedDirs.length === 1) {
      const opp = oppositeDir(connectedDirs[0]);
      if (rawConn[opp] === "none") rawConn[opp] = "side";
    } else if (connectedDirs.length === 0) {
      const anyLocked = HORIZONTAL_DIRS.some((d) => locks?.has(d));
      if (!anyLocked) {
        rawConn.north = "side";
        rawConn.east = "side";
        rawConn.south = "side";
        rawConn.west = "side";
      }
    }
    for (const dir of HORIZONTAL_DIRS) {
      setIfUnlocked(dir, rawConn[dir]);
    }
  }
  if (changed) {
    const allowed = registry.getAllowedProperties(state.name);
    const filtered = {};
    for (const [k, v] of Object.entries(props)) {
      if (k in allowed && allowed[k].includes(v)) {
        filtered[k] = v;
      }
    }
    target.set(x, y, z, {
      name: state.name,
      properties: sortProperties(filtered)
    });
  }
}
function resolveAutoStateAtCoord(grid, x, y, z, registry) {
  if (!grid.inBounds(x, y, z)) return;
  const st = grid.get(x, y, z);
  if (isAirName(st.name)) return;
  resolveAutoStateAt(grid, grid, x, y, z, st, grid.index(x, y, z), /* @__PURE__ */ new Map(), registry);
}
function isAutoStatePaletteCandidate(name) {
  if (isAirName(name)) return false;
  if (name === "minecraft:redstone_wire" || name === "minecraft:iron_bars" || name === "minecraft:glass_pane" || name === "minecraft:chest" || name === "minecraft:trapped_chest" || isRailBlockName(name)) {
    return true;
  }
  return name.endsWith("_fence") || name.endsWith("_pane") || name.endsWith("_wall") || name.endsWith("_stairs");
}
function resolveAutoStates(grid, explicitLocks, registry) {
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
function resolveSparseAutoStatesAtCoords(world, coords, explicitLocks, registry) {
  const snapshotMap = /* @__PURE__ */ new Map();
  const uniqueCoords = [];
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
  const lookupView = {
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
    computeBillOfMaterials: () => world.computeBillOfMaterials()
  };
  for (const { pos: [x, y, z], idx } of uniqueCoords) {
    const st = snapshotMap.get(idx);
    resolveAutoStateAt(world, lookupView, x, y, z, st, idx, explicitLocks, registry);
  }
}

// src/core/compiler/compile.ts
function rv(v, ctx) {
  return resolveVec3Expr(v, ctx.vars, ctx.originOffset);
}
function ri(v, ctx) {
  return evalIntExpr(v, ctx.vars);
}
function executeSingleOp(grid, op, ctx, seed) {
  switch (op.op) {
    case "set":
      executeSetOp(grid, { ...op, pos: rv(op.pos, ctx) }, ctx, seed);
      break;
    case "points":
      executePointsOp(
        grid,
        {
          ...op,
          entries: op.entries.map(([x, y, z, b]) => {
            const [rx, ry, rz] = rv([x, y, z], ctx);
            return [rx, ry, rz, b];
          })
        },
        ctx,
        seed
      );
      break;
    case "box":
      executeBoxOp(
        grid,
        { ...op, from: rv(op.from, ctx), to: rv(op.to, ctx) },
        ctx,
        seed
      );
      break;
    case "plane":
      executePlaneOp(
        grid,
        { ...op, from: rv(op.from, ctx), to: rv(op.to, ctx) },
        ctx,
        seed
      );
      break;
    case "line":
      executeLineOp(
        grid,
        { ...op, from: rv(op.from, ctx), to: rv(op.to, ctx) },
        ctx,
        seed
      );
      break;
    case "cylinder":
      executeCylinderOp(
        grid,
        {
          ...op,
          center: rv(op.center, ctx),
          height: ri(op.height, ctx)
        },
        ctx,
        seed
      );
      break;
    case "sphere":
    case "dome":
      executeSphereOrDomeOp(
        grid,
        { ...op, center: rv(op.center, ctx) },
        ctx,
        seed
      );
      break;
    case "cone":
    case "pyramid":
      executeConeOrPyramidOp(
        grid,
        {
          ...op,
          baseCenter: rv(op.baseCenter, ctx),
          height: ri(op.height, ctx)
        },
        ctx,
        seed
      );
      break;
    case "bezier_tube":
      executeBezierTubeOp(
        grid,
        { ...op, points: op.points.map((p) => rv(p, ctx)) },
        ctx,
        seed
      );
      break;
    case "gable_roof":
      executeGableRoofOp(
        grid,
        { ...op, from: rv(op.from, ctx), to: rv(op.to, ctx) },
        ctx,
        seed
      );
      break;
    case "hip_roof":
      executeHipRoofOp(
        grid,
        { ...op, from: rv(op.from, ctx), to: rv(op.to, ctx) },
        ctx,
        seed
      );
      break;
    case "compound_roof":
      executeCompoundRoofOp(
        grid,
        {
          ...op,
          sections: op.sections.map((sec) => ({
            ...sec,
            from: rv(sec.from, ctx),
            to: rv(sec.to, ctx)
          }))
        },
        ctx,
        seed
      );
      break;
    case "arch":
      executeArchOp(
        grid,
        { ...op, from: rv(op.from, ctx), to: rv(op.to, ctx) },
        ctx,
        seed
      );
      break;
    case "stairs_run":
      executeStairsRunOp(
        grid,
        {
          ...op,
          from: rv(op.from, ctx),
          steps: ri(op.steps, ctx)
        },
        ctx,
        seed
      );
      break;
    case "spiral_stairs":
      executeSpiralStairsOp(
        grid,
        {
          ...op,
          center: rv(op.center, ctx),
          height: ri(op.height, ctx)
        },
        ctx,
        seed
      );
      break;
    case "door":
      executeDoorOp(grid, { ...op, pos: rv(op.pos, ctx) }, ctx, seed);
      break;
    case "bed":
      executeBedOp(
        grid,
        { ...op, footPos: rv(op.footPos, ctx) },
        ctx,
        seed
      );
      break;
    case "double_chest":
      executeDoubleChestOp(
        grid,
        { ...op, leftPos: rv(op.leftPos, ctx) },
        ctx,
        seed
      );
      break;
    case "sign":
      executeSignOp(grid, { ...op, pos: rv(op.pos, ctx) }, ctx, seed);
      break;
    case "container":
      executeContainerOp(
        grid,
        { ...op, pos: rv(op.pos, ctx) },
        ctx,
        seed
      );
      break;
    case "redstone_component":
      executeRedstoneComponentOp(
        grid,
        { ...op, pos: rv(op.pos, ctx) },
        ctx,
        seed
      );
      break;
    case "rail_track":
      executeRailTrackOp(
        grid,
        { ...op, path: op.path.map((p) => rv(p, ctx)) },
        ctx,
        seed
      );
      break;
    case "hopper_chain":
      executeHopperChainOp(
        grid,
        {
          ...op,
          path: op.path.map((p) => rv(p, ctx)),
          into: rv(op.into, ctx)
        },
        ctx,
        seed
      );
      break;
    case "water_stream":
      executeWaterStreamOp(
        grid,
        { ...op, source: rv(op.source, ctx) },
        ctx,
        seed
      );
      break;
    case "place":
      executePlaceOp(
        grid,
        { ...op, at: rv(op.at, ctx) },
        ctx,
        seed,
        executeOpList
      );
      break;
    case "layers":
      executeLayersOp(
        grid,
        { ...op, at: rv(op.at, ctx) },
        ctx,
        seed
      );
      break;
    case "place_in_zone":
      executePlaceInZoneOp(grid, op, ctx, seed, executeOpList);
      break;
    case "room_trim":
      executeRoomTrimOp(grid, op, ctx, seed);
      break;
    case "repeat":
      executeRepeatOp(grid, op, ctx, seed, executeOpList);
      break;
    case "in_zone":
      executeInZoneOp(grid, op, ctx, seed, executeOpList);
      break;
    case "polar_repeat":
      executePolarRepeatOp(
        grid,
        { ...op, center: rv(op.center, ctx) },
        ctx,
        seed,
        executeOpList
      );
      break;
    case "mirror":
      executeMirrorOp(
        grid,
        {
          ...op,
          box: {
            from: rv(op.box.from, ctx),
            to: rv(op.box.to, ctx)
          },
          planeCoord: ri(op.planeCoord, ctx) + (op.axis === "x" ? ctx.originOffset[0] : ctx.originOffset[2])
        },
        ctx
      );
      break;
    case "replace":
      executeReplaceOp(
        grid,
        { ...op, from: rv(op.from, ctx), to: rv(op.to, ctx) },
        ctx,
        seed
      );
      break;
    case "scatter":
      executeScatterOp(
        grid,
        { ...op, from: rv(op.from, ctx), to: rv(op.to, ctx) },
        ctx,
        seed
      );
      break;
    case "clearance":
      executeClearanceOp(
        grid,
        { ...op, from: rv(op.from, ctx), to: rv(op.to, ctx) },
        ctx
      );
      break;
  }
}
function executeOpList(grid, ops, ctx, baseSeed) {
  for (let i = 0; i < ops.length; i++) {
    const op = ops[i];
    const seed = op.seed ?? (baseSeed ^ (i + 1) * 2654435761) >>> 0;
    executeSingleOp(grid, op, ctx, seed);
  }
}
var AUTO_PASS_SNAPSHOT_VOLUME_LIMIT = 5e5;
function compileBlueprint(blueprint, registryOrJson, extraLinter, options) {
  const totalVolume = blueprint.meta.size[0] * blueprint.meta.size[1] * blueprint.meta.size[2];
  const includeSnapshots = options?.includePassSnapshots !== void 0 ? options.includePassSnapshots : totalVolume <= AUTO_PASS_SNAPSHOT_VOLUME_LIMIT;
  const registry = registryOrJson instanceof BlockRegistry ? registryOrJson : new BlockRegistry(registryOrJson);
  const resolvedVars = {};
  for (const [key, rawExpr] of Object.entries(blueprint.vars ?? {})) {
    const cleanKey = key.startsWith("$") ? key.slice(1) : key;
    resolvedVars[cleanKey] = evalNumExpr(rawExpr, resolvedVars);
  }
  const resolvedZones = {};
  for (const [zName, zDef] of Object.entries(blueprint.zones ?? {})) {
    const f = resolveVec3Expr(zDef.from, resolvedVars);
    const t = resolveVec3Expr(zDef.to, resolvedVars);
    const b = normalizeBoxBounds(f, t);
    const floorY = zDef.floorY !== void 0 ? evalIntExpr(zDef.floorY, resolvedVars) : void 0;
    const openings = zDef.openings?.map((op, idx) => ({
      id: op.id ?? `opening_${idx + 1}`,
      pos: resolveVec3Expr(op.pos, resolvedVars),
      facing: op.facing,
      width: op.width,
      height: op.height,
      kind: op.kind,
      connectsTo: op.connectsTo
    }));
    resolvedZones[zName] = {
      name: zName,
      from: [b.minX, b.minY, b.minZ],
      to: [b.maxX, b.maxY, b.maxZ],
      kind: zDef.kind ?? "room",
      floorY,
      parent: zDef.parent,
      allowOverlap: zDef.allowOverlap,
      openings
    };
  }
  const grid = new VoxelGrid(blueprint.meta.size);
  const ctx = new CompileContext(
    registry,
    blueprint.palettes,
    blueprint.components,
    resolvedVars,
    resolvedZones
  );
  const passSnapshots = [];
  for (let pIdx = 0; pIdx < blueprint.passes.length; pIdx++) {
    const pass = blueprint.passes[pIdx];
    const passSeed = (pIdx + 1) * 2654435769 >>> 0;
    executeOpList(grid, pass.ops, ctx, passSeed);
    if (includeSnapshots) {
      const snap = grid.clone();
      resolveAutoStates(snap, ctx.explicitLocks, registry);
      passSnapshots.push({
        id: pass.id,
        description: pass.description,
        grid: snap
      });
    }
  }
  const loadedAreas = options?.loadedAreas;
  if (loadedAreas) {
    const orderedKeys = blueprint.areaFiles ? Object.keys(blueprint.areaFiles) : Object.keys(loadedAreas);
    const seen = /* @__PURE__ */ new Set();
    const allKeys = [...orderedKeys, ...Object.keys(loadedAreas).filter((k) => !orderedKeys.includes(k))];
    for (let aIdx = 0; aIdx < allKeys.length; aIdx++) {
      const areaKey = allKeys[aIdx];
      if (seen.has(areaKey)) continue;
      seen.add(areaKey);
      const areaBp = loadedAreas[areaKey];
      if (!areaBp) continue;
      const prevVars = ctx.vars;
      const prevPalettes = ctx.palettes;
      const prevComponents = ctx.components;
      const areaVars = { ...prevVars };
      for (const [k, rawExpr] of Object.entries(areaBp.vars ?? {})) {
        const clean = k.startsWith("$") ? k.slice(1) : k;
        areaVars[clean] = evalNumExpr(rawExpr, areaVars);
      }
      ctx.vars = areaVars;
      ctx.palettes = { ...prevPalettes, ...areaBp.palettes };
      ctx.components = { ...prevComponents, ...areaBp.components };
      try {
        for (let apIdx = 0; apIdx < areaBp.passes.length; apIdx++) {
          const areaPass = areaBp.passes[apIdx];
          const passSeed = ((aIdx + 1) * 131 + apIdx + 1) * 2654435769 >>> 0;
          executeInZoneOp(
            grid,
            {
              op: "in_zone",
              zone: areaBp.zone || areaKey,
              ops: areaPass.ops,
              clip: areaBp.clip,
              protectShell: areaBp.protectShell,
              protectOpenings: areaBp.protectOpenings
            },
            ctx,
            passSeed,
            executeOpList
          );
          if (includeSnapshots) {
            const snap = grid.clone();
            resolveAutoStates(snap, ctx.explicitLocks, registry);
            passSnapshots.push({
              id: `${areaKey}:${areaPass.id}`,
              description: areaPass.description,
              grid: snap
            });
          }
        }
      } finally {
        ctx.vars = prevVars;
        ctx.palettes = prevPalettes;
        ctx.components = prevComponents;
      }
    }
  }
  resolveAutoStates(grid, ctx.explicitLocks, registry);
  const topBlockEntities = [
    ...blueprint.blockEntities ?? [],
    ...blueprint.containers ?? []
  ];
  for (const be of topBlockEntities) {
    const pos = resolveVec3Expr(be.pos, resolvedVars);
    if (!grid.inBounds(pos[0], pos[1], pos[2])) continue;
    const st = grid.get(pos[0], pos[1], pos[2]);
    const prev = grid.getTileEntity(pos[0], pos[1], pos[2]);
    grid.setTileEntity(pos, {
      id: prev?.id ?? canonicalBlockEntityId(st.name),
      signLines: be.signLines ? [...be.signLines, "", "", "", ""].slice(0, 4) : prev?.signLines,
      items: be.items ? normalizeItemStacks(be.items) : prev?.items,
      spawnerMob: be.spawnerMob ?? prev?.spawnerMob,
      disabledSlots: be.crafterDisabledSlots ? [...be.crafterDisabledSlots] : prev?.disabledSlots,
      lecternPage: be.lecternPage ?? prev?.lecternPage,
      jukeboxRecord: be.jukeboxRecord ?? prev?.jukeboxRecord,
      outputSignal: be.comparatorSignal ?? prev?.outputSignal,
      extraNbt: prev?.extraNbt
    });
  }
  let resolvedSimulation;
  if (blueprint.simulation) {
    const sim = blueprint.simulation;
    resolvedSimulation = {
      enabled: sim.enabled,
      autoStart: sim.autoStart,
      tickRate: sim.tickRate,
      randomTickSpeed: sim.randomTickSpeed,
      mobGriefing: sim.mobGriefing,
      dayTime: sim.dayTime,
      dimension: sim.dimension,
      maxEntities: sim.maxEntities,
      spawners: sim.spawners.map((sp) => ({
        ...sp,
        pos: sp.pos ? resolveVec3Expr(sp.pos, resolvedVars) : void 0,
        from: sp.from ? resolveVec3Expr(sp.from, resolvedVars) : void 0,
        to: sp.to ? resolveVec3Expr(sp.to, resolvedVars) : void 0
      })),
      entities: sim.entities.map((ent) => ({
        ...ent,
        pos: [
          evalNumExpr(ent.pos[0], resolvedVars),
          evalNumExpr(ent.pos[1], resolvedVars),
          evalNumExpr(ent.pos[2], resolvedVars)
        ],
        items: ent.items ? normalizeItemStacks(ent.items, 27) : void 0
      })),
      triggers: sim.triggers.map((tr) => ({
        ...tr,
        pos: tr.pos ? resolveVec3Expr(tr.pos, resolvedVars) : void 0,
        items: tr.items ? normalizeItemStacks(tr.items, 27) : void 0
      }))
    };
  }
  const issues = [...ctx.warnings];
  if (extraLinter) {
    issues.push(...extraLinter(grid, registry, blueprint, resolvedZones));
  }
  const materials = grid.computeBillOfMaterials();
  const stats = {
    size: [grid.size[0], grid.size[1], grid.size[2]],
    volume: grid.volume,
    nonAirBlocks: grid.countNonAir(),
    uniqueStates: grid.palette.length,
    tileEntitiesCount: grid.tileEntities.size,
    errorCount: issues.filter((i) => i.severity === "error").length,
    warningCount: issues.filter((i) => i.severity === "warning").length,
    materials
  };
  return {
    blueprint,
    grid,
    passSnapshots,
    zones: resolvedZones,
    ...resolvedSimulation ? { simulation: resolvedSimulation } : {},
    issues,
    stats
  };
}
function compileBlueprintWithAreasSync(blueprint, registryOrJson, loadAreaSync, extraLinter, options) {
  const loadedAreas = {};
  for (const [key, relPath] of Object.entries(blueprint.areaFiles ?? {})) {
    loadedAreas[key] = parseAreaBlueprint(loadAreaSync(relPath));
  }
  return compileBlueprint(blueprint, registryOrJson, extraLinter, {
    ...options,
    loadedAreas
  });
}

// src/core/assembly/assembly-schema.ts
var SocketKindSchema = external_exports.enum(["doorway", "hallway", "wall_walk", "bridge"]);
var AssemblySocketSchema = external_exports.object({
  id: external_exports.string().min(1),
  pos: Vec3ExprSchema,
  facing: HorizontalDirSchema,
  width: external_exports.number().int().min(1).max(16).default(2),
  height: external_exports.number().int().min(2).max(16).default(3),
  kind: SocketKindSchema.default("doorway")
});
var AssemblyModuleDeclSchema = external_exports.object({
  file: external_exports.string().min(1),
  sockets: external_exports.array(AssemblySocketSchema).default([])
});
var PlacementRepeatSchema = external_exports.object({
  count: Vec3ExprSchema,
  step: Vec3ExprSchema
});
var AssemblyPlacementSchema = external_exports.object({
  id: external_exports.string().min(1),
  module: external_exports.string().min(1),
  at: Vec3ExprSchema,
  rotate: RotationSchema.default(0),
  mirror: MirrorAxisSchema.default("none"),
  regionGroup: external_exports.string().min(1).optional(),
  repeat: PlacementRepeatSchema.optional(),
  overlapAllowed: external_exports.boolean().default(false),
  mask: external_exports.enum(["replace_all", "only_air"]).default("replace_all")
});
var AssemblyConnectionSchema = external_exports.object({
  from: external_exports.string().min(1),
  to: external_exports.string().min(1),
  maxGap: external_exports.number().int().min(0).max(8).default(1)
});
var AssemblyBlueprintSchema = external_exports.object({
  version: external_exports.literal("1.0").default("1.0"),
  meta: external_exports.object({
    name: external_exports.string().min(1),
    author: external_exports.string().default("MCBuild Architect"),
    description: external_exports.string().default(""),
    style: external_exports.string().default("custom"),
    mode: external_exports.enum(["aesthetic", "technical", "hybrid"]).default("aesthetic"),
    size: external_exports.tuple([
      external_exports.number().int().min(1).max(1024),
      external_exports.number().int().min(1).max(384),
      external_exports.number().int().min(1).max(1024)
    ]),
    front: HorizontalDirSchema.default("south"),
    mcDataVersion: external_exports.number().int().default(4189)
  }),
  vars: external_exports.record(external_exports.string(), external_exports.union([external_exports.number(), external_exports.string()])).default({}),
  palettes: external_exports.record(external_exports.string(), BlockSpecSchema).default({}),
  sitePasses: external_exports.array(BuildPassSchema).default([]),
  modules: external_exports.record(external_exports.string(), AssemblyModuleDeclSchema),
  placements: external_exports.array(AssemblyPlacementSchema).min(1),
  connections: external_exports.array(AssemblyConnectionSchema).default([])
});
var AssemblyValidationError = class extends Error {
  details;
  constructor(details) {
    super(`Invalid .mcassembly.json blueprint:
  - ${details.join("\n  - ")}`);
    this.name = "AssemblyValidationError";
    this.details = details;
  }
};
function parseAssemblyBlueprint(raw) {
  const result = AssemblyBlueprintSchema.safeParse(raw);
  if (!result.success) {
    const formatted = result.error.issues.map((iss) => {
      const pathStr = iss.path.length > 0 ? iss.path.join(".") : "root";
      return `[${pathStr}] ${iss.message}`;
    });
    throw new AssemblyValidationError(formatted);
  }
  return result.data;
}

// src/core/sparse-grid.ts
var CHUNK_SIZE = 16;
var CHUNK_VOLUME = CHUNK_SIZE * CHUNK_SIZE * CHUNK_SIZE;
var SparseChunkGrid = class {
  size;
  palette;
  paletteIndex;
  chunks = /* @__PURE__ */ new Map();
  chunkCounts = /* @__PURE__ */ new Map();
  tileEntities = /* @__PURE__ */ new Map();
  totalNonAir = 0;
  constructor(size) {
    const sx = Math.max(1, Math.floor(size[0]));
    const sy = Math.max(1, Math.floor(size[1]));
    const sz = Math.max(1, Math.floor(size[2]));
    this.size = [sx, sy, sz];
    this.palette = [AIR_STATE];
    this.paletteIndex = /* @__PURE__ */ new Map([[formatBlockState(AIR_STATE), 0]]);
  }
  get volume() {
    return this.size[0] * this.size[1] * this.size[2];
  }
  inBounds(x, y, z) {
    return x >= 0 && y >= 0 && z >= 0 && x < this.size[0] && y < this.size[1] && z < this.size[2];
  }
  index(x, y, z) {
    return x + z * this.size[0] + y * this.size[0] * this.size[2];
  }
  coordsFromIndex(idx) {
    const sx = this.size[0];
    const sz = this.size[2];
    const layer = sx * sz;
    const y = Math.floor(idx / layer);
    const rem = idx % layer;
    const z = Math.floor(rem / sx);
    const x = rem % sx;
    return [x, y, z];
  }
  chunkKey(cx, cy, cz) {
    return cy << 12 | cz << 6 | cx;
  }
  getOrAddPaletteIndex(state) {
    if (isAirName(state.name) && state.name === "minecraft:air") {
      return 0;
    }
    const normalized = {
      name: state.name,
      properties: sortProperties(state.properties)
    };
    const key = formatBlockState(normalized);
    const existing = this.paletteIndex.get(key);
    if (existing !== void 0) return existing;
    const idx = this.palette.length;
    this.palette.push(normalized);
    this.paletteIndex.set(key, idx);
    return idx;
  }
  set(x, y, z, state, mask) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (!this.inBounds(ix, iy, iz)) return false;
    const cx = ix >> 4;
    const cy = iy >> 4;
    const cz = iz >> 4;
    const cKey = this.chunkKey(cx, cy, cz);
    const localIdx = ix & 15 | (iz & 15) << 4 | (iy & 15) << 8;
    const chunk = this.chunks.get(cKey);
    const oldPIdx = chunk ? chunk[localIdx] : 0;
    if (mask && mask !== "replace_all") {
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
  getPaletteIndex(x, y, z) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (!this.inBounds(ix, iy, iz)) return 0;
    const chunk = this.chunks.get(this.chunkKey(ix >> 4, iy >> 4, iz >> 4));
    if (!chunk) return 0;
    return chunk[ix & 15 | (iz & 15) << 4 | (iy & 15) << 8];
  }
  get(x, y, z) {
    const pIdx = this.getPaletteIndex(x, y, z);
    return this.palette[pIdx] ?? AIR_STATE;
  }
  getName(x, y, z) {
    return this.get(x, y, z).name;
  }
  isAir(x, y, z) {
    return isAirName(this.getName(x, y, z));
  }
  setTileEntity(pos, data) {
    const ix = Math.round(pos[0]);
    const iy = Math.round(pos[1]);
    const iz = Math.round(pos[2]);
    if (!this.inBounds(ix, iy, iz)) return;
    this.tileEntities.set(this.index(ix, iy, iz), {
      ...data,
      pos: [ix, iy, iz]
    });
  }
  getTileEntity(x, y, z) {
    if (!this.inBounds(x, y, z)) return void 0;
    return this.tileEntities.get(this.index(x, y, z));
  }
  getAllTileEntities() {
    return Array.from(this.tileEntities.values());
  }
  countNonAir() {
    return this.totalNonAir;
  }
  getActiveChunkCount() {
    return this.chunks.size;
  }
  getActiveChunkCoords() {
    const out = [];
    for (const cKey of this.chunks.keys()) {
      const cx = cKey & 63;
      const cz = cKey >>> 6 & 63;
      const cy = cKey >>> 12;
      out.push([cx, cy, cz]);
    }
    return out;
  }
  getNonAirBounds() {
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
      max: [maxX, maxY, maxZ]
    };
  }
  forEachNonAir(cb) {
    const [sx, sy, sz] = this.size;
    for (const [cKey, chunk] of this.chunks.entries()) {
      const bx = (cKey & 63) << 4;
      const bz = (cKey >>> 6 & 63) << 4;
      const by = cKey >>> 12 << 4;
      const xLim = Math.min(CHUNK_SIZE, sx - bx);
      const yLim = Math.min(CHUNK_SIZE, sy - by);
      const zLim = Math.min(CHUNK_SIZE, sz - bz);
      for (let ly = 0; ly < yLim; ly++) {
        const wy = by + ly;
        const yOff = ly << 8;
        for (let lz = 0; lz < zLim; lz++) {
          const wz = bz + lz;
          const yzOff = yOff | lz << 4;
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
  forEachNonAirInBox(min, max, cb) {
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
              const yzOff = yOff | lz << 4;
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
  extractSubGrid(from, to) {
    const x0 = Math.max(0, Math.min(from[0], to[0]));
    const y0 = Math.max(0, Math.min(from[1], to[1]));
    const z0 = Math.max(0, Math.min(from[2], to[2]));
    const x1 = Math.min(this.size[0] - 1, Math.max(from[0], to[0]));
    const y1 = Math.min(this.size[1] - 1, Math.max(from[1], to[1]));
    const z1 = Math.min(this.size[2] - 1, Math.max(from[2], to[2]));
    const sub = new VoxelGrid([
      Math.max(1, x1 - x0 + 1),
      Math.max(1, y1 - y0 + 1),
      Math.max(1, z1 - z0 + 1)
    ]);
    this.forEachNonAirInBox([x0, y0, z0], [x1, y1, z1], (wx, wy, wz, state, idx) => {
      sub.set(wx - x0, wy - y0, wz - z0, state);
      const te = this.tileEntities.get(idx);
      if (te) {
        sub.setTileEntity([wx - x0, wy - y0, wz - z0], {
          id: te.id,
          signLines: te.signLines ? [...te.signLines] : void 0,
          items: te.items ? te.items.map((it) => ({ ...it })) : void 0,
          extraNbt: te.extraNbt ? structuredClone(te.extraNbt) : void 0
        });
      }
    });
    return sub;
  }
  computeBillOfMaterials() {
    const counts = /* @__PURE__ */ new Map();
    this.forEachNonAir((_x, _y, _z, st) => {
      accumulateMaterialEntry(counts, st);
    });
    return finalizeMaterialEntries(counts);
  }
};

// src/core/linter/physics-linter.ts
var GRAVITY_BLOCKS = /* @__PURE__ */ new Set([
  "minecraft:sand",
  "minecraft:red_sand",
  "minecraft:gravel",
  "minecraft:anvil",
  "minecraft:chipped_anvil",
  "minecraft:damaged_anvil",
  "minecraft:dragon_egg",
  "minecraft:suspicious_sand",
  "minecraft:suspicious_gravel"
]);
function isGravityBlock(name) {
  return GRAVITY_BLOCKS.has(name) || name.endsWith("_concrete_powder");
}
var WALL_ATTACHED_BLOCKS = /* @__PURE__ */ new Set([
  "minecraft:wall_torch",
  "minecraft:soul_wall_torch",
  "minecraft:redstone_wall_torch",
  "minecraft:ladder",
  "minecraft:tripwire_hook"
]);
function isWallAttached(state) {
  const n = state.name;
  if (WALL_ATTACHED_BLOCKS.has(n)) return true;
  if (n.endsWith("_wall_sign") || n.endsWith("_wall_banner")) return true;
  if ((n === "minecraft:lever" || n.endsWith("_button")) && state.properties.face === "wall") {
    return true;
  }
  return false;
}
var FLOOR_SUPPORTED_BLOCKS = /* @__PURE__ */ new Set([
  "minecraft:repeater",
  "minecraft:comparator",
  "minecraft:redstone_wire",
  "minecraft:rail",
  "minecraft:powered_rail",
  "minecraft:detector_rail",
  "minecraft:activator_rail",
  "minecraft:torch",
  "minecraft:soul_torch",
  "minecraft:redstone_torch",
  "minecraft:sugar_cane",
  "minecraft:wheat",
  "minecraft:carrots",
  "minecraft:potatoes",
  "minecraft:beetroots",
  "minecraft:short_grass",
  "minecraft:tall_grass",
  "minecraft:fern",
  "minecraft:flower_pot",
  "minecraft:brewing_stand",
  "minecraft:stonecutter"
]);
function requiresFloorSupport(state) {
  const n = state.name;
  if (FLOOR_SUPPORTED_BLOCKS.has(n)) return true;
  if (n.endsWith("_carpet") || n.endsWith("_pressure_plate") || n.endsWith("_bed") || n.endsWith("_candle") || n === "minecraft:candle") {
    return true;
  }
  if (n.endsWith("_door") && state.properties.half === "lower") return true;
  if ((n === "minecraft:lever" || n.endsWith("_button")) && state.properties.face === "floor") {
    return true;
  }
  return false;
}
function isFluidOrAir(name) {
  return isAirName(name) || name === "minecraft:water" || name === "minecraft:lava";
}
function lintPhysics(grid, _registry) {
  const issues = [];
  grid.forEachNonAir((x, y, z, state) => {
    const n = state.name;
    if (isGravityBlock(n) && y > 0) {
      const below = grid.getName(x, y - 1, z);
      if (isFluidOrAir(below)) {
        issues.push({
          severity: "warning",
          code: "GRAVITY_FLOATING",
          pos: [x, y, z],
          block: n,
          message: `Gravity-affected block ${n} at [${x}, ${y}, ${z}] has no solid support beneath it.`,
          suggestion: "Place a solid block, slab, or string beneath gravity blocks."
        });
      }
    }
    if (isWallAttached(state)) {
      const facing = state.properties.facing;
      if (facing) {
        const [dx, , dz] = dirOffset(oppositeDir(facing));
        const sx = x + dx;
        const sz = z + dz;
        if (grid.inBounds(sx, y, sz) && isFluidOrAir(grid.getName(sx, y, sz))) {
          issues.push({
            severity: "error",
            code: "UNSUPPORTED_ATTACHMENT",
            pos: [x, y, z],
            block: n,
            message: `Wall-mounted ${n}[facing=${facing}] at [${x}, ${y}, ${z}] has air/fluid behind it at [${sx}, ${y}, ${sz}].`,
            suggestion: `Place a supporting solid block at [${sx}, ${y}, ${sz}] or change facing.`
          });
        }
      }
    }
    if (n === "minecraft:lantern" || n === "minecraft:soul_lantern") {
      if (state.properties.hanging === "true") {
        if (grid.inBounds(x, y + 1, z) && isFluidOrAir(grid.getName(x, y + 1, z))) {
          issues.push({
            severity: "error",
            code: "UNSUPPORTED_ATTACHMENT",
            pos: [x, y, z],
            block: n,
            message: `Hanging ${n} at [${x}, ${y}, ${z}] has no block above it to hang from.`,
            suggestion: `Place a chain, slab, fence, or block at [${x}, ${y + 1}, ${z}].`
          });
        }
      } else if (y > 0 && isFluidOrAir(grid.getName(x, y - 1, z))) {
        issues.push({
          severity: "error",
          code: "UNSUPPORTED_FLOOR_BLOCK",
          pos: [x, y, z],
          block: n,
          message: `Standing ${n} at [${x}, ${y}, ${z}] floats over air/fluid.`,
          suggestion: `Place a block beneath [${x}, ${y}, ${z}] or set hanging=true.`
        });
      }
    }
    if (requiresFloorSupport(state) && y > 0) {
      const below = grid.getName(x, y - 1, z);
      if (isFluidOrAir(below)) {
        issues.push({
          severity: "error",
          code: "UNSUPPORTED_FLOOR_BLOCK",
          pos: [x, y, z],
          block: n,
          message: `${n} at [${x}, ${y}, ${z}] requires a block directly beneath it (found ${below}).`,
          suggestion: `Place a supporting block at [${x}, ${y - 1}, ${z}].`
        });
      }
    }
    if (n.endsWith("_door")) {
      const half = state.properties.half;
      if (half === "lower") {
        const up = grid.get(x, y + 1, z);
        if (up.name !== n || up.properties.half !== "upper") {
          issues.push({
            severity: "error",
            code: "ORPHAN_MULTIBLOCK",
            pos: [x, y, z],
            block: n,
            message: `Lower door half at [${x}, ${y}, ${z}] is missing its upper half at [${x}, ${y + 1}, ${z}].`,
            suggestion: 'Use the "door" op so both halves are placed atomically.'
          });
        }
      } else if (half === "upper") {
        const down = grid.get(x, y - 1, z);
        if (down.name !== n || down.properties.half !== "lower") {
          issues.push({
            severity: "error",
            code: "ORPHAN_MULTIBLOCK",
            pos: [x, y, z],
            block: n,
            message: `Upper door half at [${x}, ${y}, ${z}] is missing its lower half at [${x}, ${y - 1}, ${z}].`,
            suggestion: 'Use the "door" op so both halves are placed atomically.'
          });
        }
      }
    }
    if (n.endsWith("_bed")) {
      const facing = state.properties.facing;
      if (facing) {
        if (state.properties.part === "foot") {
          const [dx, , dz] = dirOffset(facing);
          const head = grid.get(x + dx, y, z + dz);
          if (head.name !== n || head.properties.part !== "head") {
            issues.push({
              severity: "error",
              code: "ORPHAN_MULTIBLOCK",
              pos: [x, y, z],
              block: n,
              message: `Bed foot at [${x}, ${y}, ${z}] is missing bed head at [${x + dx}, ${y}, ${z + dz}].`,
              suggestion: 'Use the "bed" op so both halves are placed atomically.'
            });
          }
        } else if (state.properties.part === "head") {
          const [dx, , dz] = dirOffset(oppositeDir(facing));
          const foot = grid.get(x + dx, y, z + dz);
          if (foot.name !== n || foot.properties.part !== "foot") {
            issues.push({
              severity: "error",
              code: "ORPHAN_MULTIBLOCK",
              pos: [x, y, z],
              block: n,
              message: `Bed head at [${x}, ${y}, ${z}] is missing bed foot at [${x + dx}, ${y}, ${z + dz}].`,
              suggestion: 'Use the "bed" op so both halves are placed atomically.'
            });
          }
        }
      }
    }
  });
  return issues;
}

// src/core/linter/redstone-linter.ts
var VALID_HOPPER_TARGETS = /* @__PURE__ */ new Set([
  "minecraft:chest",
  "minecraft:trapped_chest",
  "minecraft:barrel",
  "minecraft:hopper",
  "minecraft:dropper",
  "minecraft:dispenser",
  "minecraft:furnace",
  "minecraft:blast_furnace",
  "minecraft:smoker",
  "minecraft:crafter",
  "minecraft:composter",
  "minecraft:brewing_stand",
  "minecraft:chiseled_bookshelf",
  "minecraft:jukebox",
  "minecraft:decorated_pot",
  "minecraft:rail",
  "minecraft:powered_rail",
  "minecraft:detector_rail",
  "minecraft:activator_rail",
  "minecraft:shulker_box"
]);
function isValidHopperTarget(name) {
  return VALID_HOPPER_TARGETS.has(name) || name.endsWith("_shulker_box");
}
var IMMOVABLE_BLOCKS = /* @__PURE__ */ new Set([
  "minecraft:obsidian",
  "minecraft:crying_obsidian",
  "minecraft:bedrock",
  "minecraft:reinforced_deepslate",
  "minecraft:barrier",
  "minecraft:lodestone",
  "minecraft:respawn_anchor",
  "minecraft:chest",
  "minecraft:trapped_chest",
  "minecraft:ender_chest",
  "minecraft:barrel",
  "minecraft:hopper",
  "minecraft:dropper",
  "minecraft:dispenser",
  "minecraft:furnace",
  "minecraft:blast_furnace",
  "minecraft:smoker",
  "minecraft:crafter",
  "minecraft:spawner",
  "minecraft:trial_spawner",
  "minecraft:vault",
  "minecraft:enchanting_table",
  "minecraft:brewing_stand",
  "minecraft:beacon",
  "minecraft:jukebox",
  "minecraft:lectern",
  "minecraft:campfire",
  "minecraft:soul_campfire",
  "minecraft:sculk_sensor",
  "minecraft:calibrated_sculk_sensor",
  "minecraft:sculk_shrieker",
  "minecraft:sculk_catalyst",
  "minecraft:beehive",
  "minecraft:bee_nest",
  "minecraft:bell",
  "minecraft:conduit",
  "minecraft:chiseled_bookshelf",
  "minecraft:decorated_pot"
]);
var HORIZONTAL_DIRS2 = ["north", "east", "south", "west"];
function lintRedstone(grid, _registry) {
  const issues = [];
  grid.forEachNonAir((x, y, z, state) => {
    const n = state.name;
    if (n === "minecraft:hopper") {
      const facing = state.properties.facing ?? "down";
      const [dx, dy, dz] = dirOffset(facing);
      const tx = x + dx;
      const ty = y + dy;
      const tz = z + dz;
      if (grid.inBounds(tx, ty, tz)) {
        const target = grid.getName(tx, ty, tz);
        if (!isValidHopperTarget(target)) {
          const readByComparator = HORIZONTAL_DIRS2.some((d) => {
            const [cx, , cz] = dirOffset(d);
            const nb = grid.get(x + cx, y, z + cz);
            return nb.name === "minecraft:comparator";
          });
          if (!readByComparator) {
            issues.push({
              severity: "warning",
              code: "HOPPER_INVALID_TARGET",
              pos: [x, y, z],
              block: n,
              message: `Hopper[facing=${facing}] at [${x}, ${y}, ${z}] points into ${target} at [${tx}, ${ty}, ${tz}], which is not an inventory container.`,
              suggestion: "Point the hopper into a chest, barrel, hopper, crafter, or use hopper_chain."
            });
          }
        }
      }
    }
    if ((n === "minecraft:water" || n === "minecraft:lava") && state.properties.level === "0") {
      const below = y > 0 ? grid.getName(x, y - 1, z) : "minecraft:stone";
      const belowSolid = !isAirName(below) && below !== "minecraft:water" && below !== "minecraft:lava";
      if (belowSolid) {
        for (const dir of HORIZONTAL_DIRS2) {
          const [dx, , dz] = dirOffset(dir);
          const nx = x + dx;
          const nz = z + dz;
          if (!grid.inBounds(nx, y, nz)) continue;
          if (isAirName(grid.getName(nx, y, nz))) {
            issues.push({
              severity: "warning",
              code: "UNCONTAINED_FLUID",
              pos: [x, y, z],
              block: n,
              message: `${n} source at [${x}, ${y}, ${z}] sits on a solid floor adjacent to air at [${nx}, ${y}, ${nz}] and will spill.`,
              suggestion: `Enclose [${nx}, ${y}, ${nz}] with a solid block/glass/sign or continue a water_stream channel.`
            });
            break;
          }
        }
      }
    }
    if (n === "minecraft:piston" || n === "minecraft:sticky_piston") {
      const facing = state.properties.facing ?? "north";
      const [dx, dy, dz] = dirOffset(facing);
      const tx = x + dx;
      const ty = y + dy;
      const tz = z + dz;
      if (grid.inBounds(tx, ty, tz)) {
        const target = grid.getName(tx, ty, tz);
        if (IMMOVABLE_BLOCKS.has(target)) {
          issues.push({
            severity: "error",
            code: "PISTON_IMMOVABLE_BLOCK",
            pos: [x, y, z],
            block: n,
            message: `${n}[facing=${facing}] at [${x}, ${y}, ${z}] faces immovable block ${target} at [${tx}, ${ty}, ${tz}].`,
            suggestion: "Move the immovable block or rotate piston facing."
          });
        }
      }
    }
    if (n === "minecraft:water" || n === "minecraft:lava") {
      const dirsFlow = [
        [1, 0, 0],
        [-1, 0, 0],
        [0, -1, 0],
        [0, 0, 1],
        [0, 0, -1]
      ];
      for (const [dx, dy, dz] of dirsFlow) {
        const nx = x + dx;
        const ny = y + dy;
        const nz = z + dz;
        if (!grid.inBounds(nx, ny, nz)) continue;
        const nbName = grid.getName(nx, ny, nz);
        const isWashable = nbName === "minecraft:redstone_wire" || nbName === "minecraft:repeater" || nbName === "minecraft:comparator" || nbName === "minecraft:redstone_torch" || nbName === "minecraft:redstone_wall_torch" || nbName === "minecraft:lever" || nbName.endsWith("_button") || nbName.endsWith("_pressure_plate");
        if (isWashable) {
          issues.push({
            severity: "error",
            code: "FLUID_REDSTONE_HAZARD",
            pos: [nx, ny, nz],
            block: nbName,
            message: `${n} at [${x}, ${y}, ${z}] sits directly against fragile redstone component ${nbName} at [${nx}, ${ny}, ${nz}] and will wash it away.`,
            suggestion: `Separate fluids from fragile redstone blocks with a solid wall or glass block.`
          });
        }
      }
    }
  });
  const POWER_SOURCES = /* @__PURE__ */ new Set([
    "minecraft:redstone_torch",
    "minecraft:redstone_wall_torch",
    "minecraft:redstone_block",
    "minecraft:repeater",
    "minecraft:comparator",
    "minecraft:observer",
    "minecraft:lever",
    "minecraft:target",
    "minecraft:daylight_detector",
    "minecraft:trapped_chest",
    "minecraft:tripwire_hook",
    "minecraft:detector_rail",
    "minecraft:lectern",
    "minecraft:sculk_sensor",
    "minecraft:calibrated_sculk_sensor"
  ]);
  const isPowerSource = (name) => POWER_SOURCES.has(name) || name.endsWith("_button") || name.endsWith("_pressure_plate");
  const wireDist = /* @__PURE__ */ new Map();
  const wireQueue = [];
  const wireNodes = [];
  grid.forEachNonAir((x, y, z, state) => {
    if (state.name !== "minecraft:redstone_wire") return;
    wireNodes.push([x, y, z]);
    let touchesSource = false;
    const adjDirs = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1]
    ];
    for (const [dx, dy, dz] of adjDirs) {
      const nx = x + dx;
      const ny = y + dy;
      const nz = z + dz;
      if (!grid.inBounds(nx, ny, nz)) continue;
      const nb = grid.get(nx, ny, nz);
      if (isPowerSource(nb.name)) {
        touchesSource = true;
        break;
      }
      if (isFullSolidCube(nb)) {
        for (const [bx, by, bz] of adjDirs) {
          const px = nx + bx;
          const py = ny + by;
          const pz = nz + bz;
          if (!grid.inBounds(px, py, pz)) continue;
          if (isPowerSource(grid.getName(px, py, pz))) {
            touchesSource = true;
            break;
          }
        }
        if (touchesSource) break;
      }
    }
    if (touchesSource) {
      wireDist.set(grid.index(x, y, z), 1);
      wireQueue.push([x, y, z]);
    }
  });
  if (wireNodes.length > 0) {
    let wqHead = 0;
    while (wqHead < wireQueue.length) {
      const [x, y, z] = wireQueue[wqHead++];
      const d = wireDist.get(grid.index(x, y, z)) ?? 0;
      for (const dir of HORIZONTAL_DIRS2) {
        const [ox, , oz] = dirOffset(dir);
        for (const dy of [-1, 0, 1]) {
          const nx = x + ox;
          const ny = y + dy;
          const nz = z + oz;
          if (!grid.inBounds(nx, ny, nz)) continue;
          if (grid.getName(nx, ny, nz) !== "minecraft:redstone_wire") continue;
          const lowerY = Math.min(y, ny);
          const lowX = dy === 1 ? x : nx;
          const lowZ = dy === 1 ? z : nz;
          if (dy !== 0 && isRedstoneConductor(grid.get(lowX, lowerY + 1, lowZ))) continue;
          const nIdx = grid.index(nx, ny, nz);
          const prevDist = wireDist.get(nIdx);
          if (prevDist === void 0 || d + 1 < prevDist) {
            wireDist.set(nIdx, d + 1);
            wireQueue.push([nx, ny, nz]);
          }
        }
      }
    }
    let overlengthWarned = false;
    for (const [wx, wy, wz] of wireNodes) {
      const dist = wireDist.get(grid.index(wx, wy, wz)) ?? -1;
      if (dist > 15 && !overlengthWarned) {
        overlengthWarned = true;
        issues.push({
          severity: "warning",
          code: "REDSTONE_SIGNAL_OVERLENGTH",
          pos: [wx, wy, wz],
          block: "minecraft:redstone_wire",
          message: `Redstone dust at [${wx}, ${wy}, ${wz}] is ${dist} blocks from its nearest source/repeater (>15 max signal length).`,
          suggestion: "Insert a repeater along the wire before step 15 to boost signal back to 15."
        });
      }
    }
  }
  const hopperTargetIdx = /* @__PURE__ */ new Map();
  grid.forEachNonAir((x, y, z, state) => {
    if (state.name !== "minecraft:hopper") return;
    const facing = state.properties.facing ?? "down";
    const [dx, dy, dz] = dirOffset(facing);
    const tx = x + dx;
    const ty = y + dy;
    const tz = z + dz;
    if (grid.inBounds(tx, ty, tz) && grid.getName(tx, ty, tz) === "minecraft:hopper") {
      hopperTargetIdx.set(grid.index(x, y, z), {
        pos: [x, y, z],
        targetIdx: grid.index(tx, ty, tz)
      });
    }
  });
  const reportedLoops = /* @__PURE__ */ new Set();
  for (const [startIdx, info] of hopperTargetIdx) {
    if (reportedLoops.has(startIdx)) continue;
    const seen = /* @__PURE__ */ new Map();
    let cur = startIdx;
    const path = [];
    while (cur !== void 0 && !seen.has(cur)) {
      seen.set(cur, path.length);
      path.push(cur);
      cur = hopperTargetIdx.get(cur)?.targetIdx;
    }
    if (cur !== void 0 && seen.has(cur)) {
      const cycleStart = seen.get(cur);
      const cycle = path.slice(cycleStart);
      if (cycle.length >= 2) {
        const isEthoClock = cycle.length === 2 && cycle.some((hIdx) => {
          const hPos = hopperTargetIdx.get(hIdx).pos;
          return HORIZONTAL_DIRS2.some((d) => {
            const [cx, , cz] = dirOffset(d);
            return grid.inBounds(hPos[0] + cx, hPos[1], hPos[2] + cz) && grid.getName(hPos[0] + cx, hPos[1], hPos[2] + cz) === "minecraft:comparator";
          });
        });
        if (!isEthoClock) {
          for (const nodeIdx of cycle) reportedLoops.add(nodeIdx);
          issues.push({
            severity: "warning",
            code: "HOPPER_LOOP",
            pos: info.pos,
            block: "minecraft:hopper",
            message: `Hopper at [${info.pos.join(", ")}] forms a ${cycle.length}-hopper circular loop that traps items forever.`,
            suggestion: "Redirect the final hopper out to a chest, barrel, dropper, or water stream."
          });
        } else {
          for (const nodeIdx of cycle) reportedLoops.add(nodeIdx);
        }
      }
    }
  }
  return issues;
}

// src/core/ascii/room-map.ts
function keyXZ(x, z) {
  return `${x},${z}`;
}
function computeZoneRichnessStats(grid, zone) {
  const shell = analyzeZoneShell(grid, zone);
  const { innerMinX, innerMaxX, innerMinZ, innerMaxZ, floorY } = shell;
  let innerFloorTiles = 0;
  let occupiedFloorTiles = 0;
  let wallDetailCount = 0;
  let ceilingDetailCount = 0;
  const coveredWindowPositions = [];
  const coveredSeen = /* @__PURE__ */ new Set();
  for (let z = innerMinZ; z <= innerMaxZ; z++) {
    for (let x = innerMinX; x <= innerMaxX; x++) {
      innerFloorTiles++;
      const cy = shell.ceilingYAt(x, z);
      const isPerimeter = x === innerMinX || x === innerMaxX || z === innerMinZ || z === innerMaxZ;
      let floorHasObj = false;
      for (let y = floorY; y < cy && y <= zone.to[1]; y++) {
        if (!grid.inBounds(x, y, z)) continue;
        const st = grid.get(x, y, z);
        if (isAirName(st.name)) continue;
        if (y === floorY) {
          floorHasObj = true;
        }
        if (isPerimeter && y >= floorY + 1 && y < cy - 1) {
          wallDetailCount++;
        }
        if (y >= cy - 2 && y >= floorY + 2 && cy - floorY >= 3) {
          ceilingDetailCount++;
        }
      }
      if (floorHasObj) occupiedFloorTiles++;
    }
  }
  const sides = ["north", "south", "west", "east"];
  for (const side of sides) {
    const w = shell.walls[side];
    const alongStart = side === "north" || side === "south" ? innerMinX : innerMinZ;
    const alongEnd = side === "north" || side === "south" ? innerMaxX : innerMaxZ;
    for (let u = alongStart; u <= alongEnd; u++) {
      const wx = side === "north" || side === "south" ? u : w.wallCoord;
      const wz = side === "north" || side === "south" ? w.wallCoord : u;
      const ix = side === "north" || side === "south" ? u : w.innerCoord;
      const iz = side === "north" || side === "south" ? w.innerCoord : u;
      const topCheck = Math.min(grid.size[1] - 1, Math.max(zone.to[1], floorY + 3));
      for (let y = floorY; y <= topCheck; y++) {
        if (!grid.inBounds(wx, y, wz) || !grid.inBounds(ix, y, iz)) continue;
        if (!isWindowBlockName(grid.getName(wx, y, wz))) continue;
        const indoorState = grid.get(ix, y, iz);
        if (!isAirName(indoorState.name) && isFullSolidCube(indoorState) && !isWindowBlockName(indoorState.name)) {
          const k = `${ix},${y},${iz}`;
          if (!coveredSeen.has(k)) {
            coveredSeen.add(k);
            coveredWindowPositions.push([ix, y, iz]);
          }
        }
      }
    }
  }
  const floorCoveragePct = innerFloorTiles > 0 ? Math.round(occupiedFloorTiles / innerFloorTiles * 100) : 0;
  return {
    stats: {
      innerFloorTiles,
      occupiedFloorTiles,
      floorCoveragePct,
      wallDetailCount,
      ceilingDetailCount,
      coveredWindowsCount: coveredWindowPositions.length
    },
    coveredWindowPositions
  };
}
function analyzeRoomMap(grid, zone, _spatial) {
  const shell = analyzeZoneShell(grid, zone);
  const [x0, , z0] = zone.from;
  const [x1, , z1] = zone.to;
  const { innerMinX, innerMaxX, innerMinZ, innerMaxZ, floorY, minCeilY, maxCeilY } = shell;
  const innerW = Math.max(1, innerMaxX - innerMinX + 1);
  const innerD = Math.max(1, innerMaxZ - innerMinZ + 1);
  const innerH = Math.max(1, minCeilY - floorY);
  const openingNodes = [];
  const seenNode = /* @__PURE__ */ new Set();
  const addOpeningNode = (x, z) => {
    const cx = Math.max(innerMinX, Math.min(innerMaxX, x));
    const cz = Math.max(innerMinZ, Math.min(innerMaxZ, z));
    const k = keyXZ(cx, cz);
    if (!seenNode.has(k)) {
      seenNode.add(k);
      openingNodes.push([cx, cz]);
    }
  };
  for (const side of ["north", "south", "east", "west"]) {
    for (const k of shell.walls[side].openingInteriorKeys) {
      const [sx, sz] = k.split(",").map(Number);
      addOpeningNode(sx, sz);
    }
  }
  for (const op of zone.openings ?? []) {
    if (op.kind !== "window") {
      addOpeningNode(op.pos[0], op.pos[2]);
    }
  }
  const walkwayKeys = /* @__PURE__ */ new Set();
  for (const [ox, oz] of openingNodes) {
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = ox + dx;
        const nz = oz + dz;
        if (nx >= innerMinX && nx <= innerMaxX && nz >= innerMinZ && nz <= innerMaxZ && Math.abs(dx) + Math.abs(dz) <= 1) {
          walkwayKeys.add(keyXZ(nx, nz));
        }
      }
    }
  }
  for (let i = 1; i < openingNodes.length; i++) {
    const start = openingNodes[0];
    const goal = openingNodes[i];
    const parent = /* @__PURE__ */ new Map();
    const startK = keyXZ(start[0], start[1]);
    const goalK = keyXZ(goal[0], goal[1]);
    parent.set(startK, null);
    const q = [start];
    let head = 0;
    let found = false;
    while (head < q.length) {
      const [cx, cz] = q[head++];
      if (cx === goal[0] && cz === goal[1]) {
        found = true;
        break;
      }
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ]) {
        const nx = cx + dx;
        const nz = cz + dz;
        if (nx < innerMinX || nx > innerMaxX || nz < innerMinZ || nz > innerMaxZ) continue;
        const nk = keyXZ(nx, nz);
        if (parent.has(nk)) continue;
        parent.set(nk, keyXZ(cx, cz));
        q.push([nx, nz]);
      }
    }
    if (found) {
      let cur = goalK;
      while (cur) {
        walkwayKeys.add(cur);
        cur = parent.get(cur) ?? null;
      }
    }
  }
  const asciiLines = [];
  const widthTotal = x1 - x0 + 1;
  let xTickTens = "     ";
  let xTickOnes = "     ";
  for (let lx = 0; lx < widthTotal; lx++) {
    xTickTens += lx >= 10 ? String(Math.floor(lx / 10) % 10) : " ";
    xTickOnes += String(lx % 10);
  }
  if (widthTotal > 10) asciiLines.push(xTickTens);
  asciiLines.push(xTickOnes + "  (local X)");
  for (let z = z0; z <= z1; z++) {
    const lz = z - z0;
    let row = `${String(lz).padStart(3, " ")}: `;
    for (let x = x0; x <= x1; x++) {
      const isPerimeter = x === x0 || x === x1 || z === z0 || z === z1;
      const k = keyXZ(x, z);
      let hasWindow = false;
      let hasDoor = false;
      let hasStair = shell.stairKeys.has(k);
      let hasSolidWall = false;
      let hasInteriorObj = false;
      const scanMaxY = Math.min(grid.size[1] - 1, Math.max(zone.to[1], floorY + 3));
      for (let y = floorY; y <= scanMaxY; y++) {
        if (!grid.inBounds(x, y, z)) continue;
        const st = grid.get(x, y, z);
        const nm = st.name;
        if (isWindowBlockName(nm)) hasWindow = true;
        if (isDoorOrOpeningBlockName(nm)) hasDoor = true;
        if (y <= floorY + 2 && !isAirName(nm) && !isWindowBlockName(nm) && !isDoorOrOpeningBlockName(nm)) {
          if (isPerimeter) hasSolidWall = true;
          else if (y <= floorY + 1) hasInteriorObj = true;
        }
      }
      if (isPerimeter) {
        const isDeclaredOpening = (zone.openings ?? []).some(
          (op) => op.kind !== "window" && op.pos[0] === x && op.pos[2] === z
        );
        if (hasDoor || isDeclaredOpening || !hasSolidWall && !hasWindow) {
          row += "D";
        } else if (hasWindow) {
          row += "G";
        } else {
          row += "#";
        }
      } else {
        if (hasStair) {
          row += "S";
        } else if (hasDoor) {
          row += "D";
        } else if (hasInteriorObj) {
          row += "o";
        } else if (walkwayKeys.has(k)) {
          row += "*";
        } else {
          row += ".";
        }
      }
    }
    asciiLines.push(row);
  }
  const walls = ["north", "south", "west", "east"].map(
    (side) => {
      const w = shell.walls[side];
      const baseAxis = side === "north" || side === "south" ? x0 : z0;
      const axisName = side === "north" || side === "south" ? "x" : "z";
      const localCoord = side === "north" || side === "south" ? w.wallCoord - z0 : w.wallCoord - x0;
      const spans = w.spans.map((sp) => ({
        startLocal: sp.start - baseAxis,
        endLocal: sp.end - baseAxis,
        length: sp.end - sp.start + 1,
        kind: sp.kind
      }));
      const parts = spans.map(
        (sp) => `${sp.kind} ${axisName}=${sp.startLocal}..${sp.endLocal} (${sp.length}blk)`
      );
      const label = side[0].toUpperCase() + side.slice(1);
      return {
        side,
        localCoord,
        hasShellWall: w.hasShellWall,
        spans,
        summaryText: `${label} (${side === "north" || side === "south" ? `z=${localCoord}` : `x=${localCoord}`}${w.hasShellWall ? "" : ", open"}): ${parts.length > 0 ? parts.join(", ") : "none"}`
      };
    }
  );
  const { stats: richness } = computeZoneRichnessStats(grid, zone);
  return {
    name: zone.name,
    kind: zone.kind,
    from: zone.from,
    to: zone.to,
    floorY,
    minCeilY,
    maxCeilY,
    isSlopedCeiling: maxCeilY > minCeilY,
    innerMin: [innerMinX, innerMinZ],
    innerMax: [innerMaxX, innerMaxZ],
    innerSize: [innerW, innerH, innerD],
    walls,
    asciiLines,
    richness
  };
}
function renderRoomMapsText(grid, zones, spatial, opts = {}) {
  const filterSet = opts.zoneFilter && opts.zoneFilter.length > 0 ? new Set(opts.zoneFilter) : null;
  const targets = Object.values(zones).filter((z) => {
    if (filterSet) return filterSet.has(z.name);
    return z.kind === "room" || z.kind === "hallway" || z.kind === "stairwell";
  });
  if (targets.length === 0) {
    return 'No interior zones defined in blueprint. Add top-level "zones" (kind: "room" | "hallway" | "stairwell") to inspect per-room floor/wall maps.';
  }
  const out = [];
  out.push(
    "Legend: #=Wall  G=Window  D=Door/Archway  S=Stairs  *=Walkway/Apron  o=Furniture/Object  .=Free Floor"
  );
  out.push("");
  for (const zone of targets) {
    const r = analyzeRoomMap(grid, zone, spatial);
    const ceilStr = r.isSlopedCeiling ? `sloped Y=${r.minCeilY}..${r.maxCeilY}` : `flat Y=${r.minCeilY}`;
    out.push(
      `=== ROOM: ${r.name} (${r.kind}) | world=[${r.from.join(",")}..${r.to.join(",")}] | inner=${r.innerSize.join("x")} | floorY=${r.floorY} | ceiling=${ceilStr} ===`
    );
    out.push(
      `Richness: floor=${r.richness.floorCoveragePct}% (${r.richness.occupiedFloorTiles}/${r.richness.innerFloorTiles} tiles), wallDetail=${r.richness.wallDetailCount}, ceilDetail=${r.richness.ceilingDetailCount}, coveredWindows=${r.richness.coveredWindowsCount}`
    );
    out.push("Walls (in_zone local coords):");
    for (const w of r.walls) {
      out.push(`  - ${w.summaryText}`);
    }
    out.push(...r.asciiLines);
    out.push("");
  }
  return out.join("\n");
}

// src/core/linter/spatial-linter.ts
var HORIZONTAL_DIRS3 = ["north", "east", "south", "west"];
function isGlassOrTransparentBarrier(name) {
  return name === "minecraft:glass" || name === "minecraft:tinted_glass" || name.endsWith("_stained_glass") || name === "minecraft:glass_pane" || name.endsWith("_stained_glass_pane") || name === "minecraft:iron_bars";
}
function isEnclosureWallOrOpening(state) {
  const n = state.name;
  if (isAirName(n)) return false;
  if (n.endsWith("_door") || n.endsWith("_fence_gate") || isGlassOrTransparentBarrier(n)) {
    return true;
  }
  if (isFullSolidCube(state)) return true;
  if (n.endsWith("_stairs") || n.endsWith("_slab") || n.endsWith("_wall") || n.endsWith("_fence")) {
    return true;
  }
  return false;
}
function isPassableForPlayer(state) {
  const n = state.name;
  if (isAirName(n)) return true;
  if (n.endsWith("_door") || n.endsWith("_fence_gate")) return true;
  if (n.endsWith("_trapdoor") && state.properties.open === "true") return true;
  if (n === "minecraft:torch" || n === "minecraft:wall_torch" || n === "minecraft:soul_torch" || n === "minecraft:soul_wall_torch" || n === "minecraft:redstone_torch" || n === "minecraft:redstone_wall_torch" || n === "minecraft:ladder" || n === "minecraft:vine" || n === "minecraft:redstone_wire" || n === "minecraft:lever" || n === "minecraft:flower_pot" || n === "minecraft:tripwire") {
    return true;
  }
  if (n.endsWith("_sign") || n.endsWith("_wall_sign") || n.endsWith("_hanging_sign") || n.endsWith("_banner") || n.endsWith("_wall_banner") || n.endsWith("_carpet") || n.endsWith("_button") || n.endsWith("_pressure_plate") || n.endsWith("rail")) {
    return true;
  }
  if (n === "minecraft:lantern" || n === "minecraft:soul_lantern") {
    return false;
  }
  return false;
}
function isWalkableFloor(state) {
  const n = state.name;
  if (isAirName(n) || n === "minecraft:water" || n === "minecraft:lava") return false;
  if (isPassableForPlayer(state)) {
    return false;
  }
  if (n.endsWith("_fence") || n.endsWith("_wall") || n.endsWith("_fence_gate")) return false;
  if (isFullSolidCube(state)) return true;
  if (n.endsWith("_stairs") || n.endsWith("_slab")) return true;
  if (n === "minecraft:hopper" || n === "minecraft:chest" || n === "minecraft:trapped_chest" || n === "minecraft:ender_chest" || n === "minecraft:barrel" || n === "minecraft:enchanting_table" || n === "minecraft:lectern" || n === "minecraft:composter" || n === "minecraft:cauldron" || n === "minecraft:water_cauldron" || n === "minecraft:farmland" || n === "minecraft:dirt_path") {
    return true;
  }
  return false;
}
function isHalfStepFloor(state) {
  const n = state.name;
  return n.endsWith("_stairs") && state.properties.half !== "top" || n.endsWith("_slab") && state.properties.type !== "double";
}
function isSpawnableSurface(state) {
  const n = state.name;
  if (isAirName(n) || isGlassOrTransparentBarrier(n)) return false;
  if (n.endsWith("_slab")) return state.properties.type === "top" || state.properties.type === "double";
  if (n.endsWith("_stairs")) return state.properties.half === "top";
  if (n === "minecraft:bedrock" || n.endsWith("_leaves")) return false;
  return isFullSolidCube(state);
}
function getBlockLightEmission(state) {
  const n = state.name;
  if (n === "minecraft:lantern" || n === "minecraft:glowstone" || n === "minecraft:sea_lantern" || n === "minecraft:shroomlight" || n === "minecraft:jack_o_lantern" || n === "minecraft:beacon" || n === "minecraft:conduit" || n === "minecraft:end_rod" || n === "minecraft:ochre_froglight" || n === "minecraft:verdant_froglight" || n === "minecraft:pearlescent_froglight" || n === "minecraft:campfire" || n === "minecraft:lava") {
    return 15;
  }
  if (n === "minecraft:redstone_lamp") {
    return state.properties.lit === "true" ? 15 : 0;
  }
  if (n === "minecraft:furnace" || n === "minecraft:blast_furnace" || n === "minecraft:smoker") {
    return state.properties.lit === "true" ? 13 : 0;
  }
  if (n === "minecraft:torch" || n === "minecraft:wall_torch") return 14;
  if (n === "minecraft:soul_lantern" || n === "minecraft:soul_torch" || n === "minecraft:soul_wall_torch" || n === "minecraft:soul_campfire") {
    return 10;
  }
  if (n === "minecraft:redstone_torch" || n === "minecraft:redstone_wall_torch") {
    return state.properties.lit === "false" ? 0 : 7;
  }
  if (n === "minecraft:repeater" && state.properties.powered === "true") {
    return 7;
  }
  if (n.endsWith("candle") && state.properties.lit === "true") {
    const count = Number(state.properties.candles ?? "1");
    return Math.min(12, Math.max(3, count * 3));
  }
  if (n === "minecraft:magma_block") return 3;
  return 0;
}
function isHeatOrChimneySource(name) {
  return name === "minecraft:campfire" || name === "minecraft:soul_campfire" || name === "minecraft:furnace" || name === "minecraft:blast_furnace" || name === "minecraft:smoker" || name === "minecraft:fire" || name === "minecraft:soul_fire";
}
function computeLightGrid(grid) {
  const [sx, sy, sz] = grid.size;
  const light = new Uint8Array(sx * sy * sz);
  const queueX = [];
  const queueY = [];
  const queueZ = [];
  grid.forEachNonAir((x, y, z, state) => {
    const emit = getBlockLightEmission(state);
    if (emit > 0) {
      const idx = grid.index(x, y, z);
      if (emit > light[idx]) {
        light[idx] = emit;
        queueX.push(x);
        queueY.push(y);
        queueZ.push(z);
      }
    }
  });
  const dirs6 = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1]
  ];
  let head = 0;
  while (head < queueX.length) {
    const x = queueX[head];
    const y = queueY[head];
    const z = queueZ[head];
    head++;
    const curLight = light[grid.index(x, y, z)];
    if (curLight <= 1) continue;
    const nextLevel = curLight - 1;
    for (const [dx, dy, dz] of dirs6) {
      const nx = x + dx;
      const ny = y + dy;
      const nz = z + dz;
      if (!grid.inBounds(nx, ny, nz)) continue;
      const nbState = grid.get(nx, ny, nz);
      if (isFullSolidCube(nbState) && !isGlassOrTransparentBarrier(nbState.name)) continue;
      const nIdx = grid.index(nx, ny, nz);
      if (nextLevel > light[nIdx]) {
        light[nIdx] = nextLevel;
        queueX.push(nx);
        queueY.push(ny);
        queueZ.push(nz);
      }
    }
  }
  return light;
}
function lintSpatial(grid, _registry, blueprint, zones) {
  const [sx, sy, sz] = grid.size;
  const issues = [];
  const totalVoxels = sx * sy * sz;
  const reachable = new Uint8Array(totalVoxels);
  const isTechnical = blueprint?.meta.mode === "technical";
  const canStand = (x, feetY, z) => {
    if (!grid.inBounds(x, feetY, z) || !grid.inBounds(x, feetY + 1, z)) return false;
    if (feetY <= 0) return false;
    const floorState = grid.get(x, feetY - 1, z);
    if (!isWalkableFloor(floorState)) return false;
    const feetState = grid.get(x, feetY, z);
    const headState = grid.get(x, feetY + 1, z);
    return isPassableForPlayer(feetState) && isPassableForPlayer(headState);
  };
  const canStandInPlace = (x, feetY, z) => {
    if (!grid.inBounds(x, feetY, z) || !grid.inBounds(x, feetY + 1, z)) return false;
    return isPassableForPlayer(grid.get(x, feetY, z)) && isPassableForPlayer(grid.get(x, feetY + 1, z));
  };
  const doorPositions = [];
  grid.forEachNonAir((x, y, z, state) => {
    if (state.name.endsWith("_door") && state.properties.half === "lower") {
      const facing = state.properties.facing ?? "south";
      doorPositions.push({ pos: [x, y, z], facing });
    }
  });
  const walkQueue = [];
  const enqueueWalk = (x, feetY, z) => {
    if (!grid.inBounds(x, feetY, z)) return;
    const idx = grid.index(x, feetY, z);
    if (reachable[idx]) return;
    if (!canStand(x, feetY, z)) return;
    reachable[idx] = 1;
    walkQueue.push([x, feetY, z]);
  };
  for (const door of doorPositions) {
    const [dx, dy, dz] = door.pos;
    const [fx, , fz] = dirOffset(door.facing);
    const [bx, , bz] = dirOffset(oppositeDir(door.facing));
    const frontClear = canStandInPlace(dx + fx, dy, dz + fz) || canStandInPlace(dx + fx, dy - 1, dz + fz);
    const backClear = canStandInPlace(dx + bx, dy, dz + bz) || canStandInPlace(dx + bx, dy - 1, dz + bz);
    const doorItselfClear = canStand(dx, dy, dz);
    if (!doorItselfClear || !frontClear || !backClear) {
      issues.push({
        severity: "error",
        code: "DOOR_BLOCKED",
        pos: [dx, dy, dz],
        block: grid.getName(dx, dy, dz),
        message: `Doorway at [${dx}, ${dy}, ${dz}] lacks 1x2 clear entry/exit space on one or both sides.`,
        suggestion: "Ensure at least 2 air blocks above floor on both the front and interior sides of every door."
      });
    }
    if (!isTechnical && grid.inBounds(dx, dy + 2, dz) && isAirName(grid.getName(dx, dy + 2, dz))) {
      const wallAlongX = door.facing === "north" || door.facing === "south";
      const sideOffsets = wallAlongX ? [[-1, 0], [1, 0]] : [[0, -1], [0, 1]];
      let solidFlanks = 0;
      for (const [sdx, sdz] of sideOffsets) {
        const sx2 = dx + sdx;
        const sz2 = dz + sdz;
        if (grid.inBounds(sx2, dy + 2, sz2) && isFullSolidCube(grid.get(sx2, dy + 2, sz2))) {
          solidFlanks++;
        }
      }
      if (solidFlanks >= 1) {
        issues.push({
          severity: "error",
          code: "DOOR_HEADER_GAP",
          pos: [dx, dy + 2, dz],
          block: "minecraft:air",
          message: `Empty air gap at [${dx}, ${dy + 2}, ${dz}] directly above door at [${dx}, ${dy}, ${dz}].`,
          suggestion: "Keep wall lintel solid at door y+2 (carve only 2 blocks tall for standard doors, or specify lintelBlock on door op)."
        });
      }
    }
    enqueueWalk(dx, dy, dz);
    enqueueWalk(dx + fx, dy, dz + fz);
    enqueueWalk(dx + fx, dy - 1, dz + fz);
    enqueueWalk(dx + bx, dy, dz + bz);
    enqueueWalk(dx + bx, dy - 1, dz + bz);
  }
  if (doorPositions.length === 0 && !isTechnical) {
    for (let z = 0; z < sz; z++) {
      for (let x = 0; x < sx; x++) {
        if (x === 0 || z === 0 || x === sx - 1 || z === sz - 1) {
          for (let y = 1; y <= Math.min(3, sy - 2); y++) {
            enqueueWalk(x, y, z);
          }
        }
      }
    }
  }
  let wHead = 0;
  while (wHead < walkQueue.length) {
    const [x, y, z] = walkQueue[wHead++];
    const curFloor = grid.get(x, y - 1, z);
    const curFeet = grid.get(x, y, z);
    if (curFeet.name === "minecraft:ladder") {
      if (y + 1 < sy - 1 && grid.getName(x, y + 1, z) === "minecraft:ladder") {
        if (canStandInPlace(x, y + 1, z)) {
          const idxUp = grid.index(x, y + 1, z);
          if (!reachable[idxUp]) {
            reachable[idxUp] = 1;
            walkQueue.push([x, y + 1, z]);
          }
        }
      }
      if (y - 1 >= 1) enqueueWalk(x, y - 1, z);
    }
    for (const dir of HORIZONTAL_DIRS3) {
      const [ox, , oz] = dirOffset(dir);
      const nx = x + ox;
      const nz = z + oz;
      if (!grid.inBounds(nx, y, nz)) continue;
      enqueueWalk(nx, y, nz);
      if (y + 1 < sy - 1 && grid.inBounds(nx, y + 1, nz)) {
        const targetStep = grid.get(nx, y, nz);
        const canStep = isHalfStepFloor(targetStep) || isHalfStepFloor(curFloor) || grid.inBounds(x, y + 2, z) && isPassableForPlayer(grid.get(x, y + 2, z));
        if (canStep) {
          enqueueWalk(nx, y + 1, nz);
        }
      }
      if (y - 1 >= 1 && canStandInPlace(nx, y, nz)) {
        enqueueWalk(nx, y - 1, nz);
        if (y - 2 >= 1 && canStandInPlace(nx, y - 1, nz)) {
          enqueueWalk(nx, y - 2, nz);
        }
      }
      if (grid.inBounds(nx, y, nz) && grid.getName(nx, y, nz) === "minecraft:ladder" && canStandInPlace(nx, y, nz)) {
        const lIdx = grid.index(nx, y, nz);
        if (!reachable[lIdx]) {
          reachable[lIdx] = 1;
          walkQueue.push([nx, y, nz]);
        }
      }
    }
  }
  const directSky = new Uint8Array(totalVoxels);
  const coveredXZ = new Uint8Array(sx * sz);
  for (let z = 0; z < sz; z++) {
    for (let x = 0; x < sx; x++) {
      let seenOverhead = false;
      for (let y = sy - 1; y >= 0; y--) {
        const st = grid.get(x, y, z);
        if (!isAirName(st.name)) {
          seenOverhead = true;
          if (y > 0) coveredXZ[x + z * sx] = 1;
        } else if (!seenOverhead) {
          directSky[grid.index(x, y, z)] = 1;
        }
      }
    }
  }
  const enclosed2D = new Uint8Array(totalVoxels);
  if (!isTechnical) {
    for (let y = 1; y < sy - 1; y++) {
      const outside2D = new Uint8Array(sx * sz);
      const q2 = [];
      const trySeed2D = (px, pz) => {
        const i2 = px + pz * sx;
        if (outside2D[i2]) return;
        const st = grid.get(px, y, pz);
        if (isEnclosureWallOrOpening(st)) return;
        outside2D[i2] = 1;
        q2.push(i2);
      };
      for (let x = 0; x < sx; x++) {
        trySeed2D(x, 0);
        trySeed2D(x, sz - 1);
      }
      for (let z = 0; z < sz; z++) {
        trySeed2D(0, z);
        trySeed2D(sx - 1, z);
      }
      let h2 = 0;
      while (h2 < q2.length) {
        const i2 = q2[h2++];
        const cx = i2 % sx;
        const cz = Math.floor(i2 / sx);
        if (cx > 0) trySeed2D(cx - 1, cz);
        if (cx + 1 < sx) trySeed2D(cx + 1, cz);
        if (cz > 0) trySeed2D(cx, cz - 1);
        if (cz + 1 < sz) trySeed2D(cx, cz + 1);
      }
      for (let z = 1; z < sz - 1; z++) {
        for (let x = 1; x < sx - 1; x++) {
          const i2 = x + z * sx;
          if (!outside2D[i2]) {
            const st = grid.get(x, y, z);
            if (!isEnclosureWallOrOpening(st)) {
              enclosed2D[grid.index(x, y, z)] = 1;
            }
          }
        }
      }
    }
  }
  let roofLeaks = 0;
  if (!isTechnical) {
    const visitedInterior = new Uint8Array(totalVoxels);
    const dirs6 = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1]
    ];
    const reportedLeaks = /* @__PURE__ */ new Set();
    for (let y = 1; y < sy - 1; y++) {
      for (let z = 1; z < sz - 1; z++) {
        for (let x = 1; x < sx - 1; x++) {
          const startIdx = grid.index(x, y, z);
          if (!enclosed2D[startIdx] || visitedInterior[startIdx]) continue;
          const comp = [];
          const q = [[x, y, z]];
          visitedInterior[startIdx] = 1;
          let head = 0;
          let coveredCount = 0;
          const xzFootprint = /* @__PURE__ */ new Map();
          while (head < q.length) {
            const [cx, cy, cz] = q[head++];
            comp.push([cx, cy, cz]);
            if (coveredXZ[cx + cz * sx]) coveredCount++;
            const xzKey2 = `${cx},${cz}`;
            if (!xzFootprint.has(xzKey2) || cy > xzFootprint.get(xzKey2)[1]) {
              xzFootprint.set(xzKey2, [cx, cy, cz]);
            }
            for (const [dx, dy, dz] of dirs6) {
              const nx = cx + dx;
              const ny = cy + dy;
              const nz = cz + dz;
              if (!grid.inBounds(nx, ny, nz)) continue;
              const nIdx = grid.index(nx, ny, nz);
              if (!enclosed2D[nIdx] || visitedInterior[nIdx]) continue;
              visitedInterior[nIdx] = 1;
              q.push([nx, ny, nz]);
            }
          }
          const coveredRatio = comp.length > 0 ? coveredCount / comp.length : 0;
          if (comp.length < 4 || coveredRatio < 0.45) continue;
          for (const [, [cx, topEnclosedY, cz]] of xzFootprint) {
            if (!directSky[grid.index(cx, topEnclosedY, cz)]) continue;
            let isChimney = false;
            for (let cy = topEnclosedY; cy >= 1; cy--) {
              if (isHeatOrChimneySource(grid.getName(cx, cy, cz))) {
                isChimney = true;
                break;
              }
            }
            if (isChimney) continue;
            let leakY = topEnclosedY;
            for (let scanY = Math.min(sy - 2, topEnclosedY + 24); scanY >= topEnclosedY; scanY--) {
              const hasRimNeighbor = HORIZONTAL_DIRS3.some((d) => {
                const [ox, , oz] = dirOffset(d);
                return grid.inBounds(cx + ox, scanY, cz + oz) && !grid.isAir(cx + ox, scanY, cz + oz);
              });
              if (hasRimNeighbor && directSky[grid.index(cx, scanY, cz)]) {
                leakY = scanY;
                break;
              }
            }
            const key = `${cx},${leakY},${cz}`;
            if (!reportedLeaks.has(key) && roofLeaks < 20) {
              reportedLeaks.add(key);
              roofLeaks++;
              issues.push({
                severity: "error",
                code: "ROOF_OR_WALL_LEAK",
                pos: [cx, leakY, cz],
                message: `Watertight roof/ceiling leak at [${cx}, ${leakY}, ${cz}]: enclosed interior sees open sky.`,
                suggestion: "Seal with solid backing (backingBlock), extend dormer cheek walls, or place glass/slab over this gap."
              });
            }
          }
          const shellVisited = /* @__PURE__ */ new Set();
          const shellQueue = [];
          for (const cell of comp) {
            const idx = grid.index(cell[0], cell[1], cell[2]);
            shellVisited.add(idx);
            shellQueue.push(cell);
          }
          let sHead = 0;
          while (sHead < shellQueue.length) {
            const [cx, cy, cz] = shellQueue[sHead++];
            for (const [dx, dy, dz] of dirs6) {
              if (dy < 0 && !enclosed2D[grid.index(cx, cy, cz)]) continue;
              const nx = cx + dx;
              const ny = cy + dy;
              const nz = cz + dz;
              if (!grid.inBounds(nx, ny, nz)) continue;
              const nIdx = grid.index(nx, ny, nz);
              if (shellVisited.has(nIdx)) continue;
              const st = grid.get(nx, ny, nz);
              if (isEnclosureWallOrOpening(st)) continue;
              if (!enclosed2D[nIdx] && !coveredXZ[cx + cz * sx] && !coveredXZ[nx + nz * sx]) continue;
              if (!enclosed2D[nIdx] && directSky[nIdx]) {
                let isChimney = false;
                for (let cy2 = ny; cy2 >= 1; cy2--) {
                  if (isHeatOrChimneySource(grid.getName(nx, cy2, nz))) {
                    isChimney = true;
                    break;
                  }
                }
                if (isChimney) continue;
                let rimSides = 0;
                for (const d of HORIZONTAL_DIRS3) {
                  const [ox, , oz] = dirOffset(d);
                  if (grid.inBounds(nx + ox, ny, nz + oz) && !grid.isAir(nx + ox, ny, nz + oz)) {
                    rimSides++;
                  }
                }
                if (rimSides >= 2) {
                  const key = `${nx},${ny},${nz}`;
                  if (!reportedLeaks.has(key) && roofLeaks < 20) {
                    reportedLeaks.add(key);
                    roofLeaks++;
                    issues.push({
                      severity: "error",
                      code: "ROOF_OR_WALL_LEAK",
                      pos: [nx, ny, nz],
                      message: `6-connected roof/shell pinhole at [${nx}, ${ny}, ${nz}] leaks from enclosed interior to outside air.`,
                      suggestion: "Add backingBlock under roof stairs or enable watertight cone/dome shell fill."
                    });
                  }
                }
                continue;
              }
              if (enclosed2D[nIdx] || coveredXZ[nx + nz * sx]) {
                shellVisited.add(nIdx);
                shellQueue.push([nx, ny, nz]);
              }
            }
          }
        }
      }
    }
  }
  let staircasesChecked = 0;
  const stairFlights = [];
  if (!isTechnical) {
    const reportedStairs = /* @__PURE__ */ new Set();
    const stairVisited = new Uint8Array(totalVoxels);
    grid.forEachNonAir((x, y, z, state) => {
      const n = state.name;
      if (!n.endsWith("_stairs") || state.properties.half === "top") return;
      const feetY = y + 1;
      const nearbyReachable = grid.inBounds(x, feetY, z) && reachable[grid.index(x, feetY, z)] === 1 || HORIZONTAL_DIRS3.some((d) => {
        const [ox, , oz] = dirOffset(d);
        return grid.inBounds(x + ox, y, z + oz) && reachable[grid.index(x + ox, y, z + oz)] === 1 || grid.inBounds(x + ox, feetY, z + oz) && reachable[grid.index(x + ox, feetY, z + oz)] === 1;
      });
      if (nearbyReachable && grid.inBounds(x, y + 2, z)) {
        const b1 = grid.get(x, y + 1, z);
        const b2 = grid.get(x, y + 2, z);
        if (!isPassableForPlayer(b1) || !isPassableForPlayer(b2)) {
          const key = `${x},${y},${z}`;
          if (!reportedStairs.has(key)) {
            reportedStairs.add(key);
            issues.push({
              severity: "error",
              code: "STAIR_HEADROOM_BLOCKED",
              pos: [x, y, z],
              block: n,
              message: `Staircase tread at [${x}, ${y}, ${z}] has blocked player headroom above it (${!isPassableForPlayer(b1) ? b1.name : b2.name}).`,
              suggestion: "Clear at least 3 air blocks above every staircase tread or enable protectClearance."
            });
          }
        }
      }
      const idx = grid.index(x, y, z);
      if (stairVisited[idx]) return;
      const cluster = [];
      const clusterSet = /* @__PURE__ */ new Set();
      const sq = [[x, y, z]];
      stairVisited[idx] = 1;
      clusterSet.add(idx);
      let sHead = 0;
      let anyReachable = false;
      let anyInsideEnclosed = false;
      let skyExposedCount = 0;
      let minY = y;
      let maxY = y;
      const distinctFacings = /* @__PURE__ */ new Set();
      while (sHead < sq.length) {
        const [cx, cy, cz] = sq[sHead++];
        const cState = grid.get(cx, cy, cz);
        const fProp = cState.properties.facing;
        if (fProp && HORIZONTAL_DIRS3.includes(fProp)) distinctFacings.add(fProp);
        cluster.push([cx, cy, cz]);
        minY = Math.min(minY, cy);
        maxY = Math.max(maxY, cy);
        if (grid.inBounds(cx, cy + 1, cz)) {
          if (directSky[grid.index(cx, cy + 1, cz)]) skyExposedCount++;
          if (reachable[grid.index(cx, cy + 1, cz)]) anyReachable = true;
          if (enclosed2D[grid.index(cx, cy + 1, cz)]) anyInsideEnclosed = true;
        }
        for (let dy = -1; dy <= 1; dy++) {
          for (const d of HORIZONTAL_DIRS3) {
            const [ox, , oz] = dirOffset(d);
            const nx = cx + ox;
            const ny = cy + dy;
            const nz = cz + oz;
            if (!grid.inBounds(nx, ny, nz)) continue;
            const nIdx = grid.index(nx, ny, nz);
            if (stairVisited[nIdx]) continue;
            const nb = grid.get(nx, ny, nz);
            if (nb.name.endsWith("_stairs") && nb.properties.half !== "top") {
              stairVisited[nIdx] = 1;
              clusterSet.add(nIdx);
              sq.push([nx, ny, nz]);
            }
          }
        }
      }
      const isRoofSlope = cluster.length >= 12 && skyExposedCount / cluster.length >= 0.35;
      if (!isRoofSlope && (anyInsideEnclosed || anyReachable) && cluster.length >= 2) {
        staircasesChecked++;
      }
      const isInteriorClimbingFlight = !isRoofSlope && anyInsideEnclosed && maxY - minY >= 1 && cluster.length >= 2;
      if (!isInteriorClimbingFlight) return;
      const flightDir = distinctFacings.size === 1 ? [...distinctFacings][0] : void 0;
      const bottomTreads = cluster.filter(([, cy]) => cy === minY);
      const topTreads = cluster.filter(([, cy]) => cy === maxY);
      let bottomEntryPos;
      for (const [bx, by, bz] of bottomTreads) {
        const approachDirs = flightDir ? [oppositeDir(flightDir)] : HORIZONTAL_DIRS3;
        for (const ad of approachDirs) {
          const [ox, , oz] = dirOffset(ad);
          const nx = bx + ox;
          const nz = bz + oz;
          for (const fy of [by, by + 1, by - 1]) {
            if (!grid.inBounds(nx, fy, nz)) continue;
            if (clusterSet.has(grid.index(nx, fy, nz))) continue;
            if (canStand(nx, fy, nz) && reachable[grid.index(nx, fy, nz)] === 1) {
              bottomEntryPos = [nx, fy, nz];
              break;
            }
          }
          if (bottomEntryPos) break;
        }
        if (bottomEntryPos) break;
      }
      let topExitPos;
      for (const [tx, ty, tz] of topTreads) {
        const exitDirs = flightDir ? [flightDir, ...HORIZONTAL_DIRS3.filter((d) => d !== flightDir)] : HORIZONTAL_DIRS3;
        for (const ed of exitDirs) {
          const [ox, , oz] = dirOffset(ed);
          const nx = tx + ox;
          const nz = tz + oz;
          for (const fy of [ty + 1, ty + 2, ty]) {
            if (!grid.inBounds(nx, fy, nz)) continue;
            if (clusterSet.has(grid.index(nx, fy, nz))) continue;
            if (canStand(nx, fy, nz) && reachable[grid.index(nx, fy, nz)] === 1) {
              topExitPos = [nx, fy, nz];
              break;
            }
          }
          if (topExitPos) break;
        }
        if (topExitPos) break;
      }
      stairFlights.push({
        treads: cluster,
        minY,
        maxY,
        bottomEntryPos,
        topExitPos,
        direction: flightDir
      });
      if (!anyReachable && maxY - minY >= 2 && cluster.length >= 3) {
        issues.push({
          severity: "error",
          code: "STAIR_UNREACHABLE",
          pos: cluster[0],
          block: n,
          message: `Interior staircase flight (${cluster.length} treads, y=${minY}..${maxY}) is unreachable from exterior doors.`,
          suggestion: "Connect its bottom landing to a walkable room/doorway or open blocked doorway."
        });
      } else if (anyReachable && !bottomEntryPos) {
        issues.push({
          severity: "error",
          code: "STAIR_BOTTOM_UNREACHABLE",
          pos: bottomTreads[0] ?? cluster[0],
          block: n,
          message: `Staircase flight (y=${minY}..${maxY}) has no walkable entry path at its bottom step around [${(bottomTreads[0] ?? cluster[0]).join(", ")}].`,
          suggestion: "Move the staircase away from the blocking wall or carve an open doorway/landing before the bottom step."
        });
      } else if (anyReachable && !topExitPos) {
        issues.push({
          severity: "error",
          code: "STAIR_TOP_BLOCKED",
          pos: topTreads[0] ?? cluster[0],
          block: n,
          message: `Staircase flight (y=${minY}..${maxY}) has no walkable upper landing exit around [${(topTreads[0] ?? cluster[0]).join(", ")}].`,
          suggestion: "Open an upper floor landing and headroom clearance at the top of the staircase."
        });
      }
    });
  }
  let blockedWindows = 0;
  grid.forEachNonAir((x, y, z, state) => {
    const n = state.name;
    if (!isGlassOrTransparentBarrier(n) || n === "minecraft:iron_bars") return;
    const isPane = n.endsWith("_pane");
    if (!isPane) return;
    const hasNSWall = grid.inBounds(x, y, z - 1) && !grid.isAir(x, y, z - 1) && grid.inBounds(x, y, z + 1) && !grid.isAir(x, y, z + 1);
    const hasEWWall = grid.inBounds(x - 1, y, z) && !grid.isAir(x - 1, y, z) && grid.inBounds(x + 1, y, z) && !grid.isAir(x + 1, y, z);
    const checkAxis = (ax, az, bx, bz) => {
      if (!grid.inBounds(x + ax, y, z + az) || !grid.inBounds(x + bx, y, z + bz)) return false;
      const sa = grid.get(x + ax, y, z + az);
      const sb = grid.get(x + bx, y, z + bz);
      const aAir = isAirName(sa.name);
      const bAir = isAirName(sb.name);
      const aSolid = isFullSolidCube(sa) && !isGlassOrTransparentBarrier(sa.name);
      const bSolid = isFullSolidCube(sb) && !isGlassOrTransparentBarrier(sb.name);
      return aAir && bSolid || bAir && aSolid || aSolid && bSolid;
    };
    if (hasEWWall && !hasNSWall && checkAxis(0, -1, 0, 1)) {
      blockedWindows++;
      issues.push({
        severity: "warning",
        code: "WINDOW_BLOCKED",
        pos: [x, y, z],
        block: n,
        message: `Window pane ${n} at [${x}, ${y}, ${z}] has a solid opaque block directly against its north/south face.`,
        suggestion: "Move bookshelves/walls away from the window pane or shift the window frame."
      });
    } else if (hasNSWall && !hasEWWall && checkAxis(-1, 0, 1, 0)) {
      blockedWindows++;
      issues.push({
        severity: "warning",
        code: "WINDOW_BLOCKED",
        pos: [x, y, z],
        block: n,
        message: `Window pane ${n} at [${x}, ${y}, ${z}] has a solid opaque block directly against its east/west face.`,
        suggestion: "Move bookshelves/walls away from the window pane or shift the window frame."
      });
    }
  });
  const light = computeLightGrid(grid);
  let darkClusterCount = 0;
  if (!isTechnical) {
    const darkVisited = new Uint8Array(totalVoxels);
    for (let y = 1; y < sy - 1; y++) {
      for (let z = 1; z < sz - 1; z++) {
        for (let x = 1; x < sx - 1; x++) {
          const idx = grid.index(x, y, z);
          if (darkVisited[idx]) continue;
          if (!enclosed2D[idx]) continue;
          if (!canStandInPlace(x, y, z)) continue;
          if (!isSpawnableSurface(grid.get(x, y - 1, z))) continue;
          if (light[idx] > 0) continue;
          const cluster = [];
          const q = [[x, y, z]];
          darkVisited[idx] = 1;
          let head = 0;
          while (head < q.length) {
            const [cx, cy, cz] = q[head++];
            cluster.push([cx, cy, cz]);
            for (const [ox, , oz] of HORIZONTAL_DIRS3.map((d) => dirOffset(d))) {
              for (const dy of [-1, 0, 1]) {
                const nx = cx + ox;
                const ny = cy + dy;
                const nz = cz + oz;
                if (!grid.inBounds(nx, ny, nz) || ny <= 0 || ny >= sy - 1) continue;
                const nIdx = grid.index(nx, ny, nz);
                if (darkVisited[nIdx] || !enclosed2D[nIdx]) continue;
                if (!canStandInPlace(nx, ny, nz)) continue;
                if (!isSpawnableSurface(grid.get(nx, ny - 1, nz))) continue;
                if (light[nIdx] > 0) continue;
                darkVisited[nIdx] = 1;
                q.push([nx, ny, nz]);
              }
            }
          }
          if (cluster.length >= 4) {
            darkClusterCount++;
            const mid = cluster[Math.floor(cluster.length / 2)];
            issues.push({
              severity: "warning",
              code: "DARK_INDOOR_SPAWN",
              pos: mid,
              message: `Dark unlit indoor spawn cluster (${cluster.length} spawnable floor blocks at block-light 0 around [${mid.join(", ")}]).`,
              suggestion: "Place lanterns, torches, candles, or glowstone to bring indoor floor light above 0."
            });
          }
        }
      }
    }
  }
  let reachableTiles = 0;
  for (let i = 0; i < totalVoxels; i++) {
    if (reachable[i]) reachableTiles++;
  }
  let unreachableRooms = 0;
  const zoneStatsList = [];
  const reportedZoneMask = new Uint8Array(totalVoxels);
  if (zones) {
    const zoneEntries = Object.entries(zones);
    const isAncestor = (maybeAncestor, descendant) => {
      const seen = /* @__PURE__ */ new Set();
      let cur = descendant;
      while (cur && !seen.has(cur)) {
        seen.add(cur);
        const parentName = zones[cur]?.parent;
        if (!parentName) return false;
        if (parentName === maybeAncestor) return true;
        cur = parentName;
      }
      return false;
    };
    for (let i = 0; i < zoneEntries.length; i++) {
      const [nameA, zA] = zoneEntries[i];
      for (let j = i + 1; j < zoneEntries.length; j++) {
        const [nameB, zB] = zoneEntries[j];
        if (zA.allowOverlap || zB.allowOverlap) continue;
        if (isAncestor(nameA, nameB) || isAncestor(nameB, nameA)) continue;
        const ox0 = Math.max(zA.from[0], zB.from[0]);
        const oy0 = Math.max(zA.from[1], zB.from[1]);
        const oz0 = Math.max(zA.from[2], zB.from[2]);
        const ox1 = Math.min(zA.to[0], zB.to[0]);
        const oy1 = Math.min(zA.to[1], zB.to[1]);
        const oz1 = Math.min(zA.to[2], zB.to[2]);
        if (ox0 <= ox1 && oy0 <= oy1 && oz0 <= oz1) {
          issues.push({
            severity: "error",
            code: "ZONE_OVERLAP",
            pos: [ox0, oy0, oz0],
            message: `Zones "${nameA}" [${zA.from.join(",")}..${zA.to.join(",")}] and "${nameB}" [${zB.from.join(",")}..${zB.to.join(",")}] overlap across [${ox0},${oy0},${oz0}..${ox1},${oy1},${oz1}].`,
            suggestion: "Adjust room bounds so sibling zones are disjoint, link nested rooms via parent, or set allowOverlap: true if intentional."
          });
        }
      }
    }
    for (const [zoneName, zone] of zoneEntries) {
      const [x0, y0, z0] = zone.from;
      const [x1, y1, z1] = zone.to;
      let volume = 0;
      let nonAirBlocks = 0;
      let reachableFloorTiles = 0;
      let darkSpawnTiles = 0;
      for (let y = Math.max(0, y0); y <= Math.min(sy - 1, y1); y++) {
        for (let z = Math.max(0, z0); z <= Math.min(sz - 1, z1); z++) {
          for (let x = Math.max(0, x0); x <= Math.min(sx - 1, x1); x++) {
            volume++;
            const idx = grid.index(x, y, z);
            if (!grid.isAir(x, y, z)) nonAirBlocks++;
            if (reachable[idx] && !grid.getName(x, y, z).endsWith("_door") && !grid.getName(x, y, z).endsWith("_fence_gate")) {
              reachableFloorTiles++;
            }
            if (enclosed2D[idx] && canStandInPlace(x, y, z) && y > 0 && isSpawnableSurface(grid.get(x, y - 1, z)) && light[idx] === 0) {
              darkSpawnTiles++;
            }
          }
        }
      }
      const centerPos = [
        Math.floor((x0 + x1) / 2),
        Math.min(sy - 1, y0 + 1),
        Math.floor((z0 + z1) / 2)
      ];
      const isInteriorRoom = zone.kind === "room" || zone.kind === "hallway" || zone.kind === "stairwell";
      let floorCoveragePct;
      let wallDetailCount;
      let ceilingDetailCount;
      let coveredWindowsCount;
      if (isInteriorRoom && !isTechnical) {
        const { stats: rich, coveredWindowPositions } = computeZoneRichnessStats(grid, zone);
        floorCoveragePct = rich.floorCoveragePct;
        wallDetailCount = rich.wallDetailCount;
        ceilingDetailCount = rich.ceilingDetailCount;
        coveredWindowsCount = rich.coveredWindowsCount;
        for (const cPos of coveredWindowPositions.slice(0, 6)) {
          issues.push({
            severity: "warning",
            code: "WINDOW_COVERED_INTERIOR",
            pos: cPos,
            block: grid.getName(cPos[0], cPos[1], cPos[2]),
            message: `Interior block ${grid.getName(cPos[0], cPos[1], cPos[2])} in zone "${zoneName}" at [${cPos.join(", ")}] covers the inside of a window.`,
            suggestion: "Shift interior furnishings aside or use place_in_zone with avoidWindows: true so windows remain unobstructed."
          });
        }
      }
      zoneStatsList.push({
        name: zoneName,
        kind: zone.kind,
        from: zone.from,
        to: zone.to,
        reachableFloorTiles,
        darkSpawnTiles,
        volume,
        nonAirBlocks,
        floorCoveragePct,
        wallDetailCount,
        ceilingDetailCount,
        coveredWindowsCount
      });
      const checkReach = !isTechnical && (zone.kind === "room" || zone.kind === "hallway" || zone.kind === "stairwell");
      if (checkReach && reachableFloorTiles === 0 && doorPositions.length > 0) {
        unreachableRooms++;
        for (let y = Math.max(0, y0); y <= Math.min(sy - 1, y1); y++) {
          for (let z = Math.max(0, z0); z <= Math.min(sz - 1, z1); z++) {
            for (let x = Math.max(0, x0); x <= Math.min(sx - 1, x1); x++) {
              reportedZoneMask[grid.index(x, y, z)] = 1;
            }
          }
        }
        issues.push({
          severity: "error",
          code: "UNREACHABLE_ROOM",
          pos: centerPos,
          message: `Zone "${zoneName}" (${zone.kind}) has no 1x2 walkable path from any exterior door.`,
          suggestion: `Add a doorway, archway, stairs_run, or spiral_stairs landing leading into zone "${zoneName}".`
        });
      }
      if (!isTechnical && zone.openings) {
        for (const opening of zone.openings) {
          if (opening.kind === "window") continue;
          const [ox, oy, oz] = opening.pos;
          const [fx, , fz] = dirOffset(opening.facing);
          const [bx, , bz] = dirOffset(oppositeDir(opening.facing));
          const reqH = Math.max(2, opening.height);
          let openingClear = true;
          for (let dy = 0; dy < reqH; dy++) {
            if (!grid.inBounds(ox, oy + dy, oz) || !isPassableForPlayer(grid.get(ox, oy + dy, oz)) || !grid.inBounds(ox + fx, oy + dy, oz + fz) || !isPassableForPlayer(grid.get(ox + fx, oy + dy, oz + fz)) || !grid.inBounds(ox + bx, oy + dy, oz + bz) || !isPassableForPlayer(grid.get(ox + bx, oy + dy, oz + bz))) {
              openingClear = false;
              break;
            }
          }
          if (!openingClear) {
            issues.push({
              severity: "error",
              code: "OPENING_BLOCKED",
              pos: opening.pos,
              block: grid.inBounds(ox, oy, oz) ? grid.getName(ox, oy, oz) : void 0,
              message: `Opening "${opening.id}" (${opening.kind}) of zone "${zoneName}" at [${opening.pos.join(", ")}] is blocked on one or both sides.`,
              suggestion: "Carve 1x2+ clear passage through the wall and keep both sides unobstructed."
            });
          } else if (opening.connectsTo && opening.connectsTo !== "exterior" && zones[opening.connectsTo]) {
            const targetZone = zones[opening.connectsTo];
            const candidates = [
              [ox + fx, oy, oz + fz],
              [ox + bx, oy, oz + bz],
              [ox + fx * 2, oy, oz + fz * 2],
              [ox + bx * 2, oy, oz + bz * 2]
            ];
            const touchesTarget = candidates.some(
              ([cx, cy, cz]) => cx >= targetZone.from[0] - 1 && cx <= targetZone.to[0] + 1 && cy >= targetZone.from[1] - 1 && cy <= targetZone.to[1] + 1 && cz >= targetZone.from[2] - 1 && cz <= targetZone.to[2] + 1
            );
            if (!touchesTarget) {
              issues.push({
                severity: "error",
                code: "OPENING_BLOCKED",
                pos: opening.pos,
                message: `Opening "${opening.id}" of "${zoneName}" expects connectsTo="${opening.connectsTo}" at [${opening.pos.join(", ")}], which does not reach target zone bounds.`,
                suggestion: "Align opening position and facing with the connected room boundary."
              });
            }
          }
        }
      }
    }
  }
  let maxReachableY = 0;
  for (let i = 0; i < totalVoxels; i++) {
    if (reachable[i]) {
      const ry = Math.floor(i / (sx * sz));
      if (ry > maxReachableY) maxReachableY = ry;
    }
  }
  if (!isTechnical && doorPositions.length > 0) {
    const sealedVisited = new Uint8Array(totalVoxels);
    let sealedWarnings = 0;
    for (let y = 1; y < sy - 1 && sealedWarnings < 10; y++) {
      for (let z = 1; z < sz - 1 && sealedWarnings < 10; z++) {
        for (let x = 1; x < sx - 1 && sealedWarnings < 10; x++) {
          const idx = grid.index(x, y, z);
          if (sealedVisited[idx] || reportedZoneMask[idx] || !enclosed2D[idx] || reachable[idx] || !canStand(x, y, z)) {
            continue;
          }
          const comp = [];
          const q = [[x, y, z]];
          sealedVisited[idx] = 1;
          let head = 0;
          let touchesReportedZone = false;
          let minX = x;
          let maxX = x;
          let minY = y;
          let maxY = y;
          let minZ = z;
          let maxZ = z;
          let minClearH = Infinity;
          let maxClearH = 0;
          while (head < q.length) {
            const [cx, cy, cz] = q[head++];
            comp.push([cx, cy, cz]);
            if (cx < minX) minX = cx;
            if (cx > maxX) maxX = cx;
            if (cy < minY) minY = cy;
            if (cy > maxY) maxY = cy;
            if (cz < minZ) minZ = cz;
            if (cz > maxZ) maxZ = cz;
            let clearH = 0;
            while (cy + clearH < sy && isAirName(grid.getName(cx, cy + clearH, cz))) {
              clearH++;
            }
            if (clearH < minClearH) minClearH = clearH;
            if (clearH > maxClearH) maxClearH = clearH;
            for (const [ox, , oz] of HORIZONTAL_DIRS3.map((d) => dirOffset(d))) {
              for (const dy of [-1, 0, 1]) {
                const nx = cx + ox;
                const ny = cy + dy;
                const nz = cz + oz;
                if (!grid.inBounds(nx, ny, nz)) continue;
                const nIdx = grid.index(nx, ny, nz);
                if (reportedZoneMask[nIdx]) touchesReportedZone = true;
                if (sealedVisited[nIdx] || !enclosed2D[nIdx] || reachable[nIdx]) continue;
                if (!canStand(nx, ny, nz)) continue;
                sealedVisited[nIdx] = 1;
                q.push([nx, ny, nz]);
              }
            }
          }
          const isTaperedRoofAttic = minY >= maxReachableY && minClearH <= 2 && maxClearH - minClearH >= 2;
          if (!touchesReportedZone && !isTaperedRoofAttic && comp.length >= 16) {
            sealedWarnings++;
            issues.push({
              severity: "warning",
              code: "SEALED_UNREACHABLE_SPACE",
              pos: comp[Math.floor(comp.length / 2)],
              message: `Sealed unreachable interior space (${comp.length} walkable floor tiles) spanning [${minX},${minY},${minZ}..${maxX},${maxY},${maxZ}] has no door or stair access.`,
              suggestion: "Add a doorway/staircase connecting this room or fill hollow foundations/attic voids."
            });
          }
        }
      }
    }
  }
  return {
    issues,
    reachableMask: reachable,
    stairFlights,
    summary: {
      reachableTiles,
      staircasesChecked,
      unreachableRooms,
      skyLeakCount: roofLeaks,
      blockedWindowCount: blockedWindows,
      darkClustersCount: darkClusterCount,
      zones: zoneStatsList
    }
  };
}
function lintSpatialIssues(grid, registry, blueprint, zones) {
  return lintSpatial(grid, registry, blueprint, zones).issues;
}

// src/core/assembly/assembly-linter.ts
function isCorridorPassable(blockName, state) {
  if (isAirName(blockName)) return true;
  if (blockName.endsWith("_door") || blockName.endsWith("_fence_gate")) return true;
  if (blockName.endsWith("_trapdoor") && state.properties.open === "true") return true;
  if (blockName.endsWith("_carpet") || blockName.endsWith("_sign") || blockName.endsWith("_wall_sign") || blockName.endsWith("_banner") || blockName.endsWith("_wall_banner") || blockName.endsWith("_pressure_plate") || blockName.endsWith("_button") || blockName.includes("torch")) {
    return true;
  }
  return !isFullSolidCube(state);
}
function lintAssembly(draft, moduleCache) {
  const issues = [];
  const { assembly, world, placements, overlapPairs, outOfBoundsPlacements } = draft;
  const placementById = /* @__PURE__ */ new Map();
  const firstPlacementForModule = /* @__PURE__ */ new Map();
  for (const pl of placements) {
    placementById.set(pl.id, pl);
    if (!firstPlacementForModule.has(pl.module)) {
      firstPlacementForModule.set(pl.module, pl);
    }
  }
  for (const [modKey, cacheEntry] of moduleCache.entries()) {
    if (cacheEntry.instanceCount === 0) continue;
    const firstPl = firstPlacementForModule.get(modKey);
    const origin = firstPl ? firstPl.at : [0, 0, 0];
    for (const mIss of cacheEntry.issues) {
      issues.push({
        severity: mIss.severity,
        code: mIss.code,
        pos: [origin[0] + mIss.pos[0], origin[1] + mIss.pos[1], origin[2] + mIss.pos[2]],
        block: mIss.block,
        message: `[module:${modKey}] ${mIss.message}`,
        suggestion: mIss.suggestion
      });
    }
  }
  for (const plId of outOfBoundsPlacements) {
    const pl = placementById.get(plId);
    issues.push({
      severity: "error",
      code: "PLACEMENT_OUT_OF_BOUNDS",
      pos: pl ? pl.at : [0, 0, 0],
      message: `Placement "${plId}" (${pl ? `${pl.from.join(",")}..${pl.to.join(",")}` : "unknown"}) extends outside assembly size ${world.size.join("x")}.`,
      suggestion: "Increase assembly meta.size or shift the placement coordinate inward."
    });
  }
  for (const pair of overlapPairs) {
    if (pair.count >= 4) {
      issues.push({
        severity: "warning",
        code: "PLACEMENT_OVERLAP",
        pos: pair.pos,
        message: `Placements "${pair.a}" and "${pair.b}" overlap on ${pair.count} solid blocks near [${pair.pos.join(", ")}].`,
        suggestion: 'Adjust placement offset, set mask: "only_air", or mark overlapAllowed: true if intentional.'
      });
    }
  }
  const resolveEndpoint = (ref) => {
    const dot = ref.lastIndexOf(".");
    if (dot <= 0) return null;
    const plId = ref.slice(0, dot);
    const sockId = ref.slice(dot + 1);
    const pl = placementById.get(plId);
    if (!pl) return null;
    const socket = pl.sockets.find((s) => s.id === sockId);
    if (!socket) return null;
    return { placement: pl, socket };
  };
  for (const conn of assembly.connections) {
    const a = resolveEndpoint(conn.from);
    const b = resolveEndpoint(conn.to);
    if (!a || !b) {
      issues.push({
        severity: "error",
        code: "SOCKET_NOT_FOUND",
        pos: a ? a.socket.worldPos : b ? b.socket.worldPos : [0, 0, 0],
        message: `Connection "${conn.from}" -> "${conn.to}" references an unknown placement or socket id.`,
        suggestion: "Check placement IDs (including _0, _1 suffixes for repeated placements) and module socket definitions."
      });
      continue;
    }
    const pA = a.socket.worldPos;
    const pB = b.socket.worldPos;
    const dx = Math.abs(pA[0] - pB[0]);
    const dy = Math.abs(pA[1] - pB[1]);
    const dz = Math.abs(pA[2] - pB[2]);
    const horizDist = Math.hypot(dx, dz);
    if (horizDist > conn.maxGap + 1.5 || dy > 1) {
      issues.push({
        severity: "error",
        code: "SOCKET_MISMATCH",
        pos: pA,
        message: `Socket connection "${conn.from}" [${pA.join(",")}] -> "${conn.to}" [${pB.join(",")}] is misaligned (horizontal dist=${horizDist.toFixed(1)}, dy=${dy}, maxGap=${conn.maxGap}).`,
        suggestion: "Adjust placement coordinates or local module socket positions so doorway/walkway openings meet flush."
      });
      continue;
    }
    const [ax, , az] = dirOffset(a.socket.worldFacing);
    const [bx, , bz] = dirOffset(b.socket.worldFacing);
    const checkPoints = [
      pA,
      [pA[0] + ax, pA[1], pA[2] + az],
      pB,
      [pB[0] + bx, pB[1], pB[2] + bz]
    ];
    let blockedPos = null;
    for (const pt of checkPoints) {
      const [px, py, pz] = pt;
      if (!world.inBounds(px, py, pz) || !world.inBounds(px, py + 1, pz)) continue;
      const stFeet = world.get(px, py, pz);
      const stHead = world.get(px, py + 1, pz);
      if (!isCorridorPassable(stFeet.name, stFeet) || !isCorridorPassable(stHead.name, stHead)) {
        blockedPos = pt;
        break;
      }
    }
    if (blockedPos) {
      issues.push({
        severity: "error",
        code: "SEAM_BLOCKED",
        pos: blockedPos,
        block: world.getName(blockedPos[0], blockedPos[1], blockedPos[2]),
        message: `Connected seam "${conn.from}" -> "${conn.to}" is blocked at [${blockedPos.join(",")}] by ${world.getName(blockedPos[0], blockedPos[1], blockedPos[2])}.`,
        suggestion: "Carve the 1x2 doorway/wall-walk opening all the way to the outer module boundary."
      });
    }
  }
  return issues;
}

// src/core/assembly/assembly-compiler.ts
function mergeModuleBlueprint(rawModule, assembly, assemblyVars) {
  const parsed = parseBuildBlueprint(rawModule);
  return {
    ...parsed,
    vars: { ...assemblyVars, ...parsed.vars },
    palettes: { ...assembly.palettes, ...parsed.palettes }
  };
}
function isAutoStateCandidate(name) {
  return name.endsWith("_stairs") || name.endsWith("_fence") || name.endsWith("_wall") || name.endsWith("_pane") || name === "minecraft:iron_bars" || name === "minecraft:redstone_wire" || name === "minecraft:rail" || name === "minecraft:powered_rail" || name === "minecraft:detector_rail" || name === "minecraft:activator_rail" || name === "minecraft:chest" || name === "minecraft:trapped_chest";
}
function addSeamNeighborCoords(world, seamSet, wx, wy, wz) {
  const push = (x, y, z) => {
    if (world.inBounds(x, y, z)) seamSet.add(world.index(x, y, z));
  };
  for (let dy = -1; dy <= 1; dy++) {
    push(wx, wy + dy, wz);
    push(wx + 1, wy + dy, wz);
    push(wx - 1, wy + dy, wz);
    push(wx, wy + dy, wz + 1);
    push(wx, wy + dy, wz - 1);
  }
}
function assembleFromModules(assembly, registry, rawModules) {
  const globalVars = {};
  for (const [k, expr] of Object.entries(assembly.vars ?? {})) {
    const cleanKey = k.startsWith("$") ? k.slice(1) : k;
    globalVars[cleanKey] = evalNumExpr(expr, globalVars);
  }
  const moduleCache = /* @__PURE__ */ new Map();
  for (const [modKey, modDecl] of Object.entries(assembly.modules)) {
    const raw = rawModules.get(modKey);
    if (raw === void 0) {
      throw new Error(`Missing loaded source for assembly module "${modKey}" (${modDecl.file})`);
    }
    const mergedBp = mergeModuleBlueprint(raw, assembly, globalVars);
    const compiled = compileBlueprint(mergedBp, registry, void 0, {
      includePassSnapshots: false
    });
    const phys = lintPhysics(compiled.grid, registry);
    const reds = lintRedstone(compiled.grid, registry);
    const spat = lintSpatial(compiled.grid, registry, mergedBp, compiled.zones);
    const modLocks = /* @__PURE__ */ new Map();
    const allIssues = [...compiled.issues, ...phys, ...reds, ...spat.issues];
    moduleCache.set(modKey, {
      moduleKey: modKey,
      file: modDecl.file,
      blueprint: mergedBp,
      grid: compiled.grid,
      explicitLocks: modLocks,
      issues: allIssues,
      reachableTiles: spat.summary.reachableTiles,
      skyLeakCount: spat.summary.skyLeakCount,
      darkClustersCount: spat.summary.darkClustersCount,
      instanceCount: 0
    });
  }
  const world = new SparseChunkGrid(assembly.meta.size);
  const seamIndexSet = /* @__PURE__ */ new Set();
  const siteExplicitLocks = /* @__PURE__ */ new Map();
  if (assembly.sitePasses.length > 0) {
    const siteCtx = new CompileContext(registry, assembly.palettes, {}, globalVars, {});
    for (let pIdx = 0; pIdx < assembly.sitePasses.length; pIdx++) {
      const pass = assembly.sitePasses[pIdx];
      const passSeed = (pIdx + 1) * 2654435769 >>> 0;
      executeOpList(world, pass.ops, siteCtx, passSeed);
    }
    world.forEachNonAir((x, y, z, st) => {
      if (isAutoStateCandidate(st.name)) {
        addSeamNeighborCoords(world, seamIndexSet, x, y, z);
      }
    });
    for (const [idx, locks] of siteCtx.explicitLocks.entries()) {
      siteExplicitLocks.set(idx, locks);
    }
  }
  const placements = [];
  const expandedMeta = [];
  const overlapBuckets = /* @__PURE__ */ new Map();
  const outOfBoundsPlacements = [];
  for (const p of assembly.placements) {
    const modEntry = moduleCache.get(p.module);
    const modDecl = assembly.modules[p.module];
    if (!modEntry || !modDecl) {
      throw new Error(
        `Placement "${p.id}" references undefined module "${p.module}". Defined: [${Object.keys(assembly.modules).join(", ")}]`
      );
    }
    const baseAt = resolveVec3Expr(p.at, globalVars);
    const repeatCount = p.repeat ? resolveVec3Expr(p.repeat.count, globalVars) : [1, 1, 1];
    const repeatStep = p.repeat ? resolveVec3Expr(p.repeat.step, globalVars) : [0, 0, 0];
    const totalRepeats = Math.max(1, repeatCount[0]) * Math.max(1, repeatCount[1]) * Math.max(1, repeatCount[2]);
    const modScope = { ...globalVars };
    for (const [mk, mv] of Object.entries(modEntry.blueprint.vars ?? {})) {
      const clean = mk.startsWith("$") ? mk.slice(1) : mk;
      modScope[clean] = evalNumExpr(mv, modScope);
    }
    const modSize = modEntry.grid.size;
    const tSize = transformSize(modSize, p.rotate);
    let linearIdx = 0;
    for (let ry = 0; ry < Math.max(1, repeatCount[1]); ry++) {
      for (let rz = 0; rz < Math.max(1, repeatCount[2]); rz++) {
        for (let rx = 0; rx < Math.max(1, repeatCount[0]); rx++) {
          const instanceId = totalRepeats === 1 ? p.id : `${p.id}_${linearIdx}`;
          linearIdx++;
          const at = [
            baseAt[0] + rx * repeatStep[0],
            baseAt[1] + ry * repeatStep[1],
            baseAt[2] + rz * repeatStep[2]
          ];
          const from = [...at];
          const to = [
            at[0] + tSize[0] - 1,
            at[1] + tSize[1] - 1,
            at[2] + tSize[2] - 1
          ];
          const inWorld = world.inBounds(from[0], from[1], from[2]) && world.inBounds(to[0], to[1], to[2]);
          if (!inWorld) {
            outOfBoundsPlacements.push(instanceId);
          }
          const resolvedSockets = modDecl.sockets.map((s) => {
            const resolvedLocal = resolveVec3Expr(s.pos, modScope);
            const relT = transformCoord(resolvedLocal, modSize, p.rotate, p.mirror);
            return {
              id: s.id,
              pos: resolvedLocal,
              facing: s.facing,
              width: s.width,
              height: s.height,
              kind: s.kind,
              worldPos: [at[0] + relT[0], at[1] + relT[1], at[2] + relT[2]],
              worldFacing: transformHorizontalDir(s.facing, p.rotate, p.mirror)
            };
          });
          const regionGroup = p.regionGroup ?? instanceId;
          modEntry.instanceCount++;
          const resolved = {
            id: instanceId,
            module: p.module,
            regionGroup,
            at,
            size: tSize,
            from,
            to,
            rotate: p.rotate,
            mirror: p.mirror,
            overlapAllowed: p.overlapAllowed,
            sockets: resolvedSockets
          };
          placements.push(resolved);
          expandedMeta.push({
            placement: resolved,
            modEntry,
            mask: p.mask,
            mayOverlap: false
          });
        }
      }
    }
  }
  for (let i = 0; i < expandedMeta.length; i++) {
    const a = expandedMeta[i].placement;
    for (let j = i + 1; j < expandedMeta.length; j++) {
      const b = expandedMeta[j].placement;
      if (a.overlapAllowed || b.overlapAllowed) continue;
      if (a.from[0] <= b.to[0] && a.to[0] >= b.from[0] && a.from[1] <= b.to[1] && a.to[1] >= b.from[1] && a.from[2] <= b.to[2] && a.to[2] >= b.from[2]) {
        expandedMeta[i].mayOverlap = true;
        expandedMeta[j].mayOverlap = true;
      }
    }
  }
  const transformedPaletteCache = /* @__PURE__ */ new Map();
  const ownerMap = /* @__PURE__ */ new Map();
  for (let pIdx = 0; pIdx < expandedMeta.length; pIdx++) {
    const { placement, modEntry, mask, mayOverlap } = expandedMeta[pIdx];
    const { id: instanceId, at, rotate, mirror } = placement;
    const modSize = modEntry.grid.size;
    const [msx, msy, msz] = modSize;
    const palCacheKey = `${modEntry.moduleKey}|${rotate}|${mirror}`;
    let transformedPalette = transformedPaletteCache.get(palCacheKey);
    if (!transformedPalette) {
      transformedPalette = modEntry.grid.palette.map(
        (st) => transformBlockState(st, rotate, mirror)
      );
      transformedPaletteCache.set(palCacheKey, transformedPalette);
    }
    modEntry.grid.forEachNonAir((lx, ly, lz, _state, localIdx) => {
      const [tx, ty, tz] = transformCoord([lx, ly, lz], modSize, rotate, mirror);
      const wx = at[0] + tx;
      const wy = at[1] + ty;
      const wz = at[2] + tz;
      if (!world.inBounds(wx, wy, wz)) return;
      const wIdx = mayOverlap ? world.index(wx, wy, wz) : -1;
      if (mayOverlap) {
        const prevIdx = ownerMap.get(wIdx);
        if (prevIdx !== void 0 && prevIdx !== pIdx && !world.isAir(wx, wy, wz)) {
          const prevOwner = expandedMeta[prevIdx].placement.id;
          const pairKey = prevOwner < instanceId ? `${prevOwner}\0${instanceId}` : `${instanceId}\0${prevOwner}`;
          const bucket = overlapBuckets.get(pairKey);
          if (bucket) {
            bucket.count++;
          } else {
            overlapBuckets.set(pairKey, {
              a: prevOwner,
              b: instanceId,
              count: 1,
              pos: [wx, wy, wz]
            });
          }
        }
      }
      const localPalIdx = modEntry.grid.getPaletteIndex(lx, ly, lz);
      const transformed = transformedPalette[localPalIdx];
      const written = world.set(wx, wy, wz, transformed, mask);
      if (written) {
        if (mayOverlap) ownerMap.set(wIdx, pIdx);
        if (lx === 0 || lx === msx - 1 || lz === 0 || lz === msz - 1 || ly === 0 || ly === msy - 1) {
          addSeamNeighborCoords(world, seamIndexSet, wx, wy, wz);
        }
        if (modEntry.grid.tileEntities.size > 0) {
          const te = modEntry.grid.tileEntities.get(localIdx);
          if (te) {
            world.setTileEntity([wx, wy, wz], {
              id: te.id,
              signLines: te.signLines ? [...te.signLines] : void 0,
              items: te.items ? te.items.map((it) => ({ ...it })) : void 0,
              extraNbt: te.extraNbt ? structuredClone(te.extraNbt) : void 0
            });
          }
        }
      }
    });
  }
  if (seamIndexSet.size > 0) {
    const seamCoords = [];
    for (const idx of seamIndexSet) {
      seamCoords.push(world.coordsFromIndex(idx));
    }
    resolveSparseAutoStatesAtCoords(world, seamCoords, siteExplicitLocks, registry);
  }
  const moduleReports = [];
  for (const mod of moduleCache.values()) {
    moduleReports.push({
      module: mod.moduleKey,
      file: mod.file,
      size: [...mod.grid.size],
      nonAirBlocks: mod.grid.countNonAir(),
      instanceCount: mod.instanceCount,
      errorCount: mod.issues.filter((i) => i.severity === "error").length,
      warningCount: mod.issues.filter((i) => i.severity === "warning").length,
      reachableTiles: mod.reachableTiles,
      skyLeakCount: mod.skyLeakCount,
      darkClustersCount: mod.darkClustersCount
    });
  }
  const overlapPairs = Array.from(overlapBuckets.values());
  const draft = {
    assembly,
    world,
    placements,
    moduleReports,
    overlapPairs,
    outOfBoundsPlacements
  };
  const issues = lintAssembly(draft, moduleCache);
  const materials = world.computeBillOfMaterials();
  const stats = {
    size: [...world.size],
    volume: world.volume,
    activeChunks: world.getActiveChunkCount(),
    nonAirBlocks: world.countNonAir(),
    uniqueStates: world.palette.length,
    moduleCount: moduleReports.length,
    placementCount: placements.length,
    tileEntitiesCount: world.tileEntities.size,
    errorCount: issues.filter((i) => i.severity === "error").length,
    warningCount: issues.filter((i) => i.severity === "warning").length,
    materials
  };
  return {
    ...draft,
    issues,
    stats
  };
}
function compileAssembly(assembly, registryOrJson, loadModuleSync) {
  const registry = registryOrJson instanceof BlockRegistry ? registryOrJson : new BlockRegistry(registryOrJson);
  const rawModules = /* @__PURE__ */ new Map();
  for (const [modKey, decl] of Object.entries(assembly.modules)) {
    rawModules.set(modKey, loadModuleSync(decl.file));
  }
  return assembleFromModules(assembly, registry, rawModules);
}

// src/core/ascii/ascii-renderer.ts
function pickCategorySymbol(state, usedSymbols) {
  const n = state.name.replace(/^minecraft:/, "");
  let preferred;
  if (n.endsWith("_stairs")) preferred = ["^", "v", "<", ">"];
  else if (n.endsWith("_slab")) preferred = ["_", "-", "~", "="];
  else if (n.includes("log") || n.includes("stem") || n.includes("pillar")) preferred = ["|", "I", "T", "L"];
  else if (n.includes("planks")) preferred = ["=", "w", "W", "m"];
  else if (n.includes("glass")) preferred = [".", ":", ",", ";"];
  else if (n.endsWith("_door") || n.endsWith("_gate")) preferred = ["D", "d", "G"];
  else if (n === "water" || n === "bubble_column") preferred = ["~", "u", "U"];
  else if (n === "lava") preferred = ["!", "F", "f"];
  else if (n.includes("torch") || n.includes("lantern") || n.includes("glow") || n.includes("lamp")) {
    preferred = ["*", "+", "o"];
  } else if (n === "chest" || n === "trapped_chest" || n === "barrel" || n === "hopper") {
    preferred = ["C", "B", "H"];
  } else if (n.includes("redstone") || n === "repeater" || n === "comparator" || n === "observer") {
    preferred = ["r", "R", "x", "X"];
  } else if (n.includes("piston")) preferred = ["P", "p"];
  else if (n.includes("stone") || n.includes("deepslate") || n.includes("brick")) {
    preferred = ["#", "%", "@", "S", "s", "&"];
  } else if (n.includes("terracotta") || n.includes("concrete") || n.includes("wool")) {
    preferred = ["O", "0", "Q", "K", "k"];
  } else {
    preferred = [];
  }
  const fallbackPool = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%&*+=-^_~:;?!";
  for (const ch of preferred) {
    if (!usedSymbols.has(ch)) return ch;
  }
  for (const ch of fallbackPool) {
    if (!usedSymbols.has(ch)) return ch;
  }
  return "?";
}
function createGlobalSymbolMap(grid) {
  const counts = /* @__PURE__ */ new Map();
  grid.forEachNonAir((_x, _y, _z, st) => {
    const key = st.name;
    const prev = counts.get(key);
    if (prev) prev.count++;
    else counts.set(key, { state: st, count: 1 });
  });
  const sorted = [...counts.entries()].sort((a, b) => b[1].count - a[1].count);
  const symbolToName = /* @__PURE__ */ new Map();
  const nameToSymbol = /* @__PURE__ */ new Map();
  for (const [name, entry] of sorted) {
    const sym = pickCategorySymbol(entry.state, symbolToName);
    symbolToName.set(sym, name);
    nameToSymbol.set(name, sym);
  }
  return nameToSymbol;
}
function renderAsciiSlice(grid, options) {
  const [sx, sy, sz] = grid.size;
  const globalMap = options.symbolMap ?? createGlobalSymbolMap(grid);
  const sliceLegend = /* @__PURE__ */ new Map();
  const getSym = (st) => {
    if (isAirName(st.name)) return " ";
    const sym = globalMap.get(st.name) ?? "?";
    if (!sliceLegend.has(sym)) {
      sliceLegend.set(sym, st.name.replace("minecraft:", ""));
    }
    return sym;
  };
  const lines = [];
  if (options.axis === "y") {
    const y = Math.max(0, Math.min(sy - 1, options.index));
    lines.push(`=== Y-SLICE y=${y} (top-down: x=0..${sx - 1} right, z=0..${sz - 1} down) ===`);
    for (let z = 0; z < sz; z++) {
      let row = `${String(z).padStart(2, " ")}|`;
      for (let x = 0; x < sx; x++) {
        row += getSym(grid.get(x, y, z));
      }
      row += "|";
      lines.push(row);
    }
  } else if (options.axis === "z") {
    const z = Math.max(0, Math.min(sz - 1, options.index));
    lines.push(`=== Z-SLICE z=${z} (x=0..${sx - 1} right, y=${sy - 1}..0 down) ===`);
    for (let y = sy - 1; y >= 0; y--) {
      let row = `${String(y).padStart(2, " ")}|`;
      for (let x = 0; x < sx; x++) {
        row += getSym(grid.get(x, y, z));
      }
      row += "|";
      lines.push(row);
    }
  } else {
    const x = Math.max(0, Math.min(sx - 1, options.index));
    lines.push(`=== X-SLICE x=${x} (z=0..${sz - 1} right, y=${sy - 1}..0 down) ===`);
    for (let y = sy - 1; y >= 0; y--) {
      let row = `${String(y).padStart(2, " ")}|`;
      for (let z = 0; z < sz; z++) {
        row += getSym(grid.get(x, y, z));
      }
      row += "|";
      lines.push(row);
    }
  }
  lines.push("Legend:");
  for (const [sym, name] of sliceLegend) {
    lines.push(`  [${sym}] = ${name}`);
  }
  return lines.join("\n");
}
function renderElevationSummary(grid) {
  const [sx, sy, sz] = grid.size;
  const lines = [];
  lines.push(`=== SOUTH ELEVATION SILHOUETTE (X vs Y) ===`);
  for (let y = sy - 1; y >= 0; y--) {
    let row = `${String(y).padStart(2, " ")}|`;
    let any = false;
    for (let x = 0; x < sx; x++) {
      let found = false;
      for (let z = 0; z < sz; z++) {
        if (!grid.isAir(x, y, z)) {
          found = true;
          break;
        }
      }
      if (found) any = true;
      row += found ? "#" : " ";
    }
    row += "|";
    if (any || y === 0) lines.push(row);
  }
  lines.push(`=== EAST ELEVATION SILHOUETTE (Z vs Y) ===`);
  for (let y = sy - 1; y >= 0; y--) {
    let row = `${String(y).padStart(2, " ")}|`;
    let any = false;
    for (let z = 0; z < sz; z++) {
      let found = false;
      for (let x = 0; x < sx; x++) {
        if (!grid.isAir(x, y, z)) {
          found = true;
          break;
        }
      }
      if (found) any = true;
      row += found ? "#" : " ";
    }
    row += "|";
    if (any || y === 0) lines.push(row);
  }
  return lines.join("\n");
}
function renderBuildSummary(compiled, spatial) {
  const lines = [];
  const { blueprint, stats, issues } = compiled;
  lines.push(`=== Build Summary: ${blueprint.meta.name} (${blueprint.meta.mode}) ===`);
  lines.push(
    `Size: ${stats.size.join("x")} | Non-air blocks: ${stats.nonAirBlocks} | Unique states: ${stats.uniqueStates} | TileEntities: ${stats.tileEntitiesCount}`
  );
  lines.push(`Diagnostics: ${stats.errorCount} error(s), ${stats.warningCount} warning(s)`);
  if (spatial) {
    const s = spatial.summary;
    lines.push(
      `Spatial QA: reachableTiles=${s.reachableTiles}, staircases=${s.staircasesChecked}, skyLeaks=${s.skyLeakCount}, blockedWindows=${s.blockedWindowCount}, darkClusters=${s.darkClustersCount}, unreachableRooms=${s.unreachableRooms}`
    );
    if (s.zones.length > 0) {
      lines.push("Zones:");
      for (const z of s.zones) {
        lines.push(
          `  - ${z.name} [${z.kind}] ${z.from.join(",")}..${z.to.join(",")}: reachableTiles=${z.reachableFloorTiles}, darkTiles=${z.darkSpawnTiles}`
        );
      }
    }
  }
  lines.push("Top Materials:");
  for (const m of stats.materials.slice(0, 12)) {
    lines.push(`  - ${m.block.replace(/^minecraft:/, "")}: ${m.count}`);
  }
  if (stats.materials.length > 12) {
    lines.push(`  ... +${stats.materials.length - 12} more material(s)`);
  }
  if (issues.length > 0) {
    lines.push("Issues:");
    for (const iss of issues.slice(0, 15)) {
      lines.push(`  [${iss.severity.toUpperCase()}] ${iss.code} @ [${iss.pos.join(",")}]: ${iss.message}`);
    }
    if (issues.length > 15) {
      lines.push(`  ... +${issues.length - 15} more issue(s)`);
    }
  }
  return lines.join("\n");
}

// src/core/render/block-palette-colors.ts
var DYE_COLORS2 = {
  white: [236, 239, 244],
  light_gray: [154, 161, 166],
  gray: [76, 82, 87],
  black: [28, 30, 36],
  brown: [122, 81, 52],
  red: [176, 46, 38],
  orange: [235, 118, 28],
  yellow: [242, 204, 52],
  lime: [128, 199, 31],
  green: [88, 128, 38],
  cyan: [24, 152, 158],
  light_blue: [68, 178, 224],
  blue: [54, 72, 168],
  purple: [137, 50, 184],
  magenta: [199, 78, 189],
  pink: [238, 140, 176]
};
var WOOD_TONES = [
  ["dark_oak", [72, 46, 24], [58, 36, 18]],
  ["spruce", [115, 84, 50], [79, 54, 31]],
  ["oak", [162, 130, 79], [108, 86, 52]],
  ["birch", [200, 184, 124], [216, 212, 200]],
  ["jungle", [160, 115, 80], [92, 72, 34]],
  ["acacia", [170, 92, 50], [104, 96, 88]],
  ["mangrove", [118, 54, 48], [84, 56, 38]],
  ["cherry", [228, 178, 172], [68, 42, 50]],
  ["bamboo", [194, 175, 80], [116, 146, 54]],
  ["crimson", [114, 50, 74], [90, 38, 56]],
  ["warped", [46, 114, 108], [38, 88, 84]],
  ["pale_oak", [216, 208, 198], [134, 124, 116]]
];
function hashRgb(name) {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return [
    90 + (h >>> 0 & 127),
    90 + (h >>> 8 & 127),
    90 + (h >>> 16 & 127)
  ];
}
function tint(rgb, delta) {
  return [
    Math.max(0, Math.min(255, rgb[0] + delta)),
    Math.max(0, Math.min(255, rgb[1] + delta)),
    Math.max(0, Math.min(255, rgb[2] + delta))
  ];
}
function resolveBaseRgb(short) {
  if (short === "stone" || short === "smooth_stone") return { rgb: [132, 134, 138], alpha: 255 };
  if (short === "cobblestone" || short === "cobblestone_slab" || short === "cobblestone_stairs" || short === "cobblestone_wall") {
    return { rgb: [118, 118, 122], alpha: 255 };
  }
  if (short === "mossy_cobblestone" || short.startsWith("mossy_")) return { rgb: [98, 122, 92], alpha: 255 };
  if (short.startsWith("stone_brick")) return { rgb: [122, 124, 126], alpha: 255 };
  if (short.includes("deepslate_tile")) return { rgb: [54, 56, 62], alpha: 255 };
  if (short.includes("deepslate_brick") || short.includes("polished_deepslate")) return { rgb: [66, 68, 74], alpha: 255 };
  if (short.includes("deepslate")) return { rgb: [78, 80, 86], alpha: 255 };
  if (short.includes("blackstone")) return { rgb: [44, 40, 48], alpha: 255 };
  if (short.includes("basalt")) return { rgb: [74, 76, 82], alpha: 255 };
  if (short.includes("tuff")) return { rgb: [108, 110, 102], alpha: 255 };
  if (short.includes("andesite")) return { rgb: [138, 140, 142], alpha: 255 };
  if (short.includes("diorite")) return { rgb: [198, 198, 200], alpha: 255 };
  if (short.includes("granite")) return { rgb: [158, 108, 92], alpha: 255 };
  if (short.includes("calcite") || short.includes("quartz")) return { rgb: [228, 224, 216], alpha: 255 };
  if (short.includes("red_sandstone") || short.includes("red_sand")) return { rgb: [184, 100, 38], alpha: 255 };
  if (short.includes("sandstone") || short === "sand") return { rgb: [222, 210, 158], alpha: 255 };
  if (short.includes("brick") && !short.includes("stone") && !short.includes("mud") && !short.includes("nether") && !short.includes("end") && !short.includes("prismarine")) {
    return { rgb: [158, 86, 68], alpha: 255 };
  }
  if (short.includes("mud_brick") || short === "packed_mud") return { rgb: [136, 108, 84], alpha: 255 };
  if (short.includes("oxidized_copper")) return { rgb: [82, 162, 132], alpha: 255 };
  if (short.includes("weathered_copper")) return { rgb: [108, 154, 112], alpha: 255 };
  if (short.includes("exposed_copper")) return { rgb: [162, 124, 104], alpha: 255 };
  if (short.includes("copper")) return { rgb: [194, 108, 76], alpha: 255 };
  if (short.includes("dark_prismarine")) return { rgb: [54, 92, 78], alpha: 255 };
  if (short.includes("prismarine")) return { rgb: [98, 168, 154], alpha: 255 };
  if (short.includes("purpur")) return { rgb: [170, 124, 170], alpha: 255 };
  if (short.includes("obsidian")) return { rgb: [24, 18, 36], alpha: 255 };
  if (short === "bedrock") return { rgb: [64, 64, 68], alpha: 255 };
  if (short === "water" || short === "bubble_column") return { rgb: [48, 116, 224], alpha: 145 };
  if (short === "lava") return { rgb: [244, 110, 24], alpha: 245, emissive: true };
  if (short === "glass" || short === "glass_pane") return { rgb: [178, 222, 240], alpha: 110 };
  if (short === "tinted_glass") return { rgb: [54, 48, 66], alpha: 155 };
  if (short === "ice" || short === "packed_ice" || short === "blue_ice") return { rgb: [136, 186, 246], alpha: 185 };
  if (short === "grass_block") return { rgb: [104, 168, 68], alpha: 255 };
  if (short === "dirt" || short === "coarse_dirt" || short === "rooted_dirt" || short === "podzol") {
    return { rgb: [134, 96, 66], alpha: 255 };
  }
  if (short === "farmland" || short === "dirt_path") return { rgb: [148, 118, 72], alpha: 255 };
  if (short === "moss_block" || short === "moss_carpet") return { rgb: [92, 134, 52], alpha: 255 };
  if (short.endsWith("_leaves") || short === "vine") return { rgb: [66, 128, 48], alpha: 235 };
  if (short === "sugar_cane" || short === "bamboo") return { rgb: [122, 192, 68], alpha: 255 };
  if (short === "hay_block") return { rgb: [188, 158, 48], alpha: 255 };
  if (short === "lantern" || short === "torch" || short === "wall_torch" || short === "glowstone" || short === "shroomlight" || short === "ochre_froglight" || short === "end_rod" || short === "campfire") {
    return { rgb: [255, 210, 90], alpha: 255, emissive: true };
  }
  if (short === "soul_lantern" || short === "soul_torch" || short === "soul_wall_torch" || short === "soul_campfire" || short === "sea_lantern") {
    return { rgb: [110, 232, 236], alpha: 255, emissive: true };
  }
  if (short === "redstone_block" || short === "redstone_wire" || short === "redstone_torch" || short === "redstone_wall_torch" || short === "redstone_lamp") {
    return { rgb: [198, 34, 28], alpha: 255, emissive: short !== "redstone_lamp" };
  }
  if (short === "repeater" || short === "comparator" || short === "observer") {
    return { rgb: [148, 148, 154], alpha: 255 };
  }
  if (short === "piston" || short === "sticky_piston") return { rgb: [128, 112, 82], alpha: 255 };
  if (short === "hopper" || short === "cauldron" || short === "water_cauldron" || short === "anvil" || short === "iron_bars" || short === "chain") {
    return { rgb: [82, 86, 94], alpha: 255 };
  }
  if (short === "iron_block") return { rgb: [222, 224, 228], alpha: 255 };
  if (short === "gold_block") return { rgb: [244, 206, 62], alpha: 255 };
  if (short === "diamond_block") return { rgb: [98, 228, 224], alpha: 255 };
  if (short === "emerald_block") return { rgb: [68, 204, 102], alpha: 255 };
  if (short === "amethyst_block") return { rgb: [148, 96, 198], alpha: 255 };
  if (short === "chest" || short === "trapped_chest" || short === "barrel" || short === "crafting_table" || short === "bookshelf" || short === "chiseled_bookshelf" || short === "lectern") {
    return { rgb: [152, 112, 62], alpha: 255 };
  }
  if (short === "furnace" || short === "blast_furnace" || short === "smoker" || short === "dropper" || short === "dispenser" || short === "crafter") {
    return { rgb: [108, 110, 114], alpha: 255 };
  }
  for (const [colorName, baseRgb] of Object.entries(DYE_COLORS2)) {
    if (short.startsWith(`${colorName}_`)) {
      if (short.endsWith("_stained_glass") || short.endsWith("_stained_glass_pane")) {
        return { rgb: baseRgb, alpha: 130 };
      }
      if (short.endsWith("_terracotta")) {
        return {
          rgb: [
            Math.round(baseRgb[0] * 0.65 + 145 * 0.35),
            Math.round(baseRgb[1] * 0.65 + 95 * 0.35),
            Math.round(baseRgb[2] * 0.65 + 78 * 0.35)
          ],
          alpha: 255
        };
      }
      return { rgb: baseRgb, alpha: 255 };
    }
  }
  if (short === "terracotta") return { rgb: [152, 96, 70], alpha: 255 };
  for (const [woodName, plankRgb, logRgb] of WOOD_TONES) {
    if (short.includes(woodName)) {
      if (short.includes("stripped_")) return { rgb: tint(plankRgb, -14), alpha: 255 };
      if (short.endsWith("_log") || short.endsWith("_wood") || short.endsWith("_stem") || short.endsWith("_hyphae")) {
        return { rgb: logRgb, alpha: 255 };
      }
      return { rgb: plankRgb, alpha: 255 };
    }
  }
  return { rgb: hashRgb(short), alpha: 255 };
}
function getBlockColorInfo(state) {
  const short = state.name.replace(/^minecraft:/, "");
  const { rgb, alpha, emissive } = resolveBaseRgb(short);
  let shape = "cube";
  if (short.endsWith("_slab")) {
    shape = state.properties.type === "top" ? "slab_top" : state.properties.type === "double" ? "cube" : "slab_bottom";
  } else if (short.endsWith("_stairs")) {
    shape = "stair";
  } else if (short.endsWith("_carpet") || short === "redstone_wire" || short.endsWith("_pressure_plate") || short.endsWith("rail")) {
    shape = "flat";
  } else if (short.endsWith("_pane") || short === "iron_bars" || short === "chain" || short.endsWith("_fence") || short.endsWith("_wall") || short.includes("torch") || short.includes("lantern")) {
    shape = "thin";
  }
  return {
    r: rgb[0],
    g: rgb[1],
    b: rgb[2],
    alpha,
    shape,
    emissive
  };
}

// node_modules/pako/dist/pako.esm.mjs
var Z_FIXED$1 = 4;
var Z_BINARY = 0;
var Z_TEXT = 1;
var Z_UNKNOWN$1 = 2;
function zero$1(buf) {
  let len = buf.length;
  while (--len >= 0) {
    buf[len] = 0;
  }
}
var STORED_BLOCK = 0;
var STATIC_TREES = 1;
var DYN_TREES = 2;
var MIN_MATCH$1 = 3;
var MAX_MATCH$1 = 258;
var LENGTH_CODES$1 = 29;
var LITERALS$1 = 256;
var L_CODES$1 = LITERALS$1 + 1 + LENGTH_CODES$1;
var D_CODES$1 = 30;
var BL_CODES$1 = 19;
var HEAP_SIZE$1 = 2 * L_CODES$1 + 1;
var MAX_BITS$1 = 15;
var Buf_size = 16;
var MAX_BL_BITS = 7;
var END_BLOCK = 256;
var REP_3_6 = 16;
var REPZ_3_10 = 17;
var REPZ_11_138 = 18;
var extra_lbits = (
  /* extra bits for each length code */
  new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0])
);
var extra_dbits = (
  /* extra bits for each distance code */
  new Uint8Array([0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13])
);
var extra_blbits = (
  /* extra bits for each bit length code */
  new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 3, 7])
);
var bl_order = new Uint8Array([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
var DIST_CODE_LEN = 512;
var static_ltree = new Array((L_CODES$1 + 2) * 2);
zero$1(static_ltree);
var static_dtree = new Array(D_CODES$1 * 2);
zero$1(static_dtree);
var _dist_code = new Array(DIST_CODE_LEN);
zero$1(_dist_code);
var _length_code = new Array(MAX_MATCH$1 - MIN_MATCH$1 + 1);
zero$1(_length_code);
var base_length = new Array(LENGTH_CODES$1);
zero$1(base_length);
var base_dist = new Array(D_CODES$1);
zero$1(base_dist);
function StaticTreeDesc(static_tree, extra_bits, extra_base, elems, max_length) {
  this.static_tree = static_tree;
  this.extra_bits = extra_bits;
  this.extra_base = extra_base;
  this.elems = elems;
  this.max_length = max_length;
  this.has_stree = static_tree && static_tree.length;
}
var static_l_desc;
var static_d_desc;
var static_bl_desc;
function TreeDesc(dyn_tree, stat_desc) {
  this.dyn_tree = dyn_tree;
  this.max_code = 0;
  this.stat_desc = stat_desc;
}
var d_code = (dist) => {
  return dist < 256 ? _dist_code[dist] : _dist_code[256 + (dist >>> 7)];
};
var put_short = (s, w) => {
  s.pending_buf[s.pending++] = w & 255;
  s.pending_buf[s.pending++] = w >>> 8 & 255;
};
var send_bits = (s, value, length) => {
  if (s.bi_valid > Buf_size - length) {
    s.bi_buf |= value << s.bi_valid & 65535;
    put_short(s, s.bi_buf);
    s.bi_buf = value >> Buf_size - s.bi_valid;
    s.bi_valid += length - Buf_size;
  } else {
    s.bi_buf |= value << s.bi_valid & 65535;
    s.bi_valid += length;
  }
};
var send_code = (s, c, tree) => {
  send_bits(
    s,
    tree[c * 2],
    tree[c * 2 + 1]
    /*.Len*/
  );
};
var bi_reverse = (code, len) => {
  let res = 0;
  do {
    res |= code & 1;
    code >>>= 1;
    res <<= 1;
  } while (--len > 0);
  return res >>> 1;
};
var bi_flush = (s) => {
  if (s.bi_valid === 16) {
    put_short(s, s.bi_buf);
    s.bi_buf = 0;
    s.bi_valid = 0;
  } else if (s.bi_valid >= 8) {
    s.pending_buf[s.pending++] = s.bi_buf & 255;
    s.bi_buf >>= 8;
    s.bi_valid -= 8;
  }
};
var gen_bitlen = (s, desc) => {
  const tree = desc.dyn_tree;
  const max_code = desc.max_code;
  const stree = desc.stat_desc.static_tree;
  const has_stree = desc.stat_desc.has_stree;
  const extra = desc.stat_desc.extra_bits;
  const base = desc.stat_desc.extra_base;
  const max_length = desc.stat_desc.max_length;
  let h;
  let n, m;
  let bits;
  let xbits;
  let f;
  let overflow = 0;
  for (bits = 0; bits <= MAX_BITS$1; bits++) {
    s.bl_count[bits] = 0;
  }
  tree[s.heap[s.heap_max] * 2 + 1] = 0;
  for (h = s.heap_max + 1; h < HEAP_SIZE$1; h++) {
    n = s.heap[h];
    bits = tree[tree[n * 2 + 1] * 2 + 1] + 1;
    if (bits > max_length) {
      bits = max_length;
      overflow++;
    }
    tree[n * 2 + 1] = bits;
    if (n > max_code) {
      continue;
    }
    s.bl_count[bits]++;
    xbits = 0;
    if (n >= base) {
      xbits = extra[n - base];
    }
    f = tree[n * 2];
    s.opt_len += f * (bits + xbits);
    if (has_stree) {
      s.static_len += f * (stree[n * 2 + 1] + xbits);
    }
  }
  if (overflow === 0) {
    return;
  }
  do {
    bits = max_length - 1;
    while (s.bl_count[bits] === 0) {
      bits--;
    }
    s.bl_count[bits]--;
    s.bl_count[bits + 1] += 2;
    s.bl_count[max_length]--;
    overflow -= 2;
  } while (overflow > 0);
  for (bits = max_length; bits !== 0; bits--) {
    n = s.bl_count[bits];
    while (n !== 0) {
      m = s.heap[--h];
      if (m > max_code) {
        continue;
      }
      if (tree[m * 2 + 1] !== bits) {
        s.opt_len += (bits - tree[m * 2 + 1]) * tree[m * 2];
        tree[m * 2 + 1] = bits;
      }
      n--;
    }
  }
};
var gen_codes = (tree, max_code, bl_count) => {
  const next_code = new Array(MAX_BITS$1 + 1);
  let code = 0;
  let bits;
  let n;
  for (bits = 1; bits <= MAX_BITS$1; bits++) {
    code = code + bl_count[bits - 1] << 1;
    next_code[bits] = code;
  }
  for (n = 0; n <= max_code; n++) {
    let len = tree[n * 2 + 1];
    if (len === 0) {
      continue;
    }
    tree[n * 2] = bi_reverse(next_code[len]++, len);
  }
};
var tr_static_init = () => {
  let n;
  let bits;
  let length;
  let code;
  let dist;
  const bl_count = new Array(MAX_BITS$1 + 1);
  length = 0;
  for (code = 0; code < LENGTH_CODES$1 - 1; code++) {
    base_length[code] = length;
    for (n = 0; n < 1 << extra_lbits[code]; n++) {
      _length_code[length++] = code;
    }
  }
  _length_code[length - 1] = code;
  dist = 0;
  for (code = 0; code < 16; code++) {
    base_dist[code] = dist;
    for (n = 0; n < 1 << extra_dbits[code]; n++) {
      _dist_code[dist++] = code;
    }
  }
  dist >>= 7;
  for (; code < D_CODES$1; code++) {
    base_dist[code] = dist << 7;
    for (n = 0; n < 1 << extra_dbits[code] - 7; n++) {
      _dist_code[256 + dist++] = code;
    }
  }
  for (bits = 0; bits <= MAX_BITS$1; bits++) {
    bl_count[bits] = 0;
  }
  n = 0;
  while (n <= 143) {
    static_ltree[n * 2 + 1] = 8;
    n++;
    bl_count[8]++;
  }
  while (n <= 255) {
    static_ltree[n * 2 + 1] = 9;
    n++;
    bl_count[9]++;
  }
  while (n <= 279) {
    static_ltree[n * 2 + 1] = 7;
    n++;
    bl_count[7]++;
  }
  while (n <= 287) {
    static_ltree[n * 2 + 1] = 8;
    n++;
    bl_count[8]++;
  }
  gen_codes(static_ltree, L_CODES$1 + 1, bl_count);
  for (n = 0; n < D_CODES$1; n++) {
    static_dtree[n * 2 + 1] = 5;
    static_dtree[n * 2] = bi_reverse(n, 5);
  }
  static_l_desc = new StaticTreeDesc(static_ltree, extra_lbits, LITERALS$1 + 1, L_CODES$1, MAX_BITS$1);
  static_d_desc = new StaticTreeDesc(static_dtree, extra_dbits, 0, D_CODES$1, MAX_BITS$1);
  static_bl_desc = new StaticTreeDesc(new Array(0), extra_blbits, 0, BL_CODES$1, MAX_BL_BITS);
};
var init_block = (s) => {
  let n;
  for (n = 0; n < L_CODES$1; n++) {
    s.dyn_ltree[n * 2] = 0;
  }
  for (n = 0; n < D_CODES$1; n++) {
    s.dyn_dtree[n * 2] = 0;
  }
  for (n = 0; n < BL_CODES$1; n++) {
    s.bl_tree[n * 2] = 0;
  }
  s.dyn_ltree[END_BLOCK * 2] = 1;
  s.opt_len = s.static_len = 0;
  s.sym_next = s.matches = 0;
};
var bi_windup = (s) => {
  if (s.bi_valid > 8) {
    put_short(s, s.bi_buf);
  } else if (s.bi_valid > 0) {
    s.pending_buf[s.pending++] = s.bi_buf;
  }
  s.bi_buf = 0;
  s.bi_valid = 0;
};
var smaller = (tree, n, m, depth) => {
  const _n2 = n * 2;
  const _m2 = m * 2;
  return tree[_n2] < tree[_m2] || tree[_n2] === tree[_m2] && depth[n] <= depth[m];
};
var pqdownheap = (s, tree, k) => {
  const v = s.heap[k];
  let j = k << 1;
  while (j <= s.heap_len) {
    if (j < s.heap_len && smaller(tree, s.heap[j + 1], s.heap[j], s.depth)) {
      j++;
    }
    if (smaller(tree, v, s.heap[j], s.depth)) {
      break;
    }
    s.heap[k] = s.heap[j];
    k = j;
    j <<= 1;
  }
  s.heap[k] = v;
};
var compress_block = (s, ltree, dtree) => {
  let dist;
  let lc;
  let sx = 0;
  let code;
  let extra;
  if (s.sym_next !== 0) {
    do {
      dist = s.pending_buf[s.sym_buf + sx++] & 255;
      dist += (s.pending_buf[s.sym_buf + sx++] & 255) << 8;
      lc = s.pending_buf[s.sym_buf + sx++];
      if (dist === 0) {
        send_code(s, lc, ltree);
      } else {
        code = _length_code[lc];
        send_code(s, code + LITERALS$1 + 1, ltree);
        extra = extra_lbits[code];
        if (extra !== 0) {
          lc -= base_length[code];
          send_bits(s, lc, extra);
        }
        dist--;
        code = d_code(dist);
        send_code(s, code, dtree);
        extra = extra_dbits[code];
        if (extra !== 0) {
          dist -= base_dist[code];
          send_bits(s, dist, extra);
        }
      }
    } while (sx < s.sym_next);
  }
  send_code(s, END_BLOCK, ltree);
};
var build_tree = (s, desc) => {
  const tree = desc.dyn_tree;
  const stree = desc.stat_desc.static_tree;
  const has_stree = desc.stat_desc.has_stree;
  const elems = desc.stat_desc.elems;
  let n, m;
  let max_code = -1;
  let node;
  s.heap_len = 0;
  s.heap_max = HEAP_SIZE$1;
  for (n = 0; n < elems; n++) {
    if (tree[n * 2] !== 0) {
      s.heap[++s.heap_len] = max_code = n;
      s.depth[n] = 0;
    } else {
      tree[n * 2 + 1] = 0;
    }
  }
  while (s.heap_len < 2) {
    node = s.heap[++s.heap_len] = max_code < 2 ? ++max_code : 0;
    tree[node * 2] = 1;
    s.depth[node] = 0;
    s.opt_len--;
    if (has_stree) {
      s.static_len -= stree[node * 2 + 1];
    }
  }
  desc.max_code = max_code;
  for (n = s.heap_len >> 1; n >= 1; n--) {
    pqdownheap(s, tree, n);
  }
  node = elems;
  do {
    n = s.heap[
      1
      /*SMALLEST*/
    ];
    s.heap[
      1
      /*SMALLEST*/
    ] = s.heap[s.heap_len--];
    pqdownheap(
      s,
      tree,
      1
      /*SMALLEST*/
    );
    m = s.heap[
      1
      /*SMALLEST*/
    ];
    s.heap[--s.heap_max] = n;
    s.heap[--s.heap_max] = m;
    tree[node * 2] = tree[n * 2] + tree[m * 2];
    s.depth[node] = (s.depth[n] >= s.depth[m] ? s.depth[n] : s.depth[m]) + 1;
    tree[n * 2 + 1] = tree[m * 2 + 1] = node;
    s.heap[
      1
      /*SMALLEST*/
    ] = node++;
    pqdownheap(
      s,
      tree,
      1
      /*SMALLEST*/
    );
  } while (s.heap_len >= 2);
  s.heap[--s.heap_max] = s.heap[
    1
    /*SMALLEST*/
  ];
  gen_bitlen(s, desc);
  gen_codes(tree, max_code, s.bl_count);
};
var scan_tree = (s, tree, max_code) => {
  let n;
  let prevlen = -1;
  let curlen;
  let nextlen = tree[0 * 2 + 1];
  let count = 0;
  let max_count = 7;
  let min_count = 4;
  if (nextlen === 0) {
    max_count = 138;
    min_count = 3;
  }
  tree[(max_code + 1) * 2 + 1] = 65535;
  for (n = 0; n <= max_code; n++) {
    curlen = nextlen;
    nextlen = tree[(n + 1) * 2 + 1];
    if (++count < max_count && curlen === nextlen) {
      continue;
    } else if (count < min_count) {
      s.bl_tree[curlen * 2] += count;
    } else if (curlen !== 0) {
      if (curlen !== prevlen) {
        s.bl_tree[curlen * 2]++;
      }
      s.bl_tree[REP_3_6 * 2]++;
    } else if (count <= 10) {
      s.bl_tree[REPZ_3_10 * 2]++;
    } else {
      s.bl_tree[REPZ_11_138 * 2]++;
    }
    count = 0;
    prevlen = curlen;
    if (nextlen === 0) {
      max_count = 138;
      min_count = 3;
    } else if (curlen === nextlen) {
      max_count = 6;
      min_count = 3;
    } else {
      max_count = 7;
      min_count = 4;
    }
  }
};
var send_tree = (s, tree, max_code) => {
  let n;
  let prevlen = -1;
  let curlen;
  let nextlen = tree[0 * 2 + 1];
  let count = 0;
  let max_count = 7;
  let min_count = 4;
  if (nextlen === 0) {
    max_count = 138;
    min_count = 3;
  }
  for (n = 0; n <= max_code; n++) {
    curlen = nextlen;
    nextlen = tree[(n + 1) * 2 + 1];
    if (++count < max_count && curlen === nextlen) {
      continue;
    } else if (count < min_count) {
      do {
        send_code(s, curlen, s.bl_tree);
      } while (--count !== 0);
    } else if (curlen !== 0) {
      if (curlen !== prevlen) {
        send_code(s, curlen, s.bl_tree);
        count--;
      }
      send_code(s, REP_3_6, s.bl_tree);
      send_bits(s, count - 3, 2);
    } else if (count <= 10) {
      send_code(s, REPZ_3_10, s.bl_tree);
      send_bits(s, count - 3, 3);
    } else {
      send_code(s, REPZ_11_138, s.bl_tree);
      send_bits(s, count - 11, 7);
    }
    count = 0;
    prevlen = curlen;
    if (nextlen === 0) {
      max_count = 138;
      min_count = 3;
    } else if (curlen === nextlen) {
      max_count = 6;
      min_count = 3;
    } else {
      max_count = 7;
      min_count = 4;
    }
  }
};
var build_bl_tree = (s) => {
  let max_blindex;
  scan_tree(s, s.dyn_ltree, s.l_desc.max_code);
  scan_tree(s, s.dyn_dtree, s.d_desc.max_code);
  build_tree(s, s.bl_desc);
  for (max_blindex = BL_CODES$1 - 1; max_blindex >= 3; max_blindex--) {
    if (s.bl_tree[bl_order[max_blindex] * 2 + 1] !== 0) {
      break;
    }
  }
  s.opt_len += 3 * (max_blindex + 1) + 5 + 5 + 4;
  return max_blindex;
};
var send_all_trees = (s, lcodes, dcodes, blcodes) => {
  let rank2;
  send_bits(s, lcodes - 257, 5);
  send_bits(s, dcodes - 1, 5);
  send_bits(s, blcodes - 4, 4);
  for (rank2 = 0; rank2 < blcodes; rank2++) {
    send_bits(s, s.bl_tree[bl_order[rank2] * 2 + 1], 3);
  }
  send_tree(s, s.dyn_ltree, lcodes - 1);
  send_tree(s, s.dyn_dtree, dcodes - 1);
};
var detect_data_type = (s) => {
  let block_mask = 4093624447;
  let n;
  for (n = 0; n <= 31; n++, block_mask >>>= 1) {
    if (block_mask & 1 && s.dyn_ltree[n * 2] !== 0) {
      return Z_BINARY;
    }
  }
  if (s.dyn_ltree[9 * 2] !== 0 || s.dyn_ltree[10 * 2] !== 0 || s.dyn_ltree[13 * 2] !== 0) {
    return Z_TEXT;
  }
  for (n = 32; n < LITERALS$1; n++) {
    if (s.dyn_ltree[n * 2] !== 0) {
      return Z_TEXT;
    }
  }
  return Z_BINARY;
};
var static_init_done = false;
var _tr_init$1 = (s) => {
  if (!static_init_done) {
    tr_static_init();
    static_init_done = true;
  }
  s.l_desc = new TreeDesc(s.dyn_ltree, static_l_desc);
  s.d_desc = new TreeDesc(s.dyn_dtree, static_d_desc);
  s.bl_desc = new TreeDesc(s.bl_tree, static_bl_desc);
  s.bi_buf = 0;
  s.bi_valid = 0;
  init_block(s);
};
var _tr_stored_block$1 = (s, buf, stored_len, last) => {
  send_bits(s, (STORED_BLOCK << 1) + (last ? 1 : 0), 3);
  bi_windup(s);
  put_short(s, stored_len);
  put_short(s, ~stored_len);
  if (stored_len) {
    s.pending_buf.set(s.window.subarray(buf, buf + stored_len), s.pending);
  }
  s.pending += stored_len;
};
var _tr_align$1 = (s) => {
  send_bits(s, STATIC_TREES << 1, 3);
  send_code(s, END_BLOCK, static_ltree);
  bi_flush(s);
};
var _tr_flush_block$1 = (s, buf, stored_len, last) => {
  let opt_lenb, static_lenb;
  let max_blindex = 0;
  if (s.level > 0) {
    if (s.strm.data_type === Z_UNKNOWN$1) {
      s.strm.data_type = detect_data_type(s);
    }
    build_tree(s, s.l_desc);
    build_tree(s, s.d_desc);
    max_blindex = build_bl_tree(s);
    opt_lenb = s.opt_len + 3 + 7 >>> 3;
    static_lenb = s.static_len + 3 + 7 >>> 3;
    if (static_lenb <= opt_lenb) {
      opt_lenb = static_lenb;
    }
  } else {
    opt_lenb = static_lenb = stored_len + 5;
  }
  if (stored_len + 4 <= opt_lenb && buf !== -1) {
    _tr_stored_block$1(s, buf, stored_len, last);
  } else if (s.strategy === Z_FIXED$1 || static_lenb === opt_lenb) {
    send_bits(s, (STATIC_TREES << 1) + (last ? 1 : 0), 3);
    compress_block(s, static_ltree, static_dtree);
  } else {
    send_bits(s, (DYN_TREES << 1) + (last ? 1 : 0), 3);
    send_all_trees(s, s.l_desc.max_code + 1, s.d_desc.max_code + 1, max_blindex + 1);
    compress_block(s, s.dyn_ltree, s.dyn_dtree);
  }
  init_block(s);
  if (last) {
    bi_windup(s);
  }
};
var _tr_tally$1 = (s, dist, lc) => {
  s.pending_buf[s.sym_buf + s.sym_next++] = dist;
  s.pending_buf[s.sym_buf + s.sym_next++] = dist >> 8;
  s.pending_buf[s.sym_buf + s.sym_next++] = lc;
  if (dist === 0) {
    s.dyn_ltree[lc * 2]++;
  } else {
    s.matches++;
    dist--;
    s.dyn_ltree[(_length_code[lc] + LITERALS$1 + 1) * 2]++;
    s.dyn_dtree[d_code(dist) * 2]++;
  }
  return s.sym_next === s.sym_end;
};
var _tr_init_1 = _tr_init$1;
var _tr_stored_block_1 = _tr_stored_block$1;
var _tr_flush_block_1 = _tr_flush_block$1;
var _tr_tally_1 = _tr_tally$1;
var _tr_align_1 = _tr_align$1;
var trees = {
  _tr_init: _tr_init_1,
  _tr_stored_block: _tr_stored_block_1,
  _tr_flush_block: _tr_flush_block_1,
  _tr_tally: _tr_tally_1,
  _tr_align: _tr_align_1
};
var adler32 = (adler, buf, len, pos) => {
  let s1 = adler & 65535 | 0, s2 = adler >>> 16 & 65535 | 0, n = 0;
  while (len !== 0) {
    n = len > 2e3 ? 2e3 : len;
    len -= n;
    do {
      s1 = s1 + buf[pos++] | 0;
      s2 = s2 + s1 | 0;
    } while (--n);
    s1 %= 65521;
    s2 %= 65521;
  }
  return s1 | s2 << 16 | 0;
};
var adler32_1 = adler32;
var makeTable = () => {
  let c, table = [];
  for (var n = 0; n < 256; n++) {
    c = n;
    for (var k = 0; k < 8; k++) {
      c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    }
    table[n] = c;
  }
  return table;
};
var crcTable = new Uint32Array(makeTable());
var crc32 = (crc, buf, len, pos) => {
  const t = crcTable;
  const end = pos + len;
  crc ^= -1;
  for (let i = pos; i < end; i++) {
    crc = crc >>> 8 ^ t[(crc ^ buf[i]) & 255];
  }
  return crc ^ -1;
};
var crc32_1 = crc32;
var messages = {
  2: "need dictionary",
  /* Z_NEED_DICT       2  */
  1: "stream end",
  /* Z_STREAM_END      1  */
  0: "",
  /* Z_OK              0  */
  "-1": "file error",
  /* Z_ERRNO         (-1) */
  "-2": "stream error",
  /* Z_STREAM_ERROR  (-2) */
  "-3": "data error",
  /* Z_DATA_ERROR    (-3) */
  "-4": "insufficient memory",
  /* Z_MEM_ERROR     (-4) */
  "-5": "buffer error",
  /* Z_BUF_ERROR     (-5) */
  "-6": "incompatible version"
  /* Z_VERSION_ERROR (-6) */
};
var constants$2 = {
  /* Allowed flush values; see deflate() and inflate() below for details */
  Z_NO_FLUSH: 0,
  Z_PARTIAL_FLUSH: 1,
  Z_SYNC_FLUSH: 2,
  Z_FULL_FLUSH: 3,
  Z_FINISH: 4,
  Z_BLOCK: 5,
  Z_TREES: 6,
  /* Return codes for the compression/decompression functions. Negative values
  * are errors, positive values are used for special but normal events.
  */
  Z_OK: 0,
  Z_STREAM_END: 1,
  Z_NEED_DICT: 2,
  Z_ERRNO: -1,
  Z_STREAM_ERROR: -2,
  Z_DATA_ERROR: -3,
  Z_MEM_ERROR: -4,
  Z_BUF_ERROR: -5,
  //Z_VERSION_ERROR: -6,
  /* compression levels */
  Z_NO_COMPRESSION: 0,
  Z_BEST_SPEED: 1,
  Z_BEST_COMPRESSION: 9,
  Z_DEFAULT_COMPRESSION: -1,
  Z_FILTERED: 1,
  Z_HUFFMAN_ONLY: 2,
  Z_RLE: 3,
  Z_FIXED: 4,
  Z_DEFAULT_STRATEGY: 0,
  /* Possible values of the data_type field (though see inflate()) */
  Z_BINARY: 0,
  Z_TEXT: 1,
  //Z_ASCII:                1, // = Z_TEXT (deprecated)
  Z_UNKNOWN: 2,
  /* The deflate compression method */
  Z_DEFLATED: 8
  //Z_NULL:                 null // Use -1 or null inline, depending on var type
};
var { _tr_init, _tr_stored_block, _tr_flush_block, _tr_tally, _tr_align } = trees;
var {
  Z_NO_FLUSH: Z_NO_FLUSH$2,
  Z_PARTIAL_FLUSH,
  Z_FULL_FLUSH: Z_FULL_FLUSH$1,
  Z_FINISH: Z_FINISH$3,
  Z_BLOCK: Z_BLOCK$1,
  Z_OK: Z_OK$3,
  Z_STREAM_END: Z_STREAM_END$3,
  Z_STREAM_ERROR: Z_STREAM_ERROR$2,
  Z_DATA_ERROR: Z_DATA_ERROR$2,
  Z_BUF_ERROR: Z_BUF_ERROR$2,
  Z_DEFAULT_COMPRESSION: Z_DEFAULT_COMPRESSION$1,
  Z_FILTERED,
  Z_HUFFMAN_ONLY,
  Z_RLE,
  Z_FIXED,
  Z_DEFAULT_STRATEGY: Z_DEFAULT_STRATEGY$1,
  Z_UNKNOWN,
  Z_DEFLATED: Z_DEFLATED$2
} = constants$2;
var MAX_MEM_LEVEL = 9;
var MAX_WBITS$1 = 15;
var DEF_MEM_LEVEL = 8;
var LENGTH_CODES = 29;
var LITERALS = 256;
var L_CODES = LITERALS + 1 + LENGTH_CODES;
var D_CODES = 30;
var BL_CODES = 19;
var HEAP_SIZE = 2 * L_CODES + 1;
var MAX_BITS = 15;
var MIN_MATCH = 3;
var MAX_MATCH = 258;
var MIN_LOOKAHEAD = MAX_MATCH + MIN_MATCH + 1;
var PRESET_DICT = 32;
var INIT_STATE = 42;
var GZIP_STATE = 57;
var EXTRA_STATE = 69;
var NAME_STATE = 73;
var COMMENT_STATE = 91;
var HCRC_STATE = 103;
var BUSY_STATE = 113;
var FINISH_STATE = 666;
var BS_NEED_MORE = 1;
var BS_BLOCK_DONE = 2;
var BS_FINISH_STARTED = 3;
var BS_FINISH_DONE = 4;
var OS_CODE = 3;
var err = (strm, errorCode) => {
  strm.msg = messages[errorCode];
  return errorCode;
};
var rank = (f) => {
  return f * 2 - (f > 4 ? 9 : 0);
};
var zero = (buf) => {
  let len = buf.length;
  while (--len >= 0) {
    buf[len] = 0;
  }
};
var slide_hash = (s) => {
  let n, m;
  let p;
  let wsize = s.w_size;
  n = s.hash_size;
  p = n;
  do {
    m = s.head[--p];
    s.head[p] = m >= wsize ? m - wsize : 0;
  } while (--n);
  n = wsize;
  p = n;
  do {
    m = s.prev[--p];
    s.prev[p] = m >= wsize ? m - wsize : 0;
  } while (--n);
};
var HASH = (s, prev, data) => (prev << s.hash_shift ^ data) & s.hash_mask;
var INSERT_STRING = (s, str) => {
  let h;
  if (s.legacy_hash) {
    h = s.ins_h = HASH(s, s.ins_h, s.window[str + MIN_MATCH - 1]);
  } else {
    const w = s.window;
    const value = w[str] | w[str + 1] << 8 | w[str + 2] << 16 | w[str + 3] << 24;
    h = s.ins_h = Math.imul(value, 66521) + 66521 >>> 16 & s.hash_mask;
  }
  const hash_head = s.prev[str & s.w_mask] = s.head[h];
  s.head[h] = str;
  return hash_head;
};
var flush_pending = (strm) => {
  const s = strm.state;
  let len = s.pending;
  if (len > strm.avail_out) {
    len = strm.avail_out;
  }
  if (len === 0) {
    return;
  }
  strm.output.set(s.pending_buf.subarray(s.pending_out, s.pending_out + len), strm.next_out);
  strm.next_out += len;
  s.pending_out += len;
  strm.total_out += len;
  strm.avail_out -= len;
  s.pending -= len;
  if (s.pending === 0) {
    s.pending_out = 0;
  }
};
var flush_block_only = (s, last) => {
  _tr_flush_block(s, s.block_start >= 0 ? s.block_start : -1, s.strstart - s.block_start, last);
  s.block_start = s.strstart;
  flush_pending(s.strm);
};
var put_byte = (s, b) => {
  s.pending_buf[s.pending++] = b;
};
var putShortMSB = (s, b) => {
  s.pending_buf[s.pending++] = b >>> 8 & 255;
  s.pending_buf[s.pending++] = b & 255;
};
var read_buf = (strm, buf, start, size) => {
  let len = strm.avail_in;
  if (len > size) {
    len = size;
  }
  if (len === 0) {
    return 0;
  }
  strm.avail_in -= len;
  buf.set(strm.input.subarray(strm.next_in, strm.next_in + len), start);
  if (strm.state.wrap === 1) {
    strm.adler = adler32_1(strm.adler, buf, len, start);
  } else if (strm.state.wrap === 2) {
    strm.adler = crc32_1(strm.adler, buf, len, start);
  }
  strm.next_in += len;
  strm.total_in += len;
  return len;
};
var longest_match = (s, cur_match) => {
  let chain_length = s.max_chain_length;
  let scan = s.strstart;
  let match;
  let len;
  let best_len = s.prev_length;
  let nice_match = s.nice_match;
  const limit = s.strstart > s.w_size - MIN_LOOKAHEAD ? s.strstart - (s.w_size - MIN_LOOKAHEAD) : 0;
  const _win = s.window;
  const wmask = s.w_mask;
  const prev = s.prev;
  const strend = s.strstart + MAX_MATCH;
  let scan_end1 = _win[scan + best_len - 1];
  let scan_end = _win[scan + best_len];
  if (s.prev_length >= s.good_match) {
    chain_length >>= 2;
  }
  if (nice_match > s.lookahead) {
    nice_match = s.lookahead;
  }
  do {
    match = cur_match;
    if (_win[match + best_len] !== scan_end || _win[match + best_len - 1] !== scan_end1 || _win[match] !== _win[scan] || _win[++match] !== _win[scan + 1]) {
      continue;
    }
    scan += 2;
    match++;
    do {
    } while (_win[++scan] === _win[++match] && _win[++scan] === _win[++match] && _win[++scan] === _win[++match] && _win[++scan] === _win[++match] && _win[++scan] === _win[++match] && _win[++scan] === _win[++match] && _win[++scan] === _win[++match] && _win[++scan] === _win[++match] && scan < strend);
    len = MAX_MATCH - (strend - scan);
    scan = strend - MAX_MATCH;
    if (len > best_len) {
      s.match_start = cur_match;
      best_len = len;
      if (len >= nice_match) {
        break;
      }
      scan_end1 = _win[scan + best_len - 1];
      scan_end = _win[scan + best_len];
    }
  } while ((cur_match = prev[cur_match & wmask]) > limit && --chain_length !== 0);
  if (best_len <= s.lookahead) {
    return best_len;
  }
  return s.lookahead;
};
var fill_window = (s) => {
  const _w_size = s.w_size;
  let n, more, str;
  do {
    more = s.window_size - s.lookahead - s.strstart;
    if (s.strstart >= _w_size + (_w_size - MIN_LOOKAHEAD)) {
      s.window.set(s.window.subarray(_w_size, _w_size + _w_size - more), 0);
      s.match_start -= _w_size;
      s.strstart -= _w_size;
      s.block_start -= _w_size;
      if (s.insert > s.strstart) {
        s.insert = s.strstart;
      }
      slide_hash(s);
      more += _w_size;
    }
    if (s.strm.avail_in === 0) {
      break;
    }
    n = read_buf(s.strm, s.window, s.strstart + s.lookahead, more);
    s.lookahead += n;
    if (!s.legacy_hash) {
      if (s.lookahead + s.insert > MIN_MATCH) {
        str = s.strstart - s.insert;
        while (s.insert) {
          INSERT_STRING(s, str);
          str++;
          s.insert--;
          if (s.lookahead + s.insert <= MIN_MATCH) {
            break;
          }
        }
      }
    } else if (s.lookahead + s.insert >= MIN_MATCH) {
      str = s.strstart - s.insert;
      s.ins_h = s.window[str];
      s.ins_h = HASH(s, s.ins_h, s.window[str + 1]);
      while (s.insert) {
        INSERT_STRING(s, str);
        str++;
        s.insert--;
        if (s.lookahead + s.insert < MIN_MATCH) {
          break;
        }
      }
    }
  } while (s.lookahead < MIN_LOOKAHEAD && s.strm.avail_in !== 0);
};
var deflate_stored = (s, flush) => {
  let min_block = s.pending_buf_size - 5 > s.w_size ? s.w_size : s.pending_buf_size - 5;
  let len, left, have, last = 0;
  let used = s.strm.avail_in;
  do {
    len = 65535;
    have = s.bi_valid + 42 >> 3;
    if (s.strm.avail_out < have) {
      break;
    }
    have = s.strm.avail_out - have;
    left = s.strstart - s.block_start;
    if (len > left + s.strm.avail_in) {
      len = left + s.strm.avail_in;
    }
    if (len > have) {
      len = have;
    }
    if (len < min_block && (len === 0 && flush !== Z_FINISH$3 || flush === Z_NO_FLUSH$2 || len !== left + s.strm.avail_in)) {
      break;
    }
    last = flush === Z_FINISH$3 && len === left + s.strm.avail_in ? 1 : 0;
    _tr_stored_block(s, 0, 0, last);
    s.pending_buf[s.pending - 4] = len;
    s.pending_buf[s.pending - 3] = len >> 8;
    s.pending_buf[s.pending - 2] = ~len;
    s.pending_buf[s.pending - 1] = ~len >> 8;
    flush_pending(s.strm);
    if (left) {
      if (left > len) {
        left = len;
      }
      s.strm.output.set(s.window.subarray(s.block_start, s.block_start + left), s.strm.next_out);
      s.strm.next_out += left;
      s.strm.avail_out -= left;
      s.strm.total_out += left;
      s.block_start += left;
      len -= left;
    }
    if (len) {
      read_buf(s.strm, s.strm.output, s.strm.next_out, len);
      s.strm.next_out += len;
      s.strm.avail_out -= len;
      s.strm.total_out += len;
    }
  } while (last === 0);
  used -= s.strm.avail_in;
  if (used) {
    if (used >= s.w_size) {
      s.matches = 2;
      s.window.set(s.strm.input.subarray(s.strm.next_in - s.w_size, s.strm.next_in), 0);
      s.strstart = s.w_size;
      s.insert = s.strstart;
    } else {
      if (s.window_size - s.strstart <= used) {
        s.strstart -= s.w_size;
        s.window.set(s.window.subarray(s.w_size, s.w_size + s.strstart), 0);
        if (s.matches < 2) {
          s.matches++;
        }
        if (s.insert > s.strstart) {
          s.insert = s.strstart;
        }
      }
      s.window.set(s.strm.input.subarray(s.strm.next_in - used, s.strm.next_in), s.strstart);
      s.strstart += used;
      s.insert += used > s.w_size - s.insert ? s.w_size - s.insert : used;
    }
    s.block_start = s.strstart;
  }
  if (s.high_water < s.strstart) {
    s.high_water = s.strstart;
  }
  if (last) {
    return BS_FINISH_DONE;
  }
  if (flush !== Z_NO_FLUSH$2 && flush !== Z_FINISH$3 && s.strm.avail_in === 0 && s.strstart === s.block_start) {
    return BS_BLOCK_DONE;
  }
  have = s.window_size - s.strstart;
  if (s.strm.avail_in > have && s.block_start >= s.w_size) {
    s.block_start -= s.w_size;
    s.strstart -= s.w_size;
    s.window.set(s.window.subarray(s.w_size, s.w_size + s.strstart), 0);
    if (s.matches < 2) {
      s.matches++;
    }
    have += s.w_size;
    if (s.insert > s.strstart) {
      s.insert = s.strstart;
    }
  }
  if (have > s.strm.avail_in) {
    have = s.strm.avail_in;
  }
  if (have) {
    read_buf(s.strm, s.window, s.strstart, have);
    s.strstart += have;
    s.insert += have > s.w_size - s.insert ? s.w_size - s.insert : have;
  }
  if (s.high_water < s.strstart) {
    s.high_water = s.strstart;
  }
  have = s.bi_valid + 42 >> 3;
  have = s.pending_buf_size - have > 65535 ? 65535 : s.pending_buf_size - have;
  min_block = have > s.w_size ? s.w_size : have;
  left = s.strstart - s.block_start;
  if (left >= min_block || (left || flush === Z_FINISH$3) && flush !== Z_NO_FLUSH$2 && s.strm.avail_in === 0 && left <= have) {
    len = left > have ? have : left;
    last = flush === Z_FINISH$3 && s.strm.avail_in === 0 && len === left ? 1 : 0;
    _tr_stored_block(s, s.block_start, len, last);
    s.block_start += len;
    flush_pending(s.strm);
  }
  return last ? BS_FINISH_STARTED : BS_NEED_MORE;
};
var deflate_fast = (s, flush) => {
  let hash_head;
  let bflush;
  for (; ; ) {
    if (s.lookahead < MIN_LOOKAHEAD) {
      fill_window(s);
      if (s.lookahead < MIN_LOOKAHEAD && flush === Z_NO_FLUSH$2) {
        return BS_NEED_MORE;
      }
      if (s.lookahead === 0) {
        break;
      }
    }
    hash_head = 0;
    if (s.lookahead >= MIN_MATCH) {
      hash_head = INSERT_STRING(s, s.strstart);
    }
    if (hash_head !== 0 && s.strstart - hash_head <= s.w_size - MIN_LOOKAHEAD) {
      s.match_length = longest_match(s, hash_head);
    }
    if (s.match_length >= MIN_MATCH) {
      bflush = _tr_tally(s, s.strstart - s.match_start, s.match_length - MIN_MATCH);
      s.lookahead -= s.match_length;
      if (s.match_length <= s.max_lazy_match && s.lookahead >= MIN_MATCH) {
        s.match_length--;
        do {
          s.strstart++;
          hash_head = INSERT_STRING(s, s.strstart);
        } while (--s.match_length !== 0);
        s.strstart++;
      } else {
        s.strstart += s.match_length;
        s.match_length = 0;
        if (s.legacy_hash) {
          s.ins_h = s.window[s.strstart];
          s.ins_h = HASH(s, s.ins_h, s.window[s.strstart + 1]);
        }
      }
    } else {
      bflush = _tr_tally(s, 0, s.window[s.strstart]);
      s.lookahead--;
      s.strstart++;
    }
    if (bflush) {
      flush_block_only(s, false);
      if (s.strm.avail_out === 0) {
        return BS_NEED_MORE;
      }
    }
  }
  s.insert = s.strstart < MIN_MATCH - 1 ? s.strstart : MIN_MATCH - 1;
  if (flush === Z_FINISH$3) {
    flush_block_only(s, true);
    if (s.strm.avail_out === 0) {
      return BS_FINISH_STARTED;
    }
    return BS_FINISH_DONE;
  }
  if (s.sym_next) {
    flush_block_only(s, false);
    if (s.strm.avail_out === 0) {
      return BS_NEED_MORE;
    }
  }
  return BS_BLOCK_DONE;
};
var deflate_slow = (s, flush) => {
  let hash_head;
  let bflush;
  let max_insert;
  for (; ; ) {
    if (s.lookahead < MIN_LOOKAHEAD) {
      fill_window(s);
      if (s.lookahead < MIN_LOOKAHEAD && flush === Z_NO_FLUSH$2) {
        return BS_NEED_MORE;
      }
      if (s.lookahead === 0) {
        break;
      }
    }
    hash_head = 0;
    if (s.lookahead >= MIN_MATCH) {
      hash_head = INSERT_STRING(s, s.strstart);
    }
    s.prev_length = s.match_length;
    s.prev_match = s.match_start;
    s.match_length = MIN_MATCH - 1;
    if (hash_head !== 0 && s.prev_length < s.max_lazy_match && s.strstart - hash_head <= s.w_size - MIN_LOOKAHEAD) {
      s.match_length = longest_match(s, hash_head);
      if (s.match_length <= 5 && (s.strategy === Z_FILTERED || s.match_length === MIN_MATCH && s.strstart - s.match_start > 4096)) {
        s.match_length = MIN_MATCH - 1;
      }
    }
    if (s.prev_length >= MIN_MATCH && s.match_length <= s.prev_length) {
      max_insert = s.strstart + s.lookahead - MIN_MATCH;
      bflush = _tr_tally(s, s.strstart - 1 - s.prev_match, s.prev_length - MIN_MATCH);
      s.lookahead -= s.prev_length - 1;
      s.prev_length -= 2;
      do {
        if (++s.strstart <= max_insert) {
          hash_head = INSERT_STRING(s, s.strstart);
        }
      } while (--s.prev_length !== 0);
      s.match_available = 0;
      s.match_length = MIN_MATCH - 1;
      s.strstart++;
      if (bflush) {
        flush_block_only(s, false);
        if (s.strm.avail_out === 0) {
          return BS_NEED_MORE;
        }
      }
    } else if (s.match_available) {
      bflush = _tr_tally(s, 0, s.window[s.strstart - 1]);
      if (bflush) {
        flush_block_only(s, false);
      }
      s.strstart++;
      s.lookahead--;
      if (s.strm.avail_out === 0) {
        return BS_NEED_MORE;
      }
    } else {
      s.match_available = 1;
      s.strstart++;
      s.lookahead--;
    }
  }
  if (s.match_available) {
    bflush = _tr_tally(s, 0, s.window[s.strstart - 1]);
    s.match_available = 0;
  }
  s.insert = s.strstart < MIN_MATCH - 1 ? s.strstart : MIN_MATCH - 1;
  if (flush === Z_FINISH$3) {
    flush_block_only(s, true);
    if (s.strm.avail_out === 0) {
      return BS_FINISH_STARTED;
    }
    return BS_FINISH_DONE;
  }
  if (s.sym_next) {
    flush_block_only(s, false);
    if (s.strm.avail_out === 0) {
      return BS_NEED_MORE;
    }
  }
  return BS_BLOCK_DONE;
};
var deflate_rle = (s, flush) => {
  let bflush;
  let prev;
  let scan, strend;
  const _win = s.window;
  for (; ; ) {
    if (s.lookahead <= MAX_MATCH) {
      fill_window(s);
      if (s.lookahead <= MAX_MATCH && flush === Z_NO_FLUSH$2) {
        return BS_NEED_MORE;
      }
      if (s.lookahead === 0) {
        break;
      }
    }
    s.match_length = 0;
    if (s.lookahead >= MIN_MATCH && s.strstart > 0) {
      scan = s.strstart - 1;
      prev = _win[scan];
      if (prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan]) {
        strend = s.strstart + MAX_MATCH;
        do {
        } while (prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan] && scan < strend);
        s.match_length = MAX_MATCH - (strend - scan);
        if (s.match_length > s.lookahead) {
          s.match_length = s.lookahead;
        }
      }
    }
    if (s.match_length >= MIN_MATCH) {
      bflush = _tr_tally(s, 1, s.match_length - MIN_MATCH);
      s.lookahead -= s.match_length;
      s.strstart += s.match_length;
      s.match_length = 0;
    } else {
      bflush = _tr_tally(s, 0, s.window[s.strstart]);
      s.lookahead--;
      s.strstart++;
    }
    if (bflush) {
      flush_block_only(s, false);
      if (s.strm.avail_out === 0) {
        return BS_NEED_MORE;
      }
    }
  }
  s.insert = 0;
  if (flush === Z_FINISH$3) {
    flush_block_only(s, true);
    if (s.strm.avail_out === 0) {
      return BS_FINISH_STARTED;
    }
    return BS_FINISH_DONE;
  }
  if (s.sym_next) {
    flush_block_only(s, false);
    if (s.strm.avail_out === 0) {
      return BS_NEED_MORE;
    }
  }
  return BS_BLOCK_DONE;
};
var deflate_huff = (s, flush) => {
  let bflush;
  for (; ; ) {
    if (s.lookahead === 0) {
      fill_window(s);
      if (s.lookahead === 0) {
        if (flush === Z_NO_FLUSH$2) {
          return BS_NEED_MORE;
        }
        break;
      }
    }
    s.match_length = 0;
    bflush = _tr_tally(s, 0, s.window[s.strstart]);
    s.lookahead--;
    s.strstart++;
    if (bflush) {
      flush_block_only(s, false);
      if (s.strm.avail_out === 0) {
        return BS_NEED_MORE;
      }
    }
  }
  s.insert = 0;
  if (flush === Z_FINISH$3) {
    flush_block_only(s, true);
    if (s.strm.avail_out === 0) {
      return BS_FINISH_STARTED;
    }
    return BS_FINISH_DONE;
  }
  if (s.sym_next) {
    flush_block_only(s, false);
    if (s.strm.avail_out === 0) {
      return BS_NEED_MORE;
    }
  }
  return BS_BLOCK_DONE;
};
function Config(good_length, max_lazy, nice_length, max_chain, func) {
  this.good_length = good_length;
  this.max_lazy = max_lazy;
  this.nice_length = nice_length;
  this.max_chain = max_chain;
  this.func = func;
}
var configuration_table = [
  /*      good lazy nice chain */
  new Config(0, 0, 0, 0, deflate_stored),
  /* 0 store only */
  new Config(4, 4, 8, 4, deflate_fast),
  /* 1 max speed, no lazy matches */
  new Config(4, 5, 16, 8, deflate_fast),
  /* 2 */
  new Config(4, 6, 32, 32, deflate_fast),
  /* 3 */
  new Config(4, 4, 16, 16, deflate_slow),
  /* 4 lazy matches */
  new Config(8, 16, 32, 32, deflate_slow),
  /* 5 */
  new Config(8, 16, 128, 128, deflate_slow),
  /* 6 */
  new Config(8, 32, 128, 256, deflate_slow),
  /* 7 */
  new Config(32, 128, 258, 1024, deflate_slow),
  /* 8 */
  new Config(32, 258, 258, 4096, deflate_slow)
  /* 9 max compression */
];
var lm_init = (s) => {
  s.window_size = 2 * s.w_size;
  zero(s.head);
  s.max_lazy_match = configuration_table[s.level].max_lazy;
  s.good_match = configuration_table[s.level].good_length;
  s.nice_match = configuration_table[s.level].nice_length;
  s.max_chain_length = configuration_table[s.level].max_chain;
  s.strstart = 0;
  s.block_start = 0;
  s.lookahead = 0;
  s.insert = 0;
  s.match_length = s.prev_length = MIN_MATCH - 1;
  s.match_available = 0;
  s.ins_h = 0;
};
function DeflateState() {
  this.strm = null;
  this.status = 0;
  this.pending_buf = null;
  this.pending_buf_size = 0;
  this.pending_out = 0;
  this.pending = 0;
  this.wrap = 0;
  this.gzhead = null;
  this.gzindex = 0;
  this.method = Z_DEFLATED$2;
  this.last_flush = -1;
  this.w_size = 0;
  this.w_bits = 0;
  this.w_mask = 0;
  this.window = null;
  this.window_size = 0;
  this.prev = null;
  this.head = null;
  this.ins_h = 0;
  this.legacy_hash = 0;
  this.hash_size = 0;
  this.hash_bits = 0;
  this.hash_mask = 0;
  this.hash_shift = 0;
  this.block_start = 0;
  this.match_length = 0;
  this.prev_match = 0;
  this.match_available = 0;
  this.strstart = 0;
  this.match_start = 0;
  this.lookahead = 0;
  this.prev_length = 0;
  this.max_chain_length = 0;
  this.max_lazy_match = 0;
  this.level = 0;
  this.strategy = 0;
  this.good_match = 0;
  this.nice_match = 0;
  this.dyn_ltree = new Uint16Array(HEAP_SIZE * 2);
  this.dyn_dtree = new Uint16Array((2 * D_CODES + 1) * 2);
  this.bl_tree = new Uint16Array((2 * BL_CODES + 1) * 2);
  zero(this.dyn_ltree);
  zero(this.dyn_dtree);
  zero(this.bl_tree);
  this.l_desc = null;
  this.d_desc = null;
  this.bl_desc = null;
  this.bl_count = new Uint16Array(MAX_BITS + 1);
  this.heap = new Uint16Array(2 * L_CODES + 1);
  zero(this.heap);
  this.heap_len = 0;
  this.heap_max = 0;
  this.depth = new Uint16Array(2 * L_CODES + 1);
  zero(this.depth);
  this.sym_buf = 0;
  this.lit_bufsize = 0;
  this.sym_next = 0;
  this.sym_end = 0;
  this.opt_len = 0;
  this.static_len = 0;
  this.matches = 0;
  this.insert = 0;
  this.bi_buf = 0;
  this.bi_valid = 0;
}
var deflateStateCheck = (strm) => {
  if (!strm) {
    return 1;
  }
  const s = strm.state;
  if (!s || s.strm !== strm || s.status !== INIT_STATE && //#ifdef GZIP
  s.status !== GZIP_STATE && //#endif
  s.status !== EXTRA_STATE && s.status !== NAME_STATE && s.status !== COMMENT_STATE && s.status !== HCRC_STATE && s.status !== BUSY_STATE && s.status !== FINISH_STATE) {
    return 1;
  }
  return 0;
};
var deflateResetKeep = (strm) => {
  if (deflateStateCheck(strm)) {
    return err(strm, Z_STREAM_ERROR$2);
  }
  strm.total_in = strm.total_out = 0;
  strm.data_type = Z_UNKNOWN;
  const s = strm.state;
  s.pending = 0;
  s.pending_out = 0;
  if (s.wrap < 0) {
    s.wrap = -s.wrap;
  }
  s.status = //#ifdef GZIP
  s.wrap === 2 ? GZIP_STATE : (
    //#endif
    s.wrap ? INIT_STATE : BUSY_STATE
  );
  strm.adler = s.wrap === 2 ? 0 : 1;
  s.last_flush = -2;
  _tr_init(s);
  return Z_OK$3;
};
var deflateReset = (strm) => {
  const ret = deflateResetKeep(strm);
  if (ret === Z_OK$3) {
    lm_init(strm.state);
  }
  return ret;
};
var deflateSetHeader = (strm, head) => {
  if (deflateStateCheck(strm) || strm.state.wrap !== 2) {
    return Z_STREAM_ERROR$2;
  }
  strm.state.gzhead = head;
  return Z_OK$3;
};
var deflateInit2 = (strm, level, method, windowBits, memLevel, strategy, legacyHash) => {
  if (!strm) {
    return Z_STREAM_ERROR$2;
  }
  let wrap = 1;
  if (level === Z_DEFAULT_COMPRESSION$1) {
    level = 6;
  }
  if (windowBits < 0) {
    wrap = 0;
    windowBits = -windowBits;
  } else if (windowBits > 15) {
    wrap = 2;
    windowBits -= 16;
  }
  if (memLevel < 1 || memLevel > MAX_MEM_LEVEL || method !== Z_DEFLATED$2 || windowBits < 8 || windowBits > 15 || level < 0 || level > 9 || strategy < 0 || strategy > Z_FIXED || windowBits === 8 && wrap !== 1) {
    return err(strm, Z_STREAM_ERROR$2);
  }
  if (windowBits === 8) {
    windowBits = 9;
  }
  const s = new DeflateState();
  strm.state = s;
  s.strm = strm;
  s.status = INIT_STATE;
  s.wrap = wrap;
  s.gzhead = null;
  s.w_bits = windowBits;
  s.w_size = 1 << s.w_bits;
  s.w_mask = s.w_size - 1;
  s.legacy_hash = legacyHash ? 1 : 0;
  s.hash_bits = memLevel + 7;
  if (!s.legacy_hash && s.hash_bits < 15) {
    s.hash_bits = 15;
  }
  s.hash_size = 1 << s.hash_bits;
  s.hash_mask = s.hash_size - 1;
  s.hash_shift = ~~((s.hash_bits + MIN_MATCH - 1) / MIN_MATCH);
  s.window = new Uint8Array(s.w_size * 2);
  s.head = new Uint16Array(s.hash_size);
  s.prev = new Uint16Array(s.w_size);
  s.lit_bufsize = 1 << memLevel + 6;
  s.pending_buf_size = s.lit_bufsize * 4;
  s.pending_buf = new Uint8Array(s.pending_buf_size);
  s.sym_buf = s.lit_bufsize;
  s.sym_end = (s.lit_bufsize - 1) * 3;
  s.level = level;
  s.strategy = strategy;
  s.method = method;
  return deflateReset(strm);
};
var deflateInit = (strm, level) => {
  return deflateInit2(strm, level, Z_DEFLATED$2, MAX_WBITS$1, DEF_MEM_LEVEL, Z_DEFAULT_STRATEGY$1);
};
var deflate$2 = (strm, flush) => {
  if (deflateStateCheck(strm) || flush > Z_BLOCK$1 || flush < 0) {
    return strm ? err(strm, Z_STREAM_ERROR$2) : Z_STREAM_ERROR$2;
  }
  const s = strm.state;
  if (!strm.output || strm.avail_in !== 0 && !strm.input || s.status === FINISH_STATE && flush !== Z_FINISH$3) {
    return err(strm, strm.avail_out === 0 ? Z_BUF_ERROR$2 : Z_STREAM_ERROR$2);
  }
  const old_flush = s.last_flush;
  s.last_flush = flush;
  if (s.pending !== 0) {
    flush_pending(strm);
    if (strm.avail_out === 0) {
      s.last_flush = -1;
      return Z_OK$3;
    }
  } else if (strm.avail_in === 0 && rank(flush) <= rank(old_flush) && flush !== Z_FINISH$3) {
    return err(strm, Z_BUF_ERROR$2);
  }
  if (s.status === FINISH_STATE && strm.avail_in !== 0) {
    return err(strm, Z_BUF_ERROR$2);
  }
  if (s.status === INIT_STATE && s.wrap === 0) {
    s.status = BUSY_STATE;
  }
  if (s.status === INIT_STATE) {
    let header = Z_DEFLATED$2 + (s.w_bits - 8 << 4) << 8;
    let level_flags = -1;
    if (s.strategy >= Z_HUFFMAN_ONLY || s.level < 2) {
      level_flags = 0;
    } else if (s.level < 6) {
      level_flags = 1;
    } else if (s.level === 6) {
      level_flags = 2;
    } else {
      level_flags = 3;
    }
    header |= level_flags << 6;
    if (s.strstart !== 0) {
      header |= PRESET_DICT;
    }
    header += 31 - header % 31;
    putShortMSB(s, header);
    if (s.strstart !== 0) {
      putShortMSB(s, strm.adler >>> 16);
      putShortMSB(s, strm.adler & 65535);
    }
    strm.adler = 1;
    s.status = BUSY_STATE;
    flush_pending(strm);
    if (s.pending !== 0) {
      s.last_flush = -1;
      return Z_OK$3;
    }
  }
  if (s.status === GZIP_STATE) {
    strm.adler = 0;
    put_byte(s, 31);
    put_byte(s, 139);
    put_byte(s, 8);
    if (!s.gzhead) {
      put_byte(s, 0);
      put_byte(s, 0);
      put_byte(s, 0);
      put_byte(s, 0);
      put_byte(s, 0);
      put_byte(s, s.level === 9 ? 2 : s.strategy >= Z_HUFFMAN_ONLY || s.level < 2 ? 4 : 0);
      put_byte(s, OS_CODE);
      s.status = BUSY_STATE;
      flush_pending(strm);
      if (s.pending !== 0) {
        s.last_flush = -1;
        return Z_OK$3;
      }
    } else {
      put_byte(
        s,
        (s.gzhead.text ? 1 : 0) + (s.gzhead.hcrc ? 2 : 0) + (!s.gzhead.extra ? 0 : 4) + (!s.gzhead.name ? 0 : 8) + (!s.gzhead.comment ? 0 : 16)
      );
      put_byte(s, s.gzhead.time & 255);
      put_byte(s, s.gzhead.time >> 8 & 255);
      put_byte(s, s.gzhead.time >> 16 & 255);
      put_byte(s, s.gzhead.time >> 24 & 255);
      put_byte(s, s.level === 9 ? 2 : s.strategy >= Z_HUFFMAN_ONLY || s.level < 2 ? 4 : 0);
      put_byte(s, s.gzhead.os & 255);
      if (s.gzhead.extra && s.gzhead.extra.length) {
        put_byte(s, s.gzhead.extra.length & 255);
        put_byte(s, s.gzhead.extra.length >> 8 & 255);
      }
      if (s.gzhead.hcrc) {
        strm.adler = crc32_1(strm.adler, s.pending_buf, s.pending, 0);
      }
      s.gzindex = 0;
      s.status = EXTRA_STATE;
    }
  }
  if (s.status === EXTRA_STATE) {
    if (s.gzhead.extra) {
      let beg = s.pending;
      let left = (s.gzhead.extra.length & 65535) - s.gzindex;
      while (s.pending + left > s.pending_buf_size) {
        let copy = s.pending_buf_size - s.pending;
        s.pending_buf.set(s.gzhead.extra.subarray(s.gzindex, s.gzindex + copy), s.pending);
        s.pending = s.pending_buf_size;
        if (s.gzhead.hcrc && s.pending > beg) {
          strm.adler = crc32_1(strm.adler, s.pending_buf, s.pending - beg, beg);
        }
        s.gzindex += copy;
        flush_pending(strm);
        if (s.pending !== 0) {
          s.last_flush = -1;
          return Z_OK$3;
        }
        beg = 0;
        left -= copy;
      }
      let gzhead_extra = new Uint8Array(s.gzhead.extra);
      s.pending_buf.set(gzhead_extra.subarray(s.gzindex, s.gzindex + left), s.pending);
      s.pending += left;
      if (s.gzhead.hcrc && s.pending > beg) {
        strm.adler = crc32_1(strm.adler, s.pending_buf, s.pending - beg, beg);
      }
      s.gzindex = 0;
    }
    s.status = NAME_STATE;
  }
  if (s.status === NAME_STATE) {
    if (s.gzhead.name) {
      let beg = s.pending;
      let val;
      do {
        if (s.pending === s.pending_buf_size) {
          if (s.gzhead.hcrc && s.pending > beg) {
            strm.adler = crc32_1(strm.adler, s.pending_buf, s.pending - beg, beg);
          }
          flush_pending(strm);
          if (s.pending !== 0) {
            s.last_flush = -1;
            return Z_OK$3;
          }
          beg = 0;
        }
        if (s.gzindex < s.gzhead.name.length) {
          val = s.gzhead.name.charCodeAt(s.gzindex++) & 255;
        } else {
          val = 0;
        }
        put_byte(s, val);
      } while (val !== 0);
      if (s.gzhead.hcrc && s.pending > beg) {
        strm.adler = crc32_1(strm.adler, s.pending_buf, s.pending - beg, beg);
      }
      s.gzindex = 0;
    }
    s.status = COMMENT_STATE;
  }
  if (s.status === COMMENT_STATE) {
    if (s.gzhead.comment) {
      let beg = s.pending;
      let val;
      do {
        if (s.pending === s.pending_buf_size) {
          if (s.gzhead.hcrc && s.pending > beg) {
            strm.adler = crc32_1(strm.adler, s.pending_buf, s.pending - beg, beg);
          }
          flush_pending(strm);
          if (s.pending !== 0) {
            s.last_flush = -1;
            return Z_OK$3;
          }
          beg = 0;
        }
        if (s.gzindex < s.gzhead.comment.length) {
          val = s.gzhead.comment.charCodeAt(s.gzindex++) & 255;
        } else {
          val = 0;
        }
        put_byte(s, val);
      } while (val !== 0);
      if (s.gzhead.hcrc && s.pending > beg) {
        strm.adler = crc32_1(strm.adler, s.pending_buf, s.pending - beg, beg);
      }
    }
    s.status = HCRC_STATE;
  }
  if (s.status === HCRC_STATE) {
    if (s.gzhead.hcrc) {
      if (s.pending + 2 > s.pending_buf_size) {
        flush_pending(strm);
        if (s.pending !== 0) {
          s.last_flush = -1;
          return Z_OK$3;
        }
      }
      put_byte(s, strm.adler & 255);
      put_byte(s, strm.adler >> 8 & 255);
      strm.adler = 0;
    }
    s.status = BUSY_STATE;
    flush_pending(strm);
    if (s.pending !== 0) {
      s.last_flush = -1;
      return Z_OK$3;
    }
  }
  if (strm.avail_in !== 0 || s.lookahead !== 0 || flush !== Z_NO_FLUSH$2 && s.status !== FINISH_STATE) {
    let bstate = s.level === 0 ? deflate_stored(s, flush) : s.strategy === Z_HUFFMAN_ONLY ? deflate_huff(s, flush) : s.strategy === Z_RLE ? deflate_rle(s, flush) : configuration_table[s.level].func(s, flush);
    if (bstate === BS_FINISH_STARTED || bstate === BS_FINISH_DONE) {
      s.status = FINISH_STATE;
    }
    if (bstate === BS_NEED_MORE || bstate === BS_FINISH_STARTED) {
      if (strm.avail_out === 0) {
        s.last_flush = -1;
      }
      return Z_OK$3;
    }
    if (bstate === BS_BLOCK_DONE) {
      if (flush === Z_PARTIAL_FLUSH) {
        _tr_align(s);
      } else if (flush !== Z_BLOCK$1) {
        _tr_stored_block(s, 0, 0, false);
        if (flush === Z_FULL_FLUSH$1) {
          zero(s.head);
          if (s.lookahead === 0) {
            s.strstart = 0;
            s.block_start = 0;
            s.insert = 0;
          }
        }
      }
      flush_pending(strm);
      if (strm.avail_out === 0) {
        s.last_flush = -1;
        return Z_OK$3;
      }
    }
  }
  if (flush !== Z_FINISH$3) {
    return Z_OK$3;
  }
  if (s.wrap <= 0) {
    return Z_STREAM_END$3;
  }
  if (s.wrap === 2) {
    put_byte(s, strm.adler & 255);
    put_byte(s, strm.adler >> 8 & 255);
    put_byte(s, strm.adler >> 16 & 255);
    put_byte(s, strm.adler >> 24 & 255);
    put_byte(s, strm.total_in & 255);
    put_byte(s, strm.total_in >> 8 & 255);
    put_byte(s, strm.total_in >> 16 & 255);
    put_byte(s, strm.total_in >> 24 & 255);
  } else {
    putShortMSB(s, strm.adler >>> 16);
    putShortMSB(s, strm.adler & 65535);
  }
  flush_pending(strm);
  if (s.wrap > 0) {
    s.wrap = -s.wrap;
  }
  return s.pending !== 0 ? Z_OK$3 : Z_STREAM_END$3;
};
var deflateEnd = (strm) => {
  if (deflateStateCheck(strm)) {
    return Z_STREAM_ERROR$2;
  }
  const status = strm.state.status;
  strm.state = null;
  return status === BUSY_STATE ? err(strm, Z_DATA_ERROR$2) : Z_OK$3;
};
var deflateSetDictionary = (strm, dictionary) => {
  let dictLength = dictionary.length;
  if (deflateStateCheck(strm)) {
    return Z_STREAM_ERROR$2;
  }
  const s = strm.state;
  const wrap = s.wrap;
  if (wrap === 2 || wrap === 1 && s.status !== INIT_STATE || s.lookahead) {
    return Z_STREAM_ERROR$2;
  }
  if (wrap === 1) {
    strm.adler = adler32_1(strm.adler, dictionary, dictLength, 0);
  }
  s.wrap = 0;
  if (dictLength >= s.w_size) {
    if (wrap === 0) {
      zero(s.head);
      s.strstart = 0;
      s.block_start = 0;
      s.insert = 0;
    }
    let tmpDict = new Uint8Array(s.w_size);
    tmpDict.set(dictionary.subarray(dictLength - s.w_size, dictLength), 0);
    dictionary = tmpDict;
    dictLength = s.w_size;
  }
  const avail = strm.avail_in;
  const next = strm.next_in;
  const input = strm.input;
  strm.avail_in = dictLength;
  strm.next_in = 0;
  strm.input = dictionary;
  fill_window(s);
  while (s.lookahead >= MIN_MATCH) {
    let str = s.strstart;
    let n = s.lookahead - (MIN_MATCH - 1);
    do {
      INSERT_STRING(s, str);
      str++;
    } while (--n);
    s.strstart = str;
    s.lookahead = MIN_MATCH - 1;
    fill_window(s);
  }
  s.strstart += s.lookahead;
  s.block_start = s.strstart;
  s.insert = s.lookahead;
  s.lookahead = 0;
  s.match_length = s.prev_length = MIN_MATCH - 1;
  s.match_available = 0;
  strm.next_in = next;
  strm.input = input;
  strm.avail_in = avail;
  s.wrap = wrap;
  return Z_OK$3;
};
var deflateInit_1 = deflateInit;
var deflateInit2_1 = deflateInit2;
var deflateReset_1 = deflateReset;
var deflateResetKeep_1 = deflateResetKeep;
var deflateSetHeader_1 = deflateSetHeader;
var deflate_2$1 = deflate$2;
var deflateEnd_1 = deflateEnd;
var deflateSetDictionary_1 = deflateSetDictionary;
var deflateInfo = "pako deflate (from Nodeca project)";
var deflate_1$2 = {
  deflateInit: deflateInit_1,
  deflateInit2: deflateInit2_1,
  deflateReset: deflateReset_1,
  deflateResetKeep: deflateResetKeep_1,
  deflateSetHeader: deflateSetHeader_1,
  deflate: deflate_2$1,
  deflateEnd: deflateEnd_1,
  deflateSetDictionary: deflateSetDictionary_1,
  deflateInfo
};
var _has = (obj, key) => {
  return Object.prototype.hasOwnProperty.call(obj, key);
};
var assign = function(obj) {
  const sources = Array.prototype.slice.call(arguments, 1);
  while (sources.length) {
    const source = sources.shift();
    if (!source) {
      continue;
    }
    if (typeof source !== "object") {
      throw new TypeError(source + "must be non-object");
    }
    for (const p in source) {
      if (_has(source, p)) {
        obj[p] = source[p];
      }
    }
  }
  return obj;
};
var flattenChunks = (chunks) => {
  let len = 0;
  for (let i = 0, l = chunks.length; i < l; i++) {
    len += chunks[i].length;
  }
  const result = new Uint8Array(len);
  for (let i = 0, pos = 0, l = chunks.length; i < l; i++) {
    let chunk = chunks[i];
    result.set(chunk, pos);
    pos += chunk.length;
  }
  return result;
};
var common = {
  assign,
  flattenChunks
};
var STR_APPLY_UIA_OK = true;
try {
  String.fromCharCode.apply(null, new Uint8Array(1));
} catch (__) {
  STR_APPLY_UIA_OK = false;
}
var _utf8len = new Uint8Array(256);
for (let q = 0; q < 256; q++) {
  _utf8len[q] = q >= 252 ? 6 : q >= 248 ? 5 : q >= 240 ? 4 : q >= 224 ? 3 : q >= 192 ? 2 : 1;
}
_utf8len[254] = _utf8len[255] = 1;
var string2buf = (str) => {
  if (typeof TextEncoder === "function" && TextEncoder.prototype.encode) {
    return new TextEncoder().encode(str);
  }
  let buf, c, c2, m_pos, i, str_len = str.length, buf_len = 0;
  for (m_pos = 0; m_pos < str_len; m_pos++) {
    c = str.charCodeAt(m_pos);
    if ((c & 64512) === 55296 && m_pos + 1 < str_len) {
      c2 = str.charCodeAt(m_pos + 1);
      if ((c2 & 64512) === 56320) {
        c = 65536 + (c - 55296 << 10) + (c2 - 56320);
        m_pos++;
      }
    }
    buf_len += c < 128 ? 1 : c < 2048 ? 2 : c < 65536 ? 3 : 4;
  }
  buf = new Uint8Array(buf_len);
  for (i = 0, m_pos = 0; i < buf_len; m_pos++) {
    c = str.charCodeAt(m_pos);
    if ((c & 64512) === 55296 && m_pos + 1 < str_len) {
      c2 = str.charCodeAt(m_pos + 1);
      if ((c2 & 64512) === 56320) {
        c = 65536 + (c - 55296 << 10) + (c2 - 56320);
        m_pos++;
      }
    }
    if (c < 128) {
      buf[i++] = c;
    } else if (c < 2048) {
      buf[i++] = 192 | c >>> 6;
      buf[i++] = 128 | c & 63;
    } else if (c < 65536) {
      buf[i++] = 224 | c >>> 12;
      buf[i++] = 128 | c >>> 6 & 63;
      buf[i++] = 128 | c & 63;
    } else {
      buf[i++] = 240 | c >>> 18;
      buf[i++] = 128 | c >>> 12 & 63;
      buf[i++] = 128 | c >>> 6 & 63;
      buf[i++] = 128 | c & 63;
    }
  }
  return buf;
};
var buf2binstring = (buf, len) => {
  if (len < 65534) {
    if (buf.subarray && STR_APPLY_UIA_OK) {
      return String.fromCharCode.apply(null, buf.length === len ? buf : buf.subarray(0, len));
    }
  }
  let result = "";
  for (let i = 0; i < len; i++) {
    result += String.fromCharCode(buf[i]);
  }
  return result;
};
var buf2string = (buf, max) => {
  const len = max || buf.length;
  if (typeof TextDecoder === "function" && TextDecoder.prototype.decode) {
    return new TextDecoder().decode(buf.subarray(0, max));
  }
  let i, out;
  const utf16buf = new Array(len * 2);
  for (out = 0, i = 0; i < len; ) {
    let c = buf[i++];
    if (c < 128) {
      utf16buf[out++] = c;
      continue;
    }
    let c_len = _utf8len[c];
    if (c_len > 4) {
      utf16buf[out++] = 65533;
      i += c_len - 1;
      continue;
    }
    c &= c_len === 2 ? 31 : c_len === 3 ? 15 : 7;
    while (c_len > 1 && i < len) {
      c = c << 6 | buf[i++] & 63;
      c_len--;
    }
    if (c_len > 1) {
      utf16buf[out++] = 65533;
      continue;
    }
    if (c < 65536) {
      utf16buf[out++] = c;
    } else {
      c -= 65536;
      utf16buf[out++] = 55296 | c >> 10 & 1023;
      utf16buf[out++] = 56320 | c & 1023;
    }
  }
  return buf2binstring(utf16buf, out);
};
var utf8border = (buf, max) => {
  max = max || buf.length;
  if (max > buf.length) {
    max = buf.length;
  }
  let pos = max - 1;
  while (pos >= 0 && (buf[pos] & 192) === 128) {
    pos--;
  }
  if (pos < 0) {
    return max;
  }
  if (pos === 0) {
    return max;
  }
  return pos + _utf8len[buf[pos]] > max ? pos : max;
};
var strings = {
  string2buf,
  buf2string,
  utf8border
};
function ZStream() {
  this.input = null;
  this.next_in = 0;
  this.avail_in = 0;
  this.total_in = 0;
  this.output = null;
  this.next_out = 0;
  this.avail_out = 0;
  this.total_out = 0;
  this.msg = "";
  this.state = null;
  this.data_type = 2;
  this.adler = 0;
}
var zstream = ZStream;
var toString$1 = Object.prototype.toString;
var {
  Z_NO_FLUSH: Z_NO_FLUSH$1,
  Z_SYNC_FLUSH,
  Z_FULL_FLUSH,
  Z_FINISH: Z_FINISH$2,
  Z_OK: Z_OK$2,
  Z_STREAM_END: Z_STREAM_END$2,
  Z_DEFAULT_COMPRESSION,
  Z_DEFAULT_STRATEGY,
  Z_DEFLATED: Z_DEFLATED$1
} = constants$2;
var defaultOptions$1 = {
  level: Z_DEFAULT_COMPRESSION,
  method: Z_DEFLATED$1,
  chunkSize: 16384,
  windowBits: 15,
  memLevel: 8,
  strategy: Z_DEFAULT_STRATEGY,
  legacyHash: true
};
function Deflate$1(options) {
  this.options = common.assign({}, defaultOptions$1, options || {});
  let opt = this.options;
  if (opt.raw && opt.windowBits > 0) {
    opt.windowBits = -opt.windowBits;
  } else if (opt.gzip && opt.windowBits > 0 && opt.windowBits < 16) {
    opt.windowBits += 16;
  }
  this.err = 0;
  this.msg = "";
  this.ended = false;
  this.chunks = [];
  this.strm = new zstream();
  this.strm.avail_out = 0;
  let status = deflate_1$2.deflateInit2(
    this.strm,
    opt.level,
    opt.method,
    opt.windowBits,
    opt.memLevel,
    opt.strategy,
    opt.legacyHash
  );
  if (status !== Z_OK$2) {
    throw new Error(messages[status]);
  }
  if (opt.header) {
    deflate_1$2.deflateSetHeader(this.strm, opt.header);
  }
  if (opt.dictionary) {
    let dict;
    if (typeof opt.dictionary === "string") {
      dict = strings.string2buf(opt.dictionary);
    } else if (toString$1.call(opt.dictionary) === "[object ArrayBuffer]") {
      dict = new Uint8Array(opt.dictionary);
    } else {
      dict = opt.dictionary;
    }
    status = deflate_1$2.deflateSetDictionary(this.strm, dict);
    if (status !== Z_OK$2) {
      throw new Error(messages[status]);
    }
    this._dict_set = true;
  }
}
Deflate$1.prototype.push = function(data, flush_mode) {
  const strm = this.strm;
  const chunkSize = this.options.chunkSize;
  let status, _flush_mode;
  if (this.ended) {
    return false;
  }
  if (flush_mode === ~~flush_mode) _flush_mode = flush_mode;
  else _flush_mode = flush_mode === true ? Z_FINISH$2 : Z_NO_FLUSH$1;
  if (typeof data === "string") {
    strm.input = strings.string2buf(data);
  } else if (toString$1.call(data) === "[object ArrayBuffer]") {
    strm.input = new Uint8Array(data);
  } else {
    strm.input = data;
  }
  strm.next_in = 0;
  strm.avail_in = strm.input.length;
  for (; ; ) {
    if (strm.avail_out === 0) {
      strm.output = new Uint8Array(chunkSize);
      strm.next_out = 0;
      strm.avail_out = chunkSize;
    }
    if ((_flush_mode === Z_SYNC_FLUSH || _flush_mode === Z_FULL_FLUSH) && strm.avail_out <= 6) {
      this.onData(strm.output.subarray(0, strm.next_out));
      strm.avail_out = 0;
      continue;
    }
    status = deflate_1$2.deflate(strm, _flush_mode);
    if (status === Z_STREAM_END$2) {
      if (strm.next_out > 0) {
        this.onData(strm.output.subarray(0, strm.next_out));
      }
      status = deflate_1$2.deflateEnd(this.strm);
      this.onEnd(status);
      this.ended = true;
      return status === Z_OK$2;
    }
    if (strm.avail_out === 0) {
      this.onData(strm.output);
      continue;
    }
    if (_flush_mode > 0 && strm.next_out > 0) {
      this.onData(strm.output.subarray(0, strm.next_out));
      strm.avail_out = 0;
      continue;
    }
    if (strm.avail_in === 0) break;
  }
  return true;
};
Deflate$1.prototype.onData = function(chunk) {
  this.chunks.push(chunk);
};
Deflate$1.prototype.onEnd = function(status) {
  if (status === Z_OK$2) {
    this.result = common.flattenChunks(this.chunks);
  }
  this.chunks = [];
  this.err = status;
  this.msg = this.strm.msg;
};
function deflate$1(input, options) {
  const deflator = new Deflate$1(options);
  deflator.push(input, true);
  if (deflator.err) {
    throw deflator.msg || messages[deflator.err];
  }
  return deflator.result;
}
function deflateRaw$1(input, options) {
  options = options || {};
  options.raw = true;
  return deflate$1(input, options);
}
function gzip$1(input, options) {
  options = options || {};
  options.gzip = true;
  return deflate$1(input, options);
}
var Deflate_1$1 = Deflate$1;
var deflate_2 = deflate$1;
var deflateRaw_1$1 = deflateRaw$1;
var gzip_1$1 = gzip$1;
var constants$1 = constants$2;
var deflate_1$1 = {
  Deflate: Deflate_1$1,
  deflate: deflate_2,
  deflateRaw: deflateRaw_1$1,
  gzip: gzip_1$1,
  constants: constants$1
};
var BAD$1 = 16209;
var TYPE$1 = 16191;
var inffast = function inflate_fast(strm, start) {
  let _in;
  let last;
  let _out;
  let beg;
  let end;
  let dmax;
  let wsize;
  let whave;
  let wnext;
  let s_window;
  let hold;
  let bits;
  let lcode;
  let dcode;
  let lmask;
  let dmask;
  let here;
  let op;
  let len;
  let dist;
  let from;
  let from_source;
  let input, output;
  const state = strm.state;
  _in = strm.next_in;
  input = strm.input;
  last = _in + (strm.avail_in - 5);
  _out = strm.next_out;
  output = strm.output;
  beg = _out - (start - strm.avail_out);
  end = _out + (strm.avail_out - 257);
  dmax = state.dmax;
  wsize = state.wsize;
  whave = state.whave;
  wnext = state.wnext;
  s_window = state.window;
  hold = state.hold;
  bits = state.bits;
  lcode = state.lencode;
  dcode = state.distcode;
  lmask = (1 << state.lenbits) - 1;
  dmask = (1 << state.distbits) - 1;
  top:
    do {
      if (bits < 15) {
        hold += input[_in++] << bits;
        bits += 8;
        hold += input[_in++] << bits;
        bits += 8;
      }
      here = lcode[hold & lmask];
      dolen:
        for (; ; ) {
          op = here >>> 24;
          hold >>>= op;
          bits -= op;
          op = here >>> 16 & 255;
          if (op === 0) {
            output[_out++] = here & 65535;
          } else if (op & 16) {
            len = here & 65535;
            op &= 15;
            if (op) {
              if (bits < op) {
                hold += input[_in++] << bits;
                bits += 8;
              }
              len += hold & (1 << op) - 1;
              hold >>>= op;
              bits -= op;
            }
            if (bits < 15) {
              hold += input[_in++] << bits;
              bits += 8;
              hold += input[_in++] << bits;
              bits += 8;
            }
            here = dcode[hold & dmask];
            dodist:
              for (; ; ) {
                op = here >>> 24;
                hold >>>= op;
                bits -= op;
                op = here >>> 16 & 255;
                if (op & 16) {
                  dist = here & 65535;
                  op &= 15;
                  if (bits < op) {
                    hold += input[_in++] << bits;
                    bits += 8;
                    if (bits < op) {
                      hold += input[_in++] << bits;
                      bits += 8;
                    }
                  }
                  dist += hold & (1 << op) - 1;
                  if (dist > dmax) {
                    strm.msg = "invalid distance too far back";
                    state.mode = BAD$1;
                    break top;
                  }
                  hold >>>= op;
                  bits -= op;
                  op = _out - beg;
                  if (dist > op) {
                    op = dist - op;
                    if (op > whave) {
                      if (state.sane) {
                        strm.msg = "invalid distance too far back";
                        state.mode = BAD$1;
                        break top;
                      }
                    }
                    from = 0;
                    from_source = s_window;
                    if (wnext === 0) {
                      from += wsize - op;
                      if (op < len) {
                        len -= op;
                        do {
                          output[_out++] = s_window[from++];
                        } while (--op);
                        from = _out - dist;
                        from_source = output;
                      }
                    } else if (wnext < op) {
                      from += wsize + wnext - op;
                      op -= wnext;
                      if (op < len) {
                        len -= op;
                        do {
                          output[_out++] = s_window[from++];
                        } while (--op);
                        from = 0;
                        if (wnext < len) {
                          op = wnext;
                          len -= op;
                          do {
                            output[_out++] = s_window[from++];
                          } while (--op);
                          from = _out - dist;
                          from_source = output;
                        }
                      }
                    } else {
                      from += wnext - op;
                      if (op < len) {
                        len -= op;
                        do {
                          output[_out++] = s_window[from++];
                        } while (--op);
                        from = _out - dist;
                        from_source = output;
                      }
                    }
                    while (len > 2) {
                      output[_out++] = from_source[from++];
                      output[_out++] = from_source[from++];
                      output[_out++] = from_source[from++];
                      len -= 3;
                    }
                    if (len) {
                      output[_out++] = from_source[from++];
                      if (len > 1) {
                        output[_out++] = from_source[from++];
                      }
                    }
                  } else {
                    from = _out - dist;
                    do {
                      output[_out++] = output[from++];
                      output[_out++] = output[from++];
                      output[_out++] = output[from++];
                      len -= 3;
                    } while (len > 2);
                    if (len) {
                      output[_out++] = output[from++];
                      if (len > 1) {
                        output[_out++] = output[from++];
                      }
                    }
                  }
                } else if ((op & 64) === 0) {
                  here = dcode[(here & 65535) + (hold & (1 << op) - 1)];
                  continue dodist;
                } else {
                  strm.msg = "invalid distance code";
                  state.mode = BAD$1;
                  break top;
                }
                break;
              }
          } else if ((op & 64) === 0) {
            here = lcode[(here & 65535) + (hold & (1 << op) - 1)];
            continue dolen;
          } else if (op & 32) {
            state.mode = TYPE$1;
            break top;
          } else {
            strm.msg = "invalid literal/length code";
            state.mode = BAD$1;
            break top;
          }
          break;
        }
    } while (_in < last && _out < end);
  len = bits >> 3;
  _in -= len;
  bits -= len << 3;
  hold &= (1 << bits) - 1;
  strm.next_in = _in;
  strm.next_out = _out;
  strm.avail_in = _in < last ? 5 + (last - _in) : 5 - (_in - last);
  strm.avail_out = _out < end ? 257 + (end - _out) : 257 - (_out - end);
  state.hold = hold;
  state.bits = bits;
  return;
};
var MAXBITS = 15;
var ENOUGH_LENS$1 = 852;
var ENOUGH_DISTS$1 = 592;
var CODES$1 = 0;
var LENS$1 = 1;
var DISTS$1 = 2;
var lbase = new Uint16Array([
  /* Length codes 257..285 base */
  3,
  4,
  5,
  6,
  7,
  8,
  9,
  10,
  11,
  13,
  15,
  17,
  19,
  23,
  27,
  31,
  35,
  43,
  51,
  59,
  67,
  83,
  99,
  115,
  131,
  163,
  195,
  227,
  258,
  0,
  0
]);
var lext = new Uint8Array([
  /* Length codes 257..285 extra */
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  17,
  17,
  17,
  17,
  18,
  18,
  18,
  18,
  19,
  19,
  19,
  19,
  20,
  20,
  20,
  20,
  21,
  21,
  21,
  21,
  16,
  199,
  75
]);
var dbase = new Uint16Array([
  /* Distance codes 0..29 base */
  1,
  2,
  3,
  4,
  5,
  7,
  9,
  13,
  17,
  25,
  33,
  49,
  65,
  97,
  129,
  193,
  257,
  385,
  513,
  769,
  1025,
  1537,
  2049,
  3073,
  4097,
  6145,
  8193,
  12289,
  16385,
  24577,
  0,
  0
]);
var dext = new Uint8Array([
  /* Distance codes 0..29 extra */
  16,
  16,
  16,
  16,
  17,
  17,
  18,
  18,
  19,
  19,
  20,
  20,
  21,
  21,
  22,
  22,
  23,
  23,
  24,
  24,
  25,
  25,
  26,
  26,
  27,
  27,
  28,
  28,
  29,
  29,
  64,
  64
]);
var inflate_table = (type, lens, lens_index, codes, table, table_index, work, opts) => {
  const bits = opts.bits;
  let len = 0;
  let sym = 0;
  let min = 0, max = 0;
  let root = 0;
  let curr = 0;
  let drop = 0;
  let left = 0;
  let used = 0;
  let huff = 0;
  let incr;
  let fill;
  let low;
  let mask;
  let next;
  let base = null;
  let match;
  const count = new Uint16Array(MAXBITS + 1);
  const offs = new Uint16Array(MAXBITS + 1);
  let extra = null;
  let here_bits, here_op, here_val;
  for (len = 0; len <= MAXBITS; len++) {
    count[len] = 0;
  }
  for (sym = 0; sym < codes; sym++) {
    count[lens[lens_index + sym]]++;
  }
  root = bits;
  for (max = MAXBITS; max >= 1; max--) {
    if (count[max] !== 0) {
      break;
    }
  }
  if (root > max) {
    root = max;
  }
  if (max === 0) {
    table[table_index++] = 1 << 24 | 64 << 16 | 0;
    table[table_index++] = 1 << 24 | 64 << 16 | 0;
    opts.bits = 1;
    return 0;
  }
  for (min = 1; min < max; min++) {
    if (count[min] !== 0) {
      break;
    }
  }
  if (root < min) {
    root = min;
  }
  left = 1;
  for (len = 1; len <= MAXBITS; len++) {
    left <<= 1;
    left -= count[len];
    if (left < 0) {
      return -1;
    }
  }
  if (left > 0 && (type === CODES$1 || max !== 1)) {
    return -1;
  }
  offs[1] = 0;
  for (len = 1; len < MAXBITS; len++) {
    offs[len + 1] = offs[len] + count[len];
  }
  for (sym = 0; sym < codes; sym++) {
    if (lens[lens_index + sym] !== 0) {
      work[offs[lens[lens_index + sym]]++] = sym;
    }
  }
  if (type === CODES$1) {
    base = extra = work;
    match = 20;
  } else if (type === LENS$1) {
    base = lbase;
    extra = lext;
    match = 257;
  } else {
    base = dbase;
    extra = dext;
    match = 0;
  }
  huff = 0;
  sym = 0;
  len = min;
  next = table_index;
  curr = root;
  drop = 0;
  low = -1;
  used = 1 << root;
  mask = used - 1;
  if (type === LENS$1 && used > ENOUGH_LENS$1 || type === DISTS$1 && used > ENOUGH_DISTS$1) {
    return 1;
  }
  for (; ; ) {
    here_bits = len - drop;
    if (work[sym] + 1 < match) {
      here_op = 0;
      here_val = work[sym];
    } else if (work[sym] >= match) {
      here_op = extra[work[sym] - match];
      here_val = base[work[sym] - match];
    } else {
      here_op = 32 + 64;
      here_val = 0;
    }
    incr = 1 << len - drop;
    fill = 1 << curr;
    min = fill;
    do {
      fill -= incr;
      table[next + (huff >> drop) + fill] = here_bits << 24 | here_op << 16 | here_val | 0;
    } while (fill !== 0);
    incr = 1 << len - 1;
    while (huff & incr) {
      incr >>= 1;
    }
    if (incr !== 0) {
      huff &= incr - 1;
      huff += incr;
    } else {
      huff = 0;
    }
    sym++;
    if (--count[len] === 0) {
      if (len === max) {
        break;
      }
      len = lens[lens_index + work[sym]];
    }
    if (len > root && (huff & mask) !== low) {
      if (drop === 0) {
        drop = root;
      }
      next += min;
      curr = len - drop;
      left = 1 << curr;
      while (curr + drop < max) {
        left -= count[curr + drop];
        if (left <= 0) {
          break;
        }
        curr++;
        left <<= 1;
      }
      used += 1 << curr;
      if (type === LENS$1 && used > ENOUGH_LENS$1 || type === DISTS$1 && used > ENOUGH_DISTS$1) {
        return 1;
      }
      low = huff & mask;
      table[low] = root << 24 | curr << 16 | next - table_index | 0;
    }
  }
  if (huff !== 0) {
    table[next + huff] = len - drop << 24 | 64 << 16 | 0;
  }
  opts.bits = root;
  return 0;
};
var inftrees = inflate_table;
var CODES = 0;
var LENS = 1;
var DISTS = 2;
var {
  Z_FINISH: Z_FINISH$1,
  Z_BLOCK,
  Z_TREES,
  Z_OK: Z_OK$1,
  Z_STREAM_END: Z_STREAM_END$1,
  Z_NEED_DICT: Z_NEED_DICT$1,
  Z_STREAM_ERROR: Z_STREAM_ERROR$1,
  Z_DATA_ERROR: Z_DATA_ERROR$1,
  Z_MEM_ERROR: Z_MEM_ERROR$1,
  Z_BUF_ERROR: Z_BUF_ERROR$1,
  Z_DEFLATED
} = constants$2;
var HEAD = 16180;
var FLAGS = 16181;
var TIME = 16182;
var OS = 16183;
var EXLEN = 16184;
var EXTRA = 16185;
var NAME = 16186;
var COMMENT = 16187;
var HCRC = 16188;
var DICTID = 16189;
var DICT = 16190;
var TYPE = 16191;
var TYPEDO = 16192;
var STORED = 16193;
var COPY_ = 16194;
var COPY = 16195;
var TABLE = 16196;
var LENLENS = 16197;
var CODELENS = 16198;
var LEN_ = 16199;
var LEN = 16200;
var LENEXT = 16201;
var DIST = 16202;
var DISTEXT = 16203;
var MATCH = 16204;
var LIT = 16205;
var CHECK = 16206;
var LENGTH = 16207;
var DONE = 16208;
var BAD = 16209;
var MEM = 16210;
var SYNC = 16211;
var ENOUGH_LENS = 852;
var ENOUGH_DISTS = 592;
var MAX_WBITS = 15;
var DEF_WBITS = MAX_WBITS;
var zswap32 = (q) => {
  return (q >>> 24 & 255) + (q >>> 8 & 65280) + ((q & 65280) << 8) + ((q & 255) << 24);
};
function InflateState() {
  this.strm = null;
  this.mode = 0;
  this.last = false;
  this.wrap = 0;
  this.havedict = false;
  this.flags = 0;
  this.dmax = 0;
  this.check = 0;
  this.total = 0;
  this.head = null;
  this.wbits = 0;
  this.wsize = 0;
  this.whave = 0;
  this.wnext = 0;
  this.window = null;
  this.hold = 0;
  this.bits = 0;
  this.length = 0;
  this.offset = 0;
  this.extra = 0;
  this.lencode = null;
  this.distcode = null;
  this.lenbits = 0;
  this.distbits = 0;
  this.ncode = 0;
  this.nlen = 0;
  this.ndist = 0;
  this.have = 0;
  this.next = null;
  this.lens = new Uint16Array(320);
  this.work = new Uint16Array(288);
  this.lendyn = null;
  this.distdyn = null;
  this.sane = 0;
  this.back = 0;
  this.was = 0;
}
var inflateStateCheck = (strm) => {
  if (!strm) {
    return 1;
  }
  const state = strm.state;
  if (!state || state.strm !== strm || state.mode < HEAD || state.mode > SYNC) {
    return 1;
  }
  return 0;
};
var inflateResetKeep = (strm) => {
  if (inflateStateCheck(strm)) {
    return Z_STREAM_ERROR$1;
  }
  const state = strm.state;
  strm.total_in = strm.total_out = state.total = 0;
  strm.msg = "";
  if (state.wrap) {
    strm.adler = state.wrap & 1;
  }
  state.mode = HEAD;
  state.last = 0;
  state.havedict = 0;
  state.flags = -1;
  state.dmax = 32768;
  state.head = null;
  state.hold = 0;
  state.bits = 0;
  state.lencode = state.lendyn = new Int32Array(ENOUGH_LENS);
  state.distcode = state.distdyn = new Int32Array(ENOUGH_DISTS);
  state.sane = 1;
  state.back = -1;
  return Z_OK$1;
};
var inflateReset = (strm) => {
  if (inflateStateCheck(strm)) {
    return Z_STREAM_ERROR$1;
  }
  const state = strm.state;
  state.wsize = 0;
  state.whave = 0;
  state.wnext = 0;
  return inflateResetKeep(strm);
};
var inflateReset2 = (strm, windowBits) => {
  let wrap;
  if (inflateStateCheck(strm)) {
    return Z_STREAM_ERROR$1;
  }
  const state = strm.state;
  if (windowBits < 0) {
    wrap = 0;
    windowBits = -windowBits;
  } else {
    wrap = (windowBits >> 4) + 5;
    if (windowBits < 48) {
      windowBits &= 15;
    }
  }
  if (windowBits && (windowBits < 8 || windowBits > 15)) {
    return Z_STREAM_ERROR$1;
  }
  if (state.window !== null && state.wbits !== windowBits) {
    state.window = null;
  }
  state.wrap = wrap;
  state.wbits = windowBits;
  return inflateReset(strm);
};
var inflateInit2 = (strm, windowBits) => {
  if (!strm) {
    return Z_STREAM_ERROR$1;
  }
  const state = new InflateState();
  strm.state = state;
  state.strm = strm;
  state.window = null;
  state.mode = HEAD;
  const ret = inflateReset2(strm, windowBits);
  if (ret !== Z_OK$1) {
    strm.state = null;
  }
  return ret;
};
var inflateInit = (strm) => {
  return inflateInit2(strm, DEF_WBITS);
};
var virgin = true;
var lenfix;
var distfix;
var fixedtables = (state) => {
  if (virgin) {
    lenfix = new Int32Array(512);
    distfix = new Int32Array(32);
    let sym = 0;
    while (sym < 144) {
      state.lens[sym++] = 8;
    }
    while (sym < 256) {
      state.lens[sym++] = 9;
    }
    while (sym < 280) {
      state.lens[sym++] = 7;
    }
    while (sym < 288) {
      state.lens[sym++] = 8;
    }
    inftrees(LENS, state.lens, 0, 288, lenfix, 0, state.work, { bits: 9 });
    sym = 0;
    while (sym < 32) {
      state.lens[sym++] = 5;
    }
    inftrees(DISTS, state.lens, 0, 32, distfix, 0, state.work, { bits: 5 });
    virgin = false;
  }
  state.lencode = lenfix;
  state.lenbits = 9;
  state.distcode = distfix;
  state.distbits = 5;
};
var updatewindow = (strm, src, end, copy) => {
  let dist;
  const state = strm.state;
  if (state.window === null) {
    state.window = new Uint8Array(1 << state.wbits);
  }
  if (state.wsize === 0) {
    state.wsize = 1 << state.wbits;
    state.wnext = 0;
    state.whave = 0;
  }
  if (copy >= state.wsize) {
    state.window.set(src.subarray(end - state.wsize, end), 0);
    state.wnext = 0;
    state.whave = state.wsize;
  } else {
    dist = state.wsize - state.wnext;
    if (dist > copy) {
      dist = copy;
    }
    state.window.set(src.subarray(end - copy, end - copy + dist), state.wnext);
    copy -= dist;
    if (copy) {
      state.window.set(src.subarray(end - copy, end), 0);
      state.wnext = copy;
      state.whave = state.wsize;
    } else {
      state.wnext += dist;
      if (state.wnext === state.wsize) {
        state.wnext = 0;
      }
      if (state.whave < state.wsize) {
        state.whave += dist;
      }
    }
  }
  return 0;
};
var inflate$2 = (strm, flush) => {
  let state;
  let input, output;
  let next;
  let put;
  let have, left;
  let hold;
  let bits;
  let _in, _out;
  let copy;
  let from;
  let from_source;
  let here = 0;
  let here_bits, here_op, here_val;
  let last_bits, last_op, last_val;
  let len;
  let ret;
  const hbuf = new Uint8Array(4);
  let opts;
  let n;
  const order = (
    /* permutation of code lengths */
    new Uint8Array([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15])
  );
  if (inflateStateCheck(strm) || !strm.output || !strm.input && strm.avail_in !== 0) {
    return Z_STREAM_ERROR$1;
  }
  state = strm.state;
  if (state.mode === TYPE) {
    state.mode = TYPEDO;
  }
  put = strm.next_out;
  output = strm.output;
  left = strm.avail_out;
  next = strm.next_in;
  input = strm.input;
  have = strm.avail_in;
  hold = state.hold;
  bits = state.bits;
  _in = have;
  _out = left;
  ret = Z_OK$1;
  inf_leave:
    for (; ; ) {
      switch (state.mode) {
        case HEAD:
          if (state.wrap === 0) {
            state.mode = TYPEDO;
            break;
          }
          while (bits < 16) {
            if (have === 0) {
              break inf_leave;
            }
            have--;
            hold += input[next++] << bits;
            bits += 8;
          }
          if (state.wrap & 2 && hold === 35615) {
            if (state.wbits === 0) {
              state.wbits = 15;
            }
            state.check = 0;
            hbuf[0] = hold & 255;
            hbuf[1] = hold >>> 8 & 255;
            state.check = crc32_1(state.check, hbuf, 2, 0);
            hold = 0;
            bits = 0;
            state.mode = FLAGS;
            break;
          }
          if (state.head) {
            state.head.done = false;
          }
          if (!(state.wrap & 1) || /* check if zlib header allowed */
          (((hold & 255) << 8) + (hold >> 8)) % 31) {
            strm.msg = "incorrect header check";
            state.mode = BAD;
            break;
          }
          if ((hold & 15) !== Z_DEFLATED) {
            strm.msg = "unknown compression method";
            state.mode = BAD;
            break;
          }
          hold >>>= 4;
          bits -= 4;
          len = (hold & 15) + 8;
          if (state.wbits === 0) {
            state.wbits = len;
          }
          if (len > 15 || len > state.wbits) {
            strm.msg = "invalid window size";
            state.mode = BAD;
            break;
          }
          state.dmax = 1 << state.wbits;
          state.flags = 0;
          strm.adler = state.check = 1;
          state.mode = hold & 512 ? DICTID : TYPE;
          hold = 0;
          bits = 0;
          break;
        case FLAGS:
          while (bits < 16) {
            if (have === 0) {
              break inf_leave;
            }
            have--;
            hold += input[next++] << bits;
            bits += 8;
          }
          state.flags = hold;
          if ((state.flags & 255) !== Z_DEFLATED) {
            strm.msg = "unknown compression method";
            state.mode = BAD;
            break;
          }
          if (state.flags & 57344) {
            strm.msg = "unknown header flags set";
            state.mode = BAD;
            break;
          }
          if (state.head) {
            state.head.text = hold >> 8 & 1;
          }
          if (state.flags & 512 && state.wrap & 4) {
            hbuf[0] = hold & 255;
            hbuf[1] = hold >>> 8 & 255;
            state.check = crc32_1(state.check, hbuf, 2, 0);
          }
          hold = 0;
          bits = 0;
          state.mode = TIME;
        /* falls through */
        case TIME:
          while (bits < 32) {
            if (have === 0) {
              break inf_leave;
            }
            have--;
            hold += input[next++] << bits;
            bits += 8;
          }
          if (state.head) {
            state.head.time = hold;
          }
          if (state.flags & 512 && state.wrap & 4) {
            hbuf[0] = hold & 255;
            hbuf[1] = hold >>> 8 & 255;
            hbuf[2] = hold >>> 16 & 255;
            hbuf[3] = hold >>> 24 & 255;
            state.check = crc32_1(state.check, hbuf, 4, 0);
          }
          hold = 0;
          bits = 0;
          state.mode = OS;
        /* falls through */
        case OS:
          while (bits < 16) {
            if (have === 0) {
              break inf_leave;
            }
            have--;
            hold += input[next++] << bits;
            bits += 8;
          }
          if (state.head) {
            state.head.xflags = hold & 255;
            state.head.os = hold >> 8;
          }
          if (state.flags & 512 && state.wrap & 4) {
            hbuf[0] = hold & 255;
            hbuf[1] = hold >>> 8 & 255;
            state.check = crc32_1(state.check, hbuf, 2, 0);
          }
          hold = 0;
          bits = 0;
          state.mode = EXLEN;
        /* falls through */
        case EXLEN:
          if (state.flags & 1024) {
            while (bits < 16) {
              if (have === 0) {
                break inf_leave;
              }
              have--;
              hold += input[next++] << bits;
              bits += 8;
            }
            state.length = hold;
            if (state.head) {
              state.head.extra_len = hold;
            }
            if (state.flags & 512 && state.wrap & 4) {
              hbuf[0] = hold & 255;
              hbuf[1] = hold >>> 8 & 255;
              state.check = crc32_1(state.check, hbuf, 2, 0);
            }
            hold = 0;
            bits = 0;
          } else if (state.head) {
            state.head.extra = null;
          }
          state.mode = EXTRA;
        /* falls through */
        case EXTRA:
          if (state.flags & 1024) {
            copy = state.length;
            if (copy > have) {
              copy = have;
            }
            if (copy) {
              if (state.head) {
                len = state.head.extra_len - state.length;
                if (!state.head.extra) {
                  state.head.extra = new Uint8Array(state.head.extra_len);
                }
                state.head.extra.set(
                  input.subarray(
                    next,
                    // extra field is limited to 65536 bytes
                    // - no need for additional size check
                    next + copy
                  ),
                  /*len + copy > state.head.extra_max - len ? state.head.extra_max : copy,*/
                  len
                );
              }
              if (state.flags & 512 && state.wrap & 4) {
                state.check = crc32_1(state.check, input, copy, next);
              }
              have -= copy;
              next += copy;
              state.length -= copy;
            }
            if (state.length) {
              break inf_leave;
            }
          }
          state.length = 0;
          state.mode = NAME;
        /* falls through */
        case NAME:
          if (state.flags & 2048) {
            if (have === 0) {
              break inf_leave;
            }
            copy = 0;
            do {
              len = input[next + copy++];
              if (state.head && len && state.length < 65536) {
                state.head.name += String.fromCharCode(len);
              }
            } while (len && copy < have);
            if (state.flags & 512 && state.wrap & 4) {
              state.check = crc32_1(state.check, input, copy, next);
            }
            have -= copy;
            next += copy;
            if (len) {
              break inf_leave;
            }
          } else if (state.head) {
            state.head.name = null;
          }
          state.length = 0;
          state.mode = COMMENT;
        /* falls through */
        case COMMENT:
          if (state.flags & 4096) {
            if (have === 0) {
              break inf_leave;
            }
            copy = 0;
            do {
              len = input[next + copy++];
              if (state.head && len && state.length < 65536) {
                state.head.comment += String.fromCharCode(len);
              }
            } while (len && copy < have);
            if (state.flags & 512 && state.wrap & 4) {
              state.check = crc32_1(state.check, input, copy, next);
            }
            have -= copy;
            next += copy;
            if (len) {
              break inf_leave;
            }
          } else if (state.head) {
            state.head.comment = null;
          }
          state.mode = HCRC;
        /* falls through */
        case HCRC:
          if (state.flags & 512) {
            while (bits < 16) {
              if (have === 0) {
                break inf_leave;
              }
              have--;
              hold += input[next++] << bits;
              bits += 8;
            }
            if (state.wrap & 4 && hold !== (state.check & 65535)) {
              strm.msg = "header crc mismatch";
              state.mode = BAD;
              break;
            }
            hold = 0;
            bits = 0;
          }
          if (state.head) {
            state.head.hcrc = state.flags >> 9 & 1;
            state.head.done = true;
          }
          strm.adler = state.check = 0;
          state.mode = TYPE;
          break;
        case DICTID:
          while (bits < 32) {
            if (have === 0) {
              break inf_leave;
            }
            have--;
            hold += input[next++] << bits;
            bits += 8;
          }
          strm.adler = state.check = zswap32(hold);
          hold = 0;
          bits = 0;
          state.mode = DICT;
        /* falls through */
        case DICT:
          if (state.havedict === 0) {
            strm.next_out = put;
            strm.avail_out = left;
            strm.next_in = next;
            strm.avail_in = have;
            state.hold = hold;
            state.bits = bits;
            return Z_NEED_DICT$1;
          }
          strm.adler = state.check = 1;
          state.mode = TYPE;
        /* falls through */
        case TYPE:
          if (flush === Z_BLOCK || flush === Z_TREES) {
            break inf_leave;
          }
        /* falls through */
        case TYPEDO:
          if (state.last) {
            hold >>>= bits & 7;
            bits -= bits & 7;
            state.mode = CHECK;
            break;
          }
          while (bits < 3) {
            if (have === 0) {
              break inf_leave;
            }
            have--;
            hold += input[next++] << bits;
            bits += 8;
          }
          state.last = hold & 1;
          hold >>>= 1;
          bits -= 1;
          switch (hold & 3) {
            case 0:
              state.mode = STORED;
              break;
            case 1:
              fixedtables(state);
              state.mode = LEN_;
              if (flush === Z_TREES) {
                hold >>>= 2;
                bits -= 2;
                break inf_leave;
              }
              break;
            case 2:
              state.mode = TABLE;
              break;
            case 3:
              strm.msg = "invalid block type";
              state.mode = BAD;
          }
          hold >>>= 2;
          bits -= 2;
          break;
        case STORED:
          hold >>>= bits & 7;
          bits -= bits & 7;
          while (bits < 32) {
            if (have === 0) {
              break inf_leave;
            }
            have--;
            hold += input[next++] << bits;
            bits += 8;
          }
          if ((hold & 65535) !== (hold >>> 16 ^ 65535)) {
            strm.msg = "invalid stored block lengths";
            state.mode = BAD;
            break;
          }
          state.length = hold & 65535;
          hold = 0;
          bits = 0;
          state.mode = COPY_;
          if (flush === Z_TREES) {
            break inf_leave;
          }
        /* falls through */
        case COPY_:
          state.mode = COPY;
        /* falls through */
        case COPY:
          copy = state.length;
          if (copy) {
            if (copy > have) {
              copy = have;
            }
            if (copy > left) {
              copy = left;
            }
            if (copy === 0) {
              break inf_leave;
            }
            output.set(input.subarray(next, next + copy), put);
            have -= copy;
            next += copy;
            left -= copy;
            put += copy;
            state.length -= copy;
            break;
          }
          state.mode = TYPE;
          break;
        case TABLE:
          while (bits < 14) {
            if (have === 0) {
              break inf_leave;
            }
            have--;
            hold += input[next++] << bits;
            bits += 8;
          }
          state.nlen = (hold & 31) + 257;
          hold >>>= 5;
          bits -= 5;
          state.ndist = (hold & 31) + 1;
          hold >>>= 5;
          bits -= 5;
          state.ncode = (hold & 15) + 4;
          hold >>>= 4;
          bits -= 4;
          if (state.nlen > 286 || state.ndist > 30) {
            strm.msg = "too many length or distance symbols";
            state.mode = BAD;
            break;
          }
          state.have = 0;
          state.mode = LENLENS;
        /* falls through */
        case LENLENS:
          while (state.have < state.ncode) {
            while (bits < 3) {
              if (have === 0) {
                break inf_leave;
              }
              have--;
              hold += input[next++] << bits;
              bits += 8;
            }
            state.lens[order[state.have++]] = hold & 7;
            hold >>>= 3;
            bits -= 3;
          }
          while (state.have < 19) {
            state.lens[order[state.have++]] = 0;
          }
          state.lencode = state.lendyn;
          state.lenbits = 7;
          opts = { bits: state.lenbits };
          ret = inftrees(CODES, state.lens, 0, 19, state.lencode, 0, state.work, opts);
          state.lenbits = opts.bits;
          if (ret) {
            strm.msg = "invalid code lengths set";
            state.mode = BAD;
            break;
          }
          state.have = 0;
          state.mode = CODELENS;
        /* falls through */
        case CODELENS:
          while (state.have < state.nlen + state.ndist) {
            for (; ; ) {
              here = state.lencode[hold & (1 << state.lenbits) - 1];
              here_bits = here >>> 24;
              here_op = here >>> 16 & 255;
              here_val = here & 65535;
              if (here_bits <= bits) {
                break;
              }
              if (have === 0) {
                break inf_leave;
              }
              have--;
              hold += input[next++] << bits;
              bits += 8;
            }
            if (here_val < 16) {
              hold >>>= here_bits;
              bits -= here_bits;
              state.lens[state.have++] = here_val;
            } else {
              if (here_val === 16) {
                n = here_bits + 2;
                while (bits < n) {
                  if (have === 0) {
                    break inf_leave;
                  }
                  have--;
                  hold += input[next++] << bits;
                  bits += 8;
                }
                hold >>>= here_bits;
                bits -= here_bits;
                if (state.have === 0) {
                  strm.msg = "invalid bit length repeat";
                  state.mode = BAD;
                  break;
                }
                len = state.lens[state.have - 1];
                copy = 3 + (hold & 3);
                hold >>>= 2;
                bits -= 2;
              } else if (here_val === 17) {
                n = here_bits + 3;
                while (bits < n) {
                  if (have === 0) {
                    break inf_leave;
                  }
                  have--;
                  hold += input[next++] << bits;
                  bits += 8;
                }
                hold >>>= here_bits;
                bits -= here_bits;
                len = 0;
                copy = 3 + (hold & 7);
                hold >>>= 3;
                bits -= 3;
              } else {
                n = here_bits + 7;
                while (bits < n) {
                  if (have === 0) {
                    break inf_leave;
                  }
                  have--;
                  hold += input[next++] << bits;
                  bits += 8;
                }
                hold >>>= here_bits;
                bits -= here_bits;
                len = 0;
                copy = 11 + (hold & 127);
                hold >>>= 7;
                bits -= 7;
              }
              if (state.have + copy > state.nlen + state.ndist) {
                strm.msg = "invalid bit length repeat";
                state.mode = BAD;
                break;
              }
              while (copy--) {
                state.lens[state.have++] = len;
              }
            }
          }
          if (state.mode === BAD) {
            break;
          }
          if (state.lens[256] === 0) {
            strm.msg = "invalid code -- missing end-of-block";
            state.mode = BAD;
            break;
          }
          state.lenbits = 9;
          opts = { bits: state.lenbits };
          ret = inftrees(LENS, state.lens, 0, state.nlen, state.lencode, 0, state.work, opts);
          state.lenbits = opts.bits;
          if (ret) {
            strm.msg = "invalid literal/lengths set";
            state.mode = BAD;
            break;
          }
          state.distbits = 6;
          state.distcode = state.distdyn;
          opts = { bits: state.distbits };
          ret = inftrees(DISTS, state.lens, state.nlen, state.ndist, state.distcode, 0, state.work, opts);
          state.distbits = opts.bits;
          if (ret) {
            strm.msg = "invalid distances set";
            state.mode = BAD;
            break;
          }
          state.mode = LEN_;
          if (flush === Z_TREES) {
            break inf_leave;
          }
        /* falls through */
        case LEN_:
          state.mode = LEN;
        /* falls through */
        case LEN:
          if (have >= 6 && left >= 258) {
            strm.next_out = put;
            strm.avail_out = left;
            strm.next_in = next;
            strm.avail_in = have;
            state.hold = hold;
            state.bits = bits;
            inffast(strm, _out);
            put = strm.next_out;
            output = strm.output;
            left = strm.avail_out;
            next = strm.next_in;
            input = strm.input;
            have = strm.avail_in;
            hold = state.hold;
            bits = state.bits;
            if (state.mode === TYPE) {
              state.back = -1;
            }
            break;
          }
          state.back = 0;
          for (; ; ) {
            here = state.lencode[hold & (1 << state.lenbits) - 1];
            here_bits = here >>> 24;
            here_op = here >>> 16 & 255;
            here_val = here & 65535;
            if (here_bits <= bits) {
              break;
            }
            if (have === 0) {
              break inf_leave;
            }
            have--;
            hold += input[next++] << bits;
            bits += 8;
          }
          if (here_op && (here_op & 240) === 0) {
            last_bits = here_bits;
            last_op = here_op;
            last_val = here_val;
            for (; ; ) {
              here = state.lencode[last_val + ((hold & (1 << last_bits + last_op) - 1) >> last_bits)];
              here_bits = here >>> 24;
              here_op = here >>> 16 & 255;
              here_val = here & 65535;
              if (last_bits + here_bits <= bits) {
                break;
              }
              if (have === 0) {
                break inf_leave;
              }
              have--;
              hold += input[next++] << bits;
              bits += 8;
            }
            hold >>>= last_bits;
            bits -= last_bits;
            state.back += last_bits;
          }
          hold >>>= here_bits;
          bits -= here_bits;
          state.back += here_bits;
          state.length = here_val;
          if (here_op === 0) {
            state.mode = LIT;
            break;
          }
          if (here_op & 32) {
            state.back = -1;
            state.mode = TYPE;
            break;
          }
          if (here_op & 64) {
            strm.msg = "invalid literal/length code";
            state.mode = BAD;
            break;
          }
          state.extra = here_op & 15;
          state.mode = LENEXT;
        /* falls through */
        case LENEXT:
          if (state.extra) {
            n = state.extra;
            while (bits < n) {
              if (have === 0) {
                break inf_leave;
              }
              have--;
              hold += input[next++] << bits;
              bits += 8;
            }
            state.length += hold & (1 << state.extra) - 1;
            hold >>>= state.extra;
            bits -= state.extra;
            state.back += state.extra;
          }
          state.was = state.length;
          state.mode = DIST;
        /* falls through */
        case DIST:
          for (; ; ) {
            here = state.distcode[hold & (1 << state.distbits) - 1];
            here_bits = here >>> 24;
            here_op = here >>> 16 & 255;
            here_val = here & 65535;
            if (here_bits <= bits) {
              break;
            }
            if (have === 0) {
              break inf_leave;
            }
            have--;
            hold += input[next++] << bits;
            bits += 8;
          }
          if ((here_op & 240) === 0) {
            last_bits = here_bits;
            last_op = here_op;
            last_val = here_val;
            for (; ; ) {
              here = state.distcode[last_val + ((hold & (1 << last_bits + last_op) - 1) >> last_bits)];
              here_bits = here >>> 24;
              here_op = here >>> 16 & 255;
              here_val = here & 65535;
              if (last_bits + here_bits <= bits) {
                break;
              }
              if (have === 0) {
                break inf_leave;
              }
              have--;
              hold += input[next++] << bits;
              bits += 8;
            }
            hold >>>= last_bits;
            bits -= last_bits;
            state.back += last_bits;
          }
          hold >>>= here_bits;
          bits -= here_bits;
          state.back += here_bits;
          if (here_op & 64) {
            strm.msg = "invalid distance code";
            state.mode = BAD;
            break;
          }
          state.offset = here_val;
          state.extra = here_op & 15;
          state.mode = DISTEXT;
        /* falls through */
        case DISTEXT:
          if (state.extra) {
            n = state.extra;
            while (bits < n) {
              if (have === 0) {
                break inf_leave;
              }
              have--;
              hold += input[next++] << bits;
              bits += 8;
            }
            state.offset += hold & (1 << state.extra) - 1;
            hold >>>= state.extra;
            bits -= state.extra;
            state.back += state.extra;
          }
          if (state.offset > state.dmax) {
            strm.msg = "invalid distance too far back";
            state.mode = BAD;
            break;
          }
          state.mode = MATCH;
        /* falls through */
        case MATCH:
          if (left === 0) {
            break inf_leave;
          }
          copy = _out - left;
          if (state.offset > copy) {
            copy = state.offset - copy;
            if (copy > state.whave) {
              if (state.sane) {
                strm.msg = "invalid distance too far back";
                state.mode = BAD;
                break;
              }
            }
            if (copy > state.wnext) {
              copy -= state.wnext;
              from = state.wsize - copy;
            } else {
              from = state.wnext - copy;
            }
            if (copy > state.length) {
              copy = state.length;
            }
            from_source = state.window;
          } else {
            from_source = output;
            from = put - state.offset;
            copy = state.length;
          }
          if (copy > left) {
            copy = left;
          }
          left -= copy;
          state.length -= copy;
          do {
            output[put++] = from_source[from++];
          } while (--copy);
          if (state.length === 0) {
            state.mode = LEN;
          }
          break;
        case LIT:
          if (left === 0) {
            break inf_leave;
          }
          output[put++] = state.length;
          left--;
          state.mode = LEN;
          break;
        case CHECK:
          if (state.wrap) {
            while (bits < 32) {
              if (have === 0) {
                break inf_leave;
              }
              have--;
              hold |= input[next++] << bits;
              bits += 8;
            }
            _out -= left;
            strm.total_out += _out;
            state.total += _out;
            if (state.wrap & 4 && _out) {
              strm.adler = state.check = /*UPDATE_CHECK(state.check, put - _out, _out);*/
              state.flags ? crc32_1(state.check, output, _out, put - _out) : adler32_1(state.check, output, _out, put - _out);
            }
            _out = left;
            if (state.wrap & 4 && (state.flags ? hold : zswap32(hold)) !== state.check) {
              strm.msg = "incorrect data check";
              state.mode = BAD;
              break;
            }
            hold = 0;
            bits = 0;
          }
          state.mode = LENGTH;
        /* falls through */
        case LENGTH:
          if (state.wrap && state.flags) {
            while (bits < 32) {
              if (have === 0) {
                break inf_leave;
              }
              have--;
              hold += input[next++] << bits;
              bits += 8;
            }
            if (state.wrap & 4 && hold !== (state.total & 4294967295)) {
              strm.msg = "incorrect length check";
              state.mode = BAD;
              break;
            }
            hold = 0;
            bits = 0;
          }
          state.mode = DONE;
        /* falls through */
        case DONE:
          ret = Z_STREAM_END$1;
          break inf_leave;
        case BAD:
          ret = Z_DATA_ERROR$1;
          break inf_leave;
        case MEM:
          return Z_MEM_ERROR$1;
        case SYNC:
        /* falls through */
        default:
          return Z_STREAM_ERROR$1;
      }
    }
  strm.next_out = put;
  strm.avail_out = left;
  strm.next_in = next;
  strm.avail_in = have;
  state.hold = hold;
  state.bits = bits;
  if (state.wsize || _out !== strm.avail_out && state.mode < BAD && (state.mode < CHECK || flush !== Z_FINISH$1)) {
    if (updatewindow(strm, strm.output, strm.next_out, _out - strm.avail_out)) ;
  }
  _in -= strm.avail_in;
  _out -= strm.avail_out;
  strm.total_in += _in;
  strm.total_out += _out;
  state.total += _out;
  if (state.wrap & 4 && _out) {
    strm.adler = state.check = /*UPDATE_CHECK(state.check, strm.next_out - _out, _out);*/
    state.flags ? crc32_1(state.check, output, _out, strm.next_out - _out) : adler32_1(state.check, output, _out, strm.next_out - _out);
  }
  strm.data_type = state.bits + (state.last ? 64 : 0) + (state.mode === TYPE ? 128 : 0) + (state.mode === LEN_ || state.mode === COPY_ ? 256 : 0);
  if ((_in === 0 && _out === 0 || flush === Z_FINISH$1) && ret === Z_OK$1) {
    ret = Z_BUF_ERROR$1;
  }
  return ret;
};
var inflateEnd = (strm) => {
  if (inflateStateCheck(strm)) {
    return Z_STREAM_ERROR$1;
  }
  let state = strm.state;
  if (state.window) {
    state.window = null;
  }
  strm.state = null;
  return Z_OK$1;
};
var inflateGetHeader = (strm, head) => {
  if (inflateStateCheck(strm)) {
    return Z_STREAM_ERROR$1;
  }
  const state = strm.state;
  if ((state.wrap & 2) === 0) {
    return Z_STREAM_ERROR$1;
  }
  state.head = head;
  head.done = false;
  return Z_OK$1;
};
var inflateSetDictionary = (strm, dictionary) => {
  const dictLength = dictionary.length;
  let state;
  let dictid;
  let ret;
  if (inflateStateCheck(strm)) {
    return Z_STREAM_ERROR$1;
  }
  state = strm.state;
  if (state.wrap !== 0 && state.mode !== DICT) {
    return Z_STREAM_ERROR$1;
  }
  if (state.mode === DICT) {
    dictid = 1;
    dictid = adler32_1(dictid, dictionary, dictLength, 0);
    if (dictid !== state.check) {
      return Z_DATA_ERROR$1;
    }
  }
  ret = updatewindow(strm, dictionary, dictLength, dictLength);
  if (ret) {
    state.mode = MEM;
    return Z_MEM_ERROR$1;
  }
  state.havedict = 1;
  return Z_OK$1;
};
var inflateReset_1 = inflateReset;
var inflateReset2_1 = inflateReset2;
var inflateResetKeep_1 = inflateResetKeep;
var inflateInit_1 = inflateInit;
var inflateInit2_1 = inflateInit2;
var inflate_2$1 = inflate$2;
var inflateEnd_1 = inflateEnd;
var inflateGetHeader_1 = inflateGetHeader;
var inflateSetDictionary_1 = inflateSetDictionary;
var inflateInfo = "pako inflate (from Nodeca project)";
var inflate_1$2 = {
  inflateReset: inflateReset_1,
  inflateReset2: inflateReset2_1,
  inflateResetKeep: inflateResetKeep_1,
  inflateInit: inflateInit_1,
  inflateInit2: inflateInit2_1,
  inflate: inflate_2$1,
  inflateEnd: inflateEnd_1,
  inflateGetHeader: inflateGetHeader_1,
  inflateSetDictionary: inflateSetDictionary_1,
  inflateInfo
};
function GZheader() {
  this.text = 0;
  this.time = 0;
  this.xflags = 0;
  this.os = 0;
  this.extra = null;
  this.extra_len = 0;
  this.name = "";
  this.comment = "";
  this.hcrc = 0;
  this.done = false;
}
var gzheader = GZheader;
var toString = Object.prototype.toString;
var {
  Z_NO_FLUSH,
  Z_FINISH,
  Z_OK,
  Z_STREAM_END,
  Z_NEED_DICT,
  Z_STREAM_ERROR,
  Z_DATA_ERROR,
  Z_MEM_ERROR,
  Z_BUF_ERROR
} = constants$2;
var defaultOptions = {
  chunkSize: 1024 * 64,
  windowBits: 15,
  to: ""
};
function Inflate$1(options) {
  this.options = common.assign({}, defaultOptions, options || {});
  const opt = this.options;
  if (opt.raw && opt.windowBits >= 0 && opt.windowBits < 16) {
    opt.windowBits = -opt.windowBits;
    if (opt.windowBits === 0) {
      opt.windowBits = -15;
    }
  }
  if (opt.windowBits >= 0 && opt.windowBits < 16 && !(options && options.windowBits)) {
    opt.windowBits += 32;
  }
  if (opt.windowBits > 15 && opt.windowBits < 48) {
    if ((opt.windowBits & 15) === 0) {
      opt.windowBits |= 15;
    }
  }
  this.err = 0;
  this.msg = "";
  this.ended = false;
  this.chunks = [];
  this.strm = new zstream();
  this.strm.avail_out = 0;
  let status = inflate_1$2.inflateInit2(
    this.strm,
    opt.windowBits
  );
  if (status !== Z_OK) {
    throw new Error(messages[status]);
  }
  this.header = new gzheader();
  inflate_1$2.inflateGetHeader(this.strm, this.header);
  if (opt.dictionary) {
    if (typeof opt.dictionary === "string") {
      opt.dictionary = strings.string2buf(opt.dictionary);
    } else if (toString.call(opt.dictionary) === "[object ArrayBuffer]") {
      opt.dictionary = new Uint8Array(opt.dictionary);
    }
    if (opt.raw) {
      status = inflate_1$2.inflateSetDictionary(this.strm, opt.dictionary);
      if (status !== Z_OK) {
        throw new Error(messages[status]);
      }
    }
  }
}
Inflate$1.prototype.push = function(data, flush_mode) {
  const strm = this.strm;
  const chunkSize = this.options.chunkSize;
  const dictionary = this.options.dictionary;
  let status, _flush_mode, last_avail_out;
  if (this.ended) return false;
  if (flush_mode === ~~flush_mode) _flush_mode = flush_mode;
  else _flush_mode = flush_mode === true ? Z_FINISH : Z_NO_FLUSH;
  if (toString.call(data) === "[object ArrayBuffer]") {
    strm.input = new Uint8Array(data);
  } else {
    strm.input = data;
  }
  strm.next_in = 0;
  strm.avail_in = strm.input.length;
  for (; ; ) {
    if (strm.avail_out === 0) {
      strm.output = new Uint8Array(chunkSize);
      strm.next_out = 0;
      strm.avail_out = chunkSize;
    }
    status = inflate_1$2.inflate(strm, _flush_mode);
    if (status === Z_NEED_DICT && dictionary) {
      status = inflate_1$2.inflateSetDictionary(strm, dictionary);
      if (status === Z_OK) {
        status = inflate_1$2.inflate(strm, _flush_mode);
      } else if (status === Z_DATA_ERROR) {
        status = Z_NEED_DICT;
      }
    }
    while (strm.avail_in > 0 && status === Z_STREAM_END && strm.state.wrap & 2 && strm.state.flags !== 0 && strm.input[strm.next_in] !== 0) {
      inflate_1$2.inflateReset(strm);
      status = inflate_1$2.inflate(strm, _flush_mode);
    }
    switch (status) {
      case Z_STREAM_ERROR:
      case Z_DATA_ERROR:
      case Z_NEED_DICT:
      case Z_MEM_ERROR:
        this.onEnd(status);
        this.ended = true;
        return false;
    }
    last_avail_out = strm.avail_out;
    if (strm.next_out) {
      if (strm.avail_out === 0 || status === Z_STREAM_END || _flush_mode > 0) {
        if (this.options.to === "string") {
          let next_out_utf8 = strings.utf8border(strm.output, strm.next_out);
          let tail = strm.next_out - next_out_utf8;
          let utf8str = strings.buf2string(strm.output, next_out_utf8);
          strm.next_out = tail;
          strm.avail_out = chunkSize - tail;
          if (tail) strm.output.set(strm.output.subarray(next_out_utf8, next_out_utf8 + tail), 0);
          this.onData(utf8str);
        } else {
          this.onData(strm.output.length === strm.next_out ? strm.output : strm.output.subarray(0, strm.next_out));
          strm.avail_out = 0;
          strm.next_out = 0;
        }
      }
    }
    if ((status === Z_OK || status === Z_BUF_ERROR) && last_avail_out === 0) continue;
    if (status === Z_STREAM_END) {
      status = inflate_1$2.inflateEnd(this.strm);
      this.onEnd(status);
      this.ended = true;
      return true;
    }
    if (strm.avail_in === 0) {
      if (_flush_mode === Z_FINISH) {
        status = inflate_1$2.inflateEnd(this.strm);
        this.onEnd(status === Z_OK ? Z_BUF_ERROR : status);
        this.ended = true;
        return false;
      }
      break;
    }
  }
  return true;
};
Inflate$1.prototype.onData = function(chunk) {
  this.chunks.push(chunk);
};
Inflate$1.prototype.onEnd = function(status) {
  if (status === Z_OK) {
    if (this.options.to === "string") {
      this.result = this.chunks.join("");
    } else {
      this.result = common.flattenChunks(this.chunks);
    }
  }
  this.chunks = [];
  this.err = status;
  this.msg = this.strm.msg;
};
function inflate$1(input, options) {
  const inflator = new Inflate$1(options);
  inflator.push(input, true);
  if (inflator.err) throw inflator.msg || messages[inflator.err];
  return inflator.result;
}
function inflateRaw$1(input, options) {
  options = options || {};
  options.raw = true;
  return inflate$1(input, options);
}
var Inflate_1$1 = Inflate$1;
var inflate_2 = inflate$1;
var inflateRaw_1$1 = inflateRaw$1;
var ungzip$1 = inflate$1;
var constants = constants$2;
var inflate_1$1 = {
  Inflate: Inflate_1$1,
  inflate: inflate_2,
  inflateRaw: inflateRaw_1$1,
  ungzip: ungzip$1,
  constants
};
var { Deflate, deflate, deflateRaw, gzip } = deflate_1$1;
var { Inflate, inflate, inflateRaw, ungzip } = inflate_1$1;
var Deflate_1 = Deflate;
var deflate_1 = deflate;
var deflateRaw_1 = deflateRaw;
var gzip_1 = gzip;
var Inflate_1 = Inflate;
var inflate_1 = inflate;
var inflateRaw_1 = inflateRaw;
var ungzip_1 = ungzip;
var constants_1 = constants$2;
var pako = {
  Deflate: Deflate_1,
  deflate: deflate_1,
  deflateRaw: deflateRaw_1,
  gzip: gzip_1,
  Inflate: Inflate_1,
  inflate: inflate_1,
  inflateRaw: inflateRaw_1,
  ungzip: ungzip_1,
  constants: constants_1
};

// src/core/render/png-encoder.ts
var CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();
function crc322(bytes) {
  let c = 4294967295;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 255] ^ c >>> 8;
  }
  return (c ^ 4294967295) >>> 0;
}
function makeChunk(type, data) {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) {
    out[4 + i] = type.charCodeAt(i);
  }
  out.set(data, 8);
  const crc = crc322(out.subarray(4, 8 + data.length));
  view.setUint32(8 + data.length, crc, false);
  return out;
}
function encodePng(width, height, rgba) {
  const rowBytes = width * 4;
  const raw = new Uint8Array(height * (1 + rowBytes));
  for (let y = 0; y < height; y++) {
    const dstStart = y * (1 + rowBytes);
    raw[dstStart] = 1;
    const srcStart = y * rowBytes;
    for (let x = 0; x < rowBytes; x++) {
      const left = x >= 4 ? rgba[srcStart + x - 4] : 0;
      raw[dstStart + 1 + x] = rgba[srcStart + x] - left & 255;
    }
  }
  const compressed = deflate_1(raw, { level: 6 });
  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdrChunk = makeChunk("IHDR", ihdr);
  const idatChunk = makeChunk("IDAT", compressed);
  const iendChunk = makeChunk("IEND", new Uint8Array(0));
  const out = new Uint8Array(sig.length + ihdrChunk.length + idatChunk.length + iendChunk.length);
  let off = 0;
  out.set(sig, off);
  off += sig.length;
  out.set(ihdrChunk, off);
  off += ihdrChunk.length;
  out.set(idatChunk, off);
  off += idatChunk.length;
  out.set(iendChunk, off);
  return out;
}
var FONT_5X7 = {
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  ":": ["00000", "00100", "00100", "00000", "00100", "00100", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "00000", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "|": ["00100", "00100", "00100", "00100", "00100", "00100", "00100"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "[": ["01110", "01000", "01000", "01000", "01000", "01000", "01110"],
  "]": ["01110", "00010", "00010", "00010", "00010", "00010", "01110"],
  "_": ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"]
};
var RgbaCanvas = class {
  width;
  height;
  data;
  constructor(width, height, fillColor = [15, 23, 42, 255]) {
    this.width = width;
    this.height = height;
    this.data = new Uint8Array(width * height * 4);
    this.fill(fillColor);
  }
  fill([r, g, b, a]) {
    for (let i = 0; i < this.data.length; i += 4) {
      this.data[i] = r;
      this.data[i + 1] = g;
      this.data[i + 2] = b;
      this.data[i + 3] = a;
    }
  }
  setPixel(x, y, r, g, b, a = 255) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.width || iy < 0 || iy >= this.height) return;
    const off = (iy * this.width + ix) * 4;
    this.data[off] = r;
    this.data[off + 1] = g;
    this.data[off + 2] = b;
    this.data[off + 3] = a;
  }
  blendPixel(x, y, r, g, b, a) {
    if (a <= 0) return;
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.width || iy < 0 || iy >= this.height) return;
    const off = (iy * this.width + ix) * 4;
    if (a >= 255) {
      this.data[off] = r;
      this.data[off + 1] = g;
      this.data[off + 2] = b;
      this.data[off + 3] = 255;
      return;
    }
    const sa = a / 255;
    const inv = 1 - sa;
    this.data[off] = Math.round(r * sa + this.data[off] * inv);
    this.data[off + 1] = Math.round(g * sa + this.data[off + 1] * inv);
    this.data[off + 2] = Math.round(b * sa + this.data[off + 2] * inv);
    this.data[off + 3] = 255;
  }
  fillRect(x, y, w, h, color) {
    const [r, g, b, a] = color;
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(this.width, Math.floor(x + w));
    const y1 = Math.min(this.height, Math.floor(y + h));
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        this.blendPixel(px, py, r, g, b, a);
      }
    }
  }
  drawRectOutline(x, y, w, h, color) {
    const [r, g, b, a] = color;
    for (let px = x; px < x + w; px++) {
      this.blendPixel(px, y, r, g, b, a);
      this.blendPixel(px, y + h - 1, r, g, b, a);
    }
    for (let py = y; py < y + h; py++) {
      this.blendPixel(x, py, r, g, b, a);
      this.blendPixel(x + w - 1, py, r, g, b, a);
    }
  }
  drawLine(x0, y0, x1, y1, color) {
    const [r, g, b, a] = color;
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = -Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err2 = dx + dy;
    while (true) {
      this.blendPixel(ix0, iy0, r, g, b, a);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err2;
      if (e2 >= dy) {
        err2 += dy;
        ix0 += sx;
      }
      if (e2 <= dx) {
        err2 += dx;
        iy0 += sy;
      }
    }
  }
  blit(src, dstX, dstY) {
    for (let sy = 0; sy < src.height; sy++) {
      const py = dstY + sy;
      if (py < 0 || py >= this.height) continue;
      for (let sx = 0; sx < src.width; sx++) {
        const px = dstX + sx;
        if (px < 0 || px >= this.width) continue;
        const sOff = (sy * src.width + sx) * 4;
        const a = src.data[sOff + 3];
        if (a === 0) continue;
        this.blendPixel(px, py, src.data[sOff], src.data[sOff + 1], src.data[sOff + 2], a);
      }
    }
  }
  drawText(x, y, text, color, scale = 1) {
    const upper = text.toUpperCase();
    const [r, g, b, a] = color;
    let cursorX = Math.round(x);
    const baseY = Math.round(y);
    for (let i = 0; i < upper.length; i++) {
      const ch = upper[i];
      const glyph = FONT_5X7[ch] ?? FONT_5X7[" "];
      for (let row = 0; row < 7; row++) {
        const line = glyph[row];
        for (let col = 0; col < 5; col++) {
          if (line[col] === "1") {
            if (scale === 1) {
              this.blendPixel(cursorX + col, baseY + row, r, g, b, a);
            } else {
              this.fillRect(cursorX + col * scale, baseY + row * scale, scale, scale, [r, g, b, a]);
            }
          }
        }
      }
      cursorX += 6 * scale;
    }
  }
  toPng() {
    return encodePng(this.width, this.height, this.data);
  }
};

// src/core/render/iso-renderer.ts
function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}
function shadeRgb(r, g, b, factor) {
  return [clampByte(r * factor), clampByte(g * factor), clampByte(b * factor)];
}
function worldToIsoUV(x, z, sx, sz, angle) {
  switch (angle) {
    case "iso-se":
      return { u: x, v: z, su: sx, sv: sz };
    case "iso-sw":
      return { u: z, v: sx - 1 - x, su: sz, sv: sx };
    case "iso-nw":
      return { u: sx - 1 - x, v: sz - 1 - z, su: sx, sv: sz };
    case "iso-ne":
      return { u: sz - 1 - z, v: x, su: sz, sv: sx };
  }
}
function isoUVToWorld(u, v, sx, sz, angle) {
  switch (angle) {
    case "iso-se":
      return [u, v];
    case "iso-sw":
      return [sx - 1 - v, u];
    case "iso-nw":
      return [sx - 1 - u, sz - 1 - v];
    case "iso-ne":
      return [v, sz - 1 - u];
  }
}
function drawIsoVoxel(canvas, cx, bottomCenterY, tw, th, bh, r, g, b, alpha, shape, aoTop) {
  let yLo = 0;
  let yHi = bh;
  let inset = 0;
  if (shape === "slab_bottom") {
    yHi = Math.max(1, Math.round(bh * 0.5));
  } else if (shape === "slab_top") {
    yLo = Math.floor(bh * 0.5);
  } else if (shape === "flat") {
    yHi = Math.max(1, Math.round(bh * 0.25));
  } else if (shape === "thin") {
    inset = Math.max(1, Math.floor(tw * 0.3));
  }
  const effTw = Math.max(2, tw - inset);
  const effTh = Math.max(1, Math.round(th * effTw / Math.max(1, tw)));
  const topShade = aoTop ? 0.87 : 1;
  const leftShade = 0.83;
  const rightShade = 0.65;
  const [tr, tg, tb] = shadeRgb(r, g, b, topShade);
  const [lr, lg, lb] = shadeRgb(r, g, b, leftShade);
  const [rr, rg, rb] = shadeRgb(r, g, b, rightShade);
  if (shape === "stair") {
    const midH = Math.max(1, Math.round(bh * 0.5));
    drawIsoPrism(canvas, cx, bottomCenterY, effTw, effTh, 0, midH, tr, tg, tb, lr, lg, lb, rr, rg, rb, alpha);
    const subTw = Math.max(1, Math.round(effTw * 0.6));
    const subTh = Math.max(1, Math.round(effTh * 0.6));
    drawIsoPrism(
      canvas,
      cx,
      bottomCenterY - Math.round(effTh * 0.4),
      subTw,
      subTh,
      midH,
      bh,
      tr,
      tg,
      tb,
      lr,
      lg,
      lb,
      rr,
      rg,
      rb,
      alpha
    );
    return;
  }
  drawIsoPrism(canvas, cx, bottomCenterY, effTw, effTh, yLo, yHi, tr, tg, tb, lr, lg, lb, rr, rg, rb, alpha);
}
function drawIsoPrism(canvas, cx, bottomCenterY, tw, th, yLo, yHi, tr, tg, tb, lr, lg, lb, rr, rg, rb, alpha) {
  const height = Math.max(1, yHi - yLo);
  const topCenterY = bottomCenterY - yHi;
  for (let dx = -tw; dx <= tw; dx++) {
    const t = Math.abs(dx) / Math.max(1, tw);
    const isLeft = dx < 0;
    const fr = isLeft ? lr : rr;
    const fg = isLeft ? lg : rg;
    const fb = isLeft ? lb : rb;
    const px = Math.round(cx + dx);
    const yFrontSlope = Math.round(topCenterY + (1 - t) * th);
    for (let k = 0; k < height; k++) {
      canvas.blendPixel(px, yFrontSlope + k, fr, fg, fb, alpha);
    }
  }
  for (let dy = -th; dy <= th; dy++) {
    const span = Math.round(tw * (1 - Math.abs(dy) / Math.max(1, th)));
    const py = Math.round(topCenterY + dy);
    for (let dx = -span; dx <= span; dx++) {
      canvas.blendPixel(Math.round(cx + dx), py, tr, tg, tb, alpha);
    }
  }
}
function drawMarkerDiamond(canvas, px, py, color, r = 4) {
  const [cr, cg, cb, ca] = color;
  for (let dy = -r; dy <= r; dy++) {
    const span = r - Math.abs(dy);
    for (let dx = -span; dx <= span; dx++) {
      canvas.blendPixel(px + dx, py + dy, cr, cg, cb, ca);
    }
  }
  canvas.drawRectOutline(px - r, py - r, r * 2 + 1, r * 2 + 1, [255, 255, 255, 190]);
}
function autoCutawayY(grid) {
  const [sx, sy, sz] = grid.size;
  let floorY = 0;
  for (let y = 0; y < Math.min(sy, 10); y++) {
    let solid = 0;
    for (let z = 0; z < sz; z++) {
      for (let x = 0; x < sx; x++) {
        if (!grid.isAir(x, y, z)) solid++;
      }
    }
    if (solid > sx * sz * 0.15) {
      floorY = y;
      break;
    }
  }
  return Math.min(sy - 1, floorY + 3);
}
function renderIsoPanel(grid, panelW, panelH, angle, maxYClip, label, issues, showMarkers = true) {
  const canvas = new RgbaCanvas(panelW, panelH, [18, 25, 38, 255]);
  const [sx, sy, sz] = grid.size;
  const maxY = Math.max(0, Math.min(sy - 1, maxYClip));
  const su = angle === "iso-se" || angle === "iso-nw" ? sx : sz;
  const sv = angle === "iso-se" || angle === "iso-nw" ? sz : sx;
  const availW = panelW - 24;
  const availH = panelH - 38;
  let tw = 8;
  while (tw > 2) {
    const th2 = Math.max(1, Math.floor(tw * 0.5));
    const bh2 = Math.max(2, Math.round(tw * 1.15));
    const projW = (su + sv) * tw;
    const projH2 = (su + sv) * th2 + (maxY + 1) * bh2;
    if (projW <= availW && projH2 <= availH) break;
    tw--;
  }
  const th = Math.max(1, Math.floor(tw * 0.5));
  const bh = Math.max(2, Math.round(tw * 1.15));
  const projH = (su + sv) * th + (maxY + 1) * bh;
  const originX = Math.round(panelW * 0.5 + (sv - su) * tw * 0.5);
  const topMargin = 26 + Math.max(0, Math.floor((availH - projH) * 0.5));
  const originY = topMargin + (maxY + 1) * bh;
  const isOpaqueFull = (wx, wy, wz) => {
    if (!grid.inBounds(wx, wy, wz) || wy > maxY) return false;
    const st = grid.get(wx, wy, wz);
    if (isAirName(st.name)) return false;
    const info = getBlockColorInfo(st);
    return info.alpha === 255 && info.shape === "cube";
  };
  const maxDepth = su + sv - 2;
  for (let d = 0; d <= maxDepth; d++) {
    const uMin = Math.max(0, d - (sv - 1));
    const uMax = Math.min(su - 1, d);
    for (let u = uMin; u <= uMax; u++) {
      const v = d - u;
      const [wx, wz] = isoUVToWorld(u, v, sx, sz, angle);
      for (let y = 0; y <= maxY; y++) {
        const st = grid.get(wx, y, wz);
        if (isAirName(st.name)) continue;
        const info = getBlockColorInfo(st);
        if (info.alpha === 255 && info.shape === "cube") {
          const [wxU, wzU] = isoUVToWorld(u + 1, v, sx, sz, angle);
          const [wxV, wzV] = isoUVToWorld(u, v + 1, sx, sz, angle);
          const hiddenU = u + 1 < su && isOpaqueFull(wxU, y, wzU);
          const hiddenV = v + 1 < sv && isOpaqueFull(wxV, y, wzV);
          const hiddenTop = isOpaqueFull(wx, y + 1, wz);
          if (hiddenU && hiddenV && hiddenTop) continue;
        }
        const [wxBackU, wzBackU] = isoUVToWorld(u - 1, v, sx, sz, angle);
        const [wxBackV, wzBackV] = isoUVToWorld(u, v - 1, sx, sz, angle);
        const aoTop = !info.emissive && (u > 0 && grid.inBounds(wxBackU, y + 1, wzBackU) && !grid.isAir(wxBackU, y + 1, wzBackU) || v > 0 && grid.inBounds(wxBackV, y + 1, wzBackV) && !grid.isAir(wxBackV, y + 1, wzBackV));
        const screenX = originX + (u - v) * tw;
        const screenBottomY = originY + (u + v) * th - y * bh;
        let r = info.r;
        let g = info.g;
        let b = info.b;
        if (maxYClip < sy - 1 && y === maxY) {
          r = clampByte(r * 1.12 + 12);
          g = clampByte(g * 1.12 + 12);
          b = clampByte(b * 1.12 + 12);
        }
        drawIsoVoxel(canvas, screenX, screenBottomY, tw, th, bh, r, g, b, info.alpha, info.shape, aoTop);
      }
    }
  }
  if (showMarkers && issues) {
    for (const iss of issues) {
      if (!iss.pos) continue;
      const [ix, iy, iz] = iss.pos;
      if (!grid.inBounds(ix, iy, iz) || iy > maxY) continue;
      const { u, v } = worldToIsoUV(ix, iz, sx, sz, angle);
      const px = originX + (u - v) * tw;
      const py = originY + (u + v) * th - iy * bh - Math.round(bh * 0.5);
      const col = iss.severity === "error" ? [244, 63, 94, 240] : [245, 158, 11, 230];
      drawMarkerDiamond(canvas, px, py, col, Math.max(3, Math.min(5, tw)));
    }
  }
  canvas.drawRectOutline(0, 0, panelW, panelH, [45, 58, 82, 255]);
  canvas.fillRect(1, 1, panelW - 2, 20, [13, 18, 28, 225]);
  canvas.drawText(8, 7, label, [215, 228, 248, 255], 1);
  return canvas;
}
function renderTopPlanPanel(grid, panelW, panelH, label, issues, showMarkers = true) {
  const canvas = new RgbaCanvas(panelW, panelH, [18, 25, 38, 255]);
  const [sx, sy, sz] = grid.size;
  const cell = Math.max(2, Math.min(18, Math.floor(Math.min((panelW - 24) / sx, (panelH - 36) / sz))));
  const offX = Math.floor((panelW - sx * cell) * 0.5);
  const offY = 24 + Math.floor((panelH - 28 - sz * cell) * 0.5);
  const heightMap = new Int16Array(sx * sz);
  heightMap.fill(-1);
  for (let z = 0; z < sz; z++) {
    for (let x = 0; x < sx; x++) {
      let topOpaqueY = -1;
      for (let y = sy - 1; y >= 0; y--) {
        const st = grid.get(x, y, z);
        if (isAirName(st.name)) continue;
        const info = getBlockColorInfo(st);
        if (info.alpha === 255) {
          topOpaqueY = y;
          break;
        }
      }
      heightMap[x + z * sx] = topOpaqueY;
    }
  }
  for (let z = 0; z < sz; z++) {
    for (let x = 0; x < sx; x++) {
      const topOpaqueY = heightMap[x + z * sx];
      const topVisibleY = topOpaqueY;
      let r = 22;
      let g = 30;
      let b = 46;
      if (topOpaqueY >= 0) {
        const st = grid.get(x, topOpaqueY, z);
        const info = getBlockColorInfo(st);
        const heightBoost = info.emissive ? 1 : 0.72 + 0.28 * topOpaqueY / Math.max(1, sy - 1);
        [r, g, b] = shadeRgb(info.r, info.g, info.b, heightBoost);
      }
      for (let y = Math.max(0, topVisibleY + 1); y < sy; y++) {
        const st = grid.get(x, y, z);
        if (isAirName(st.name)) continue;
        const info = getBlockColorInfo(st);
        const a = info.alpha / 255;
        r = clampByte(info.r * a + r * (1 - a));
        g = clampByte(info.g * a + g * (1 - a));
        b = clampByte(info.b * a + b * (1 - a));
      }
      if (topOpaqueY >= 0 || r !== 22) {
        const px = offX + x * cell;
        const py = offY + z * cell;
        canvas.fillRect(px, py, cell, cell, [r, g, b, 255]);
        if (cell >= 3 && x + 1 < sx && heightMap[x + 1 + z * sx] < topOpaqueY) {
          canvas.fillRect(px + cell - 1, py, 1, cell, [0, 0, 0, 55]);
        }
        if (cell >= 3 && z + 1 < sz && heightMap[x + (z + 1) * sx] < topOpaqueY) {
          canvas.fillRect(px, py + cell - 1, cell, 1, [0, 0, 0, 55]);
        }
      }
    }
  }
  if (showMarkers && issues) {
    for (const iss of issues) {
      if (!iss.pos) continue;
      const [ix, , iz] = iss.pos;
      if (ix < 0 || ix >= sx || iz < 0 || iz >= sz) continue;
      const px = offX + Math.round((ix + 0.5) * cell);
      const py = offY + Math.round((iz + 0.5) * cell);
      drawMarkerDiamond(
        canvas,
        px,
        py,
        iss.severity === "error" ? [244, 63, 94, 240] : [245, 158, 11, 230],
        Math.max(3, Math.floor(cell * 0.5))
      );
    }
  }
  canvas.drawRectOutline(0, 0, panelW, panelH, [45, 58, 82, 255]);
  canvas.fillRect(1, 1, panelW - 2, 20, [13, 18, 28, 225]);
  canvas.drawText(8, 7, label, [215, 228, 248, 255], 1);
  return canvas;
}
function renderSectionZPanel(grid, panelW, panelH, cutZ, label, issues, showMarkers = true) {
  const canvas = new RgbaCanvas(panelW, panelH, [18, 25, 38, 255]);
  const [sx, sy, sz] = grid.size;
  const clampedZ = Math.max(0, Math.min(sz - 1, cutZ));
  const cell = Math.max(2, Math.min(18, Math.floor(Math.min((panelW - 24) / sx, (panelH - 36) / sy))));
  const offX = Math.floor((panelW - sx * cell) * 0.5);
  const offY = 24 + Math.floor((panelH - 28 - sy * cell) * 0.5);
  for (let y = 0; y < sy; y++) {
    const drawY = offY + (sy - 1 - y) * cell;
    for (let x = 0; x < sx; x++) {
      let chosen = null;
      for (let dz = 0; dz <= 6; dz++) {
        const z = clampedZ - dz;
        if (z < 0) break;
        const st = grid.get(x, y, z);
        if (!isAirName(st.name)) {
          chosen = { st, depth: dz };
          break;
        }
      }
      if (!chosen) continue;
      const info = getBlockColorInfo(chosen.st);
      const fade = chosen.depth === 0 ? 1 : Math.max(0.42, 0.82 - chosen.depth * 0.08);
      const [r, g, b] = shadeRgb(info.r, info.g, info.b, fade);
      const drawX = offX + x * cell;
      if (info.shape === "slab_bottom") {
        canvas.fillRect(drawX, drawY + Math.floor(cell * 0.5), cell, Math.ceil(cell * 0.5), [r, g, b, info.alpha]);
      } else if (info.shape === "slab_top") {
        canvas.fillRect(drawX, drawY, cell, Math.ceil(cell * 0.5), [r, g, b, info.alpha]);
      } else {
        canvas.fillRect(drawX, drawY, cell, cell, [r, g, b, info.alpha]);
      }
      if (chosen.depth === 0 && cell >= 4) {
        canvas.drawRectOutline(drawX, drawY, cell, cell, [255, 255, 255, 42]);
      }
    }
  }
  if (showMarkers && issues) {
    for (const iss of issues) {
      if (!iss.pos) continue;
      const [ix, iy, iz] = iss.pos;
      if (Math.abs(iz - clampedZ) > 3) continue;
      const px = offX + Math.round((ix + 0.5) * cell);
      const py = offY + Math.round((sy - 1 - iy + 0.5) * cell);
      drawMarkerDiamond(
        canvas,
        px,
        py,
        iss.severity === "error" ? [244, 63, 94, 240] : [245, 158, 11, 230],
        Math.max(3, Math.floor(cell * 0.5))
      );
    }
  }
  canvas.drawRectOutline(0, 0, panelW, panelH, [45, 58, 82, 255]);
  canvas.fillRect(1, 1, panelW - 2, 20, [13, 18, 28, 225]);
  canvas.drawText(8, 7, label, [215, 228, 248, 255], 1);
  return canvas;
}
function renderSinglePanel(grid, view, panelW, panelH, options) {
  const showMarkers = options.showMarkers !== false;
  if (view === "top") {
    return renderTopPlanPanel(grid, panelW, panelH, "TOP PLAN", options.issues, showMarkers);
  }
  if (view.startsWith("cutaway-y")) {
    const val = parseInt(view.slice("cutaway-y".length), 10);
    const yCut = Number.isNaN(val) ? autoCutawayY(grid) : val;
    return renderIsoPanel(
      grid,
      panelW,
      panelH,
      "iso-se",
      yCut,
      `INTERIOR CUTAWAY Y<= ${yCut}`,
      options.issues,
      showMarkers
    );
  }
  if (view.startsWith("section-z")) {
    const val = parseInt(view.slice("section-z".length), 10);
    const zCut = Number.isNaN(val) ? Math.floor(grid.size[2] / 2) : val;
    return renderSectionZPanel(
      grid,
      panelW,
      panelH,
      zCut,
      `SECTION Z=${zCut}`,
      options.issues,
      showMarkers
    );
  }
  const labels = {
    "iso-se": "ISO SE (FRONT/RIGHT)",
    "iso-sw": "ISO SW (FRONT/LEFT)",
    "iso-nw": "ISO NW (REAR/LEFT)",
    "iso-ne": "ISO NE (REAR/RIGHT)"
  };
  const angle = view === "iso-sw" || view === "iso-nw" || view === "iso-ne" ? view : "iso-se";
  return renderIsoPanel(
    grid,
    panelW,
    panelH,
    angle,
    grid.size[1] - 1,
    labels[angle],
    options.issues,
    showMarkers
  );
}
function renderContactSheetPng(grid, options = {}) {
  const cutY = autoCutawayY(grid);
  const midZ = Math.floor(grid.size[2] / 2);
  const defaultViews = [
    "iso-se",
    "iso-sw",
    "iso-nw",
    "top",
    `cutaway-y${cutY}`,
    `section-z${midZ}`
  ];
  return renderViewsPng(grid, defaultViews, options);
}
function renderViewsPng(grid, views, options = {}) {
  const cols = views.length === 1 ? 1 : views.length <= 2 ? 2 : options.maxPanelsPerRow ?? 3;
  const rows = Math.max(1, Math.ceil(views.length / cols));
  const width = 1280;
  const height = rows === 2 && cols === 3 ? 860 : 42 + rows * 408 + 10;
  const padX = 12;
  const gap = 10;
  const headerH = 42;
  const panelW = Math.floor((width - padX * 2 - gap * (cols - 1)) / cols);
  const panelH = Math.floor((height - headerH - gap * (rows + 1)) / rows);
  const sheet = new RgbaCanvas(width, height, [11, 15, 24, 255]);
  sheet.fillRect(0, 0, width, headerH, [19, 27, 43, 255]);
  sheet.fillRect(0, headerH - 1, width, 1, [45, 58, 82, 255]);
  const title = (options.buildName ?? "MCBUILD PREVIEW").slice(0, 40);
  const errCount = (options.issues ?? []).filter((i) => i.severity === "error").length;
  const warnCount = (options.issues ?? []).filter((i) => i.severity === "warning").length;
  const leaks = options.spatial?.summary.skyLeakCount ?? 0;
  sheet.drawText(14, 15, `${title}`, [235, 242, 255, 255], 2);
  const metaText = `SIZE ${grid.size.join("X")} | BLOCKS ${grid.countNonAir()} | ERR ${errCount} | WARN ${warnCount} | LEAKS ${leaks}`;
  const metaColor = errCount > 0 || leaks > 0 ? [251, 113, 133, 255] : warnCount > 0 ? [251, 191, 36, 255] : [52, 211, 153, 255];
  sheet.drawText(Math.max(460, width - metaText.length * 6 - 16), 18, metaText, metaColor, 1);
  for (let i = 0; i < views.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const px = padX + col * (panelW + gap);
    const py = headerH + gap + row * (panelH + gap);
    const panel = renderSinglePanel(grid, views[i], panelW, panelH, options);
    sheet.blit(panel, px, py);
  }
  return sheet.toPng();
}
var MODULE_WIRE_COLORS = [
  [56, 189, 248, 255],
  [52, 211, 153, 255],
  [251, 191, 36, 255],
  [192, 132, 252, 255],
  [248, 113, 113, 255],
  [251, 146, 60, 255]
];
function getModuleWireColor(modName) {
  let h = 0;
  for (let i = 0; i < modName.length; i++) h = h * 31 + modName.charCodeAt(i) | 0;
  return MODULE_WIRE_COLORS[Math.abs(h) % MODULE_WIRE_COLORS.length];
}
function renderSparseIsoPanel(world, cropMin, cropMax, panelW, panelH, angle, maxYClip, label, issues, showMarkers = true) {
  const canvas = new RgbaCanvas(panelW, panelH, [18, 25, 38, 255]);
  const sx = Math.max(1, cropMax[0] - cropMin[0] + 1);
  const sy = Math.max(1, Math.min(cropMax[1], maxYClip) + 1);
  const sz = Math.max(1, cropMax[2] - cropMin[2] + 1);
  const su = angle === "iso-se" || angle === "iso-nw" ? sx : sz;
  const sv = angle === "iso-se" || angle === "iso-nw" ? sz : sx;
  const availW = panelW - 28;
  const availH = panelH - 42;
  const tw = Math.min(8, Math.min(availW / Math.max(1, su + sv), availH / Math.max(1, (su + sv) * 0.5 + sy * 1.15)));
  const th = tw * 0.5;
  const bh = tw * 1.15;
  const projH = (su + sv) * th + sy * bh;
  const originX = panelW * 0.5 + (sv - su) * tw * 0.5;
  const topMargin = 26 + Math.max(0, (availH - projH) * 0.5);
  const originY = topMargin + sy * bh;
  const zBuf = new Float32Array(panelW * panelH);
  zBuf.fill(-Infinity);
  const isClippedOpaqueCube = (wx, wy, wz) => {
    if (wy > maxYClip || !world.inBounds(wx, wy, wz)) return false;
    const st = world.get(wx, wy, wz);
    if (isAirName(st.name)) return false;
    const info = getBlockColorInfo(st);
    return info.alpha === 255 && info.shape === "cube";
  };
  world.forEachNonAirInBox([cropMin[0], 0, cropMin[2]], [cropMax[0], maxYClip, cropMax[2]], (wx, wy, wz, st) => {
    const lx = wx - cropMin[0];
    const lz = wz - cropMin[2];
    const { u, v } = worldToIsoUV(lx, lz, sx, sz, angle);
    const info = getBlockColorInfo(st);
    if (info.alpha === 255 && info.shape === "cube") {
      const [offUX, offUZ] = isoUVToWorld(u + 1, v, sx, sz, angle);
      const [offVX, offVZ] = isoUVToWorld(u, v + 1, sx, sz, angle);
      const nuX = cropMin[0] + offUX;
      const nuZ = cropMin[2] + offUZ;
      const nvX = cropMin[0] + offVX;
      const nvZ = cropMin[2] + offVZ;
      if (isClippedOpaqueCube(wx, wy + 1, wz) && isClippedOpaqueCube(nuX, wy, nuZ) && isClippedOpaqueCube(nvX, wy, nvZ)) {
        return;
      }
    }
    const screenX = originX + (u - v) * tw;
    const screenY = originY + (u + v) * th - wy * bh;
    const depth = (u + v) * 1.0001 + wy * 0.02;
    const px0 = Math.floor(screenX - Math.max(0.5, tw));
    const px1 = Math.ceil(screenX + Math.max(0.5, tw));
    const py0 = Math.floor(screenY - Math.max(1, bh + th));
    const py1 = Math.ceil(screenY + Math.max(0.5, th));
    const yFactor = info.emissive ? 1 : Math.max(0.68, 0.78 + 0.22 * (wy / Math.max(1, sy)));
    const [lr, lg, lb] = shadeRgb(info.r, info.g, info.b, yFactor);
    const [tr, tg, tb] = shadeRgb(info.r, info.g, info.b, Math.min(1.08, yFactor + 0.14));
    for (let py = py0; py <= py1; py++) {
      if (py < 21 || py >= panelH) continue;
      const isTopPart = py <= Math.floor(screenY - bh * 0.65);
      const r = isTopPart ? tr : lr;
      const g = isTopPart ? tg : lg;
      const b = isTopPart ? tb : lb;
      for (let px = px0; px <= px1; px++) {
        if (px < 0 || px >= panelW) continue;
        const pIdx = py * panelW + px;
        const pixelDepth = depth + (isTopPart ? 4e-3 : 0);
        if (pixelDepth >= zBuf[pIdx]) {
          zBuf[pIdx] = pixelDepth;
          canvas.blendPixel(px, py, r, g, b, info.alpha);
        }
      }
    }
  });
  if (showMarkers && issues) {
    for (const iss of issues) {
      if (!iss.pos) continue;
      const [ix, iy, iz] = iss.pos;
      if (ix < cropMin[0] || ix > cropMax[0] || iz < cropMin[2] || iz > cropMax[2] || iy > maxYClip) continue;
      const { u, v } = worldToIsoUV(ix - cropMin[0], iz - cropMin[2], sx, sz, angle);
      const px = Math.round(originX + (u - v) * tw);
      const py = Math.round(originY + (u + v) * th - iy * bh);
      const col = iss.severity === "error" ? [244, 63, 94, 240] : [245, 158, 11, 230];
      drawMarkerDiamond(canvas, px, py, col, 4);
    }
  }
  canvas.drawRectOutline(0, 0, panelW, panelH, [45, 58, 82, 255]);
  canvas.fillRect(1, 1, panelW - 2, 20, [13, 18, 28, 225]);
  canvas.drawText(8, 7, label, [215, 228, 248, 255], 1);
  return canvas;
}
function renderSparseTopPlanPanel(world, placements, cropMin, cropMax, panelW, panelH, label, issues, showLabels = true) {
  const canvas = new RgbaCanvas(panelW, panelH, [18, 25, 38, 255]);
  const sx = Math.max(1, cropMax[0] - cropMin[0] + 1);
  const sz = Math.max(1, cropMax[2] - cropMin[2] + 1);
  const scale = Math.min((panelW - 24) / sx, (panelH - 36) / sz);
  const offX = (panelW - sx * scale) * 0.5;
  const offY = 24 + (panelH - 28 - sz * scale) * 0.5;
  const maxY = Math.max(1, world.size[1] - 1);
  const heightBuf = new Int32Array(panelW * panelH);
  heightBuf.fill(-1);
  world.forEachNonAirInBox([cropMin[0], 0, cropMin[2]], cropMax, (wx, wy, wz, st) => {
    const px0 = Math.floor(offX + (wx - cropMin[0]) * scale);
    const py0 = Math.floor(offY + (wz - cropMin[2]) * scale);
    const px1 = Math.max(px0, Math.floor(offX + (wx - cropMin[0] + 1) * scale - 0.01));
    const py1 = Math.max(py0, Math.floor(offY + (wz - cropMin[2] + 1) * scale - 0.01));
    const info = getBlockColorInfo(st);
    const boost = info.emissive ? 1 : 0.72 + 0.28 * wy / maxY;
    const [r, g, b] = shadeRgb(info.r, info.g, info.b, boost);
    for (let py = py0; py <= py1; py++) {
      if (py < 21 || py >= panelH) continue;
      for (let px = px0; px <= px1; px++) {
        if (px < 0 || px >= panelW) continue;
        const pIdx = py * panelW + px;
        if (wy > heightBuf[pIdx]) {
          heightBuf[pIdx] = wy;
          canvas.blendPixel(px, py, r, g, b, info.alpha);
        }
      }
    }
  });
  if (showLabels) {
    const labeledModules = /* @__PURE__ */ new Set();
    for (const pl of placements) {
      const rx0 = Math.round(offX + (pl.from[0] - cropMin[0]) * scale);
      const ry0 = Math.round(offY + (pl.from[2] - cropMin[2]) * scale);
      const rw = Math.max(4, Math.round((pl.to[0] - pl.from[0] + 1) * scale));
      const rh = Math.max(4, Math.round((pl.to[2] - pl.from[2] + 1) * scale));
      const col = getModuleWireColor(pl.module);
      canvas.drawRectOutline(rx0, ry0, rw, rh, [col[0], col[1], col[2], 185]);
      if (!labeledModules.has(pl.module) || rw >= 44) {
        labeledModules.add(pl.module);
        const tag = pl.id.slice(0, 12);
        canvas.fillRect(rx0 + 2, ry0 + 2, tag.length * 6 + 4, 11, [11, 15, 24, 210]);
        canvas.drawText(rx0 + 4, ry0 + 4, tag, col, 1);
      }
    }
  }
  if (issues) {
    for (const iss of issues) {
      if (!iss.pos) continue;
      const [ix, , iz] = iss.pos;
      const px = Math.round(offX + (ix - cropMin[0] + 0.5) * scale);
      const py = Math.round(offY + (iz - cropMin[2] + 0.5) * scale);
      drawMarkerDiamond(
        canvas,
        px,
        py,
        iss.severity === "error" ? [244, 63, 94, 240] : [245, 158, 11, 230],
        4
      );
    }
  }
  canvas.drawRectOutline(0, 0, panelW, panelH, [45, 58, 82, 255]);
  canvas.fillRect(1, 1, panelW - 2, 20, [13, 18, 28, 225]);
  canvas.drawText(8, 7, label, [215, 228, 248, 255], 1);
  return canvas;
}
function renderSparseSectionZPanel(world, cropMin, cropMax, panelW, panelH, cutZ, label) {
  const canvas = new RgbaCanvas(panelW, panelH, [18, 25, 38, 255]);
  const sx = Math.max(1, cropMax[0] - cropMin[0] + 1);
  const sy = Math.max(1, cropMax[1] + 1);
  const scale = Math.min((panelW - 24) / sx, (panelH - 36) / sy);
  const offX = (panelW - sx * scale) * 0.5;
  const offY = 24 + (panelH - 28 - sy * scale) * 0.5;
  const zMin = Math.max(0, cutZ - 6);
  const zBuf = new Int32Array(panelW * panelH);
  zBuf.fill(-1);
  world.forEachNonAirInBox([cropMin[0], 0, zMin], [cropMax[0], cropMax[1], cutZ], (wx, wy, wz, st) => {
    const px0 = Math.floor(offX + (wx - cropMin[0]) * scale);
    const py0 = Math.floor(offY + (sy - 1 - wy) * scale);
    const px1 = Math.max(px0, Math.floor(offX + (wx - cropMin[0] + 1) * scale - 0.01));
    const py1 = Math.max(py0, Math.floor(offY + (sy - wy) * scale - 0.01));
    const depthDist = cutZ - wz;
    const fade = depthDist === 0 ? 1 : Math.max(0.45, 0.85 - depthDist * 0.07);
    const info = getBlockColorInfo(st);
    const [r, g, b] = shadeRgb(info.r, info.g, info.b, fade);
    for (let py = py0; py <= py1; py++) {
      if (py < 21 || py >= panelH) continue;
      for (let px = px0; px <= px1; px++) {
        if (px < 0 || px >= panelW) continue;
        const pIdx = py * panelW + px;
        if (wz >= zBuf[pIdx]) {
          zBuf[pIdx] = wz;
          canvas.blendPixel(px, py, r, g, b, info.alpha);
        }
      }
    }
  });
  canvas.drawRectOutline(0, 0, panelW, panelH, [45, 58, 82, 255]);
  canvas.fillRect(1, 1, panelW - 2, 20, [13, 18, 28, 225]);
  canvas.drawText(8, 7, label, [215, 228, 248, 255], 1);
  return canvas;
}
function renderAssemblyOverviewPng(world, placements, options = {}) {
  const rawBounds = world.getNonAirBounds();
  const cropMin = rawBounds ? [Math.max(0, rawBounds.min[0] - 2), 0, Math.max(0, rawBounds.min[2] - 2)] : [0, 0, 0];
  const cropMax = rawBounds ? [
    Math.min(world.size[0] - 1, rawBounds.max[0] + 2),
    Math.min(world.size[1] - 1, rawBounds.max[1] + 1),
    Math.min(world.size[2] - 1, rawBounds.max[2] + 2)
  ] : [world.size[0] - 1, world.size[1] - 1, world.size[2] - 1];
  const cutY = Math.min(cropMax[1], Math.max(3, Math.floor(cropMax[1] * 0.25)));
  const midZ = Math.floor((cropMin[2] + cropMax[2]) / 2);
  const width = 1280;
  const height = 860;
  const padX = 12;
  const gap = 10;
  const headerH = 42;
  const panelW = Math.floor((width - padX * 2 - gap * 2) / 3);
  const panelH = Math.floor((height - headerH - gap * 3) / 2);
  const sheet = new RgbaCanvas(width, height, [11, 15, 24, 255]);
  sheet.fillRect(0, 0, width, headerH, [19, 27, 43, 255]);
  sheet.fillRect(0, headerH - 1, width, 1, [45, 58, 82, 255]);
  const title = (options.buildName ?? "ASSEMBLY PREVIEW").slice(0, 38);
  const errCount = (options.issues ?? []).filter((i) => i.severity === "error").length;
  const warnCount = (options.issues ?? []).filter((i) => i.severity === "warning").length;
  sheet.drawText(14, 15, title, [235, 242, 255, 255], 2);
  const metaText = `WORLD ${world.size.join("X")} | BLOCKS ${world.countNonAir()} | WINGS ${placements.length} | ERR ${errCount} | WARN ${warnCount}`;
  const metaColor = errCount > 0 ? [251, 113, 133, 255] : warnCount > 0 ? [251, 191, 36, 255] : [52, 211, 153, 255];
  sheet.drawText(Math.max(460, width - metaText.length * 6 - 16), 18, metaText, metaColor, 1);
  const panels = [
    renderSparseIsoPanel(world, cropMin, cropMax, panelW, panelH, "iso-se", cropMax[1], "ISO SE OVERVIEW", options.issues, options.showMarkers !== false),
    renderSparseIsoPanel(world, cropMin, cropMax, panelW, panelH, "iso-sw", cropMax[1], "ISO SW OVERVIEW", options.issues, options.showMarkers !== false),
    renderSparseIsoPanel(world, cropMin, cropMax, panelW, panelH, "iso-nw", cropMax[1], "ISO NW OVERVIEW", options.issues, options.showMarkers !== false),
    renderSparseTopPlanPanel(world, placements, cropMin, cropMax, panelW, panelH, "TOP PLAN + REGIONS", options.issues, options.showLabels !== false),
    renderSparseIsoPanel(world, cropMin, cropMax, panelW, panelH, "iso-se", cutY, `CUTAWAY Y<= ${cutY}`, options.issues, options.showMarkers !== false),
    renderSparseSectionZPanel(world, cropMin, cropMax, panelW, panelH, midZ, `SECTION Z=${midZ}`)
  ];
  for (let i = 0; i < panels.length; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    sheet.blit(panels[i], padX + col * (panelW + gap), headerH + gap + row * (panelH + gap));
  }
  return sheet.toPng();
}
function renderAssemblyWireframePng(worldSize, placements, connections, options = {}) {
  const width = 1280;
  const height = 680;
  const sheet = new RgbaCanvas(width, height, [11, 15, 24, 255]);
  const headerH = 42;
  sheet.fillRect(0, 0, width, headerH, [19, 27, 43, 255]);
  sheet.fillRect(0, headerH - 1, width, 1, [45, 58, 82, 255]);
  sheet.drawText(14, 15, `${(options.buildName ?? "ASSEMBLY MASSING").slice(0, 38)} (WIREFRAME)`, [235, 242, 255, 255], 2);
  const panelW = 620;
  const panelH = 616;
  const [sx, sy, sz] = worldSize;
  const topPanel = new RgbaCanvas(panelW, panelH, [18, 25, 38, 255]);
  const topScale = Math.min((panelW - 40) / Math.max(1, sx), (panelH - 50) / Math.max(1, sz));
  const tOffX = (panelW - sx * topScale) * 0.5;
  const tOffY = 28 + (panelH - 36 - sz * topScale) * 0.5;
  topPanel.drawRectOutline(Math.round(tOffX), Math.round(tOffY), Math.round(sx * topScale), Math.round(sz * topScale), [51, 65, 85, 255]);
  for (const pl of placements) {
    const x0 = Math.round(tOffX + pl.from[0] * topScale);
    const y0 = Math.round(tOffY + pl.from[2] * topScale);
    const w = Math.max(4, Math.round(pl.size[0] * topScale));
    const h = Math.max(4, Math.round(pl.size[2] * topScale));
    const col = getModuleWireColor(pl.module);
    topPanel.fillRect(x0, y0, w, h, [col[0], col[1], col[2], 45]);
    topPanel.drawRectOutline(x0, y0, w, h, col);
    topPanel.drawText(x0 + 3, y0 + 3, pl.id.slice(0, 14), col, 1);
  }
  for (const c of connections) {
    topPanel.drawLine(
      tOffX + c.fromPos[0] * topScale,
      tOffY + c.fromPos[2] * topScale,
      tOffX + c.toPos[0] * topScale,
      tOffY + c.toPos[2] * topScale,
      [52, 211, 153, 255]
    );
  }
  topPanel.drawRectOutline(0, 0, panelW, panelH, [45, 58, 82, 255]);
  topPanel.drawText(8, 7, "TOP MASSING PLAN + SOCKETS", [215, 228, 248, 255], 1);
  sheet.blit(topPanel, 14, 52);
  const isoPanel = new RgbaCanvas(panelW, panelH, [18, 25, 38, 255]);
  const tw = Math.min((panelW - 40) / Math.max(1, sx + sz), (panelH - 50) / Math.max(1, (sx + sz) * 0.5 + sy * 1.15));
  const th = tw * 0.5;
  const bh = tw * 1.15;
  const origX = panelW * 0.5 + (sz - sx) * tw * 0.5;
  const origY = 30 + (panelH - 40 - ((sx + sz) * th + sy * bh)) * 0.5 + sy * bh;
  const proj = (x, y, z) => [
    origX + (x - z) * tw,
    origY + (x + z) * th - y * bh
  ];
  for (const pl of placements) {
    const col = getModuleWireColor(pl.module);
    const [x0, y0, z0] = pl.from;
    const x1 = pl.to[0] + 1;
    const y1 = pl.to[1] + 1;
    const z1 = pl.to[2] + 1;
    const b00 = proj(x0, y0, z0);
    const b10 = proj(x1, y0, z0);
    const b11 = proj(x1, y0, z1);
    const b01 = proj(x0, y0, z1);
    const t00 = proj(x0, y1, z0);
    const t10 = proj(x1, y1, z0);
    const t11 = proj(x1, y1, z1);
    const t01 = proj(x0, y1, z1);
    const edges = [
      [b00, b10],
      [b10, b11],
      [b11, b01],
      [b01, b00],
      [t00, t10],
      [t10, t11],
      [t11, t01],
      [t01, t00],
      [b00, t00],
      [b10, t10],
      [b11, t11],
      [b01, t01]
    ];
    for (const [pA, pB] of edges) {
      isoPanel.drawLine(pA[0], pA[1], pB[0], pB[1], col);
    }
  }
  isoPanel.drawRectOutline(0, 0, panelW, panelH, [45, 58, 82, 255]);
  isoPanel.drawText(8, 7, "ISO SE 3D MASSING", [215, 228, 248, 255], 1);
  sheet.blit(isoPanel, 646, 52);
  return sheet.toPng();
}
function renderFocusRegionPng(world, from, to, options = {}) {
  const x0 = Math.max(0, Math.min(from[0], to[0]));
  const y0 = Math.max(0, Math.min(from[1], to[1]));
  const z0 = Math.max(0, Math.min(from[2], to[2]));
  const x1 = Math.min(world.size[0] - 1, Math.max(from[0], to[0]));
  const y1 = Math.min(world.size[1] - 1, Math.max(from[1], to[1]));
  const z1 = Math.min(world.size[2] - 1, Math.max(from[2], to[2]));
  const subGrid = world.extractSubGrid([x0, y0, z0], [x1, y1, z1]);
  const shiftedIssues = (options.issues ?? []).filter((iss) => {
    if (!iss.pos) return false;
    const [ix, iy, iz] = iss.pos;
    return ix >= x0 && ix <= x1 && iy >= y0 && iy <= y1 && iz >= z0 && iz <= z1;
  }).map((iss) => ({
    ...iss,
    pos: [iss.pos[0] - x0, iss.pos[1] - y0, iss.pos[2] - z0]
  }));
  return renderContactSheetPng(subGrid, {
    ...options,
    issues: shiftedIssues
  });
}
function detectDistinctFloorYs(grid, zones) {
  const ySet = /* @__PURE__ */ new Set();
  if (zones) {
    for (const z of Object.values(zones)) {
      if (z.kind === "room" || z.kind === "hallway" || z.kind === "stairwell") {
        ySet.add(z.floorY ?? z.from[1]);
      }
    }
  }
  if (ySet.size > 0) {
    return [...ySet].sort((a, b) => a - b);
  }
  const [sx, sy, sz] = grid.size;
  const counts = new Int32Array(sy);
  for (let y = 1; y < sy - 2; y++) {
    for (let z = 1; z < sz - 1; z++) {
      for (let x = 1; x < sx - 1; x++) {
        if (!grid.isAir(x, y - 1, z) && isAirName(grid.getName(x, y, z)) && isAirName(grid.getName(x, y + 1, z))) {
          counts[y]++;
        }
      }
    }
  }
  const peak = Math.max(8, ...Array.from(counts));
  const selected = [];
  for (let y = 1; y < sy - 2; y++) {
    if (counts[y] >= Math.max(10, Math.floor(peak * 0.25))) {
      if (selected.length === 0 || y - selected[selected.length - 1] >= 3) {
        selected.push(y);
      }
    }
  }
  return selected.length > 0 ? selected : [autoCutawayY(grid)];
}
function renderFloorPlanPng(grid, floorY, options = {}) {
  const width = 800;
  const height = 800;
  const canvas = new RgbaCanvas(width, height, [15, 21, 34, 255]);
  const [sx, sy, sz] = grid.size;
  const scale = Math.max(4, Math.min(36, Math.floor(Math.min((width - 48) / sx, (height - 84) / sz))));
  const offX = Math.floor((width - sx * scale) * 0.5);
  const offY = 48 + Math.floor((height - 64 - sz * scale) * 0.5);
  const yFloorSlab = Math.max(0, floorY - 1);
  const yWall = Math.min(sy - 1, floorY + 1);
  const yFeet = Math.min(sy - 1, floorY);
  for (let z = 0; z < sz; z++) {
    for (let x = 0; x < sx; x++) {
      const px = offX + x * scale;
      const py = offY + z * scale;
      const floorSt = grid.get(x, yFloorSlab, z);
      if (!isAirName(floorSt.name)) {
        const fi = getBlockColorInfo(floorSt);
        canvas.fillRect(px, py, scale, scale, [fi.r, fi.g, fi.b, 145]);
      }
      const feetSt = grid.get(x, yFeet, z);
      const wallSt = grid.get(x, yWall, z);
      if (!isAirName(wallSt.name) && wallSt.name !== "minecraft:torch" && !wallSt.name.endsWith("_lantern")) {
        const wi = getBlockColorInfo(wallSt);
        const factor = wallSt.name.endsWith("_door") ? 1.15 : 0.72;
        const [r, g, b] = shadeRgb(wi.r, wi.g, wi.b, factor);
        canvas.fillRect(px, py, scale, scale, [r, g, b, wi.alpha]);
      } else if (!isAirName(feetSt.name)) {
        const ki = getBlockColorInfo(feetSt);
        canvas.fillRect(px, py, scale, scale, [ki.r, ki.g, ki.b, ki.alpha]);
        if (feetSt.name.endsWith("_stairs")) {
          canvas.drawRectOutline(px, py, scale, scale, [250, 204, 21, 210]);
        }
      }
      if (options.spatial && isAirName(feetSt.name) && !isAirName(floorSt.name)) {
        const rIdx = grid.index(x, yFeet, z);
        if (options.spatial.reachableMask[rIdx] === 1) {
          canvas.fillRect(px, py, scale, scale, [56, 189, 248, 22]);
        }
      }
    }
  }
  if (options.zones) {
    const palette = [
      [56, 189, 248, 230],
      [52, 211, 153, 230],
      [251, 146, 60, 230],
      [192, 132, 252, 230],
      [250, 204, 21, 230]
    ];
    let zIdx = 0;
    for (const [zName, zone] of Object.entries(options.zones)) {
      const fy = zone.floorY ?? zone.from[1];
      if (floorY < zone.from[1] - 1 || fy !== floorY && (floorY < zone.from[1] || floorY > zone.to[1])) {
        continue;
      }
      const col = palette[zIdx % palette.length];
      zIdx++;
      const zx = offX + zone.from[0] * scale;
      const zy = offY + zone.from[2] * scale;
      const zw = Math.max(4, (zone.to[0] - zone.from[0] + 1) * scale);
      const zd = Math.max(4, (zone.to[2] - zone.from[2] + 1) * scale);
      canvas.drawRectOutline(zx, zy, zw, zd, col);
      const tag = zName.slice(0, 14);
      canvas.fillRect(zx + 2, zy + 2, tag.length * 6 + 6, 11, [11, 15, 24, 220]);
      canvas.drawText(zx + 5, zy + 4, tag, col, 1);
      if (zone.openings) {
        for (const op of zone.openings) {
          const ox = offX + Math.round((op.pos[0] + 0.5) * scale);
          const oz = offY + Math.round((op.pos[2] + 0.5) * scale);
          canvas.fillRect(ox - 3, oz - 3, 7, 7, [34, 197, 94, 235]);
        }
      }
    }
  }
  if (options.showMarkers !== false && options.issues) {
    for (const iss of options.issues) {
      if (!iss.pos) continue;
      if (Math.abs(iss.pos[1] - floorY) > 3) continue;
      const px = offX + Math.round((iss.pos[0] + 0.5) * scale);
      const py = offY + Math.round((iss.pos[2] + 0.5) * scale);
      drawMarkerDiamond(
        canvas,
        px,
        py,
        iss.severity === "error" ? [244, 63, 94, 245] : [245, 158, 11, 235],
        Math.max(4, Math.floor(scale * 0.45))
      );
    }
  }
  canvas.fillRect(0, 0, width, 36, [11, 15, 24, 255]);
  canvas.drawText(
    14,
    12,
    `${(options.buildName ?? "BUILD").toUpperCase()} - FLOOR PLAN Y=${floorY}`,
    [226, 236, 248, 255],
    2
  );
  return canvas.toPng();
}
function renderSplitViewsPngs(grid, options = {}) {
  const out = [];
  const w = 800;
  const h = 600;
  const showMarkers = options.showMarkers !== false;
  const isoAngles = [
    { view: "iso-se", filename: "ext_iso_se.png", label: "ISO SE (FRONT/RIGHT)" },
    { view: "iso-sw", filename: "ext_iso_sw.png", label: "ISO SW (FRONT/LEFT)" },
    { view: "iso-nw", filename: "ext_iso_nw.png", label: "ISO NW (REAR/LEFT)" }
  ];
  for (const a of isoAngles) {
    const panel = renderIsoPanel(grid, w, h, a.view, grid.size[1] - 1, a.label, options.issues, showMarkers);
    out.push({ filename: a.filename, label: a.label, png: panel.toPng() });
  }
  const topPanel = renderTopPlanPanel(grid, 800, 800, "TOP PLAN", options.issues, showMarkers);
  out.push({ filename: "ext_top.png", label: "TOP PLAN", png: topPanel.toPng() });
  const midZ = Math.floor(grid.size[2] / 2);
  const secPanel = renderSectionZPanel(grid, w, h, midZ, `SECTION Z=${midZ}`, options.issues, showMarkers);
  out.push({ filename: `section_z${midZ}.png`, label: `SECTION Z=${midZ}`, png: secPanel.toPng() });
  const floorYs = detectDistinctFloorYs(grid, options.zones);
  for (const fy of floorYs) {
    out.push({
      filename: `floor_y${fy}.png`,
      label: `FLOOR PLAN Y=${fy}`,
      png: renderFloorPlanPng(grid, fy, {
        buildName: options.buildName,
        zones: options.zones,
        spatial: options.spatial,
        issues: options.issues,
        showMarkers
      })
    });
  }
  return out;
}

// src/core/render/perspective-renderer.ts
function clampByte2(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}
function isOpaqueEyeBlocker(state) {
  if (isAirName(state.name)) return false;
  const info = getBlockColorInfo(state);
  if (info.alpha < 255) return false;
  if (state.name.endsWith("_carpet") || state.name.endsWith("_pressure_plate") || state.name.includes("torch") || state.name.endsWith("_sign") || state.name.endsWith("_banner") || state.name.endsWith("_button") || state.name.endsWith("rail")) {
    return false;
  }
  return info.shape === "cube" || info.shape === "slab_top" || info.shape === "slab_bottom" || info.shape === "stair";
}
function nudgeCameraToAir(volume, pos) {
  const bx = Math.floor(pos[0]);
  const by = Math.floor(pos[1]);
  const bz = Math.floor(pos[2]);
  if (!volume.inBounds(bx, by, bz) || !isOpaqueEyeBlocker(volume.get(bx, by, bz))) {
    return { pos: [...pos], wasNudged: false };
  }
  const candidateOffsets = [];
  for (const dy of [0, 0.5, -0.5, 1]) {
    for (let r = 0.5; r <= 1.8; r += 0.5) {
      for (const [dx, dz] of [
        [r, 0],
        [-r, 0],
        [0, r],
        [0, -r],
        [r, r],
        [-r, r],
        [r, -r],
        [-r, -r]
      ]) {
        candidateOffsets.push([dx, dy, dz]);
      }
    }
  }
  for (const [dx, dy, dz] of candidateOffsets) {
    const nx = pos[0] + dx;
    const ny = pos[1] + dy;
    const nz = pos[2] + dz;
    const ix = Math.floor(nx);
    const iy = Math.floor(ny);
    const iz = Math.floor(nz);
    if (!volume.inBounds(ix, iy, iz)) continue;
    if (!isOpaqueEyeBlocker(volume.get(ix, iy, iz))) {
      return { pos: [nx, ny, nz], wasNudged: true };
    }
  }
  return { pos: [...pos], wasNudged: false };
}
function intersectRayAabb(ox, oy, oz, invX, invY, invZ, minX, minY, minZ, maxX, maxY, maxZ) {
  const tx1 = (minX - ox) * invX;
  const tx2 = (maxX - ox) * invX;
  let tMinX = Math.min(tx1, tx2);
  let tMaxX = Math.max(tx1, tx2);
  const ty1 = (minY - oy) * invY;
  const ty2 = (maxY - oy) * invY;
  const tMinY = Math.min(ty1, ty2);
  const tMaxY = Math.max(ty1, ty2);
  const tz1 = (minZ - oz) * invZ;
  const tz2 = (maxZ - oz) * invZ;
  const tMinZ = Math.min(tz1, tz2);
  const tMaxZ = Math.max(tz1, tz2);
  let tEnter = tMinX;
  let axis = 0;
  if (tMinY > tEnter) {
    tEnter = tMinY;
    axis = 1;
  }
  if (tMinZ > tEnter) {
    tEnter = tMinZ;
    axis = 2;
  }
  const tExit = Math.min(tMaxX, tMaxY, tMaxZ);
  if (tExit < 0 || tEnter > tExit || tExit < 1e-5) {
    return null;
  }
  const t = Math.max(0, tEnter);
  const hx = ox + 1 / invX * t;
  const hy = oy + 1 / invY * t;
  const hz = oz + 1 / invZ * t;
  let nx = 0;
  let ny = 0;
  let nz = 0;
  let u = 0.5;
  let v = 0.5;
  const dx = 1 / invX;
  const dy = 1 / invY;
  const dz = 1 / invZ;
  if (axis === 0) {
    nx = dx > 0 ? -1 : 1;
    u = hz - minZ;
    v = hy - minY;
  } else if (axis === 1) {
    ny = dy > 0 ? -1 : 1;
    u = hx - minX;
    v = hz - minZ;
  } else {
    nz = dz > 0 ? -1 : 1;
    u = hx - minX;
    v = hy - minY;
  }
  return {
    t,
    nx,
    ny,
    nz,
    u: Math.max(0, Math.min(1, u)),
    v: Math.max(0, Math.min(1, v))
  };
}
function getStairBoxes(state) {
  const isTop = state.properties.half === "top";
  const baseBox = isTop ? [0, 0.5, 0, 1, 1, 1] : [0, 0, 0, 1, 0.5, 1];
  const stepY0 = isTop ? 0 : 0.5;
  const stepY1 = isTop ? 0.5 : 1;
  const facing = state.properties.facing ?? "north";
  let stepBox;
  switch (facing) {
    case "east":
      stepBox = [0.5, stepY0, 0, 1, stepY1, 1];
      break;
    case "west":
      stepBox = [0, stepY0, 0, 0.5, stepY1, 1];
      break;
    case "south":
      stepBox = [0, stepY0, 0.5, 1, stepY1, 1];
      break;
    default:
      stepBox = [0, stepY0, 0, 1, stepY1, 0.5];
      break;
  }
  return [baseBox, stepBox];
}
function getDoorBox(state) {
  const facing = state.properties.facing ?? "south";
  if (state.properties.open === "true") {
    const hingeLeft = state.properties.hinge !== "right";
    if (facing === "south" || facing === "north") {
      return hingeLeft ? [0, 0, 0, 0.18, 1, 1] : [0.82, 0, 0, 1, 1, 1];
    }
    return hingeLeft ? [0, 0, 0, 1, 1, 0.18] : [0, 0, 0.82, 1, 1, 1];
  }
  switch (facing) {
    case "south":
      return [0, 0, 0.82, 1, 1, 1];
    case "north":
      return [0, 0, 0, 1, 1, 0.18];
    case "east":
      return [0.82, 0, 0, 1, 1, 1];
    default:
      return [0, 0, 0, 0.18, 1, 1];
  }
}
function intersectVoxelSubShape(state, shape, ox, oy, oz, vx, vy, vz, invX, invY, invZ) {
  const lx = ox - vx;
  const ly = oy - vy;
  const lz = oz - vz;
  let boxes;
  const short = state.name.replace(/^minecraft:/, "");
  if (short.endsWith("_door")) {
    boxes = [getDoorBox(state)];
  } else if (short.endsWith("_trapdoor")) {
    boxes = state.properties.open === "true" ? [getDoorBox(state)] : [[0, 0, 0, 1, 0.18, 1]];
  } else if (shape === "slab_bottom") {
    boxes = [[0, 0, 0, 1, 0.5, 1]];
  } else if (shape === "slab_top") {
    boxes = [[0, 0.5, 0, 1, 1, 1]];
  } else if (shape === "stair") {
    boxes = getStairBoxes(state);
  } else if (short.endsWith("rail") && state.properties.shape?.startsWith("ascending_")) {
    const sh = state.properties.shape;
    boxes = [];
    for (let s = 0; s < 4; s++) {
      const t0 = s * 0.25;
      const t1 = (s + 1) * 0.25;
      const y0 = t0;
      const y1 = Math.min(1, y0 + 0.14);
      if (sh === "ascending_east") boxes.push([t0, y0, 0, t1, y1, 1]);
      else if (sh === "ascending_west") boxes.push([1 - t1, y0, 0, 1 - t0, y1, 1]);
      else if (sh === "ascending_south") boxes.push([0, y0, t0, 1, y1, t1]);
      else boxes.push([0, y0, 1 - t1, 1, y1, 1 - t0]);
    }
  } else if (shape === "flat") {
    boxes = [[0, 0, 0, 1, 0.08, 1]];
  } else if (shape === "thin") {
    if (short.includes("lantern")) {
      boxes = [[0.28, 0.05, 0.28, 0.72, 0.78, 0.72]];
    } else if (short.includes("torch")) {
      boxes = [[0.42, 0, 0.42, 0.58, 0.68, 0.58]];
    } else if (short.endsWith("_pane") || short === "iron_bars") {
      const ew = state.properties.east === "true" || state.properties.west === "true";
      const ns = state.properties.north === "true" || state.properties.south === "true";
      if (ew && !ns) {
        boxes = [[0, 0, 0.43, 1, 1, 0.57]];
      } else if (ns && !ew) {
        boxes = [[0.43, 0, 0, 0.57, 1, 1]];
      } else {
        boxes = [[0.38, 0, 0.38, 0.62, 1, 0.62]];
      }
    } else {
      boxes = [[0.25, 0, 0.25, 0.75, 1, 0.75]];
    }
  } else {
    boxes = [[0, 0, 0, 1, 1, 1]];
  }
  let best = null;
  for (const b of boxes) {
    const hit = intersectRayAabb(
      lx,
      ly,
      lz,
      invX,
      invY,
      invZ,
      b[0],
      b[1],
      b[2],
      b[3],
      b[4],
      b[5]
    );
    if (hit && (!best || hit.t < best.t)) {
      best = hit;
    }
  }
  return best;
}
function sampleLightNear(volume, lightGrid, vx, vy, vz, nx, ny, nz) {
  if (!lightGrid) return 12;
  const [sx, sy, sz] = volume.size;
  const sxPos = vx + Math.round(nx);
  const syPos = vy + Math.round(ny);
  const szPos = vz + Math.round(nz);
  if (sxPos >= 0 && sxPos < sx && syPos >= 0 && syPos < sy && szPos >= 0 && szPos < sz) {
    return lightGrid[sxPos + szPos * sx + syPos * sx * sz];
  }
  return 10;
}
function renderPerspectiveCanvas(volume, shot, options = {}) {
  const width = Math.max(160, Math.min(1600, shot.width ?? 800));
  const height = Math.max(120, Math.min(1200, shot.height ?? 540));
  const fovDeg = Math.max(30, Math.min(125, shot.fov ?? 85));
  const maxDist = Math.max(16, shot.maxDist ?? 120);
  const nudged = nudgeCameraToAir(volume, shot.pos);
  const eyeX = nudged.pos[0];
  const eyeY = nudged.pos[1];
  const eyeZ = nudged.pos[2];
  let fwdX = 0;
  let fwdY = 0;
  let fwdZ = 1;
  let yawLabel = shot.yaw ?? 0;
  let pitchLabel = shot.pitch ?? -8;
  if (shot.lookAt) {
    const dx = shot.lookAt[0] - eyeX;
    const dy = shot.lookAt[1] - eyeY;
    const dz = shot.lookAt[2] - eyeZ;
    const len = Math.hypot(dx, dy, dz) || 1;
    fwdX = dx / len;
    fwdY = dy / len;
    fwdZ = dz / len;
    yawLabel = Math.round((Math.atan2(-fwdX, fwdZ) * 180 / Math.PI + 360) % 360);
    pitchLabel = Math.round(Math.asin(Math.max(-1, Math.min(1, fwdY))) * 180 / Math.PI);
  } else {
    const yawRad = (shot.yaw ?? 0) * Math.PI / 180;
    const pitchRad = Math.max(-85, Math.min(85, shot.pitch ?? -8)) * Math.PI / 180;
    const cp = Math.cos(pitchRad);
    fwdX = -Math.sin(yawRad) * cp;
    fwdY = Math.sin(pitchRad);
    fwdZ = Math.cos(yawRad) * cp;
  }
  let rightX = -fwdZ;
  let rightZ = fwdX;
  const rLen = Math.hypot(rightX, rightZ);
  if (rLen < 1e-5) {
    rightX = 1;
    rightZ = 0;
  } else {
    rightX /= rLen;
    rightZ /= rLen;
  }
  const rightY = 0;
  const upX = rightY * fwdZ - rightZ * fwdY;
  const upY = rightZ * fwdX - rightX * fwdZ;
  const upZ = rightX * fwdY - rightY * fwdX;
  let lightGrid = options.lightGrid ?? null;
  if (!lightGrid && volume instanceof VoxelGrid) {
    lightGrid = computeLightGrid(volume);
  }
  const [sx, sy, sz] = volume.size;
  const canvas = new RgbaCanvas(width, height, [14, 20, 32, 255]);
  const hudH = shot.showHud !== false ? 26 : 0;
  const aspect = width / height;
  const tanHalfFovX = Math.tan(fovDeg * Math.PI / 360);
  const tanHalfFovY = tanHalfFovX / aspect;
  for (let py = hudH; py < height; py++) {
    const ndcY = 1 - (py + 0.5) / height * 2;
    const skyT = Math.max(0, Math.min(1, 0.5 + ndcY * 0.5));
    const skyR = clampByte2(24 + skyT * 52);
    const skyG = clampByte2(34 + skyT * 82);
    const skyB = clampByte2(54 + skyT * 116);
    for (let px = 0; px < width; px++) {
      const ndcX = (px + 0.5) / width * 2 - 1;
      const sxOff = ndcX * tanHalfFovX;
      const syOff = ndcY * tanHalfFovY;
      let dirX = fwdX + rightX * sxOff + upX * syOff;
      let dirY = fwdY + rightY * sxOff + upY * syOff;
      let dirZ = fwdZ + rightZ * sxOff + upZ * syOff;
      const dLen = Math.hypot(dirX, dirY, dirZ) || 1;
      dirX /= dLen;
      dirY /= dLen;
      dirZ /= dLen;
      const invX = Math.abs(dirX) < 1e-8 ? 1e8 : 1 / dirX;
      const invY = Math.abs(dirY) < 1e-8 ? 1e8 : 1 / dirY;
      const invZ = Math.abs(dirZ) < 1e-8 ? 1e8 : 1 / dirZ;
      let startT = 0;
      if (eyeX < 0 || eyeX >= sx || eyeY < 0 || eyeY >= sy || eyeZ < 0 || eyeZ >= sz) {
        const entryHit = intersectRayAabb(eyeX, eyeY, eyeZ, invX, invY, invZ, 0, 0, 0, sx, sy, sz);
        if (!entryHit) {
          canvas.setPixel(px, py, skyR, skyG, skyB, 255);
          continue;
        }
        startT = Math.max(0, entryHit.t + 1e-4);
      }
      const ox = eyeX + dirX * startT;
      const oy = eyeY + dirY * startT;
      const oz = eyeZ + dirZ * startT;
      let vx = Math.floor(ox);
      let vy = Math.floor(oy);
      let vz = Math.floor(oz);
      const stepX = dirX >= 0 ? 1 : -1;
      const stepY = dirY >= 0 ? 1 : -1;
      const stepZ = dirZ >= 0 ? 1 : -1;
      const tDeltaX = Math.abs(invX);
      const tDeltaY = Math.abs(invY);
      const tDeltaZ = Math.abs(invZ);
      let tMaxX = (dirX >= 0 ? vx + 1 - ox : ox - vx) * tDeltaX;
      let tMaxY = (dirY >= 0 ? vy + 1 - oy : oy - vy) * tDeltaY;
      let tMaxZ = (dirZ >= 0 ? vz + 1 - oz : oz - vz) * tDeltaZ;
      let accR = 0;
      let accG = 0;
      let accB = 0;
      let accA = 0;
      let marched = startT;
      while (marched < maxDist && vx >= 0 && vx < sx && vy >= 0 && vy < sy && vz >= 0 && vz < sz) {
        if (!volume.isAir(vx, vy, vz)) {
          const st = volume.get(vx, vy, vz);
          const info = getBlockColorInfo(st);
          const subHit = intersectVoxelSubShape(st, info.shape, eyeX, eyeY, eyeZ, vx, vy, vz, invX, invY, invZ);
          if (subHit && subHit.t < maxDist) {
            let faceShade = 0.85;
            if (subHit.ny > 0.5) faceShade = 1;
            else if (subHit.ny < -0.5) faceShade = 0.62;
            else if (Math.abs(subHit.nz) > 0.5) faceShade = 0.87;
            else if (Math.abs(subHit.nx) > 0.5) faceShade = 0.75;
            const lightLvl = info.emissive ? 15 : Math.max(
              sampleLightNear(volume, lightGrid, vx, vy, vz, subHit.nx, subHit.ny, subHit.nz),
              lightGrid ? lightGrid[vx + vz * sx + vy * sx * sz] : 10
            );
            const lightFactor = info.emissive ? 1.08 : 0.24 + 0.76 * (lightLvl / 15);
            const warmthR = info.emissive ? 1.05 : lightLvl > 0 && lightGrid ? 1 + 0.06 * (lightLvl / 15) : 0.94;
            const warmthB = info.emissive ? 0.95 : lightLvl > 0 && lightGrid ? 1 - 0.03 * (lightLvl / 15) : 1.06;
            const edgeLine = subHit.u < 0.035 || subHit.u > 0.965 || subHit.v < 0.035 || subHit.v > 0.965 ? 0.9 : 1;
            const distFog = Math.min(0.32, subHit.t / maxDist * 0.28);
            const baseR = clampByte2(info.r * faceShade * lightFactor * warmthR * edgeLine);
            const baseG = clampByte2(info.g * faceShade * lightFactor * edgeLine);
            const baseB = clampByte2(info.b * faceShade * lightFactor * warmthB * edgeLine);
            const litR = baseR * (1 - distFog) + skyR * distFog;
            const litG = baseG * (1 - distFog) + skyG * distFog;
            const litB = baseB * (1 - distFog) + skyB * distFog;
            const srcA = info.alpha / 255;
            const contrib = (1 - accA) * srcA;
            accR += litR * contrib;
            accG += litG * contrib;
            accB += litB * contrib;
            accA += contrib;
            if (accA >= 0.97) {
              accA = 1;
              break;
            }
          }
        }
        if (tMaxX < tMaxY && tMaxX < tMaxZ) {
          marched = startT + tMaxX;
          vx += stepX;
          tMaxX += tDeltaX;
        } else if (tMaxY < tMaxZ) {
          marched = startT + tMaxY;
          vy += stepY;
          tMaxY += tDeltaY;
        } else {
          marched = startT + tMaxZ;
          vz += stepZ;
          tMaxZ += tDeltaZ;
        }
      }
      if (accA < 1) {
        const rem = 1 - accA;
        accR += skyR * rem;
        accG += skyG * rem;
        accB += skyB * rem;
      }
      canvas.setPixel(px, py, clampByte2(accR), clampByte2(accG), clampByte2(accB), 255);
    }
  }
  if (shot.showMarkers && options.issues && options.issues.length > 0) {
    for (const iss of options.issues) {
      const ix = iss.pos[0] + 0.5 - eyeX;
      const iy = iss.pos[1] + 0.5 - eyeY;
      const iz = iss.pos[2] + 0.5 - eyeZ;
      const zCam = ix * fwdX + iy * fwdY + iz * fwdZ;
      if (zCam <= 0.4 || zCam > 32) continue;
      const xCam = ix * rightX + iy * rightY + iz * rightZ;
      const yCam = ix * upX + iy * upY + iz * upZ;
      const px = Math.round((xCam / (zCam * tanHalfFovX) * 0.5 + 0.5) * width);
      const py = Math.round((0.5 - yCam / (zCam * tanHalfFovY) * 0.5) * height);
      if (px < 4 || px >= width - 4 || py < hudH + 4 || py >= height - 4) continue;
      const col = iss.severity === "error" ? [244, 63, 94, 235] : [245, 158, 11, 225];
      canvas.fillRect(px - 3, py - 3, 7, 7, [col[0], col[1], col[2], col[3]]);
      canvas.drawRectOutline(px - 4, py - 4, 9, 9, [255, 255, 255, 230]);
    }
  }
  if (hudH > 0) {
    canvas.fillRect(0, 0, width, hudH, [12, 16, 26, 235]);
    canvas.drawLine(0, hudH - 1, width, hudH - 1, [45, 58, 82, 255]);
    const posStr = `${eyeX.toFixed(1)},${eyeY.toFixed(1)},${eyeZ.toFixed(1)}`;
    const tag = (shot.label || shot.id).slice(0, 26);
    const nudgeNote = nudged.wasNudged ? " [NUDGED]" : "";
    const zoneStr = options.zoneName ? ` | ${options.zoneName}` : "";
    canvas.drawText(
      8,
      9,
      `${tag} | POS ${posStr} | YAW ${yawLabel} P ${pitchLabel}${zoneStr}${nudgeNote}`,
      [226, 236, 248, 255],
      1
    );
  }
  return {
    canvas,
    adjustedPos: nudged.pos,
    wasNudged: nudged.wasNudged
  };
}
function renderPerspectivePng(volume, shot, options = {}) {
  const res = renderPerspectiveCanvas(volume, shot, options);
  return {
    png: res.canvas.toPng(),
    adjustedPos: res.adjustedPos,
    wasNudged: res.wasNudged
  };
}

// src/core/render/interior-cameras.ts
function parseCardinalYaw(dir) {
  switch (dir.trim().toLowerCase()) {
    case "south":
    case "s":
      return 0;
    case "sw":
    case "southwest":
      return 45;
    case "west":
    case "w":
      return 90;
    case "nw":
    case "northwest":
      return 135;
    case "north":
    case "n":
      return 180;
    case "ne":
    case "northeast":
      return 225;
    case "east":
    case "e":
      return 270;
    case "se":
    case "southeast":
      return 315;
    default:
      return null;
  }
}
function parseTuple3(raw) {
  const parts = raw.split(",").map((s) => Number(s.trim()));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    throw new Error(`Invalid 3D vector "${raw}". Expected "x,y,z".`);
  }
  return [parts[0], parts[1], parts[2]];
}
function parseShotSpecString(raw, index) {
  const tokens = [];
  const regex = /(\w+="[^"]*"|\w+=\S+)/g;
  let match;
  while ((match = regex.exec(raw)) !== null) {
    tokens.push(match[1]);
  }
  let pos = null;
  let lookAt;
  let yaw;
  let pitch = -8;
  let fov = 85;
  let outFilename = `shot_${index + 1}.png`;
  let label;
  for (const tok of tokens) {
    const eq = tok.indexOf("=");
    const key = tok.slice(0, eq).toLowerCase();
    let val = tok.slice(eq + 1);
    if (val.startsWith('"') && val.endsWith('"')) {
      val = val.slice(1, -1);
    }
    if (key === "pos") pos = parseTuple3(val);
    else if (key === "lookat") lookAt = parseTuple3(val);
    else if (key === "dir") {
      const y = parseCardinalYaw(val);
      if (y === null) throw new Error(`Unknown dir "${val}" in --shot`);
      yaw = y;
    } else if (key === "yaw") yaw = Number(val);
    else if (key === "pitch") pitch = Number(val);
    else if (key === "fov") fov = Number(val);
    else if (key === "out") outFilename = val.endsWith(".png") ? val : `${val}.png`;
    else if (key === "label") label = val;
  }
  if (!pos) {
    throw new Error(`--shot "${raw}" must specify pos=x,y,z`);
  }
  const cleanId = outFilename.replace(/\.png$/i, "");
  return {
    id: cleanId,
    label: label ?? cleanId.toUpperCase(),
    pos,
    lookAt,
    yaw: lookAt ? void 0 : yaw ?? 0,
    pitch,
    fov,
    outFilename
  };
}
function isAirOrTransparentForEye(volume, x, y, z) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  if (!volume.inBounds(ix, iy, iz)) return false;
  const st = volume.get(ix, iy, iz);
  if (isAirName(st.name)) return true;
  const info = getBlockColorInfo(st);
  return info.alpha < 255 || info.shape === "flat" || info.shape === "thin";
}
function rayClearDistance(volume, pos, target, maxSteps = 24) {
  const dx = target[0] - pos[0];
  const dy = target[1] - pos[1];
  const dz = target[2] - pos[2];
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-4) return 0;
  const ux = dx / len;
  const uy = dy / len;
  const uz = dz / len;
  for (let s = 0.5; s <= Math.min(len, maxSteps); s += 0.5) {
    if (!isAirOrTransparentForEye(volume, pos[0] + ux * s, pos[1] + uy * s, pos[2] + uz * s)) {
      return s;
    }
  }
  return Math.min(len, maxSteps);
}
function planRoomCameraShots(volume, zones, options = {}) {
  const wantedCorners = Math.max(1, Math.min(2, options.corners ?? 1));
  const filterSet = options.zoneFilter ? new Set(options.zoneFilter) : null;
  const shots = [];
  for (const [zName, zone] of Object.entries(zones)) {
    if (filterSet && !filterSet.has(zName)) continue;
    if (!filterSet && zone.kind !== "room" && zone.kind !== "hallway" && zone.kind !== "stairwell") {
      continue;
    }
    const baseFloorY = zone.floorY ?? zone.from[1];
    const eyeY = Math.min(zone.to[1] - 0.35, baseFloorY + 1.65);
    const ix0 = zone.from[0] + (zone.to[0] - zone.from[0] >= 4 ? 1.5 : 0.8);
    const ix1 = zone.to[0] - (zone.to[0] - zone.from[0] >= 4 ? 0.5 : 0.2);
    const iz0 = zone.from[2] + (zone.to[2] - zone.from[2] >= 4 ? 1.5 : 0.8);
    const iz1 = zone.to[2] - (zone.to[2] - zone.from[2] >= 4 ? 0.5 : 0.2);
    const cx = (zone.from[0] + zone.to[0] + 1) * 0.5;
    const cz = (zone.from[2] + zone.to[2] + 1) * 0.5;
    const lookTarget = [cx, baseFloorY + 1, cz];
    const candidates = [
      { pos: [ix0, eyeY, iz1], tag: "sw", score: 0 },
      { pos: [ix1, eyeY, iz0], tag: "ne", score: 0 },
      { pos: [ix1, eyeY, iz1], tag: "se", score: 0 },
      { pos: [ix0, eyeY, iz0], tag: "nw", score: 0 },
      // Secondary slightly inset corners in case corner pillars occupy the exact corner cell
      { pos: [Math.min(cx, ix0 + 1), eyeY, Math.max(cz, iz1 - 1)], tag: "sw_in", score: 0 },
      { pos: [Math.max(cx, ix1 - 1), eyeY, Math.min(cz, iz0 + 1)], tag: "ne_in", score: 0 }
    ];
    for (const c of candidates) {
      if (!isAirOrTransparentForEye(volume, c.pos[0], c.pos[1], c.pos[2])) {
        c.score = -1;
        continue;
      }
      c.score = rayClearDistance(volume, c.pos, lookTarget);
    }
    const ranked = candidates.filter((c) => c.score > 0).sort((a, b) => b.score - a.score);
    const fallback = ranked.length > 0 ? ranked.slice(0, wantedCorners) : [{ pos: [cx, eyeY, Math.min(iz1, cz + 1.2)], tag: "center" }];
    for (let i = 0; i < fallback.length; i++) {
      const pick = fallback[i];
      const suffix = fallback.length > 1 ? `_${pick.tag}` : "";
      const cleanSlug = zName.toLowerCase().replace(/[^a-z0-9-_]+/g, "_");
      shots.push({
        id: `${cleanSlug}${suffix}`,
        label: `ROOM: ${zName} (${pick.tag.toUpperCase()})`,
        pos: pick.pos,
        lookAt: lookTarget,
        fov: 88,
        width: options.width,
        height: options.height,
        zoneName: zName,
        outFilename: `room_${cleanSlug}${suffix}.png`
      });
    }
  }
  return shots;
}
function planStairCameraShots(volume, spatial, options = {}) {
  const shots = [];
  for (let i = 0; i < spatial.stairFlights.length; i++) {
    const fl = spatial.stairFlights[i];
    const bottomTread = fl.treads.find(([, ty]) => ty === fl.minY) ?? fl.treads[0];
    const topTread = fl.treads.find(([, ty]) => ty === fl.maxY) ?? fl.treads[fl.treads.length - 1];
    const entryBase = fl.bottomEntryPos ?? [bottomTread[0], fl.minY, bottomTread[2]];
    const dirToTreadX = bottomTread[0] - entryBase[0];
    const dirToTreadZ = bottomTread[2] - entryBase[2];
    const stepLen = Math.hypot(dirToTreadX, dirToTreadZ) || 1;
    let camX = entryBase[0] + 0.5 - dirToTreadX / stepLen * 1.2;
    const camY = entryBase[1] + 1.62;
    let camZ = entryBase[2] + 0.5 - dirToTreadZ / stepLen * 1.2;
    if (!isAirOrTransparentForEye(volume, camX, camY, camZ)) {
      camX = entryBase[0] + 0.5;
      camZ = entryBase[2] + 0.5;
    }
    shots.push({
      id: `stair_${i + 1}_bottom`,
      label: `STAIR #${i + 1} BOTTOM (Y=${fl.minY}..${fl.maxY})`,
      pos: [camX, camY, camZ],
      lookAt: [topTread[0] + 0.5, Math.min(fl.maxY + 1, fl.minY + 2.5), topTread[2] + 0.5],
      fov: 88,
      width: options.width,
      height: options.height,
      outFilename: `stair_${i + 1}_bottom.png`
    });
    const exitBase = fl.topExitPos ?? [topTread[0], fl.maxY + 1, topTread[2]];
    shots.push({
      id: `stair_${i + 1}_top`,
      label: `STAIR #${i + 1} TOP LANDING`,
      pos: [exitBase[0] + 0.5, exitBase[1] + 1.62, exitBase[2] + 0.5],
      lookAt: [bottomTread[0] + 0.5, bottomTread[1] + 0.5, bottomTread[2] + 0.5],
      fov: 88,
      width: options.width,
      height: options.height,
      outFilename: `stair_${i + 1}_top.png`
    });
  }
  return shots;
}

// src/core/render/interior-contact-sheet.ts
function renderInteriorContactSheetPng(grid, zones, spatial, issues, options = {}) {
  const interiorZones = Object.values(zones).filter(
    (z) => z.kind === "room" || z.kind === "hallway" || z.kind === "stairwell"
  );
  if (interiorZones.length === 0) return null;
  const primaryRoomShots = planRoomCameraShots(grid, zones, { corners: 1 });
  const selectedShots = [];
  const seenPosKeys = /* @__PURE__ */ new Set();
  const posKey = (p) => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)},${Math.round(p[2] * 2)}`;
  const pushUnique = (shot) => {
    if (selectedShots.length >= 6) return;
    const k = posKey(shot.pos);
    if (seenPosKeys.has(k)) return;
    seenPosKeys.add(k);
    selectedShots.push(shot);
  };
  for (const s of primaryRoomShots) pushUnique(s);
  if (selectedShots.length < 6) {
    const dualCornerShots = planRoomCameraShots(grid, zones, { corners: 2 });
    for (const s of dualCornerShots) pushUnique(s);
  }
  if (selectedShots.length < 6 && spatial.stairFlights.length > 0) {
    const stairShots = planStairCameraShots(grid, spatial);
    for (const s of stairShots) pushUnique(s);
  }
  if (selectedShots.length === 0) return null;
  const sheetW = 960;
  const sheetH = 640;
  const headerH = 30;
  const pad = 8;
  const cols = selectedShots.length === 1 ? 1 : selectedShots.length <= 4 ? 2 : 3;
  const rows = selectedShots.length <= 2 ? 1 : 2;
  const cellW = Math.floor((sheetW - pad * (cols + 1)) / cols);
  const cellH = Math.floor((sheetH - headerH - pad * (rows + 1)) / rows);
  const sheet = new RgbaCanvas(sheetW, sheetH, [12, 16, 26, 255]);
  sheet.fillRect(0, 0, sheetW, headerH, [16, 23, 38, 255]);
  sheet.drawLine(0, headerH - 1, sheetW, headerH - 1, [45, 62, 92, 255]);
  const title = `INTERIOR EYE-LEVEL QA: ${(options.buildName ?? "MCBUILD").slice(0, 42)} (${selectedShots.length} VIEWS)`;
  sheet.drawText(14, 12, title, [167, 243, 208, 255], 1);
  const lightGrid = computeLightGrid(grid);
  const labels = [];
  for (let i = 0; i < selectedShots.length; i++) {
    const shot = selectedShots[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const dstX = pad + col * (cellW + pad);
    const dstY = headerH + pad + row * (cellH + pad);
    const rendered = renderPerspectiveCanvas(
      grid,
      {
        ...shot,
        width: cellW,
        height: cellH,
        showHud: true,
        showMarkers: options.showMarkers !== false
      },
      {
        issues,
        lightGrid,
        zoneName: shot.zoneName
      }
    );
    sheet.blit(rendered.canvas, dstX, dstY);
    sheet.drawRectOutline(dstX, dstY, cellW, cellH, [52, 70, 102, 255]);
    labels.push(shot.label ?? shot.id);
  }
  return {
    png: sheet.toPng(),
    shotCount: selectedShots.length,
    labels
  };
}

// src/core/schematic/nbt-codec.ts
var nbtByte = (value) => ({ type: 1 /* Byte */, value: value | 0 });
var nbtShort = (value) => ({ type: 2 /* Short */, value: value | 0 });
var nbtInt = (value) => ({ type: 3 /* Int */, value: value | 0 });
var nbtLong = (value) => ({
  type: 4 /* Long */,
  value: typeof value === "bigint" ? BigInt.asIntN(64, value) : BigInt.asIntN(64, BigInt(Math.trunc(value)))
});
var nbtFloat = (value) => ({ type: 5 /* Float */, value });
var nbtDouble = (value) => ({ type: 6 /* Double */, value });
var nbtByteArray = (value) => ({
  type: 7 /* ByteArray */,
  value
});
var nbtString = (value) => ({ type: 8 /* String */, value });
var nbtList = (elemType, value) => ({
  type: 9 /* List */,
  elemType,
  value
});
var nbtCompound = (value) => ({
  type: 10 /* Compound */,
  value
});
var nbtIntArray = (value) => ({
  type: 11 /* IntArray */,
  value
});
var nbtLongArray = (value) => ({
  type: 12 /* LongArray */,
  value
});
var textEncoder = new TextEncoder();
var textDecoder = new TextDecoder("utf-8");
var BinaryWriter = class {
  buf;
  view;
  offset = 0;
  constructor(initialCapacity = 4096) {
    this.buf = new Uint8Array(initialCapacity);
    this.view = new DataView(this.buf.buffer);
  }
  ensure(extra) {
    const needed = this.offset + extra;
    if (needed <= this.buf.length) return;
    let nextLen = this.buf.length * 2;
    while (nextLen < needed) nextLen *= 2;
    const next = new Uint8Array(nextLen);
    next.set(this.buf);
    this.buf = next;
    this.view = new DataView(this.buf.buffer);
  }
  writeUint8(v) {
    this.ensure(1);
    this.buf[this.offset++] = v & 255;
  }
  writeInt8(v) {
    this.ensure(1);
    this.view.setInt8(this.offset++, v);
  }
  writeInt16(v) {
    this.ensure(2);
    this.view.setInt16(this.offset, v, false);
    this.offset += 2;
  }
  writeUint16(v) {
    this.ensure(2);
    this.view.setUint16(this.offset, v, false);
    this.offset += 2;
  }
  writeInt32(v) {
    this.ensure(4);
    this.view.setInt32(this.offset, v, false);
    this.offset += 4;
  }
  writeInt64(v) {
    this.ensure(8);
    this.view.setBigInt64(this.offset, BigInt.asIntN(64, v), false);
    this.offset += 8;
  }
  writeFloat32(v) {
    this.ensure(4);
    this.view.setFloat32(this.offset, v, false);
    this.offset += 4;
  }
  writeFloat64(v) {
    this.ensure(8);
    this.view.setFloat64(this.offset, v, false);
    this.offset += 8;
  }
  writeBytes(bytes) {
    this.ensure(bytes.length);
    this.buf.set(bytes, this.offset);
    this.offset += bytes.length;
  }
  writeString(str) {
    const encoded = textEncoder.encode(str);
    this.writeUint16(encoded.length);
    this.writeBytes(encoded);
  }
  toUint8Array() {
    return this.buf.slice(0, this.offset);
  }
};
var BinaryReader = class {
  view;
  bytes;
  offset = 0;
  constructor(bytes) {
    this.bytes = bytes;
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }
  readUint8() {
    return this.bytes[this.offset++];
  }
  readInt8() {
    const v = this.view.getInt8(this.offset);
    this.offset += 1;
    return v;
  }
  readInt16() {
    const v = this.view.getInt16(this.offset, false);
    this.offset += 2;
    return v;
  }
  readUint16() {
    const v = this.view.getUint16(this.offset, false);
    this.offset += 2;
    return v;
  }
  readInt32() {
    const v = this.view.getInt32(this.offset, false);
    this.offset += 4;
    return v;
  }
  readInt64() {
    const v = this.view.getBigInt64(this.offset, false);
    this.offset += 8;
    return v;
  }
  readFloat32() {
    const v = this.view.getFloat32(this.offset, false);
    this.offset += 4;
    return v;
  }
  readFloat64() {
    const v = this.view.getFloat64(this.offset, false);
    this.offset += 8;
    return v;
  }
  readBytes(len) {
    const slice = this.bytes.subarray(this.offset, this.offset + len);
    this.offset += len;
    return slice;
  }
  readString() {
    const len = this.readUint16();
    return textDecoder.decode(this.readBytes(len));
  }
};
function writePayload(w, tag) {
  switch (tag.type) {
    case 1 /* Byte */:
      w.writeInt8(tag.value);
      break;
    case 2 /* Short */:
      w.writeInt16(tag.value);
      break;
    case 3 /* Int */:
      w.writeInt32(tag.value);
      break;
    case 4 /* Long */:
      w.writeInt64(tag.value);
      break;
    case 5 /* Float */:
      w.writeFloat32(tag.value);
      break;
    case 6 /* Double */:
      w.writeFloat64(tag.value);
      break;
    case 7 /* ByteArray */: {
      const arr = tag.value instanceof Uint8Array ? tag.value : new Uint8Array(tag.value.buffer, tag.value.byteOffset, tag.value.byteLength);
      w.writeInt32(arr.length);
      w.writeBytes(arr);
      break;
    }
    case 8 /* String */:
      w.writeString(tag.value);
      break;
    case 9 /* List */:
      w.writeUint8(tag.elemType);
      w.writeInt32(tag.value.length);
      for (const item of tag.value) {
        writePayload(w, item);
      }
      break;
    case 10 /* Compound */:
      for (const [k, v] of Object.entries(tag.value)) {
        w.writeUint8(v.type);
        w.writeString(k);
        writePayload(w, v);
      }
      w.writeUint8(0 /* End */);
      break;
    case 11 /* IntArray */:
      w.writeInt32(tag.value.length);
      for (let i = 0; i < tag.value.length; i++) {
        w.writeInt32(tag.value[i]);
      }
      break;
    case 12 /* LongArray */:
      w.writeInt32(tag.value.length);
      for (let i = 0; i < tag.value.length; i++) {
        w.writeInt64(tag.value[i]);
      }
      break;
  }
}
function readPayload(r, tagType) {
  switch (tagType) {
    case 1 /* Byte */:
      return nbtByte(r.readInt8());
    case 2 /* Short */:
      return nbtShort(r.readInt16());
    case 3 /* Int */:
      return nbtInt(r.readInt32());
    case 4 /* Long */:
      return nbtLong(r.readInt64());
    case 5 /* Float */:
      return nbtFloat(r.readFloat32());
    case 6 /* Double */:
      return nbtDouble(r.readFloat64());
    case 7 /* ByteArray */: {
      const len = r.readInt32();
      return nbtByteArray(new Uint8Array(r.readBytes(len)));
    }
    case 8 /* String */:
      return nbtString(r.readString());
    case 9 /* List */: {
      const elemType = r.readUint8();
      const len = r.readInt32();
      const items = [];
      for (let i = 0; i < len; i++) {
        items.push(readPayload(r, elemType));
      }
      return nbtList(elemType, items);
    }
    case 10 /* Compound */: {
      const obj = {};
      while (true) {
        const nextType = r.readUint8();
        if (nextType === 0 /* End */) break;
        const name = r.readString();
        obj[name] = readPayload(r, nextType);
      }
      return nbtCompound(obj);
    }
    case 11 /* IntArray */: {
      const len = r.readInt32();
      const arr = new Int32Array(len);
      for (let i = 0; i < len; i++) arr[i] = r.readInt32();
      return nbtIntArray(arr);
    }
    case 12 /* LongArray */: {
      const len = r.readInt32();
      const arr = new BigInt64Array(len);
      for (let i = 0; i < len; i++) arr[i] = r.readInt64();
      return nbtLongArray(arr);
    }
    default:
      throw new Error(`Unsupported NBT tag type: ${tagType}`);
  }
}
function encodeNbt(rootName, root, compressed = true) {
  const writer = new BinaryWriter();
  writer.writeUint8(10 /* Compound */);
  writer.writeString(rootName);
  writePayload(writer, root);
  const raw = writer.toUint8Array();
  return compressed ? pako.gzip(raw) : raw;
}
function decodeNbt(bytes) {
  const isGzip = bytes.length >= 2 && bytes[0] === 31 && bytes[1] === 139;
  const raw = isGzip ? pako.ungzip(bytes) : bytes;
  const reader = new BinaryReader(raw);
  const rootType = reader.readUint8();
  if (rootType !== 10 /* Compound */) {
    throw new Error(`Expected root TAG_Compound (10), got ${rootType}`);
  }
  const name = reader.readString();
  const root = readPayload(reader, 10 /* Compound */);
  return { name, root };
}

// src/core/schematic/litematic.ts
function tileEntityToNbt(te) {
  const obj = {
    x: nbtInt(te.pos[0]),
    y: nbtInt(te.pos[1]),
    z: nbtInt(te.pos[2]),
    id: nbtString(te.id)
  };
  if (te.signLines) {
    const msgs = te.signLines.slice(0, 4).map((l) => nbtString(JSON.stringify({ text: l })));
    while (msgs.length < 4) msgs.push(nbtString('""'));
    obj.front_text = nbtCompound({
      has_glowing_text: nbtByte(0),
      color: nbtString("black"),
      messages: nbtList(8 /* String */, msgs)
    });
  }
  if (te.items && te.items.length > 0) {
    obj.Items = nbtList(
      10 /* Compound */,
      te.items.map((it) => {
        const itemFields = {
          Slot: nbtByte(it.slot),
          id: nbtString(it.id.startsWith("minecraft:") ? it.id : `minecraft:${it.id}`),
          count: nbtInt(it.count)
        };
        if (it.customName) {
          itemFields.components = nbtCompound({
            "minecraft:custom_name": nbtString(JSON.stringify(it.customName))
          });
        }
        return nbtCompound(itemFields);
      })
    );
  }
  if (te.disabledSlots && te.disabledSlots.length > 0) {
    obj.disabled_slots = nbtList(
      3 /* Int */,
      te.disabledSlots.map((s) => nbtInt(s))
    );
  }
  if (te.spawnerMob) {
    const mobId = te.spawnerMob.startsWith("minecraft:") ? te.spawnerMob : `minecraft:${te.spawnerMob}`;
    obj.SpawnData = nbtCompound({
      entity: nbtCompound({ id: nbtString(mobId) })
    });
  }
  return nbtCompound(obj);
}
function nbtToTileEntity(tag, gridBlockName) {
  const v = tag.value;
  if (v.x?.type !== 3 /* Int */ || v.y?.type !== 3 /* Int */ || v.z?.type !== 3 /* Int */) {
    return null;
  }
  const pos = [v.x.value, v.y.value, v.z.value];
  const id = v.id?.type === 8 /* String */ ? v.id.value : gridBlockName;
  const te = { id, pos };
  if (v.front_text?.type === 10 /* Compound */) {
    const msgs = v.front_text.value.messages;
    if (msgs?.type === 9 /* List */) {
      te.signLines = msgs.value.map((m) => {
        if (m.type !== 8 /* String */) return "";
        try {
          const parsed = JSON.parse(m.value);
          return typeof parsed === "string" ? parsed : parsed?.text ?? "";
        } catch {
          return m.value;
        }
      });
    }
  }
  if (v.Items?.type === 9 /* List */) {
    te.items = [];
    for (const itemTag of v.Items.value) {
      if (itemTag.type !== 10 /* Compound */) continue;
      const iv = itemTag.value;
      const slot = iv.Slot?.type === 1 /* Byte */ ? iv.Slot.value : 0;
      const itemId = iv.id?.type === 8 /* String */ ? iv.id.value : "";
      const count = iv.count?.type === 3 /* Int */ ? iv.count.value : iv.Count?.type === 1 /* Byte */ ? iv.Count.value : 1;
      let customName;
      if (iv.components?.type === 10 /* Compound */) {
        const cn = iv.components.value["minecraft:custom_name"];
        if (cn?.type === 8 /* String */) {
          try {
            const parsed = JSON.parse(cn.value);
            customName = typeof parsed === "string" ? parsed : parsed?.text ?? cn.value;
          } catch {
            customName = cn.value;
          }
        }
      }
      if (itemId) te.items.push({ slot, id: itemId, count, ...customName ? { customName } : {} });
    }
  }
  if (v.disabled_slots?.type === 9 /* List */) {
    te.disabledSlots = v.disabled_slots.value.filter((t) => t.type === 3 /* Int */).map((t) => t.value);
  }
  if (v.SpawnData?.type === 10 /* Compound */) {
    const ent = v.SpawnData.value.entity;
    if (ent?.type === 10 /* Compound */ && ent.value.id?.type === 8 /* String */) {
      te.spawnerMob = ent.value.id.value.replace(/^minecraft:/, "");
    }
  }
  return te;
}
function packLitematicLongs(voxelIndices, bitsPerEntry) {
  const totalVoxels = voxelIndices.length;
  const numLongs = Math.ceil(totalVoxels * bitsPerEntry / 64);
  const unsigned = new BigUint64Array(numLongs);
  const bpe = BigInt(bitsPerEntry);
  const mask = (1n << bpe) - 1n;
  for (let i = 0; i < totalVoxels; i++) {
    const val = BigInt(voxelIndices[i]) & mask;
    if (val === 0n) continue;
    const bitOffset = i * bitsPerEntry;
    const wordIdx = Math.floor(bitOffset / 64);
    const bitInWord = bitOffset % 64;
    unsigned[wordIdx] |= val << BigInt(bitInWord) & 0xffffffffffffffffn;
    if (bitInWord + bitsPerEntry > 64) {
      unsigned[wordIdx + 1] |= val >> BigInt(64 - bitInWord);
    }
  }
  const signed = new BigInt64Array(numLongs);
  for (let i = 0; i < numLongs; i++) {
    signed[i] = BigInt.asIntN(64, unsigned[i]);
  }
  return signed;
}
function unpackLitematicLongs(words, totalVoxels, bitsPerEntry) {
  const out = new Uint16Array(totalVoxels);
  const bpe = BigInt(bitsPerEntry);
  const mask = (1n << bpe) - 1n;
  for (let i = 0; i < totalVoxels; i++) {
    const bitOffset = i * bitsPerEntry;
    const wordIdx = Math.floor(bitOffset / 64);
    const bitInWord = bitOffset % 64;
    const w0 = BigInt.asUintN(64, words[wordIdx] ?? 0n);
    let val;
    if (bitInWord + bitsPerEntry <= 64) {
      val = w0 >> BigInt(bitInWord) & mask;
    } else {
      const lowBits = 64 - bitInWord;
      const w1 = BigInt.asUintN(64, words[wordIdx + 1] ?? 0n);
      const lowPart = w0 >> BigInt(bitInWord);
      const highPart = w1 << BigInt(lowBits);
      val = (lowPart | highPart) & mask;
    }
    out[i] = Number(val);
  }
  return out;
}
function stateToPaletteNbt(state) {
  const keys = Object.keys(state.properties).sort();
  if (keys.length === 0) {
    return nbtCompound({ Name: nbtString(state.name) });
  }
  const propsObj = {};
  for (const k of keys) {
    propsObj[k] = nbtString(state.properties[k]);
  }
  return nbtCompound({
    Name: nbtString(state.name),
    Properties: nbtCompound(propsObj)
  });
}
function exportLitematic(grid, meta) {
  const [sx, sy, sz] = grid.size;
  const now = BigInt(meta.timeCreated ?? Date.now());
  const modified = BigInt(meta.timeModified ?? Date.now());
  const regionName = meta.regionName || meta.name || "Main";
  const bitsPerEntry = Math.max(2, Math.ceil(Math.log2(Math.max(2, grid.palette.length))));
  const packedLongs = packLitematicLongs(grid.data, bitsPerEntry);
  const paletteNbt = grid.palette.map(stateToPaletteNbt);
  const tileEntitiesNbt = Array.from(grid.tileEntities.values()).map(tileEntityToNbt);
  const regionTag = nbtCompound({
    Position: nbtCompound({ x: nbtInt(0), y: nbtInt(0), z: nbtInt(0) }),
    Size: nbtCompound({ x: nbtInt(sx), y: nbtInt(sy), z: nbtInt(sz) }),
    BlockStatePalette: nbtList(10 /* Compound */, paletteNbt),
    BlockStates: nbtLongArray(packedLongs),
    Entities: nbtList(10 /* Compound */, []),
    PendingBlockTicks: nbtList(10 /* Compound */, []),
    PendingFluidTicks: nbtList(10 /* Compound */, []),
    TileEntities: nbtList(10 /* Compound */, tileEntitiesNbt)
  });
  const root = nbtCompound({
    Version: nbtInt(6),
    SubVersion: nbtInt(1),
    MinecraftDataVersion: nbtInt(meta.mcDataVersion || 4189),
    Metadata: nbtCompound({
      Author: nbtString(meta.author || "MCBuild Architect"),
      Description: nbtString(meta.description || ""),
      EnclosingSize: nbtCompound({ x: nbtInt(sx), y: nbtInt(sy), z: nbtInt(sz) }),
      Name: nbtString(meta.name || "Build"),
      RegionCount: nbtInt(1),
      TimeCreated: nbtLong(now),
      TimeModified: nbtLong(modified),
      TotalBlocks: nbtInt(grid.countNonAir()),
      TotalVolume: nbtInt(grid.volume)
    }),
    Regions: nbtCompound({
      [regionName]: regionTag
    })
  });
  return encodeNbt("", root, true);
}
function exportMultiRegionLitematic(world, placements, meta) {
  const [wsx, wsy, wsz] = world.size;
  const bounds = world.getNonAirBounds();
  if (!bounds) {
    return exportLitematic(new VoxelGrid([1, 1, 1]), meta);
  }
  const chunkPlacements = /* @__PURE__ */ new Map();
  const addChunkPlacement = (cx, cy, cz, pOrder) => {
    const key = cy << 12 | cz << 6 | cx;
    const list = chunkPlacements.get(key);
    if (list) list.push(pOrder);
    else chunkPlacements.set(key, [pOrder]);
  };
  for (let i = 0; i < placements.length; i++) {
    const pl = placements[i];
    const cx0 = Math.max(0, pl.from[0] >> 4);
    const cy0 = Math.max(0, pl.from[1] >> 4);
    const cz0 = Math.max(0, pl.from[2] >> 4);
    const cx1 = Math.min(wsx - 1 >> 4, pl.to[0] >> 4);
    const cy1 = Math.min(wsy - 1 >> 4, pl.to[1] >> 4);
    const cz1 = Math.min(wsz - 1 >> 4, pl.to[2] >> 4);
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        for (let cx = cx0; cx <= cx1; cx++) {
          addChunkPlacement(cx, cy, cz, i);
        }
      }
    }
  }
  const buckets = /* @__PURE__ */ new Map();
  const sectorSize = 64;
  const findRegionName = (wx, wy, wz) => {
    const cKey = wy >> 4 << 12 | wz >> 4 << 6 | wx >> 4;
    const candidates = chunkPlacements.get(cKey);
    if (candidates) {
      for (let k = candidates.length - 1; k >= 0; k--) {
        const pl = placements[candidates[k]];
        if (wx >= pl.from[0] && wx <= pl.to[0] && wy >= pl.from[1] && wy <= pl.to[1] && wz >= pl.from[2] && wz <= pl.to[2]) {
          return pl.id;
        }
      }
    }
    return `Site_${Math.floor(wx / sectorSize)}_${Math.floor(wz / sectorSize)}`;
  };
  world.forEachNonAir((wx, wy, wz, _state, wIdx) => {
    const rName = findRegionName(wx, wy, wz);
    const pIdx = world.getPaletteIndex(wx, wy, wz);
    let bucket = buckets.get(rName);
    if (!bucket) {
      bucket = {
        name: rName,
        minX: wx,
        minY: wy,
        minZ: wz,
        maxX: wx,
        maxY: wy,
        maxZ: wz,
        voxels: [],
        tileEntities: []
      };
      buckets.set(rName, bucket);
    } else {
      if (wx < bucket.minX) bucket.minX = wx;
      if (wy < bucket.minY) bucket.minY = wy;
      if (wz < bucket.minZ) bucket.minZ = wz;
      if (wx > bucket.maxX) bucket.maxX = wx;
      if (wy > bucket.maxY) bucket.maxY = wy;
      if (wz > bucket.maxZ) bucket.maxZ = wz;
    }
    bucket.voxels.push({ wx, wy, wz, pIdx });
    const te = world.tileEntities.get(wIdx);
    if (te) bucket.tileEntities.push(te);
  });
  const encOriginX = bounds.min[0];
  const encOriginY = bounds.min[1];
  const encOriginZ = bounds.min[2];
  const encSizeX = Math.max(1, bounds.max[0] - encOriginX + 1);
  const encSizeY = Math.max(1, bounds.max[1] - encOriginY + 1);
  const encSizeZ = Math.max(1, bounds.max[2] - encOriginZ + 1);
  const regionsObj = {};
  let totalVolume = 0;
  for (const bucket of buckets.values()) {
    const rx = bucket.maxX - bucket.minX + 1;
    const ry = bucket.maxY - bucket.minY + 1;
    const rz = bucket.maxZ - bucket.minZ + 1;
    const regVol = rx * ry * rz;
    totalVolume += regVol;
    const localPalette = [AIR_STATE];
    const worldToLocalPalette = /* @__PURE__ */ new Map([[0, 0]]);
    const data = new Uint16Array(regVol);
    for (const v of bucket.voxels) {
      let localP = worldToLocalPalette.get(v.pIdx);
      if (localP === void 0) {
        localP = localPalette.length;
        localPalette.push(world.palette[v.pIdx]);
        worldToLocalPalette.set(v.pIdx, localP);
      }
      const lx = v.wx - bucket.minX;
      const ly = v.wy - bucket.minY;
      const lz = v.wz - bucket.minZ;
      data[lx + lz * rx + ly * rx * rz] = localP;
    }
    const bitsPerEntry = Math.max(2, Math.ceil(Math.log2(Math.max(2, localPalette.length))));
    const packedLongs = packLitematicLongs(data, bitsPerEntry);
    const paletteNbt = localPalette.map(stateToPaletteNbt);
    const tileEntitiesNbt = bucket.tileEntities.map(
      (te) => tileEntityToNbt({
        ...te,
        pos: [te.pos[0] - bucket.minX, te.pos[1] - bucket.minY, te.pos[2] - bucket.minZ]
      })
    );
    regionsObj[bucket.name] = nbtCompound({
      Position: nbtCompound({
        x: nbtInt(bucket.minX - encOriginX),
        y: nbtInt(bucket.minY - encOriginY),
        z: nbtInt(bucket.minZ - encOriginZ)
      }),
      Size: nbtCompound({ x: nbtInt(rx), y: nbtInt(ry), z: nbtInt(rz) }),
      BlockStatePalette: nbtList(10 /* Compound */, paletteNbt),
      BlockStates: nbtLongArray(packedLongs),
      Entities: nbtList(10 /* Compound */, []),
      PendingBlockTicks: nbtList(10 /* Compound */, []),
      PendingFluidTicks: nbtList(10 /* Compound */, []),
      TileEntities: nbtList(10 /* Compound */, tileEntitiesNbt)
    });
  }
  const now = BigInt(meta.timeCreated ?? Date.now());
  const modified = BigInt(meta.timeModified ?? Date.now());
  const regionNames = Object.keys(regionsObj);
  const root = nbtCompound({
    Version: nbtInt(6),
    SubVersion: nbtInt(1),
    MinecraftDataVersion: nbtInt(meta.mcDataVersion || 4189),
    Metadata: nbtCompound({
      Author: nbtString(meta.author || "MCBuild Architect"),
      Description: nbtString(meta.description || ""),
      EnclosingSize: nbtCompound({ x: nbtInt(encSizeX), y: nbtInt(encSizeY), z: nbtInt(encSizeZ) }),
      Name: nbtString(meta.name || "Assembly"),
      RegionCount: nbtInt(regionNames.length),
      TimeCreated: nbtLong(now),
      TimeModified: nbtLong(modified),
      TotalBlocks: nbtInt(world.countNonAir()),
      TotalVolume: nbtInt(totalVolume)
    }),
    Regions: nbtCompound(regionsObj)
  });
  return encodeNbt("", root, true);
}
function getInt(tag, fallback = 0) {
  return tag?.type === 3 /* Int */ ? tag.value : fallback;
}
function getString(tag, fallback = "") {
  return tag?.type === 8 /* String */ ? tag.value : fallback;
}
function importLitematic(bytes, registry) {
  const { root } = decodeNbt(bytes);
  const v = root.value;
  const mcDataVersion = getInt(v.MinecraftDataVersion, 4189);
  const metaComp = v.Metadata?.type === 10 /* Compound */ ? v.Metadata.value : {};
  const meta = {
    name: getString(metaComp.Name, "Imported Litematic"),
    author: getString(metaComp.Author, "Unknown"),
    description: getString(metaComp.Description, ""),
    mcDataVersion
  };
  const regionsTag = v.Regions;
  if (regionsTag?.type !== 10 /* Compound */) {
    throw new Error("Invalid .litematic file: missing Regions compound");
  }
  const parsedRegions = [];
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  for (const [, rTag] of Object.entries(regionsTag.value)) {
    if (rTag.type !== 10 /* Compound */) continue;
    const rv2 = rTag.value;
    const posComp = rv2.Position?.type === 10 /* Compound */ ? rv2.Position.value : {};
    const sizeComp = rv2.Size?.type === 10 /* Compound */ ? rv2.Size.value : {};
    const px = getInt(posComp.x, 0);
    const py = getInt(posComp.y, 0);
    const pz = getInt(posComp.z, 0);
    const rawSx = getInt(sizeComp.x, 1);
    const rawSy = getInt(sizeComp.y, 1);
    const rawSz = getInt(sizeComp.z, 1);
    const absSx = Math.abs(rawSx);
    const absSy = Math.abs(rawSy);
    const absSz = Math.abs(rawSz);
    const rx0 = rawSx >= 0 ? px : px + rawSx + 1;
    const ry0 = rawSy >= 0 ? py : py + rawSy + 1;
    const rz0 = rawSz >= 0 ? pz : pz + rawSz + 1;
    minX = Math.min(minX, rx0);
    minY = Math.min(minY, ry0);
    minZ = Math.min(minZ, rz0);
    maxX = Math.max(maxX, rx0 + absSx);
    maxY = Math.max(maxY, ry0 + absSy);
    maxZ = Math.max(maxZ, rz0 + absSz);
    const palList = rv2.BlockStatePalette;
    if (palList?.type !== 9 /* List */) {
      throw new Error("Invalid .litematic region: missing BlockStatePalette");
    }
    const palette = palList.value.map((entry) => {
      if (entry.type !== 10 /* Compound */) return registry.parseBlockState("minecraft:air");
      const name = getString(entry.value.Name, "minecraft:air");
      const props = {};
      if (entry.value.Properties?.type === 10 /* Compound */) {
        for (const [pk, pv] of Object.entries(entry.value.Properties.value)) {
          if (pv.type === 8 /* String */) props[pk] = pv.value;
        }
      }
      return registry.hasBlock(name) ? registry.resolveState(name, props) : { name, properties: props };
    });
    const bitsPerEntry = Math.max(2, Math.ceil(Math.log2(Math.max(2, palette.length))));
    const blockStatesTag = rv2.BlockStates;
    const totalVoxels = absSx * absSy * absSz;
    const words = blockStatesTag?.type === 12 /* LongArray */ ? blockStatesTag.value : new BigInt64Array(0);
    const indices = unpackLitematicLongs(words, totalVoxels, bitsPerEntry);
    const tileEntities = rv2.TileEntities?.type === 9 /* List */ ? rv2.TileEntities.value.filter(
      (t) => t.type === 10 /* Compound */
    ) : [];
    parsedRegions.push({
      minPos: [rx0, ry0, rz0],
      absSize: [absSx, absSy, absSz],
      palette,
      indices,
      tileEntities
    });
  }
  if (parsedRegions.length === 0) {
    return { grid: new VoxelGrid([1, 1, 1]), meta };
  }
  const totalSize = [
    Math.max(1, maxX - minX),
    Math.max(1, maxY - minY),
    Math.max(1, maxZ - minZ)
  ];
  const grid = new VoxelGrid(totalSize);
  for (const reg of parsedRegions) {
    const [absSx, absSy, absSz] = reg.absSize;
    const ox = reg.minPos[0] - minX;
    const oy = reg.minPos[1] - minY;
    const oz = reg.minPos[2] - minZ;
    let i = 0;
    for (let y = 0; y < absSy; y++) {
      for (let z = 0; z < absSz; z++) {
        for (let x = 0; x < absSx; x++) {
          const pIdx = reg.indices[i++];
          const state = reg.palette[pIdx];
          if (state && !isAirName(state.name)) {
            grid.set(ox + x, oy + y, oz + z, state);
          }
        }
      }
    }
    for (const teTag of reg.tileEntities) {
      const te = nbtToTileEntity(teTag, "minecraft:chest");
      if (te) {
        const wx = te.pos[0] >= 0 && te.pos[0] < absSx ? ox + te.pos[0] : te.pos[0] - minX;
        const wy = te.pos[1] >= 0 && te.pos[1] < absSy ? oy + te.pos[1] : te.pos[1] - minY;
        const wz = te.pos[2] >= 0 && te.pos[2] < absSz ? oz + te.pos[2] : te.pos[2] - minZ;
        if (grid.inBounds(wx, wy, wz)) {
          grid.setTileEntity([wx, wy, wz], {
            id: te.id,
            signLines: te.signLines,
            items: te.items
          });
        }
      }
    }
  }
  return { grid, meta };
}

// src/core/schematic/sponge-schem.ts
function writeVarInts(values) {
  let buf = new Uint8Array(Math.max(256, Math.ceil(values.length * 1.25)));
  let pos = 0;
  for (let i = 0; i < values.length; i++) {
    let val = values[i];
    while (true) {
      if (pos + 4 >= buf.length) {
        const next = new Uint8Array(buf.length * 2);
        next.set(buf);
        buf = next;
      }
      if ((val & ~127) === 0) {
        buf[pos++] = val & 127;
        break;
      }
      buf[pos++] = val & 127 | 128;
      val >>>= 7;
    }
  }
  return buf.subarray(0, pos);
}
function readVarInts(bytes, expectedCount) {
  const out = new Uint16Array(expectedCount);
  let i = 0;
  let offset = 0;
  while (i < expectedCount && offset < bytes.length) {
    let value = 0;
    let shift = 0;
    while (offset < bytes.length) {
      const b = bytes[offset++];
      value |= (b & 127) << shift;
      if ((b & 128) === 0) break;
      shift += 7;
    }
    out[i++] = value;
  }
  return out;
}
function tileEntityToSpongeNbt(te) {
  const obj = {
    Id: nbtString(te.id),
    Pos: nbtIntArray([te.pos[0], te.pos[1], te.pos[2]])
  };
  if (te.signLines) {
    const msgs = te.signLines.slice(0, 4).map((l) => nbtString(JSON.stringify({ text: l })));
    while (msgs.length < 4) msgs.push(nbtString('""'));
    obj.front_text = nbtCompound({
      has_glowing_text: nbtByte(0),
      color: nbtString("black"),
      messages: nbtList(8 /* String */, msgs)
    });
  }
  if (te.items && te.items.length > 0) {
    obj.Items = nbtList(
      10 /* Compound */,
      te.items.map(
        (it) => nbtCompound({
          Slot: nbtByte(it.slot),
          id: nbtString(it.id.startsWith("minecraft:") ? it.id : `minecraft:${it.id}`),
          count: nbtInt(it.count)
        })
      )
    );
  }
  return nbtCompound(obj);
}
function exportSpongeSchem(grid, meta) {
  const [sx, sy, sz] = grid.size;
  const paletteObj = {};
  for (let i = 0; i < grid.palette.length; i++) {
    paletteObj[formatBlockState(grid.palette[i])] = nbtInt(i);
  }
  const blockData = writeVarInts(grid.data);
  const blockEntities = Array.from(grid.tileEntities.values()).map(tileEntityToSpongeNbt);
  const root = nbtCompound({
    Version: nbtInt(2),
    DataVersion: nbtInt(meta.mcDataVersion || 4189),
    Width: nbtShort(sx),
    Height: nbtShort(sy),
    Length: nbtShort(sz),
    Offset: nbtIntArray([0, 0, 0]),
    PaletteMax: nbtInt(grid.palette.length),
    Palette: nbtCompound(paletteObj),
    BlockData: nbtByteArray(blockData),
    BlockEntities: nbtList(10 /* Compound */, blockEntities),
    Metadata: nbtCompound({
      Name: nbtString(meta.name || "Build"),
      Author: nbtString(meta.author || "MCBuild Architect")
    })
  });
  return encodeNbt("Schematic", root, true);
}
var MAX_SPONGE_SPARSE_VOLUME = 32e6;
function exportSparseSpongeSchem(world, meta) {
  const bounds = world.getNonAirBounds();
  if (!bounds) {
    return exportSpongeSchem(new VoxelGrid([1, 1, 1]), meta);
  }
  const rx = bounds.max[0] - bounds.min[0] + 1;
  const ry = bounds.max[1] - bounds.min[1] + 1;
  const rz = bounds.max[2] - bounds.min[2] + 1;
  const croppedVolume = rx * ry * rz;
  if (croppedVolume > MAX_SPONGE_SPARSE_VOLUME) {
    throw new Error(
      `Cropped bounding volume (${rx}x${ry}x${rz} = ${croppedVolume} voxels) exceeds Sponge .schem limit (${MAX_SPONGE_SPARSE_VOLUME}). Export as multi-region .litematic instead.`
    );
  }
  const sub = world.extractSubGrid(bounds.min, bounds.max);
  return exportSpongeSchem(sub, meta);
}
function importSpongeSchem(bytes, registry) {
  const { root } = decodeNbt(bytes);
  const v = root.value;
  const sv = v.Schematic?.type === 10 /* Compound */ ? v.Schematic.value : v;
  const version = sv.Version?.type === 3 /* Int */ ? sv.Version.value : 2;
  const mcDataVersion = sv.DataVersion?.type === 3 /* Int */ ? sv.DataVersion.value : 4189;
  const width = sv.Width?.type === 2 /* Short */ ? sv.Width.value : 1;
  const height = sv.Height?.type === 2 /* Short */ ? sv.Height.value : 1;
  const length = sv.Length?.type === 2 /* Short */ ? sv.Length.value : 1;
  const metaComp = sv.Metadata?.type === 10 /* Compound */ ? sv.Metadata.value : {};
  const meta = {
    name: metaComp.Name?.type === 8 /* String */ ? metaComp.Name.value : "Imported .schem",
    author: metaComp.Author?.type === 8 /* String */ ? metaComp.Author.value : "Unknown",
    description: "",
    mcDataVersion
  };
  let paletteComp;
  let dataBytes;
  let blockEntitiesList = [];
  if (version >= 3 && sv.Blocks?.type === 10 /* Compound */) {
    const bv = sv.Blocks.value;
    if (bv.Palette?.type === 10 /* Compound */) paletteComp = bv.Palette.value;
    if (bv.Data?.type === 7 /* ByteArray */) {
      dataBytes = bv.Data.value instanceof Uint8Array ? bv.Data.value : new Uint8Array(bv.Data.value);
    }
    if (bv.BlockEntities?.type === 9 /* List */) blockEntitiesList = bv.BlockEntities.value;
  } else {
    const pTag = sv.Palette ?? sv.BlockPalette;
    if (pTag?.type === 10 /* Compound */) paletteComp = pTag.value;
    if (sv.BlockData?.type === 7 /* ByteArray */) {
      dataBytes = sv.BlockData.value instanceof Uint8Array ? sv.BlockData.value : new Uint8Array(sv.BlockData.value);
    }
    if (sv.BlockEntities?.type === 9 /* List */) blockEntitiesList = sv.BlockEntities.value;
  }
  if (!paletteComp || !dataBytes) {
    throw new Error("Invalid .schem file: missing Palette or BlockData");
  }
  const indexToState = /* @__PURE__ */ new Map();
  for (const [stateStr, idxTag] of Object.entries(paletteComp)) {
    if (idxTag.type !== 3 /* Int */) continue;
    try {
      indexToState.set(idxTag.value, registry.parseBlockState(stateStr));
    } catch {
      indexToState.set(idxTag.value, { name: stateStr.split("[")[0], properties: {} });
    }
  }
  const grid = new VoxelGrid([width, height, length]);
  const indices = readVarInts(dataBytes, width * height * length);
  let idx = 0;
  for (let y = 0; y < height; y++) {
    for (let z = 0; z < length; z++) {
      for (let x = 0; x < width; x++) {
        const pIdx = indices[idx++];
        const st = indexToState.get(pIdx);
        if (st && !isAirName(st.name)) {
          grid.set(x, y, z, st);
        }
      }
    }
  }
  for (const be of blockEntitiesList) {
    if (be.type !== 10 /* Compound */) continue;
    const bv = be.value;
    if (bv.Pos?.type !== 11 /* IntArray */ || bv.Pos.value.length < 3) continue;
    const pos = [bv.Pos.value[0], bv.Pos.value[1], bv.Pos.value[2]];
    const id = bv.Id?.type === 8 /* String */ ? bv.Id.value : bv.id?.type === 8 /* String */ ? bv.id.value : grid.getName(pos[0], pos[1], pos[2]);
    const te = { id, pos };
    if (bv.front_text?.type === 10 /* Compound */) {
      const msgs = bv.front_text.value.messages;
      if (msgs?.type === 9 /* List */) {
        te.signLines = msgs.value.map((m) => {
          if (m.type !== 8 /* String */) return "";
          try {
            const p = JSON.parse(m.value);
            return typeof p === "string" ? p : p?.text ?? "";
          } catch {
            return m.value;
          }
        });
      }
    }
    if (bv.Items?.type === 9 /* List */) {
      te.items = [];
      for (const it of bv.Items.value) {
        if (it.type !== 10 /* Compound */) continue;
        const iv = it.value;
        const slot = iv.Slot?.type === 1 /* Byte */ ? iv.Slot.value : 0;
        const itemId = iv.id?.type === 8 /* String */ ? iv.id.value : "";
        const count = iv.count?.type === 3 /* Int */ ? iv.count.value : iv.Count?.type === 1 /* Byte */ ? iv.Count.value : 1;
        if (itemId) te.items.push({ slot, id: itemId, count });
      }
    }
    grid.setTileEntity(pos, { id: te.id, signLines: te.signLines, items: te.items });
  }
  return { grid, meta };
}

// src/core/schematic/vanilla-nbt.ts
function buildTileEntityNbt(te) {
  const obj = {
    id: nbtString(te.id)
  };
  if (te.signLines) {
    const msgs = te.signLines.slice(0, 4).map((l) => nbtString(JSON.stringify({ text: l })));
    while (msgs.length < 4) msgs.push(nbtString('""'));
    obj.front_text = nbtCompound({
      has_glowing_text: nbtByte(0),
      color: nbtString("black"),
      messages: nbtList(8 /* String */, msgs)
    });
  }
  if (te.items && te.items.length > 0) {
    obj.Items = nbtList(
      10 /* Compound */,
      te.items.map(
        (it) => nbtCompound({
          Slot: nbtByte(it.slot),
          id: nbtString(it.id.startsWith("minecraft:") ? it.id : `minecraft:${it.id}`),
          count: nbtInt(it.count)
        })
      )
    );
  }
  return nbtCompound(obj);
}
function exportVanillaStructure(grid, meta) {
  const [sx, sy, sz] = grid.size;
  const paletteNbt = grid.palette.map((state) => {
    const keys = Object.keys(state.properties).sort();
    if (keys.length === 0) return nbtCompound({ Name: nbtString(state.name) });
    const propsObj = {};
    for (const k of keys) propsObj[k] = nbtString(state.properties[k]);
    return nbtCompound({
      Name: nbtString(state.name),
      Properties: nbtCompound(propsObj)
    });
  });
  const blocksNbt = [];
  grid.forEachNonAir((x, y, z, _state, idx) => {
    const pIdx = grid.data[idx];
    const entry = {
      pos: nbtList(3 /* Int */, [nbtInt(x), nbtInt(y), nbtInt(z)]),
      state: nbtInt(pIdx)
    };
    const te = grid.tileEntities.get(idx);
    if (te) {
      entry.nbt = buildTileEntityNbt(te);
    }
    blocksNbt.push(nbtCompound(entry));
  });
  const root = nbtCompound({
    DataVersion: nbtInt(meta.mcDataVersion || 4189),
    author: nbtString(meta.author || "MCBuild Architect"),
    size: nbtList(3 /* Int */, [nbtInt(sx), nbtInt(sy), nbtInt(sz)]),
    palette: nbtList(10 /* Compound */, paletteNbt),
    blocks: nbtList(10 /* Compound */, blocksNbt),
    entities: nbtList(10 /* Compound */, [])
  });
  return encodeNbt("", root, true);
}
function importVanillaStructure(bytes, registry) {
  const { root } = decodeNbt(bytes);
  const v = root.value;
  const mcDataVersion = v.DataVersion?.type === 3 /* Int */ ? v.DataVersion.value : 4189;
  const author = v.author?.type === 8 /* String */ ? v.author.value : "Unknown";
  const sizeArr = v.size?.type === 9 /* List */ ? v.size.value.map((t) => t.type === 3 /* Int */ ? t.value : 1) : [1, 1, 1];
  const size = [sizeArr[0] || 1, sizeArr[1] || 1, sizeArr[2] || 1];
  const palette = [];
  if (v.palette?.type === 9 /* List */) {
    for (const entry of v.palette.value) {
      if (entry.type !== 10 /* Compound */) continue;
      const name = entry.value.Name?.type === 8 /* String */ ? entry.value.Name.value : "minecraft:air";
      const props = {};
      if (entry.value.Properties?.type === 10 /* Compound */) {
        for (const [pk, pv] of Object.entries(entry.value.Properties.value)) {
          if (pv.type === 8 /* String */) props[pk] = pv.value;
        }
      }
      palette.push(
        registry.hasBlock(name) ? registry.resolveState(name, props) : { name, properties: props }
      );
    }
  }
  const grid = new VoxelGrid(size);
  if (v.blocks?.type === 9 /* List */) {
    for (const blk of v.blocks.value) {
      if (blk.type !== 10 /* Compound */) continue;
      const bv = blk.value;
      const posList = bv.pos?.type === 9 /* List */ ? bv.pos.value : [];
      if (posList.length < 3) continue;
      const x = posList[0].type === 3 /* Int */ ? posList[0].value : 0;
      const y = posList[1].type === 3 /* Int */ ? posList[1].value : 0;
      const z = posList[2].type === 3 /* Int */ ? posList[2].value : 0;
      const stateIdx = bv.state?.type === 3 /* Int */ ? bv.state.value : 0;
      const state = palette[stateIdx];
      if (!state || isAirName(state.name)) continue;
      grid.set(x, y, z, state);
      if (bv.nbt?.type === 10 /* Compound */) {
        const nv = bv.nbt.value;
        const id = nv.id?.type === 8 /* String */ ? nv.id.value : state.name;
        const te = { id };
        if (nv.front_text?.type === 10 /* Compound */) {
          const msgs = nv.front_text.value.messages;
          if (msgs?.type === 9 /* List */) {
            te.signLines = msgs.value.map((m) => {
              if (m.type !== 8 /* String */) return "";
              try {
                const p = JSON.parse(m.value);
                return typeof p === "string" ? p : p?.text ?? "";
              } catch {
                return m.value;
              }
            });
          }
        }
        if (nv.Items?.type === 9 /* List */) {
          te.items = [];
          for (const it of nv.Items.value) {
            if (it.type !== 10 /* Compound */) continue;
            const iv = it.value;
            const slot = iv.Slot?.type === 1 /* Byte */ ? iv.Slot.value : 0;
            const itemId = iv.id?.type === 8 /* String */ ? iv.id.value : "";
            const count = iv.count?.type === 3 /* Int */ ? iv.count.value : iv.Count?.type === 1 /* Byte */ ? iv.Count.value : 1;
            if (itemId) te.items.push({ slot, id: itemId, count });
          }
        }
        grid.setTileEntity([x, y, z], te);
      }
    }
  }
  return {
    grid,
    meta: {
      name: "Imported Vanilla Structure",
      author,
      description: "",
      mcDataVersion
    }
  };
}

// src/core/sim/mob-catalog.ts
var MOB_CATALOG = {
  zombie: {
    type: "zombie",
    label: "Zombie",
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
      { item: "minecraft:rotten_flesh", min: 0, max: 2 },
      { item: "minecraft:iron_ingot", min: 1, max: 1, chance: 0.025 }
    ]
  },
  skeleton: {
    type: "skeleton",
    label: "Skeleton",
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
      { item: "minecraft:bone", min: 0, max: 2 },
      { item: "minecraft:arrow", min: 0, max: 2 }
    ]
  },
  creeper: {
    type: "creeper",
    label: "Creeper",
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
    loot: [{ item: "minecraft:gunpowder", min: 0, max: 2 }]
  },
  spider: {
    type: "spider",
    label: "Spider",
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
      { item: "minecraft:string", min: 0, max: 2 },
      { item: "minecraft:spider_eye", min: 1, max: 1, chance: 0.33 }
    ]
  },
  witch: {
    type: "witch",
    label: "Witch",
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
      { item: "minecraft:redstone", min: 0, max: 2, chance: 0.5 },
      { item: "minecraft:glowstone_dust", min: 0, max: 2, chance: 0.45 },
      { item: "minecraft:gunpowder", min: 0, max: 2, chance: 0.45 },
      { item: "minecraft:sugar", min: 0, max: 2, chance: 0.4 },
      { item: "minecraft:glass_bottle", min: 0, max: 2, chance: 0.35 },
      { item: "minecraft:stick", min: 0, max: 2, chance: 0.4 }
    ]
  },
  enderman: {
    type: "enderman",
    label: "Enderman",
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
    loot: [{ item: "minecraft:ender_pearl", min: 0, max: 1 }]
  },
  iron_golem: {
    type: "iron_golem",
    label: "Iron Golem",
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
      { item: "minecraft:iron_ingot", min: 3, max: 5 },
      { item: "minecraft:poppy", min: 0, max: 2 }
    ]
  },
  villager: {
    type: "villager",
    label: "Villager",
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
    loot: []
  },
  chicken: {
    type: "chicken",
    label: "Chicken",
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
      { item: "minecraft:chicken", cookedItem: "minecraft:cooked_chicken", min: 1, max: 1 },
      { item: "minecraft:feather", min: 0, max: 2 }
    ]
  },
  cow: {
    type: "cow",
    label: "Cow",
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
      { item: "minecraft:beef", cookedItem: "minecraft:cooked_beef", min: 1, max: 3 },
      { item: "minecraft:leather", min: 0, max: 2 }
    ]
  },
  sheep: {
    type: "sheep",
    label: "Sheep",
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
      { item: "minecraft:mutton", cookedItem: "minecraft:cooked_mutton", min: 1, max: 2 },
      { item: "minecraft:white_wool", min: 1, max: 1, requireUnsheared: true }
    ]
  },
  pig: {
    type: "pig",
    label: "Pig",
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
    loot: [{ item: "minecraft:porkchop", cookedItem: "minecraft:cooked_porkchop", min: 1, max: 3 }]
  },
  slime: {
    type: "slime",
    label: "Slime",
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
    loot: [{ item: "minecraft:slime_ball", min: 0, max: 2 }]
  },
  zombified_piglin: {
    type: "zombified_piglin",
    label: "Zombified Piglin",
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
      { item: "minecraft:rotten_flesh", min: 0, max: 1 },
      { item: "minecraft:gold_nugget", min: 0, max: 1 },
      { item: "minecraft:gold_ingot", min: 1, max: 1, chance: 0.025 }
    ]
  },
  blaze: {
    type: "blaze",
    label: "Blaze",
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
    loot: [{ item: "minecraft:blaze_rod", min: 0, max: 1 }]
  },
  wither_skeleton: {
    type: "wither_skeleton",
    label: "Wither Skeleton",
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
      { item: "minecraft:coal", min: 0, max: 1 },
      { item: "minecraft:bone", min: 0, max: 2 },
      { item: "minecraft:wither_skeleton_skull", min: 1, max: 1, chance: 0.025 }
    ]
  },
  guardian: {
    type: "guardian",
    label: "Guardian",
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
      { item: "minecraft:prismarine_shard", min: 0, max: 2 },
      { item: "minecraft:prismarine_crystals", min: 0, max: 1, chance: 0.4 },
      { item: "minecraft:cod", cookedItem: "minecraft:cooked_cod", min: 0, max: 1, chance: 0.4 }
    ]
  },
  drowned: {
    type: "drowned",
    label: "Drowned",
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
      { item: "minecraft:rotten_flesh", min: 0, max: 2 },
      { item: "minecraft:copper_ingot", min: 1, max: 1, chance: 0.11 }
    ]
  },
  cat: {
    type: "cat",
    label: "Cat",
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
    loot: [{ item: "minecraft:string", min: 0, max: 2 }]
  },
  snow_golem: {
    type: "snow_golem",
    label: "Snow Golem",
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
    loot: [{ item: "minecraft:snowball", min: 0, max: 15 }]
  },
  endermite: {
    type: "endermite",
    label: "Endermite",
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
    loot: []
  }
};
var STACK_16_ITEMS = /* @__PURE__ */ new Set([
  "minecraft:ender_pearl",
  "minecraft:egg",
  "minecraft:snowball",
  "minecraft:bucket",
  "minecraft:honey_bottle",
  "minecraft:armor_stand",
  "minecraft:writable_book",
  "minecraft:written_book"
]);
var STACK_1_ITEMS = /* @__PURE__ */ new Set([
  "minecraft:shears",
  "minecraft:water_bucket",
  "minecraft:lava_bucket",
  "minecraft:milk_bucket",
  "minecraft:powder_snow_bucket",
  "minecraft:flint_and_steel",
  "minecraft:minecart",
  "minecraft:hopper_minecart",
  "minecraft:chest_minecart",
  "minecraft:tnt_minecart",
  "minecraft:furnace_minecart",
  "minecraft:saddle",
  "minecraft:cake",
  "minecraft:potion",
  "minecraft:splash_potion",
  "minecraft:lingering_potion",
  "minecraft:bow",
  "minecraft:crossbow",
  "minecraft:trident",
  "minecraft:fishing_rod",
  "minecraft:shield",
  "minecraft:elytra",
  "minecraft:totem_of_undying",
  "minecraft:shulker_box"
]);
function getItemMaxStack(rawId) {
  const id = rawId.startsWith("minecraft:") ? rawId : `minecraft:${rawId}`;
  if (STACK_1_ITEMS.has(id)) return 1;
  if (id.endsWith("_sword") || id.endsWith("_pickaxe") || id.endsWith("_axe") || id.endsWith("_shovel") || id.endsWith("_hoe") || id.endsWith("_helmet") || id.endsWith("_chestplate") || id.endsWith("_leggings") || id.endsWith("_boots") || id.endsWith("_boat") || id.endsWith("_chest_boat") || id.endsWith("_bed") || id.endsWith("_shulker_box") || id.startsWith("minecraft:music_disc_")) {
    return 1;
  }
  if (STACK_16_ITEMS.has(id) || id.endsWith("_sign") || id.endsWith("_hanging_sign") || id.endsWith("_banner")) {
    return 16;
  }
  return 64;
}
function isFireproofItem(rawId) {
  const id = rawId.startsWith("minecraft:") ? rawId : `minecraft:${rawId}`;
  return id.includes("netherite") || id === "minecraft:ancient_debris";
}
function getContainerSlotCount(blockName) {
  const n = blockName.startsWith("minecraft:") ? blockName : `minecraft:${blockName}`;
  if (n === "minecraft:hopper") return 5;
  if (n === "minecraft:dispenser" || n === "minecraft:dropper" || n === "minecraft:crafter") return 9;
  if (n === "minecraft:chest" || n === "minecraft:trapped_chest" || n === "minecraft:barrel") return 27;
  if (n === "minecraft:shulker_box" || n.endsWith("_shulker_box")) return 27;
  if (n === "minecraft:furnace" || n === "minecraft:blast_furnace" || n === "minecraft:smoker") return 3;
  if (n === "minecraft:brewing_stand") return 5;
  if (n === "minecraft:decorated_pot") return 1;
  return 0;
}
function isContainerBlock(blockName) {
  return getContainerSlotCount(blockName) > 0;
}
function computeContainerComparatorSignal(items, totalSlots) {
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
function resolveCrafterRecipe(gridSlots) {
  const counts = /* @__PURE__ */ new Map();
  let filled = 0;
  for (let i = 0; i < 9; i++) {
    const id = gridSlots[i];
    if (!id) continue;
    filled++;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  if (filled === 0) return null;
  if (filled === 9 && counts.size === 1) {
    const [only] = counts.keys();
    const map9 = {
      "minecraft:iron_ingot": "minecraft:iron_block",
      "minecraft:iron_nugget": "minecraft:iron_ingot",
      "minecraft:gold_ingot": "minecraft:gold_block",
      "minecraft:gold_nugget": "minecraft:gold_ingot",
      "minecraft:copper_ingot": "minecraft:copper_block",
      "minecraft:redstone": "minecraft:redstone_block",
      "minecraft:coal": "minecraft:coal_block",
      "minecraft:diamond": "minecraft:diamond_block",
      "minecraft:emerald": "minecraft:emerald_block",
      "minecraft:lapis_lazuli": "minecraft:lapis_block",
      "minecraft:slime_ball": "minecraft:slime_block",
      "minecraft:bone_meal": "minecraft:bone_block",
      "minecraft:wheat": "minecraft:hay_block",
      "minecraft:dried_kelp": "minecraft:dried_kelp_block",
      "minecraft:melon_slice": "minecraft:melon",
      "minecraft:bamboo": "minecraft:bamboo_block"
    };
    if (only in map9) return { output: map9[only], count: 1 };
  }
  if (filled === 4 && counts.size === 1) {
    const [only] = counts.keys();
    const map4 = {
      "minecraft:honey_bottle": { output: "minecraft:honey_block", count: 1 },
      "minecraft:quartz": { output: "minecraft:quartz_block", count: 1 },
      "minecraft:snowball": { output: "minecraft:snow_block", count: 1 },
      "minecraft:clay_ball": { output: "minecraft:clay", count: 1 },
      "minecraft:glowstone_dust": { output: "minecraft:glowstone", count: 1 },
      "minecraft:prismarine_shard": { output: "minecraft:prismarine", count: 1 },
      "minecraft:stone": { output: "minecraft:stone_bricks", count: 4 },
      "minecraft:cobblestone": { output: "minecraft:stone_bricks", count: 4 },
      "minecraft:string": { output: "minecraft:white_wool", count: 1 }
    };
    if (only in map4) return map4[only];
  }
  if (filled === 3 && counts.size === 1) {
    const [only] = counts.keys();
    if (only === "minecraft:sugar_cane") return { output: "minecraft:paper", count: 3 };
    if (only === "minecraft:wheat") return { output: "minecraft:bread", count: 1 };
  }
  if (filled === 1) {
    const [only] = counts.keys();
    if (only === "minecraft:bone") return { output: "minecraft:bone_meal", count: 3 };
    if (only === "minecraft:sugar_cane") return { output: "minecraft:sugar", count: 1 };
    if (only === "minecraft:iron_block") return { output: "minecraft:iron_ingot", count: 9 };
    if (only === "minecraft:gold_block") return { output: "minecraft:gold_ingot", count: 9 };
    if (only === "minecraft:bamboo_block") return { output: "minecraft:bamboo_planks", count: 2 };
    if (only.endsWith("_log")) return { output: only.replace("_log", "_planks"), count: 4 };
  }
  return null;
}
function getAnalogBlockOutput(state, items, disabledSlots, lecternPage, extraSignal) {
  const n = state.name;
  if (n === "minecraft:crafter") {
    const occupied = /* @__PURE__ */ new Set();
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
  if (n === "minecraft:copper_bulb" || n.endsWith("_copper_bulb")) {
    return state.properties.lit === "true" ? 15 : 0;
  }
  if (n === "minecraft:composter") {
    return Math.max(0, Math.min(8, parseInt(state.properties.level ?? "0", 10) || 0));
  }
  if (n === "minecraft:water_cauldron" || n === "minecraft:powder_snow_cauldron") {
    return Math.max(1, Math.min(3, parseInt(state.properties.level ?? "1", 10) || 1));
  }
  if (n === "minecraft:lava_cauldron") return 3;
  if (n === "minecraft:cake") {
    const bites = parseInt(state.properties.bites ?? "0", 10) || 0;
    return Math.max(0, (7 - bites) * 2);
  }
  if (n === "minecraft:beehive" || n === "minecraft:bee_nest") {
    return Math.max(0, Math.min(5, parseInt(state.properties.honey_level ?? "0", 10) || 0));
  }
  if (n === "minecraft:respawn_anchor") {
    const ch = parseInt(state.properties.charges ?? "0", 10) || 0;
    return [0, 3, 7, 11, 15][Math.max(0, Math.min(4, ch))];
  }
  if (n === "minecraft:lectern") {
    if (lecternPage !== void 0) return Math.max(1, Math.min(15, lecternPage + 1));
    return state.properties.has_book === "true" ? 1 : 0;
  }
  if (n === "minecraft:jukebox") {
    return state.properties.has_record === "true" ? extraSignal ?? 15 : 0;
  }
  if (extraSignal !== void 0 && extraSignal > 0) {
    return Math.max(0, Math.min(15, extraSignal));
  }
  return 0;
}

// src/core/sim/container-sim.ts
function normalizeItemId(id) {
  return id.startsWith("minecraft:") ? id : `minecraft:${id}`;
}
function canStackMatch(a, b) {
  return normalizeItemId(a.id) === normalizeItemId(b.id) && (a.customName ?? "") === (b.customName ?? "");
}
var SMELTING_RECIPES = {
  "minecraft:raw_iron": "minecraft:iron_ingot",
  "minecraft:raw_gold": "minecraft:gold_ingot",
  "minecraft:raw_copper": "minecraft:copper_ingot",
  "minecraft:cobblestone": "minecraft:stone",
  "minecraft:sand": "minecraft:glass",
  "minecraft:kelp": "minecraft:dried_kelp",
  "minecraft:beef": "minecraft:cooked_beef",
  "minecraft:porkchop": "minecraft:cooked_porkchop",
  "minecraft:chicken": "minecraft:cooked_chicken",
  "minecraft:mutton": "minecraft:cooked_mutton",
  "minecraft:cod": "minecraft:cooked_cod",
  "minecraft:potato": "minecraft:baked_potato"
};
var FUEL_TICKS = {
  "minecraft:coal": 1600,
  "minecraft:charcoal": 1600,
  "minecraft:coal_block": 16e3,
  "minecraft:blaze_rod": 2400,
  "minecraft:dried_kelp_block": 4e3,
  "minecraft:bamboo": 50,
  "minecraft:stick": 100,
  "minecraft:oak_planks": 300,
  "minecraft:spruce_planks": 300,
  "minecraft:lava_bucket": 2e4
};
var ContainerSimulator = class {
  grid;
  hopperCooldowns = /* @__PURE__ */ new Map();
  furnaceStates = /* @__PURE__ */ new Map();
  /** Track cumulative items received by storage containers (chests, barrels, shulkers, hoppers) */
  collectedCounts = /* @__PURE__ */ new Map();
  recentCollectEvents = [];
  totalItemsCollected = 0;
  constructor(grid) {
    this.grid = grid;
  }
  /**
   * Finds the partner half of a Mojang double chest if adjacent with matching block & facing.
   * Returns `{ rightPos, leftPos }` in Mojang CompoundContainer order: RIGHT = slots 0..26, LEFT = 27..53!
   */
  getDoubleChestHalves(x, y, z) {
    if (!this.grid.inBounds(x, y, z)) return null;
    const st = this.grid.get(x, y, z);
    if (st.name !== "minecraft:chest" && st.name !== "minecraft:trapped_chest") return null;
    const type = st.properties.type;
    if (type !== "left" && type !== "right") return null;
    const facing = st.properties.facing ?? "north";
    const offsetDir = type === "left" ? rotateHorizontalDir(facing, 1) : rotateHorizontalDir(facing, 3);
    const [dx, , dz] = dirOffset(offsetDir);
    const px = x + dx;
    const pz = z + dz;
    if (!this.grid.inBounds(px, y, pz)) return null;
    const partner = this.grid.get(px, y, pz);
    if (partner.name !== st.name || partner.properties.facing !== facing || partner.properties.type !== (type === "left" ? "right" : "left")) {
      return null;
    }
    return type === "right" ? { rightPos: [x, y, z], leftPos: [px, y, pz] } : { rightPos: [px, y, pz], leftPos: [x, y, z] };
  }
  ensureTileEntity(x, y, z) {
    let te = this.grid.getTileEntity(x, y, z);
    if (!te) {
      const st = this.grid.get(x, y, z);
      this.grid.setTileEntity([x, y, z], {
        id: canonicalBlockEntityId(st.name),
        items: []
      });
      te = this.grid.getTileEntity(x, y, z);
    }
    if (!te.items) te.items = [];
    return te.items;
  }
  getCombinedItems(x, y, z) {
    const st = this.grid.get(x, y, z);
    const baseSlots = getContainerSlotCount(st.name);
    if (baseSlots <= 0) return { items: [], totalSlots: 0 };
    const dbl = this.getDoubleChestHalves(x, y, z);
    if (dbl) {
      const rItems = this.grid.getTileEntity(...dbl.rightPos)?.items ?? [];
      const lItems = this.grid.getTileEntity(...dbl.leftPos)?.items ?? [];
      const combined = [];
      for (const it of rItems) {
        if (it.count > 0) combined.push({ ...it });
      }
      for (const it of lItems) {
        if (it.count > 0) combined.push({ ...it, slot: it.slot + 27 });
      }
      combined.sort((a, b) => a.slot - b.slot);
      return { items: combined, totalSlots: 54 };
    }
    const items = (this.grid.getTileEntity(x, y, z)?.items ?? []).filter((it) => it.count > 0).map((it) => ({ ...it })).sort((a, b) => a.slot - b.slot);
    return { items, totalSlots: baseSlots };
  }
  getComparatorSignal(x, y, z) {
    const { items, totalSlots } = this.getCombinedItems(x, y, z);
    return computeContainerComparatorSignal(items, totalSlots);
  }
  recordCollection(tick, itemId, count) {
    if (count <= 0) return;
    const norm = normalizeItemId(itemId);
    this.collectedCounts.set(norm, (this.collectedCounts.get(norm) ?? 0) + count);
    this.totalItemsCollected += count;
    this.recentCollectEvents.push({ tick, item: norm, count });
  }
  isStorageContainer(name) {
    return name === "minecraft:chest" || name === "minecraft:trapped_chest" || name === "minecraft:barrel" || name === "minecraft:shulker_box" || name.endsWith("_shulker_box");
  }
  /**
   * Inserts up to `count` of `itemId` into container at (x, y, z).
   * Returns number of items actually inserted.
   */
  insertIntoBlock(x, y, z, itemId, count, customName, fromSide, tick = 0, trackCollection = false) {
    if (!this.grid.inBounds(x, y, z) || count <= 0) return 0;
    const st = this.grid.get(x, y, z);
    const n = st.name;
    if (n === "minecraft:composter") {
      const lvl = parseInt(st.properties.level ?? "0", 10) || 0;
      if (lvl < 7) {
        this.grid.set(x, y, z, { name: n, properties: { ...st.properties, level: String(lvl + 1) } });
        if (lvl + 1 === 7) {
          this.grid.set(x, y, z, { name: n, properties: { ...st.properties, level: "8" } });
        }
        return 1;
      }
      return 0;
    }
    if (!isContainerBlock(n)) return 0;
    const normId = normalizeItemId(itemId);
    const maxStack = getItemMaxStack(normId);
    const dbl = this.getDoubleChestHalves(x, y, z);
    if (dbl) {
      let remaining = count;
      const insertedR = this.insertIntoSingleSlots(
        this.ensureTileEntity(...dbl.rightPos),
        27,
        normId,
        remaining,
        maxStack,
        customName
      );
      remaining -= insertedR;
      if (remaining > 0) {
        const insertedL = this.insertIntoSingleSlots(
          this.ensureTileEntity(...dbl.leftPos),
          27,
          normId,
          remaining,
          maxStack,
          customName
        );
        remaining -= insertedL;
      }
      const totalIn = count - remaining;
      if (totalIn > 0 && trackCollection) this.recordCollection(tick, normId, totalIn);
      return totalIn;
    }
    if (n === "minecraft:crafter") {
      const items2 = this.ensureTileEntity(x, y, z);
      const disabled = new Set(this.grid.getTileEntity(x, y, z)?.disabledSlots ?? []);
      let inserted2 = 0;
      for (let step = 0; step < count; step++) {
        let targetSlot = -1;
        for (let s = 0; s < 9; s++) {
          if (disabled.has(s)) continue;
          const existing = items2.find((it) => it.slot === s && it.count > 0);
          if (!existing) {
            targetSlot = s;
            break;
          }
        }
        if (targetSlot < 0) {
          let bestCount = Infinity;
          for (let s = 0; s < 9; s++) {
            if (disabled.has(s)) continue;
            const existing = items2.find((it) => it.slot === s && it.count > 0);
            if (existing && canStackMatch(existing, { id: normId, customName }) && existing.count < maxStack && existing.count < bestCount) {
              bestCount = existing.count;
              targetSlot = s;
            }
          }
        }
        if (targetSlot < 0) break;
        const slotItem = items2.find((it) => it.slot === targetSlot && it.count > 0);
        if (slotItem) {
          slotItem.count++;
        } else {
          items2.push({ slot: targetSlot, id: normId, count: 1, ...customName ? { customName } : {} });
        }
        inserted2++;
      }
      return inserted2;
    }
    if (n === "minecraft:furnace" || n === "minecraft:blast_furnace" || n === "minecraft:smoker") {
      const targetSlot = fromSide === "down" ? 0 : 1;
      const items2 = this.ensureTileEntity(x, y, z);
      const cur = items2.find((it) => it.slot === targetSlot && it.count > 0);
      if (cur) {
        if (!canStackMatch(cur, { id: normId, customName })) return 0;
        const canAdd2 = Math.min(count, maxStack - cur.count);
        cur.count += canAdd2;
        return canAdd2;
      }
      const canAdd = Math.min(count, maxStack);
      items2.push({ slot: targetSlot, id: normId, count: canAdd, ...customName ? { customName } : {} });
      return canAdd;
    }
    const slots = getContainerSlotCount(n);
    const items = this.ensureTileEntity(x, y, z);
    const inserted = this.insertIntoSingleSlots(items, slots, normId, count, maxStack, customName);
    if (inserted > 0 && trackCollection && this.isStorageContainer(n)) {
      this.recordCollection(tick, normId, inserted);
    }
    return inserted;
  }
  insertIntoList(items, totalSlots, itemId, count, customName) {
    const normId = normalizeItemId(itemId);
    return this.insertIntoSingleSlots(items, totalSlots, normId, count, getItemMaxStack(normId), customName);
  }
  insertIntoSingleSlots(items, totalSlots, normId, count, maxStack, customName) {
    let remaining = count;
    items.sort((a, b) => a.slot - b.slot);
    for (let i = 0; i < items.length && remaining > 0; i++) {
      const cur = items[i];
      if (cur.count <= 0) continue;
      if (canStackMatch(cur, { id: normId, customName }) && cur.count < maxStack) {
        const add = Math.min(remaining, maxStack - cur.count);
        cur.count += add;
        remaining -= add;
      }
    }
    if (remaining > 0) {
      const occupied = /* @__PURE__ */ new Set();
      for (const it of items) {
        if (it.count > 0) occupied.add(it.slot);
      }
      for (let s = 0; s < totalSlots && remaining > 0; s++) {
        if (occupied.has(s)) continue;
        const add = Math.min(remaining, maxStack);
        items.push({
          slot: s,
          id: normId,
          count: add,
          ...customName ? { customName } : {}
        });
        occupied.add(s);
        remaining -= add;
      }
    }
    for (let i = items.length - 1; i >= 0; i--) {
      if (items[i].count <= 0) items.splice(i, 1);
    }
    return count - remaining;
  }
  /**
   * Attempts to extract 1 item from container at (x, y, z) that passes `canAccept`.
   */
  extractOneFromBlock(x, y, z, canAccept) {
    if (!this.grid.inBounds(x, y, z)) return null;
    const st = this.grid.get(x, y, z);
    const n = st.name;
    if (n === "minecraft:composter" && st.properties.level === "8") {
      const fake = { slot: 0, id: "minecraft:bone_meal", count: 1 };
      if (canAccept(fake)) {
        this.grid.set(x, y, z, { name: n, properties: { ...st.properties, level: "0" } });
        return { id: "minecraft:bone_meal" };
      }
      return null;
    }
    if (!isContainerBlock(n)) return null;
    const dbl = this.getDoubleChestHalves(x, y, z);
    if (dbl) {
      const rTe = this.grid.getTileEntity(...dbl.rightPos);
      if (rTe?.items) {
        const res = this.extractOneFromList(rTe.items, canAccept);
        if (res) return res;
      }
      const lTe = this.grid.getTileEntity(...dbl.leftPos);
      if (lTe?.items) {
        const res = this.extractOneFromList(lTe.items, canAccept);
        if (res) return res;
      }
      return null;
    }
    const te = this.grid.getTileEntity(x, y, z);
    if (!te?.items || te.items.length === 0) return null;
    if (n === "minecraft:furnace" || n === "minecraft:blast_furnace" || n === "minecraft:smoker") {
      const outSlot = te.items.find((it) => it.slot === 2 && it.count > 0);
      if (outSlot && canAccept(outSlot)) {
        outSlot.count--;
        const res = { id: normalizeItemId(outSlot.id), customName: outSlot.customName };
        if (outSlot.count <= 0) {
          te.items = te.items.filter((it) => it.count > 0);
        }
        return res;
      }
      return null;
    }
    return this.extractOneFromList(te.items, canAccept);
  }
  extractOneFromList(items, canAccept) {
    items.sort((a, b) => a.slot - b.slot);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.count <= 0) continue;
      if (!canAccept(it)) continue;
      it.count--;
      const res = { id: normalizeItemId(it.id), customName: it.customName };
      if (it.count <= 0) items.splice(i, 1);
      return res;
    }
    return null;
  }
  canListAccept(items, totalSlots, itemId, customName) {
    const normId = normalizeItemId(itemId);
    const maxStack = getItemMaxStack(normId);
    let occupied = 0;
    for (const it of items) {
      if (it.count <= 0) continue;
      occupied++;
      if (canStackMatch(it, { id: normId, customName }) && it.count < maxStack) return true;
    }
    return occupied < totalSlots;
  }
  canBlockAccept(x, y, z, itemId, customName, fromSide) {
    if (!this.grid.inBounds(x, y, z)) return false;
    const st = this.grid.get(x, y, z);
    const n = st.name;
    if (n === "minecraft:composter") return (parseInt(st.properties.level ?? "0", 10) || 0) < 7;
    if (!isContainerBlock(n)) return false;
    if (n === "minecraft:furnace" || n === "minecraft:blast_furnace" || n === "minecraft:smoker") {
      const targetSlot = fromSide === "down" ? 0 : 1;
      const cur = this.grid.getTileEntity(x, y, z)?.items?.find((it) => it.slot === targetSlot && it.count > 0);
      if (!cur) return true;
      return canStackMatch(cur, { id: itemId, customName }) && cur.count < getItemMaxStack(itemId);
    }
    const { items, totalSlots } = this.getCombinedItems(x, y, z);
    if (n === "minecraft:crafter") {
      const disabledCount = this.grid.getTileEntity(x, y, z)?.disabledSlots?.length ?? 0;
      return this.canListAccept(items, Math.max(0, 9 - disabledCount), itemId, customName);
    }
    return this.canListAccept(items, totalSlots, itemId, customName);
  }
  /**
   * Executes a Crafter pulse (consumes 1 of each occupied slot & inserts or ejects crafted result).
   */
  fireCrafter(x, y, z, tick, spawnDroppedItem) {
    const st = this.grid.get(x, y, z);
    if (st.name !== "minecraft:crafter") return false;
    const te = this.grid.getTileEntity(x, y, z);
    if (!te?.items || te.items.length === 0) return false;
    const slots = new Array(9).fill(null);
    for (const it of te.items) {
      if (it.slot >= 0 && it.slot < 9 && it.count > 0) {
        slots[it.slot] = normalizeItemId(it.id);
      }
    }
    const recipe = resolveCrafterRecipe(slots);
    if (!recipe) return false;
    for (const it of te.items) {
      if (it.slot >= 0 && it.slot < 9 && it.count > 0) it.count--;
    }
    te.items = te.items.filter((it) => it.count > 0);
    const front = st.properties.orientation?.split("_")[0] ?? "north";
    const [dx, dy, dz] = dirOffset(front);
    const tx = x + dx;
    const ty = y + dy;
    const tz = z + dz;
    const inserted = this.insertIntoBlock(tx, ty, tz, recipe.output, recipe.count, void 0, front, tick, true);
    const leftover = recipe.count - inserted;
    if (leftover > 0) {
      spawnDroppedItem(
        [x + 0.5 + dx * 0.65, y + 0.5 + dy * 0.65, z + 0.5 + dz * 0.65],
        [dx * 0.16, dy * 0.16 + 0.06, dz * 0.16],
        recipe.output,
        leftover
      );
    }
    return true;
  }
  /**
   * Advances all hoppers (8gt cooldown, push/pull/item pickup), hopper minecarts (1gt through-solid pickup!),
   * and furnaces/smokers/blast furnaces for 1 game tick.
   */
  tickContainers(tick, entities, isBlockPowered, markDirty) {
    const hoppers = [];
    const furnaces = [];
    this.grid.forEachNonAir((x, y, z, st, idx) => {
      if (st.name === "minecraft:hopper") {
        hoppers.push({ x, y, z, idx, facing: st.properties.facing ?? "down" });
      } else if (st.name === "minecraft:furnace" || st.name === "minecraft:blast_furnace" || st.name === "minecraft:smoker") {
        furnaces.push({ x, y, z, idx, name: st.name });
      }
    });
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (e.removed || e.kind !== "minecart" || e.minecart?.variant !== "hopper_minecart") continue;
      if (!e.minecart.hopperEnabled) continue;
      const bx = Math.floor(e.x);
      const by = Math.floor(e.y);
      const bz = Math.floor(e.z);
      let pulled = false;
      if (this.grid.inBounds(bx, by + 1, bz) && isContainerBlock(this.grid.getName(bx, by + 1, bz))) {
        const res = this.extractOneFromBlock(
          bx,
          by + 1,
          bz,
          (it) => this.canListAccept(e.minecart.items, 5, it.id, it.customName)
        );
        if (res) {
          this.insertIntoList(e.minecart.items, 5, res.id, 1, res.customName);
          pulled = true;
        }
      }
      if (!pulled) {
        for (let j = 0; j < entities.length; j++) {
          const itemEnt = entities[j];
          if (itemEnt.removed || itemEnt.kind !== "item" || !itemEnt.item) continue;
          if (Math.abs(itemEnt.x - e.x) <= 0.72 && Math.abs(itemEnt.z - e.z) <= 0.72 && itemEnt.y >= e.y - 0.1 && itemEnt.y <= e.y + 2.15) {
            const added = this.insertIntoList(
              e.minecart.items,
              5,
              itemEnt.item.itemId,
              itemEnt.item.count,
              itemEnt.item.customName
            );
            if (added > 0) {
              itemEnt.item.count -= added;
              if (itemEnt.item.count <= 0) itemEnt.removed = true;
            }
          }
        }
      }
    }
    for (let i = 0; i < hoppers.length; i++) {
      const h = hoppers[i];
      const powered = isBlockPowered(h.x, h.y, h.z);
      const curState = this.grid.get(h.x, h.y, h.z);
      const shouldEnabled = powered ? "false" : "true";
      if (curState.properties.enabled !== shouldEnabled) {
        this.grid.set(h.x, h.y, h.z, {
          name: "minecraft:hopper",
          properties: { ...curState.properties, enabled: shouldEnabled }
        });
      }
      let cd = this.hopperCooldowns.get(h.idx) ?? 0;
      if (cd > 0) {
        cd--;
        this.hopperCooldowns.set(h.idx, cd);
        continue;
      }
      if (powered) continue;
      let acted = false;
      const myItems = this.ensureTileEntity(h.x, h.y, h.z);
      if (myItems.length > 0) {
        const [dx, dy, dz] = dirOffset(h.facing);
        const tx = h.x + dx;
        const ty = h.y + dy;
        const tz = h.z + dz;
        if (this.grid.inBounds(tx, ty, tz) && (isContainerBlock(this.grid.getName(tx, ty, tz)) || this.grid.getName(tx, ty, tz) === "minecraft:composter")) {
          const targetWasEmptyHopper = this.grid.getName(tx, ty, tz) === "minecraft:hopper" && (this.grid.getTileEntity(tx, ty, tz)?.items?.length ?? 0) === 0;
          const extracted = this.extractOneFromList(
            myItems,
            (it) => this.canBlockAccept(tx, ty, tz, it.id, it.customName, h.facing)
          );
          if (extracted) {
            const targetName = this.grid.getName(tx, ty, tz);
            this.insertIntoBlock(
              tx,
              ty,
              tz,
              extracted.id,
              1,
              extracted.customName,
              h.facing,
              tick,
              this.isStorageContainer(targetName)
            );
            if (targetWasEmptyHopper) {
              this.hopperCooldowns.set(this.grid.index(tx, ty, tz), 8);
            }
            acted = true;
          }
        } else {
          const cart = entities.find(
            (e) => !e.removed && e.kind === "minecart" && (e.minecart?.variant === "hopper_minecart" || e.minecart?.variant === "chest_minecart") && Math.floor(e.x) === tx && Math.floor(e.y) === ty && Math.floor(e.z) === tz
          );
          if (cart?.minecart) {
            const maxSlots = cart.minecart.variant === "chest_minecart" ? 27 : 5;
            const extracted = this.extractOneFromList(
              myItems,
              (it) => this.canListAccept(cart.minecart.items, maxSlots, it.id, it.customName)
            );
            if (extracted) {
              this.insertIntoList(cart.minecart.items, maxSlots, extracted.id, 1, extracted.customName);
              acted = true;
            }
          }
        }
      }
      const ay = h.y + 1;
      let hasContainerAbove = false;
      if (this.grid.inBounds(h.x, ay, h.z)) {
        const aboveName = this.grid.getName(h.x, ay, h.z);
        if (isContainerBlock(aboveName) || aboveName === "minecraft:composter") {
          hasContainerAbove = true;
          const extracted = this.extractOneFromBlock(
            h.x,
            ay,
            h.z,
            (it) => this.canListAccept(myItems, 5, it.id, it.customName)
          );
          if (extracted) {
            this.insertIntoList(myItems, 5, extracted.id, 1, extracted.customName);
            acted = true;
          }
        }
      }
      if (!hasContainerAbove) {
        const cartAbove = entities.find(
          (e) => !e.removed && e.kind === "minecart" && (e.minecart?.variant === "hopper_minecart" || e.minecart?.variant === "chest_minecart") && Math.abs(e.x - (h.x + 0.5)) <= 0.72 && Math.abs(e.z - (h.z + 0.5)) <= 0.72 && e.y >= h.y + 0.8 && e.y <= h.y + 1.8
        );
        if (cartAbove?.minecart) {
          const extracted = this.extractOneFromList(
            cartAbove.minecart.items,
            (it) => this.canListAccept(myItems, 5, it.id, it.customName)
          );
          if (extracted) {
            this.insertIntoList(myItems, 5, extracted.id, 1, extracted.customName);
            acted = true;
          }
        }
        const aboveState = this.grid.inBounds(h.x, ay, h.z) ? this.grid.get(h.x, ay, h.z) : null;
        const blockedByFullCube = aboveState !== null && isFullSolidCube(aboveState) && aboveState.name !== "minecraft:soul_sand" && aboveState.name !== "minecraft:mud" && aboveState.name !== "minecraft:honey_block";
        if (!blockedByFullCube) {
          for (let j = 0; j < entities.length; j++) {
            const itemEnt = entities[j];
            if (itemEnt.removed || itemEnt.kind !== "item" || !itemEnt.item) continue;
            if (itemEnt.x >= h.x - 0.1 && itemEnt.x <= h.x + 1.1 && itemEnt.z >= h.z - 0.1 && itemEnt.z <= h.z + 1.1 && itemEnt.y >= h.y + 0.55 && itemEnt.y <= h.y + 2.08) {
              const added = this.insertIntoList(
                myItems,
                5,
                itemEnt.item.itemId,
                itemEnt.item.count,
                itemEnt.item.customName
              );
              if (added > 0) {
                itemEnt.item.count -= added;
                if (itemEnt.item.count <= 0) itemEnt.removed = true;
                const [dx, dy, dz] = dirOffset(h.facing);
                const tName = this.grid.inBounds(h.x + dx, h.y + dy, h.z + dz) ? this.grid.getName(h.x + dx, h.y + dy, h.z + dz) : "minecraft:air";
                if (!this.isStorageContainer(tName) && tName !== "minecraft:hopper") {
                  this.recordCollection(tick, itemEnt.item.itemId, added);
                }
                acted = true;
                break;
              }
            }
          }
        }
      }
      if (acted) {
        this.hopperCooldowns.set(h.idx, 7);
      }
    }
    for (let i = 0; i < furnaces.length; i++) {
      const f = furnaces[i];
      const te = this.grid.getTileEntity(f.x, f.y, f.z);
      if (!te?.items) continue;
      let rt = this.furnaceStates.get(f.idx);
      if (!rt) {
        rt = { burnRemaining: 0, cookProgress: 0 };
        this.furnaceStates.set(f.idx, rt);
      }
      const inSlot = te.items.find((it) => it.slot === 0 && it.count > 0);
      const fuelSlot = te.items.find((it) => it.slot === 1 && it.count > 0);
      const outSlot = te.items.find((it) => it.slot === 2 && it.count > 0);
      const resultId = inSlot ? SMELTING_RECIPES[normalizeItemId(inSlot.id)] : void 0;
      const canSmelt = Boolean(
        resultId && (!outSlot || normalizeItemId(outSlot.id) === resultId && outSlot.count < 64)
      );
      if (rt.burnRemaining > 0) rt.burnRemaining--;
      if (rt.burnRemaining === 0 && canSmelt && fuelSlot) {
        const ft = FUEL_TICKS[normalizeItemId(fuelSlot.id)] ?? 200;
        rt.burnRemaining = ft;
        fuelSlot.count--;
        if (fuelSlot.count <= 0) {
          te.items = te.items.filter((it) => it.count > 0);
        }
      }
      const cookTime = f.name === "minecraft:furnace" ? 200 : 100;
      if (rt.burnRemaining > 0 && canSmelt && inSlot && resultId) {
        rt.cookProgress++;
        if (rt.cookProgress >= cookTime) {
          rt.cookProgress = 0;
          inSlot.count--;
          if (outSlot) outSlot.count++;
          else te.items.push({ slot: 2, id: resultId, count: 1 });
          te.items = te.items.filter((it) => it.count > 0);
        }
      } else {
        rt.cookProgress = 0;
      }
      const curSt = this.grid.get(f.x, f.y, f.z);
      const shouldLit = rt.burnRemaining > 0 ? "true" : "false";
      if (curSt.properties.lit !== shouldLit) {
        this.grid.set(f.x, f.y, f.z, {
          name: curSt.name,
          properties: { ...curSt.properties, lit: shouldLit }
        });
        markDirty(f.x, f.y, f.z, false, true);
      }
    }
  }
  inspectContainer(x, y, z, locked) {
    if (!this.grid.inBounds(x, y, z)) return void 0;
    const st = this.grid.get(x, y, z);
    if (!isContainerBlock(st.name)) return void 0;
    const { items, totalSlots } = this.getCombinedItems(x, y, z);
    const dbl = this.getDoubleChestHalves(x, y, z);
    const shortName = st.name.replace(/^minecraft:/, "").replace(/_/g, " ");
    const title = dbl ? `Double ${shortName.replace(/\b\w/g, (c) => c.toUpperCase())}` : shortName.replace(/\b\w/g, (c) => c.toUpperCase());
    const views = items.map((it) => ({
      slot: it.slot,
      id: normalizeItemId(it.id),
      count: it.count,
      ...it.customName ? { customName: it.customName } : {}
    }));
    return {
      pos: [x, y, z],
      blockName: st.name,
      title,
      totalSlots,
      comparatorSignal: computeContainerComparatorSignal(items, totalSlots),
      isDoubleChest: Boolean(dbl),
      partnerPos: dbl ? dbl.leftPos[0] === x && dbl.leftPos[2] === z ? dbl.rightPos : dbl.leftPos : void 0,
      locked,
      disabledSlots: this.grid.getTileEntity(x, y, z)?.disabledSlots,
      items: views
    };
  }
  getLootSummary(currentTick) {
    const windowTicks = Math.min(Math.max(currentTick, 20), 1200);
    const cutoff = currentTick - windowTicks;
    while (this.recentCollectEvents.length > 0 && this.recentCollectEvents[0].tick < cutoff) {
      this.recentCollectEvents.shift();
    }
    const recentByItem = /* @__PURE__ */ new Map();
    for (const ev of this.recentCollectEvents) {
      recentByItem.set(ev.item, (recentByItem.get(ev.item) ?? 0) + ev.count);
    }
    const scaleToHour = 72e3 / Math.max(windowTicks, 20);
    const out = [];
    for (const [item, count] of this.collectedCounts.entries()) {
      const recent = recentByItem.get(item) ?? 0;
      out.push({
        item,
        count,
        perHour: Math.round(recent * scaleToHour)
      });
    }
    out.sort((a, b) => b.count - a.count || a.item.localeCompare(b.item));
    return out;
  }
};

// src/core/sim/fluid-sim.ts
var HORIZONTAL_DIRS4 = ["north", "east", "south", "west"];
function isFlowBlockingNonSolid(state) {
  const n = state.name;
  if (n.endsWith("_sign") || n.endsWith("_wall_sign") || n.endsWith("_hanging_sign") || n.endsWith("_wall_hanging_sign") || n.endsWith("_banner") || n.endsWith("_wall_banner") || n.endsWith("_fence_gate") || n.endsWith("_door") || n.endsWith("_trapdoor") || n.endsWith("_button") || n.endsWith("_pressure_plate") || n === "minecraft:ladder" || n === "minecraft:vine" || n === "minecraft:sugar_cane" || n === "minecraft:bamboo" || n === "minecraft:cobweb" || n === "minecraft:kelp" || n === "minecraft:kelp_plant" || n === "minecraft:bubble_column") {
    return true;
  }
  return false;
}
function isFluidWashable(name) {
  return name === "minecraft:redstone_wire" || name === "minecraft:repeater" || name === "minecraft:comparator" || name === "minecraft:redstone_torch" || name === "minecraft:redstone_wall_torch" || name === "minecraft:torch" || name === "minecraft:wall_torch" || name === "minecraft:soul_torch" || name === "minecraft:soul_wall_torch" || name === "minecraft:lever" || name === "minecraft:short_grass" || name === "minecraft:tall_grass" || name === "minecraft:poppy" || name === "minecraft:dandelion" || name === "minecraft:wheat" || name === "minecraft:carrots" || name === "minecraft:potatoes" || name === "minecraft:beetroots" || name.endsWith("_carpet") || name === "minecraft:snow" || name === "minecraft:rail" || name === "minecraft:powered_rail" || name === "minecraft:detector_rail" || name === "minecraft:activator_rail";
}
function isWaterLike(state) {
  return state.name === "minecraft:water" || state.name === "minecraft:bubble_column" || state.properties.waterlogged === "true";
}
function isWaterSource(state) {
  if (state.name === "minecraft:water") return (parseInt(state.properties.level ?? "0", 10) || 0) === 0;
  if (state.name === "minecraft:bubble_column") return true;
  return state.properties.waterlogged === "true";
}
function getWaterLevel(state) {
  if (state.name === "minecraft:water") return parseInt(state.properties.level ?? "0", 10) || 0;
  if (state.name === "minecraft:bubble_column") return 0;
  if (state.properties.waterlogged === "true") return 0;
  return -1;
}
function getLavaLevel(state) {
  if (state.name === "minecraft:lava") return parseInt(state.properties.level ?? "0", 10) || 0;
  return -1;
}
function canFluidEnter(state) {
  if (isAirName(state.name)) return true;
  if (state.name === "minecraft:water" || state.name === "minecraft:lava") return true;
  if (isFlowBlockingNonSolid(state)) return false;
  return isFluidWashable(state.name);
}
function isSolidFluidFloor(state) {
  if (isAirName(state.name)) return false;
  if (state.name === "minecraft:water" || state.name === "minecraft:lava" || state.name === "minecraft:bubble_column") {
    return false;
  }
  if (isFlowBlockingNonSolid(state)) return false;
  if (isFluidWashable(state.name)) return false;
  return true;
}
function getFluidFlowVector(grid, x, y, z, fluid) {
  if (!grid.inBounds(x, y, z)) return [0, 0, 0];
  const st = grid.get(x, y, z);
  const getLvl = fluid === "water" ? getWaterLevel : getLavaLevel;
  const rawSelf = getLvl(st);
  if (rawSelf < 0) return [0, 0, 0];
  const effLevel = (lvl) => lvl >= 8 ? 0 : lvl;
  const selfEff = effLevel(rawSelf);
  let fx = 0;
  let fz = 0;
  for (const dir of HORIZONTAL_DIRS4) {
    const [dx, , dz] = dirOffset(dir);
    const nx = x + dx;
    const nz = z + dz;
    if (!grid.inBounds(nx, y, nz)) continue;
    const nb = grid.get(nx, y, nz);
    const nbRaw = getLvl(nb);
    if (nbRaw >= 0) {
      const nbEff = effLevel(nbRaw);
      const diff = nbEff - selfEff;
      if (diff !== 0) {
        fx += dx * diff;
        fz += dz * diff;
      }
    } else if (canFluidEnter(nb)) {
      const nbBelow = grid.inBounds(nx, y - 1, nz) ? getLvl(grid.get(nx, y - 1, nz)) : -1;
      if (nbBelow >= 0) {
        const diff = effLevel(nbBelow) - (selfEff - 8);
        fx += dx * diff;
        fz += dz * diff;
      }
    }
  }
  const mag = Math.hypot(fx, fz);
  if (mag > 1e-4) {
    return [fx / mag, rawSelf >= 8 ? -0.4 : 0, fz / mag];
  }
  return [0, rawSelf >= 8 ? -0.4 : 0, 0];
}
var FluidSimulator = class {
  grid;
  isNether;
  dirtyWater = /* @__PURE__ */ new Set();
  dirtyLava = /* @__PURE__ */ new Set();
  constructor(grid, dimension = "overworld") {
    this.grid = grid;
    this.isNether = dimension === "nether";
    this.seedAllFluids();
  }
  seedAllFluids() {
    this.grid.forEachNonAir((_x, _y, _z, st, idx) => {
      if (st.name === "minecraft:water" || st.name === "minecraft:bubble_column" || st.properties.waterlogged === "true") {
        this.dirtyWater.add(idx);
      } else if (st.name === "minecraft:lava") {
        this.dirtyLava.add(idx);
      }
    });
  }
  notifyBlockChanged(x, y, z) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          const nz = z + dz;
          if (!this.grid.inBounds(nx, ny, nz)) continue;
          const idx = this.grid.index(nx, ny, nz);
          const st = this.grid.get(nx, ny, nz);
          if (isWaterLike(st) || isAirName(st.name)) this.dirtyWater.add(idx);
          if (st.name === "minecraft:lava" || isAirName(st.name)) this.dirtyLava.add(idx);
        }
      }
    }
  }
  /**
   * Shortest-path BFS (up to `maxDist` blocks) to find horizontal directions leading to a drop-off.
   */
  findDownhillDirections(x, y, z, maxDist) {
    if (y <= 0) return [...HORIZONTAL_DIRS4];
    let bestDist = maxDist + 1;
    const distByDir = {
      north: 99,
      east: 99,
      south: 99,
      west: 99
    };
    for (const startDir of HORIZONTAL_DIRS4) {
      const [sdx, , sdz] = dirOffset(startDir);
      const sx = x + sdx;
      const sz = z + sdz;
      if (!this.grid.inBounds(sx, y, sz)) continue;
      if (!canFluidEnter(this.grid.get(sx, y, sz))) continue;
      const visited = /* @__PURE__ */ new Set();
      const queue = [[sx, sz, 1]];
      visited.add(sx + sz * this.grid.size[0]);
      let found = 99;
      while (queue.length > 0) {
        const [cx, cz, dist] = queue.shift();
        if (dist >= bestDist) break;
        if (canFluidEnter(this.grid.get(cx, y - 1, cz))) {
          found = dist;
          break;
        }
        if (dist >= maxDist) continue;
        for (const d of HORIZONTAL_DIRS4) {
          const [dx, , dz] = dirOffset(d);
          const nx = cx + dx;
          const nz = cz + dz;
          if (!this.grid.inBounds(nx, y, nz)) continue;
          const k = nx + nz * this.grid.size[0];
          if (visited.has(k)) continue;
          if (!canFluidEnter(this.grid.get(nx, y, nz))) continue;
          visited.add(k);
          queue.push([nx, nz, dist + 1]);
        }
      }
      distByDir[startDir] = found;
      if (found < bestDist) bestDist = found;
    }
    if (bestDist > maxDist) return [...HORIZONTAL_DIRS4];
    return HORIZONTAL_DIRS4.filter((d) => distByDir[d] === bestDist);
  }
  /**
   * Checks water + lava interactions at (x, y, z) when lava or water arrives.
   */
  tryMixFluid(x, y, z, placedFluid, markDirty) {
    const st = this.grid.get(x, y, z);
    if (placedFluid === "lava") {
      if (y > 0 && this.grid.getName(x, y - 1, z) === "minecraft:soul_soil") {
        for (const d of HORIZONTAL_DIRS4) {
          const [dx, , dz] = dirOffset(d);
          if (this.grid.inBounds(x + dx, y, z + dz) && this.grid.getName(x + dx, y, z + dz) === "minecraft:blue_ice") {
            this.grid.set(x, y, z, { name: "minecraft:basalt", properties: { axis: "y" } });
            markDirty(x, y, z, true, true);
            this.notifyBlockChanged(x, y, z);
            return true;
          }
        }
      }
      for (const d of HORIZONTAL_DIRS4) {
        const [dx, , dz] = dirOffset(d);
        if (this.grid.inBounds(x + dx, y, z + dz) && isWaterLike(this.grid.get(x + dx, y, z + dz))) {
          const isSrc = getLavaLevel(st) === 0;
          this.grid.set(x, y, z, {
            name: isSrc ? "minecraft:obsidian" : "minecraft:cobblestone",
            properties: {}
          });
          markDirty(x, y, z, true, true);
          this.notifyBlockChanged(x, y, z);
          return true;
        }
      }
      if (y > 0 && isWaterLike(this.grid.get(x, y - 1, z))) {
        this.grid.set(x, y - 1, z, { name: "minecraft:stone", properties: {} });
        markDirty(x, y - 1, z, true, true);
        this.notifyBlockChanged(x, y - 1, z);
        return true;
      }
    } else {
      for (const d of HORIZONTAL_DIRS4) {
        const [dx, , dz] = dirOffset(d);
        const nx = x + dx;
        const nz = z + dz;
        if (!this.grid.inBounds(nx, y, nz)) continue;
        const nb = this.grid.get(nx, y, nz);
        if (nb.name === "minecraft:lava") {
          const isSrc = getLavaLevel(nb) === 0;
          this.grid.set(nx, y, nz, {
            name: isSrc ? "minecraft:obsidian" : "minecraft:cobblestone",
            properties: {}
          });
          markDirty(nx, y, nz, true, true);
          this.notifyBlockChanged(nx, y, nz);
        }
      }
    }
    return false;
  }
  /**
   * Synchronizes Soul Sand (drag=false upward) and Magma Block (drag=true downward) bubble columns
   * across any contiguous vertical stack of water source blocks!
   */
  updateBubbleColumnsAt(x, y, z, markDirty) {
    const cur = this.grid.get(x, y, z);
    if (cur.name !== "minecraft:water" && cur.name !== "minecraft:bubble_column") return;
    if (cur.name === "minecraft:water" && (parseInt(cur.properties.level ?? "0", 10) || 0) !== 0) return;
    const below = y > 0 ? this.grid.get(x, y - 1, z) : null;
    if (!below) return;
    let wantDrag = null;
    if (below.name === "minecraft:soul_sand") wantDrag = "false";
    else if (below.name === "minecraft:magma_block") wantDrag = "true";
    else if (below.name === "minecraft:bubble_column") {
      wantDrag = below.properties.drag === "true" ? "true" : "false";
    }
    if (wantDrag !== null) {
      if (cur.name !== "minecraft:bubble_column" || cur.properties.drag !== wantDrag) {
        this.grid.set(x, y, z, {
          name: "minecraft:bubble_column",
          properties: { drag: wantDrag }
        });
        markDirty(x, y, z, false, false);
        if (this.grid.inBounds(x, y + 1, z)) {
          this.dirtyWater.add(this.grid.index(x, y + 1, z));
        }
      }
    } else if (cur.name === "minecraft:bubble_column") {
      this.grid.set(x, y, z, { name: "minecraft:water", properties: { level: "0" } });
      markDirty(x, y, z, false, false);
      if (this.grid.inBounds(x, y + 1, z)) {
        this.dirtyWater.add(this.grid.index(x, y + 1, z));
      }
    }
  }
  tickFluids(tick, markDirty, onWashBlock) {
    if (tick % 5 === 0 && this.dirtyWater.size > 0) {
      const batch = Array.from(this.dirtyWater);
      this.dirtyWater.clear();
      this.stepFluidBatch(batch, "water", 1, 7, 4, markDirty, onWashBlock);
    }
    const lavaInterval = this.isNether ? 10 : 30;
    if (tick % lavaInterval === 0 && this.dirtyLava.size > 0) {
      const batch = Array.from(this.dirtyLava);
      this.dirtyLava.clear();
      this.stepFluidBatch(
        batch,
        "lava",
        this.isNether ? 1 : 2,
        this.isNether ? 7 : 6,
        this.isNether ? 4 : 2,
        markDirty,
        onWashBlock
      );
    }
  }
  stepFluidBatch(indices, fluid, stepCost, maxLevel, slopeSearchDist, markDirty, onWashBlock) {
    const fluidBlock = fluid === "water" ? "minecraft:water" : "minecraft:lava";
    const dirtySet = fluid === "water" ? this.dirtyWater : this.dirtyLava;
    const getLvl = fluid === "water" ? getWaterLevel : getLavaLevel;
    for (let i = 0; i < indices.length; i++) {
      const [x, y, z] = this.grid.coordsFromIndex(indices[i]);
      if (!this.grid.inBounds(x, y, z)) continue;
      const st = this.grid.get(x, y, z);
      if (fluid === "water") {
        this.updateBubbleColumnsAt(x, y, z, markDirty);
      }
      const curLvl = getLvl(st);
      if (curLvl < 0) continue;
      if (this.tryMixFluid(x, y, z, fluid, markDirty)) continue;
      const isSource = curLvl === 0;
      const isWaterloggedHost = fluid === "water" && st.name !== "minecraft:water" && st.name !== "minecraft:bubble_column";
      let effLvl = curLvl;
      if (!isSource && !isWaterloggedHost) {
        let bestNeighbor = 99;
        let horizontalSources = 0;
        for (const d of HORIZONTAL_DIRS4) {
          const [dx, , dz] = dirOffset(d);
          const nx = x + dx;
          const nz = z + dz;
          if (!this.grid.inBounds(nx, y, nz)) continue;
          const nSt = this.grid.get(nx, y, nz);
          const nLvl = getLvl(nSt);
          if (nLvl >= 0) {
            if (nLvl === 0) horizontalSources++;
            const normN = nLvl >= 8 ? 0 : nLvl;
            if (normN < bestNeighbor) bestNeighbor = normN;
          }
        }
        const aboveLvl = this.grid.inBounds(x, y + 1, z) ? getLvl(this.grid.get(x, y + 1, z)) : -1;
        if (fluid === "water" && horizontalSources >= 2 && y > 0 && (isSolidFluidFloor(this.grid.get(x, y - 1, z)) || isWaterSource(this.grid.get(x, y - 1, z)))) {
          this.grid.set(x, y, z, { name: fluidBlock, properties: { level: "0" } });
          markDirty(x, y, z, false, false);
          this.notifyBlockChanged(x, y, z);
          effLvl = 0;
        } else {
          let desiredLvl;
          if (aboveLvl >= 0) {
            desiredLvl = 8;
          } else if (bestNeighbor <= maxLevel - stepCost) {
            desiredLvl = bestNeighbor + stepCost;
          } else {
            desiredLvl = 99;
          }
          if (desiredLvl > maxLevel && desiredLvl !== 8) {
            const curNorm = curLvl >= 8 ? 0 : curLvl;
            const nextDrain = curNorm + stepCost;
            if (nextDrain > maxLevel) {
              this.grid.set(x, y, z, { name: "minecraft:air", properties: {} });
              markDirty(x, y, z, false, fluid === "lava");
              this.notifyBlockChanged(x, y, z);
              continue;
            } else {
              this.grid.set(x, y, z, { name: fluidBlock, properties: { level: String(nextDrain) } });
              markDirty(x, y, z, false, false);
              dirtySet.add(this.grid.index(x, y, z));
              this.notifyBlockChanged(x, y, z);
              continue;
            }
          } else if (desiredLvl !== curLvl) {
            this.grid.set(x, y, z, { name: fluidBlock, properties: { level: String(desiredLvl) } });
            markDirty(x, y, z, false, false);
            this.notifyBlockChanged(x, y, z);
            effLvl = desiredLvl;
          }
        }
      }
      if (y > 0) {
        const below = this.grid.get(x, y - 1, z);
        if (canFluidEnter(below)) {
          const bLvl = getLvl(below);
          if (bLvl !== 8 && bLvl !== 0) {
            if (isFluidWashable(below.name)) onWashBlock?.(x, y - 1, z, below);
            this.grid.set(x, y - 1, z, { name: fluidBlock, properties: { level: "8" } });
            markDirty(x, y - 1, z, false, fluid === "lava");
            dirtySet.add(this.grid.index(x, y - 1, z));
            this.notifyBlockChanged(x, y - 1, z);
          }
          if (effLvl !== 0 && !isWaterloggedHost) continue;
        }
      }
      const nextHorizLvl = effLvl === 0 || effLvl >= 8 ? stepCost : effLvl + stepCost;
      if (nextHorizLvl > maxLevel) continue;
      const spreadDirs = this.findDownhillDirections(x, y, z, slopeSearchDist);
      for (const dir of spreadDirs) {
        if (isWaterloggedHost && st.name.endsWith("_stairs") && st.properties.facing === dir) {
          continue;
        }
        const [dx, , dz] = dirOffset(dir);
        const nx = x + dx;
        const nz = z + dz;
        if (!this.grid.inBounds(nx, y, nz)) continue;
        const target = this.grid.get(nx, y, nz);
        if (fluid === "water" && target.name === "minecraft:lava") {
          this.tryMixFluid(x, y, z, "water", markDirty);
          continue;
        }
        if (fluid === "lava" && isWaterLike(target)) {
          this.tryMixFluid(x, y, z, "lava", markDirty);
          continue;
        }
        if (!canFluidEnter(target)) continue;
        const targetLvl = getLvl(target);
        if (targetLvl >= 0 && (targetLvl === 0 || targetLvl <= nextHorizLvl)) continue;
        if (isFluidWashable(target.name)) onWashBlock?.(nx, y, nz, target);
        this.grid.set(nx, y, nz, {
          name: fluidBlock,
          properties: { level: String(nextHorizLvl) }
        });
        markDirty(nx, y, nz, false, fluid === "lava");
        dirtySet.add(this.grid.index(nx, y, nz));
        this.notifyBlockChanged(nx, y, nz);
      }
    }
  }
};

// src/core/sim/redstone-sim.ts
var HORIZONTAL_DIRS5 = ["north", "east", "south", "west"];
var DIRS_6 = ["north", "east", "south", "west", "up", "down"];
function oppositeDir6(dir) {
  if (dir === "up") return "down";
  if (dir === "down") return "up";
  return oppositeDir(dir);
}
var IMMOVABLE_EXACT = /* @__PURE__ */ new Set([
  "minecraft:bedrock",
  "minecraft:obsidian",
  "minecraft:crying_obsidian",
  "minecraft:reinforced_deepslate",
  "minecraft:barrier",
  "minecraft:command_block",
  "minecraft:chain_command_block",
  "minecraft:repeating_command_block",
  "minecraft:structure_block",
  "minecraft:jigsaw",
  "minecraft:end_portal",
  "minecraft:end_portal_frame",
  "minecraft:end_gateway",
  "minecraft:nether_portal",
  "minecraft:respawn_anchor",
  "minecraft:lodestone",
  "minecraft:light",
  "minecraft:piston_head",
  "minecraft:moving_piston",
  "minecraft:chest",
  "minecraft:trapped_chest",
  "minecraft:ender_chest",
  "minecraft:barrel",
  "minecraft:hopper",
  "minecraft:dispenser",
  "minecraft:dropper",
  "minecraft:furnace",
  "minecraft:blast_furnace",
  "minecraft:smoker",
  "minecraft:crafter",
  "minecraft:spawner",
  "minecraft:trial_spawner",
  "minecraft:vault",
  "minecraft:enchanting_table",
  "minecraft:brewing_stand",
  "minecraft:beacon",
  "minecraft:jukebox",
  "minecraft:lectern",
  "minecraft:chiseled_bookshelf",
  "minecraft:decorated_pot",
  "minecraft:campfire",
  "minecraft:soul_campfire",
  "minecraft:daylight_detector",
  "minecraft:sculk_sensor",
  "minecraft:calibrated_sculk_sensor",
  "minecraft:sculk_shrieker",
  "minecraft:sculk_catalyst",
  "minecraft:beehive",
  "minecraft:bee_nest",
  "minecraft:bell",
  "minecraft:conduit",
  "minecraft:suspicious_sand",
  "minecraft:suspicious_gravel"
]);
var DESTROY_EXACT = /* @__PURE__ */ new Set([
  "minecraft:water",
  "minecraft:lava",
  "minecraft:bubble_column",
  "minecraft:fire",
  "minecraft:soul_fire",
  "minecraft:sugar_cane",
  "minecraft:bamboo",
  "minecraft:bamboo_sapling",
  "minecraft:cactus",
  "minecraft:melon",
  "minecraft:pumpkin",
  "minecraft:carved_pumpkin",
  "minecraft:jack_o_lantern",
  "minecraft:wheat",
  "minecraft:carrots",
  "minecraft:potatoes",
  "minecraft:beetroots",
  "minecraft:melon_stem",
  "minecraft:pumpkin_stem",
  "minecraft:attached_melon_stem",
  "minecraft:attached_pumpkin_stem",
  "minecraft:kelp",
  "minecraft:kelp_plant",
  "minecraft:seagrass",
  "minecraft:tall_seagrass",
  "minecraft:short_grass",
  "minecraft:tall_grass",
  "minecraft:fern",
  "minecraft:redstone_wire",
  "minecraft:repeater",
  "minecraft:comparator",
  "minecraft:redstone_torch",
  "minecraft:redstone_wall_torch",
  "minecraft:torch",
  "minecraft:wall_torch",
  "minecraft:soul_torch",
  "minecraft:soul_wall_torch",
  "minecraft:lever",
  "minecraft:tripwire",
  "minecraft:tripwire_hook",
  "minecraft:ladder",
  "minecraft:vine",
  "minecraft:cobweb",
  "minecraft:snow",
  "minecraft:lantern",
  "minecraft:soul_lantern",
  "minecraft:turtle_egg",
  "minecraft:cake",
  "minecraft:scaffolding",
  "minecraft:dragon_egg",
  "minecraft:shulker_box",
  "minecraft:poppy",
  "minecraft:dandelion",
  "minecraft:cornflower",
  "minecraft:wither_rose",
  "minecraft:sweet_berry_bush"
]);
function getPistonPushReaction(state) {
  const n = state.name;
  if (isAirName(n)) return "DESTROY";
  if ((n === "minecraft:piston" || n === "minecraft:sticky_piston") && state.properties.extended === "true") {
    return "BLOCK";
  }
  if (IMMOVABLE_EXACT.has(n) || n.endsWith("_sign") || n.endsWith("_wall_sign") || n.endsWith("_hanging_sign") || n.endsWith("_banner") || n.endsWith("_wall_banner") || n.endsWith("_skull") || n.endsWith("_head")) {
    return "BLOCK";
  }
  if (n.endsWith("_glazed_terracotta")) return "PUSH_ONLY";
  if (DESTROY_EXACT.has(n) || n.endsWith("_shulker_box") || n.endsWith("_door") || n.endsWith("_bed") || n.endsWith("_carpet") || n.endsWith("_leaves") || n.endsWith("_sapling") || n.endsWith("_button") || n.endsWith("_pressure_plate") || n.endsWith("_tulip") || n.endsWith("_flower")) {
    return "DESTROY";
  }
  return "NORMAL";
}
function isStickyBlock(name) {
  return name === "minecraft:slime_block" || name === "minecraft:honey_block";
}
function canBlocksStick(a, b) {
  if (a === "minecraft:slime_block" && b === "minecraft:honey_block") return false;
  if (a === "minecraft:honey_block" && b === "minecraft:slime_block") return false;
  return isStickyBlock(a) || isStickyBlock(b);
}
function getDroppedLootForDestroyedBlock(state) {
  const n = state.name;
  if (isAirName(n) || n === "minecraft:water" || n === "minecraft:lava" || n === "minecraft:bubble_column" || n === "minecraft:fire" || n === "minecraft:soul_fire") {
    return null;
  }
  if (n === "minecraft:melon") return { item: "minecraft:melon_slice", count: 5 };
  if (n === "minecraft:sugar_cane") return { item: "minecraft:sugar_cane", count: 1 };
  if (n === "minecraft:bamboo") return { item: "minecraft:bamboo", count: 1 };
  if (n === "minecraft:cactus") return { item: "minecraft:cactus", count: 1 };
  if (n === "minecraft:kelp" || n === "minecraft:kelp_plant") return { item: "minecraft:kelp", count: 1 };
  if (n === "minecraft:wheat") {
    return state.properties.age === "7" ? { item: "minecraft:wheat", count: 1 } : { item: "minecraft:wheat_seeds", count: 1 };
  }
  if (n === "minecraft:carrots") return { item: "minecraft:carrot", count: state.properties.age === "7" ? 3 : 1 };
  if (n === "minecraft:potatoes") return { item: "minecraft:potato", count: state.properties.age === "7" ? 3 : 1 };
  if (n === "minecraft:beetroots") return { item: "minecraft:beetroot", count: state.properties.age === "3" ? 1 : 0 };
  if (n === "minecraft:redstone_wire") return { item: "minecraft:redstone", count: 1 };
  if (n === "minecraft:redstone_wall_torch") return { item: "minecraft:redstone_torch", count: 1 };
  if (n === "minecraft:wall_torch") return { item: "minecraft:torch", count: 1 };
  return { item: n, count: 1 };
}
var RedstoneSimulator = class {
  grid;
  registry;
  containers;
  /** Per-voxel strong power (0..15) and weak power (0..15) computed each tick */
  strongPower;
  weakPower;
  dustPower;
  prevPowered = new Uint8Array(0);
  // lazy initialized in constructor
  scheduleQueue = [];
  scheduledKeys = /* @__PURE__ */ new Set();
  /** Torch burnout history: idx -> array of turn-off ticks within last 60gt */
  torchOffHistory = /* @__PURE__ */ new Map();
  torchBurnoutUntil = /* @__PURE__ */ new Map();
  /** Piston pulse start ticks to detect 1-2gt sticky-piston block spitting! */
  pistonExtendStartTick = /* @__PURE__ */ new Map();
  activePistons = /* @__PURE__ */ new Map();
  /** Previous comparator output values (0..15) */
  comparatorOutputs = /* @__PURE__ */ new Map();
  /** Observer state snapshots of watched neighbor block strings */
  observerSnapshots = /* @__PURE__ */ new Map();
  /** Entity-triggered overrides (pressure plates, detector rails, tripwires) */
  pressurePlatePower = /* @__PURE__ */ new Map();
  detectorRailActive = /* @__PURE__ */ new Map();
  /** Target block pulse timers */
  targetPower = /* @__PURE__ */ new Map();
  /** Powered rail / activator rail 8-block propagation power map */
  railPoweredSet = /* @__PURE__ */ new Set();
  /** Previous tick rising-edge tracking for copper bulbs, dispensers, droppers, crafters, doors */
  prevMechanismPowered;
  constructor(grid, registry, containers) {
    this.grid = grid;
    this.registry = registry;
    this.containers = containers;
    const total = grid.volume;
    this.strongPower = new Uint8Array(total);
    this.weakPower = new Uint8Array(total);
    this.dustPower = new Uint8Array(total);
    this.prevPowered = new Uint8Array(total);
    this.prevMechanismPowered = new Uint8Array(total);
    this.initSnapshots();
    this.recomputePowerNetwork(0);
  }
  initSnapshots() {
    this.grid.forEachNonAir((x, y, z, st, idx) => {
      if (st.name === "minecraft:observer") {
        const f = st.properties.facing ?? "north";
        const [dx, dy, dz] = dirOffset(f);
        this.observerSnapshots.set(idx, this.serializeBlockAt(x + dx, y + dy, z + dz));
      } else if (st.name === "minecraft:comparator") {
        if (st.properties.powered === "true") {
          this.comparatorOutputs.set(idx, 15);
        }
      }
    });
  }
  serializeBlockAt(x, y, z) {
    if (!this.grid.inBounds(x, y, z)) return "OOB";
    const st = this.grid.get(x, y, z);
    const props = Object.entries(st.properties).map(([k, v]) => `${k}=${v}`).join(",");
    return `${st.name}[${props}]`;
  }
  schedule(tick, idx, kind, payload) {
    const key = `${tick}:${idx}:${kind}`;
    if (this.scheduledKeys.has(key)) return;
    this.scheduledKeys.add(key);
    this.scheduleQueue.push({ dueTick: tick, idx, kind, payload });
  }
  getStrongPower(x, y, z) {
    if (!this.grid.inBounds(x, y, z)) return 0;
    return this.strongPower[this.grid.index(x, y, z)];
  }
  getWeakPower(x, y, z) {
    if (!this.grid.inBounds(x, y, z)) return 0;
    return this.weakPower[this.grid.index(x, y, z)];
  }
  getRedstonePowerAt(x, y, z) {
    if (!this.grid.inBounds(x, y, z)) return 0;
    const idx = this.grid.index(x, y, z);
    return Math.max(this.strongPower[idx], this.weakPower[idx], this.dustPower[idx]);
  }
  /**
   * True if a mechanism (hopper, lamp, door, bulb, piston without QC) at (x, y, z) receives redstone power!
   */
  isMechanismPowered(x, y, z) {
    if (!this.grid.inBounds(x, y, z)) return false;
    const idx = this.grid.index(x, y, z);
    if (this.strongPower[idx] > 0 || this.weakPower[idx] > 0) return true;
    for (const dir of DIRS_6) {
      const [dx, dy, dz] = dirOffset(dir);
      const nx = x + dx;
      const ny = y + dy;
      const nz = z + dz;
      if (!this.grid.inBounds(nx, ny, nz)) continue;
      if (this.getPowerDeliveredFromTo(nx, ny, nz, x, y, z, dir) > 0) return true;
    }
    return false;
  }
  /**
   * Quasi-Connectivity (Java Edition): Pistons, Sticky Pistons, Dispensers, Droppers
   * are powered if (x, y, z) OR (x, y+1, z) is powered!
   */
  isQcPowered(x, y, z) {
    if (this.isMechanismPowered(x, y, z)) return true;
    if (this.grid.inBounds(x, y + 1, z) && this.isMechanismPowered(x, y + 1, z)) return true;
    return false;
  }
  /**
   * How much power block at (sx, sy, sz) emits into adjacent target (tx, ty, tz)
   * where `dirToSource` is the direction from target -> source (so source -> target is opposite).
   */
  getPowerDeliveredFromTo(sx, sy, sz, _tx, _ty, _tz, dirToSource) {
    const src = this.grid.get(sx, sy, sz);
    const n = src.name;
    const idx = this.grid.index(sx, sy, sz);
    const dirFromSource = oppositeDir6(dirToSource);
    if (n === "minecraft:redstone_block") return 15;
    if (n === "minecraft:redstone_torch") {
      if (src.properties.lit === "false") return 0;
      return dirFromSource === "down" ? 0 : 15;
    }
    if (n === "minecraft:redstone_wall_torch") {
      if (src.properties.lit === "false") return 0;
      const attachedDir = oppositeDir(src.properties.facing ?? "north");
      return dirFromSource === attachedDir ? 0 : 15;
    }
    if (n === "minecraft:repeater") {
      if (src.properties.powered !== "true") return 0;
      const outDir = oppositeDir(src.properties.facing ?? "north");
      return dirFromSource === outDir ? 15 : 0;
    }
    if (n === "minecraft:comparator") {
      const out = this.comparatorOutputs.get(idx) ?? (src.properties.powered === "true" ? 15 : 0);
      if (out <= 0) return 0;
      const outDir = oppositeDir(src.properties.facing ?? "north");
      return dirFromSource === outDir ? out : 0;
    }
    if (n === "minecraft:observer") {
      if (src.properties.powered !== "true") return 0;
      const outDir = oppositeDir6(src.properties.facing ?? "north");
      return dirFromSource === outDir ? 15 : 0;
    }
    if (n === "minecraft:lever" || n.endsWith("_button")) {
      return src.properties.powered === "true" ? 15 : 0;
    }
    if (n.endsWith("_pressure_plate")) {
      const pp = this.pressurePlatePower.get(idx) ?? (src.properties.powered === "true" ? 15 : 0);
      return pp;
    }
    if (n === "minecraft:detector_rail") {
      return src.properties.powered === "true" ? 15 : 0;
    }
    if (n === "minecraft:tripwire_hook") {
      return src.properties.powered === "true" ? 15 : 0;
    }
    if (n === "minecraft:daylight_detector") {
      return parseInt(src.properties.power ?? "0", 10) || 0;
    }
    if (n === "minecraft:target") {
      return this.targetPower.get(idx) ?? (parseInt(src.properties.power ?? "0", 10) || 0);
    }
    if (n === "minecraft:redstone_wire") {
      const p = this.dustPower[idx];
      if (p <= 0) return 0;
      if (dirFromSource === "down") return p;
      if (dirFromSource === "up") return 0;
      const conn = src.properties[dirFromSource];
      return conn === "side" || conn === "up" ? p : 0;
    }
    if (isRedstoneConductor(src)) {
      const s = this.strongPower[idx];
      const w = this.weakPower[idx];
      return Math.max(s, w);
    }
    return 0;
  }
  /**
   * Computes exact Mojang comparator rear analog/redstone input signal (0..15).
   */
  computeComparatorRearInput(x, y, z, facing) {
    const [dx, , dz] = dirOffset(facing);
    const rx = x + dx;
    const ry = y;
    const rz = z + dz;
    if (!this.grid.inBounds(rx, ry, rz)) return 0;
    const rear = this.grid.get(rx, ry, rz);
    const rearIdx = this.grid.index(rx, ry, rz);
    if (isContainerBlock(rear.name)) {
      return this.containers.getComparatorSignal(rx, ry, rz);
    }
    if (rear.name === "minecraft:detector_rail") {
      const det = this.detectorRailActive.get(rearIdx);
      if (det?.cartEntity?.minecart) {
        const mc = det.cartEntity.minecart;
        if (mc.variant === "hopper_minecart" || mc.variant === "chest_minecart") {
          const maxSlots = mc.variant === "chest_minecart" ? 27 : 5;
          let sum = 0;
          let any = false;
          for (const it of mc.items) {
            if (it.count > 0) {
              any = true;
              sum += Math.min(it.count, 64) / 64;
            }
          }
          return any ? Math.max(1, Math.min(15, Math.floor(1 + sum / maxSlots * 14))) : 0;
        }
      }
      return 0;
    }
    const te = this.grid.getTileEntity(rx, ry, rz);
    const directAnalog = getAnalogBlockOutput(rear, te?.items, te?.disabledSlots, te?.lecternPage, te?.outputSignal);
    if (directAnalog > 0 || rear.name === "minecraft:crafter" || rear.name === "minecraft:composter" || rear.name.includes("copper_bulb")) {
      return directAnalog;
    }
    const directSignal = this.getPowerDeliveredFromTo(rx, ry, rz, x, y, z, facing);
    if (directSignal >= 15) return 15;
    if (isRedstoneConductor(rear)) {
      const bx = rx + dx;
      const bz = rz + dz;
      if (this.grid.inBounds(bx, ry, bz)) {
        const behind = this.grid.get(bx, ry, bz);
        if (isContainerBlock(behind.name)) {
          const sig = this.containers.getComparatorSignal(bx, ry, bz);
          if (sig > 0) return sig;
        }
        const bTe = this.grid.getTileEntity(bx, ry, bz);
        const behindAnalog = getAnalogBlockOutput(behind, bTe?.items, bTe?.disabledSlots, bTe?.lecternPage, bTe?.outputSignal);
        if (behindAnalog > 0) return behindAnalog;
      }
    }
    return directSignal;
  }
  computeComparatorSideInput(x, y, z, facing) {
    const leftDir = rotateHorizontalDir(facing, 3);
    const rightDir = rotateHorizontalDir(facing, 1);
    let maxSide = 0;
    for (const sDir of [leftDir, rightDir]) {
      const [dx, , dz] = dirOffset(sDir);
      const sx = x + dx;
      const sz = z + dz;
      if (!this.grid.inBounds(sx, y, sz)) continue;
      const nb = this.grid.get(sx, y, sz);
      const idx = this.grid.index(sx, y, sz);
      let sig = 0;
      if (nb.name === "minecraft:redstone_wire") {
        sig = this.dustPower[idx];
      } else if (nb.name === "minecraft:redstone_block") {
        sig = 15;
      } else if (nb.name === "minecraft:repeater" && nb.properties.powered === "true") {
        const outDir = oppositeDir(nb.properties.facing ?? "north");
        if (outDir === oppositeDir(sDir)) sig = 15;
      } else if (nb.name === "minecraft:comparator") {
        const outDir = oppositeDir(nb.properties.facing ?? "north");
        if (outDir === oppositeDir(sDir)) sig = this.comparatorOutputs.get(idx) ?? 0;
      }
      if (sig > maxSide) maxSide = sig;
    }
    return maxSide;
  }
  isRepeaterLocked(x, y, z, facing) {
    const leftDir = rotateHorizontalDir(facing, 3);
    const rightDir = rotateHorizontalDir(facing, 1);
    for (const sDir of [leftDir, rightDir]) {
      const [dx, , dz] = dirOffset(sDir);
      const sx = x + dx;
      const sz = z + dz;
      if (!this.grid.inBounds(sx, y, sz)) continue;
      const nb = this.grid.get(sx, y, sz);
      if (nb.name === "minecraft:repeater" && nb.properties.powered === "true") {
        const outDir = oppositeDir(nb.properties.facing ?? "north");
        if (outDir === oppositeDir(sDir)) return true;
      } else if (nb.name === "minecraft:comparator" && nb.properties.powered === "true") {
        const outDir = oppositeDir(nb.properties.facing ?? "north");
        if (outDir === oppositeDir(sDir)) return true;
      }
    }
    return false;
  }
  /**
   * Recomputes instantaneous strong power, dust BFS (0..15 with transparent upward-only diode!),
   * weak power, and powered/activator rail 8-block chains!
   */
  recomputePowerNetwork(dayTime, markDirty) {
    this.strongPower.fill(0);
    this.weakPower.fill(0);
    this.dustPower.fill(0);
    this.railPoweredSet.clear();
    const dustQueue = [];
    const wireCoords = [];
    const railSeeds = [];
    const setStrong = (x, y, z, val) => {
      if (!this.grid.inBounds(x, y, z) || val <= 0) return;
      if (!isRedstoneConductor(this.grid.get(x, y, z))) return;
      const idx = this.grid.index(x, y, z);
      if (val > this.strongPower[idx]) this.strongPower[idx] = val;
    };
    const setWeak = (x, y, z, val) => {
      if (!this.grid.inBounds(x, y, z) || val <= 0) return;
      if (!isRedstoneConductor(this.grid.get(x, y, z))) return;
      const idx = this.grid.index(x, y, z);
      if (val > this.weakPower[idx]) this.weakPower[idx] = val;
    };
    const daylightPower = Math.max(0, Math.min(15, Math.round(Math.sin(dayTime % 24e3 / 12e3 * Math.PI) * 15)));
    this.grid.forEachNonAir((x, y, z, st, idx) => {
      const n = st.name;
      if (n === "minecraft:redstone_wire") {
        wireCoords.push({ x, y, z, idx });
        return;
      }
      if (n === "minecraft:redstone_torch" && st.properties.lit !== "false") {
        setStrong(x, y + 1, z, 15);
      } else if (n === "minecraft:redstone_wall_torch" && st.properties.lit !== "false") {
        setStrong(x, y + 1, z, 15);
      } else if (n === "minecraft:repeater" && st.properties.powered === "true") {
        const outDir = oppositeDir(st.properties.facing ?? "north");
        const [dx, , dz] = dirOffset(outDir);
        setStrong(x + dx, y, z + dz, 15);
      } else if (n === "minecraft:comparator") {
        const out = this.comparatorOutputs.get(idx) ?? (st.properties.powered === "true" ? 15 : 0);
        if (out > 0) {
          const outDir = oppositeDir(st.properties.facing ?? "north");
          const [dx, , dz] = dirOffset(outDir);
          setStrong(x + dx, y, z + dz, out);
        }
      } else if (n === "minecraft:observer" && st.properties.powered === "true") {
        const outDir = oppositeDir6(st.properties.facing ?? "north");
        const [dx, dy, dz] = dirOffset(outDir);
        setStrong(x + dx, y + dy, z + dz, 15);
      } else if ((n === "minecraft:lever" || n.endsWith("_button")) && st.properties.powered === "true") {
        const face = st.properties.face ?? "wall";
        if (face === "floor") setStrong(x, y - 1, z, 15);
        else if (face === "ceiling") setStrong(x, y + 1, z, 15);
        else {
          const att = oppositeDir(st.properties.facing ?? "north");
          const [dx, , dz] = dirOffset(att);
          setStrong(x + dx, y, z + dz, 15);
        }
      } else if (n.endsWith("_pressure_plate")) {
        const p = this.pressurePlatePower.get(idx) ?? (st.properties.powered === "true" ? 15 : 0);
        if (p > 0) setStrong(x, y - 1, z, p);
      } else if (n === "minecraft:detector_rail" && st.properties.powered === "true") {
        setStrong(x, y - 1, z, 15);
      } else if (n === "minecraft:tripwire_hook" && st.properties.powered === "true") {
        const att = oppositeDir(st.properties.facing ?? "north");
        const [dx, , dz] = dirOffset(att);
        setStrong(x + dx, y, z + dz, 15);
      } else if (n === "minecraft:daylight_detector") {
        const inv = st.properties.inverted === "true";
        const p = inv ? 15 - daylightPower : daylightPower;
        if (st.properties.power !== String(p)) {
          this.grid.set(x, y, z, { name: n, properties: { ...st.properties, power: String(p) } });
          markDirty?.(x, y, z, false, false);
        }
      }
    });
    for (let i = 0; i < wireCoords.length; i++) {
      const { x, y, z, idx } = wireCoords[i];
      let seedPow = 0;
      for (const dir of DIRS_6) {
        const [dx, dy, dz] = dirOffset(dir);
        const nx = x + dx;
        const ny = y + dy;
        const nz = z + dz;
        if (!this.grid.inBounds(nx, ny, nz)) continue;
        const nb = this.grid.get(nx, ny, nz);
        if (nb.name === "minecraft:redstone_wire") continue;
        const nIdx = this.grid.index(nx, ny, nz);
        let p = 0;
        if (isRedstoneConductor(nb)) {
          p = this.strongPower[nIdx];
        } else {
          p = this.getPowerDeliveredFromTo(nx, ny, nz, x, y, z, dir);
        }
        if (p > seedPow) seedPow = p;
      }
      if (seedPow > 0) {
        this.dustPower[idx] = seedPow;
        dustQueue.push(idx);
      }
    }
    let head = 0;
    while (head < dustQueue.length) {
      const curIdx = dustQueue[head++];
      const curPow = this.dustPower[curIdx];
      if (curPow <= 1) continue;
      const nextPow = curPow - 1;
      const [x, y, z] = this.grid.coordsFromIndex(curIdx);
      const curAboveCuts = this.grid.inBounds(x, y + 1, z) && isRedstoneConductor(this.grid.get(x, y + 1, z));
      const curBelowConductor = y > 0 && isRedstoneConductor(this.grid.get(x, y - 1, z));
      for (const dir of HORIZONTAL_DIRS5) {
        const [dx, , dz] = dirOffset(dir);
        const nx = x + dx;
        const nz = z + dz;
        if (!this.grid.inBounds(nx, y, nz)) continue;
        const side = this.grid.get(nx, y, nz);
        if (side.name === "minecraft:redstone_wire") {
          const nIdx = this.grid.index(nx, y, nz);
          if (nextPow > this.dustPower[nIdx]) {
            this.dustPower[nIdx] = nextPow;
            dustQueue.push(nIdx);
          }
        }
        if (!curAboveCuts && hasSturdyTopForDust(side) && this.grid.inBounds(nx, y + 1, nz)) {
          if (this.grid.getName(nx, y + 1, nz) === "minecraft:redstone_wire") {
            const upIdx = this.grid.index(nx, y + 1, nz);
            if (nextPow > this.dustPower[upIdx]) {
              this.dustPower[upIdx] = nextPow;
              dustQueue.push(upIdx);
            }
          }
        }
        if (curBelowConductor && !isRedstoneConductor(side) && y > 0) {
          if (this.grid.getName(nx, y - 1, nz) === "minecraft:redstone_wire") {
            const dnIdx = this.grid.index(nx, y - 1, nz);
            if (nextPow > this.dustPower[dnIdx]) {
              this.dustPower[dnIdx] = nextPow;
              dustQueue.push(dnIdx);
            }
          }
        }
      }
    }
    for (let i = 0; i < wireCoords.length; i++) {
      const { x, y, z, idx } = wireCoords[i];
      const p = this.dustPower[idx];
      const st = this.grid.get(x, y, z);
      const pStr = String(p);
      if (st.properties.power !== pStr) {
        this.grid.set(x, y, z, {
          name: "minecraft:redstone_wire",
          properties: { ...st.properties, power: pStr }
        });
        markDirty?.(x, y, z, false, false);
      }
      if (p > 0) {
        setWeak(x, y - 1, z, p);
        for (const dir of HORIZONTAL_DIRS5) {
          const conn = st.properties[dir];
          if (conn === "side" || conn === "up") {
            const [dx, , dz] = dirOffset(dir);
            setWeak(x + dx, y, z + dz, p);
          }
        }
      }
    }
    this.grid.forEachNonAir((x, y, z, st, idx) => {
      if (st.name === "minecraft:powered_rail" || st.name === "minecraft:activator_rail") {
        if (this.isMechanismPowered(x, y, z)) {
          railSeeds.push({ x, y, z, idx, kind: st.name });
        }
      }
    });
    for (const seed of railSeeds) {
      const q = [[seed.x, seed.y, seed.z, 0]];
      const seen = /* @__PURE__ */ new Set([seed.idx]);
      while (q.length > 0) {
        const [rx, ry, rz, dist] = q.shift();
        const rIdx = this.grid.index(rx, ry, rz);
        this.railPoweredSet.add(rIdx);
        if (dist >= 8) continue;
        const rSt = this.grid.get(rx, ry, rz);
        const shape = rSt.properties.shape ?? "north_south";
        const stepDirs = shape === "east_west" || shape === "ascending_east" || shape === "ascending_west" ? [
          [1, 0, 0],
          [-1, 0, 0],
          [1, 1, 0],
          [-1, 1, 0],
          [1, -1, 0],
          [-1, -1, 0]
        ] : [
          [0, 0, 1],
          [0, 0, -1],
          [0, 1, 1],
          [0, 1, -1],
          [0, -1, 1],
          [0, -1, -1]
        ];
        for (const [dx, dy, dz] of stepDirs) {
          const nx = rx + dx;
          const ny = ry + dy;
          const nz = rz + dz;
          if (!this.grid.inBounds(nx, ny, nz)) continue;
          const nIdx = this.grid.index(nx, ny, nz);
          if (seen.has(nIdx)) continue;
          if (this.grid.getName(nx, ny, nz) !== seed.kind) continue;
          seen.add(nIdx);
          q.push([nx, ny, nz, dist + 1]);
        }
      }
    }
  }
  /**
   * Resolves a piston push or pull block tree (up to 12 movable blocks, exact slime/honey/glazed/DESTROY rules!).
   */
  resolvePistonMoves(pistonPos, facing, extending, sticky) {
    const [px, py, pz] = pistonPos;
    const [fdx, fdy, fdz] = dirOffset(facing);
    const moveDir = extending ? facing : oppositeDir6(facing);
    const [mdx, mdy, mdz] = dirOffset(moveDir);
    const startPos = extending ? [px + fdx, py + fdy, pz + fdz] : [px + fdx * 2, py + fdy * 2, pz + fdz * 2];
    if (!extending && !sticky) {
      return { ok: true, toMove: [], toDestroy: [] };
    }
    if (!this.grid.inBounds(startPos[0], startPos[1], startPos[2])) {
      return { ok: !extending, toMove: [], toDestroy: [] };
    }
    const startState = this.grid.get(startPos[0], startPos[1], startPos[2]);
    if (isAirName(startState.name)) return { ok: true, toMove: [], toDestroy: [] };
    const startReact = getPistonPushReaction(startState);
    if (!extending) {
      if (startReact !== "NORMAL") return { ok: true, toMove: [], toDestroy: [] };
    } else {
      if (startReact === "BLOCK") return { ok: false, toMove: [], toDestroy: [] };
      if (startReact === "DESTROY") return { ok: true, toMove: [], toDestroy: [startPos] };
    }
    const toMove = [];
    const toDestroy = [];
    const moveSet = /* @__PURE__ */ new Set();
    const pistonIdx = this.grid.index(px, py, pz);
    const headIdx = !extending && this.grid.inBounds(px + fdx, py + fdy, pz + fdz) ? this.grid.index(px + fdx, py + fdy, pz + fdz) : -1;
    const addBlockLine = (origin) => {
      const [ox, oy, oz] = origin;
      if (!this.grid.inBounds(ox, oy, oz)) return false;
      const oIdx = this.grid.index(ox, oy, oz);
      if (oIdx === pistonIdx || oIdx === headIdx) return true;
      if (moveSet.has(oIdx)) return true;
      const oState = this.grid.get(ox, oy, oz);
      if (isAirName(oState.name)) return true;
      const oReact = getPistonPushReaction(oState);
      if (oReact === "BLOCK") return false;
      if (oReact === "DESTROY") {
        toDestroy.push(origin);
        return true;
      }
      if (!extending && oReact === "PUSH_ONLY") return true;
      const line = [origin];
      let cx = ox;
      let cy = oy;
      let cz = oz;
      let bx = ox - mdx;
      let by = oy - mdy;
      let bz = oz - mdz;
      while (this.grid.inBounds(bx, by, bz)) {
        const prevState = this.grid.get(bx + mdx, by + mdy, bz + mdz);
        if (!isStickyBlock(prevState.name)) break;
        const bIdx = this.grid.index(bx, by, bz);
        if (bIdx === pistonIdx || bIdx === headIdx || moveSet.has(bIdx)) break;
        const bState = this.grid.get(bx, by, bz);
        if (isAirName(bState.name)) break;
        if (!canBlocksStick(prevState.name, bState.name)) break;
        if (getPistonPushReaction(bState) !== "NORMAL") break;
        line.unshift([bx, by, bz]);
        if (toMove.length + line.length > 12) return false;
        bx -= mdx;
        by -= mdy;
        bz -= mdz;
      }
      while (true) {
        cx += mdx;
        cy += mdy;
        cz += mdz;
        if (!this.grid.inBounds(cx, cy, cz)) return false;
        const nIdx = this.grid.index(cx, cy, cz);
        if (nIdx === pistonIdx) return false;
        if (nIdx === headIdx) break;
        if (moveSet.has(nIdx)) break;
        const nState = this.grid.get(cx, cy, cz);
        if (isAirName(nState.name)) break;
        const nReact = getPistonPushReaction(nState);
        if (nReact === "BLOCK") return false;
        if (nReact === "DESTROY") {
          toDestroy.push([cx, cy, cz]);
          break;
        }
        line.push([cx, cy, cz]);
        if (toMove.length + line.length > 12) return false;
      }
      for (const pos of line) {
        const idx = this.grid.index(pos[0], pos[1], pos[2]);
        if (!moveSet.has(idx)) {
          moveSet.add(idx);
          toMove.push(pos);
        }
      }
      if (toMove.length > 12) return false;
      for (const pos of line) {
        const st = this.grid.get(pos[0], pos[1], pos[2]);
        if (!isStickyBlock(st.name)) continue;
        for (const d of DIRS_6) {
          const [ddx, ddy, ddz] = dirOffset(d);
          const nx = pos[0] + ddx;
          const ny = pos[1] + ddy;
          const nz = pos[2] + ddz;
          if (!this.grid.inBounds(nx, ny, nz)) continue;
          const nIdx = this.grid.index(nx, ny, nz);
          if (nIdx === pistonIdx || nIdx === headIdx || moveSet.has(nIdx)) continue;
          const nb = this.grid.get(nx, ny, nz);
          if (isAirName(nb.name)) continue;
          if (!canBlocksStick(st.name, nb.name)) continue;
          const nbReact = getPistonPushReaction(nb);
          if (nbReact !== "NORMAL") continue;
          if (!addBlockLine([nx, ny, nz])) return false;
        }
      }
      return true;
    };
    const ok = addBlockLine(startPos);
    if (!ok || toMove.length > 12) {
      return { ok: false, toMove: [], toDestroy: [] };
    }
    toMove.sort((a, b) => {
      const da = a[0] * mdx + a[1] * mdy + a[2] * mdz;
      const db = b[0] * mdx + b[1] * mdy + b[2] * mdz;
      return db - da;
    });
    return { ok: true, toMove, toDestroy };
  }
  startPistonAction(tick, pistonPos, facing, sticky, extending, spitBlock, cb) {
    const [px, py, pz] = pistonPos;
    const pIdx = this.grid.index(px, py, pz);
    if (this.activePistons.has(pIdx)) return false;
    const [fdx, fdy, fdz] = dirOffset(facing);
    const hx = px + fdx;
    const hy = py + fdy;
    const hz = pz + fdz;
    if (!this.grid.inBounds(hx, hy, hz)) return false;
    const effectiveSticky = sticky && !spitBlock;
    const plan = this.resolvePistonMoves(pistonPos, facing, extending, effectiveSticky);
    if (!plan.ok) return false;
    const moveDir = extending ? facing : oppositeDir6(facing);
    const [mdx, mdy, mdz] = dirOffset(moveDir);
    for (const dp of plan.toDestroy) {
      const dSt = this.grid.get(dp[0], dp[1], dp[2]);
      const drop = getDroppedLootForDestroyedBlock(dSt);
      if (drop && drop.count > 0) {
        cb.spawnDroppedItem(
          [dp[0] + 0.5, dp[1] + 0.5, dp[2] + 0.5],
          [mdx * 0.12, 0.14, mdz * 0.12],
          drop.item,
          drop.count
        );
      }
      this.grid.set(dp[0], dp[1], dp[2], { name: "minecraft:air", properties: {} });
      cb.markDirty(dp[0], dp[1], dp[2], true, false);
      cb.notifyFluid(dp[0], dp[1], dp[2]);
    }
    const movedBlocks = [];
    for (const pos of plan.toMove) {
      const st = this.grid.get(pos[0], pos[1], pos[2]);
      const to = [pos[0] + mdx, pos[1] + mdy, pos[2] + mdz];
      movedBlocks.push({ from: pos, to, state: st });
    }
    for (const m of movedBlocks) {
      this.grid.set(m.from[0], m.from[1], m.from[2], { name: "minecraft:air", properties: {} });
      cb.markDirty(m.from[0], m.from[1], m.from[2], true, true);
      cb.addMovingPistonEntity(m.from, m.to, moveDir, m.state, extending, false, sticky);
    }
    const baseName = sticky ? "minecraft:sticky_piston" : "minecraft:piston";
    if (extending) {
      this.grid.set(px, py, pz, {
        name: baseName,
        properties: { extended: "true", facing }
      });
      this.grid.set(hx, hy, hz, {
        name: "minecraft:moving_piston",
        properties: { facing, type: sticky ? "sticky" : "normal" }
      });
      cb.addMovingPistonEntity(
        [px, py, pz],
        [hx, hy, hz],
        facing,
        {
          name: "minecraft:piston_head",
          properties: { facing, short: "false", type: sticky ? "sticky" : "normal" }
        },
        true,
        true,
        sticky
      );
      this.pistonExtendStartTick.set(pIdx, tick);
    } else {
      if (this.grid.getName(hx, hy, hz) === "minecraft:piston_head") {
        this.grid.set(hx, hy, hz, { name: "minecraft:air", properties: {} });
        cb.markDirty(hx, hy, hz, true, true);
      }
      cb.addMovingPistonEntity(
        [hx, hy, hz],
        [px, py, pz],
        oppositeDir6(facing),
        {
          name: "minecraft:piston_head",
          properties: { facing, short: "true", type: sticky ? "sticky" : "normal" }
        },
        false,
        true,
        sticky
      );
      this.grid.set(px, py, pz, {
        name: baseName,
        properties: { extended: "false", facing }
      });
    }
    cb.markDirty(px, py, pz, true, true);
    cb.markDirty(hx, hy, hz, true, true);
    const finishTick = tick + 2;
    this.activePistons.set(pIdx, {
      pistonIdx: pIdx,
      pistonPos,
      facing,
      sticky,
      extending,
      finishTick,
      movedBlocks
    });
    this.schedule(finishTick, pIdx, "piston_finish");
    return true;
  }
  finishPistonAction(tick, pIdx, cb) {
    const act = this.activePistons.get(pIdx);
    if (!act) return;
    this.activePistons.delete(pIdx);
    cb.clearMovingPistonsFor(act.pistonPos);
    const [px, py, pz] = act.pistonPos;
    const [fdx, fdy, fdz] = dirOffset(act.facing);
    const hx = px + fdx;
    const hy = py + fdy;
    const hz = pz + fdz;
    if (act.extending && this.grid.inBounds(hx, hy, hz)) {
      this.grid.set(hx, hy, hz, {
        name: "minecraft:piston_head",
        properties: { facing: act.facing, short: "false", type: act.sticky ? "sticky" : "normal" }
      });
      cb.markDirty(hx, hy, hz, true, true);
      cb.notifyFluid(hx, hy, hz);
    }
    for (const m of act.movedBlocks) {
      const [tx, ty, tz] = m.to;
      if (!this.grid.inBounds(tx, ty, tz)) continue;
      this.grid.set(tx, ty, tz, m.state);
      cb.markDirty(tx, ty, tz, true, true);
      cb.notifyFluid(tx, ty, tz);
      resolveAutoStateAtCoord(this.grid, tx, ty, tz, this.registry);
      if (m.state.name === "minecraft:observer") {
        const oIdx = this.grid.index(tx, ty, tz);
        const f = m.state.properties.facing ?? "north";
        const [odx, ody, odz] = dirOffset(f);
        this.observerSnapshots.set(oIdx, this.serializeBlockAt(tx + odx, ty + ody, tz + odz));
        this.schedule(tick + 2, oIdx, "observer_on");
      }
    }
  }
  /**
   * Fires a Dispenser or Dropper at (x, y, z) using Mojang Java 1.21.4 semantics!
   */
  fireDispenserOrDropper(tick, x, y, z, isDispenser, cb) {
    const st = this.grid.get(x, y, z);
    const te = this.grid.getTileEntity(x, y, z);
    if (!te?.items || te.items.length === 0) return;
    const nonEmpty = te.items.filter((it) => it.count > 0);
    if (nonEmpty.length === 0) return;
    const chosen = nonEmpty[(tick + x * 7 + y * 13 + z * 19) % nonEmpty.length];
    const facing = st.properties.facing ?? "north";
    const [dx, dy, dz] = dirOffset(facing);
    const tx = x + dx;
    const ty = y + dy;
    const tz = z + dz;
    const itemId = chosen.id.startsWith("minecraft:") ? chosen.id : `minecraft:${chosen.id}`;
    if (!isDispenser) {
      if (this.grid.inBounds(tx, ty, tz) && isContainerBlock(this.grid.getName(tx, ty, tz))) {
        const added = this.containers.insertIntoBlock(tx, ty, tz, itemId, 1, chosen.customName, facing, tick, true);
        if (added > 0) {
          chosen.count--;
          te.items = te.items.filter((it) => it.count > 0);
        }
        return;
      }
      chosen.count--;
      te.items = te.items.filter((it) => it.count > 0);
      cb.spawnDroppedItem(
        [x + 0.5 + dx * 0.7, y + 0.5 + dy * 0.7, z + 0.5 + dz * 0.7],
        [dx * 0.22, dy * 0.22 + 0.08, dz * 0.22],
        itemId,
        1,
        chosen.customName
      );
      return;
    }
    if (itemId === "minecraft:water_bucket" || itemId === "minecraft:lava_bucket") {
      const fluidBlock = itemId === "minecraft:water_bucket" ? "minecraft:water" : "minecraft:lava";
      if (this.grid.inBounds(tx, ty, tz)) {
        const target = this.grid.get(tx, ty, tz);
        if (isAirName(target.name) || target.name === fluidBlock) {
          this.grid.set(tx, ty, tz, { name: fluidBlock, properties: { level: "0" } });
          cb.markDirty(tx, ty, tz, false, fluidBlock === "minecraft:lava");
          cb.notifyFluid(tx, ty, tz);
          chosen.id = "minecraft:bucket";
          return;
        }
        if (fluidBlock === "minecraft:water" && "waterlogged" in target.properties && target.properties.waterlogged !== "true") {
          this.grid.set(tx, ty, tz, { name: target.name, properties: { ...target.properties, waterlogged: "true" } });
          cb.markDirty(tx, ty, tz, false, false);
          cb.notifyFluid(tx, ty, tz);
          chosen.id = "minecraft:bucket";
          return;
        }
      }
      return;
    }
    if (itemId === "minecraft:bucket") {
      if (this.grid.inBounds(tx, ty, tz)) {
        const target = this.grid.get(tx, ty, tz);
        if (target.name === "minecraft:water" && target.properties.level === "0" || target.name === "minecraft:bubble_column") {
          this.grid.set(tx, ty, tz, { name: "minecraft:air", properties: {} });
          cb.markDirty(tx, ty, tz, false, false);
          cb.notifyFluid(tx, ty, tz);
          chosen.id = "minecraft:water_bucket";
          return;
        }
        if (target.name === "minecraft:lava" && target.properties.level === "0") {
          this.grid.set(tx, ty, tz, { name: "minecraft:air", properties: {} });
          cb.markDirty(tx, ty, tz, false, true);
          cb.notifyFluid(tx, ty, tz);
          chosen.id = "minecraft:lava_bucket";
          return;
        }
        if (target.properties.waterlogged === "true") {
          this.grid.set(tx, ty, tz, { name: target.name, properties: { ...target.properties, waterlogged: "false" } });
          cb.markDirty(tx, ty, tz, false, false);
          cb.notifyFluid(tx, ty, tz);
          chosen.id = "minecraft:water_bucket";
          return;
        }
      }
      return;
    }
    if (itemId === "minecraft:shears") {
      cb.shearSheepAt(tx, ty, tz);
      return;
    }
    if (itemId === "minecraft:bone_meal") {
      if (cb.bonemealBlock(tx, ty, tz)) {
        chosen.count--;
        te.items = te.items.filter((it) => it.count > 0);
      }
      return;
    }
    if (itemId === "minecraft:egg") {
      chosen.count--;
      te.items = te.items.filter((it) => it.count > 0);
      if ((tick + x + z) % 4 === 0) {
        cb.spawnEntityFromDispenser("baby_chicken", [tx + 0.5, ty + 0.25, tz + 0.5], [dx * 0.1, 0.08, dz * 0.1]);
      }
      return;
    }
    if (itemId === "minecraft:minecart" || itemId === "minecraft:hopper_minecart" || itemId === "minecraft:chest_minecart" || itemId === "minecraft:tnt_minecart") {
      chosen.count--;
      te.items = te.items.filter((it) => it.count > 0);
      cb.spawnEntityFromDispenser(itemId.replace(/^minecraft:/, ""), [tx + 0.5, ty + 0.1, tz + 0.5], [dx * 0.2, 0, dz * 0.2]);
      return;
    }
    if (itemId === "minecraft:tnt") {
      chosen.count--;
      te.items = te.items.filter((it) => it.count > 0);
      cb.primeTntAt(tx, ty, tz);
      return;
    }
    chosen.count--;
    te.items = te.items.filter((it) => it.count > 0);
    cb.spawnDroppedItem(
      [x + 0.5 + dx * 0.7, y + 0.5 + dy * 0.7, z + 0.5 + dz * 0.7],
      [dx * 0.24, dy * 0.24 + 0.1, dz * 0.24],
      itemId,
      1,
      chosen.customName
    );
  }
  /**
   * Direct player-like block interaction (click lever, button, door, trapdoor, fence gate, repeater, comparator, copper bulb).
   */
  interactBlock(tick, pos, cb) {
    const [x, y, z] = pos;
    if (!this.grid.inBounds(x, y, z)) return false;
    const st = this.grid.get(x, y, z);
    const n = st.name;
    const idx = this.grid.index(x, y, z);
    if (n === "minecraft:lever") {
      const next = st.properties.powered === "true" ? "false" : "true";
      this.grid.set(x, y, z, { name: n, properties: { ...st.properties, powered: next } });
      cb.markDirty(x, y, z, false, false);
      this.recomputePowerNetwork(6e3, cb.markDirty);
      return true;
    }
    if (n.endsWith("_button")) {
      if (st.properties.powered === "true") return true;
      const dur = n === "minecraft:stone_button" || n === "minecraft:polished_blackstone_button" ? 20 : 30;
      this.grid.set(x, y, z, { name: n, properties: { ...st.properties, powered: "true" } });
      cb.markDirty(x, y, z, false, false);
      this.schedule(tick + dur, idx, "button_off");
      this.recomputePowerNetwork(6e3, cb.markDirty);
      return true;
    }
    if (n === "minecraft:repeater") {
      const curDelay = parseInt(st.properties.delay ?? "1", 10) || 1;
      const nextDelay = curDelay % 4 + 1;
      this.grid.set(x, y, z, { name: n, properties: { ...st.properties, delay: String(nextDelay) } });
      cb.markDirty(x, y, z, false, false);
      return true;
    }
    if (n === "minecraft:comparator") {
      const nextMode = st.properties.mode === "subtract" ? "compare" : "subtract";
      this.grid.set(x, y, z, { name: n, properties: { ...st.properties, mode: nextMode } });
      cb.markDirty(x, y, z, false, false);
      return true;
    }
    if (n.endsWith("_trapdoor") || n.endsWith("_fence_gate")) {
      const next = st.properties.open === "true" ? "false" : "true";
      this.grid.set(x, y, z, { name: n, properties: { ...st.properties, open: next } });
      cb.markDirty(x, y, z, true, false);
      cb.notifyFluid(x, y, z);
      return true;
    }
    if (n.endsWith("_door") && n !== "minecraft:iron_door") {
      const next = st.properties.open === "true" ? "false" : "true";
      this.grid.set(x, y, z, { name: n, properties: { ...st.properties, open: next } });
      cb.markDirty(x, y, z, true, false);
      const otherY = st.properties.half === "lower" ? y + 1 : y - 1;
      if (this.grid.inBounds(x, otherY, z) && this.grid.getName(x, otherY, z) === n) {
        const ost = this.grid.get(x, otherY, z);
        this.grid.set(x, otherY, z, { name: n, properties: { ...ost.properties, open: next } });
        cb.markDirty(x, otherY, z, true, false);
      }
      return true;
    }
    if (n === "minecraft:target") {
      this.targetPower.set(idx, 15);
      this.grid.set(x, y, z, { name: n, properties: { ...st.properties, power: "15" } });
      cb.markDirty(x, y, z, false, false);
      this.schedule(tick + 8, idx, "target_off");
      this.recomputePowerNetwork(6e3, cb.markDirty);
      return true;
    }
    if (n === "minecraft:copper_bulb" || n.endsWith("_copper_bulb")) {
      const nextLit = st.properties.lit === "true" ? "false" : "true";
      this.grid.set(x, y, z, { name: n, properties: { ...st.properties, lit: nextLit } });
      cb.markDirty(x, y, z, false, true);
      return true;
    }
    return false;
  }
  /**
   * Advances ALL redstone circuits, scheduled delays, pistons, observers, comparators,
   * repeaters, torches, copper bulbs, lamps, dispensers, droppers, crafters, rails, and plates by 1 game tick!
   */
  tickRedstone(tick, dayTime, entities, cb) {
    this.updateEntitySensors(tick, entities, cb);
    this.runScheduledTicks(tick, cb);
    this.recomputePowerNetwork(dayTime, cb.markDirty);
    const size = this.grid.size;
    this.grid.forEachNonAir((x, y, z, st, idx) => {
      const n = st.name;
      if (n === "minecraft:redstone_torch" || n === "minecraft:redstone_wall_torch") {
        const sup = n === "minecraft:redstone_torch" ? [x, y - 1, z] : (() => {
          const att = oppositeDir(st.properties.facing ?? "north");
          const [dx, , dz] = dirOffset(att);
          return [x + dx, y, z + dz];
        })();
        const supPowered = this.grid.inBounds(sup[0], sup[1], sup[2]) && (this.strongPower[this.grid.index(sup[0], sup[1], sup[2])] > 0 || this.weakPower[this.grid.index(sup[0], sup[1], sup[2])] > 0);
        const burnedOut = (this.torchBurnoutUntil.get(idx) ?? 0) > tick;
        const wantLit = !supPowered && !burnedOut;
        const isLit = st.properties.lit !== "false";
        if (wantLit !== isLit) {
          this.schedule(tick + 2, idx, "torch", wantLit);
        }
        return;
      }
      if (n === "minecraft:repeater") {
        const facing = st.properties.facing ?? "north";
        const locked = this.isRepeaterLocked(x, y, z, facing);
        if (st.properties.locked === "true" !== locked) {
          this.grid.set(x, y, z, { name: n, properties: { ...st.properties, locked: locked ? "true" : "false" } });
          cb.markDirty(x, y, z, false, false);
        }
        if (locked) return;
        const [dx, , dz] = dirOffset(facing);
        const rx = x + dx;
        const rz = z + dz;
        const inPow = this.grid.inBounds(rx, y, rz) ? this.getPowerDeliveredFromTo(rx, y, rz, x, y, z, facing) : 0;
        const wantOn = inPow > 0;
        const isOn = st.properties.powered === "true";
        if (wantOn !== isOn) {
          const delayGt = (parseInt(st.properties.delay ?? "1", 10) || 1) * 2;
          this.schedule(tick + delayGt, idx, "repeater", wantOn);
        }
        return;
      }
      if (n === "minecraft:comparator") {
        const facing = st.properties.facing ?? "north";
        const rear = this.computeComparatorRearInput(x, y, z, facing);
        const side = this.computeComparatorSideInput(x, y, z, facing);
        const mode = st.properties.mode ?? "compare";
        const wantOut = mode === "subtract" ? Math.max(0, rear - side) : rear >= side ? rear : 0;
        const curOut = this.comparatorOutputs.get(idx) ?? (st.properties.powered === "true" ? 15 : 0);
        if (wantOut !== curOut) {
          this.schedule(tick + 2, idx, "comparator", wantOut);
        }
        return;
      }
      if (n === "minecraft:observer") {
        const f = st.properties.facing ?? "north";
        const [dx, dy, dz] = dirOffset(f);
        const curSnap = this.serializeBlockAt(x + dx, y + dy, z + dz);
        const prevSnap = this.observerSnapshots.get(idx);
        if (prevSnap === void 0) {
          this.observerSnapshots.set(idx, curSnap);
        } else if (curSnap !== prevSnap) {
          this.observerSnapshots.set(idx, curSnap);
          if (st.properties.powered !== "true") {
            this.schedule(tick + 2, idx, "observer_on");
          }
        }
        return;
      }
      if (n === "minecraft:piston" || n === "minecraft:sticky_piston") {
        if (this.activePistons.has(idx)) return;
        const facing = st.properties.facing ?? "north";
        const sticky = n === "minecraft:sticky_piston";
        const extended = st.properties.extended === "true";
        const powered = this.isQcPowered(x, y, z);
        if (powered && !extended) {
          this.startPistonAction(tick, [x, y, z], facing, sticky, true, false, cb);
        } else if (!powered && extended) {
          const extStart = this.pistonExtendStartTick.get(idx) ?? -999;
          const pulseLen = tick - extStart;
          const spit = sticky && pulseLen <= 2;
          this.startPistonAction(tick, [x, y, z], facing, sticky, false, spit, cb);
        }
        return;
      }
      if (n === "minecraft:copper_bulb" || n.endsWith("_copper_bulb")) {
        const powered = this.isMechanismPowered(x, y, z);
        const wasPowered = this.prevMechanismPowered[idx] === 1;
        this.prevMechanismPowered[idx] = powered ? 1 : 0;
        let lit = st.properties.lit === "true";
        let changed = st.properties.powered === "true" !== powered;
        if (powered && !wasPowered) {
          lit = !lit;
          changed = true;
        }
        if (changed) {
          this.grid.set(x, y, z, {
            name: n,
            properties: { ...st.properties, powered: powered ? "true" : "false", lit: lit ? "true" : "false" }
          });
          cb.markDirty(x, y, z, false, true);
        }
        return;
      }
      if (n === "minecraft:redstone_lamp") {
        const powered = this.isMechanismPowered(x, y, z);
        const isLit = st.properties.lit === "true";
        if (powered && !isLit) {
          this.grid.set(x, y, z, { name: n, properties: { ...st.properties, lit: "true" } });
          cb.markDirty(x, y, z, false, true);
        } else if (!powered && isLit) {
          this.schedule(tick + 4, idx, "lamp_off");
        }
        return;
      }
      if (n === "minecraft:dispenser" || n === "minecraft:dropper") {
        const powered = this.isQcPowered(x, y, z);
        const wasPowered = this.prevMechanismPowered[idx] === 1;
        this.prevMechanismPowered[idx] = powered ? 1 : 0;
        if (powered && !wasPowered) {
          this.grid.set(x, y, z, { name: n, properties: { ...st.properties, triggered: "true" } });
          this.schedule(tick + 4, idx, n === "minecraft:dispenser" ? "dispenser_fire" : "dropper_fire");
        } else if (!powered && st.properties.triggered === "true") {
          this.grid.set(x, y, z, { name: n, properties: { ...st.properties, triggered: "false" } });
        }
        return;
      }
      if (n === "minecraft:crafter") {
        const powered = this.isMechanismPowered(x, y, z);
        const wasPowered = this.prevMechanismPowered[idx] === 1;
        this.prevMechanismPowered[idx] = powered ? 1 : 0;
        if (powered && !wasPowered) {
          this.grid.set(x, y, z, { name: n, properties: { ...st.properties, triggered: "true", crafting: "true" } });
          cb.markDirty(x, y, z, false, false);
          this.schedule(tick + 4, idx, "crafter_fire");
        } else if (!powered && st.properties.triggered === "true") {
          this.grid.set(x, y, z, { name: n, properties: { ...st.properties, triggered: "false" } });
          cb.markDirty(x, y, z, false, false);
        }
        return;
      }
      if (n === "minecraft:powered_rail" || n === "minecraft:activator_rail") {
        const powered = this.railPoweredSet.has(idx);
        const cur = st.properties.powered === "true";
        if (powered !== cur) {
          this.grid.set(x, y, z, { name: n, properties: { ...st.properties, powered: powered ? "true" : "false" } });
          cb.markDirty(x, y, z, false, false);
        }
        return;
      }
      if (n === "minecraft:rail") {
        const powered = this.isMechanismPowered(x, y, z);
        const wasPowered = this.prevMechanismPowered[idx] === 1;
        this.prevMechanismPowered[idx] = powered ? 1 : 0;
        if (powered !== wasPowered) {
          const newShape = computeRailShape(this.grid, x, y, z, st, powered);
          if (newShape !== st.properties.shape) {
            this.grid.set(x, y, z, { name: n, properties: { ...st.properties, shape: newShape } });
            cb.markDirty(x, y, z, false, false);
          }
        }
        return;
      }
      if (n.endsWith("_trapdoor") || n.endsWith("_fence_gate")) {
        const powered = this.isMechanismPowered(x, y, z);
        const wasPowered = this.prevMechanismPowered[idx] === 1;
        this.prevMechanismPowered[idx] = powered ? 1 : 0;
        if (powered !== wasPowered) {
          this.grid.set(x, y, z, {
            name: n,
            properties: { ...st.properties, open: powered ? "true" : "false", powered: powered ? "true" : "false" }
          });
          cb.markDirty(x, y, z, true, false);
          cb.notifyFluid(x, y, z);
        }
        return;
      }
      if (n.endsWith("_door") && st.properties.half === "lower") {
        const powered = this.isMechanismPowered(x, y, z) || y + 1 < size[1] && this.isMechanismPowered(x, y + 1, z);
        const wasPowered = this.prevMechanismPowered[idx] === 1;
        this.prevMechanismPowered[idx] = powered ? 1 : 0;
        if (powered !== wasPowered) {
          const openStr = powered ? "true" : "false";
          this.grid.set(x, y, z, { name: n, properties: { ...st.properties, open: openStr, powered: openStr } });
          cb.markDirty(x, y, z, true, false);
          if (y + 1 < size[1] && this.grid.getName(x, y + 1, z) === n) {
            const topSt = this.grid.get(x, y + 1, z);
            this.grid.set(x, y + 1, z, { name: n, properties: { ...topSt.properties, open: openStr, powered: openStr } });
            cb.markDirty(x, y + 1, z, true, false);
          }
        }
        return;
      }
      if (n === "minecraft:tnt" && this.isMechanismPowered(x, y, z)) {
        this.grid.set(x, y, z, { name: "minecraft:air", properties: {} });
        cb.markDirty(x, y, z, true, false);
        cb.primeTntAt(x, y, z);
      }
      if (tick % 12 === 0 && n === "minecraft:redstone_wire" && this.dustPower[idx] > 0) {
        if ((x * 31 + y * 17 + z * 13 + tick & 15) === 0) {
          cb.spawnParticle({
            kind: "redstone",
            x: x + 0.25 + (tick * 13 + x) % 50 * 0.01,
            y: y + 0.14,
            z: z + 0.25 + (tick * 7 + z) % 50 * 0.01,
            vx: 0,
            vy: 0.018,
            vz: 0,
            age: 0,
            maxAge: 14,
            size: 0.1,
            r: 1,
            g: 0.08,
            b: 0.08
          });
        }
      }
    });
    this.prevPowered.set(this.dustPower);
  }
  updateEntitySensors(tick, entities, cb) {
    const newPlateCounts = /* @__PURE__ */ new Map();
    const newDetRails = /* @__PURE__ */ new Map();
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (e.removed || e.kind === "moving_piston") continue;
      const bx = Math.floor(e.x);
      const by = Math.floor(e.y + 0.05);
      const bz = Math.floor(e.z);
      if (!this.grid.inBounds(bx, by, bz)) continue;
      const idx = this.grid.index(bx, by, bz);
      const st = this.grid.get(bx, by, bz);
      if (st.name.endsWith("_pressure_plate")) {
        const rec = newPlateCounts.get(idx) ?? { total: 0, mobs: 0 };
        rec.total++;
        if (e.kind === "mob") rec.mobs++;
        newPlateCounts.set(idx, rec);
      } else if (st.name === "minecraft:detector_rail" && e.kind === "minecart") {
        newDetRails.set(idx, { cartEntity: e });
      }
    }
    const touchedPlates = /* @__PURE__ */ new Set([...this.pressurePlatePower.keys(), ...newPlateCounts.keys()]);
    for (const idx of touchedPlates) {
      const [x, y, z] = this.grid.coordsFromIndex(idx);
      const st = this.grid.get(x, y, z);
      if (!st.name.endsWith("_pressure_plate")) {
        this.pressurePlatePower.delete(idx);
        continue;
      }
      const counts = newPlateCounts.get(idx);
      let pow = 0;
      if (counts) {
        if (st.name === "minecraft:light_weighted_pressure_plate") {
          pow = Math.min(15, counts.total);
        } else if (st.name === "minecraft:heavy_weighted_pressure_plate") {
          pow = Math.min(15, Math.ceil(counts.total / 10));
        } else if (st.name === "minecraft:stone_pressure_plate" || st.name === "minecraft:polished_blackstone_pressure_plate") {
          pow = counts.mobs > 0 ? 15 : 0;
        } else {
          pow = counts.total > 0 ? 15 : 0;
        }
      }
      const prev = this.pressurePlatePower.get(idx) ?? 0;
      if (pow !== prev) {
        if (pow > 0) this.pressurePlatePower.set(idx, pow);
        else this.pressurePlatePower.delete(idx);
        const nextProps = { ...st.properties };
        if ("power" in nextProps) nextProps.power = String(pow);
        else nextProps.powered = pow > 0 ? "true" : "false";
        this.grid.set(x, y, z, { name: st.name, properties: nextProps });
        cb.markDirty(x, y, z, false, false);
      }
    }
    for (const [idx, info] of newDetRails.entries()) {
      this.detectorRailActive.set(idx, info);
      const [x, y, z] = this.grid.coordsFromIndex(idx);
      const st = this.grid.get(x, y, z);
      if (st.properties.powered !== "true") {
        this.grid.set(x, y, z, { name: st.name, properties: { ...st.properties, powered: "true" } });
        cb.markDirty(x, y, z, false, false);
      }
    }
    for (const idx of Array.from(this.detectorRailActive.keys())) {
      if (!newDetRails.has(idx)) {
        this.detectorRailActive.delete(idx);
        this.schedule(tick + 10, idx, "detector_off");
      }
    }
  }
  runScheduledTicks(tick, cb) {
    let i = 0;
    while (i < this.scheduleQueue.length) {
      const ev = this.scheduleQueue[i];
      if (ev.dueTick > tick) {
        i++;
        continue;
      }
      this.scheduleQueue.splice(i, 1);
      this.scheduledKeys.delete(`${ev.dueTick}:${ev.idx}:${ev.kind}`);
      const [x, y, z] = this.grid.coordsFromIndex(ev.idx);
      if (!this.grid.inBounds(x, y, z)) continue;
      const st = this.grid.get(x, y, z);
      switch (ev.kind) {
        case "torch": {
          if (st.name !== "minecraft:redstone_torch" && st.name !== "minecraft:redstone_wall_torch") break;
          const wantLit = Boolean(ev.payload);
          const isLit = st.properties.lit !== "false";
          if (wantLit === isLit) break;
          if (!wantLit) {
            const hist = (this.torchOffHistory.get(ev.idx) ?? []).filter((t) => tick - t <= 60);
            hist.push(tick);
            this.torchOffHistory.set(ev.idx, hist);
            if (hist.length >= 8) {
              this.torchBurnoutUntil.set(ev.idx, tick + 160);
            }
          }
          this.grid.set(x, y, z, { name: st.name, properties: { ...st.properties, lit: wantLit ? "true" : "false" } });
          cb.markDirty(x, y, z, false, true);
          break;
        }
        case "repeater": {
          if (st.name !== "minecraft:repeater") break;
          const facing = st.properties.facing ?? "north";
          if (this.isRepeaterLocked(x, y, z, facing)) break;
          const wantOn = Boolean(ev.payload);
          if (st.properties.powered === "true" !== wantOn) {
            this.grid.set(x, y, z, { name: st.name, properties: { ...st.properties, powered: wantOn ? "true" : "false" } });
            cb.markDirty(x, y, z, false, true);
          }
          break;
        }
        case "comparator": {
          if (st.name !== "minecraft:comparator") break;
          const wantOut = Number(ev.payload) || 0;
          this.comparatorOutputs.set(ev.idx, wantOut);
          const wantOn = wantOut > 0;
          if (st.properties.powered === "true" !== wantOn) {
            this.grid.set(x, y, z, { name: st.name, properties: { ...st.properties, powered: wantOn ? "true" : "false" } });
            cb.markDirty(x, y, z, false, false);
          }
          break;
        }
        case "observer_on": {
          if (st.name !== "minecraft:observer") break;
          this.grid.set(x, y, z, { name: st.name, properties: { ...st.properties, powered: "true" } });
          cb.markDirty(x, y, z, false, false);
          this.schedule(tick + 2, ev.idx, "observer_off");
          break;
        }
        case "observer_off": {
          if (st.name !== "minecraft:observer") break;
          this.grid.set(x, y, z, { name: st.name, properties: { ...st.properties, powered: "false" } });
          cb.markDirty(x, y, z, false, false);
          break;
        }
        case "button_off": {
          if (!st.name.endsWith("_button")) break;
          this.grid.set(x, y, z, { name: st.name, properties: { ...st.properties, powered: "false" } });
          cb.markDirty(x, y, z, false, false);
          break;
        }
        case "target_off": {
          if (st.name !== "minecraft:target") break;
          this.targetPower.delete(ev.idx);
          this.grid.set(x, y, z, { name: st.name, properties: { ...st.properties, power: "0" } });
          cb.markDirty(x, y, z, false, false);
          break;
        }
        case "detector_off": {
          if (st.name !== "minecraft:detector_rail") break;
          if (!this.detectorRailActive.has(ev.idx) && st.properties.powered === "true") {
            this.grid.set(x, y, z, { name: st.name, properties: { ...st.properties, powered: "false" } });
            cb.markDirty(x, y, z, false, false);
          }
          break;
        }
        case "lamp_off": {
          if (st.name !== "minecraft:redstone_lamp") break;
          if (!this.isMechanismPowered(x, y, z) && st.properties.lit === "true") {
            this.grid.set(x, y, z, { name: st.name, properties: { ...st.properties, lit: "false" } });
            cb.markDirty(x, y, z, false, true);
          }
          break;
        }
        case "dispenser_fire": {
          if (st.name === "minecraft:dispenser") {
            this.fireDispenserOrDropper(tick, x, y, z, true, cb);
          }
          break;
        }
        case "dropper_fire": {
          if (st.name === "minecraft:dropper") {
            this.fireDispenserOrDropper(tick, x, y, z, false, cb);
          }
          break;
        }
        case "crafter_fire": {
          if (st.name === "minecraft:crafter") {
            this.containers.fireCrafter(
              x,
              y,
              z,
              tick,
              (pos, vel, id, cnt) => cb.spawnDroppedItem(pos, vel, id, cnt)
            );
            const cur = this.grid.get(x, y, z);
            this.grid.set(x, y, z, { name: cur.name, properties: { ...cur.properties, crafting: "false" } });
            cb.markDirty(x, y, z, false, false);
          }
          break;
        }
        case "piston_finish": {
          this.finishPistonAction(tick, ev.idx, cb);
          break;
        }
      }
    }
  }
};

// src/core/sim/rail-entity-sim.ts
var HORIZONTAL_DIRS6 = ["north", "east", "south", "west"];
function getEntityBlockCollisionHeight(state) {
  const n = state.name;
  if (isAirName(n)) return 0;
  if (n === "minecraft:water" || n === "minecraft:lava" || n === "minecraft:bubble_column") return 0;
  if (isRailBlockName(n) || n === "minecraft:redstone_wire" || n === "minecraft:torch" || n === "minecraft:wall_torch" || n === "minecraft:soul_torch" || n === "minecraft:soul_wall_torch" || n === "minecraft:redstone_torch" || n === "minecraft:redstone_wall_torch" || n === "minecraft:lever" || n === "minecraft:tripwire" || n === "minecraft:tripwire_hook" || n === "minecraft:ladder" || n === "minecraft:vine" || n === "minecraft:cobweb" || n === "minecraft:sugar_cane" || n === "minecraft:wheat" || n === "minecraft:carrots" || n === "minecraft:potatoes" || n === "minecraft:beetroots" || n === "minecraft:short_grass" || n === "minecraft:tall_grass" || n === "minecraft:poppy" || n === "minecraft:dandelion" || n === "minecraft:cornflower" || n === "minecraft:wither_rose" || n === "minecraft:sweet_berry_bush" || n === "minecraft:fire" || n === "minecraft:soul_fire" || n === "minecraft:kelp" || n === "minecraft:kelp_plant" || n.endsWith("_sign") || n.endsWith("_wall_sign") || n.endsWith("_hanging_sign") || n.endsWith("_banner") || n.endsWith("_wall_banner") || n.endsWith("_button") || n.endsWith("_pressure_plate") || n.endsWith("_carpet") || n.endsWith("_tulip") || n.endsWith("_sapling")) {
    return 0;
  }
  if (n.endsWith("_door") && state.properties.open === "true") return 0;
  if (n.endsWith("_fence_gate") && state.properties.open === "true") return 0;
  if (n.endsWith("_trapdoor")) {
    if (state.properties.open === "true") return 0;
    return state.properties.half === "top" ? 1 : 0.1875;
  }
  if (n.endsWith("_slab")) {
    return state.properties.type === "top" || state.properties.type === "double" ? 1 : 0.5;
  }
  if (n.endsWith("_stairs")) {
    return state.properties.half === "top" ? 1 : 0.75;
  }
  if (n.endsWith("_fence") || n.endsWith("_wall") || n.endsWith("_fence_gate")) {
    return 1.5;
  }
  if (n === "minecraft:soul_sand" || n === "minecraft:mud" || n === "minecraft:honey_block" || n === "minecraft:chest" || n === "minecraft:trapped_chest") {
    return 0.875;
  }
  if (n === "minecraft:farmland" || n === "minecraft:dirt_path") return 0.9375;
  if (n === "minecraft:campfire" || n === "minecraft:soul_campfire") return 0.4375;
  if (n === "minecraft:repeater" || n === "minecraft:comparator") return 0.125;
  if (n.endsWith("_bed")) return 0.5625;
  return 1;
}
function isAiWalkableFloor(state) {
  if (state.name.endsWith("_trapdoor")) return true;
  return getEntityBlockCollisionHeight(state) > 0.1;
}
function getBlockSlipperiness(name) {
  if (name === "minecraft:blue_ice") return 0.989;
  if (name === "minecraft:packed_ice" || name === "minecraft:ice" || name === "minecraft:frosted_ice") return 0.98;
  if (name === "minecraft:slime_block") return 0.8;
  return 0.6;
}
var RAIL_SEGMENTS = {
  north_south: { p0: [0.5, 0.0625, 0], p1: [0.5, 0.0625, 1], pitch: 0 },
  east_west: { p0: [0, 0.0625, 0.5], p1: [1, 0.0625, 0.5], pitch: 0 },
  ascending_east: { p0: [0, 0.0625, 0.5], p1: [1, 1.0625, 0.5], pitch: Math.PI / 4 },
  ascending_west: { p0: [1, 0.0625, 0.5], p1: [0, 1.0625, 0.5], pitch: Math.PI / 4 },
  ascending_north: { p0: [0.5, 0.0625, 1], p1: [0.5, 1.0625, 0], pitch: Math.PI / 4 },
  ascending_south: { p0: [0.5, 0.0625, 0], p1: [0.5, 1.0625, 1], pitch: Math.PI / 4 },
  south_east: { p0: [0.5, 0.0625, 1], p1: [1, 0.0625, 0.5], pitch: 0 },
  south_west: { p0: [0.5, 0.0625, 1], p1: [0, 0.0625, 0.5], pitch: 0 },
  north_west: { p0: [0.5, 0.0625, 0], p1: [0, 0.0625, 0.5], pitch: 0 },
  north_east: { p0: [0.5, 0.0625, 0], p1: [1, 0.0625, 0.5], pitch: 0 }
};
var RailAndEntitySimulator = class {
  grid;
  maxEntities;
  randomTickSpeed;
  mobGriefing;
  spawnerTimers = /* @__PURE__ */ new Map();
  spawnerCounts = /* @__PURE__ */ new Map();
  constructor(grid, opts) {
    this.grid = grid;
    this.maxEntities = opts?.maxEntities ?? 120;
    this.randomTickSpeed = opts?.randomTickSpeed ?? 30;
    this.mobGriefing = opts?.mobGriefing ?? true;
  }
  getSpawnerTotal(id) {
    return this.spawnerCounts.get(id) ?? 0;
  }
  /**
   * Checks whether a mob of size (w, h) fits with unobstructed clearance at (cx, footY, cz).
   */
  hasMobClearance(cx, footY, cz, w, h) {
    const hw = w * 0.45;
    const minX = Math.floor(cx - hw);
    const maxX = Math.floor(cx + hw);
    const minZ = Math.floor(cz - hw);
    const maxZ = Math.floor(cz + hw);
    const minY = Math.floor(footY + 0.05);
    const maxY = Math.floor(footY + h - 0.05);
    for (let by = minY; by <= maxY; by++) {
      for (let bz = minZ; bz <= maxZ; bz++) {
        for (let bx = minX; bx <= maxX; bx++) {
          if (!this.grid.inBounds(bx, by, bz)) return false;
          const st = this.grid.get(bx, by, bz);
          const colH = getEntityBlockCollisionHeight(st);
          if (colH <= 0) continue;
          const topY = by + colH;
          const botY = st.name.endsWith("_slab") && st.properties.type === "top" ? by + 0.5 : st.name.endsWith("_trapdoor") && st.properties.open !== "true" && st.properties.half === "top" ? by + 0.8125 : by;
          if (topY > footY + 0.05 && botY < footY + h - 0.05) {
            return false;
          }
        }
      }
    }
    return true;
  }
  /**
   * Computes approximate local block light at (x, y, z) by scanning emitters within Manhattan 14 blocks (fast dark-room check!).
   */
  sampleLocalBlockLight(x, y, z) {
    let maxL = 0;
    const r = 10;
    const x0 = Math.max(0, x - r);
    const x1 = Math.min(this.grid.size[0] - 1, x + r);
    const y0 = Math.max(0, y - 6);
    const y1 = Math.min(this.grid.size[1] - 1, y + 6);
    const z0 = Math.max(0, z - r);
    const z1 = Math.min(this.grid.size[2] - 1, z + r);
    for (let cy = y0; cy <= y1; cy++) {
      for (let cz = z0; cz <= z1; cz++) {
        for (let cx = x0; cx <= x1; cx++) {
          const emit = getBlockLightEmission(this.grid.get(cx, cy, cz));
          if (emit <= 0) continue;
          const dist = Math.abs(cx - x) + Math.abs(cy - y) + Math.abs(cz - z);
          if (emit - dist > maxL) maxL = emit - dist;
        }
      }
    }
    return maxL;
  }
  isSpawnableFloorBlock(state) {
    const n = state.name;
    if (isAirName(n)) return false;
    if (n === "minecraft:glass" || n.endsWith("_stained_glass") || n === "minecraft:tinted_glass") return false;
    if (n.endsWith("_leaves") || n.endsWith("_carpet") || n.endsWith("_button") || n === "minecraft:bedrock") return false;
    if (n === "minecraft:water" || n === "minecraft:lava" || n === "minecraft:bubble_column") return false;
    if (n.endsWith("_slab")) return state.properties.type === "top" || state.properties.type === "double";
    if (n.endsWith("_stairs")) return state.properties.half === "top";
    return isFullSolidCube(state);
  }
  /**
   * Runs configured spawners (`point`, `zone`, `dark_room`, `villager_golem`, `cage`) AND automatic `minecraft:spawner` blocks!
   */
  tickSpawners(tick, spawners, entities, cb, forceSpawnerId) {
    const activeMobs = entities.filter((e) => !e.removed && e.kind === "mob");
    if (activeMobs.length >= this.maxEntities) return;
    const effectiveSpawners = [...spawners];
    this.grid.forEachNonAir((x, y, z, st) => {
      if (st.name !== "minecraft:spawner") return;
      const te = this.grid.getTileEntity(x, y, z);
      const id = `cage_${x}_${y}_${z}`;
      if (!effectiveSpawners.some((s) => s.id === id)) {
        effectiveSpawners.push({
          id,
          type: "cage",
          mob: te?.spawnerMob ?? "zombie",
          pos: [x, y, z],
          intervalTicks: 100,
          count: 1,
          maxNearby: 6,
          enabled: true
        });
      }
    });
    for (const sp of effectiveSpawners) {
      if (!sp.enabled && forceSpawnerId !== sp.id) continue;
      if (forceSpawnerId && forceSpawnerId !== sp.id) continue;
      const prevTimer = this.spawnerTimers.get(sp.id) ?? Math.max(0, sp.intervalTicks - 20);
      const nextTimer = forceSpawnerId === sp.id ? sp.intervalTicks : prevTimer + 1;
      if (nextTimer < sp.intervalTicks) {
        this.spawnerTimers.set(sp.id, nextTimer);
        continue;
      }
      this.spawnerTimers.set(sp.id, 0);
      const center = sp.pos ? sp.pos : sp.from && sp.to ? [
        (sp.from[0] + sp.to[0]) * 0.5,
        (sp.from[1] + sp.to[1]) * 0.5,
        (sp.from[2] + sp.to[2]) * 0.5
      ] : [this.grid.size[0] * 0.5, this.grid.size[1] * 0.5, this.grid.size[2] * 0.5];
      const nearby = activeMobs.filter(
        (m) => Math.abs(m.x - center[0]) <= 18 && Math.abs(m.y - center[1]) <= 18 && Math.abs(m.z - center[2]) <= 18
      ).length;
      if (nearby >= sp.maxNearby) continue;
      const pickMob = () => Array.isArray(sp.mob) ? sp.mob[Math.floor(cb.rngNext() * sp.mob.length)] : sp.mob;
      if (sp.type === "villager_golem") {
        const golemsNearby = activeMobs.filter(
          (m) => m.mob?.mobType === "iron_golem" && Math.hypot(m.x - center[0], m.y - center[1], m.z - center[2]) <= 18
        ).length;
        if (golemsNearby > 0) continue;
        const villagers = activeMobs.filter((m) => m.mob?.mobType === "villager");
        const zombies = activeMobs.filter((m) => m.mob?.mobType === "zombie");
        const scaredCount = villagers.filter(
          (v) => zombies.some((z) => Math.hypot(v.x - z.x, v.y - z.y, v.z - z.z) <= 10)
        ).length;
        if (villagers.length < 3 || zombies.length > 0 && scaredCount < 1) continue;
        const minX = sp.from ? Math.min(sp.from[0], sp.to?.[0] ?? sp.from[0]) : Math.max(1, Math.floor(center[0] - 6));
        const maxX = sp.to ? Math.max(sp.from?.[0] ?? sp.to[0], sp.to[0]) : Math.min(this.grid.size[0] - 2, Math.floor(center[0] + 6));
        const minY = sp.from ? Math.min(sp.from[1], sp.to?.[1] ?? sp.from[1]) : Math.max(1, Math.floor(center[1] - 4));
        const maxY = sp.to ? Math.max(sp.from?.[1] ?? sp.to[1], sp.to[1]) : Math.min(this.grid.size[1] - 4, Math.floor(center[1] + 6));
        const minZ = sp.from ? Math.min(sp.from[2], sp.to?.[2] ?? sp.from[2]) : Math.max(1, Math.floor(center[2] - 6));
        const maxZ = sp.to ? Math.max(sp.from?.[2] ?? sp.to[2], sp.to[2]) : Math.min(this.grid.size[2] - 2, Math.floor(center[2] + 6));
        for (let attempt = 0; attempt < 24; attempt++) {
          const sx = minX + Math.floor(cb.rngNext() * (maxX - minX + 1));
          const sy = minY + Math.floor(cb.rngNext() * (maxY - minY + 1));
          const sz = minZ + Math.floor(cb.rngNext() * (maxZ - minZ + 1));
          if (!this.grid.inBounds(sx, sy, sz) || sy <= 0) continue;
          if (!this.isSpawnableFloorBlock(this.grid.get(sx, sy - 1, sz))) continue;
          const atFeet = this.grid.get(sx, sy, sz);
          if (!isAirName(atFeet.name) && !isWaterLike(atFeet)) continue;
          if (!this.hasMobClearance(sx + 0.5, sy, sz + 0.5, 1.4, 2.7)) continue;
          const spawned = cb.spawnMob("iron_golem", [sx + 0.5, sy, sz + 0.5]);
          if (spawned) {
            this.spawnerCounts.set(sp.id, (this.spawnerCounts.get(sp.id) ?? 0) + 1);
            break;
          }
        }
        continue;
      }
      for (let c = 0; c < sp.count; c++) {
        if (entities.filter((e) => !e.removed && e.kind === "mob").length >= this.maxEntities) break;
        const mobType = pickMob();
        const spec = MOB_CATALOG[mobType];
        const w = sp.baby ? spec.babyWidth : spec.width;
        const h = sp.baby ? spec.babyHeight : spec.height;
        if (sp.type === "point" && sp.pos) {
          const px = sp.pos[0] + 0.5;
          const py = sp.pos[1];
          const pz = sp.pos[2] + 0.5;
          const spawned = cb.spawnMob(mobType, [px, py, pz], { baby: sp.baby, woolColor: sp.woolColor });
          if (spawned) this.spawnerCounts.set(sp.id, (this.spawnerCounts.get(sp.id) ?? 0) + 1);
          continue;
        }
        const minX = sp.type === "cage" && sp.pos ? Math.max(0, sp.pos[0] - 4) : sp.from && sp.to ? Math.min(sp.from[0], sp.to[0]) : 1;
        const maxX = sp.type === "cage" && sp.pos ? Math.min(this.grid.size[0] - 1, sp.pos[0] + 4) : sp.from && sp.to ? Math.max(sp.from[0], sp.to[0]) : this.grid.size[0] - 2;
        const minY = sp.type === "cage" && sp.pos ? Math.max(1, sp.pos[1] - 1) : sp.from && sp.to ? Math.min(sp.from[1], sp.to[1]) : 1;
        const maxY = sp.type === "cage" && sp.pos ? Math.min(this.grid.size[1] - 2, sp.pos[1] + 1) : sp.from && sp.to ? Math.max(sp.from[1], sp.to[1]) : this.grid.size[1] - 2;
        const minZ = sp.type === "cage" && sp.pos ? Math.max(0, sp.pos[2] - 4) : sp.from && sp.to ? Math.min(sp.from[2], sp.to[2]) : 1;
        const maxZ = sp.type === "cage" && sp.pos ? Math.min(this.grid.size[2] - 1, sp.pos[2] + 4) : sp.from && sp.to ? Math.max(sp.from[2], sp.to[2]) : this.grid.size[2] - 2;
        for (let attempt = 0; attempt < 20; attempt++) {
          const sx = minX + Math.floor(cb.rngNext() * (maxX - minX + 1));
          const sy = minY + Math.floor(cb.rngNext() * (maxY - minY + 1));
          const sz = minZ + Math.floor(cb.rngNext() * (maxZ - minZ + 1));
          if (!this.grid.inBounds(sx, sy, sz) || sy <= 0) continue;
          if (sp.type === "dark_room" || sp.requireSolidFloor) {
            if (!this.isSpawnableFloorBlock(this.grid.get(sx, sy - 1, sz))) continue;
          }
          if (sp.type === "dark_room" || sp.lightMax !== void 0) {
            const maxL = sp.lightMax ?? 0;
            if (this.sampleLocalBlockLight(sx, sy, sz) > maxL) continue;
          }
          if (!this.hasMobClearance(sx + 0.5, sy, sz + 0.5, w, h)) continue;
          const spawned = cb.spawnMob(mobType, [sx + 0.5, sy, sz + 0.5], {
            baby: sp.baby,
            woolColor: sp.woolColor
          });
          if (spawned) {
            this.spawnerCounts.set(sp.id, (this.spawnerCounts.get(sp.id) ?? 0) + 1);
            break;
          }
        }
      }
    }
    void tick;
  }
  /**
   * Advances all Minecarts, Mobs, Dropped Items, Moving Pistons, and Primed TNT by 1 game tick!
   */
  tickEntities(tick, entities, cb) {
    const byId = /* @__PURE__ */ new Map();
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (!e.removed) byId.set(e.id, e);
    }
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (e.removed) continue;
      e.prevX = e.x;
      e.prevY = e.y;
      e.prevZ = e.z;
      e.prevYaw = e.yaw;
      if (e.movingPiston) {
        e.movingPiston.prevProgress = e.movingPiston.progress;
        e.movingPiston.progress = Math.min(1, e.movingPiston.progress + 0.5);
      }
    }
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (e.removed || e.kind !== "minecart" || !e.minecart) continue;
      this.tickMinecart(tick, e, entities, byId, cb);
    }
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (e.removed || e.kind !== "mob" || !e.mob) continue;
      this.tickMob(tick, e, entities, byId, cb);
    }
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (e.removed || e.kind !== "item" || !e.item) continue;
      this.tickItemEntity(tick, e, entities, cb);
    }
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (e.removed || e.kind !== "tnt") continue;
      e.vy -= 0.04;
      e.x += e.vx;
      e.y += e.vy;
      e.z += e.vz;
      if (e.y < 1) {
        e.y = 1;
        e.vy = 0;
      }
      e.tntFuse = (e.tntFuse ?? 80) - 1;
      if (e.tntFuse <= 0) {
        e.removed = true;
        for (let k = 0; k < 14; k++) {
          cb.spawnParticle({
            kind: "smoke",
            x: e.x + (cb.rngNext() - 0.5) * 1.4,
            y: e.y + 0.5 + cb.rngNext() * 1.2,
            z: e.z + (cb.rngNext() - 0.5) * 1.4,
            vx: (cb.rngNext() - 0.5) * 0.25,
            vy: 0.08 + cb.rngNext() * 0.14,
            vz: (cb.rngNext() - 0.5) * 0.25,
            age: 0,
            maxAge: 22,
            size: 0.35,
            r: 0.9,
            g: 0.85,
            b: 0.8
          });
        }
      }
    }
    for (let i = entities.length - 1; i >= 0; i--) {
      if (entities[i].removed) entities.splice(i, 1);
    }
  }
  tickMinecart(tick, cart, entities, byId, cb) {
    const mc = cart.minecart;
    let bx = Math.floor(cart.x);
    let by = Math.floor(cart.y);
    let bz = Math.floor(cart.z);
    if ((!this.grid.inBounds(bx, by, bz) || !isRailBlockName(this.grid.getName(bx, by, bz))) && this.grid.inBounds(bx, by - 1, bz) && isRailBlockName(this.grid.getName(bx, by - 1, bz))) {
      by -= 1;
    }
    const onRail = this.grid.inBounds(bx, by, bz) && isRailBlockName(this.grid.getName(bx, by, bz));
    if (onRail) {
      const railSt = this.grid.get(bx, by, bz);
      const shape = railSt.properties.shape || "north_south";
      mc.railShape = shape;
      const seg = RAIL_SEGMENTS[shape] ?? RAIL_SEGMENTS.north_south;
      const tx = seg.p1[0] - seg.p0[0];
      const ty = seg.p1[1] - seg.p0[1];
      const tz = seg.p1[2] - seg.p0[2];
      const tLen = Math.hypot(tx, tz) || 1;
      const ux = tx / tLen;
      const uz = tz / tLen;
      if (shape === "ascending_east") cart.vx -= 78125e-7;
      else if (shape === "ascending_west") cart.vx += 78125e-7;
      else if (shape === "ascending_south") cart.vz -= 78125e-7;
      else if (shape === "ascending_north") cart.vz += 78125e-7;
      const rawSpeed = Math.hypot(cart.vx, cart.vz);
      const dot = cart.vx * ux + cart.vz * uz;
      const sign = dot >= 0 ? 1 : -1;
      let speed = rawSpeed;
      if (railSt.name === "minecraft:powered_rail") {
        if (railSt.properties.powered === "true") {
          if (speed > 0.01) {
            speed = Math.min(0.4, speed + 0.06);
          } else {
            const p0BlockX = bx + (ux > 0.5 ? -1 : ux < -0.5 ? 1 : 0);
            const p0BlockZ = bz + (uz > 0.5 ? -1 : uz < -0.5 ? 1 : 0);
            const p1BlockX = bx + (ux > 0.5 ? 1 : ux < -0.5 ? -1 : 0);
            const p1BlockZ = bz + (uz > 0.5 ? 1 : uz < -0.5 ? -1 : 0);
            const solidP0 = this.grid.inBounds(p0BlockX, by, p0BlockZ) && isFullSolidCube(this.grid.get(p0BlockX, by, p0BlockZ));
            const solidP1 = this.grid.inBounds(p1BlockX, by, p1BlockZ) && isFullSolidCube(this.grid.get(p1BlockX, by, p1BlockZ));
            if (solidP0 && !solidP1) {
              cart.vx = ux * 0.25;
              cart.vz = uz * 0.25;
              speed = 0.25;
            } else if (solidP1 && !solidP0) {
              cart.vx = -ux * 0.25;
              cart.vz = -uz * 0.25;
              speed = 0.25;
            } else {
              speed = 0.22;
            }
          }
        } else {
          speed = speed < 0.03 ? 0 : speed * 0.5;
        }
      } else {
        speed = Math.min(0.4, speed * (mc.passengerId ? 0.996 : 0.96));
      }
      const dirSign = rawSpeed > 5e-3 ? sign : cart.vx * ux + cart.vz * uz >= 0 ? 1 : -1;
      cart.vx = ux * speed * dirSign;
      cart.vz = uz * speed * dirSign;
      let nx = cart.x + cart.vx;
      let nz = cart.z + cart.vz;
      const nextBx = Math.floor(nx + Math.sign(cart.vx) * 0.35);
      const nextBz = Math.floor(nz + Math.sign(cart.vz) * 0.35);
      const climbY = shape === "ascending_east" && cart.vx > 0 || shape === "ascending_west" && cart.vx < 0 || shape === "ascending_south" && cart.vz > 0 || shape === "ascending_north" && cart.vz < 0 ? by + 1 : by;
      if ((nextBx !== bx || nextBz !== bz) && (!this.grid.inBounds(nextBx, climbY, nextBz) || isFullSolidCube(this.grid.get(nextBx, climbY, nextBz)) && !isRailBlockName(this.grid.getName(nextBx, climbY, nextBz)))) {
        cart.vx = -cart.vx * 0.85;
        cart.vz = -cart.vz * 0.85;
        nx = cart.x + cart.vx;
        nz = cart.z + cart.vz;
      }
      const lx = nx - bx;
      const lz = nz - bz;
      const segDx = seg.p1[0] - seg.p0[0];
      const segDz = seg.p1[2] - seg.p0[2];
      const segLenSq = segDx * segDx + segDz * segDz || 1;
      let t = ((lx - seg.p0[0]) * segDx + (lz - seg.p0[2]) * segDz) / segLenSq;
      const clampedT = Math.max(0, Math.min(1, t));
      const targetX = bx + seg.p0[0] + segDx * t;
      const targetZ = bz + seg.p0[2] + segDz * t;
      cart.x = cart.x + (targetX - cart.x) * 0.65 + (nx - cart.x) * 0.35;
      cart.z = cart.z + (targetZ - cart.z) * 0.65 + (nz - cart.z) * 0.35;
      cart.y = by + seg.p0[1] + ty * clampedT;
      cart.vy = 0;
      cart.onGround = true;
      if (speed > 8e-3) {
        cart.yaw = Math.atan2(cart.vx, cart.vz);
      } else {
        cart.yaw = Math.atan2(ux, uz);
      }
      if (seg.pitch > 0) {
        const moveDotSlope = Math.sin(cart.yaw) * ux + Math.cos(cart.yaw) * uz;
        mc.railPitch = moveDotSlope >= 0 ? Math.PI / 4 : -Math.PI / 4;
      } else {
        mc.railPitch = 0;
      }
      if (railSt.name === "minecraft:activator_rail") {
        const powered = railSt.properties.powered === "true";
        if (mc.variant === "hopper_minecart") {
          mc.hopperEnabled = !powered;
        }
        if (powered && mc.passengerId) {
          const rider = byId.get(mc.passengerId);
          if (rider?.mob) {
            rider.mob.ridingEntityId = null;
            rider.mob.mountCooldown = 25;
            rider.y = cart.y + 0.9;
            rider.vy = 0.25;
            rider.vx = cart.vx * 0.4;
            rider.vz = cart.vz * 0.4;
          }
          mc.passengerId = null;
        }
      }
    } else {
      mc.railShape = "off_rail";
      mc.railPitch = 0;
      cart.vy -= 0.04;
      cart.vx *= 0.9;
      cart.vz *= 0.9;
      cart.x += cart.vx;
      cart.y += cart.vy;
      cart.z += cart.vz;
      const fx = Math.floor(cart.x);
      const fy = Math.floor(cart.y);
      const fz = Math.floor(cart.z);
      if (this.grid.inBounds(fx, fy, fz)) {
        const colH = getEntityBlockCollisionHeight(this.grid.get(fx, fy, fz));
        if (colH > 0 && cart.y < fy + colH) {
          cart.y = fy + colH;
          cart.vy = 0;
          cart.onGround = true;
        }
      }
    }
    if (mc.variant === "minecart" && !mc.passengerId) {
      for (let j = 0; j < entities.length; j++) {
        const m = entities[j];
        if (m.removed || m.kind !== "mob" || !m.mob || m.mob.deathTicks > 0) continue;
        if (m.mob.ridingEntityId || m.mob.mountCooldown > 0) continue;
        const spec = MOB_CATALOG[m.mob.mobType];
        if (!spec.canRideMinecart) continue;
        if (Math.abs(m.x - cart.x) <= 0.85 && Math.abs(m.z - cart.z) <= 0.85 && Math.abs(m.y - cart.y) <= 0.85) {
          mc.passengerId = m.id;
          m.mob.ridingEntityId = cart.id;
          m.mob.aiGoal = "riding";
          m.mob.fallDistance = 0;
          break;
        }
      }
    }
    if (mc.passengerId) {
      const rider = byId.get(mc.passengerId);
      if (!rider || rider.removed || rider.mob && rider.mob.deathTicks > 0) {
        mc.passengerId = null;
      } else {
        rider.x = cart.x;
        rider.y = cart.y + 0.16;
        rider.z = cart.z;
        rider.vx = cart.vx;
        rider.vy = cart.vy;
        rider.vz = cart.vz;
        rider.yaw = cart.yaw;
        rider.onGround = true;
        if (rider.mob) rider.mob.fallDistance = 0;
      }
    }
    void tick;
    void cb;
  }
  damageMob(mob, amount, byFire, cb) {
    const m = mob.mob;
    if (m.deathTicks > 0 || m.hurtTicks > 0 || amount <= 0) return;
    m.hp = Math.max(0, m.hp - amount);
    m.hurtTicks = 10;
    if (byFire) m.fireTicks = Math.max(m.fireTicks, 60);
    if (m.hp <= 0) {
      m.deathTicks = 1;
      const spec = MOB_CATALOG[m.mobType];
      const onFire = byFire || m.fireTicks > 0;
      const isBaby = m.baby;
      if (!isBaby || spec.hostile) {
        for (const entry of spec.loot) {
          if (entry.requireUnsheared && m.sheared) continue;
          if (entry.chance !== void 0 && cb.rngNext() > entry.chance) continue;
          const cnt = entry.min === entry.max ? entry.min : entry.min + Math.floor(cb.rngNext() * (entry.max - entry.min + 1));
          if (cnt <= 0) continue;
          let itemId = onFire && entry.cookedItem ? entry.cookedItem : entry.item;
          if (itemId === "minecraft:white_wool" && m.woolColor) {
            itemId = `minecraft:${m.woolColor}_wool`;
          }
          cb.spawnDroppedItem(
            [mob.x, mob.y + 0.35, mob.z],
            [(cb.rngNext() - 0.5) * 0.14, 0.16, (cb.rngNext() - 0.5) * 0.14],
            itemId,
            cnt
          );
        }
      }
      const xp = spec.xpMax > spec.xpMin ? spec.xpMin + Math.floor(cb.rngNext() * (spec.xpMax - spec.xpMin + 1)) : spec.xpMin;
      cb.onMobKilled(mob, xp);
      if (m.mobType === "slime" && (m.slimeSize ?? 1) > 1) {
        const nextSize = m.slimeSize === 4 ? 2 : 1;
        for (let s = 0; s < 2; s++) {
          cb.spawnMob("slime", [mob.x + (s === 0 ? -0.3 : 0.3), mob.y + 0.2, mob.z], {
            slimeSize: nextSize
          });
        }
      }
    }
  }
  tickMob(tick, mob, entities, byId, cb) {
    const m = mob.mob;
    const spec = MOB_CATALOG[m.mobType];
    if (m.hurtTicks > 0) m.hurtTicks--;
    if (m.mountCooldown > 0) m.mountCooldown--;
    if (m.deathTicks > 0) {
      m.deathTicks++;
      if (m.deathTicks >= 12) {
        mob.removed = true;
        for (let k = 0; k < 8; k++) {
          cb.spawnParticle({
            kind: "smoke",
            x: mob.x + (cb.rngNext() - 0.5) * m.width,
            y: mob.y + cb.rngNext() * m.height,
            z: mob.z + (cb.rngNext() - 0.5) * m.width,
            vx: (cb.rngNext() - 0.5) * 0.04,
            vy: 0.04 + cb.rngNext() * 0.04,
            vz: (cb.rngNext() - 0.5) * 0.04,
            age: 0,
            maxAge: 16,
            size: 0.28,
            r: 0.92,
            g: 0.92,
            b: 0.95
          });
        }
      }
      return;
    }
    const bx = Math.floor(mob.x);
    const bz = Math.floor(mob.z);
    const footBy = Math.floor(mob.y + 0.05);
    const midBy = Math.floor(mob.y + m.height * 0.5);
    const headBy = Math.floor(mob.y + m.height - 0.12);
    const feetSt = this.grid.inBounds(bx, footBy, bz) ? this.grid.get(bx, footBy, bz) : null;
    const midSt = this.grid.inBounds(bx, midBy, bz) ? this.grid.get(bx, midBy, bz) : null;
    const headSt = this.grid.inBounds(bx, headBy, bz) ? this.grid.get(bx, headBy, bz) : null;
    let anyWater = Boolean(feetSt && isWaterLike(feetSt) || midSt && isWaterLike(midSt));
    let waterSampleX = bx;
    let waterSampleZ = bz;
    if (!anyWater) {
      const hwF = m.width * 0.44;
      const samplePts = [
        [Math.floor(mob.x - hwF), Math.floor(mob.z - hwF)],
        [Math.floor(mob.x + hwF), Math.floor(mob.z - hwF)],
        [Math.floor(mob.x - hwF), Math.floor(mob.z + hwF)],
        [Math.floor(mob.x + hwF), Math.floor(mob.z + hwF)]
      ];
      for (const [sx, sz] of samplePts) {
        if (this.grid.inBounds(sx, footBy, sz) && isWaterLike(this.grid.get(sx, footBy, sz))) {
          anyWater = true;
          waterSampleX = sx;
          waterSampleZ = sz;
          break;
        }
      }
    }
    mob.inWater = anyWater;
    mob.inLava = Boolean(
      feetSt && feetSt.name === "minecraft:lava" || midSt && midSt.name === "minecraft:lava" || headSt && headSt.name === "minecraft:lava"
    );
    if (mob.inLava && !spec.fireImmune) {
      m.fireTicks = 300;
      this.damageMob(mob, 4, true, cb);
      if (tick % 4 === 0) {
        cb.spawnParticle({
          kind: "flame",
          x: mob.x + (cb.rngNext() - 0.5) * m.width,
          y: mob.y + m.height * 0.7,
          z: mob.z + (cb.rngNext() - 0.5) * m.width,
          vx: 0,
          vy: 0.05,
          vz: 0,
          age: 0,
          maxAge: 10,
          size: 0.16,
          r: 1,
          g: 0.45,
          b: 0.1
        });
      }
    }
    if (m.fireTicks > 0) {
      if (mob.inWater) {
        m.fireTicks = 0;
      } else {
        m.fireTicks--;
        if (!spec.fireImmune && m.fireTicks % 20 === 0) {
          this.damageMob(mob, 1, true, cb);
        }
      }
    }
    if (feetSt) {
      if (feetSt.name === "minecraft:campfire" && feetSt.properties.lit !== "false" && !spec.fireImmune) {
        this.damageMob(mob, 1, true, cb);
      } else if (feetSt.name === "minecraft:soul_campfire" && feetSt.properties.lit !== "false" && !spec.fireImmune) {
        this.damageMob(mob, 2, true, cb);
      } else if (feetSt.name === "minecraft:wither_rose" && !spec.witherImmune) {
        if (tick % 40 === 0) this.damageMob(mob, 1, false, cb);
      } else if (feetSt.name === "minecraft:sweet_berry_bush") {
        if (Math.hypot(mob.vx, mob.vz) > 0.02) this.damageMob(mob, 1, false, cb);
      }
    }
    if (footBy > 0 && this.grid.inBounds(bx, footBy - 1, bz)) {
      const belowSt = this.grid.get(bx, footBy - 1, bz);
      if (belowSt.name === "minecraft:magma_block" && !spec.fireImmune) {
        this.damageMob(mob, 1, false, cb);
      }
    }
    for (const d of HORIZONTAL_DIRS6) {
      const [dx, , dz] = dirOffset(d);
      if (this.grid.inBounds(bx + dx, footBy, bz + dz) && this.grid.getName(bx + dx, footBy, bz + dz) === "minecraft:cactus") {
        if (Math.abs(mob.x - (bx + dx + 0.5)) < m.width * 0.5 + 0.5 && Math.abs(mob.z - (bz + dz + 0.5)) < m.width * 0.5 + 0.5) {
          this.damageMob(mob, 1, false, cb);
        }
      }
    }
    if (mob.inWater && spec.waterDamages) {
      this.damageMob(mob, 1, false, cb);
    }
    if (headSt && isWaterLike(headSt) && !spec.drownImmune) {
      m.airTicks = Math.max(0, m.airTicks - 1);
      if (m.airTicks === 0 && tick % 20 === 0) this.damageMob(mob, 2, false, cb);
    } else {
      m.airTicks = 300;
    }
    if (headSt && isFullSolidCube(headSt) && !headSt.name.includes("glass") && !headSt.name.endsWith("_leaves")) {
      this.damageMob(mob, 1, false, cb);
    }
    if (tick % 10 === 0) {
      let overlap = 0;
      for (let j = 0; j < entities.length; j++) {
        const other = entities[j];
        if (other === mob || other.removed || other.kind !== "mob" && other.kind !== "minecart") continue;
        if (Math.abs(other.x - mob.x) < 0.7 && Math.abs(other.z - mob.z) < 0.7 && Math.abs(other.y - mob.y) < 1.2) {
          overlap++;
        }
      }
      if (overlap >= 23) {
        this.damageMob(mob, 6, false, cb);
      }
    }
    if (m.ridingEntityId && byId.has(m.ridingEntityId)) {
      return;
    } else if (m.ridingEntityId) {
      m.ridingEntityId = null;
    }
    if (m.mobType === "sheep" && this.mobGriefing && mob.onGround && footBy > 0) {
      if (m.sheared && this.grid.inBounds(bx, footBy - 1, bz) && this.grid.getName(bx, footBy - 1, bz) === "minecraft:grass_block") {
        if (cb.rngNext() < 0.035) {
          this.grid.set(bx, footBy - 1, bz, { name: "minecraft:dirt", properties: {} });
          cb.markDirty(bx, footBy - 1, bz, false, false);
          m.sheared = false;
          m.aiGoal = "eat_grass";
        }
      }
    }
    if (m.mobType === "chicken" && !m.baby) {
      m.eggTimer = (m.eggTimer ?? 240) - 1;
      if (m.eggTimer <= 0) {
        m.eggTimer = 240 + Math.floor(cb.rngNext() * 120);
        cb.spawnDroppedItem([mob.x, mob.y + 0.3, mob.z], [0, 0.1, 0], "minecraft:egg", 1);
      }
    }
    let moveDesired = false;
    let speed = spec.walkSpeed;
    if (!m.sitting) {
      m.aiTimer--;
      let overrideGoal = false;
      if (m.mobType === "creeper") {
        const cat = entities.find(
          (o) => !o.removed && o.mob?.mobType === "cat" && Math.hypot(o.x - mob.x, o.y - mob.y, o.z - mob.z) <= 6.5
        );
        if (cat) {
          m.targetYaw = Math.atan2(mob.x - cat.x, mob.z - cat.z);
          m.aiGoal = "flee";
          moveDesired = true;
          speed *= 1.25;
          overrideGoal = true;
        }
      }
      if (m.mobType === "villager") {
        const zmb = entities.find(
          (o) => !o.removed && o.mob?.mobType === "zombie" && Math.hypot(o.x - mob.x, o.y - mob.y, o.z - mob.z) <= 9
        );
        if (zmb) {
          m.targetYaw = Math.atan2(mob.x - zmb.x, mob.z - zmb.z);
          m.aiGoal = "panic";
          m.panickedTicks = 40;
          moveDesired = true;
          overrideGoal = true;
        }
      }
      if (m.mobType === "enderman") {
        const mite = entities.find(
          (o) => !o.removed && o.mob?.mobType === "endermite" && Math.hypot(o.x - mob.x, o.z - mob.z) <= 32
        );
        if (mite) {
          m.targetYaw = Math.atan2(mite.x - mob.x, mite.z - mob.z);
          m.aiGoal = "chase";
          moveDesired = true;
          speed *= 1.35;
          overrideGoal = true;
        }
      }
      if (!overrideGoal && (m.mobType === "zombie" || m.mobType === "drowned" || m.mobType === "zombified_piglin")) {
        let eggPos = null;
        let bestD = 999;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dz = -8; dz <= 8; dz++) {
            for (let dx = -8; dx <= 8; dx++) {
              const ex = bx + dx;
              const ey = footBy + dy;
              const ez = bz + dz;
              if (!this.grid.inBounds(ex, ey, ez)) continue;
              if (this.grid.getName(ex, ey, ez) === "minecraft:turtle_egg") {
                const d = Math.hypot(dx, dy, dz);
                if (d < bestD) {
                  bestD = d;
                  eggPos = [ex, ey, ez];
                }
              }
            }
          }
        }
        if (eggPos) {
          m.targetYaw = Math.atan2(eggPos[0] + 0.5 - mob.x, eggPos[2] + 0.5 - mob.z);
          m.aiGoal = "chase";
          moveDesired = true;
          overrideGoal = true;
        }
      }
      if (!overrideGoal) {
        if (m.aiTimer <= 0) {
          m.aiTimer = 25 + Math.floor(cb.rngNext() * 45);
          if (cb.rngNext() < 0.72) {
            m.aiGoal = "wander";
            m.targetYaw = cb.rngNext() * Math.PI * 2;
          } else {
            m.aiGoal = "idle";
          }
        }
        if (m.aiGoal === "wander") moveDesired = true;
      }
    }
    if (moveDesired && !mob.inWater) {
      const wantVx = Math.sin(m.targetYaw) * speed;
      const wantVz = Math.cos(m.targetYaw) * speed;
      const lookX = Math.floor(mob.x + Math.sin(m.targetYaw) * (m.width * 0.5 + 0.45));
      const lookZ = Math.floor(mob.z + Math.cos(m.targetYaw) * (m.width * 0.5 + 0.45));
      const aheadFloor = footBy > 0 && this.grid.inBounds(lookX, footBy - 1, lookZ) ? this.grid.get(lookX, footBy - 1, lookZ) : null;
      const aheadTrapdoor = this.grid.inBounds(lookX, footBy, lookZ) && this.grid.getName(lookX, footBy, lookZ).endsWith("_trapdoor");
      const looksWalkable = Boolean(aheadFloor && isAiWalkableFloor(aheadFloor) || aheadTrapdoor);
      if (looksWalkable || m.aiGoal === "flee" || m.aiGoal === "chase" || m.aiGoal === "panic") {
        mob.vx = mob.vx * 0.45 + wantVx * 0.55;
        mob.vz = mob.vz * 0.45 + wantVz * 0.55;
        mob.yaw = m.targetYaw;
      } else {
        m.targetYaw += Math.PI * (0.6 + cb.rngNext() * 0.8);
        mob.vx *= 0.4;
        mob.vz *= 0.4;
      }
    } else if (!mob.inWater) {
      const belowBlock = footBy > 0 && this.grid.inBounds(bx, footBy - 1, bz) ? this.grid.getName(bx, footBy - 1, bz) : "minecraft:stone";
      const slip = getBlockSlipperiness(belowBlock);
      mob.vx *= slip * 0.82;
      mob.vz *= slip * 0.82;
    }
    if (mob.inWater) {
      m.fallDistance = 0;
      const bCol = feetSt?.name === "minecraft:bubble_column" ? feetSt : midSt?.name === "minecraft:bubble_column" ? midSt : null;
      if (bCol) {
        const [fx, , fz] = getFluidFlowVector(this.grid, waterSampleX, footBy, waterSampleZ, "water");
        mob.vx = mob.vx * 0.85 + fx * 0.055;
        mob.vz = mob.vz * 0.85 + fz * 0.055;
        if (bCol.properties.drag === "true") {
          mob.vy = Math.max(-0.45, mob.vy - 0.08);
        } else {
          mob.vy = Math.min(0.55, mob.vy + 0.14);
        }
      } else {
        const [fx, fy, fz] = getFluidFlowVector(this.grid, waterSampleX, footBy, waterSampleZ, "water");
        mob.vx = mob.vx * 0.82 + fx * 0.045;
        mob.vz = mob.vz * 0.82 + fz * 0.045;
        if (spec.sinksInWater) {
          mob.vy = Math.max(-0.12, mob.vy - 0.025 + fy * 0.02);
        } else {
          mob.vy = Math.max(-0.08, Math.min(0.14, mob.vy * 0.8 + 0.028));
        }
      }
    } else if (mob.inLava) {
      m.fallDistance = 0;
      mob.vx *= 0.55;
      mob.vz *= 0.55;
      mob.vy = Math.max(-0.1, mob.vy * 0.55 - 0.02);
    } else {
      const grav = m.mobType === "chicken" ? 0.025 : 0.08;
      const term = m.mobType === "chicken" ? -0.14 : -3.92;
      mob.vy = Math.max(term, (mob.vy - grav) * 0.98);
      if (feetSt && (feetSt.name === "minecraft:cobweb" || feetSt.name === "minecraft:ladder" || feetSt.name === "minecraft:vine")) {
        mob.vy = Math.max(-0.08, mob.vy);
        m.fallDistance = 0;
      }
    }
    const tryMoveAxis = (nx, nz) => {
      if (this.hasMobClearance(nx, mob.y, nz, m.width, m.height)) {
        mob.x = nx;
        mob.z = nz;
        return true;
      }
      if (mob.onGround && this.hasMobClearance(nx, mob.y + 0.55, nz, m.width, m.height)) {
        mob.x = nx;
        mob.y += 0.55;
        mob.z = nz;
        return true;
      }
      return false;
    };
    if (!tryMoveAxis(mob.x + mob.vx, mob.z)) {
      mob.vx = 0;
      if (m.aiGoal === "wander") m.targetYaw += Math.PI * 0.75;
    }
    if (!tryMoveAxis(mob.x, mob.z + mob.vz)) {
      mob.vz = 0;
      if (m.aiGoal === "wander") m.targetYaw += Math.PI * 0.75;
    }
    const nextY = mob.y + mob.vy;
    if (mob.vy <= 0) {
      const checkY = Math.floor(nextY);
      const hw = m.width * 0.42;
      let highestFloor = -1e9;
      let floorBlockName = "minecraft:air";
      for (let cz = Math.floor(mob.z - hw); cz <= Math.floor(mob.z + hw); cz++) {
        for (let cx = Math.floor(mob.x - hw); cx <= Math.floor(mob.x + hw); cx++) {
          for (let cy = Math.floor(mob.y); cy >= Math.max(0, checkY); cy--) {
            if (!this.grid.inBounds(cx, cy, cz)) continue;
            const st = this.grid.get(cx, cy, cz);
            const colH = getEntityBlockCollisionHeight(st);
            if (colH <= 0) continue;
            const topY = cy + colH;
            if (topY <= mob.y + 0.12 && topY >= nextY - 0.01 && topY > highestFloor) {
              highestFloor = topY;
              floorBlockName = st.name;
            }
          }
        }
      }
      if (highestFloor > -1e8) {
        if (m.fallDistance > 3 && !spec.fallImmune && !mob.inWater) {
          if (floorBlockName === "minecraft:slime_block") {
            mob.vy = Math.min(0.95, Math.abs(mob.vy) * 0.8);
            m.fallDistance = 0;
            mob.y = highestFloor;
            mob.onGround = false;
          } else {
            let mult = 1;
            if (floorBlockName === "minecraft:hay_block" || floorBlockName === "minecraft:honey_block") mult = 0.2;
            else if (floorBlockName.endsWith("_bed")) mult = 0.5;
            const fallDmg = Math.ceil((m.fallDistance - 3) * mult);
            mob.y = highestFloor;
            mob.vy = 0;
            mob.onGround = true;
            m.fallDistance = 0;
            if (fallDmg > 0) this.damageMob(mob, fallDmg, false, cb);
          }
        } else {
          mob.y = highestFloor;
          mob.vy = 0;
          mob.onGround = true;
          m.fallDistance = 0;
        }
      } else {
        if (!mob.inWater && !mob.inLava) {
          m.fallDistance += Math.max(0, mob.y - nextY);
        }
        mob.y = nextY;
        mob.onGround = false;
      }
    } else {
      if (this.hasMobClearance(mob.x, nextY, mob.z, m.width, m.height)) {
        mob.y = nextY;
      } else {
        mob.vy = 0;
      }
      mob.onGround = false;
      m.fallDistance = 0;
    }
    if (mob.y < -4) {
      mob.removed = true;
      return;
    }
    const horizSpd = Math.hypot(mob.x - mob.prevX, mob.z - mob.prevZ);
    m.walkSpeed = horizSpd;
    m.walkPhase += horizSpd * 3.8;
  }
  tickItemEntity(tick, ent, entities, cb) {
    const it = ent.item;
    it.ageTicks++;
    if (it.pickupDelay > 0) it.pickupDelay--;
    if (it.ageTicks >= 6e3 || ent.y < -4) {
      ent.removed = true;
      return;
    }
    const bx = Math.floor(ent.x);
    const by = Math.floor(ent.y + 0.05);
    const bz = Math.floor(ent.z);
    const curSt = this.grid.inBounds(bx, by, bz) ? this.grid.get(bx, by, bz) : null;
    ent.inWater = Boolean(curSt && isWaterLike(curSt));
    ent.inLava = Boolean(curSt && curSt.name === "minecraft:lava");
    if ((ent.inLava || curSt?.name === "minecraft:fire" || curSt?.name === "minecraft:soul_fire") && !isFireproofItem(it.itemId)) {
      ent.removed = true;
      cb.spawnParticle({
        kind: "flame",
        x: ent.x,
        y: ent.y + 0.15,
        z: ent.z,
        vx: 0,
        vy: 0.05,
        vz: 0,
        age: 0,
        maxAge: 10,
        size: 0.14,
        r: 1,
        g: 0.5,
        b: 0.1
      });
      return;
    }
    if (curSt?.name === "minecraft:cactus") {
      ent.removed = true;
      return;
    }
    if (ent.inWater && curSt) {
      if (curSt.name === "minecraft:bubble_column") {
        ent.vy = curSt.properties.drag === "true" ? Math.max(-0.35, ent.vy - 0.08) : Math.min(0.45, ent.vy + 0.12);
        ent.vx *= 0.85;
        ent.vz *= 0.85;
      } else {
        const [fx2, fy2, fz2] = getFluidFlowVector(this.grid, bx, by, bz, "water");
        ent.vx = ent.vx * 0.9 + fx2 * 0.048;
        ent.vz = ent.vz * 0.9 + fz2 * 0.048;
        const waterTop = by + (getWaterLevel(curSt) === 0 ? 0.88 : Math.max(0.2, (8 - (getWaterLevel(curSt) & 7)) / 9));
        if (ent.y < waterTop - 0.15) ent.vy = Math.min(0.09, ent.vy + 0.02);
        else ent.vy = Math.max(-0.05, fy2 * 0.04);
      }
    } else {
      ent.vy = Math.max(-0.8, ent.vy - 0.04);
      if (ent.onGround && by > 0 && this.grid.inBounds(bx, by - 1, bz)) {
        const slip = getBlockSlipperiness(this.grid.getName(bx, by - 1, bz));
        ent.vx *= slip * 0.91;
        ent.vz *= slip * 0.91;
      } else {
        ent.vx *= 0.98;
        ent.vz *= 0.98;
      }
    }
    const nx = ent.x + ent.vx;
    const nz = ent.z + ent.vz;
    const nBx = Math.floor(nx);
    const nBz = Math.floor(nz);
    if (this.grid.inBounds(nBx, by, bz) && getEntityBlockCollisionHeight(this.grid.get(nBx, by, bz)) >= 0.85 && nBx !== bx) {
      ent.vx = 0;
    } else {
      ent.x = nx;
    }
    if (this.grid.inBounds(Math.floor(ent.x), by, nBz) && getEntityBlockCollisionHeight(this.grid.get(Math.floor(ent.x), by, nBz)) >= 0.85 && nBz !== bz) {
      ent.vz = 0;
    } else {
      ent.z = nz;
    }
    const ny = ent.y + ent.vy;
    const fx = Math.floor(ent.x);
    const fy = Math.floor(ny);
    const fz = Math.floor(ent.z);
    if (ent.vy <= 0 && this.grid.inBounds(fx, fy, fz)) {
      const colH = getEntityBlockCollisionHeight(this.grid.get(fx, fy, fz));
      if (colH > 0 && ny < fy + colH) {
        ent.y = fy + colH;
        ent.vy = 0;
        ent.onGround = true;
      } else {
        ent.y = ny;
        ent.onGround = false;
      }
    } else {
      ent.y = ny;
      ent.onGround = false;
    }
    if (tick % 10 === 0 && it.count < 64) {
      for (let j = 0; j < entities.length; j++) {
        const other = entities[j];
        if (other === ent || other.removed || other.kind !== "item" || !other.item) continue;
        if (other.item.itemId !== it.itemId || (other.item.customName ?? "") !== (it.customName ?? "")) continue;
        if (Math.hypot(other.x - ent.x, other.y - ent.y, other.z - ent.z) <= 0.75) {
          const take = Math.min(other.item.count, 64 - it.count);
          if (take > 0) {
            it.count += take;
            other.item.count -= take;
            if (other.item.count <= 0) other.removed = true;
          }
          if (it.count >= 64) break;
        }
      }
    }
  }
  /**
   * Random-tick Crop, Sugarcane, Bamboo, Cactus, Kelp, Melon/Pumpkin & Grass Spread simulation!
   */
  tickRandomGrowth(cb, boostFactor = 1) {
    const speed = this.randomTickSpeed * boostFactor;
    if (speed <= 0) return;
    const [sx, sy, sz] = this.grid.size;
    const attempts = Math.max(1, Math.min(180, Math.round(this.grid.volume / 4096 * speed)));
    for (let i = 0; i < attempts; i++) {
      const x = Math.floor(cb.rngNext() * sx);
      const y = Math.floor(cb.rngNext() * sy);
      const z = Math.floor(cb.rngNext() * sz);
      this.tryGrowAt(x, y, z, cb, false);
    }
  }
  /**
   * Forces immediate growth burst across crops/grass (used by Bone Meal & "Grow Crops" trigger button!).
   */
  bonemealAt(x, y, z, cb) {
    if (!this.grid.inBounds(x, y, z)) return false;
    return this.tryGrowAt(x, y, z, cb, true);
  }
  growAllCropsOnce(cb) {
    const coords = [];
    this.grid.forEachNonAir((x, y, z, st) => {
      if (st.name === "minecraft:sugar_cane" || st.name === "minecraft:bamboo" || st.name === "minecraft:cactus" || st.name === "minecraft:kelp" || st.name === "minecraft:wheat" || st.name === "minecraft:carrots" || st.name === "minecraft:potatoes" || st.name === "minecraft:beetroots" || st.name === "minecraft:melon_stem" || st.name === "minecraft:pumpkin_stem" || st.name === "minecraft:grass_block") {
        coords.push([x, y, z]);
      }
    });
    for (const [x, y, z] of coords) {
      this.tryGrowAt(x, y, z, cb, true);
    }
  }
  tryGrowAt(x, y, z, cb, forceGrow) {
    const st = this.grid.get(x, y, z);
    const n = st.name;
    if (n === "minecraft:sugar_cane") {
      if (forceGrow && cb.rngNext() > 0.99) return false;
      if (!this.grid.inBounds(x, y + 1, z) || !isAirName(this.grid.getName(x, y + 1, z))) return false;
      let height = 1;
      while (y - height >= 0 && this.grid.getName(x, y - height, z) === "minecraft:sugar_cane") height++;
      if (height >= 3) return false;
      const soilY = y - height;
      if (soilY >= 0) {
        const hasWater = HORIZONTAL_DIRS6.some((d) => {
          const [dx, , dz] = dirOffset(d);
          return this.grid.inBounds(x + dx, soilY, z + dz) && isWaterLike(this.grid.get(x + dx, soilY, z + dz));
        });
        if (!hasWater) return false;
      }
      const age = parseInt(st.properties.age ?? "0", 10) || 0;
      if (forceGrow || age >= 4) {
        this.grid.set(x, y, z, { name: n, properties: { age: "0" } });
        this.grid.set(x, y + 1, z, { name: n, properties: { age: "0" } });
        cb.markDirty(x, y + 1, z, true, false);
        return true;
      } else {
        this.grid.set(x, y, z, { name: n, properties: { age: String(age + 1) } });
        return false;
      }
    }
    if (n === "minecraft:bamboo") {
      if (!this.grid.inBounds(x, y + 1, z) || !isAirName(this.grid.getName(x, y + 1, z))) return false;
      let height = 1;
      while (y - height >= 0 && this.grid.getName(x, y - height, z) === "minecraft:bamboo") height++;
      if (height >= 12) return false;
      this.grid.set(x, y + 1, z, { name: "minecraft:bamboo", properties: { age: "1", leaves: height >= 2 ? "large" : "small", stage: "0" } });
      cb.markDirty(x, y + 1, z, true, false);
      return true;
    }
    if (n === "minecraft:cactus") {
      if (!this.grid.inBounds(x, y + 1, z) || !isAirName(this.grid.getName(x, y + 1, z))) return false;
      let height = 1;
      while (y - height >= 0 && this.grid.getName(x, y - height, z) === "minecraft:cactus") height++;
      if (height >= 3) return false;
      const blockedAbove = HORIZONTAL_DIRS6.some((d) => {
        const [dx, , dz] = dirOffset(d);
        return this.grid.inBounds(x + dx, y + 1, z + dz) && !isAirName(this.grid.getName(x + dx, y + 1, z + dz));
      });
      if (blockedAbove) {
        cb.spawnDroppedItem(
          [x + 0.5, y + 1.4, z + 0.5],
          [(cb.rngNext() - 0.5) * 0.16, 0.12, (cb.rngNext() - 0.5) * 0.16],
          "minecraft:cactus",
          1
        );
        return true;
      }
      this.grid.set(x, y + 1, z, { name: "minecraft:cactus", properties: { age: "0" } });
      cb.markDirty(x, y + 1, z, true, false);
      return true;
    }
    if (n === "minecraft:kelp") {
      if (this.grid.inBounds(x, y + 1, z) && this.grid.getName(x, y + 1, z) === "minecraft:water") {
        const age = parseInt(st.properties.age ?? "0", 10) || 0;
        if (age < 25) {
          this.grid.set(x, y, z, { name: "minecraft:kelp_plant", properties: {} });
          this.grid.set(x, y + 1, z, { name: "minecraft:kelp", properties: { age: String(age + 1) } });
          cb.markDirty(x, y, z, false, false);
          cb.markDirty(x, y + 1, z, false, false);
          return true;
        }
      }
      return false;
    }
    if (n === "minecraft:melon_stem" || n === "minecraft:pumpkin_stem") {
      const age = parseInt(st.properties.age ?? "0", 10) || 0;
      if (age < 7) {
        this.grid.set(x, y, z, { name: n, properties: { age: String(forceGrow ? 7 : age + 1) } });
        cb.markDirty(x, y, z, false, false);
        return true;
      }
      const fruit = n === "minecraft:melon_stem" ? "minecraft:melon" : "minecraft:pumpkin";
      const attached = n === "minecraft:melon_stem" ? "minecraft:attached_melon_stem" : "minecraft:attached_pumpkin_stem";
      const dir = HORIZONTAL_DIRS6[Math.floor(cb.rngNext() * 4)];
      const [dx, , dz] = dirOffset(dir);
      const fx = x + dx;
      const fz = z + dz;
      if (this.grid.inBounds(fx, y, fz) && isAirName(this.grid.getName(fx, y, fz)) && y > 0 && ["minecraft:dirt", "minecraft:grass_block", "minecraft:farmland", "minecraft:mud", "minecraft:moss_block"].includes(
        this.grid.getName(fx, y - 1, fz)
      )) {
        this.grid.set(fx, y, fz, { name: fruit, properties: {} });
        this.grid.set(x, y, z, { name: attached, properties: { facing: dir } });
        cb.markDirty(fx, y, fz, true, false);
        cb.markDirty(x, y, z, false, false);
        return true;
      }
      return false;
    }
    if (n === "minecraft:wheat" || n === "minecraft:carrots" || n === "minecraft:potatoes" || n === "minecraft:beetroots") {
      const maxAge = n === "minecraft:beetroots" ? 3 : 7;
      const age = parseInt(st.properties.age ?? "0", 10) || 0;
      if (age < maxAge) {
        this.grid.set(x, y, z, { name: n, properties: { age: String(Math.min(maxAge, age + (forceGrow ? 2 : 1))) } });
        cb.markDirty(x, y, z, false, false);
        return true;
      }
      return false;
    }
    if (n === "minecraft:grass_block") {
      for (let k = 0; k < (forceGrow ? 4 : 2); k++) {
        const dx = Math.floor(cb.rngNext() * 3) - 1;
        const dy = Math.floor(cb.rngNext() * 4) - 2;
        const dz = Math.floor(cb.rngNext() * 3) - 1;
        const tx = x + dx;
        const ty = y + dy;
        const tz = z + dz;
        if (!this.grid.inBounds(tx, ty, tz)) continue;
        if (this.grid.getName(tx, ty, tz) !== "minecraft:dirt") continue;
        const above = this.grid.inBounds(tx, ty + 1, tz) ? this.grid.get(tx, ty + 1, tz) : null;
        if (!above || !isFullSolidCube(above) || above.name.includes("glass")) {
          this.grid.set(tx, ty, tz, { name: "minecraft:grass_block", properties: { snowy: "false" } });
          cb.markDirty(tx, ty, tz, false, false);
          return true;
        }
      }
    }
    return false;
  }
};

// src/core/sim/simulation-engine.ts
function facingToYaw(facing) {
  switch (facing) {
    case "north":
      return Math.PI;
    case "east":
      return Math.PI * 0.5;
    case "west":
      return -Math.PI * 0.5;
    case "south":
    default:
      return 0;
  }
}
function createMulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
var SimulationEngine = class {
  baseGrid;
  grid;
  registry;
  config;
  containers;
  fluids;
  redstone;
  railEntities;
  entities = [];
  particles = [];
  tick = 0;
  totalMobsSpawned = 0;
  totalMobsKilled = 0;
  totalItemsDropped = 0;
  totalXpCollected = 0;
  nextEntityId = 1;
  nextParticleId = 1;
  rng;
  constructor(baseGrid, registry, opts) {
    this.baseGrid = baseGrid;
    this.grid = baseGrid.clone();
    this.registry = registry;
    this.rng = createMulberry32(opts?.seed ?? 133742);
    this.config = opts?.config ? structuredClone(opts.config) : {
      enabled: true,
      autoStart: false,
      tickRate: 20,
      randomTickSpeed: 30,
      mobGriefing: true,
      dayTime: 6e3,
      dimension: "overworld",
      maxEntities: 120,
      spawners: [],
      entities: [],
      triggers: []
    };
    this.containers = new ContainerSimulator(this.grid);
    this.fluids = new FluidSimulator(this.grid, this.config.dimension);
    this.redstone = new RedstoneSimulator(this.grid, this.registry, this.containers);
    this.railEntities = new RailAndEntitySimulator(this.grid, {
      maxEntities: this.config.maxEntities,
      randomTickSpeed: this.config.randomTickSpeed,
      mobGriefing: this.config.mobGriefing
    });
    for (const ent of this.config.entities) {
      this.spawnEntity(ent);
    }
  }
  createCallbacks(dirtyMap, flags) {
    const markDirty = (x, y, z, geom = false, light = false) => {
      if (!this.grid.inBounds(x, y, z)) return;
      dirtyMap.set(this.grid.index(x, y, z), [x, y, z]);
      if (geom) flags.geom = true;
      if (light) flags.light = true;
    };
    const spawnDroppedItem = (pos, vel, itemId, count, customName) => {
      if (count <= 0) return;
      const norm = itemId.startsWith("minecraft:") ? itemId : `minecraft:${itemId}`;
      this.totalItemsDropped += count;
      this.entities.push({
        id: `ent_${this.nextEntityId++}`,
        kind: "item",
        x: pos[0],
        y: pos[1],
        z: pos[2],
        prevX: pos[0],
        prevY: pos[1],
        prevZ: pos[2],
        vx: vel[0],
        vy: vel[1],
        vz: vel[2],
        yaw: this.rng() * Math.PI * 2,
        prevYaw: 0,
        pitch: 0,
        onGround: false,
        inWater: false,
        inLava: false,
        removed: false,
        item: {
          itemId: norm,
          count,
          ...customName ? { customName } : {},
          ageTicks: 0,
          pickupDelay: 5,
          bobPhase: this.rng() * Math.PI * 2
        }
      });
    };
    const spawnParticle = (p) => {
      if (this.particles.length >= 420) this.particles.shift();
      this.particles.push({ ...p, id: this.nextParticleId++ });
    };
    const spawnMob = (mobType, pos, opts) => {
      return this.spawnEntity({
        type: mobType,
        pos,
        baby: opts?.baby,
        woolColor: opts?.woolColor,
        slimeSize: opts?.slimeSize,
        sheared: opts?.sheared,
        sitting: opts?.sitting,
        nameTag: opts?.nameTag,
        facing: opts?.facing
      });
    };
    const railCb = {
      markDirty,
      spawnDroppedItem,
      spawnMob,
      spawnParticle,
      onMobKilled: (_mob, xp) => {
        this.totalMobsKilled++;
        this.totalXpCollected += xp;
      },
      rngNext: this.rng
    };
    const redstoneCb = {
      markDirty,
      notifyFluid: (x, y, z) => this.fluids.notifyBlockChanged(x, y, z),
      spawnDroppedItem,
      spawnParticle,
      spawnEntityFromDispenser: (kind, pos, vel) => {
        if (kind === "baby_chicken") {
          this.spawnEntity({ type: "chicken", pos, velocity: vel, baby: true });
        } else if (kind === "minecart" || kind === "hopper_minecart" || kind === "chest_minecart" || kind === "tnt_minecart") {
          this.spawnEntity({ type: kind, pos, velocity: vel });
        }
      },
      bonemealBlock: (x, y, z) => this.railEntities.bonemealAt(x, y, z, railCb),
      shearSheepAt: (x, y, z) => {
        for (const e of this.entities) {
          if (e.removed || e.kind !== "mob" || e.mob?.mobType !== "sheep" || e.mob.sheared || e.mob.baby) continue;
          if (Math.hypot(e.x - (x + 0.5), e.y - y, e.z - (z + 0.5)) <= 1.6) {
            e.mob.sheared = true;
            const wool = `minecraft:${e.mob.woolColor ?? "white"}_wool`;
            const count = 1 + Math.floor(this.rng() * 3);
            spawnDroppedItem(
              [e.x, e.y + 0.6, e.z],
              [(this.rng() - 0.5) * 0.14, 0.18, (this.rng() - 0.5) * 0.14],
              wool,
              count
            );
            return true;
          }
        }
        return false;
      },
      primeTntAt: (x, y, z) => {
        this.entities.push({
          id: `ent_${this.nextEntityId++}`,
          kind: "tnt",
          x: x + 0.5,
          y: y + 0.1,
          z: z + 0.5,
          prevX: x + 0.5,
          prevY: y + 0.1,
          prevZ: z + 0.5,
          vx: 0,
          vy: 0.2,
          vz: 0,
          yaw: 0,
          prevYaw: 0,
          pitch: 0,
          onGround: false,
          inWater: false,
          inLava: false,
          removed: false,
          tntFuse: 80
        });
      },
      addMovingPistonEntity: (from, to, dir, movedState, extending, isHead, sticky) => {
        this.entities.push({
          id: `mp_${this.nextEntityId++}`,
          kind: "moving_piston",
          x: from[0],
          y: from[1],
          z: from[2],
          prevX: from[0],
          prevY: from[1],
          prevZ: from[2],
          vx: 0,
          vy: 0,
          vz: 0,
          yaw: 0,
          prevYaw: 0,
          pitch: 0,
          onGround: false,
          inWater: false,
          inLava: false,
          removed: false,
          movingPiston: {
            movedState,
            fromPos: from,
            toPos: to,
            dir,
            progress: 0,
            prevProgress: 0,
            extending,
            isHead,
            sticky
          }
        });
      },
      clearMovingPistonsFor: (pistonPos) => {
        for (const e of this.entities) {
          if (e.kind === "moving_piston" && e.movingPiston) {
            if (e.movingPiston.progress >= 0.99 || e.movingPiston.fromPos[0] === pistonPos[0] && e.movingPiston.fromPos[1] === pistonPos[1] && e.movingPiston.fromPos[2] === pistonPos[2]) {
              e.removed = true;
            }
          }
        }
      }
    };
    return { markDirty, spawnDroppedItem, spawnParticle, railCb, redstoneCb };
  }
  /**
   * Spawns a mob, minecart (optionally carrying a mob!), or dropped item into the simulation.
   */
  spawnEntity(req) {
    const [x, y, z] = req.pos;
    const vx = req.velocity?.[0] ?? 0;
    const vy = req.velocity?.[1] ?? 0;
    const vz = req.velocity?.[2] ?? 0;
    const yaw = facingToYaw(req.facing);
    if (req.type === "item") {
      const id = `ent_${this.nextEntityId++}`;
      const norm = (req.item ?? "minecraft:cobblestone").startsWith("minecraft:") ? req.item ?? "minecraft:cobblestone" : `minecraft:${req.item}`;
      const ent2 = {
        id,
        kind: "item",
        x,
        y,
        z,
        prevX: x,
        prevY: y,
        prevZ: z,
        vx,
        vy,
        vz,
        yaw,
        prevYaw: yaw,
        pitch: 0,
        onGround: false,
        inWater: false,
        inLava: false,
        removed: false,
        item: {
          itemId: norm,
          count: req.count ?? 1,
          ageTicks: 0,
          pickupDelay: 0,
          bobPhase: this.rng() * Math.PI * 2
        }
      };
      this.entities.push(ent2);
      return ent2;
    }
    if (req.type === "minecart" || req.type === "hopper_minecart" || req.type === "chest_minecart" || req.type === "tnt_minecart") {
      let cx = x;
      let cy = y;
      let cz = z;
      const bx = Math.floor(x);
      const by = Math.floor(y);
      const bz = Math.floor(z);
      let railShape = "off_rail";
      if (this.grid.inBounds(bx, by, bz) && isRailBlockName(this.grid.getName(bx, by, bz))) {
        cx = bx + 0.5;
        cy = by + 0.0625;
        cz = bz + 0.5;
        railShape = this.grid.get(bx, by, bz).properties.shape || "north_south";
      }
      const ent2 = {
        id: `cart_${this.nextEntityId++}`,
        kind: "minecart",
        x: cx,
        y: cy,
        z: cz,
        prevX: cx,
        prevY: cy,
        prevZ: cz,
        vx,
        vy,
        vz,
        yaw,
        prevYaw: yaw,
        pitch: 0,
        onGround: true,
        inWater: false,
        inLava: false,
        removed: false,
        minecart: {
          variant: req.type,
          railPitch: 0,
          railShape,
          passengerId: null,
          hopperEnabled: true,
          items: req.items ? req.items.map((it) => ({ ...it })) : []
        }
      };
      this.entities.push(ent2);
      return ent2;
    }
    const mobType = req.type;
    const spec = MOB_CATALOG[mobType];
    if (!spec) return null;
    const baby = Boolean(req.baby);
    const slimeSize = mobType === "slime" ? req.slimeSize ?? 2 : void 0;
    const width = mobType === "slime" ? (slimeSize ?? 2) * 0.51 : baby ? spec.babyWidth : spec.width;
    const height = mobType === "slime" ? (slimeSize ?? 2) * 0.51 : baby ? spec.babyHeight : spec.height;
    const maxHp = mobType === "slime" ? slimeSize === 4 ? 16 : slimeSize === 2 ? 4 : 1 : spec.maxHp;
    let cartId = null;
    if (req.inMinecart) {
      const cart = this.spawnEntity({ type: "minecart", pos: [x, y, z], facing: req.facing, velocity: req.velocity });
      if (cart) cartId = cart.id;
    }
    const ent = {
      id: `mob_${this.nextEntityId++}`,
      kind: "mob",
      x,
      y: cartId ? y + 0.16 : y,
      z,
      prevX: x,
      prevY: cartId ? y + 0.16 : y,
      prevZ: z,
      vx,
      vy,
      vz,
      yaw,
      prevYaw: yaw,
      pitch: 0,
      onGround: false,
      inWater: false,
      inLava: false,
      removed: false,
      mob: {
        mobType,
        hp: maxHp,
        maxHp,
        width,
        height,
        baby,
        hurtTicks: 0,
        deathTicks: 0,
        fireTicks: 0,
        airTicks: 300,
        fallDistance: 0,
        walkPhase: 0,
        walkSpeed: 0,
        aiTimer: 15,
        aiGoal: cartId ? "riding" : "idle",
        targetYaw: yaw,
        woolColor: mobType === "sheep" ? req.woolColor ?? "white" : void 0,
        sheared: req.sheared ?? false,
        sitting: req.sitting ?? false,
        slimeSize,
        eggTimer: mobType === "chicken" ? 180 : void 0,
        nameTag: req.nameTag,
        mountCooldown: 0,
        ridingEntityId: cartId
      }
    };
    this.entities.push(ent);
    this.totalMobsSpawned++;
    if (cartId) {
      const cart = this.entities.find((e) => e.id === cartId);
      if (cart?.minecart) cart.minecart.passengerId = ent.id;
    }
    return ent;
  }
  /**
   * Advances the entire Minecraft world simulation by 1 game tick (1/20 s)!
   */
  stepTick() {
    this.tick++;
    const dirtyMap = /* @__PURE__ */ new Map();
    const flags = { geom: false, light: false };
    const { markDirty, spawnDroppedItem, spawnParticle, railCb, redstoneCb } = this.createCallbacks(
      dirtyMap,
      flags
    );
    this.fluids.tickFluids(this.tick, markDirty, (wx, wy, wz, washedState) => {
      const drop = getDroppedLootForDestroyedBlock(washedState);
      if (drop && drop.count > 0) {
        spawnDroppedItem([wx + 0.5, wy + 0.3, wz + 0.5], [0, 0.1, 0], drop.item, drop.count);
      }
    });
    this.redstone.tickRedstone(this.tick, this.config.dayTime, this.entities, redstoneCb);
    this.containers.tickContainers(
      this.tick,
      this.entities,
      (x, y, z) => this.redstone.isMechanismPowered(x, y, z),
      markDirty
    );
    this.railEntities.tickSpawners(this.tick, this.config.spawners, this.entities, railCb);
    this.railEntities.tickEntities(this.tick, this.entities, railCb);
    this.railEntities.tickRandomGrowth(railCb);
    if (this.tick % 4 === 0) {
      this.grid.forEachNonAir((x, y, z, st) => {
        if (st.name === "minecraft:bubble_column" && (x * 19 + y * 7 + z * 13 + this.tick & 7) === 0) {
          const isDown = st.properties.drag === "true";
          spawnParticle({
            kind: isDown ? "bubble_down" : "bubble_up",
            x: x + 0.25 + this.rng() * 0.5,
            y: y + (isDown ? 0.85 : 0.15),
            z: z + 0.25 + this.rng() * 0.5,
            vx: 0,
            vy: isDown ? -0.09 : 0.11,
            vz: 0,
            age: 0,
            maxAge: 14,
            size: 0.14,
            r: 0.72,
            g: 0.94,
            b: 1
          });
        }
      });
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age++;
      p.x += p.vx;
      p.y += p.vy;
      p.z += p.vz;
      if (p.age >= p.maxAge) this.particles.splice(i, 1);
    }
    return {
      tick: this.tick,
      dirtyVoxels: Array.from(dirtyMap.values()),
      geometryChanged: flags.geom,
      lightChanged: flags.light,
      hasEntityMotion: this.entities.length > 0 || this.particles.length > 0
    };
  }
  /**
   * Steps N ticks synchronously (useful for CLI `mcbuild sim` and unit tests!).
   */
  stepTicks(count) {
    const allDirty = /* @__PURE__ */ new Map();
    let geom = false;
    let light = false;
    let motion = false;
    for (let i = 0; i < count; i++) {
      const d = this.stepTick();
      for (const pos of d.dirtyVoxels) {
        allDirty.set(this.grid.index(pos[0], pos[1], pos[2]), pos);
      }
      if (d.geometryChanged) geom = true;
      if (d.lightChanged) light = true;
      if (d.hasEntityMotion) motion = true;
    }
    return {
      tick: this.tick,
      dirtyVoxels: Array.from(allDirty.values()),
      geometryChanged: geom,
      lightChanged: light,
      hasEntityMotion: motion
    };
  }
  /**
   * Handles live player-style click interaction on a voxel (toggle lever, push button, cycle repeater, etc.).
   */
  interactBlock(pos) {
    const dirtyMap = /* @__PURE__ */ new Map();
    const flags = { geom: false, light: false };
    const { redstoneCb } = this.createCallbacks(dirtyMap, flags);
    this.redstone.interactBlock(this.tick, pos, redstoneCb);
    return {
      tick: this.tick,
      dirtyVoxels: Array.from(dirtyMap.values()),
      geometryChanged: flags.geom,
      lightChanged: flags.light,
      hasEntityMotion: this.entities.length > 0
    };
  }
  /**
   * Executes a blueprint-defined simulation trigger (pulse button, toggle lever, inject items, trigger spawner, grow crops).
   */
  runTrigger(triggerId) {
    const tr = this.config.triggers.find((t) => t.id === triggerId);
    const dirtyMap = /* @__PURE__ */ new Map();
    const flags = { geom: false, light: false };
    if (!tr) {
      return { tick: this.tick, dirtyVoxels: [], geometryChanged: false, lightChanged: false, hasEntityMotion: false };
    }
    const { railCb, redstoneCb } = this.createCallbacks(dirtyMap, flags);
    if ((tr.action === "pulse_button" || tr.action === "toggle_lever") && tr.pos) {
      this.redstone.interactBlock(this.tick, tr.pos, redstoneCb);
    } else if (tr.action === "inject_items" && tr.pos && tr.items) {
      for (const it of tr.items) {
        this.containers.insertIntoBlock(
          tr.pos[0],
          tr.pos[1],
          tr.pos[2],
          it.id,
          it.count,
          it.customName,
          void 0,
          this.tick,
          false
        );
      }
    } else if (tr.action === "trigger_spawner") {
      this.railEntities.tickSpawners(this.tick, this.config.spawners, this.entities, railCb, tr.spawnerId);
    } else if (tr.action === "grow_crops") {
      this.railEntities.growAllCropsOnce(railCb);
    }
    return {
      tick: this.tick,
      dirtyVoxels: Array.from(dirtyMap.values()),
      geometryChanged: flags.geom,
      lightChanged: flags.light,
      hasEntityMotion: this.entities.length > 0
    };
  }
  toggleSpawner(spawnerId, enabled) {
    const sp = this.config.spawners.find((s) => s.id === spawnerId);
    if (sp) sp.enabled = enabled;
  }
  triggerSpawnerNow(spawnerId) {
    const dirtyMap = /* @__PURE__ */ new Map();
    const flags = { geom: false, light: false };
    const { railCb } = this.createCallbacks(dirtyMap, flags);
    this.railEntities.tickSpawners(this.tick, this.config.spawners, this.entities, railCb, spawnerId);
    return {
      tick: this.tick,
      dirtyVoxels: Array.from(dirtyMap.values()),
      geometryChanged: flags.geom,
      lightChanged: flags.light,
      hasEntityMotion: this.entities.length > 0
    };
  }
  inspectBlock(pos) {
    const [x, y, z] = pos;
    if (!this.grid.inBounds(x, y, z)) return null;
    const state = this.grid.get(x, y, z);
    const n = state.name;
    const strongPower = this.redstone.getStrongPower(x, y, z);
    const weakPower = this.redstone.getWeakPower(x, y, z);
    const redstonePower = this.redstone.getRedstonePowerAt(x, y, z);
    let isInteractable = false;
    let interactHint;
    if (n === "minecraft:lever") {
      isInteractable = true;
      interactHint = "Click to flip lever";
    } else if (n.endsWith("_button")) {
      isInteractable = true;
      interactHint = "Click to press button";
    } else if (n === "minecraft:repeater") {
      isInteractable = true;
      interactHint = "Click to cycle delay (1-4t)";
    } else if (n === "minecraft:comparator") {
      isInteractable = true;
      interactHint = "Click to toggle Compare / Subtract";
    } else if (n.endsWith("_trapdoor") || n.endsWith("_fence_gate") || n.endsWith("_door") && n !== "minecraft:iron_door") {
      isInteractable = true;
      interactHint = "Click to open / close";
    } else if (n === "minecraft:target") {
      isInteractable = true;
      interactHint = "Click to pulse target block";
    } else if (n === "minecraft:copper_bulb" || n.endsWith("_copper_bulb")) {
      isInteractable = true;
      interactHint = "Click to toggle bulb";
    }
    const locked = n === "minecraft:hopper" ? this.redstone.isMechanismPowered(x, y, z) : void 0;
    const container = isContainerBlock(n) ? this.containers.inspectContainer(x, y, z, locked) : void 0;
    return {
      pos: [x, y, z],
      state,
      redstonePower,
      strongPower,
      weakPower,
      isInteractable,
      interactHint,
      container
    };
  }
  inspectEntity(entityId) {
    const e = this.entities.find((ent) => ent.id === entityId && !ent.removed);
    if (!e) return null;
    if (e.kind === "mob" && e.mob) {
      const spec = MOB_CATALOG[e.mob.mobType];
      return {
        id: e.id,
        kind: e.kind,
        label: e.mob.nameTag ? `${e.mob.nameTag} (${spec.label})` : `${e.mob.baby ? "Baby " : ""}${spec.label}`,
        pos: [Number(e.x.toFixed(2)), Number(e.y.toFixed(2)), Number(e.z.toFixed(2))],
        velocity: [Number(e.vx.toFixed(2)), Number(e.vy.toFixed(2)), Number(e.vz.toFixed(2))],
        mob: {
          mobType: e.mob.mobType,
          hp: Math.ceil(e.mob.hp),
          maxHp: e.mob.maxHp,
          baby: e.mob.baby,
          aiGoal: e.mob.aiGoal,
          onFire: e.mob.fireTicks > 0,
          inWater: e.inWater,
          riding: Boolean(e.mob.ridingEntityId),
          woolColor: e.mob.woolColor,
          sheared: e.mob.sheared,
          nameTag: e.mob.nameTag
        }
      };
    }
    if (e.kind === "minecart" && e.minecart) {
      const mc = e.minecart;
      const totalSlots = mc.variant === "chest_minecart" ? 27 : mc.variant === "hopper_minecart" ? 5 : 0;
      const speedBps = Number((Math.hypot(e.vx, e.vz) * 20).toFixed(1));
      return {
        id: e.id,
        kind: e.kind,
        label: mc.variant.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
        pos: [Number(e.x.toFixed(2)), Number(e.y.toFixed(2)), Number(e.z.toFixed(2))],
        velocity: [Number(e.vx.toFixed(2)), Number(e.vy.toFixed(2)), Number(e.vz.toFixed(2))],
        minecart: {
          variant: mc.variant,
          railShape: mc.railShape,
          railPitchDeg: Math.round(mc.railPitch * 180 / Math.PI),
          speedBps,
          hasPassenger: Boolean(mc.passengerId),
          hopperEnabled: mc.hopperEnabled,
          totalSlots,
          items: mc.items.map((it) => ({
            slot: it.slot,
            id: it.id,
            count: it.count,
            ...it.customName ? { customName: it.customName } : {}
          }))
        }
      };
    }
    if (e.kind === "item" && e.item) {
      return {
        id: e.id,
        kind: e.kind,
        label: `${e.item.itemId.replace(/^minecraft:/, "")} \xD7${e.item.count}`,
        pos: [Number(e.x.toFixed(2)), Number(e.y.toFixed(2)), Number(e.z.toFixed(2))],
        velocity: [Number(e.vx.toFixed(2)), Number(e.vy.toFixed(2)), Number(e.vz.toFixed(2))],
        item: {
          itemId: e.item.itemId,
          count: e.item.count,
          customName: e.item.customName,
          ageTicks: e.item.ageTicks
        }
      };
    }
    return {
      id: e.id,
      kind: e.kind,
      label: e.kind,
      pos: [Number(e.x.toFixed(2)), Number(e.y.toFixed(2)), Number(e.z.toFixed(2))],
      velocity: [Number(e.vx.toFixed(2)), Number(e.vy.toFixed(2)), Number(e.vz.toFixed(2))]
    };
  }
  getStats() {
    let mobCount = 0;
    let minecartCount = 0;
    let itemEntityCount = 0;
    for (let i = 0; i < this.entities.length; i++) {
      const e = this.entities[i];
      if (e.removed) continue;
      if (e.kind === "mob") mobCount++;
      else if (e.kind === "minecart") minecartCount++;
      else if (e.kind === "item") itemEntityCount++;
    }
    return {
      tick: this.tick,
      elapsedSec: Number((this.tick / 20).toFixed(1)),
      mobCount,
      minecartCount,
      itemEntityCount,
      totalMobsSpawned: this.totalMobsSpawned,
      totalMobsKilled: this.totalMobsKilled,
      totalItemsDropped: this.totalItemsDropped,
      totalItemsCollected: this.containers.totalItemsCollected,
      totalXpCollected: this.totalXpCollected,
      collectedLoot: this.containers.getLootSummary(this.tick),
      spawners: this.config.spawners.map((s) => ({
        id: s.id,
        type: s.type,
        mobLabel: Array.isArray(s.mob) ? s.mob.join(", ") : s.mob,
        enabled: s.enabled,
        intervalTicks: s.intervalTicks,
        totalSpawned: this.railEntities.getSpawnerTotal(s.id)
      }))
    };
  }
};

// src/cli/index.ts
var THIS_FILE = fileURLToPath(import.meta.url);
function resolveEngineRoot() {
  const here = dirname(THIS_FILE);
  const candidates = [
    resolve(here, ".."),
    // Bundled at <root>/scripts/mcbuild.mjs
    resolve(here, "..", ".."),
    // Source at <root>/src/cli/index.ts
    process.cwd()
  ];
  for (const cand of candidates) {
    if (existsSync(join(cand, "dist", "mcmeta", "blocks.json")) || existsSync(join(cand, "public", "mcmeta", "blocks.json"))) {
      return cand;
    }
  }
  throw new Error(
    `Could not locate MCBuild assets (blocks.json) relative to ${THIS_FILE} or ${process.cwd()}`
  );
}
function resolveBlocksJsonPath(engineRoot) {
  const distPath = join(engineRoot, "dist", "mcmeta", "blocks.json");
  if (existsSync(distPath)) return distPath;
  const publicPath = join(engineRoot, "public", "mcmeta", "blocks.json");
  if (existsSync(publicPath)) return publicPath;
  throw new Error(`Missing blocks.json in ${engineRoot}`);
}
function loadRegistry(engineRoot) {
  const blocksPath = resolveBlocksJsonPath(engineRoot);
  const raw = JSON.parse(readFileSync(blocksPath, "utf8"));
  return new BlockRegistry(raw);
}
function runAllLinters(grid, registry, blueprint, zones) {
  return [
    ...lintPhysics(grid, registry),
    ...lintRedstone(grid, registry),
    ...lintSpatialIssues(grid, registry, blueprint, zones)
  ];
}
function printHelp() {
  console.log(`MCBuild CLI \u2014 AI Minecraft Blueprint Compiler, 3D Viewer & Exporter

Usage:
  mcbuild check <file.mcbuild.json|.mcassembly.json> [--no-render] [--no-launcher] [--png out.png] [--split] [--interiors|--no-interiors] [--out-dir <dir>] [--wireframe] [--focus id|x0,y0,z0,x1,y1,z1]
  mcbuild room-map <file.mcbuild.json> [--zone <id>] [--json]
  mcbuild sim <file.mcbuild.json> [--ticks 200] [--trigger <id>] [--inspect x,y,z] [--json]
  mcbuild render <file.mcbuild.json|.mcassembly.json> [-o out.png] [--views ...] [--split] [--out-dir <dir>] [--wireframe] [--focus id|x0,y0,z0,x1,y1,z1] [--no-markers]
  mcbuild snap <file.mcbuild.json|.mcassembly.json|.litematic|.schem|.nbt> [--all-rooms] [--corners] [--all-stairs] [--all-floors] [--zone <id>] [--shot "..."] [--shots-file <json>] [--size WxH] [--out-dir <dir>] [--no-markers]
  mcbuild inspect <file.mcbuild.json|.mcassembly.json> [--summary] [--slice-y 0,2,5] [--slice-z N] [--elevation]
  mcbuild validate <file.mcbuild.json|.mcassembly.json>
  mcbuild materials <file.mcbuild.json|.mcassembly.json|.litematic|.schem|.nbt> [--json]
  mcbuild import <file.litematic|.schem|.nbt> [-o out.mcbuild.json]
  mcbuild init-assembly <project-dir> [--size 320x120x320] [--name "Grand Citadel"]
  mcbuild blocks <search-query>
  mcbuild export <file.mcbuild.json|.mcassembly.json> -o <out.litematic|out.schem|out.nbt> [--mc-version 1.21.4]
  mcbuild view [file.mcbuild.json|.mcassembly.json|.litematic|.schem|.nbt] [--port 4173] [--no-open]
  mcbuild launcher <file.mcbuild.json|.mcassembly.json|.litematic|.schem|.nbt> [-o view_<name>.html]
`);
}
function stripSlug(filePath) {
  return basename(filePath).replace(/\.mcbuild\.json$/i, "").replace(/\.mcassembly\.json$/i, "").replace(/\.(json|litematic|schem|nbt)$/i, "");
}
function safeResolveUnderDir(baseDir, relPath) {
  const absBase = resolve(baseDir);
  const absTarget = resolve(absBase, relPath);
  if (absTarget !== absBase && !absTarget.startsWith(absBase + sep)) {
    throw new Error(`Module path escapes assembly folder: ${relPath}`);
  }
  return absTarget;
}
function loadAndCompileAssembly(absAssemblyPath, registry) {
  const baseDir = dirname(absAssemblyPath);
  const raw = JSON.parse(readFileSync(absAssemblyPath, "utf8"));
  const assembly = parseAssemblyBlueprint(raw);
  return compileAssembly(assembly, registry, (relPath) => {
    const absMod = safeResolveUnderDir(baseDir, relPath);
    if (!existsSync(absMod)) {
      throw new Error(`Missing assembly module file: ${absMod}`);
    }
    return JSON.parse(readFileSync(absMod, "utf8"));
  });
}
function renderAssemblySummaryText(compiled) {
  const lines = [];
  const { assembly, stats, moduleReports, issues } = compiled;
  lines.push(`=== Assembly Summary: ${assembly.meta.name} (${assembly.meta.mode}) ===`);
  lines.push(
    `World Size: ${stats.size.join("x")} | Active 16^3 Chunks: ${stats.activeChunks} | Non-air blocks: ${stats.nonAirBlocks} | Placements: ${stats.placementCount}`
  );
  lines.push(`Diagnostics: ${stats.errorCount} error(s), ${stats.warningCount} warning(s)`);
  lines.push("Modules:");
  for (const m of moduleReports) {
    lines.push(
      `  - ${m.module} (${m.size.join("x")}, x${m.instanceCount}): blocks=${m.nonAirBlocks}, reachable=${m.reachableTiles}, leaks=${m.skyLeakCount}, dark=${m.darkClustersCount}, err=${m.errorCount}, warn=${m.warningCount}`
    );
  }
  lines.push("Top Materials:");
  for (const m of stats.materials.slice(0, 12)) {
    lines.push(`  - ${m.block.replace(/^minecraft:/, "")}: ${m.count}`);
  }
  if (stats.materials.length > 12) {
    lines.push(`  ... +${stats.materials.length - 12} more material(s)`);
  }
  if (issues.length > 0) {
    lines.push("Issues:");
    for (const iss of issues.slice(0, 20)) {
      lines.push(`  [${iss.severity.toUpperCase()}] ${iss.code} @ [${iss.pos.join(",")}]: ${iss.message}`);
    }
    if (issues.length > 20) {
      lines.push(`  ... +${issues.length - 20} more issue(s)`);
    }
  }
  return lines.join("\n");
}
function resolveAssemblyFocusBounds(compiled, focusArg) {
  const pl = compiled.placements.find((p) => p.id === focusArg);
  if (pl) {
    const pad = 2;
    return {
      from: [
        Math.max(0, pl.from[0] - pad),
        Math.max(0, pl.from[1]),
        Math.max(0, pl.from[2] - pad)
      ],
      to: [
        Math.min(compiled.world.size[0] - 1, pl.to[0] + pad),
        Math.min(compiled.world.size[1] - 1, pl.to[1] + pad),
        Math.min(compiled.world.size[2] - 1, pl.to[2] + pad)
      ],
      label: `FOCUS: ${pl.id} (${pl.module})`
    };
  }
  const nums = focusArg.split(",").map((s) => parseInt(s.trim(), 10));
  if (nums.length === 6 && nums.every((n) => !Number.isNaN(n))) {
    return {
      from: [nums[0], nums[1], nums[2]],
      to: [nums[3], nums[4], nums[5]],
      label: `FOCUS: [${nums.slice(0, 3).join(",")}]..[${nums.slice(3, 6).join(",")}]`
    };
  }
  throw new Error(
    `Invalid --focus target "${focusArg}". Use a placement ID (${compiled.placements.map((p) => p.id).slice(0, 8).join(", ")}) or x0,y0,z0,x1,y1,z1.`
  );
}
function collectResolvedConnectionLines(compiled) {
  const byId = new Map(compiled.placements.map((p) => [p.id, p]));
  const lines = [];
  for (const c of compiled.assembly.connections) {
    const resolveRef = (ref) => {
      const dot = ref.lastIndexOf(".");
      if (dot <= 0) return null;
      const pl = byId.get(ref.slice(0, dot));
      const sk = pl?.sockets.find((s) => s.id === ref.slice(dot + 1));
      return sk?.worldPos ?? null;
    };
    const pA = resolveRef(c.from);
    const pB = resolveRef(c.to);
    if (pA && pB) lines.push({ fromPos: pA, toPos: pB });
  }
  return lines;
}
function getAllArgValues(args, flag) {
  const out = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === flag && i + 1 < args.length) {
      out.push(args[i + 1]);
      i++;
    } else if (args[i].startsWith(`${flag}=`)) {
      out.push(args[i].slice(flag.length + 1));
    }
  }
  return out;
}
function resolveSafeSubpath(baseDir, relPath) {
  const resolvedBase = resolve(baseDir);
  const candidate = resolve(resolvedBase, relPath);
  if (candidate !== resolvedBase && !candidate.startsWith(resolvedBase + sep)) {
    throw new Error(`Path escapes project directory: "${relPath}"`);
  }
  return candidate;
}
function loadAndCompileBlueprintWithAreas(absBuild, registry, skipLinters = false) {
  const bp = parseBuildBlueprint(JSON.parse(readFileSync(absBuild, "utf8")));
  const baseDir = dirname(absBuild);
  return compileBlueprintWithAreasSync(
    bp,
    registry,
    (relPath) => {
      const absArea = resolveSafeSubpath(baseDir, relPath);
      if (!existsSync(absArea)) {
        throw new Error(`Missing area file "${relPath}" referenced by ${basename(absBuild)}`);
      }
      return parseAreaBlueprint(JSON.parse(readFileSync(absArea, "utf8")));
    },
    skipLinters ? void 0 : runAllLinters
  );
}
function escapeHtmlText(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function createStandaloneHtmlViewer(absBuild, displayTitle, absOut, engineRoot) {
  const distTemplate = join(engineRoot, "dist", "standalone-template.html");
  const toolsTemplate = join(engineRoot, "tools", "standalone-template.html");
  const templatePath = existsSync(distTemplate) ? distTemplate : toolsTemplate;
  if (!existsSync(templatePath)) {
    throw new Error(
      `Missing offline HTML viewer template at "${distTemplate}" or "${toolsTemplate}". Run "npm run build:offline" first.`
    );
  }
  const lower = absBuild.toLowerCase();
  let kind = "json";
  if (lower.endsWith(".mcassembly.json")) kind = "assembly";
  else if (lower.endsWith(".litematic")) kind = "litematic";
  else if (lower.endsWith(".schem") || lower.endsWith(".schematic")) kind = "schem";
  else if (lower.endsWith(".nbt")) kind = "nbt";
  let content;
  let linkedFiles;
  const buildDir = dirname(absBuild);
  if (kind === "litematic" || kind === "schem" || kind === "nbt") {
    content = readFileSync(absBuild).toString("base64");
  } else {
    content = readFileSync(absBuild, "utf8");
    const parsedRaw = JSON.parse(content);
    if (kind === "assembly") {
      const assembly = parseAssemblyBlueprint(parsedRaw);
      linkedFiles = {};
      for (const modDef of Object.values(assembly.modules)) {
        if (modDef.file in linkedFiles) continue;
        const modAbs = resolveSafeSubpath(buildDir, modDef.file);
        if (!existsSync(modAbs)) {
          throw new Error(`Missing assembly module file referenced by viewer: "${modDef.file}"`);
        }
        linkedFiles[modDef.file] = JSON.parse(readFileSync(modAbs, "utf8"));
      }
    } else {
      const bp = parseBuildBlueprint(parsedRaw);
      if (bp.areaFiles && Object.keys(bp.areaFiles).length > 0) {
        linkedFiles = {};
        for (const relPath of Object.values(bp.areaFiles)) {
          if (relPath in linkedFiles) continue;
          const areaAbs = resolveSafeSubpath(buildDir, relPath);
          if (!existsSync(areaAbs)) {
            throw new Error(`Missing area file referenced by viewer: "${relPath}"`);
          }
          linkedFiles[relPath] = JSON.parse(readFileSync(areaAbs, "utf8"));
        }
      }
    }
  }
  const payload = {
    filename: basename(absBuild),
    kind,
    content,
    ...linkedFiles ? { linkedFiles } : {}
  };
  const safeJson = JSON.stringify(payload).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  const safeTitle = escapeHtmlText(displayTitle);
  const templateHtml = readFileSync(templatePath, "utf8");
  const outHtml = templateHtml.replace("/*__MCBUILD_EMBEDDED_BUILD_JSON__*/null", () => safeJson).replace("<title>MCBuild 3D Studio</title>", () => `<title>MCBuild 3D Studio - ${safeTitle}</title>`);
  mkdirSync(dirname(absOut), { recursive: true });
  writeFileSync(absOut, outHtml, "utf8");
}
function greedyCuboidCompress(grid) {
  const [sx, sy, sz] = grid.size;
  const visited = new Uint8Array(sx * sy * sz);
  const ops = [];
  for (let y = 0; y < sy; y++) {
    for (let z = 0; z < sz; z++) {
      for (let x = 0; x < sx; x++) {
        const idx = grid.index(x, y, z);
        if (visited[idx]) continue;
        const pIdx = grid.data[idx];
        if (pIdx === 0) continue;
        const st = grid.palette[pIdx];
        if (!st || st.name === "minecraft:air" || st.name === "minecraft:cave_air" || st.name === "minecraft:void_air") {
          continue;
        }
        let maxX = x;
        while (maxX + 1 < sx) {
          const nIdx = grid.index(maxX + 1, y, z);
          if (visited[nIdx] || grid.data[nIdx] !== pIdx) break;
          maxX++;
        }
        let maxZ = z;
        outerZ: while (maxZ + 1 < sz) {
          for (let cx = x; cx <= maxX; cx++) {
            const nIdx = grid.index(cx, y, maxZ + 1);
            if (visited[nIdx] || grid.data[nIdx] !== pIdx) break outerZ;
          }
          maxZ++;
        }
        let maxY = y;
        outerY: while (maxY + 1 < sy) {
          for (let cz = z; cz <= maxZ; cz++) {
            for (let cx = x; cx <= maxX; cx++) {
              const nIdx = grid.index(cx, maxY + 1, cz);
              if (visited[nIdx] || grid.data[nIdx] !== pIdx) break outerY;
            }
          }
          maxY++;
        }
        for (let cy = y; cy <= maxY; cy++) {
          for (let cz = z; cz <= maxZ; cz++) {
            for (let cx = x; cx <= maxX; cx++) {
              visited[grid.index(cx, cy, cz)] = 1;
            }
          }
        }
        const blockStr = formatBlockState(st).replace(/^minecraft:/, "");
        if (x === maxX && y === maxY && z === maxZ) {
          ops.push({ op: "set", pos: [x, y, z], block: blockStr });
        } else {
          ops.push({ op: "box", from: [x, y, z], to: [maxX, maxY, maxZ], block: blockStr });
        }
      }
    }
  }
  return ops;
}
function getArgValue(args, flag) {
  const idx = args.indexOf(flag);
  if (idx !== -1 && idx + 1 < args.length) return args[idx + 1];
  return void 0;
}
function detectKind(filePath) {
  const lower = filePath.toLowerCase();
  if (lower.endsWith(".mcassembly.json")) return "assembly";
  if (lower.endsWith(".json")) return "json";
  if (lower.endsWith(".litematic")) return "litematic";
  if (lower.endsWith(".schem")) return "schem";
  if (lower.endsWith(".nbt")) return "nbt";
  return null;
}
function mimeTypeForExt(ext) {
  switch (ext.toLowerCase()) {
    case ".html":
      return "text/html; charset=utf-8";
    case ".js":
    case ".mjs":
      return "application/javascript; charset=utf-8";
    case ".css":
      return "text/css; charset=utf-8";
    case ".json":
    case ".map":
      return "application/json; charset=utf-8";
    case ".png":
      return "image/png";
    case ".svg":
      return "image/svg+xml";
    case ".ico":
      return "image/x-icon";
    default:
      return "application/octet-stream";
  }
}
async function listenOnFreePort(server, startPort) {
  for (let offset = 0; offset < 48; offset++) {
    const port = startPort + offset;
    try {
      await new Promise((resolveListen, rejectListen) => {
        const onError = (err2) => {
          server.removeListener("listening", onListen);
          rejectListen(err2);
        };
        const onListen = () => {
          server.removeListener("error", onError);
          resolveListen();
        };
        server.once("error", onError);
        server.once("listening", onListen);
        server.listen(port, "127.0.0.1");
      });
      return port;
    } catch (err2) {
      const code = err2.code;
      if (code === "EADDRINUSE" && offset < 47) continue;
      throw err2;
    }
  }
  throw new Error(`No free ports found near ${startPort}`);
}
function openBrowserUrl(url) {
  if (process.platform === "win32") {
    const child = spawn("cmd.exe", ["/c", "start", "", url], {
      detached: true,
      stdio: "ignore"
    });
    child.unref();
  } else if (process.platform === "darwin") {
    const child = spawn("open", [url], { detached: true, stdio: "ignore" });
    child.unref();
  } else {
    const child = spawn("xdg-open", [url], { detached: true, stdio: "ignore" });
    child.unref();
  }
}
async function runViewCommand(args, engineRoot) {
  const distDir = resolve(engineRoot, "dist");
  const indexHtml = join(distDir, "index.html");
  if (!existsSync(indexHtml)) {
    throw new Error(
      `Missing built 3D Studio at ${indexHtml}. Run "npm run build" in ${engineRoot} first.`
    );
  }
  let fileArg;
  for (let i = 1; i < args.length; i++) {
    const a = args[i];
    if (a === "--port") {
      i++;
      continue;
    }
    if (a.startsWith("-")) continue;
    fileArg = a;
    break;
  }
  let absBuildFile = null;
  let buildKind = null;
  if (fileArg) {
    absBuildFile = resolve(process.cwd(), fileArg);
    if (!existsSync(absBuildFile)) {
      throw new Error(`Build file not found: ${absBuildFile}`);
    }
    buildKind = detectKind(absBuildFile);
    if (!buildKind) {
      throw new Error(
        `Unsupported file extension for "${fileArg}". Expected .mcbuild.json, .mcassembly.json, .litematic, .schem, or .nbt.`
      );
    }
  }
  const portArg = getArgValue(args, "--port");
  const startPort = portArg ? Math.max(1024, parseInt(portArg, 10) || 4173) : 4173;
  const noOpen = args.includes("--no-open");
  const sseClients = /* @__PURE__ */ new Set();
  const watchers = [];
  let debounceTimer = null;
  const broadcastReload = () => {
    const payload = `event: reload
data: ${JSON.stringify({
      filename: absBuildFile ? basename(absBuildFile) : null,
      ts: Date.now()
    })}

`;
    for (const client of sseClients) {
      try {
        client.write(payload);
      } catch {
        sseClients.delete(client);
      }
    }
  };
  if (absBuildFile) {
    const targetName = basename(absBuildFile);
    const baseDir = dirname(absBuildFile);
    try {
      watchers.push(
        watch(baseDir, (_eventType, changedName) => {
          const fname = changedName?.toString() ?? "";
          if (buildKind === "assembly" || buildKind === "json") {
            if (fname && !fname.toLowerCase().endsWith(".json")) return;
          } else if (fname && fname !== targetName) {
            return;
          }
          if (debounceTimer) clearTimeout(debounceTimer);
          debounceTimer = setTimeout(broadcastReload, 180);
        })
      );
      if (buildKind === "assembly") {
        const modulesDir = join(baseDir, "modules");
        if (existsSync(modulesDir)) {
          watchers.push(
            watch(modulesDir, (_eventType, changedName) => {
              const fname = changedName?.toString() ?? "";
              if (fname && !fname.toLowerCase().endsWith(".json")) return;
              if (debounceTimer) clearTimeout(debounceTimer);
              debounceTimer = setTimeout(broadcastReload, 200);
            })
          );
        }
      } else if (buildKind === "json") {
        const areasDir = join(baseDir, "areas");
        if (existsSync(areasDir)) {
          watchers.push(
            watch(areasDir, (_eventType, changedName) => {
              const fname = changedName?.toString() ?? "";
              if (fname && !fname.toLowerCase().endsWith(".json")) return;
              if (debounceTimer) clearTimeout(debounceTimer);
              debounceTimer = setTimeout(broadcastReload, 200);
            })
          );
        }
      }
    } catch {
    }
  }
  const keepaliveTimer = setInterval(() => {
    for (const client of sseClients) {
      try {
        client.write(": ping\n\n");
      } catch {
        sseClients.delete(client);
      }
    }
  }, 2e4);
  keepaliveTimer.unref();
  const server = createServer((req, res) => {
    const reqUrl = new URL(req.url ?? "/", "http://127.0.0.1");
    if (reqUrl.pathname === "/__mcbuild_events") {
      res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no"
      });
      res.write(": connected\n\n");
      sseClients.add(res);
      req.on("close", () => {
        sseClients.delete(res);
      });
      return;
    }
    if (reqUrl.pathname === "/__mcbuild_area_file") {
      const rel = reqUrl.searchParams.get("path") ?? "";
      if (!absBuildFile || buildKind !== "json" || !rel) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not Found");
        return;
      }
      try {
        const absArea = safeResolveUnderDir(dirname(absBuildFile), rel);
        if (!existsSync(absArea)) {
          res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
          res.end("Area file not found");
          return;
        }
        res.writeHead(200, {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store"
        });
        res.end(readFileSync(absArea, "utf8"));
      } catch {
        res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Forbidden");
      }
      return;
    }
    if (reqUrl.pathname === "/__mcbuild_assembly_module") {
      const rel = reqUrl.searchParams.get("path") ?? "";
      if (!absBuildFile || buildKind !== "assembly" || !rel) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not Found");
        return;
      }
      try {
        const absMod = safeResolveUnderDir(dirname(absBuildFile), rel);
        if (!existsSync(absMod)) {
          res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
          res.end("Module not found");
          return;
        }
        res.writeHead(200, {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store"
        });
        res.end(readFileSync(absMod));
      } catch (err2) {
        res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
        res.end(err2 instanceof Error ? err2.message : "Forbidden");
      }
      return;
    }
    if (reqUrl.pathname === "/__mcbuild_autoload_meta") {
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store"
      });
      res.end(
        JSON.stringify({
          hasFile: Boolean(absBuildFile),
          filename: absBuildFile ? basename(absBuildFile) : null,
          kind: buildKind
        })
      );
      return;
    }
    if (reqUrl.pathname === "/__mcbuild_autoload_file") {
      if (!absBuildFile || !existsSync(absBuildFile)) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("No autoload file configured");
        return;
      }
      const data = readFileSync(absBuildFile);
      res.writeHead(200, {
        "Content-Type": buildKind === "json" || buildKind === "assembly" ? "application/json; charset=utf-8" : "application/octet-stream",
        "Cache-Control": "no-store"
      });
      res.end(data);
      return;
    }
    let relPath = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, "");
    if (!relPath) relPath = "index.html";
    const candidate = resolve(distDir, relPath);
    if (candidate !== distDir && !candidate.startsWith(distDir + sep)) {
      res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Forbidden");
      return;
    }
    let fileToServe = candidate;
    if (!existsSync(fileToServe) || statSync(fileToServe).isDirectory()) {
      if (!extname(relPath)) {
        fileToServe = indexHtml;
      } else {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not Found");
        return;
      }
    }
    const body = readFileSync(fileToServe);
    res.writeHead(200, {
      "Content-Type": mimeTypeForExt(extname(fileToServe))
    });
    res.end(body);
  });
  const boundPort = await listenOnFreePort(server, startPort);
  const url = absBuildFile ? `http://127.0.0.1:${boundPort}/?autoload=1` : `http://127.0.0.1:${boundPort}/`;
  console.log(`MCBuild 3D Studio running at ${url}`);
  if (absBuildFile) {
    console.log(`Auto-loaded file: ${absBuildFile}`);
  }
  console.log("Press Ctrl+C (or close this window) to stop the local viewer server.");
  if (!noOpen) {
    openBrowserUrl(url);
  }
  const shutdown = () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    clearInterval(keepaliveTimer);
    for (const w of watchers) {
      w.close();
    }
    for (const client of sseClients) {
      try {
        client.end();
      } catch {
      }
    }
    sseClients.clear();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 500).unref();
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
function runLauncherCommand(args, engineRoot, registry) {
  const fileArg = args[1];
  if (!fileArg) {
    throw new Error("Usage: mcbuild launcher <build-file> [-o view_<name>.html]");
  }
  const absBuild = resolve(process.cwd(), fileArg);
  if (!existsSync(absBuild)) {
    throw new Error(`Build file not found: ${absBuild}`);
  }
  const kind = detectKind(absBuild);
  if (!kind) {
    throw new Error(
      `Unsupported build file "${fileArg}". Expected .mcbuild.json, .mcassembly.json, .litematic, .schem, or .nbt.`
    );
  }
  let displayTitle = basename(absBuild);
  if (kind === "json") {
    const compiled = loadAndCompileBlueprintWithAreas(absBuild, registry);
    displayTitle = compiled.blueprint.meta.name;
    if (compiled.stats.errorCount > 0) {
      for (const iss of compiled.issues.filter((i) => i.severity === "error").slice(0, 10)) {
        console.error(`[ERROR] ${iss.code} @ [${iss.pos.join(",")}]: ${iss.message}`);
      }
      throw new Error(
        `Cannot generate viewer HTML: ${compiled.stats.errorCount} error(s) found in ${absBuild}. Fix errors first.`
      );
    }
  } else if (kind === "assembly") {
    const compiled = loadAndCompileAssembly(absBuild, registry);
    displayTitle = compiled.assembly.meta.name;
    if (compiled.stats.errorCount > 0) {
      for (const iss of compiled.issues.filter((i) => i.severity === "error").slice(0, 10)) {
        console.error(`[ERROR] ${iss.code} @ [${iss.pos.join(",")}]: ${iss.message}`);
      }
      throw new Error(
        `Cannot generate viewer HTML: ${compiled.stats.errorCount} error(s) found in ${absBuild}. Fix errors first.`
      );
    }
  }
  const outArg = getArgValue(args, "-o") ?? getArgValue(args, "--out");
  const slug = stripSlug(absBuild);
  const absOut = outArg ? resolve(process.cwd(), outArg) : join(dirname(absBuild), `view_${slug}.html`);
  createStandaloneHtmlViewer(absBuild, displayTitle, absOut, engineRoot);
  console.log(`Created offline HTML 3D Studio viewer: ${absOut}`);
  console.log(`Open or double-click it in any browser to view "${displayTitle}".`);
}
async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];
  if (!cmd || cmd === "--help" || cmd === "-h") {
    printHelp();
    process.exit(0);
  }
  const engineRoot = resolveEngineRoot();
  if (cmd === "view") {
    await runViewCommand(args, engineRoot);
    return;
  }
  const registry = loadRegistry(engineRoot);
  if (cmd === "launcher") {
    runLauncherCommand(args, engineRoot, registry);
    return;
  }
  if (cmd === "init-assembly") {
    const dirArg = args[1];
    if (!dirArg) {
      console.error('Usage: mcbuild init-assembly <project-dir> [--size 320x120x320] [--name "Grand Citadel"]');
      process.exit(1);
    }
    const absDir = resolve(process.cwd(), dirArg);
    const slug = basename(absDir).toLowerCase().replace(/[^a-z0-9-_]+/g, "-").replace(/^-+|-+$/g, "") || "mega-build";
    const sizeArg = getArgValue(args, "--size") ?? "320x120x320";
    const dims = sizeArg.split("x").map((s) => Math.max(16, parseInt(s.trim(), 10) || 120));
    const size = [dims[0] ?? 320, dims[1] ?? 120, dims[2] ?? 320];
    const projectName = getArgValue(args, "--name") ?? `Mega Project (${slug})`;
    mkdirSync(join(absDir, "modules"), { recursive: true });
    const manifestPath = join(absDir, `${slug}.mcassembly.json`);
    const starter = {
      version: "1.0",
      meta: {
        name: projectName,
        author: "MCBuild Architect",
        description: "Multi-module large-scale Minecraft assembly.",
        style: "medieval_gothic",
        mode: "aesthetic",
        size,
        front: "south",
        mcDataVersion: 4189
      },
      vars: { groundY: 0 },
      palettes: {
        $wall_stone: [
          { block: "stone_bricks", weight: 65 },
          { block: "cracked_stone_bricks", weight: 20 },
          { block: "mossy_stone_bricks", weight: 15 }
        ],
        $roof: "deepslate_tile_stairs",
        $timber: "stripped_spruce_log"
      },
      sitePasses: [],
      modules: {},
      placements: [
        { id: "placeholder_core", module: "main_keep", at: [Math.floor(size[0] / 2) - 16, 1, Math.floor(size[2] / 2) - 16] }
      ],
      connections: []
    };
    writeFileSync(manifestPath, JSON.stringify(starter, null, 2), "utf8");
    console.log(`Initialized mega-assembly workspace -> ${manifestPath}`);
    return;
  }
  if (cmd === "blocks") {
    const query = args[1] ?? "";
    const hits = registry.searchBlocks(query, 35);
    console.log(`Found ${hits.length} block(s) matching "${query}":`);
    for (const hit of hits) {
      const propStr = Object.entries(hit.properties).map(([k, vals]) => `${k}=[${vals.join("|")}]`).join(", ");
      console.log(`  ${hit.name}${propStr ? `  (${propStr})` : ""}`);
    }
    return;
  }
  if (cmd === "materials") {
    const fileArg = args[1];
    if (!fileArg) {
      console.error("Usage: mcbuild materials <file.mcbuild.json|.litematic|.schem|.nbt> [--json]");
      process.exit(1);
    }
    const absFile = resolve(process.cwd(), fileArg);
    const kind = detectKind(absFile);
    let bom;
    let totalBlocks;
    let buildName = basename(absFile);
    if (kind === "assembly") {
      const compiled = loadAndCompileAssembly(absFile, registry);
      bom = compiled.stats.materials;
      totalBlocks = compiled.stats.nonAirBlocks;
      buildName = compiled.assembly.meta.name;
    } else if (kind === "json") {
      const compiled = loadAndCompileBlueprintWithAreas(absFile, registry);
      const g = compiled.grid;
      bom = g.computeBillOfMaterials();
      totalBlocks = g.countNonAir();
      buildName = compiled.blueprint.meta.name;
    } else if (kind === "litematic") {
      const imp = importLitematic(readFileSync(absFile), registry);
      bom = imp.grid.computeBillOfMaterials();
      totalBlocks = imp.grid.countNonAir();
      buildName = imp.meta.name || buildName;
    } else if (kind === "schem") {
      const imp = importSpongeSchem(readFileSync(absFile), registry);
      bom = imp.grid.computeBillOfMaterials();
      totalBlocks = imp.grid.countNonAir();
      buildName = imp.meta.name || buildName;
    } else if (kind === "nbt") {
      const imp = importVanillaStructure(readFileSync(absFile), registry);
      bom = imp.grid.computeBillOfMaterials();
      totalBlocks = imp.grid.countNonAir();
      buildName = imp.meta.name || buildName;
    } else {
      throw new Error(`Unsupported file "${fileArg}"`);
    }
    if (args.includes("--json")) {
      console.log(JSON.stringify({ name: buildName, totalBlocks, materials: bom }, null, 2));
      return;
    }
    console.log(`Survival Bill of Materials: ${buildName} (${totalBlocks} blocks)`);
    for (const item of bom) {
      const stacks = Math.floor(item.count / 64);
      const rem = item.count % 64;
      const shulkers = Math.floor(item.count / 1728);
      const stackLabel = stacks > 0 ? `${stacks} stack(s)${rem > 0 ? ` + ${rem}` : ""}${shulkers > 0 ? ` (${shulkers} shulker)` : ""}` : `${rem}`;
      console.log(`  ${String(item.count).padStart(6, " ")}  ${item.block.replace(/^minecraft:/, "").padEnd(32, " ")}  [${stackLabel}]`);
    }
    return;
  }
  if (cmd === "import") {
    const fileArg = args[1];
    if (!fileArg) {
      console.error("Usage: mcbuild import <file.litematic|.schem|.nbt> [-o out.mcbuild.json]");
      process.exit(1);
    }
    const absIn = resolve(process.cwd(), fileArg);
    const kind = detectKind(absIn);
    if (kind !== "litematic" && kind !== "schem" && kind !== "nbt") {
      throw new Error(`Unsupported schematic extension for import: ${fileArg}`);
    }
    const bytes = readFileSync(absIn);
    const imported = kind === "litematic" ? importLitematic(bytes, registry) : kind === "schem" ? importSpongeSchem(bytes, registry) : importVanillaStructure(bytes, registry);
    const ops = greedyCuboidCompress(imported.grid);
    const outArg = getArgValue(args, "-o") ?? getArgValue(args, "--out");
    const slug = stripSlug(absIn);
    const absOut = outArg ? resolve(process.cwd(), outArg) : join(dirname(absIn), `${slug}.mcbuild.json`);
    const blueprint = {
      version: "1.1",
      meta: {
        name: imported.meta.name || slug,
        author: imported.meta.author || "MCBuild Import",
        description: imported.meta.description || `Imported from ${basename(absIn)}`,
        size: imported.grid.size,
        mode: "aesthetic",
        mcDataVersion: 4189
      },
      passes: [
        {
          id: "imported",
          label: "Imported Schematic Geometry",
          ops
        }
      ]
    };
    writeFileSync(absOut, JSON.stringify(blueprint, null, 2), "utf8");
    console.log(
      `Imported ${imported.grid.countNonAir()} blocks -> ${ops.length} compressed ops -> ${absOut}`
    );
    return;
  }
  if (cmd === "render" || cmd === "check") {
    const fileArg = args[1];
    if (!fileArg) {
      console.error(`Usage: mcbuild ${cmd} <file.mcbuild.json|.mcassembly.json>`);
      process.exit(1);
    }
    const absBuild = resolve(process.cwd(), fileArg);
    const kind = detectKind(absBuild);
    const slug = stripSlug(absBuild);
    const noMarkers = args.includes("--no-markers");
    if (kind === "assembly") {
      const compiled2 = loadAndCompileAssembly(absBuild, registry);
      const wireframe = args.includes("--wireframe");
      const focusArg = getArgValue(args, "--focus");
      if (cmd === "check") {
        console.log(renderAssemblySummaryText(compiled2));
      } else {
        console.log(
          `Rendered ${compiled2.assembly.meta.name}: ${compiled2.stats.nonAirBlocks} blocks | ${compiled2.stats.placementCount} placements | ${compiled2.stats.errorCount} error(s), ${compiled2.stats.warningCount} warning(s)`
        );
      }
      const skipRender2 = cmd === "check" && args.includes("--no-render");
      if (!skipRender2) {
        const outPngArg = cmd === "render" ? getArgValue(args, "-o") ?? getArgValue(args, "--out") : getArgValue(args, "--png");
        const absPng = outPngArg ? resolve(process.cwd(), outPngArg) : join(dirname(absBuild), `${slug}_preview.png`);
        let pngBytes;
        if (wireframe) {
          pngBytes = renderAssemblyWireframePng(
            compiled2.world.size,
            compiled2.placements,
            collectResolvedConnectionLines(compiled2),
            { buildName: compiled2.assembly.meta.name }
          );
        } else if (focusArg) {
          const focus = resolveAssemblyFocusBounds(compiled2, focusArg);
          pngBytes = renderFocusRegionPng(compiled2.world, focus.from, focus.to, {
            buildName: focus.label,
            issues: compiled2.issues,
            showMarkers: !noMarkers
          });
        } else {
          pngBytes = renderAssemblyOverviewPng(compiled2.world, compiled2.placements, {
            buildName: compiled2.assembly.meta.name,
            issues: compiled2.issues,
            showMarkers: !noMarkers
          });
        }
        writeFileSync(absPng, pngBytes);
        console.log(`Rendered PNG preview -> ${absPng}`);
      }
      if (cmd === "check") {
        if (compiled2.stats.errorCount === 0 && !args.includes("--no-launcher")) {
          const absHtml = join(dirname(absBuild), `view_${slug}.html`);
          createStandaloneHtmlViewer(absBuild, compiled2.assembly.meta.name, absHtml, engineRoot);
          console.log(`Updated offline viewer -> ${absHtml}`);
        }
        if (compiled2.stats.errorCount > 0) {
          process.exit(1);
        }
      }
      return;
    }
    const compiled = loadAndCompileBlueprintWithAreas(absBuild, registry);
    const bp = compiled.blueprint;
    const spatial = lintSpatial(compiled.grid, registry, bp, compiled.zones);
    const viewsArg = getArgValue(args, "--views");
    const outDirArg = getArgValue(args, "--out-dir");
    const useSplit = args.includes("--split") || Boolean(outDirArg);
    if (cmd === "check") {
      console.log(renderBuildSummary(compiled, spatial));
    } else {
      console.log(
        `Rendered ${bp.meta.name}: ${compiled.stats.nonAirBlocks} blocks | ${compiled.stats.errorCount} error(s), ${compiled.stats.warningCount} warning(s)`
      );
    }
    const skipRender = cmd === "check" && args.includes("--no-render");
    if (!skipRender) {
      if (useSplit) {
        const splitDir = outDirArg ? resolve(process.cwd(), outDirArg) : join(dirname(absBuild), `${slug}_previews`);
        mkdirSync(splitDir, { recursive: true });
        const splitPngs = renderSplitViewsPngs(compiled.grid, {
          buildName: bp.meta.name,
          issues: compiled.issues,
          spatial,
          zones: compiled.zones,
          showMarkers: !noMarkers
        });
        for (const item of splitPngs) {
          writeFileSync(join(splitDir, item.filename), item.png);
        }
        console.log(`Rendered ${splitPngs.length} split PNG views -> ${splitDir}`);
        for (const item of splitPngs) {
          console.log(`  - ${join(splitDir, item.filename)} (${item.label})`);
        }
      } else {
        const outPngArg = cmd === "render" ? getArgValue(args, "-o") ?? getArgValue(args, "--out") : getArgValue(args, "--png");
        const absPng = outPngArg ? resolve(process.cwd(), outPngArg) : join(dirname(absBuild), `${slug}_preview.png`);
        const pngBytes = viewsArg ? renderViewsPng(
          compiled.grid,
          viewsArg.split(",").map((s) => s.trim()),
          {
            buildName: bp.meta.name,
            issues: compiled.issues,
            spatial,
            showMarkers: !noMarkers
          }
        ) : renderContactSheetPng(compiled.grid, {
          buildName: bp.meta.name,
          issues: compiled.issues,
          spatial,
          showMarkers: !noMarkers
        });
        writeFileSync(absPng, pngBytes);
        console.log(`Rendered PNG preview -> ${absPng}`);
      }
      if (cmd === "check") {
        const noInteriors = args.includes("--no-interiors");
        const forceInteriors = args.includes("--interiors");
        const interiorZoneStats = spatial.summary.zones.filter(
          (z) => z.kind === "room" || z.kind === "hallway" || z.kind === "stairwell"
        );
        if (interiorZoneStats.length > 0 && bp.meta.mode !== "technical") {
          console.log("Interior Room Telemetry:");
          for (const z of interiorZoneStats) {
            console.log(
              `  - ${z.name} (${z.kind}): floor=${z.floorCoveragePct ?? 0}%, wallDetail=${z.wallDetailCount ?? 0}, ceilDetail=${z.ceilingDetailCount ?? 0}, coveredWin=${z.coveredWindowsCount ?? 0}, dark=${z.darkSpawnTiles}`
            );
          }
        }
        if (!noInteriors && (forceInteriors || !args.includes("--split") && bp.meta.mode !== "technical" && interiorZoneStats.length > 0)) {
          const intSheet = renderInteriorContactSheetPng(
            compiled.grid,
            compiled.zones,
            spatial,
            compiled.issues,
            { buildName: bp.meta.name, showMarkers: !noMarkers }
          );
          if (intSheet) {
            const absIntPng = join(dirname(absBuild), `${slug}_interiors.png`);
            writeFileSync(absIntPng, intSheet.png);
            console.log(
              `Rendered eye-level interior sheet (${intSheet.shotCount} views) -> ${absIntPng}`
            );
          }
        }
      }
    }
    if (cmd === "check") {
      if (compiled.stats.errorCount === 0 && !args.includes("--no-launcher")) {
        const absHtml = join(dirname(absBuild), `view_${slug}.html`);
        createStandaloneHtmlViewer(absBuild, bp.meta.name, absHtml, engineRoot);
        console.log(`Updated offline viewer -> ${absHtml}`);
      }
      if (compiled.stats.errorCount > 0) {
        process.exit(1);
      }
    }
    return;
  }
  if (cmd === "snap") {
    const fileArg = args[1];
    if (!fileArg) {
      console.error('Usage: mcbuild snap <file> [--all-rooms] [--corners] [--all-stairs] [--all-floors] [--zone <id>] [--shot "..."] [--shots-file <json>] [--size WxH] [--out-dir <dir>] [--no-markers]');
      process.exit(1);
    }
    const absFile = resolve(process.cwd(), fileArg);
    if (!existsSync(absFile)) {
      throw new Error(`Build file not found: ${absFile}`);
    }
    const kind = detectKind(absFile);
    if (!kind) {
      throw new Error(`Unsupported file extension for snap: "${fileArg}"`);
    }
    let volume;
    let gridForFloorPlan = null;
    let buildName = basename(absFile);
    let zones = {};
    let issues = [];
    let spatial = null;
    let lightGrid;
    if (kind === "assembly") {
      const compiled = loadAndCompileAssembly(absFile, registry);
      volume = compiled.world;
      buildName = compiled.assembly.meta.name;
      issues = compiled.issues;
    } else if (kind === "json") {
      const compiled = loadAndCompileBlueprintWithAreas(absFile, registry);
      volume = compiled.grid;
      gridForFloorPlan = compiled.grid;
      buildName = compiled.blueprint.meta.name;
      zones = compiled.zones;
      issues = compiled.issues;
      spatial = lintSpatial(compiled.grid, registry, compiled.blueprint, compiled.zones);
      lightGrid = computeLightGrid(compiled.grid);
    } else {
      const bytes = readFileSync(absFile);
      const imported = kind === "litematic" ? importLitematic(bytes, registry) : kind === "schem" ? importSpongeSchem(bytes, registry) : importVanillaStructure(bytes, registry);
      volume = imported.grid;
      gridForFloorPlan = imported.grid;
      buildName = imported.meta.name || buildName;
      spatial = lintSpatial(imported.grid, registry);
      issues = [...lintPhysics(imported.grid, registry), ...lintRedstone(imported.grid, registry), ...spatial.issues];
      lightGrid = computeLightGrid(imported.grid);
    }
    const sizeArg = getArgValue(args, "--size");
    let camW;
    let camH;
    if (sizeArg) {
      const m = /^(\d+)x(\d+)$/i.exec(sizeArg.trim());
      if (!m) {
        throw new Error(`Invalid --size "${sizeArg}". Expected WxH (e.g. 800x540).`);
      }
      camW = parseInt(m[1], 10);
      camH = parseInt(m[2], 10);
    }
    const noMarkers = args.includes("--no-markers");
    const corners = args.includes("--corners") ? 2 : 1;
    const zoneFilters = getAllArgValues(args, "--zone");
    const shotStrings = getAllArgValues(args, "--shot");
    const shotsFileArg = getArgValue(args, "--shots-file");
    const hasExplicitSelector = args.includes("--all-rooms") || args.includes("--all-stairs") || args.includes("--all-floors") || zoneFilters.length > 0 || shotStrings.length > 0 || Boolean(shotsFileArg);
    const wantRooms = args.includes("--all-rooms") || zoneFilters.length > 0 || !hasExplicitSelector;
    const wantStairs = args.includes("--all-stairs") || !hasExplicitSelector;
    const wantFloors = args.includes("--all-floors") || !hasExplicitSelector;
    const outDirArg = getArgValue(args, "--out-dir") ?? getArgValue(args, "-o");
    const outDir = outDirArg ? resolve(process.cwd(), outDirArg) : join(dirname(absFile), `${stripSlug(absFile)}_snaps`);
    mkdirSync(outDir, { recursive: true });
    const plannedShots = [];
    if (wantRooms) {
      if (Object.keys(zones).length > 0) {
        plannedShots.push(
          ...planRoomCameraShots(volume, zones, {
            zoneFilter: zoneFilters.length > 0 ? zoneFilters : void 0,
            corners,
            width: camW,
            height: camH
          })
        );
      } else if (args.includes("--all-rooms") || zoneFilters.length > 0) {
        console.log('Note: No named zones defined in this build; add top-level "zones" or pass --shot "pos=x,y,z dir=north".');
      }
    }
    if (wantStairs && spatial && spatial.stairFlights.length > 0) {
      plannedShots.push(
        ...planStairCameraShots(volume, spatial, {
          width: camW,
          height: camH
        })
      );
    }
    for (let i = 0; i < shotStrings.length; i++) {
      const parsedShot = parseShotSpecString(shotStrings[i], i);
      plannedShots.push({
        ...parsedShot,
        width: camW ?? parsedShot.width,
        height: camH ?? parsedShot.height
      });
    }
    if (shotsFileArg) {
      const absShotsFile = resolve(process.cwd(), shotsFileArg);
      const rawShots = JSON.parse(readFileSync(absShotsFile, "utf8"));
      if (!Array.isArray(rawShots)) {
        throw new Error(`Expected JSON array in --shots-file "${shotsFileArg}"`);
      }
      for (let i = 0; i < rawShots.length; i++) {
        const entry = rawShots[i];
        if (!Array.isArray(entry.pos) || entry.pos.length !== 3) {
          throw new Error(`Invalid shot #${i + 1} in "${shotsFileArg}": missing pos=[x,y,z]`);
        }
        const outNameRaw = entry.outFilename ?? entry.out ?? `${entry.id ?? `file_shot_${i + 1}`}.png`;
        plannedShots.push({
          id: entry.id ?? `file_shot_${i + 1}`,
          label: entry.label,
          pos: entry.pos,
          lookAt: entry.lookAt,
          yaw: entry.yaw,
          pitch: entry.pitch,
          fov: entry.fov,
          width: camW ?? entry.width,
          height: camH ?? entry.height,
          maxDist: entry.maxDist,
          showHud: entry.showHud,
          zoneName: entry.zoneName,
          outFilename: outNameRaw.endsWith(".png") ? outNameRaw : `${outNameRaw}.png`
        });
      }
    }
    const writtenFiles = [];
    for (const s of plannedShots) {
      const res = renderPerspectivePng(
        volume,
        { ...s, showMarkers: !noMarkers },
        { issues, lightGrid, zoneName: s.zoneName }
      );
      const safeFilename = basename(s.outFilename);
      const destPath = join(outDir, safeFilename);
      writeFileSync(destPath, res.png);
      writtenFiles.push(destPath);
      console.log(
        `  - ${safeFilename} | eye=[${res.adjustedPos.map((n) => n.toFixed(1)).join(",")}]${res.wasNudged ? " (nudged)" : ""}`
      );
    }
    if (wantFloors) {
      if (gridForFloorPlan) {
        const floorYs = detectDistinctFloorYs(gridForFloorPlan, zones);
        for (const fy of floorYs) {
          const floorPng = renderFloorPlanPng(gridForFloorPlan, fy, {
            buildName,
            zones,
            spatial: spatial ?? void 0,
            issues,
            showMarkers: !noMarkers
          });
          const destPath = join(outDir, `floor_y${fy}.png`);
          writeFileSync(destPath, floorPng);
          writtenFiles.push(destPath);
          console.log(`  - floor_y${fy}.png | floorplan Y=${fy}`);
        }
      } else if (args.includes("--all-floors")) {
        console.log("Note: --all-floors 2D floorplans apply to .mcbuild.json / schematics; use --shot or render --focus on .mcassembly.json.");
      }
    }
    console.log(`Snapped ${writtenFiles.length} perspective/floorplan image(s) for "${buildName}" -> ${outDir}`);
    return;
  }
  if (cmd === "validate" || cmd === "inspect") {
    const fileArg = args[1];
    if (!fileArg) {
      console.error("Error: missing path to .mcbuild.json or .mcassembly.json");
      process.exit(1);
    }
    const absFile = resolve(process.cwd(), fileArg);
    const compileOnly = args.includes("--compile-only");
    if (detectKind(absFile) === "assembly") {
      const compiled2 = loadAndCompileAssembly(absFile, registry);
      console.log(renderAssemblySummaryText(compiled2));
      if (!compileOnly && compiled2.stats.errorCount > 0) process.exit(1);
      return;
    }
    const compiled = loadAndCompileBlueprintWithAreas(absFile, registry, compileOnly);
    const bp = compiled.blueprint;
    if (compileOnly) {
      console.log(
        `OK: compiled "${bp.meta.name}" (${compiled.stats.nonAirBlocks} blocks, ${compiled.stats.uniqueStates} states)`
      );
      return;
    }
    const spatial = lintSpatial(compiled.grid, registry, bp, compiled.zones);
    if (args.includes("--summary")) {
      console.log(renderBuildSummary(compiled, spatial));
      if (!compileOnly && compiled.stats.errorCount > 0) process.exit(1);
      return;
    }
    console.log(`Build: ${bp.meta.name} (${bp.meta.mode}, size=${bp.meta.size.join("x")})`);
    console.log(
      `Blocks: ${compiled.stats.nonAirBlocks} | Unique States: ${compiled.stats.uniqueStates} | TileEntities: ${compiled.stats.tileEntitiesCount}`
    );
    console.log(
      `Lint Summary: ${compiled.stats.errorCount} error(s), ${compiled.stats.warningCount} warning(s) | SkyLeaks: ${spatial.summary.skyLeakCount} | Reachable: ${spatial.summary.reachableTiles}`
    );
    if (compiled.issues.length > 0) {
      console.log("\nDiagnostics:");
      const shown = compiled.issues.slice(0, 30);
      for (const iss of shown) {
        console.log(
          `  [${iss.severity.toUpperCase()}] ${iss.code} @ [${iss.pos.join(",")}]: ${iss.message}`
        );
      }
      if (compiled.issues.length > shown.length) {
        console.log(`  ... and ${compiled.issues.length - shown.length} more issue(s).`);
      }
    }
    if (cmd === "inspect") {
      const symbolMap = createGlobalSymbolMap(compiled.grid);
      const sliceYArg = getArgValue(args, "--slice-y");
      const sliceZArg = getArgValue(args, "--slice-z");
      const sliceXArg = getArgValue(args, "--slice-x");
      const showElev = args.includes("--elevation") || !sliceYArg && !sliceZArg && !sliceXArg;
      const yIndices = sliceYArg ? sliceYArg.split(",").map((s) => parseInt(s.trim(), 10)) : [0, Math.min(2, bp.meta.size[1] - 1), Math.floor(bp.meta.size[1] / 2)];
      for (const yi of Array.from(new Set(yIndices))) {
        if (!Number.isNaN(yi)) {
          console.log("\n" + renderAsciiSlice(compiled.grid, { axis: "y", index: yi, symbolMap }));
        }
      }
      if (sliceZArg) {
        for (const zi of sliceZArg.split(",").map((s) => parseInt(s.trim(), 10))) {
          if (!Number.isNaN(zi)) {
            console.log("\n" + renderAsciiSlice(compiled.grid, { axis: "z", index: zi, symbolMap }));
          }
        }
      }
      if (sliceXArg) {
        for (const xi of sliceXArg.split(",").map((s) => parseInt(s.trim(), 10))) {
          if (!Number.isNaN(xi)) {
            console.log("\n" + renderAsciiSlice(compiled.grid, { axis: "x", index: xi, symbolMap }));
          }
        }
      }
      if (showElev) {
        console.log("\n" + renderElevationSummary(compiled.grid));
      }
    }
    if (!compileOnly && compiled.stats.errorCount > 0) {
      process.exit(1);
    }
    return;
  }
  if (cmd === "export") {
    const fileArg = args[1];
    const outArg = getArgValue(args, "-o") ?? getArgValue(args, "--out");
    const mcVer = getArgValue(args, "--mc-version") ?? "1.21.4";
    if (!fileArg || !outArg) {
      console.error("Usage: mcbuild export <file.mcbuild.json|.mcassembly.json> -o <out.litematic|out.schem|out.nbt>");
      process.exit(1);
    }
    const absFile = resolve(process.cwd(), fileArg);
    const ext = extname(outArg).toLowerCase();
    const absOut = resolve(process.cwd(), outArg);
    if (detectKind(absFile) === "assembly") {
      const compiled2 = loadAndCompileAssembly(absFile, registry);
      const meta2 = {
        name: compiled2.assembly.meta.name,
        author: compiled2.assembly.meta.author,
        description: compiled2.assembly.meta.description,
        mcDataVersion: MC_DATA_VERSIONS[mcVer] ?? compiled2.assembly.meta.mcDataVersion ?? 4189
      };
      let bytes2;
      if (ext === ".litematic") {
        bytes2 = exportMultiRegionLitematic(compiled2.world, compiled2.placements, meta2);
      } else if (ext === ".schem") {
        bytes2 = exportSparseSpongeSchem(compiled2.world, meta2);
      } else if (ext === ".nbt") {
        console.error("Vanilla .nbt Structure Blocks cap at 48x48x48. Use .litematic (multi-region) or .schem for large assemblies.");
        process.exit(1);
      } else {
        console.error(`Unsupported export extension "${ext}". Use .litematic or .schem`);
        process.exit(1);
      }
      writeFileSync(absOut, bytes2);
      console.log(
        `Exported multi-region ${ext} (${bytes2.byteLength} bytes, ${compiled2.stats.nonAirBlocks} blocks, DataVersion=${meta2.mcDataVersion}) -> ${absOut}`
      );
      return;
    }
    const compiled = loadAndCompileBlueprintWithAreas(absFile, registry);
    const bp = compiled.blueprint;
    const meta = {
      name: bp.meta.name,
      author: bp.meta.author,
      description: bp.meta.description,
      mcDataVersion: MC_DATA_VERSIONS[mcVer] ?? bp.meta.mcDataVersion ?? 4189
    };
    let bytes;
    if (ext === ".litematic") {
      bytes = exportLitematic(compiled.grid, meta);
    } else if (ext === ".schem") {
      bytes = exportSpongeSchem(compiled.grid, meta);
    } else if (ext === ".nbt") {
      bytes = exportVanillaStructure(compiled.grid, meta);
    } else {
      console.error(`Unsupported export extension "${ext}". Use .litematic, .schem, or .nbt`);
      process.exit(1);
    }
    writeFileSync(absOut, bytes);
    console.log(
      `Exported ${ext} (${bytes.byteLength} bytes, ${compiled.stats.nonAirBlocks} blocks, DataVersion=${meta.mcDataVersion}) -> ${absOut}`
    );
    return;
  }
  if (cmd === "room-map") {
    const fileArg = args[1];
    if (!fileArg) {
      console.error("Usage: mcbuild room-map <file.mcbuild.json> [--zone <id>] [--json]");
      process.exit(1);
    }
    const absFile = resolve(process.cwd(), fileArg);
    const compiled = loadAndCompileBlueprintWithAreas(absFile, registry);
    const spatial = lintSpatial(compiled.grid, registry, compiled.blueprint, compiled.zones);
    const zoneFilter = getAllArgValues(args, "--zone");
    const asJson = args.includes("--json");
    if (asJson) {
      const filterSet = zoneFilter.length > 0 ? new Set(zoneFilter) : null;
      const rooms = Object.values(compiled.zones).filter(
        (z) => filterSet ? filterSet.has(z.name) : z.kind === "room" || z.kind === "hallway" || z.kind === "stairwell"
      ).map((z) => analyzeRoomMap(compiled.grid, z, spatial));
      console.log(JSON.stringify({ name: compiled.blueprint.meta.name, rooms }, null, 2));
      return;
    }
    console.log(renderRoomMapsText(compiled.grid, compiled.zones, spatial, { zoneFilter }));
    return;
  }
  if (cmd === "sim") {
    const fileArg = args[1];
    if (!fileArg) {
      console.error("Usage: mcbuild sim <file.mcbuild.json> [--ticks 200] [--trigger <id>] [--inspect x,y,z] [--json]");
      process.exit(1);
    }
    const absFile = resolve(process.cwd(), fileArg);
    const compiled = loadAndCompileBlueprintWithAreas(absFile, registry);
    const ticks = Math.max(0, parseInt(getArgValue(args, "--ticks") ?? "200", 10) || 200);
    const triggers = getAllArgValues(args, "--trigger");
    const inspects = getAllArgValues(args, "--inspect");
    const asJson = args.includes("--json");
    const engine = new SimulationEngine(compiled.grid, registry, {
      config: compiled.simulation
    });
    for (const tid of triggers) {
      engine.runTrigger(tid);
    }
    engine.stepTicks(ticks);
    const stats = engine.getStats();
    const inspectedBlocks = inspects.map((raw) => raw.split(",").map((s) => parseInt(s.trim(), 10))).filter((n) => n.length === 3 && n.every((v) => !Number.isNaN(v))).map((pos) => engine.inspectBlock([pos[0], pos[1], pos[2]]));
    if (asJson) {
      console.log(JSON.stringify({ stats, inspectedBlocks }, null, 2));
      return;
    }
    console.log(`=== Simulation Report: ${compiled.blueprint.meta.name} (${stats.tick} ticks / ${stats.elapsedSec}s) ===`);
    console.log(
      `Entities: ${stats.mobCount} mobs | ${stats.minecartCount} minecarts | ${stats.itemEntityCount} dropped items`
    );
    console.log(
      `Totals: spawned=${stats.totalMobsSpawned}, killed=${stats.totalMobsKilled}, dropped=${stats.totalItemsDropped}, collected=${stats.totalItemsCollected}, xp=${stats.totalXpCollected}`
    );
    if (stats.collectedLoot.length > 0) {
      console.log("Collected Loot:");
      for (const l of stats.collectedLoot) {
        console.log(`  - ${l.item.replace(/^minecraft:/, "")}: ${l.count} (~${l.perHour}/hr)`);
      }
    }
    for (const blk of inspectedBlocks) {
      if (!blk) continue;
      console.log(
        `Block @ [${blk.pos.join(",")}]: ${formatBlockState(blk.state)} | power=${blk.redstonePower} (strong=${blk.strongPower}, weak=${blk.weakPower})`
      );
      if (blk.container) {
        console.log(
          `  Container "${blk.container.title}" (${blk.container.items.length}/${blk.container.totalSlots} slots, comparator=${blk.container.comparatorSignal}):`
        );
        for (const it of blk.container.items) {
          console.log(
            `    slot ${it.slot}: ${it.id.replace(/^minecraft:/, "")} x${it.count}${it.customName ? ` ("${it.customName}")` : ""}`
          );
        }
      }
    }
    return;
  }
  console.error(`Unknown command: ${cmd}`);
  printHelp();
  process.exit(1);
}
main().catch((err2) => {
  console.error(err2 instanceof Error ? err2.message : String(err2));
  process.exit(1);
});
export {
  runAllLinters
};
/*! Bundled license information:

pako/dist/pako.esm.mjs:
  (*! pako 2.2.0 https://github.com/nodeca/pako @license (MIT AND Zlib) *)
*/
