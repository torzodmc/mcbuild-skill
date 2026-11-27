import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { RawBlocksJson } from '../src/core/types.ts';
import { BlockRegistry } from '../src/core/registry/block-registry.ts';
import { parseBuildBlueprint } from '../src/core/schema.ts';
import {
  compileBlueprint,
  compileBlueprintWithAreasSync,
} from '../src/core/compiler/compile.ts';

let registry: BlockRegistry;

beforeAll(() => {
  const raw = JSON.parse(
    readFileSync(resolve(process.cwd(), 'public/mcmeta/blocks.json'), 'utf8')
  ) as RawBlocksJson;
  registry = new BlockRegistry(raw);
});

describe('Area Partitioning, Boundary Clipping & Shell Lock', () => {
  it('enforces clip="bounds" and clip="interior" inside in_zone without spilling to adjacent rooms', () => {
    const bp = parseBuildBlueprint({
      version: '1.1',
      meta: { name: 'Boundary Clip Test', size: [20, 8, 12], mode: 'aesthetic' },
      zones: {
        room_a: { kind: 'room', from: [2, 1, 2], to: [8, 5, 8], floorY: 1 },
        room_b: { kind: 'room', from: [9, 1, 2], to: [15, 5, 8], floorY: 1 },
      },
      passes: [
        {
          id: 'decorate_clipped',
          ops: [
            {
              op: 'in_zone',
              zone: 'room_a',
              clip: 'bounds',
              ops: [
                { op: 'set', pos: [1, 1, 1], block: 'oak_planks' },
                // Spills outside room_a right into room_b at world [10, 2, 3]
                { op: 'set', pos: [8, 1, 1], block: 'gold_block' },
              ],
            },
            {
              op: 'in_zone',
              zone: 'room_b',
              clip: 'interior',
              ops: [
                // Valid interior spot [1, 0, 1] -> world [10, 1, 3]
                { op: 'set', pos: [1, 0, 1], block: 'emerald_block' },
                // Border coordinate [0, 0, 1] -> rejected under clip="interior"
                { op: 'set', pos: [0, 0, 1], block: 'diamond_block' },
              ],
            },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    // Valid interior blocks succeeded
    expect(compiled.grid.getName(3, 2, 3)).toBe('minecraft:oak_planks');
    expect(compiled.grid.getName(10, 1, 3)).toBe('minecraft:emerald_block');
    // Out-of-bounds spilled blocks were blocked cleanly
    expect(compiled.grid.isAir(10, 2, 3)).toBe(true);
    expect(compiled.grid.isAir(9, 1, 3)).toBe(true);

    const violations = compiled.issues.filter((i) => i.code === 'ZONE_BOUNDARY_VIOLATION');
    expect(violations.length).toBe(2);
    expect(violations.every((v) => v.severity === 'error')).toBe(true);
  });

  it('enforces protectShell=true and protectOpenings so room furnishing never breaks walls or doors', () => {
    const bp = parseBuildBlueprint({
      version: '1.1',
      meta: { name: 'Shell Lock Test', size: [16, 8, 16], mode: 'aesthetic' },
      zones: {
        study: {
          kind: 'room',
          from: [2, 1, 2],
          to: [8, 5, 8],
          floorY: 1,
          openings: [{ id: 'entry_door', pos: [5, 1, 8], facing: 'south', kind: 'door' }],
        },
      },
      passes: [
        {
          id: '1_shell',
          ops: [
            { op: 'box', from: [2, 0, 2], to: [8, 0, 8], block: 'stone_bricks' },
            { op: 'box', from: [2, 1, 2], to: [8, 5, 8], mode: 'walls', block: 'stone_bricks' },
            { op: 'door', pos: [5, 1, 8], block: 'oak_door', facing: 'south' },
          ],
        },
        {
          id: '2_furnish_locked',
          ops: [
            {
              op: 'in_zone',
              zone: 'study',
              clip: 'bounds',
              protectShell: true,
              protectOpenings: true,
              ops: [
                // Attempt to overwrite locked stone wall at world [2, 2, 5] -> local [0, 1, 3]
                { op: 'set', pos: [0, 1, 3], block: 'oak_planks' },
                // Attempt to drop chest right in front of protected door inside room -> local [3, 0, 5] => world [5, 1, 7]
                { op: 'set', pos: [3, 0, 5], block: 'chest[facing=north]' },
                // Harmless only_air fill should skip wall silently with no shell error
                { op: 'plane', from: [0, 0, 0], to: [6, 0, 6], block: 'red_carpet', mask: 'only_air' },
              ],
            },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    expect(compiled.grid.getName(2, 2, 5)).toBe('minecraft:stone_bricks');
    expect(compiled.grid.isAir(5, 1, 7)).toBe(true);
    expect(compiled.grid.getName(4, 1, 4)).toBe('minecraft:red_carpet');

    expect(compiled.issues.some((i) => i.code === 'SHELL_BORDER_VIOLATION')).toBe(true);
    expect(compiled.issues.some((i) => i.code === 'CLEARANCE_COLLISION')).toBe(true);
  });

  it('compiles split modular .mcarea.json areaFiles in zone-local coords with boundary enforcement', () => {
    const bp = parseBuildBlueprint({
      version: '1.1',
      meta: { name: 'Split Area File Mansion', size: [18, 9, 14], mode: 'aesthetic' },
      vars: { hallH: 5 },
      zones: {
        kitchen: { kind: 'room', from: [2, 1, 2], to: [7, '1 + $hallH', 7], floorY: 1 },
        garden: { kind: 'exterior', from: [9, 0, 2], to: [15, 5, 10], floorY: 0 },
      },
      areaFiles: {
        kitchen: 'areas/kitchen.mcarea.json',
        garden: 'areas/garden.mcarea.json',
      },
      palettes: {
        $trim: 'spruce_planks',
      },
      passes: [
        {
          id: 'shell',
          ops: [
            { op: 'box', from: [2, 0, 2], to: [7, 0, 7], block: 'stone_bricks' },
            { op: 'box', from: [2, 1, 2], to: [7, 6, 7], mode: 'walls', block: 'white_terracotta' },
            { op: 'plane', from: [9, 0, 2], to: [15, 0, 10], block: 'grass_block' },
          ],
        },
      ],
    });

    const areaMap: Record<string, unknown> = {
      'areas/kitchen.mcarea.json': {
        version: '1.0',
        zone: 'kitchen',
        clip: 'bounds',
        protectShell: true,
        passes: [
          {
            id: 'kitchen_counters',
            ops: [
              { op: 'box', from: [1, 0, 1], to: [4, 0, 1], block: '$trim' },
              { op: 'set', pos: [1, 1, 1], block: 'smoker[facing=south]' },
            ],
          },
        ],
      },
      'areas/garden.mcarea.json': {
        version: '1.0',
        zone: 'garden',
        clip: 'bounds',
        protectShell: false,
        passes: [
          {
            id: 'garden_bench',
            ops: [{ op: 'set', pos: ['$zcx', 1, '$zcz'], block: 'oak_fence' }],
          },
        ],
      },
    };

    const compiled = compileBlueprintWithAreasSync(bp, registry, (p) => areaMap[p]);
    expect(compiled.stats.errorCount).toBe(0);
    // kitchen counter at world [3, 1, 3] and smoker at [3, 2, 3]
    expect(compiled.grid.getName(3, 1, 3)).toBe('minecraft:spruce_planks');
    expect(compiled.grid.getName(3, 2, 3)).toBe('minecraft:smoker');
    // garden fence placed via $zcx/$zcz
    expect(compiled.grid.getName(12, 1, 6)).toBe('minecraft:oak_fence');
  });

  it('normalizes shorthand zone openings and common LLM enum synonyms for standalone prompts', () => {
    const bp = parseBuildBlueprint({
      version: '1.1',
      meta: { name: 'Standalone Shorthand Openings', size: [20, 8, 16], mode: 'aesthetic' },
      zones: {
        foyer: {
          kind: 'foyer',
          floorY: 1,
          from: [3, 1, 9],
          to: [7, 5, 13],
          openings: [{ pos: [5, 1, 9], kind: 'doorway', connect: 'main_hall' }],
        },
        main_hall: {
          kind: 'room',
          floorY: 1,
          from: [3, 1, 3],
          to: [12, 5, 9],
          openings: [
            { pos: [8, 1, 6], kind: 'stairs' },
            { pos: [10, 4, 6], kind: 'stair_top' },
          ],
        },
        secret_basement: {
          kind: 'basement',
          floorY: 1,
          from: [13, 1, 3],
          to: [17, 5, 9],
          openings: [{ pos: [13, 1, 5], kind: 'arch', connectsTo: 'main_hall' }],
        },
        courtyard_patio: {
          kind: 'courtyard',
          floorY: 1,
          from: [13, 1, 10],
          to: [17, 5, 13],
        },
      },
      passes: [
        {
          id: 'shell',
          ops: [{ op: 'box', from: [3, 0, 3], to: [17, 0, 13], block: 'oak_planks' }],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    expect(compiled.zones.foyer.kind).toBe('hallway');
    expect(compiled.zones.foyer.openings?.[0]).toMatchObject({
      id: 'opening_1',
      facing: 'south',
      kind: 'door',
      connectsTo: 'main_hall',
    });
    expect(compiled.zones.main_hall.openings?.[0]).toMatchObject({
      id: 'opening_1',
      kind: 'stair_entry',
    });
    expect(compiled.zones.main_hall.openings?.[1]).toMatchObject({
      id: 'opening_2',
      kind: 'stair_exit',
    });
    expect(compiled.zones.secret_basement.kind).toBe('room');
    expect(compiled.zones.secret_basement.openings?.[0]).toMatchObject({
      kind: 'archway',
      connectsTo: 'main_hall',
    });
    expect(compiled.zones.courtyard_patio.kind).toBe('exterior');
  });
});
