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

describe('Task 1: Visual 3D ASCII layers op & shorthand layer components', () => {
  it('compiles layers op with skip (.), explicit air carve (_), $palette refs, and rotate/mirror', () => {
    const bp = parseBuildBlueprint({
      version: '1.2',
      meta: { name: 'Layers Test', size: [12, 8, 12] },
      palettes: {
        $base: 'polished_blackstone',
      },
      passes: [
        {
          id: 'p1_floor',
          ops: [{ op: 'box', from: [0, 0, 0], to: [11, 1, 11], block: 'stone' }],
        },
        {
          id: 'p2_layers',
          ops: [
            {
              op: 'layers',
              at: [2, 1, 2],
              key: {
                B: '$base',
                S: 'oak_stairs[facing=north]',
                L: 'sea_lantern',
              },
              layers: [
                ['B_B', '.S.'],
                ['.L.', '...'],
              ],
            },
            {
              op: 'layers',
              at: [7, 2, 2],
              rotate: 90,
              key: {
                S: 'oak_stairs[facing=north]',
                P: 'oak_planks',
              },
              layers: [['PS']],
            },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    const g = compiled.grid;

    // '.' preserved existing stone at [2,1,3] and [4,1,3]
    expect(g.getName(2, 1, 3)).toBe('minecraft:stone');
    expect(g.getName(4, 1, 3)).toBe('minecraft:stone');
    // '_' carved explicit air into stone at [3,1,2]
    expect(g.isAir(3, 1, 2)).toBe(true);
    // '$base' resolved at [2,1,2] and [4,1,2]
    expect(g.getName(2, 1, 2)).toBe('minecraft:polished_blackstone');
    expect(g.getName(4, 1, 2)).toBe('minecraft:polished_blackstone');
    // Stairs placed at [3,1,3] facing north
    expect(g.get(3, 1, 3).name).toBe('minecraft:oak_stairs');
    expect(g.get(3, 1, 3).properties.facing).toBe('north');
    // Second layer sea_lantern at [3,2,2]
    expect(g.getName(3, 2, 2)).toBe('minecraft:sea_lantern');

    // Rotated 90° clockwise: size [2,1,1] -> [1,1,2]; P at (0,0,0)->(0,0,0), S at (1,0,0)->(0,0,1) facing east
    expect(g.getName(7, 2, 2)).toBe('minecraft:oak_planks');
    expect(g.get(7, 2, 3).name).toBe('minecraft:oak_stairs');
    expect(g.get(7, 2, 3).properties.facing).toBe('east');
  });

  it('supports shorthand { key, layers, front } components with uneven row lengths via place', () => {
    const bp = parseBuildBlueprint({
      version: '1.2',
      meta: { name: 'Shorthand Comp', size: [10, 8, 10] },
      components: {
        cyber_desk: {
          front: 'south',
          key: {
            B: 'deepslate_bricks',
            C: 'cyan_stained_glass',
            L: 'lantern',
          },
          layers: [
            ['BBB', 'B'],
            ['.C', ''],
            ['.L'],
          ],
        },
      },
      passes: [
        {
          id: 'p1',
          ops: [{ op: 'place', component: 'cyber_desk', at: [2, 1, 2], rotate: 0 }],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    const g = compiled.grid;
    expect(g.getName(2, 1, 2)).toBe('minecraft:deepslate_bricks');
    expect(g.getName(4, 1, 2)).toBe('minecraft:deepslate_bricks');
    expect(g.getName(2, 1, 3)).toBe('minecraft:deepslate_bricks');
    expect(g.isAir(3, 1, 3)).toBe(true);
    expect(g.getName(3, 2, 2)).toBe('minecraft:cyan_stained_glass');
    expect(g.getName(3, 3, 2)).toBe('minecraft:lantern');
  });

  it('throws a clear error naming the unknown symbol and (layer, row, col)', () => {
    const bp = parseBuildBlueprint({
      version: '1.2',
      meta: { name: 'Bad Symbol', size: [6, 6, 6] },
      passes: [
        {
          id: 'p1',
          ops: [
            {
              op: 'layers',
              at: [1, 1, 1],
              key: { B: 'stone' },
              layers: [['BX']],
            },
          ],
        },
      ],
    });

    expect(() => compileBlueprint(bp, registry)).toThrow(/X.*layer 0.*row 0.*col 1/i);
  });
});
