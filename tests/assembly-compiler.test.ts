import { describe, expect, it, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { RawBlocksJson } from '../src/core/types.ts';
import { BlockRegistry } from '../src/core/registry/block-registry.ts';
import { parseAssemblyBlueprint } from '../src/core/assembly/assembly-schema.ts';
import { compileAssembly } from '../src/core/assembly/assembly-compiler.ts';

let registry: BlockRegistry;

beforeAll(() => {
  const raw = JSON.parse(
    readFileSync(resolve(process.cwd(), 'public/mcmeta/blocks.json'), 'utf8')
  ) as RawBlocksJson;
  registry = new BlockRegistry(raw);
});

describe('Modular Assembly Compiler & Seam Linter (500x120x500 scale)', () => {
  it('stitches repeated walls, rotated towers, shared palettes, sitePasses & cross-seam auto-states cleanly', () => {
    const wallBayMod = {
      version: '1.1',
      meta: { name: 'Wall Bay', size: [10, 12, 5], mode: 'aesthetic' },
      passes: [
        {
          id: 'wall',
          ops: [
            { op: 'box', from: [0, 0, 0], to: [9, 6, 4], block: '$wall_stone' },
            // Clear walkable wall-walk corridor across z=1..3 at y=7..9
            { op: 'box', from: [0, 7, 0], to: [9, 7, 0], block: 'stone_brick_wall' },
            { op: 'box', from: [0, 7, 4], to: [9, 7, 4], block: 'stone_brick_wall' },
            { op: 'set', pos: [5, 7, 1], block: 'lantern[hanging=false]' },
          ],
        },
      ],
    };

    const towerMod = {
      version: '1.1',
      meta: { name: 'Corner Tower', size: [11, 16, 12], mode: 'aesthetic' },
      zones: {
        chamber: { kind: 'room', from: [2, 1, 2], to: [8, 10, 8] },
      },
      passes: [
        {
          id: 'body',
          ops: [
            { op: 'box', from: [0, 0, 0], to: [10, 0, 10], block: '$wall_stone' },
            { op: 'box', from: [0, 1, 0], to: [10, 10, 10], mode: 'walls', block: '$wall_stone' },
            { op: 'box', from: [0, 11, 0], to: [10, 11, 10], block: '$wall_stone' },
            { op: 'plane', from: [4, 0, 11], to: [6, 0, 11], block: '$wall_stone' },
            { op: 'door', pos: [5, 1, 10], block: 'spruce_door', facing: 'south' },
            { op: 'set', pos: [5, 3, 5], block: 'lantern[hanging=false]' },
            { op: 'set', pos: [5, 2, 5], block: '$wall_stone' },
            // Open east wall-walk arch at x=10, z=5, y=7..8
            { op: 'box', from: [10, 7, 4], to: [10, 8, 6], block: 'air' },
            { op: 'box', from: [4, 7, 10], to: [6, 8, 10], block: 'air' },
          ],
        },
      ],
    };

    const modulesMap: Record<string, unknown> = {
      'modules/wall.mcbuild.json': wallBayMod,
      'modules/tower.mcbuild.json': towerMod,
    };

    const assembly = parseAssemblyBlueprint({
      version: '1.0',
      meta: { name: '500-Block Test Fortress', size: [500, 120, 500], mode: 'aesthetic' },
      vars: { ringX0: 20, ringZ0: 20 },
      palettes: {
        $wall_stone: 'stone_bricks',
      },
      sitePasses: [
        {
          id: 'plinth',
          ops: [{ op: 'plane', from: [18, 0, 18], to: [60, 0, 40], block: 'cobblestone' }],
        },
      ],
      modules: {
        wall_bay: {
          file: 'modules/wall.mcbuild.json',
          sockets: [
            { id: 'west', pos: [0, 7, 2], facing: 'west', kind: 'wall_walk', width: 3, height: 3 },
            { id: 'east', pos: [9, 7, 2], facing: 'east', kind: 'wall_walk', width: 3, height: 3 },
          ],
        },
        corner_tower: {
          file: 'modules/tower.mcbuild.json',
          sockets: [
            { id: 'walk_east', pos: [10, 7, 5], facing: 'east', kind: 'wall_walk', width: 3, height: 3 },
          ],
        },
      },
      placements: [
        { id: 'nw_tower', module: 'corner_tower', at: ['$ringX0', 1, '$ringZ0'], rotate: 0 },
        {
          id: 'north_wall',
          module: 'wall_bay',
          at: [31, 1, 23],
          rotate: 0,
          repeat: { count: [3, 1, 1], step: [10, 0, 0] },
        },
        { id: 'ne_tower', module: 'corner_tower', at: [61, 1, 20], rotate: 90 },
      ],
      connections: [
        { from: 'nw_tower.walk_east', to: 'north_wall_0.west', maxGap: 1 },
        { from: 'north_wall_0.east', to: 'north_wall_1.west', maxGap: 1 },
        { from: 'north_wall_1.east', to: 'north_wall_2.west', maxGap: 1 },
      ],
    });

    const t0 = performance.now();
    const compiled = compileAssembly(assembly, registry, (p) => modulesMap[p]);
    const elapsed = performance.now() - t0;

    expect(compiled.stats.errorCount).toBe(0);
    expect(compiled.stats.placementCount).toBe(5);
    expect(compiled.stats.activeChunks).toBeLessThan(80);
    expect(elapsed).toBeLessThan(2000);

    // Verify cross-seam auto-state fused north_wall_0 (east edge x=40) and north_wall_1 (west edge x=41) walls!
    const wallSeamA = compiled.world.get(40, 8, 23);
    const wallSeamB = compiled.world.get(41, 8, 23);
    expect(wallSeamA.name).toBe('minecraft:stone_brick_wall');
    expect(wallSeamA.properties.east).not.toBe('none');
    expect(wallSeamB.properties.west).not.toBe('none');
  });

  it('catches SOCKET_MISMATCH and SEAM_BLOCKED cleanly across placements', () => {
    const blockedMod = {
      version: '1.1',
      meta: { name: 'Blocked', size: [6, 6, 6], mode: 'aesthetic' },
      passes: [
        {
          id: 'b',
          ops: [{ op: 'box', from: [0, 0, 0], to: [5, 5, 5], block: 'stone' }],
        },
      ],
    };
    const openMod = {
      version: '1.1',
      meta: { name: 'Open', size: [6, 6, 6], mode: 'aesthetic' },
      passes: [
        {
          id: 'o',
          ops: [{ op: 'box', from: [0, 0, 0], to: [5, 0, 5], block: 'stone' }],
        },
      ],
    };

    const map: Record<string, unknown> = { 'b.json': blockedMod, 'o.json': openMod };
    const assembly = parseAssemblyBlueprint({
      version: '1.0',
      meta: { name: 'Broken Seams', size: [40, 20, 40], mode: 'aesthetic' },
      modules: {
        blocked: {
          file: 'b.json',
          sockets: [{ id: 's', pos: [5, 1, 2], facing: 'east' }],
        },
        open: {
          file: 'o.json',
          sockets: [{ id: 's', pos: [0, 1, 2], facing: 'west' }],
        },
      },
      placements: [
        { id: 'p1', module: 'blocked', at: [2, 1, 5] },
        { id: 'p2', module: 'open', at: [8, 1, 5] }, // seam blocked at x=7 by p1 stone
        { id: 'p3', module: 'open', at: [25, 1, 5] }, // far away -> mismatch
      ],
      connections: [
        { from: 'p1.s', to: 'p2.s', maxGap: 1 },
        { from: 'p2.s', to: 'p3.s', maxGap: 1 },
      ],
    });

    const compiled = compileAssembly(assembly, registry, (p) => map[p]);
    expect(compiled.issues.some((i) => i.code === 'SEAM_BLOCKED')).toBe(true);
    expect(compiled.issues.some((i) => i.code === 'SOCKET_MISMATCH')).toBe(true);
  });
});
