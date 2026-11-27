import { describe, expect, it, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { RawBlocksJson } from '../src/core/types.ts';
import { BlockRegistry } from '../src/core/registry/block-registry.ts';
import { SparseChunkGrid } from '../src/core/sparse-grid.ts';

let registry: BlockRegistry;

beforeAll(() => {
  const raw = JSON.parse(
    readFileSync(resolve(process.cwd(), 'public/mcmeta/blocks.json'), 'utf8')
  ) as RawBlocksJson;
  registry = new BlockRegistry(raw);
});

describe('SparseChunkGrid (16x16x16 sparse chunks for mega-builds)', () => {
  it('stores 500x256x500 structures using only active non-air chunks and extracts tight subgrids', () => {
    const grid = new SparseChunkGrid([500, 256, 500]);
    expect(grid.volume).toBe(64_000_000);
    expect(grid.getActiveChunkCount()).toBe(0);

    const stone = registry.parseBlockState('stone_bricks');
    const planks = registry.parseBlockState('spruce_planks');
    const air = registry.parseBlockState('air');

    // Write blocks near opposite corners of a 500x256x500 world
    for (let x = 10; x < 26; x++) {
      for (let z = 10; z < 26; z++) {
        grid.set(x, 2, z, stone);
      }
    }
    for (let x = 460; x < 480; x++) {
      for (let y = 10; y < 14; y++) {
        grid.set(x, y, 470, planks);
      }
    }
    grid.setTileEntity([465, 11, 470], { id: 'minecraft:chest', items: [{ slot: 0, id: 'diamond', count: 3 }] });

    expect(grid.countNonAir()).toBe(16 * 16 + 20 * 4);
    expect(grid.getActiveChunkCount()).toBeLessThan(12);

    const bounds = grid.getNonAirBounds();
    expect(bounds).toEqual({ min: [10, 2, 10], max: [479, 13, 470] });

    // Extract subgrid containing far wing + tile entity
    const sub = grid.extractSubGrid([460, 10, 470], [479, 13, 470]);
    expect(sub.size).toEqual([20, 4, 1]);
    expect(sub.countNonAir()).toBe(80);
    expect(sub.getTileEntity(5, 1, 0)?.items?.[0].id).toBe('diamond');

    // Setting blocks back to air deletes empty chunks cleanly
    for (let x = 10; x < 26; x++) {
      for (let z = 10; z < 26; z++) {
        grid.set(x, 2, z, air);
      }
    }
    expect(grid.countNonAir()).toBe(80);
    expect(grid.getActiveChunkCount()).toBeLessThan(5);

    const bom = grid.computeBillOfMaterials();
    expect(bom).toEqual([
      {
        block: 'minecraft:spruce_planks',
        item: 'minecraft:spruce_planks',
        count: 80,
        stacks: 1,
        remainder: 16,
        shulkers: 0.05,
      },
    ]);
  });

  it('respects only_air and except masks cleanly inside sparse chunks', () => {
    const grid = new SparseChunkGrid([32, 32, 32]);
    const stone = registry.parseBlockState('stone');
    const wood = registry.parseBlockState('oak_planks');

    expect(grid.set(5, 5, 5, stone)).toBe(true);
    expect(grid.set(5, 5, 5, wood, 'only_air')).toBe(false);
    expect(grid.getName(5, 5, 5)).toBe('minecraft:stone');

    expect(grid.set(5, 5, 5, wood, { except: ['stone'] })).toBe(false);
    expect(grid.set(6, 5, 5, wood, { except: ['stone'] })).toBe(true);
    expect(grid.getName(6, 5, 5)).toBe('minecraft:oak_planks');
  });
});
