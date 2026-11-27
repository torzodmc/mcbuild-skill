import { describe, expect, it, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { RawBlocksJson } from '../src/core/types.ts';
import { BlockRegistry } from '../src/core/registry/block-registry.ts';
import { parseBuildBlueprint } from '../src/core/schema.ts';
import { compileBlueprint } from '../src/core/compiler/compile.ts';
import { renderContactSheetPng, renderViewsPng } from '../src/core/render/iso-renderer.ts';
import { createGlobalSymbolMap, renderAsciiSlice } from '../src/core/ascii/ascii-renderer.ts';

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

describe('Pure-Node Isometric PNG Renderer & Global ASCII', () => {
  it('renders a valid 1280x860 PNG contact sheet quickly for showcase builds', () => {
    const rawJson = JSON.parse(
      readFileSync(resolve(process.cwd(), 'public/samples/gothic-alchemist-house.mcbuild.json'), 'utf8')
    );
    const bp = parseBuildBlueprint(rawJson);
    const compiled = compileBlueprint(bp, registry);

    const t0 = performance.now();
    const png = renderContactSheetPng(compiled.grid, {
      buildName: bp.meta.name,
      issues: [
        {
          severity: 'error',
          code: 'TEST_MARKER',
          pos: [8, 4, 8],
          message: 'Test lint marker visibility',
        },
      ],
    });
    const elapsed = performance.now() - t0;

    expect(Array.from(png.subarray(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    expect(readPngIhdrDimensions(png)).toEqual({ width: 1280, height: 860 });
    expect(png.byteLength).toBeGreaterThan(5000);
    expect(elapsed).toBeLessThan(1500);

    // Custom subset of views also produces valid PNG
    const subset = renderViewsPng(compiled.grid, ['iso-ne', 'cutaway-y5']);
    expect(Array.from(subset.subarray(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  });

  it('assigns identical global ASCII symbols across consecutive Y-slices', () => {
    const bp = parseBuildBlueprint({
      version: '1.1',
      meta: { name: 'Symbol Consistency', size: [8, 5, 8] },
      passes: [
        {
          id: 'p1',
          ops: [
            { op: 'set', pos: [2, 1, 2], block: 'spruce_planks' },
            { op: 'set', pos: [3, 1, 2], block: 'oak_stairs' },
            { op: 'set', pos: [4, 2, 2], block: 'amethyst_block' },
            { op: 'set', pos: [2, 2, 2], block: 'spruce_planks' },
            { op: 'set', pos: [3, 2, 2], block: 'oak_stairs' },
          ],
        },
      ],
    });
    const compiled = compileBlueprint(bp, registry);
    const symMap = createGlobalSymbolMap(compiled.grid);
    const y1 = renderAsciiSlice(compiled.grid, { axis: 'y', index: 1, symbolMap: symMap });
    const y2 = renderAsciiSlice(compiled.grid, { axis: 'y', index: 2, symbolMap: symMap });

    const extractLegend = (slice: string) => {
      const m = new Map<string, string>();
      for (const line of slice.split('\n')) {
        const hit = line.match(/^\s*\[(.)\]\s*=\s*(.+)$/);
        if (hit) m.set(hit[2].trim(), hit[1]);
      }
      return m;
    };
    const l1 = extractLegend(y1);
    const l2 = extractLegend(y2);
    expect(l1.get('spruce_planks')).toBe(l2.get('spruce_planks'));
    expect(l1.get('oak_stairs')).toBe(l2.get('oak_stairs'));
  });
});
