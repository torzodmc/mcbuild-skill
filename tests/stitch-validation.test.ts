import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { RawBlocksJson } from '../src/core/types.ts';
import { BlockRegistry } from '../src/core/registry/block-registry.ts';
import { parseBuildBlueprint } from '../src/core/schema.ts';
import { compileBlueprint } from '../src/core/compiler/compile.ts';

const STITCH_PY = resolve(process.cwd(), 'tools', 'stitch_to_html.py');
const PYTHON_BIN = process.platform === 'win32' ? 'python' : 'python3';

function runStitch(args: string[]): { ok: boolean; stdout: string; stderr: string } {
  try {
    const stdout = execFileSync(PYTHON_BIN, [STITCH_PY, ...args], {
      cwd: process.cwd(),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { ok: true, stdout, stderr: '' };
  } catch (err: unknown) {
    const e = err as { stdout?: string; stderr?: string };
    return {
      ok: false,
      stdout: String(e.stdout ?? ''),
      stderr: String(e.stderr ?? ''),
    };
  }
}

describe('tools/stitch_to_html.py Pre-Flight Compilation Gate (Zero Broken HTML Output)', () => {
  it('passes all 7 showcase .mcbuild.json files in pure-Python mode with zero false positives', () => {
    const samples = [
      'public/samples/gothic-alchemist-house.mcbuild.json',
      'public/samples/arcane-wizard-tower.mcbuild.json',
      'public/samples/auto-storage-sorter-8slice.mcbuild.json',
      'public/samples/observer-sugarcane-farm.mcbuild.json',
      'public/samples/iron-golem-farm.mcbuild.json',
      'public/samples/rail-mob-pickup-grinder.mcbuild.json',
      'public/samples/auto-wool-and-piston-farm.mcbuild.json',
    ];
    for (const rel of samples) {
      const res = runStitch([resolve(process.cwd(), rel), '--check-only', '--python-only']);
      expect(res.ok, `${rel} failed:\n${res.stderr}\n${res.stdout}`).toBe(true);
      expect(res.stdout).toContain('passed compilation check');
    }
  }, 15_000);

  it('refuses to write HTML and prints exact errors on unknown blocks, bad properties, bad ops, and missing refs (both Node and pure-Python modes)', () => {
    const workDir = mkdtempSync(join(tmpdir(), 'mcbuild-stitch-err-'));
    try {
      const badJsonPath = join(workDir, 'broken_build.mcbuild.json');
      const outHtmlPath = join(workDir, 'view_broken_build.html');

      writeFileSync(
        badJsonPath,
        JSON.stringify(
          {
            version: '1.2',
            meta: { name: 'Broken Test', size: [12, 12, 12] },
            vars: { baseY: 1 },
            palettes: { $wall: 'stone_bricks' },
            passes: [
              {
                id: 'bad',
                ops: [
                  { op: 'set', pos: [1, '$baseY', 1], block: 'totally_fake_block_xyz' },
                  { op: 'set', pos: [2, 1, 1], block: 'oak_stairs[facing=diagonal]' },
                  { op: 'set', pos: [3, '$missingVar', 1], block: '$undefined_palette' },
                  { op: 'place', component: 'no_such_comp', at: [4, 1, 1] },
                ],
              },
            ],
          },
          null,
          2
        ),
        'utf8'
      );

      // 1. Pure-Python mode (simulates web/VM Python sandbox with no Node.js!)
      const pyRes = runStitch([badJsonPath, '-o', outHtmlPath, '--python-only']);
      expect(pyRes.ok).toBe(false);
      expect(existsSync(outHtmlPath)).toBe(false);
      expect(pyRes.stderr).toContain('NO HTML FILE WAS CREATED');
      expect(pyRes.stderr).toContain('totally_fake_block_xyz');
      expect(pyRes.stderr).toContain('diagonal');
      expect(pyRes.stderr).toContain('missingVar');
      expect(pyRes.stderr).toContain('$undefined_palette');
      expect(pyRes.stderr).toContain('no_such_comp');

      // 2. Default Node-backed mode (invokes scripts/mcbuild.mjs validate!)
      const nodeRes = runStitch([badJsonPath, '-o', outHtmlPath]);
      expect(nodeRes.ok).toBe(false);
      expect(existsSync(outHtmlPath)).toBe(false);
      expect(nodeRes.stderr).toContain('NO HTML FILE WAS CREATED');
    } finally {
      rmSync(workDir, { recursive: true, force: true });
    }
  });

  it('refuses to write HTML when a child module in .mcassembly.json has compile errors, and succeeds once fixed', () => {
    const workDir = mkdtempSync(join(tmpdir(), 'mcbuild-stitch-asm-'));
    try {
      mkdirSync(join(workDir, 'modules'), { recursive: true });
      const modPath = join(workDir, 'modules', 'tower.mcbuild.json');
      const asmPath = join(workDir, 'keep.mcassembly.json');
      const outHtmlPath = join(workDir, 'view_keep.html');

      // Write broken module (bad enum in gable_roof + fake block)
      writeFileSync(
        modPath,
        JSON.stringify({
          version: '1.1',
          meta: { name: 'Tower', size: [8, 8, 8] },
          passes: [
            {
              id: 'shell',
              ops: [
                { op: 'box', from: [1, 0, 1], to: [6, 5, 6], block: 'nonexistent_castle_brick' },
              ],
            },
          ],
        }),
        'utf8'
      );

      writeFileSync(
        asmPath,
        JSON.stringify({
          version: '1.0',
          meta: { name: 'Mini Keep', size: [32, 32, 32] },
          modules: {
            tower: { file: 'modules/tower.mcbuild.json', sockets: [] },
          },
          placements: [{ id: 't1', module: 'tower', at: [4, 0, 4] }],
        }),
        'utf8'
      );

      // Pure-Python mode blocks HTML creation and reports module error!
      const pyBad = runStitch([asmPath, '-o', outHtmlPath, '--python-only']);
      expect(pyBad.ok).toBe(false);
      expect(existsSync(outHtmlPath)).toBe(false);
      expect(pyBad.stderr).toContain('nonexistent_castle_brick');

      // Node mode also blocks HTML creation!
      const nodeBad = runStitch([asmPath, '-o', outHtmlPath]);
      expect(nodeBad.ok).toBe(false);
      expect(existsSync(outHtmlPath)).toBe(false);

      // Fix the module block ID -> now stitch_to_html.py succeeds and creates view_keep.html!
      writeFileSync(
        modPath,
        JSON.stringify({
          version: '1.1',
          meta: { name: 'Tower', size: [8, 8, 8] },
          passes: [
            {
              id: 'shell',
              ops: [{ op: 'box', from: [1, 0, 1], to: [6, 5, 6], block: 'stone_bricks' }],
            },
          ],
        }),
        'utf8'
      );

      const okRes = runStitch([asmPath, '-o', outHtmlPath]);
      expect(okRes.ok, okRes.stderr).toBe(true);
      expect(existsSync(outHtmlPath)).toBe(true);
    } finally {
      rmSync(workDir, { recursive: true, force: true });
    }
  });

  it('compiles a 256x256x256 10-pass single .mcbuild.json rapidly by auto-disabling per-pass snapshots', () => {
    const rawBlocks = JSON.parse(
      readFileSync(resolve(process.cwd(), 'public/mcmeta/blocks.json'), 'utf8')
    ) as RawBlocksJson;
    const registry = new BlockRegistry(rawBlocks);

    const bp = parseBuildBlueprint({
      version: '1.1',
      meta: { name: 'Giant 256^3 Monument', mode: 'aesthetic', size: [256, 256, 256] },
      passes: Array.from({ length: 10 }, (_, i) => ({
        id: `pass_${i + 1}`,
        ops: [
          {
            op: 'box',
            from: [40 + i * 2, i * 6, 40 + i * 2],
            to: [200 - i * 2, i * 6 + 5, 200 - i * 2],
            block: i % 2 === 0 ? 'stone_bricks' : 'deepslate_bricks',
            mode: 'walls',
          },
        ],
      })),
    });

    const t0 = performance.now();
    const compiled = compileBlueprint(bp, registry);
    const elapsedMs = performance.now() - t0;

    expect(compiled.passSnapshots).toHaveLength(0);
    expect(compiled.stats.nonAirBlocks).toBeGreaterThan(20_000);
    expect(elapsedMs).toBeLessThan(2500);
  });
});
