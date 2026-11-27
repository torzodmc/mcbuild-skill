import { describe, expect, it, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { RawBlocksJson } from '../src/core/types.ts';
import { BlockRegistry } from '../src/core/registry/block-registry.ts';
import { parseBuildBlueprint } from '../src/core/schema.ts';
import { compileBlueprint } from '../src/core/compiler/compile.ts';
import { lintSpatial } from '../src/core/linter/spatial-linter.ts';
import { lintRedstone } from '../src/core/linter/redstone-linter.ts';
import { VoxelGrid } from '../src/core/voxel-grid.ts';

let registry: BlockRegistry;

beforeAll(() => {
  const raw = JSON.parse(
    readFileSync(resolve(process.cwd(), 'public/mcmeta/blocks.json'), 'utf8')
  ) as RawBlocksJson;
  registry = new BlockRegistry(raw);
});

function buildEnclosedCottage(opts?: {
  roofHoleAtTop?: boolean;
  chimneyCampfire?: boolean;
  blockWindowWithBookshelf?: boolean;
  omitLantern?: boolean;
  blockDoorInside?: boolean;
}) {
  const bp = parseBuildBlueprint({
    version: '1.1',
    meta: { name: 'QA Cottage', size: [15, 14, 15], mode: 'aesthetic' },
    zones: {
      main: { kind: 'room', from: [3, 1, 3], to: [11, 5, 11], floorY: 1, height: 5 },
    },
    passes: [
      {
        id: 'shell',
        ops: [
          { op: 'box', from: [3, 0, 3], to: [11, 0, 11], block: 'stone_bricks' },
          { op: 'box', from: [3, 1, 3], to: [11, 5, 11], mode: 'walls', block: 'oak_planks' },
          { op: 'door', pos: [7, 1, 11], block: 'oak_door', facing: 'south' },
          { op: 'set', pos: [7, 2, 7], block: 'air' },
          // Window along North wall at x=6..8, y=2..3
          { op: 'box', from: [6, 2, 3], to: [8, 3, 3], block: 'glass_pane' },
          // Watertight gable roof
          {
            op: 'gable_roof',
            from: [3, 5, 3],
            to: [11, 5, 11],
            ridgeAxis: 'z',
            overhang: 1,
            stairsBlock: 'spruce_stairs',
            slabBlock: 'spruce_slab',
            gableWallBlock: 'oak_planks',
            backingBlock: 'spruce_planks',
            watertight: true,
          },
          // Furnish + light inside
          ...(!opts?.omitLantern
            ? [{ op: 'set' as const, pos: [7, 4, 7] as [number, number, number], block: 'lantern[hanging=false]' },
               { op: 'set' as const, pos: [7, 3, 7] as [number, number, number], block: 'oak_planks' }]
            : []),
          ...(opts?.blockDoorInside
            ? [{ op: 'box' as const, from: [7, 1, 10] as [number, number, number], to: [7, 2, 10] as [number, number, number], block: 'stone' }]
            : []),
          ...(opts?.blockWindowWithBookshelf
            ? [{ op: 'set' as const, pos: [7, 2, 4] as [number, number, number], block: 'bookshelf' }]
            : []),
          ...(opts?.chimneyCampfire
            ? [
                { op: 'set' as const, pos: [5, 1, 5] as [number, number, number], block: 'campfire[lit=true]' },
                { op: 'line' as const, from: [5, 2, 5] as [number, number, number], to: [5, 12, 5] as [number, number, number], block: 'air' },
              ]
            : []),
          ...(opts?.roofHoleAtTop
            ? [{ op: 'box' as const, from: [7, 8, 7] as [number, number, number], to: [7, 11, 7] as [number, number, number], block: 'air' }]
            : []),
        ],
      },
    ],
  });
  return compileBlueprint(bp, registry);
}

describe('v2 Spatial Linter', () => {
  it('passes valid walkable watertight lit house with zero errors and warnings', () => {
    const compiled = buildEnclosedCottage();
    const res = lintSpatial(compiled.grid, registry, compiled.blueprint, compiled.zones);
    expect(res.summary.reachableTiles).toBeGreaterThan(20);
    expect(res.summary.skyLeakCount).toBe(0);
    expect(res.summary.blockedWindowCount).toBe(0);
    expect(res.summary.darkClustersCount).toBe(0);
    expect(res.summary.unreachableRooms).toBe(0);
    const mainZone = res.summary.zones.find((z) => z.name === 'main');
    expect(mainZone?.reachableFloorTiles).toBeGreaterThan(0);
    expect(res.issues.filter((i) => i.code === 'ROOF_OR_WALL_LEAK')).toHaveLength(0);
    expect(res.issues.filter((i) => i.code === 'DOOR_BLOCKED')).toHaveLength(0);
    expect(res.issues.filter((i) => i.code === 'DARK_INDOOR_SPAWN')).toHaveLength(0);
  });

  it('detects DOOR_BLOCKED and UNREACHABLE_ROOM when doorway is sealed', () => {
    const compiled = buildEnclosedCottage({ blockDoorInside: true });
    const res = lintSpatial(compiled.grid, registry, compiled.blueprint, compiled.zones);
    expect(res.issues.some((i) => i.code === 'DOOR_BLOCKED')).toBe(true);
    expect(res.issues.some((i) => i.code === 'UNREACHABLE_ROOM')).toBe(true);
  });

  it('detects ROOF_OR_WALL_LEAK pinholes but whitelists open chimney flues over campfires', () => {
    const leaky = buildEnclosedCottage({ roofHoleAtTop: true });
    const leakRes = lintSpatial(leaky.grid, registry, leaky.blueprint, leaky.zones);
    const leaks = leakRes.issues.filter((i) => i.code === 'ROOF_OR_WALL_LEAK');
    expect(leaks.length).toBeGreaterThanOrEqual(1);
    expect(leaks[0].pos?.[0]).toBe(7);
    expect(leaks[0].pos?.[2]).toBe(7);

    const chimney = buildEnclosedCottage({ chimneyCampfire: true });
    const chimneyRes = lintSpatial(chimney.grid, registry, chimney.blueprint, chimney.zones);
    expect(chimneyRes.issues.filter((i) => i.code === 'ROOF_OR_WALL_LEAK')).toHaveLength(0);
  });

  it('detects WINDOW_BLOCKED when solid opaque block sits against glass pane interior', () => {
    const compiled = buildEnclosedCottage({ blockWindowWithBookshelf: true });
    const res = lintSpatial(compiled.grid, registry, compiled.blueprint, compiled.zones);
    expect(res.issues.some((i) => i.code === 'WINDOW_BLOCKED')).toBe(true);
  });

  it('detects DARK_INDOOR_SPAWN in unlit enclosed rooms', () => {
    const dark = buildEnclosedCottage({ omitLantern: true });
    const res = lintSpatial(dark.grid, registry, dark.blueprint, dark.zones);
    expect(res.issues.some((i) => i.code === 'DARK_INDOOR_SPAWN')).toBe(true);
  });

  it('detects STAIR_HEADROOM_BLOCKED when ceiling blocks headroom above walkable stairs', () => {
    const bp = parseBuildBlueprint({
      version: '1.1',
      meta: { name: 'Head Bump Stairs', size: [12, 10, 8] },
      passes: [
        {
          id: 's',
          ops: [
            { op: 'box', from: [1, 0, 1], to: [10, 0, 6], block: 'stone' },
            { op: 'box', from: [1, 1, 1], to: [10, 6, 6], mode: 'walls', block: 'oak_planks' },
            { op: 'door', pos: [1, 1, 3], block: 'oak_door', facing: 'west' },
            { op: 'box', from: [0, 0, 2], to: [1, 0, 4], block: 'stone' },
            {
              op: 'stairs_run',
              from: [3, 1, 3],
              direction: 'east',
              steps: 4,
              stairsBlock: 'oak_stairs',
              headroomClear: 3,
              protectClearance: false,
            },
            // Seal low floor slab only 2 blocks above stair tread at x=5, y=3 (y+2 above step at y=3? Step at x=5 is y=3, place blocker at [5, 5, 3])
            { op: 'set', pos: [5, 5, 3], block: 'stone' },
          ],
        },
      ],
    });
    const compiled = compileBlueprint(bp, registry);
    const res = lintSpatial(compiled.grid, registry, compiled.blueprint, compiled.zones);
    expect(res.issues.some((i) => i.code === 'STAIR_HEADROOM_BLOCKED')).toBe(true);
  });
});

describe('v2 Redstone Linter Upgrades', () => {
  it('flags >15 block wire decay, fluid-on-redstone hazard, and broken hopper loops while whitelisting Etho clocks', () => {
    const grid = new VoxelGrid([24, 6, 8]);

    // 1) 18-block redstone wire run from lever
    for (let x = 1; x <= 20; x++) {
      grid.set(x, 1, 2, registry.parseBlockState('stone'));
      if (x === 1) {
        grid.set(x, 2, 2, registry.parseBlockState('lever[face=floor,facing=east]'));
      } else {
        grid.set(x, 2, 2, registry.parseBlockState('redstone_wire'));
      }
    }

    // 2) Water touching redstone dust
    grid.set(5, 1, 5, registry.parseBlockState('stone'));
    grid.set(5, 2, 5, registry.parseBlockState('water[level=0]'));
    grid.set(6, 1, 5, registry.parseBlockState('stone'));
    grid.set(6, 2, 5, registry.parseBlockState('redstone_wire'));

    // 3) Unread 2-hopper loop -> triggers HOPPER_LOOP
    grid.set(10, 2, 5, registry.parseBlockState('hopper[facing=east]'));
    grid.set(11, 2, 5, registry.parseBlockState('hopper[facing=west]'));

    // 4) Etho 2-hopper clock with adjacent comparator -> whitelisted
    grid.set(15, 2, 5, registry.parseBlockState('hopper[facing=east]'));
    grid.set(16, 2, 5, registry.parseBlockState('hopper[facing=west]'));
    grid.set(15, 2, 6, registry.parseBlockState('comparator[facing=north]'));

    const issues = lintRedstone(grid, registry);
    expect(issues.some((i) => i.code === 'REDSTONE_SIGNAL_OVERLENGTH')).toBe(true);
    expect(issues.some((i) => i.code === 'FLUID_REDSTONE_HAZARD')).toBe(true);
    const loops = issues.filter((i) => i.code === 'HOPPER_LOOP');
    expect(loops).toHaveLength(1);
    expect(loops[0].pos?.[0]).toBeLessThan(13);
  });
});
