import { describe, expect, it, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { RawBlocksJson } from '../src/core/types.ts';
import { evalIntExpr, evalNumExpr } from '../src/core/expr.ts';
import { BlockRegistry } from '../src/core/registry/block-registry.ts';
import { parseBuildBlueprint } from '../src/core/schema.ts';
import { compileBlueprint } from '../src/core/compiler/compile.ts';
import { CompileContext } from '../src/core/compiler/compile-context.ts';
import { VoxelGrid } from '../src/core/voxel-grid.ts';
import { executeConeOrPyramidOp, executeSphereOrDomeOp } from '../src/core/compiler/ops-primitives.ts';
import {
  executeCompoundRoofOp,
  executeGableRoofOp,
  executeSpiralStairsOp,
} from '../src/core/compiler/ops-architecture.ts';

let registry: BlockRegistry;

beforeAll(() => {
  const raw = JSON.parse(
    readFileSync(resolve(process.cwd(), 'public/mcmeta/blocks.json'), 'utf8')
  ) as RawBlocksJson;
  registry = new BlockRegistry(raw);
});

/** Flood-fills 6-connected air from an interior seed to prove a shell cannot leak out. */
function canEscapeByAir6Connected(
  grid: VoxelGrid,
  seedX: number,
  seedY: number,
  seedZ: number,
  minWalkY = 1
): boolean {
  const [sx, sy, sz] = grid.size;
  const visited = new Uint8Array(sx * sy * sz);
  const queue: number[] = [];
  if (!grid.isAir(seedX, seedY, seedZ)) return true;

  const startIdx = grid.index(seedX, seedY, seedZ);
  visited[startIdx] = 1;
  queue.push(startIdx);

  const dirs = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    const rem = idx % (sx * sz);
    const y = Math.floor(idx / (sx * sz));
    const z = Math.floor(rem / sx);
    const x = rem % sx;

    if (x === 0 || x === sx - 1 || z === 0 || z === sz - 1 || y === sy - 1) {
      return true;
    }

    for (const [dx, dy, dz] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      const nz = z + dz;
      if (ny < minWalkY) continue;
      if (!grid.inBounds(nx, ny, nz)) return true;
      const nIdx = grid.index(nx, ny, nz);
      if (visited[nIdx]) continue;
      if (!grid.isAir(nx, ny, nz)) continue;
      visited[nIdx] = 1;
      queue.push(nIdx);
    }
  }
  return false;
}

