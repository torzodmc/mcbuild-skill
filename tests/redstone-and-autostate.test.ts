import { describe, expect, it, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { RawBlocksJson } from '../src/core/types.ts';
import { BlockRegistry } from '../src/core/registry/block-registry.ts';
import { parseBuildBlueprint } from '../src/core/schema.ts';
import { compileBlueprint } from '../src/core/compiler/compile.ts';

let registry: BlockRegistry;

beforeAll(() => {
  const raw = JSON.parse(
    readFileSync(resolve(process.cwd(), 'public/mcmeta/blocks.json'), 'utf8')
  ) as RawBlocksJson;
  registry = new BlockRegistry(raw);
});

describe('Redstone Macros, Component Repeat & Auto-State Solver', () => {
  it('compiles a tileable ImpulseSV item sorter slice with accurate diode & hopper orientations', () => {
    const bp = parseBuildBlueprint({
      meta: { name: '4-Slice Sorter Test', mode: 'technical', size: [8, 7, 8] },
      components: {
        sorter_slice: {
          size: [1, 5, 6],
          ops: [
            // Double chest stack at z=0..1, y=0..1
            { op: 'set', pos: [0, 0, 1], block: 'chest[facing=south]' },
            // Hopper at z=2 pointing South into chest at z=1? Wait: z=2 -> z=1 is North!
            {
              op: 'redstone_component',
              kind: 'hopper',
              pos: [0, 0, 2],
              outputsTo: 'north',
            },
            // Filter hopper above at y=1 pointing West/East (away from chest) so comparator reads it
            {
              op: 'redstone_component',
              kind: 'hopper',
              pos: [0, 1, 2],
              outputsTo: 'east',
            },
            // Comparator at z=3 reading North (from filter hopper at z=2)
            {
              op: 'redstone_component',
              kind: 'comparator',
              pos: [0, 1, 3],
              readsFrom: 'north',
              mode: 'compare',
            },
            // Redstone dust at z=4, z=5
            { op: 'set', pos: [0, 0, 3], block: 'stone_bricks' },
            { op: 'set', pos: [0, 0, 4], block: 'stone_bricks' },
            { op: 'set', pos: [0, 0, 5], block: 'stone_bricks' },
            { op: 'set', pos: [0, 1, 4], block: 'redstone_dust' },
            { op: 'set', pos: [0, 1, 5], block: 'redstone_dust' },
            // Repeater at y=0, z=3 pointing North into locking torch block at z=2
            {
              op: 'redstone_component',
              kind: 'repeater',
              pos: [0, 0, 3],
              signalDir: 'north',
              delay: 1,
            },
            { op: 'set', pos: [0, 0, 2], block: 'stone_bricks' },
            { op: 'set', pos: [0, 0, 1], block: 'redstone_torch[facing=north]' },
          ],
        },
      },
      passes: [
        {
          id: 'slices',
          ops: [
            {
              op: 'repeat',
              component: 'sorter_slice',
              at: [1, 1, 1],
              count: [4, 1, 1],
              step: [1, 0, 0],
            },
            {
              op: 'hopper_chain',
              path: [
                [4, 3, 3],
                [3, 3, 3],
                [2, 3, 3],
                [1, 3, 3],
              ],
              into: [0, 3, 3],
            },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    expect(compiled.stats.errorCount).toBe(0);

    // Slice 2 (x = 1 + 2 = 3, base y=1, base z=1)
    const comp = compiled.grid.get(3, 2, 4);
    expect(comp.name).toBe('minecraft:comparator');
    // Comparator facing=north means Mojang reads North
    expect(comp.properties.facing).toBe('north');

    const rep = compiled.grid.get(3, 1, 4);
    expect(rep.name).toBe('minecraft:repeater');
    // Repeater signalDir=north -> Mojang input facing MUST be south!
    expect(rep.properties.facing).toBe('south');

    // Hopper chain points West (-X) into [0, 3, 3]
    expect(compiled.grid.get(2, 3, 3).properties.facing).toBe('west');
    expect(compiled.grid.get(1, 3, 3).properties.facing).toBe('west');
  });

  it('automatically connects fences, corner stairs, and stepping redstone wire while honoring explicit locks', () => {
    const bp = parseBuildBlueprint({
      meta: { name: 'AutoState Test', size: [10, 6, 10] },
      passes: [
        {
          id: 'test',
          ops: [
            // L-shaped fence corner at (2,1,2), (3,1,2), (2,1,3)
            { op: 'set', pos: [2, 1, 2], block: 'oak_fence' },
            { op: 'set', pos: [3, 1, 2], block: 'oak_fence' },
            { op: 'set', pos: [2, 1, 3], block: 'oak_fence' },
            // Explicitly locked fence at (6,1,2) next to (7,1,2)
            { op: 'set', pos: [6, 1, 2], block: 'oak_fence[east=false]' },
            { op: 'set', pos: [7, 1, 2], block: 'oak_fence' },
            // Corner stairs: front neighbor at north (2,1,5) facing west -> (2,1,6) facing north becomes outer_left
            { op: 'set', pos: [2, 1, 6], block: 'oak_stairs[facing=north]' },
            { op: 'set', pos: [2, 1, 5], block: 'oak_stairs[facing=west]' },
            // Redstone step up: wire at (5,1,5), solid block at (6,1,5), wire at (6,2,5)
            { op: 'set', pos: [5, 0, 5], block: 'stone' },
            { op: 'set', pos: [6, 1, 5], block: 'stone' },
            { op: 'set', pos: [5, 1, 5], block: 'redstone_wire' },
            { op: 'set', pos: [6, 2, 5], block: 'redstone_wire' },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    const fenceCorner = compiled.grid.get(2, 1, 2);
    expect(fenceCorner.properties.east).toBe('true');
    expect(fenceCorner.properties.south).toBe('true');
    expect(fenceCorner.properties.north).toBe('false');

    // Explicit lock preserved!
    expect(compiled.grid.get(6, 1, 2).properties.east).toBe('false');
    expect(compiled.grid.get(7, 1, 2).properties.west).toBe('true');

    // Corner stair auto-shaped
    expect(compiled.grid.get(2, 1, 6).properties.shape).toBe('outer_left');

    // Redstone wire climbs up onto (6,2,5)
    expect(compiled.grid.get(5, 1, 5).properties.east).toBe('up');
    expect(compiled.grid.get(6, 2, 5).properties.west).toBe('side');
  });
});
