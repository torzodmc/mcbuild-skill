import { describe, expect, it, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { NbtFile } from 'deepslate';
import type { RawBlocksJson } from '../src/core/types.ts';
import { BlockRegistry } from '../src/core/registry/block-registry.ts';
import { parseAssemblyBlueprint } from '../src/core/assembly/assembly-schema.ts';
import { compileAssembly } from '../src/core/assembly/assembly-compiler.ts';
import {
  renderAssemblyOverviewPng,
  renderAssemblyWireframePng,
  renderFocusRegionPng,
} from '../src/core/render/iso-renderer.ts';
import { exportMultiRegionLitematic, importLitematic } from '../src/core/schematic/litematic.ts';
import { exportSparseSpongeSchem, importSpongeSchem } from '../src/core/schematic/sponge-schem.ts';

let registry: BlockRegistry;

beforeAll(() => {
  const raw = JSON.parse(
    readFileSync(resolve(process.cwd(), 'public/mcmeta/blocks.json'), 'utf8')
  ) as RawBlocksJson;
  registry = new BlockRegistry(raw);
});

function readPngIhdrDimensions(png: Uint8Array): { width: number; height: number } {
  const dv = new DataView(png.buffer, png.byteOffset, png.byteLength);
  return {
    width: dv.getUint32(16, false),
    height: dv.getUint32(20, false),
  };
}

describe('Large-Scale Assembly PNG Rendering (320x96x320)', () => {
  it('renders overview, wireframe, and focus crop PNGs cleanly and quickly without clipping', () => {
    const keepMod = {
      version: '1.1',
      meta: { name: 'Mini Keep', size: [17, 19, 17], mode: 'aesthetic' },
      passes: [
        {
          id: 'k',
          ops: [
            { op: 'box', from: [1, 0, 1], to: [15, 0, 15], block: 'stone_bricks' },
            { op: 'box', from: [1, 1, 1], to: [15, 8, 15], mode: 'walls', block: 'stone_bricks' },
            {
              op: 'gable_roof',
              from: [1, 9, 1],
              to: [15, 9, 15],
              ridgeAxis: 'z',
              stairsBlock: 'spruce_stairs',
              slabBlock: 'spruce_slab',
              gableWallBlock: 'oak_planks',
              backingBlock: 'spruce_planks',
            },
            { op: 'plane', from: [7, 0, 16], to: [9, 0, 16], block: 'stone_bricks' },
            { op: 'door', pos: [8, 1, 15], block: 'spruce_door', facing: 'south' },
            { op: 'set', pos: [8, 3, 8], block: 'lantern[hanging=false]' },
            { op: 'set', pos: [8, 2, 8], block: 'stone_bricks' },
          ],
        },
      ],
    };
    const modMap: Record<string, unknown> = { 'modules/keep.json': keepMod };
    const assembly = parseAssemblyBlueprint({
      version: '1.0',
      meta: { name: 'Scale Render Castle', size: [320, 96, 320], mode: 'aesthetic' },
      sitePasses: [
        {
          id: 'courtyard',
          ops: [{ op: 'plane', from: [10, 0, 10], to: [305, 0, 305], block: 'cobblestone' }],
        },
      ],
      modules: {
        keep: { file: 'modules/keep.json', sockets: [] },
      },
      placements: [
        { id: 'central_keep', module: 'keep', at: [150, 1, 150] },
        { id: 'east_outpost', module: 'keep', at: [275, 1, 150], rotate: 90 },
      ],
    });

    const compiled = compileAssembly(assembly, registry, (p) => modMap[p]);
    expect(compiled.stats.errorCount).toBe(0);

    const t0 = performance.now();
    const overviewPng = renderAssemblyOverviewPng(compiled.world, compiled.placements, {
      buildName: assembly.meta.name,
      issues: compiled.issues,
    });
    const overviewMs = performance.now() - t0;
    expect(Array.from(overviewPng.subarray(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    expect(readPngIhdrDimensions(overviewPng)).toEqual({ width: 1280, height: 860 });
    expect(overviewMs).toBeLessThan(5000);

    const wirePng = renderAssemblyWireframePng(
      compiled.world.size,
      compiled.placements,
      [{ fromPos: [164, 2, 157], toPos: [275, 2, 157] }],
      { buildName: assembly.meta.name }
    );
    expect(readPngIhdrDimensions(wirePng)).toEqual({ width: 1280, height: 680 });

    const focusPl = compiled.placements[0];
    const focusPng = renderFocusRegionPng(compiled.world, focusPl.from, focusPl.to, {
      buildName: `Focus: ${focusPl.id}`,
      issues: compiled.issues,
    });
    expect(readPngIhdrDimensions(focusPng)).toEqual({ width: 1280, height: 860 });
  });

  it('exports multi-region .litematic and cropped .schem with exact non-air block preservation', () => {
    const modA = {
      version: '1.1',
      meta: { name: 'Wing A', size: [9, 8, 9], mode: 'aesthetic' },
      passes: [
        {
          id: 'w',
          ops: [
            { op: 'box', from: [0, 0, 0], to: [8, 0, 8], block: 'stone_bricks' },
            { op: 'box', from: [0, 1, 0], to: [8, 5, 8], mode: 'walls', block: 'oak_planks' },
            { op: 'double_chest', leftPos: [3, 1, 3], facing: 'south', items: [{ slot: 0, id: 'emerald', count: 16 }] },
          ],
        },
      ],
    };
    const modMap: Record<string, unknown> = { 'a.json': modA };
    const assembly = parseAssemblyBlueprint({
      version: '1.0',
      meta: { name: 'Multi Region Castle', size: [400, 96, 400], mode: 'aesthetic' },
      sitePasses: [
        { id: 'road', ops: [{ op: 'plane', from: [20, 0, 24], to: [280, 0, 25], block: 'cobblestone' }] },
      ],
      modules: { wing: { file: 'a.json' } },
      placements: [
        { id: 'west_keep', module: 'wing', at: [10, 1, 20] },
        { id: 'east_keep', module: 'wing', at: [285, 1, 20], rotate: 180 },
      ],
    });

    const compiled = compileAssembly(assembly, registry, (p) => modMap[p]);
    const meta = {
      name: assembly.meta.name,
      author: assembly.meta.author,
      description: assembly.meta.description,
      mcDataVersion: 4189,
    };

    const litematicBytes = exportMultiRegionLitematic(compiled.world, compiled.placements, meta);
    const nbtParsed = NbtFile.read(litematicBytes);
    const regionsCompound = nbtParsed.root.getCompound('Regions');
    expect(Object.keys(regionsCompound.get('west_keep') ? { ok: true } : {}).length).toBe(1);
    expect(regionsCompound.has('west_keep')).toBe(true);
    expect(regionsCompound.has('east_keep')).toBe(true);
    expect(nbtParsed.root.getCompound('Metadata').getNumber('RegionCount')).toBeGreaterThanOrEqual(3);

    const decodedLit = importLitematic(litematicBytes, registry);
    expect(decodedLit.grid.countNonAir()).toBe(compiled.world.countNonAir());

    // Cropped schem works cleanly when bounds fit inside 32M voxels (here 284x8x10 = 22.7k)
    const schemBytes = exportSparseSpongeSchem(compiled.world, meta);
    const decodedSchem = importSpongeSchem(schemBytes, registry);
    expect(decodedSchem.grid.countNonAir()).toBe(compiled.world.countNonAir());
  });
});