describe('v2 DSL: Arithmetic Expressions, Zones, Except Masks & Clearance', () => {
  it('evaluates safe arithmetic formulas without eval and rejects unknown identifiers', () => {
    expect(evalNumExpr('$h * 2 + 1', { h: 6 })).toBe(13);
    expect(evalIntExpr('floor($w / 2) + max(2, $x - 4)', { w: 7, x: 10 })).toBe(9);
    expect(evalIntExpr('-3 + abs(-5)', {})).toBe(2);
    expect(() => evalNumExpr('$unknown + 1', { h: 6 })).toThrow();
    expect(() => evalNumExpr('process.exit(1)', {})).toThrow();
  });

  it('compiles vars, zones, and in_zone relative coordinates cleanly', () => {
    const bp = parseBuildBlueprint({
      version: '1.1',
      meta: { name: 'Zones Test', size: [16, 12, 16] },
      vars: { w: 10, h: 6 },
      zones: {
        wing: {
          kind: 'room',
          from: [2, 1, 2],
          to: ['$w + 1', '$h', 9],
          floorY: 1,
          height: '$h',
        },
      },
      palettes: {
        $wall: 'stone_bricks',
      },
      passes: [
        {
          id: 'frame',
          ops: [
            {
              op: 'in_zone',
              zone: 'wing',
              ops: [
                { op: 'set', pos: [0, 0, 0], block: '$wall' },
                { op: 'set', pos: ['$zw - 1', '$zh - 1', '$zd - 1'], block: '$wall' },
                { op: 'set', pos: ['$zcx', 1, '$zcz'], block: 'lantern' },
              ],
            },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    expect(compiled.zones.wing.from).toEqual([2, 1, 2]);
    expect(compiled.zones.wing.to).toEqual([11, 6, 9]);
    expect(compiled.grid.get(2, 1, 2).name).toBe('minecraft:stone_bricks');
    expect(compiled.grid.get(11, 6, 9).name).toBe('minecraft:stone_bricks');
    expect(compiled.grid.get(6, 2, 5).name).toBe('minecraft:lantern');
  });

  it('respects mask.except with palette references', () => {
    const bp = parseBuildBlueprint({
      version: '1.1',
      meta: { name: 'Except Mask', size: [8, 6, 8] },
      palettes: {
        $roof: 'spruce_stairs',
      },
      passes: [
        {
          id: 'p1',
          ops: [
            { op: 'box', from: [1, 1, 1], to: [5, 1, 5], block: 'cobblestone' },
            { op: 'set', pos: [2, 1, 2], block: '$roof' },
            { op: 'set', pos: [3, 1, 3], block: 'stripped_oak_log' },
            {
              op: 'box',
              from: [1, 1, 1],
              to: [5, 1, 5],
              block: 'air',
              mask: { except: ['$roof', 'stripped_oak_log'] },
            },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    expect(compiled.grid.get(2, 1, 2).name).toBe('minecraft:spruce_stairs');
    expect(compiled.grid.get(3, 1, 3).name).toBe('minecraft:stripped_oak_log');
    expect(compiled.grid.isAir(1, 1, 1)).toBe(true);
    expect(compiled.grid.isAir(4, 1, 4)).toBe(true);
  });

  it('blocks writes into protected clearance zones and emits CLEARANCE_COLLISION', () => {
    const bp = parseBuildBlueprint({
      version: '1.1',
      meta: { name: 'Clearance Test', size: [10, 8, 10] },
      passes: [
        {
          id: 'p1',
          ops: [
            {
              op: 'clearance',
              from: [3, 1, 3],
              to: [4, 3, 4],
              label: 'doorway',
              enforce: 'block',
            },
            {
              op: 'box',
              from: [2, 1, 2],
              to: [5, 3, 5],
              block: 'stone',
            },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    expect(compiled.grid.get(2, 1, 2).name).toBe('minecraft:stone');
    expect(compiled.grid.isAir(3, 2, 3)).toBe(true);
    expect(compiled.grid.isAir(4, 3, 4)).toBe(true);
    expect(compiled.issues.some((i) => i.code === 'CLEARANCE_COLLISION')).toBe(true);
  });
});

describe('v2 Watertight Geometry & Playable Staircases', () => {
  it('spiral_stairs fills gap-free annular treads, floor landings, headroom & protected shaft', () => {
    const grid = new VoxelGrid([13, 16, 13]);
    const ctx = new CompileContext(registry, {}, {});
    executeSpiralStairsOp(
      grid,
      {
        op: 'spiral_stairs',
        center: [6, 1, 6],
        height: 9,
        radius: 2,
        clockwise: true,
        floors: [1, 7],
        pillarBlock: 'stone_bricks',
        stairsBlock: 'spruce_stairs',
        slabBlock: 'spruce_slab',
        railingBlock: 'oak_fence',
        protectClearance: true,
      },
      ctx,
      1
    );

    // Count walkable tread/landing blocks at each y and verify 3-block headroom above each
    for (let dy = 0; dy < 9; dy++) {
      const stepY = 1 + dy;
      let treads = 0;
      for (let z = 3; z <= 9; z++) {
        for (let x = 3; x <= 9; x++) {
          if (x === 6 && z === 6) continue;
          const b = grid.get(x, stepY, z);
          const isWalkableTread =
            (b.name === 'minecraft:spruce_stairs' && b.properties.half !== 'top') ||
            (b.name === 'minecraft:spruce_slab' && b.properties.type !== 'top');
          if (isWalkableTread) {
            treads++;
            expect(
              grid.get(x, stepY + 1, z).name,
              `blocked 1 above [${x}, ${stepY}, ${z}] (${b.name})`
            ).toBe('minecraft:air');
            expect(grid.isAir(x, stepY + 2, z)).toBe(true);
            expect(grid.isAir(x, stepY + 3, z)).toBe(true);
          }
        }
      }
      expect(treads).toBeGreaterThanOrEqual(1);
    }

    // Attempt to overwrite shaft with upper floor blocks -> blocked by protected clearance
    ctx.placeSpec(grid, 6, 4, 5, 'oak_planks', 1);
    expect(ctx.warnings.some((w) => w.code === 'CLEARANCE_COLLISION')).toBe(true);
  });

  it('hollow concave cone and hollow dome have zero 6-connected air leaks through roof shell', () => {
    // 1) Concave cone (curve = 0.5) sealed around base y=1..2
    const coneGrid = new VoxelGrid([17, 24, 17]);
    const ctx1 = new CompileContext(registry, {}, {});
    for (let x = 2; x <= 14; x++) {
      for (let z = 2; z <= 14; z++) {
        coneGrid.set(x, 0, z, registry.parseBlockState('stone'));
      }
    }
    executeConeOrPyramidOp(
      coneGrid,
      {
        op: 'cone',
        baseCenter: [8, 1, 8],
        radius: 6,
        height: 16,
        hollow: true,
        curve: 0.5,
        block: 'deepslate_tiles',
      },
      ctx1,
      1
    );
    expect(canEscapeByAir6Connected(coneGrid, 8, 2, 8)).toBe(false);

    // 2) Hollow dome sealed at equator y=1
    const domeGrid = new VoxelGrid([17, 16, 17]);
    const ctx2 = new CompileContext(registry, {}, {});
    for (let x = 2; x <= 14; x++) {
      for (let z = 2; z <= 14; z++) {
        domeGrid.set(x, 0, z, registry.parseBlockState('stone'));
      }
    }
    executeSphereOrDomeOp(
      domeGrid,
      {
        op: 'dome',
        center: [8, 1, 8],
        radius: 6,
        hollow: true,
        thickness: 1.1,
        hemisphere: 'top',
        block: 'copper_block',
      },
      ctx2,
      1
    );
    expect(canEscapeByAir6Connected(domeGrid, 8, 2, 8)).toBe(false);
  });

  it('gable_roof places backingBlock underlay and suppresses overhang/wall on openGables', () => {
    const grid = new VoxelGrid([15, 14, 15]);
    const ctx = new CompileContext(registry, {}, {});
    executeGableRoofOp(
      grid,
      {
        op: 'gable_roof',
        from: [3, 5, 3],
        to: [11, 5, 11],
        ridgeAxis: 'z',
        pitch: 'normal',
        overhang: 1,
        stairsBlock: 'spruce_stairs',
        slabBlock: 'spruce_slab',
        gableWallBlock: 'white_terracotta',
        backingBlock: 'spruce_planks',
        openGables: ['south'],
        watertight: true,
      },
      ctx,
      7
    );

    // North end has overhang (z=2; at x=5 dist=3 so y=5+3=8, at x=7 apex y=10) and gable wall (z=3)
    expect(grid.isAir(5, 8, 2)).toBe(false);
    expect(grid.isAir(7, 10, 2)).toBe(false);
    expect(grid.get(7, 7, 3).name).toBe('minecraft:white_terracotta');

    // South end (openGables: ['south']) has NO overhang at z=12 and NO solid gable wall at z=11
    expect(grid.isAir(5, 8, 12)).toBe(true);
    expect(grid.isAir(7, 10, 12)).toBe(true);
    expect(grid.isAir(7, 7, 11)).toBe(true);

    // Solid backing sits directly beneath interior slope stairs (at x=5, slopeY=8 -> y-1=7)
    expect(grid.get(5, 7, 7).name).toBe('minecraft:spruce_planks');
  });

  it('compound_roof unifies intersecting L-shaped wings cleanly without stray interior eaves', () => {
    const grid = new VoxelGrid([22, 18, 22]);
    const ctx = new CompileContext(registry, {}, {});

    // Floor + shared L-shaped walls up to y=4
    for (let z = 3; z <= 16; z++) {
      for (let x = 3; x <= 11; x++) {
        grid.set(x, 0, z, registry.parseBlockState('stone'));
        if (x === 3 || x === 11 || z === 3 || z === 16) {
          if (!(x === 11 && z >= 5 && z <= 13)) {
            for (let y = 1; y <= 4; y++) {
              grid.set(x, y, z, registry.parseBlockState('stone_bricks'));
            }
          }
        }
      }
    }
    for (let z = 5; z <= 13; z++) {
      for (let x = 11; x <= 17; x++) {
        grid.set(x, 0, z, registry.parseBlockState('stone'));
        if (x === 17 || z === 5 || z === 13) {
          for (let y = 1; y <= 4; y++) {
            grid.set(x, y, z, registry.parseBlockState('stone_bricks'));
          }
        }
      }
    }

    executeCompoundRoofOp(
      grid,
      {
        op: 'compound_roof',
        sections: [
          { from: [3, 5, 3], to: [11, 5, 16], ridgeAxis: 'z', style: 'gable', pitch: 'normal', overhang: 1 },
          { from: [11, 5, 5], to: [17, 5, 13], ridgeAxis: 'x', style: 'gable', pitch: 'normal', overhang: 1 },
        ],
        stairsBlock: 'spruce_stairs',
        slabBlock: 'spruce_slab',
        gableWallBlock: 'white_terracotta',
        backingBlock: 'spruce_planks',
      },
      ctx,
      1
    );

    // Interior L-junction at [11, 6, 9] must NOT have stray cross-gable blocking it
    expect(grid.isAir(11, 6, 9)).toBe(true);
    // Entire interior L-attic must be completely watertight (no sky leak out above walls)
    expect(canEscapeByAir6Connected(grid, 7, 3, 9)).toBe(false);
    expect(canEscapeByAir6Connected(grid, 14, 3, 9)).toBe(false);
  });
});
