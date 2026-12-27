import { describe, expect, it, beforeAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { RawBlocksJson } from '../src/core/types.ts';
import { BlockRegistry } from '../src/core/registry/block-registry.ts';
import { parseBuildBlueprint } from '../src/core/schema.ts';
import { compileBlueprint } from '../src/core/compiler/compile.ts';
import { lintSpatial } from '../src/core/linter/spatial-linter.ts';
import { analyzeRoomMap, renderRoomMapsText } from '../src/core/ascii/room-map.ts';
import { renderInteriorContactSheetPng } from '../src/core/render/interior-contact-sheet.ts';

let registry: BlockRegistry;

beforeAll(() => {
  const raw = JSON.parse(
    readFileSync(resolve(process.cwd(), 'public/mcmeta/blocks.json'), 'utf8')
  ) as RawBlocksJson;
  registry = new BlockRegistry(raw);
});

describe('Task 4: mcbuild room-map shell scanner & interior richness telemetry', () => {
  it('scans a multi-room shell and renders exact ASCII floor/wall maps, door aprons, windows, and free wall spans', () => {
    const bp = parseBuildBlueprint({
      version: '1.2',
      meta: { name: 'Room Map Cottage', size: [16, 9, 12] },
      zones: {
        living: {
          kind: 'room',
          floorY: 1,
          from: [1, 1, 1],
          to: [9, 6, 10],
          openings: [
            { id: 'front', pos: [5, 1, 10], facing: 'south', kind: 'door', connectsTo: 'exterior' },
            { id: 'to_study', pos: [9, 1, 5], facing: 'east', kind: 'archway', connectsTo: 'study' },
          ],
        },
        study: {
          kind: 'room',
          floorY: 1,
          from: [10, 1, 1],
          to: [14, 6, 10],
          openings: [
            { id: 'from_living', pos: [9, 1, 5], facing: 'west', kind: 'archway', connectsTo: 'living' },
          ],
        },
      },
      passes: [
        {
          id: 'p1_shell',
          ops: [
            { op: 'box', from: [1, 0, 1], to: [14, 0, 10], block: 'oak_planks' },
            { op: 'box', from: [1, 1, 1], to: [14, 6, 10], block: 'stone_bricks', mode: 'walls' },
            { op: 'box', from: [9, 1, 1], to: [9, 6, 10], block: 'stone_bricks' },
            { op: 'box', from: [1, 7, 1], to: [14, 7, 10], block: 'spruce_planks' },
            { op: 'door', pos: [5, 1, 10], block: 'oak_door', facing: 'south' },
            // Archway between living & study at x=9, z=5..6, y=1..3
            { op: 'box', from: [9, 1, 5], to: [9, 3, 6], block: 'air' },
            // Window on North wall of living room (z=1, x=4..6, y=2..3)
            { op: 'box', from: [4, 2, 1], to: [6, 3, 1], block: 'glass_pane' },
            // Light both rooms
            { op: 'set', pos: [5, 6, 5], block: 'lantern[hanging=true]' },
            { op: 'set', pos: [12, 6, 5], block: 'lantern[hanging=true]' },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    const spatial = lintSpatial(compiled.grid, registry, bp, compiled.zones);
    const livingMap = analyzeRoomMap(compiled.grid, compiled.zones.living, spatial);
    const studyMap = analyzeRoomMap(compiled.grid, compiled.zones.study, spatial);

    expect(livingMap.innerSize).toEqual([7, 6, 8]);
    expect(livingMap.asciiLines.some((l) => l.includes('G'))).toBe(true); // Window marked
    expect(livingMap.asciiLines.some((l) => l.includes('D'))).toBe(true); // Door/archway marked
    expect(livingMap.asciiLines.some((l) => l.includes('*'))).toBe(true); // BFS walkway connecting front door -> archway
    expect(studyMap.asciiLines.some((l) => l.includes('*'))).toBe(true); // Single-opening room still marks entry apron

    const text = renderRoomMapsText(compiled.grid, compiled.zones, spatial);
    expect(text).toContain('ROOM: living');
    expect(text).toContain('ROOM: study');
    expect(text).toContain('North');
    expect(text).toContain('window');
  });

  it('gracefully reports when a build defines zero interior zones', () => {
    const bp = parseBuildBlueprint({
      version: '1.2',
      meta: { name: 'No Zones', size: [8, 8, 8] },
      passes: [{ id: 'p1', ops: [{ op: 'box', from: [1, 0, 1], to: [6, 4, 6], block: 'stone', mode: 'hollow' }] }],
    });
    const compiled = compileBlueprint(bp, registry);
    const spatial = lintSpatial(compiled.grid, registry, bp, compiled.zones);
    const text = renderRoomMapsText(compiled.grid, compiled.zones, spatial);
    expect(text).toMatch(/no interior zones/i);
  });

  it('reports WINDOW_COVERED_INTERIOR warning and per-zone richness metrics without blocking empty shells', () => {
    const bp = parseBuildBlueprint({
      version: '1.2',
      meta: { name: 'Richness & Window Check', size: [12, 8, 12] },
      zones: {
        roomA: {
          kind: 'room',
          floorY: 1,
          from: [1, 1, 1],
          to: [10, 5, 10],
          openings: [{ id: 'd1', pos: [5, 1, 10], facing: 'south', kind: 'door', connectsTo: 'exterior' }],
        },
      },
      passes: [
        {
          id: 'p1',
          ops: [
            { op: 'box', from: [1, 0, 1], to: [10, 0, 10], block: 'oak_planks' },
            { op: 'box', from: [1, 1, 1], to: [10, 5, 10], block: 'stone_bricks', mode: 'walls' },
            { op: 'box', from: [1, 6, 1], to: [10, 6, 10], block: 'oak_planks' },
            { op: 'door', pos: [5, 1, 10], block: 'oak_door', facing: 'south' },
            { op: 'box', from: [5, 2, 1], to: [6, 3, 1], block: 'glass_pane' },
            // Cover inside of window at [5, 2, 2] with a solid bookshelf!
            { op: 'set', pos: [5, 2, 2], block: 'bookshelf' },
            { op: 'set', pos: [5, 5, 5], block: 'lantern[hanging=true]' },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    const spatial = lintSpatial(compiled.grid, registry, bp, compiled.zones);
    // Must be a warning (never hard error!)
    expect(spatial.issues.filter((i) => i.severity === 'error')).toHaveLength(0);
    expect(spatial.issues.some((i) => i.code === 'WINDOW_COVERED_INTERIOR')).toBe(true);

    const zStat = spatial.summary.zones.find((z) => z.name === 'roomA');
    expect(zStat).toBeDefined();
    expect(zStat!.coveredWindowsCount).toBeGreaterThanOrEqual(1);
    expect(typeof zStat!.floorCoveragePct).toBe('number');
    expect(typeof zStat!.wallDetailCount).toBe('number');
    expect(typeof zStat!.ceilingDetailCount).toBe('number');
  });

  it('runs CLI mcbuild room-map --json cleanly via tsx', () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'mcbuild-roommap-'));
    try {
      const samplePath = join(tempDir, 'house.mcbuild.json');
      writeFileSync(
        samplePath,
        JSON.stringify({
          version: '1.2',
          meta: { name: 'CLI RoomMap', size: [10, 8, 10] },
          zones: {
            main: { kind: 'room', floorY: 1, from: [1, 1, 1], to: [8, 5, 8] },
          },
          passes: [
            {
              id: 'p1',
              ops: [
                { op: 'box', from: [1, 0, 1], to: [8, 0, 8], block: 'oak_planks' },
                { op: 'box', from: [1, 1, 1], to: [8, 5, 8], block: 'stone_bricks', mode: 'walls' },
                { op: 'box', from: [1, 6, 1], to: [8, 6, 8], block: 'oak_planks' },
                { op: 'door', pos: [4, 1, 8], block: 'oak_door', facing: 'south' },
              ],
            },
          ],
        }),
        'utf8'
      );

      const cliTs = resolve(process.cwd(), 'src/cli/index.ts');
      const out = execFileSync(
        process.execPath,
        ['--import', 'tsx', cliTs, 'room-map', samplePath, '--json'],
        { encoding: 'utf8' }
      );
      const parsed = JSON.parse(out) as { rooms: Array<{ name: string; innerSize: number[] }> };
      expect(parsed.rooms).toHaveLength(1);
      expect(parsed.rooms[0].name).toBe('main');
      expect(parsed.rooms[0].innerSize).toEqual([6, 5, 6]);
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });
});

describe('Task 5: Automatic <slug>_interiors.png eye-level contact sheet', () => {
  it('renders a valid 1280x860 PNG contact sheet when interior zones exist and returns null when none exist', () => {
    const bpEmpty = parseBuildBlueprint({
      version: '1.2',
      meta: { name: 'No Rooms', size: [8, 8, 8] },
      passes: [{ id: 'p1', ops: [{ op: 'box', from: [1, 0, 1], to: [6, 4, 6], block: 'stone', mode: 'hollow' }] }],
    });
    const compEmpty = compileBlueprint(bpEmpty, registry);
    const spEmpty = lintSpatial(compEmpty.grid, registry, bpEmpty, compEmpty.zones);
    expect(renderInteriorContactSheetPng(compEmpty.grid, compEmpty.zones, spEmpty, [])).toBeNull();

    const bpRooms = parseBuildBlueprint({
      version: '1.2',
      meta: { name: 'Two Room Cottage', size: [14, 9, 12] },
      zones: {
        foyer: { kind: 'hallway', floorY: 1, from: [1, 1, 1], to: [6, 5, 10] },
        parlor: { kind: 'room', floorY: 1, from: [7, 1, 1], to: [12, 5, 10] },
      },
      passes: [
        {
          id: 'p1',
          ops: [
            { op: 'box', from: [1, 0, 1], to: [12, 0, 10], block: 'oak_planks' },
            { op: 'box', from: [1, 1, 1], to: [12, 5, 10], block: 'stone_bricks', mode: 'walls' },
            { op: 'box', from: [1, 6, 1], to: [12, 6, 10], block: 'spruce_planks' },
            { op: 'door', pos: [4, 1, 10], block: 'oak_door', facing: 'south' },
            { op: 'set', pos: [4, 5, 5], block: 'lantern[hanging=true]' },
            { op: 'set', pos: [9, 5, 5], block: 'lantern[hanging=true]' },
          ],
        },
      ],
    });
    const compRooms = compileBlueprint(bpRooms, registry);
    const spRooms = lintSpatial(compRooms.grid, registry, bpRooms, compRooms.zones);
    const sheet = renderInteriorContactSheetPng(compRooms.grid, compRooms.zones, spRooms, spRooms.issues);
    expect(sheet).not.toBeNull();
    expect(sheet!.shotCount).toBeGreaterThanOrEqual(2);
    // Ensure zero duplicate camera labels/panels
    expect(new Set(sheet!.labels).size).toBe(sheet!.labels.length);
    expect(Array.from(sheet!.png.subarray(0, 4))).toEqual([137, 80, 78, 71]);
  }, 15_000);

  it('auto-renders <slug>_interiors.png during mcbuild check for aesthetic multi-room builds and respects --no-interiors', () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'mcbuild-check-int-'));
    try {
      const bpPath = join(tempDir, 'villa.mcbuild.json');
      writeFileSync(
        bpPath,
        JSON.stringify({
          version: '1.2',
          meta: { name: 'Villa', mode: 'aesthetic', size: [12, 8, 12] },
          zones: {
            hall: {
              kind: 'room',
              floorY: 1,
              from: [1, 1, 1],
              to: [10, 5, 10],
              openings: [{ id: 'd1', pos: [5, 1, 10], facing: 'south', kind: 'door', connectsTo: 'exterior' }],
            },
          },
          passes: [
            {
              id: 'p1',
              ops: [
                { op: 'box', from: [1, 0, 1], to: [10, 0, 10], block: 'oak_planks' },
                { op: 'box', from: [1, 1, 1], to: [10, 5, 10], block: 'stone_bricks', mode: 'walls' },
                { op: 'box', from: [1, 6, 1], to: [10, 6, 10], block: 'oak_planks' },
                { op: 'door', pos: [5, 1, 10], block: 'oak_door', facing: 'south' },
                { op: 'set', pos: [5, 5, 5], block: 'lantern[hanging=true]' },
              ],
            },
          ],
        }),
        'utf8'
      );

      const cliTs = resolve(process.cwd(), 'src/cli/index.ts');
      const out = execFileSync(
        process.execPath,
        ['--import', 'tsx', cliTs, 'check', bpPath, '--no-launcher'],
        { encoding: 'utf8' }
      );
      expect(out).toContain('villa_interiors.png');
      const intPng = readFileSync(join(tempDir, 'villa_interiors.png'));
      expect(Array.from(intPng.subarray(0, 4))).toEqual([137, 80, 78, 71]);

      // Now verify --no-interiors skips writing it
      rmSync(join(tempDir, 'villa_interiors.png'));
      execFileSync(
        process.execPath,
        ['--import', 'tsx', cliTs, 'check', bpPath, '--no-launcher', '--no-interiors'],
        { encoding: 'utf8' }
      );
      expect(() => readFileSync(join(tempDir, 'villa_interiors.png'))).toThrow();
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  }, 15_000);
});
