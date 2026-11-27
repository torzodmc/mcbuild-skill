import { beforeAll, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { RawBlocksJson } from '../src/core/types.ts';
import { BlockRegistry } from '../src/core/registry/block-registry.ts';
import { parseBuildBlueprint } from '../src/core/schema.ts';
import { compileBlueprint } from '../src/core/compiler/compile.ts';
import { lintSpatial } from '../src/core/linter/spatial-linter.ts';
import { nudgeCameraToAir, renderPerspectivePng } from '../src/core/render/perspective-renderer.ts';
import { planRoomCameraShots, planStairCameraShots } from '../src/core/render/interior-cameras.ts';
import { renderFloorPlanPng, renderSplitViewsPngs } from '../src/core/render/iso-renderer.ts';

let registry: BlockRegistry;

beforeAll(() => {
  const raw = JSON.parse(
    readFileSync(resolve(process.cwd(), 'public/mcmeta/blocks.json'), 'utf8')
  ) as RawBlocksJson;
  registry = new BlockRegistry(raw);
});

function readPngDims(png: Uint8Array): { width: number; height: number } {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  return {
    width: view.getUint32(16, false),
    height: view.getUint32(20, false),
  };
}

describe('3D Interior Perspective Camera & Multi-PNG Floorplans', () => {
  it('renders interior eye-level perspective PNG with lighting variation, glass passthrough, and camera air-nudge', () => {
    const bp = parseBuildBlueprint({
      version: '1.1',
      meta: { name: 'Camera Demo Room', size: [15, 9, 15], mode: 'aesthetic' },
      zones: {
        main_room: { kind: 'room', from: [2, 1, 2], to: [12, 6, 12], floorY: 1 },
      },
      passes: [
        {
          id: 'room',
          ops: [
            { op: 'box', from: [2, 0, 2], to: [12, 0, 12], block: 'oak_planks' },
            { op: 'box', from: [2, 1, 2], to: [12, 6, 12], mode: 'walls', block: 'stone_bricks' },
            { op: 'plane', from: [2, 7, 2], to: [12, 7, 12], block: 'spruce_planks' },
            { op: 'box', from: [5, 2, 2], to: [9, 4, 2], block: 'glass_pane' },
            { op: 'door', pos: [7, 1, 12], block: 'oak_door', facing: 'south' },
            { op: 'set', pos: [7, 6, 7], block: 'lantern[hanging=true]' },
            { op: 'set', pos: [4, 1, 4], block: 'bookshelf' },
            { op: 'set', pos: [10, 1, 4], block: 'chest[facing=south]' },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);

    // Nudges camera placed inside stone wall out to air
    const nudgeRes = nudgeCameraToAir(compiled.grid, [2.5, 2.6, 5.5]);
    expect(nudgeRes.wasNudged).toBe(true);

    // Render looking toward north glass window & interior furnishings
    const shot = renderPerspectivePng(compiled.grid, {
      id: 'room_north',
      label: 'ROOM NORTH WINDOW',
      pos: [7.5, 2.7, 10.5],
      lookAt: [7.5, 2.5, 2.5],
      width: 480,
      height: 320,
      fov: 85,
    });
    expect(Array.from(shot.png.subarray(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    expect(readPngDims(shot.png)).toEqual({ width: 480, height: 320 });
    expect(shot.wasNudged).toBe(false);
  });

  it('auto-plans room corner cameras, stair bottom/top cameras, per-floor plans, and split PNG views', () => {
    const raw = JSON.parse(
      readFileSync(resolve(process.cwd(), 'public/samples/gothic-alchemist-house.mcbuild.json'), 'utf8')
    );
    const bp = parseBuildBlueprint(raw);
    const compiled = compileBlueprint(bp, registry);
    const spatial = lintSpatial(compiled.grid, registry, bp, compiled.zones);

    const roomShots = planRoomCameraShots(compiled.grid, compiled.zones, { corners: 2, width: 400, height: 280 });
    expect(roomShots.length).toBe(4); // 2 zones * 2 corners each
    const sampleRoomShot = renderPerspectivePng(compiled.grid, roomShots[0]);
    expect(readPngDims(sampleRoomShot.png)).toEqual({ width: 400, height: 280 });

    const stairShots = planStairCameraShots(compiled.grid, spatial, { width: 400, height: 280 });
    expect(stairShots.length).toBeGreaterThanOrEqual(2);
    const sampleStairShot = renderPerspectivePng(compiled.grid, stairShots[0]);
    expect(readPngDims(sampleStairShot.png)).toEqual({ width: 400, height: 280 });

    const floorPng = renderFloorPlanPng(compiled.grid, 2, {
      buildName: bp.meta.name,
      zones: compiled.zones,
      spatial,
    });
    expect(readPngDims(floorPng)).toEqual({ width: 800, height: 800 });

    const split = renderSplitViewsPngs(compiled.grid, {
      buildName: bp.meta.name,
      zones: compiled.zones,
      spatial,
      issues: compiled.issues,
    });
    const names = split.map((s) => s.filename);
    expect(names).toContain('ext_iso_se.png');
    expect(names).toContain('ext_top.png');
    expect(names.some((n) => n.startsWith('floor_y'))).toBe(true);
    for (const item of split) {
      expect(Array.from(item.png.subarray(0, 4))).toEqual([137, 80, 78, 71]);
    }
  });

  it('CLI preserves single preview by default, supports opt-in --split, and renders interior perspectives with snap', () => {
    const cliScript = resolve(process.cwd(), 'scripts', 'mcbuild.mjs');
    const sampleSrc = resolve(process.cwd(), 'public', 'samples', 'gothic-alchemist-house.mcbuild.json');
    const workDir = mkdtempSync(join(tmpdir(), 'mcbuild-snap-cli-'));
    try {
      const sampleCopy = join(workDir, 'house.mcbuild.json');
      copyFileSync(sampleSrc, sampleCopy);

      // 1. Default check: single house_preview.png and clickable offline view_house.html (no .bat, no split dir)
      execFileSync(process.execPath, [cliScript, 'check', sampleCopy], {
        cwd: workDir,
        stdio: 'pipe',
      });
      expect(existsSync(join(workDir, 'house_preview.png'))).toBe(true);
      expect(existsSync(join(workDir, 'view_house.html'))).toBe(true);
      expect(existsSync(join(workDir, 'view_house.bat'))).toBe(false);
      expect(existsSync(join(workDir, 'house_previews'))).toBe(false);

      // 2. Opt-in --split --out-dir writes multiple PNGs on demand
      const splitDir = join(workDir, 'split_out');
      execFileSync(process.execPath, [cliScript, 'check', sampleCopy, '--no-launcher', '--split', '--out-dir', splitDir], {
        cwd: workDir,
        stdio: 'pipe',
      });
      const splitFiles = readdirSync(splitDir);
      expect(splitFiles).toContain('ext_iso_se.png');
      expect(splitFiles).toContain('ext_top.png');
      expect(splitFiles.some((f) => f.startsWith('floor_y'))).toBe(true);

      // 3. Opt-in snap generates room corners, stair angles, floorplans, and explicit --shot
      const snapsDir = join(workDir, 'snaps_out');
      execFileSync(
        process.execPath,
        [
          cliScript,
          'snap',
          sampleCopy,
          '--all-rooms',
          '--all-stairs',
          '--all-floors',
          '--shot',
          'pos=9,3.6,12 dir=north out=custom_north.png',
          '--size',
          '320x200',
          '--out-dir',
          snapsDir,
        ],
        { cwd: workDir, stdio: 'pipe' }
      );
      const snapFiles = readdirSync(snapsDir);
      expect(snapFiles.some((f) => f.startsWith('room_'))).toBe(true);
      expect(snapFiles.some((f) => f.startsWith('stair_'))).toBe(true);
      expect(snapFiles.some((f) => f.startsWith('floor_y'))).toBe(true);
      expect(snapFiles).toContain('custom_north.png');

      const customPng = readFileSync(join(snapsDir, 'custom_north.png'));
      expect(Array.from(customPng.subarray(0, 4))).toEqual([137, 80, 78, 71]);
      expect(readPngDims(customPng)).toEqual({ width: 320, height: 200 });
    } finally {
      rmSync(workDir, { recursive: true, force: true });
    }
  }, 15_000);
});
