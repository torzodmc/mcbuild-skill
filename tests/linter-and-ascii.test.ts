import { describe, expect, it, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { RawBlocksJson } from '../src/core/types.ts';
import { BlockRegistry } from '../src/core/registry/block-registry.ts';
import { VoxelGrid } from '../src/core/voxel-grid.ts';
import { lintPhysics } from '../src/core/linter/physics-linter.ts';
import { lintRedstone } from '../src/core/linter/redstone-linter.ts';
import { renderAsciiSlice, renderElevationSummary } from '../src/core/ascii/ascii-renderer.ts';

let registry: BlockRegistry;

beforeAll(() => {
  const raw = JSON.parse(
    readFileSync(resolve(process.cwd(), 'public/mcmeta/blocks.json'), 'utf8')
  ) as RawBlocksJson;
  registry = new BlockRegistry(raw);
});

describe('Physics & Redstone Linters', () => {
  it('flags floating gravity blocks, unsupported wall torches, and floating repeaters', () => {
    const grid = new VoxelGrid([6, 6, 6]);
    grid.set(2, 2, 2, registry.parseBlockState('sand'));
    grid.set(1, 2, 1, registry.parseBlockState('wall_torch[facing=north]'));
    grid.set(4, 2, 4, registry.parseBlockState('repeater[facing=south]'));

    const issues = lintPhysics(grid, registry);
    expect(issues.some((i) => i.code === 'GRAVITY_FLOATING' && i.pos[0] === 2)).toBe(true);
    expect(issues.some((i) => i.code === 'UNSUPPORTED_ATTACHMENT' && i.pos[0] === 1)).toBe(true);
    expect(issues.some((i) => i.code === 'UNSUPPORTED_FLOOR_BLOCK' && i.pos[0] === 4)).toBe(true);
  });

  it('flags invalid hopper target, uncontained water source, and piston facing obsidian', () => {
    const grid = new VoxelGrid([7, 5, 7]);
    // Hopper pointing into stone
    grid.set(1, 1, 1, registry.parseBlockState('hopper[facing=east]'));
    grid.set(2, 1, 1, registry.parseBlockState('stone'));
    // Uncontained water source on stone floor next to air
    grid.set(4, 0, 4, registry.parseBlockState('stone'));
    grid.set(4, 1, 4, registry.parseBlockState('water[level=0]'));
    // Piston facing obsidian
    grid.set(1, 1, 5, registry.parseBlockState('piston[facing=east]'));
    grid.set(2, 1, 5, registry.parseBlockState('obsidian'));

    const issues = lintRedstone(grid, registry);
    expect(issues.some((i) => i.code === 'HOPPER_INVALID_TARGET')).toBe(true);
    expect(issues.some((i) => i.code === 'UNCONTAINED_FLUID')).toBe(true);
    expect(issues.some((i) => i.code === 'PISTON_IMMOVABLE_BLOCK')).toBe(true);
  });

  it('does NOT flag valid hopper feeding a chest or comparator-monitored sorter hopper', () => {
    const grid = new VoxelGrid([6, 4, 6]);
    grid.set(1, 1, 1, registry.parseBlockState('hopper[facing=east]'));
    grid.set(2, 1, 1, registry.parseBlockState('chest[facing=south]'));

    grid.set(1, 1, 3, registry.parseBlockState('hopper[facing=east]'));
    grid.set(2, 1, 3, registry.parseBlockState('stone_bricks'));
    grid.set(1, 1, 4, registry.parseBlockState('comparator[facing=north]'));

    const issues = lintRedstone(grid, registry);
    expect(issues.some((i) => i.code === 'HOPPER_INVALID_TARGET')).toBe(false);
  });
});

describe('ASCII Slice & Elevation Renderer', () => {
  it('renders readable coordinate grids and legends', () => {
    const grid = new VoxelGrid([6, 4, 5]);
    grid.set(1, 0, 1, registry.parseBlockState('stone_bricks'));
    grid.set(2, 1, 2, registry.parseBlockState('oak_planks'));
    const slice = renderAsciiSlice(grid, { axis: 'y', index: 0 });
    expect(slice).toContain('Y-SLICE y=0');
    expect(slice).toContain('stone_bricks');
    const elev = renderElevationSummary(grid);
    expect(elev).toContain('SOUTH ELEVATION');
    expect(elev).toContain('EAST ELEVATION');
  });
});
