import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { NbtFile } from 'deepslate';
import type { RawBlocksJson } from '../src/core/types.ts';
import { BlockRegistry } from '../src/core/registry/block-registry.ts';
import { parseAssemblyBlueprint } from '../src/core/assembly/assembly-schema.ts';
import { compileAssembly } from '../src/core/assembly/assembly-compiler.ts';
import { exportMultiRegionLitematic, importLitematic } from '../src/core/schematic/litematic.ts';

let registry: BlockRegistry;

beforeAll(() => {
  const raw = JSON.parse(
    readFileSync(resolve(process.cwd(), 'public/mcmeta/blocks.json'), 'utf8')
  ) as RawBlocksJson;
  registry = new BlockRegistry(raw);
});

async function getFreePort(): Promise<number> {
  return new Promise((res, rej) => {
    const srv = createServer();
    srv.once('error', rej);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      srv.close((err) => (err ? rej(err) : res(port)));
    });
  });
}

describe('/mcbuild-large End-to-End Pipeline & CLI/SSE Verification', () => {
  const tempDirs: string[] = [];

  afterAll(() => {
    for (const dir of tempDirs) {
      try {
        rmSync(dir, { recursive: true, force: true });
      } catch {
        // Ignore locked handles on teardown
      }
    }
  });

  it('compiles Grand Citadel (320x84x320) with 0 errors/warnings and round-trips multi-region .litematic', () => {
    const citadelDir = resolve(process.cwd(), 'public/samples/grand-citadel');
    const assemblyPath = join(citadelDir, 'grand-citadel.mcassembly.json');
    const parsed = parseAssemblyBlueprint(JSON.parse(readFileSync(assemblyPath, 'utf8')));

    const compiled = compileAssembly(parsed, registry, (relPath) => {
      return JSON.parse(readFileSync(resolve(dirname(assemblyPath), relPath), 'utf8'));
    });

    expect(compiled.stats.size).toEqual([320, 84, 320]);
    expect(compiled.stats.errorCount).toBe(0);
    expect(compiled.stats.warningCount).toBe(0);
    expect(compiled.stats.nonAirBlocks).toBeGreaterThan(300_000);
    expect(compiled.moduleReports.length).toBe(4);
    for (const rep of compiled.moduleReports) {
      expect(rep.skyLeakCount).toBe(0);
      expect(rep.darkClustersCount).toBe(0);
      expect(rep.errorCount).toBe(0);
      expect(rep.warningCount).toBe(0);
    }

    const bytes = exportMultiRegionLitematic(compiled.world, compiled.placements, {
      name: 'Grand Citadel',
      author: 'Vitest',
      description: 'E2E Round-Trip',
      mcDataVersion: 4189,
    });

    const nbt = NbtFile.read(bytes);
    const meta = nbt.root.getCompound('Metadata');
    const regions = nbt.root.getCompound('Regions');
    expect(meta.getNumber('TotalBlocks')).toBe(compiled.world.countNonAir());
    expect(meta.getNumber('RegionCount')).toBeGreaterThan(10);
    expect(regions.has('royal_keep')).toBe(true);
    expect(regions.has('gatehouse')).toBe(true);

    const decoded = importLitematic(bytes, registry);
    expect(decoded.grid.countNonAir()).toBe(compiled.world.countNonAir());
  }, 45_000);

  it('runs bundled CLI commands (init-assembly, check, render, materials, export, launcher) and live SSE reload', async () => {
    const cliScript = resolve(process.cwd(), 'scripts/mcbuild.mjs');
    const workDir = mkdtempSync(join(tmpdir(), 'mcbuild-large-e2e-'));
    tempDirs.push(workDir);

    // 1. Scaffold verification
    const scaffoldDir = join(workDir, 'scaffold');
    execFileSync(
      process.execPath,
      [cliScript, 'init-assembly', scaffoldDir, '--size', '160x64x160', '--name', 'Scaffold Test'],
      { cwd: workDir, stdio: 'pipe' }
    );
    expect(existsSync(join(scaffoldDir, 'scaffold.mcassembly.json'))).toBe(true);
    expect(existsSync(join(scaffoldDir, 'modules'))).toBe(true);

    // 2. Build a clean 2-module test assembly in workDir/citadel
    const projectDir = join(workDir, 'citadel');
    const modulesDir = join(projectDir, 'modules');
    mkdirSync(modulesDir, { recursive: true });

    const bayJson = (desc: string) => ({
      version: '1.1',
      meta: {
        name: 'Mini Hall Bay',
        author: 'Vitest',
        description: desc,
        style: 'medieval',
        mode: 'aesthetic',
        size: [9, 9, 9],
        front: 'south',
        mcDataVersion: 4189,
      },
      zones: {
        hall: { kind: 'room', from: [1, 1, 1], to: [7, 7, 7] },
      },
      passes: [
        {
          id: 'shell',
          ops: [
            { op: 'box', from: [0, 0, 0], to: [8, 8, 8], block: 'stone_bricks', mode: 'hollow' },
            { op: 'plane', from: [1, 0, 1], to: [7, 0, 7], block: 'spruce_planks' },
            { op: 'box', from: [8, 1, 3], to: [8, 3, 5], block: 'air' },
            { op: 'box', from: [0, 1, 3], to: [0, 3, 5], block: 'air' },
            { op: 'set', pos: [4, 7, 4], block: 'lantern[hanging=true]' },
            { op: 'set', pos: [4, 1, 4], block: 'crafting_table' },
            { op: 'set', pos: [5, 1, 4], block: 'chest[facing=south]' },
          ],
        },
      ],
    });

    const bayPath = join(modulesDir, 'bay.mcbuild.json');
    writeFileSync(bayPath, JSON.stringify(bayJson('Initial Bay'), null, 2));

    const assemblyJson = {
      version: '1.0',
      meta: {
        name: 'Test Manor',
        author: 'Vitest',
        description: 'Compact multi-module E2E test assembly',
        style: 'medieval',
        mode: 'aesthetic',
        size: [64, 24, 64],
        front: 'south',
        mcDataVersion: 4189,
      },
      sitePasses: [
        {
          id: 'courtyard',
          ops: [{ op: 'plane', from: [4, 0, 4], to: [59, 0, 59], block: 'grass_block' }],
        },
      ],
      modules: {
        bay: {
          file: 'modules/bay.mcbuild.json',
          sockets: [
            { id: 'west', pos: [0, 1, 4], facing: 'west', width: 3, height: 3, kind: 'hallway' },
            { id: 'east', pos: [8, 1, 4], facing: 'east', width: 3, height: 3, kind: 'hallway' },
          ],
        },
      },
      placements: [
        { id: 'bay_a', module: 'bay', at: [16, 1, 20], rotate: 0, regionGroup: 'West_Wing' },
        { id: 'bay_b', module: 'bay', at: [25, 1, 20], rotate: 0, regionGroup: 'East_Wing' },
      ],
      connections: [{ from: 'bay_a.east', to: 'bay_b.west', maxGap: 1 }],
    };

    const assemblyPath = join(projectDir, 'test-manor.mcassembly.json');
    writeFileSync(assemblyPath, JSON.stringify(assemblyJson, null, 2));

    // check --no-launcher
    execFileSync(process.execPath, [cliScript, 'check', assemblyPath, '--no-launcher'], {
      cwd: workDir,
      stdio: 'pipe',
    });
    expect(existsSync(join(projectDir, 'test-manor_preview.png'))).toBe(true);

    // render --wireframe & --focus
    const wirePng = join(projectDir, 'wire.png');
    const focusPng = join(projectDir, 'focus.png');
    execFileSync(
      process.execPath,
      [cliScript, 'render', assemblyPath, '--wireframe', '-o', wirePng],
      { cwd: workDir, stdio: 'pipe' }
    );
    execFileSync(
      process.execPath,
      [cliScript, 'render', assemblyPath, '--focus', 'bay_a', '-o', focusPng],
      { cwd: workDir, stdio: 'pipe' }
    );
    expect(readFileSync(wirePng).subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
    expect(readFileSync(focusPng).subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));

    // materials --json
    const matOut = execFileSync(
      process.execPath,
      [cliScript, 'materials', assemblyPath, '--json'],
      { cwd: workDir, encoding: 'utf8' }
    );
    const matData = JSON.parse(matOut) as { materials: Array<{ block: string; count: number }> };
    expect(matData.materials.length).toBeGreaterThan(2);

    // export .litematic
    const outLite = join(projectDir, 'test-manor.litematic');
    execFileSync(process.execPath, [cliScript, 'export', assemblyPath, '-o', outLite], {
      cwd: workDir,
      stdio: 'pipe',
    });
    const liteNbt = NbtFile.read(readFileSync(outLite));
    expect(liteNbt.root.getCompound('Regions').has('bay_a')).toBe(true);
    expect(liteNbt.root.getCompound('Regions').has('bay_b')).toBe(true);

    // launcher (standalone offline HTML viewer, zero .bat files)
    execFileSync(process.execPath, [cliScript, 'launcher', assemblyPath], {
      cwd: workDir,
      stdio: 'pipe',
    });
    const htmlPath = join(projectDir, 'view_test-manor.html');
    expect(existsSync(htmlPath)).toBe(true);
    expect(existsSync(join(projectDir, 'view_test-manor.bat'))).toBe(false);
    const htmlContent = readFileSync(htmlPath, 'utf8');
    expect(htmlContent).toContain('__MCBUILD_EMBEDDED_BUILD__');
    expect(htmlContent).toContain('modules/bay.mcbuild.json');

    // Live SSE view server verification
    const port = await getFreePort();
    let child: ChildProcess | null = null;
    try {
      child = spawn(
        process.execPath,
        [cliScript, 'view', assemblyPath, '--port', String(port), '--no-open'],
        { cwd: workDir, stdio: 'ignore' }
      );

      const baseUrl = `http://127.0.0.1:${port}`;
      let autoloadOk = false;
      for (let i = 0; i < 40; i++) {
        try {
          const resp = await fetch(`${baseUrl}/__mcbuild_autoload_meta`);
          if (resp.ok) {
            const payload = (await resp.json()) as { hasFile?: boolean; kind?: string };
            expect(payload.hasFile).toBe(true);
            expect(payload.kind).toBe('assembly');
            autoloadOk = true;
            break;
          }
        } catch {
          // Server still starting
        }
        await new Promise((r) => setTimeout(r, 100));
      }
      expect(autoloadOk).toBe(true);

      // Module serving + traversal guard
      const modResp = await fetch(
        `${baseUrl}/__mcbuild_assembly_module?path=${encodeURIComponent('modules/bay.mcbuild.json')}`
      );
      expect(modResp.status).toBe(200);
      const traversalResp = await fetch(
        `${baseUrl}/__mcbuild_assembly_module?path=${encodeURIComponent('../secret.json')}`
      );
      expect(traversalResp.status).toBe(403);

      // SSE reload triggered by module modification inside modules/
      const sseController = new AbortController();
      const sseResp = await fetch(`${baseUrl}/__mcbuild_events`, {
        signal: sseController.signal,
      });
      expect(sseResp.ok).toBe(true);
      const reader = sseResp.body!.getReader();
      const decoder = new TextDecoder();

      // Let watcher settle, then trigger module file change
      await new Promise((r) => setTimeout(r, 250));
      writeFileSync(bayPath, JSON.stringify(bayJson('Updated Bay Live Reload'), null, 2));

      let gotReload = false;
      let buffer = '';
      const deadline = Date.now() + 8000;
      while (Date.now() < deadline && !gotReload) {
        const readPromise = reader.read();
        const timeoutPromise = new Promise<{ value: undefined; done: true }>((r) =>
          setTimeout(() => r({ value: undefined, done: true }), 1000)
        );
        const chunk = await Promise.race([readPromise, timeoutPromise]);
        if (chunk.value) {
          buffer += decoder.decode(chunk.value, { stream: true });
          if (buffer.includes('event: reload')) {
            gotReload = true;
            break;
          }
        }
      }
      sseController.abort();
      expect(gotReload).toBe(true);
    } finally {
      if (child && !child.killed) {
        child.kill();
      }
    }
  }, 25_000);
});
