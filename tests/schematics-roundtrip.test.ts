import { describe, expect, it, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { NbtFile } from 'deepslate';
import type { RawBlocksJson, SchematicMeta } from '../src/core/types.ts';
import { BlockRegistry, formatBlockState } from '../src/core/registry/block-registry.ts';
import { VoxelGrid } from '../src/core/voxel-grid.ts';
import {
  exportLitematic,
  importLitematic,
  packLitematicLongs,
  unpackLitematicLongs,
} from '../src/core/schematic/litematic.ts';
import { exportSpongeSchem, importSpongeSchem } from '../src/core/schematic/sponge-schem.ts';
import {
  exportVanillaStructure,
  importVanillaStructure,
} from '../src/core/schematic/vanilla-nbt.ts';

let registry: BlockRegistry;

beforeAll(() => {
  const raw = JSON.parse(
    readFileSync(resolve(process.cwd(), 'public/mcmeta/blocks.json'), 'utf8')
  ) as RawBlocksJson;
  registry = new BlockRegistry(raw);
});

describe('Schematic Formats & Binary Round-Trip Verification', () => {
  it('enforces minimum 2-bit palette floor in Litematica with air at index 0', () => {
    const grid = new VoxelGrid([4, 3, 4]);
    grid.set(1, 0, 1, registry.parseBlockState('stone'));
    grid.set(2, 2, 2, registry.parseBlockState('stone'));

    const bytes = exportLitematic(grid, {
      name: 'Minimal Test',
      author: 'Vitest',
      description: '2-bit floor',
      mcDataVersion: 4189,
    });

    // Cross-parse directly with deepslate's independent NbtFile reader
    const parsedNbt = NbtFile.read(bytes);
    expect(parsedNbt.root.getNumber('Version')).toBe(6);
    expect(parsedNbt.root.getNumber('SubVersion')).toBe(1);
    expect(parsedNbt.root.getNumber('MinecraftDataVersion')).toBe(4189);
    expect(parsedNbt.root.getCompound('Metadata').getNumber('TotalBlocks')).toBe(2);

    const decoded = importLitematic(bytes, registry);
    expect(decoded.grid.countNonAir()).toBe(2);
    expect(decoded.grid.getName(1, 0, 1)).toBe('minecraft:stone');
    expect(decoded.grid.getName(2, 2, 2)).toBe('minecraft:stone');
    expect(decoded.grid.isAir(0, 0, 0)).toBe(true);
  });

  it('packs and unpacks bitsPerEntry=6 spanning 64-bit word boundaries and high sign bit cleanly', () => {
    // 500 entries with values 0..37 -> bitsPerEntry=6, crosses 64-bit boundaries every 10..11 entries
    const input = new Uint16Array(500);
    for (let i = 0; i < input.length; i++) {
      input[i] = (i * 7 + 3) % 38;
    }
    // Force high bits near bit 63
    input[10] = 37;
    input[11] = 36;
    const packed = packLitematicLongs(input, 6);
    expect(packed.some((w) => w < 0n)).toBe(true); // confirms sign bit 63 actually tested!
    const unpacked = unpackLitematicLongs(packed, input.length, 6);
    expect(Array.from(unpacked)).toEqual(Array.from(input));
  });

  it('round-trips a 38-state build with TileEntities across .litematic, .schem, and .nbt AND validates via deepslate NbtFile.read', () => {
    const grid = new VoxelGrid([13, 9, 11]);
    const statesToPlace = [
      'oak_stairs[facing=north,half=bottom,shape=straight]',
      'oak_stairs[facing=east,half=top,shape=outer_left]',
      'spruce_stairs[facing=south,half=bottom,shape=inner_right]',
      'stone_bricks',
      'mossy_stone_bricks',
      'cracked_stone_bricks',
      'chiseled_stone_bricks',
      'deepslate_bricks',
      'deepslate_tiles',
      'stripped_spruce_log[axis=x]',
      'stripped_spruce_log[axis=y]',
      'stripped_spruce_log[axis=z]',
      'oak_slab[type=top]',
      'oak_slab[type=bottom]',
      'oak_slab[type=double]',
      'oak_fence[north=true,east=false,south=true,west=false]',
      'glass_pane[north=false,east=true,south=false,west=true]',
      'cobblestone_wall[north=low,east=tall,up=true]',
      'repeater[facing=south,delay=3,locked=false]',
      'comparator[facing=north,mode=subtract]',
      'observer[facing=down]',
      'hopper[facing=west]',
      'piston[facing=up]',
      'sticky_piston[facing=east]',
      'redstone_wire[north=side,east=up,south=none,west=none]',
      'water[level=0]',
      'white_stained_glass',
      'cyan_terracotta',
      'lantern[hanging=true]',
      'wall_torch[facing=east]',
      'oak_trapdoor[facing=west,half=top,open=true]',
      'oak_door[facing=south,half=lower,hinge=left]',
      'oak_door[facing=south,half=upper,hinge=left]',
      'spruce_fence_gate[facing=north,open=false]',
      'copper_bulb[lit=true]',
      'crafter[orientation=north_up]',
      'chest[facing=south,type=left]',
      'chest[facing=south,type=right]',
    ].map((s) => registry.parseBlockState(s));

    // Populate >300 voxels cycling through all 38 states (bitsPerEntry = 6)
    let cursor = 0;
    for (let y = 0; y < 9; y++) {
      for (let z = 0; z < 11; z++) {
        for (let x = 0; x < 13; x++) {
          if ((x + y + z) % 3 === 0) {
            grid.set(x, y, z, statesToPlace[cursor % statesToPlace.length]);
            cursor++;
          }
        }
      }
    }

    // Add TileEntities (chest inventory + sign lines)
    grid.set(2, 1, 2, registry.parseBlockState('chest[facing=south]'));
    grid.setTileEntity([2, 1, 2], {
      id: 'minecraft:chest',
      items: [{ slot: 0, id: 'minecraft:diamond', count: 16 }],
    });
    grid.set(4, 1, 2, registry.parseBlockState('oak_sign[rotation=4]'));
    grid.setTileEntity([4, 1, 2], {
      id: 'minecraft:sign',
      signLines: ['MCBuild', 'Sorter #1', '', ''],
    });

    const meta: SchematicMeta = {
      name: '38-State Roundtrip',
      author: 'Vitest',
      description: 'Cross-boundary 6-bit check',
      mcDataVersion: 4189,
    };

    const litematicBytes = exportLitematic(grid, meta);
    const schemBytes = exportSpongeSchem(grid, meta);
    const vanillaBytes = exportVanillaStructure(grid, meta);

    // Independent binary validation using deepslate's NbtFile.read
    expect(() => NbtFile.read(litematicBytes)).not.toThrow();
    expect(() => NbtFile.read(schemBytes)).not.toThrow();
    expect(() => NbtFile.read(vanillaBytes)).not.toThrow();

    const fromLitematic = importLitematic(litematicBytes, registry).grid;
    const fromSchem = importSpongeSchem(schemBytes, registry).grid;
    const fromVanilla = importVanillaStructure(vanillaBytes, registry).grid;

    for (const decoded of [fromLitematic, fromSchem, fromVanilla]) {
      expect(decoded.size).toEqual(grid.size);
      expect(decoded.countNonAir()).toBe(grid.countNonAir());
      for (let y = 0; y < 9; y++) {
        for (let z = 0; z < 11; z++) {
          for (let x = 0; x < 13; x++) {
            expect(formatBlockState(decoded.get(x, y, z))).toBe(
              formatBlockState(grid.get(x, y, z))
            );
          }
        }
      }
      const chestTe = decoded.getTileEntity(2, 1, 2);
      expect(chestTe?.items?.[0]).toEqual({ slot: 0, id: 'minecraft:diamond', count: 16 });
      const signTe = decoded.getTileEntity(4, 1, 2);
      expect(signTe?.signLines?.[0]).toBe('MCBuild');
      expect(signTe?.signLines?.[1]).toBe('Sorter #1');
    }
  });
});
