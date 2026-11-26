import { describe, expect, it, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { RawBlocksJson } from '../src/core/types.ts';
import {
  BlockRegistry,
  BlockValidationError,
  formatBlockState,
} from '../src/core/registry/block-registry.ts';
import { VoxelGrid } from '../src/core/voxel-grid.ts';
import { transformBlockState, transformCoord } from '../src/core/registry/transform.ts';

let registry: BlockRegistry;

beforeAll(() => {
  const raw = JSON.parse(
    readFileSync(resolve(process.cwd(), 'public/mcmeta/blocks.json'), 'utf8')
  ) as RawBlocksJson;
  registry = new BlockRegistry(raw);
});

describe('BlockRegistry & Alias Normalizer', () => {
  it('loads >1000 vanilla 1.21.4 blocks', () => {
    expect(registry.blockCount).toBeGreaterThan(1000);
  });

  it('normalizes common LLM block aliases and contextual wall variants', () => {
    expect(registry.parseBlockState('grass').name).toBe('minecraft:short_grass');
    expect(registry.parseBlockState('redstone_dust').name).toBe('minecraft:redstone_wire');
    expect(registry.parseBlockState('oak_plank').name).toBe('minecraft:oak_planks');
    expect(registry.parseBlockState('stone_bricks_stairs').name).toBe('minecraft:stone_brick_stairs');

    const wallTorch = registry.parseBlockState('torch[facing=north]');
    expect(wallTorch.name).toBe('minecraft:wall_torch');
    expect(wallTorch.properties.facing).toBe('north');
  });

  it('throws BlockValidationError with valid values on invalid property value', () => {
    expect(() => registry.parseBlockState('oak_stairs[facing=up]')).toThrowError(
      BlockValidationError
    );
    try {
      registry.parseBlockState('oak_stairs[facing=up]');
    } catch (err) {
      const e = err as BlockValidationError;
      expect(e.validValues).toEqual(expect.arrayContaining(['north', 'south', 'east', 'west']));
    }
  });

  it('provides fuzzy Levenshtein suggestions for misspelled blocks', () => {
    expect(() => registry.parseBlockState('minecraft:spruce_brik')).toThrowError(
      BlockValidationError
    );
    try {
      registry.parseBlockState('minecraft:spruce_brik');
    } catch (err) {
      const e = err as BlockValidationError;
      expect(e.suggestions.length).toBeGreaterThan(0);
      expect(e.suggestions.some((s) => s.includes('spruce') || s.includes('brick'))).toBe(true);
    }
  });
});

describe('VoxelGrid & Survival BOM', () => {
  it('keeps air at palette index 0 and computes accurate survival item counts', () => {
    const grid = new VoxelGrid([4, 4, 4]);
    expect(grid.palette[0].name).toBe('minecraft:air');

    grid.set(1, 0, 1, registry.parseBlockState('oak_door[half=lower,facing=south]'));
    grid.set(1, 1, 1, registry.parseBlockState('oak_door[half=upper,facing=south]'));
    grid.set(2, 0, 1, registry.parseBlockState('oak_slab[type=double]'));
    grid.set(3, 0, 1, registry.parseBlockState('wall_torch[facing=east]'));

    const bom = grid.computeBillOfMaterials();
    const doorEntry = bom.find((b) => b.item === 'minecraft:oak_door');
    const slabEntry = bom.find((b) => b.item === 'minecraft:oak_slab');
    const torchEntry = bom.find((b) => b.item === 'minecraft:torch');

    expect(doorEntry?.count).toBe(1);
    expect(slabEntry?.count).toBe(2);
    expect(torchEntry?.count).toBe(1);
  });
});

describe('3D Coordinate & BlockState Transform Engine', () => {
  it('rotates coordinates clockwise around Y within component bounds', () => {
    // 3x2x5 component: (0, 0, 0) rotated 90 CW -> (sz - 1 - 0, 0, 0) = (4, 0, 0)
    expect(transformCoord([0, 1, 0], [3, 2, 5], 90, 'none')).toEqual([4, 1, 0]);
    expect(transformCoord([2, 0, 4], [3, 2, 5], 180, 'none')).toEqual([0, 0, 0]);
  });

  it('rotates stairs 90 CW and flips stair shape on X mirror', () => {
    const stair = registry.parseBlockState('oak_stairs[facing=north,shape=outer_left]');
    const rot90 = transformBlockState(stair, 90, 'none');
    expect(rot90.properties.facing).toBe('east');
    expect(rot90.properties.shape).toBe('outer_left');

    const mirroredX = transformBlockState(stair, 0, 'x');
    expect(mirroredX.properties.facing).toBe('north');
    expect(mirroredX.properties.shape).toBe('outer_right');
  });

  it('rotates log axis and comparator facing accurately', () => {
    const log = registry.parseBlockState('oak_log[axis=x]');
    expect(transformBlockState(log, 90, 'none').properties.axis).toBe('z');
    expect(transformBlockState(log, 180, 'none').properties.axis).toBe('x');

    const comp = registry.parseBlockState('comparator[facing=north]');
    expect(transformBlockState(comp, 90, 'none').properties.facing).toBe('east');
    expect(transformBlockState(comp, 0, 'z').properties.facing).toBe('south');
  });

  it('flips double chest left/right type on mirror', () => {
    const chestNorth = registry.parseBlockState('chest[facing=north,type=left]');
    const mirX = transformBlockState(chestNorth, 0, 'x');
    expect(mirX.properties.facing).toBe('north');
    expect(mirX.properties.type).toBe('right');

    const chestEast = registry.parseBlockState('chest[facing=east,type=left]');
    const mirEastX = transformBlockState(chestEast, 0, 'x');
    expect(mirEastX.properties.facing).toBe('west');
    expect(mirEastX.properties.type).toBe('right');
  });

  it('rotates directional fence properties', () => {
    const fence = registry.parseBlockState('oak_fence[north=true,east=false,south=false,west=false]');
    const rot = transformBlockState(fence, 90, 'none');
    expect(formatBlockState(rot)).toContain('east=true');
    expect(rot.properties.north).toBe('false');
  });
});
