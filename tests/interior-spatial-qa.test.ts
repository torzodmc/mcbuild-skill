import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { RawBlocksJson } from '../src/core/types.ts';
import { BlockRegistry } from '../src/core/registry/block-registry.ts';
import { parseBuildBlueprint } from '../src/core/schema.ts';
import { compileBlueprint } from '../src/core/compiler/compile.ts';
import { lintSpatial } from '../src/core/linter/spatial-linter.ts';

let registry: BlockRegistry;

beforeAll(() => {
  const raw = JSON.parse(
    readFileSync(resolve(process.cwd(), 'public/mcmeta/blocks.json'), 'utf8')
  ) as RawBlocksJson;
  registry = new BlockRegistry(raw);
});

describe('Interior Spatial QA: Stairs, Zone Overlaps & Openings', () => {
  it('catches STAIR_BOTTOM_UNREACHABLE even when a second staircase makes the upper floor reachable', () => {
    const bp = parseBuildBlueprint({
      version: '1.1',
      meta: { name: 'Two-Stair Bug Test', size: [17, 11, 13], mode: 'aesthetic' },
      zones: {
        lower_hall: { kind: 'room', from: [2, 1, 2], to: [14, 5, 10], floorY: 1 },
        upper_loft: { kind: 'room', from: [2, 6, 2], to: [14, 9, 10], floorY: 6 },
      },
      passes: [
        {
          id: 'structure',
          ops: [
            { op: 'box', from: [1, 0, 1], to: [15, 0, 11], block: 'stone_bricks' },
            { op: 'box', from: [1, 1, 1], to: [15, 9, 11], mode: 'walls', block: 'oak_planks' },
            { op: 'plane', from: [1, 10, 1], to: [15, 10, 11], block: 'spruce_planks' },
            { op: 'plane', from: [2, 5, 2], to: [14, 5, 10], block: 'spruce_planks' },
            { op: 'box', from: [7, 0, 11], to: [7, 0, 12], block: 'cobblestone' },
            { op: 'door', pos: [7, 1, 11], block: 'oak_door', facing: 'south' },
            // Good staircase #1: west side, south-to-north [3,1,8] -> [3,5,4]
            {
              op: 'stairs_run',
              from: [3, 1, 8],
              direction: 'north',
              steps: 5,
              stairsBlock: 'oak_stairs',
              supportBlock: 'oak_planks',
              headroomClear: 3,
              landingStart: 1,
              landingEnd: 1,
            },
            // Broken staircase #2: starts at [13,1,9] heading north -> bottom front [13,1,10] is blocked by wall!
            {
              op: 'stairs_run',
              from: [13, 1, 9],
              direction: 'north',
              steps: 5,
              stairsBlock: 'oak_stairs',
              supportBlock: 'oak_planks',
              headroomClear: 3,
              landingStart: 0,
              landingEnd: 1,
            },
            // Seal off right behind Stair #2 bottom step at [13,1..2,10] with stone wall
            { op: 'box', from: [13, 1, 10], to: [13, 3, 10], block: 'stone_bricks' },
            { op: 'set', pos: [7, 4, 6], block: 'lantern[hanging=false]' },
            { op: 'set', pos: [7, 8, 6], block: 'lantern[hanging=false]' },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    const qa = lintSpatial(compiled.grid, registry, bp, compiled.zones);

    const botErrs = qa.issues.filter((i) => i.code === 'STAIR_BOTTOM_UNREACHABLE');
    expect(botErrs.length).toBeGreaterThanOrEqual(1);
    expect(botErrs[0].severity).toBe('error');
    expect(botErrs[0].pos[0]).toBe(13);
  });

  it('catches ZONE_OVERLAP on colliding sibling rooms while permitting parent nesting', () => {
    const bp = parseBuildBlueprint({
      version: '1.1',
      meta: { name: 'Zone Overlap Test', size: [16, 8, 16], mode: 'aesthetic' },
      zones: {
        floor_1: { kind: 'hallway', from: [1, 1, 1], to: [14, 5, 14] },
        kitchen: { kind: 'room', from: [2, 1, 2], to: [8, 4, 8], parent: 'floor_1' },
        dining: { kind: 'room', from: [7, 1, 2], to: [13, 4, 8], parent: 'floor_1' },
      },
      passes: [
        {
          id: 'shell',
          ops: [
            { op: 'box', from: [1, 0, 1], to: [14, 0, 14], block: 'stone' },
            { op: 'box', from: [1, 1, 1], to: [14, 5, 14], mode: 'walls', block: 'oak_planks' },
            { op: 'plane', from: [1, 6, 1], to: [14, 6, 14], block: 'spruce_planks' },
            { op: 'box', from: [7, 0, 14], to: [7, 0, 15], block: 'stone' },
            { op: 'door', pos: [7, 1, 14], block: 'oak_door', facing: 'south' },
            { op: 'set', pos: [7, 4, 7], block: 'lantern[hanging=true]' },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    const qa = lintSpatial(compiled.grid, registry, bp, compiled.zones);
    const overlaps = qa.issues.filter((i) => i.code === 'ZONE_OVERLAP');
    expect(overlaps.length).toBe(1);
    expect(overlaps[0].severity).toBe('error');
    expect(overlaps[0].message).toContain('kitchen');
    expect(overlaps[0].message).toContain('dining');
  });

  it('flags UNREACHABLE_ROOM (error), OPENING_BLOCKED (error), and SEALED_UNREACHABLE_SPACE without penalizing empty interiors', () => {
    const bp = parseBuildBlueprint({
      version: '1.1',
      meta: { name: 'Portal & Sealed Room QA', size: [22, 8, 14], mode: 'aesthetic' },
      zones: {
        foyer: {
          kind: 'room',
          from: [2, 1, 2],
          to: [9, 5, 11],
          floorY: 1,
          openings: [{ id: 'foyer_to_vault', pos: [9, 1, 6], facing: 'east', kind: 'door', connectsTo: 'vault' }],
        },
        vault: { kind: 'room', from: [10, 1, 2], to: [14, 5, 11], floorY: 1 },
      },
      passes: [
        {
          id: 'shell',
          ops: [
            { op: 'box', from: [1, 0, 1], to: [20, 0, 12], block: 'stone_bricks' },
            { op: 'box', from: [1, 1, 1], to: [20, 5, 12], mode: 'walls', block: 'stone_bricks' },
            { op: 'plane', from: [1, 6, 1], to: [20, 6, 12], block: 'spruce_planks' },
            // Divide foyer | vault | undeclared sealed chamber [15..19]
            { op: 'box', from: [9, 1, 1], to: [9, 5, 12], block: 'stone_bricks' },
            { op: 'box', from: [15, 1, 1], to: [15, 5, 12], block: 'stone_bricks' },
            { op: 'box', from: [4, 0, 12], to: [4, 0, 13], block: 'stone_bricks' },
            { op: 'door', pos: [4, 1, 12], block: 'oak_door', facing: 'south' },
            { op: 'set', pos: [5, 5, 6], block: 'lantern[hanging=true]' },
            { op: 'set', pos: [12, 5, 6], block: 'lantern[hanging=true]' },
            { op: 'set', pos: [18, 5, 6], block: 'lantern[hanging=true]' },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    const qa = lintSpatial(compiled.grid, registry, bp, compiled.zones);

    const openingErr = qa.issues.find((i) => i.code === 'OPENING_BLOCKED');
    expect(openingErr?.severity).toBe('error');

    const unreachableRoomErr = qa.issues.find((i) => i.code === 'UNREACHABLE_ROOM');
    expect(unreachableRoomErr?.severity).toBe('error');

    const sealedWarn = qa.issues.find((i) => i.code === 'SEALED_UNREACHABLE_SPACE');
    expect(sealedWarn?.severity).toBe('warning');

    // Locked Decision #2: no furnishing warning on sparse/empty rooms!
    expect(qa.issues.some((i) => i.code === 'SPARSE_INTERIOR')).toBe(false);
    // Telemetry still reports cleanly
    expect(qa.summary.zones.find((z) => z.name === 'foyer')?.reachableFloorTiles).toBeGreaterThan(20);
  });
});
