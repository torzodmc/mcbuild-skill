import { describe, expect, it, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { RawBlocksJson } from '../src/core/types.ts';
import { BlockRegistry } from '../src/core/registry/block-registry.ts';
import { VoxelGrid } from '../src/core/voxel-grid.ts';
import { parseBuildBlueprint, BlueprintValidationError } from '../src/core/schema.ts';
import { CompileContext } from '../src/core/compiler/compile-context.ts';
import { executeBoxOp, executeBezierTubeOp } from '../src/core/compiler/ops-primitives.ts';
import {
  executeDoorOp,
  executeGableRoofOp,
  executeStairsRunOp,
} from '../src/core/compiler/ops-architecture.ts';

let registry: BlockRegistry;

beforeAll(() => {
  const raw = JSON.parse(
    readFileSync(resolve(process.cwd(), 'public/mcmeta/blocks.json'), 'utf8')
  ) as RawBlocksJson;
  registry = new BlockRegistry(raw);
});

describe('Blueprint Zod Schema', () => {
  it('validates minimal blueprint and rejects malformed ops with clear paths', () => {
    const valid = parseBuildBlueprint({
      meta: { name: 'Test', size: [5, 5, 5] },
      passes: [{ id: 'p1', ops: [{ op: 'set', pos: [0, 0, 0], block: 'stone' }] }],
    });
    expect(valid.version).toBe('1.0');

    expect(() =>
      parseBuildBlueprint({
        meta: { name: 'Bad', size: [5, 5, 5] },
        passes: [{ id: 'p1', ops: [{ op: 'set', pos: [0, 0], block: 'stone' }] }],
      })
    ).toThrowError(BlueprintValidationError);
  });
});

describe('Geometric Primitives & Architectural Ops', () => {
  it('box mode=frame sets vertical pillars axis=y and horizontal beams axis=x/z', () => {
    const grid = new VoxelGrid([9, 6, 9]);
    const ctx = new CompileContext(registry, {}, {});
    executeBoxOp(
      grid,
      {
        op: 'box',
        from: [0, 0, 0],
        to: [8, 5, 8],
        mode: 'frame',
        wallThickness: 1,
        block: 'stripped_spruce_log',
      },
      ctx,
      1
    );

    // Corner pillar middle y=2 -> axis=y
    expect(grid.get(0, 2, 0).properties.axis).toBe('y');
    // Top X beam middle x=4 -> axis=x
    expect(grid.get(4, 5, 0).properties.axis).toBe('x');
    // Top Z beam middle z=4 -> axis=z
    expect(grid.get(0, 5, 4).properties.axis).toBe('z');
    // Interior must stay air
    expect(grid.isAir(4, 2, 4)).toBe(true);
  });

  it('gable_roof orients left/right slopes, soffit eaves, ridge cap, and end gables', () => {
    const grid = new VoxelGrid([13, 14, 13]);
    const ctx = new CompileContext(registry, {}, {});
    executeGableRoofOp(
      grid,
      {
        op: 'gable_roof',
        from: [2, 5, 2],
        to: [10, 5, 10],
        ridgeAxis: 'z',
        pitch: 'normal',
        overhang: 1,
        stairsBlock: 'spruce_stairs',
        slabBlock: 'spruce_slab',
        gableWallBlock: 'white_terracotta',
      },
      ctx,
      42
    );

    // Total X span with overhang=1 is 1..11, center ridge at x=6
    const westEave = grid.get(1, 5, 6);
    expect(westEave.name).toBe('minecraft:spruce_stairs');
    expect(westEave.properties.facing).toBe('east');
    expect(westEave.properties.half).toBe('bottom');

    // Upside-down soffit corbel directly under overhang eave
    const westSoffit = grid.get(1, 4, 6);
    expect(westSoffit.name).toBe('minecraft:spruce_stairs');
    expect(westSoffit.properties.half).toBe('top');

    const eastSlope = grid.get(9, 7, 6);
    expect(eastSlope.name).toBe('minecraft:spruce_stairs');
    expect(eastSlope.properties.facing).toBe('west');

    // Apex ridge slab at x=6, y=5 + 5 = 10
    const ridge = grid.get(6, 10, 6);
    expect(ridge.name).toBe('minecraft:spruce_slab');
    expect(ridge.properties.type).toBe('bottom');

    // Gable wall infill at z=2 end wall
    expect(grid.get(6, 7, 2).name).toBe('minecraft:white_terracotta');
  });

  it('door places lower and upper halves atomically', () => {
    const grid = new VoxelGrid([5, 5, 5]);
    const ctx = new CompileContext(registry, {}, {});
    executeDoorOp(
      grid,
      {
        op: 'door',
        pos: [2, 1, 0],
        block: 'spruce_door',
        facing: 'south',
        hinge: 'right',
        open: false,
      },
      ctx,
      1
    );
    expect(grid.get(2, 1, 0).properties.half).toBe('lower');
    expect(grid.get(2, 2, 0).properties.half).toBe('upper');
    expect(grid.get(2, 2, 0).properties.hinge).toBe('right');
  });

  it('stairs_run clears headroom above each step', () => {
    const grid = new VoxelGrid([8, 8, 5]);
    const ctx = new CompileContext(registry, {}, {});
    // Pre-fill wall above stairs to prove headroom clearing works
    for (let x = 0; x < 8; x++) {
      for (let y = 0; y < 8; y++) {
        grid.set(x, y, 2, registry.parseBlockState('stone'));
      }
    }
    executeStairsRunOp(
      grid,
      {
        op: 'stairs_run',
        from: [1, 1, 2],
        direction: 'east',
        steps: 4,
        width: 1,
        stairsBlock: 'oak_stairs',
        headroomClear: 3,
      },
      ctx,
      1
    );
    expect(grid.get(1, 1, 2).name).toBe('minecraft:oak_stairs');
    expect(grid.get(4, 4, 2).properties.facing).toBe('east');
    expect(grid.isAir(2, 3, 2)).toBe(true);
    expect(grid.isAir(2, 4, 2)).toBe(true);
    expect(grid.isAir(2, 5, 2)).toBe(true);
  });

  it('bezier_tube builds continuous 3D curve', () => {
    const grid = new VoxelGrid([12, 14, 12]);
    const ctx = new CompileContext(registry, {}, {});
    executeBezierTubeOp(
      grid,
      {
        op: 'bezier_tube',
        points: [
          [2, 0, 2],
          [2, 7, 2],
          [9, 10, 9],
        ],
        radiusStart: 1.5,
        radiusEnd: 0.6,
        block: 'oak_log',
      },
      ctx,
      1
    );
    expect(grid.get(2, 0, 2).name).toBe('minecraft:oak_log');
    expect(grid.get(9, 10, 9).name).toBe('minecraft:oak_log');
    expect(grid.countNonAir()).toBeGreaterThan(20);
  });
});
