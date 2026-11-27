import type { CanonicalBlockState } from '../types.ts';

export interface BlockColorInfo {
  r: number;
  g: number;
  b: number;
  alpha: number;
  shape: 'cube' | 'slab_bottom' | 'slab_top' | 'stair' | 'thin' | 'flat';
  emissive?: boolean;
}

const DYE_COLORS: Record<string, [number, number, number]> = {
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
  pink: [238, 140, 176],
};

const WOOD_TONES: Array<[string, [number, number, number], [number, number, number]]> = [
  ['dark_oak', [72, 46, 24], [58, 36, 18]],
  ['spruce', [115, 84, 50], [79, 54, 31]],
  ['oak', [162, 130, 79], [108, 86, 52]],
  ['birch', [200, 184, 124], [216, 212, 200]],
  ['jungle', [160, 115, 80], [92, 72, 34]],
  ['acacia', [170, 92, 50], [104, 96, 88]],
  ['mangrove', [118, 54, 48], [84, 56, 38]],
  ['cherry', [228, 178, 172], [68, 42, 50]],
  ['bamboo', [194, 175, 80], [116, 146, 54]],
  ['crimson', [114, 50, 74], [90, 38, 56]],
  ['warped', [46, 114, 108], [38, 88, 84]],
  ['pale_oak', [216, 208, 198], [134, 124, 116]],
];

function hashRgb(name: string): [number, number, number] {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return [
    90 + ((h >>> 0) & 0x7f),
    90 + ((h >>> 8) & 0x7f),
    90 + ((h >>> 16) & 0x7f),
  ];
}

function tint(rgb: [number, number, number], delta: number): [number, number, number] {
  return [
    Math.max(0, Math.min(255, rgb[0] + delta)),
    Math.max(0, Math.min(255, rgb[1] + delta)),
    Math.max(0, Math.min(255, rgb[2] + delta)),
  ];
}

function resolveBaseRgb(short: string): {
  rgb: [number, number, number];
  alpha: number;
  emissive?: boolean;
} {
  // Exact common blocks first
  if (short === 'stone' || short === 'smooth_stone') return { rgb: [132, 134, 138], alpha: 255 };
  if (short === 'cobblestone' || short === 'cobblestone_slab' || short === 'cobblestone_stairs' || short === 'cobblestone_wall') {
    return { rgb: [118, 118, 122], alpha: 255 };
  }
  if (short === 'mossy_cobblestone' || short.startsWith('mossy_')) return { rgb: [98, 122, 92], alpha: 255 };
  if (short.startsWith('stone_brick')) return { rgb: [122, 124, 126], alpha: 255 };
  if (short.includes('deepslate_tile')) return { rgb: [54, 56, 62], alpha: 255 };
  if (short.includes('deepslate_brick') || short.includes('polished_deepslate')) return { rgb: [66, 68, 74], alpha: 255 };
  if (short.includes('deepslate')) return { rgb: [78, 80, 86], alpha: 255 };
  if (short.includes('blackstone')) return { rgb: [44, 40, 48], alpha: 255 };
  if (short.includes('basalt')) return { rgb: [74, 76, 82], alpha: 255 };
  if (short.includes('tuff')) return { rgb: [108, 110, 102], alpha: 255 };
  if (short.includes('andesite')) return { rgb: [138, 140, 142], alpha: 255 };
  if (short.includes('diorite')) return { rgb: [198, 198, 200], alpha: 255 };
  if (short.includes('granite')) return { rgb: [158, 108, 92], alpha: 255 };
  if (short.includes('calcite') || short.includes('quartz')) return { rgb: [228, 224, 216], alpha: 255 };
  if (short.includes('red_sandstone') || short.includes('red_sand')) return { rgb: [184, 100, 38], alpha: 255 };
  if (short.includes('sandstone') || short === 'sand') return { rgb: [222, 210, 158], alpha: 255 };
  if (short.includes('brick') && !short.includes('stone') && !short.includes('mud') && !short.includes('nether') && !short.includes('end') && !short.includes('prismarine')) {
    return { rgb: [158, 86, 68], alpha: 255 };
  }
  if (short.includes('mud_brick') || short === 'packed_mud') return { rgb: [136, 108, 84], alpha: 255 };
  if (short.includes('oxidized_copper')) return { rgb: [82, 162, 132], alpha: 255 };
  if (short.includes('weathered_copper')) return { rgb: [108, 154, 112], alpha: 255 };
  if (short.includes('exposed_copper')) return { rgb: [162, 124, 104], alpha: 255 };
  if (short.includes('copper')) return { rgb: [194, 108, 76], alpha: 255 };
  if (short.includes('dark_prismarine')) return { rgb: [54, 92, 78], alpha: 255 };
  if (short.includes('prismarine')) return { rgb: [98, 168, 154], alpha: 255 };
  if (short.includes('purpur')) return { rgb: [170, 124, 170], alpha: 255 };
  if (short.includes('obsidian')) return { rgb: [24, 18, 36], alpha: 255 };
  if (short === 'bedrock') return { rgb: [64, 64, 68], alpha: 255 };

  // Fluids & glass
  if (short === 'water' || short === 'bubble_column') return { rgb: [48, 116, 224], alpha: 145 };
  if (short === 'lava') return { rgb: [244, 110, 24], alpha: 245, emissive: true };
  if (short === 'glass' || short === 'glass_pane') return { rgb: [178, 222, 240], alpha: 110 };
  if (short === 'tinted_glass') return { rgb: [54, 48, 66], alpha: 155 };
  if (short === 'ice' || short === 'packed_ice' || short === 'blue_ice') return { rgb: [136, 186, 246], alpha: 185 };

  // Nature & farming
  if (short === 'grass_block') return { rgb: [104, 168, 68], alpha: 255 };
  if (short === 'dirt' || short === 'coarse_dirt' || short === 'rooted_dirt' || short === 'podzol') {
    return { rgb: [134, 96, 66], alpha: 255 };
  }
  if (short === 'farmland' || short === 'dirt_path') return { rgb: [148, 118, 72], alpha: 255 };
  if (short === 'moss_block' || short === 'moss_carpet') return { rgb: [92, 134, 52], alpha: 255 };
  if (short.endsWith('_leaves') || short === 'vine') return { rgb: [66, 128, 48], alpha: 235 };
  if (short === 'sugar_cane' || short === 'bamboo') return { rgb: [122, 192, 68], alpha: 255 };
  if (short === 'hay_block') return { rgb: [188, 158, 48], alpha: 255 };

  // Lighting & emissives
  if (short === 'lantern' || short === 'torch' || short === 'wall_torch' || short === 'glowstone' || short === 'shroomlight' || short === 'ochre_froglight' || short === 'end_rod' || short === 'campfire') {
    return { rgb: [255, 210, 90], alpha: 255, emissive: true };
  }
  if (short === 'soul_lantern' || short === 'soul_torch' || short === 'soul_wall_torch' || short === 'soul_campfire' || short === 'sea_lantern') {
    return { rgb: [110, 232, 236], alpha: 255, emissive: true };
  }

  // Redstone & technical
  if (short === 'redstone_block' || short === 'redstone_wire' || short === 'redstone_torch' || short === 'redstone_wall_torch' || short === 'redstone_lamp') {
    return { rgb: [198, 34, 28], alpha: 255, emissive: short !== 'redstone_lamp' };
  }
  if (short === 'repeater' || short === 'comparator' || short === 'observer') {
    return { rgb: [148, 148, 154], alpha: 255 };
  }
  if (short === 'piston' || short === 'sticky_piston') return { rgb: [128, 112, 82], alpha: 255 };
  if (short === 'hopper' || short === 'cauldron' || short === 'water_cauldron' || short === 'anvil' || short === 'iron_bars' || short === 'chain') {
    return { rgb: [82, 86, 94], alpha: 255 };
  }
  if (short === 'iron_block') return { rgb: [222, 224, 228], alpha: 255 };
  if (short === 'gold_block') return { rgb: [244, 206, 62], alpha: 255 };
  if (short === 'diamond_block') return { rgb: [98, 228, 224], alpha: 255 };
  if (short === 'emerald_block') return { rgb: [68, 204, 102], alpha: 255 };
  if (short === 'amethyst_block') return { rgb: [148, 96, 198], alpha: 255 };
  if (short === 'chest' || short === 'trapped_chest' || short === 'barrel' || short === 'crafting_table' || short === 'bookshelf' || short === 'chiseled_bookshelf' || short === 'lectern') {
    return { rgb: [152, 112, 62], alpha: 255 };
  }
  if (short === 'furnace' || short === 'blast_furnace' || short === 'smoker' || short === 'dropper' || short === 'dispenser' || short === 'crafter') {
    return { rgb: [108, 110, 114], alpha: 255 };
  }

  // Dyed materials (stained_glass, terracotta, concrete, wool, carpet, bed, candle)
  for (const [colorName, baseRgb] of Object.entries(DYE_COLORS)) {
    if (short.startsWith(`${colorName}_`)) {
      if (short.endsWith('_stained_glass') || short.endsWith('_stained_glass_pane')) {
        return { rgb: baseRgb, alpha: 130 };
      }
      if (short.endsWith('_terracotta')) {
        // Classic Mojang terracotta warm muted tint
        return {
          rgb: [
            Math.round(baseRgb[0] * 0.65 + 145 * 0.35),
            Math.round(baseRgb[1] * 0.65 + 95 * 0.35),
            Math.round(baseRgb[2] * 0.65 + 78 * 0.35),
          ],
          alpha: 255,
        };
      }
      return { rgb: baseRgb, alpha: 255 };
    }
  }
  if (short === 'terracotta') return { rgb: [152, 96, 70], alpha: 255 };

  // Wood families
  for (const [woodName, plankRgb, logRgb] of WOOD_TONES) {
    if (short.includes(woodName)) {
      if (short.includes('stripped_')) return { rgb: tint(plankRgb, -14), alpha: 255 };
      if (short.endsWith('_log') || short.endsWith('_wood') || short.endsWith('_stem') || short.endsWith('_hyphae')) {
        return { rgb: logRgb, alpha: 255 };
      }
      return { rgb: plankRgb, alpha: 255 };
    }
  }

  return { rgb: hashRgb(short), alpha: 255 };
}

export function getBlockColorInfo(state: CanonicalBlockState): BlockColorInfo {
  const short = state.name.replace(/^minecraft:/, '');
  const { rgb, alpha, emissive } = resolveBaseRgb(short);

  let shape: BlockColorInfo['shape'] = 'cube';
  if (short.endsWith('_slab')) {
    shape = state.properties.type === 'top' ? 'slab_top' : state.properties.type === 'double' ? 'cube' : 'slab_bottom';
  } else if (short.endsWith('_stairs')) {
    shape = 'stair';
  } else if (
    short.endsWith('_carpet') ||
    short === 'redstone_wire' ||
    short.endsWith('_pressure_plate') ||
    short.endsWith('rail')
  ) {
    shape = 'flat';
  } else if (
    short.endsWith('_pane') ||
    short === 'iron_bars' ||
    short === 'chain' ||
    short.endsWith('_fence') ||
    short.endsWith('_wall') ||
    short.includes('torch') ||
    short.includes('lantern')
  ) {
    shape = 'thin';
  }

  return {
    r: rgb[0],
    g: rgb[1],
    b: rgb[2],
    alpha,
    shape,
    emissive,
  };
}
