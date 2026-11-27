import { describe, expect, it, beforeAll } from 'vitest';
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const REPO_ROOT = process.cwd();
const BUNDLED_CLI = resolve(REPO_ROOT, 'scripts', 'mcbuild.mjs');
const DIST_INDEX = resolve(REPO_ROOT, 'dist', 'index.html');

describe('Bundled Skill CLI, Auto-Load Viewer & Offline HTML Viewer (External Workspace)', () => {
  beforeAll(() => {
    if (!existsSync(BUNDLED_CLI) || !existsSync(DIST_INDEX)) {
      throw new Error(
        `Missing build artifacts (${BUNDLED_CLI} or ${DIST_INDEX}). Run "npm run build:skill" first.`
      );
    }
  });

  it('runs inspect, blocks, launcher (HTML), and autoload view server cleanly from a temp directory outside the repo', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'mcbuild-ext-'));
    const buildFile = join(tempDir, 'test-cottage.mcbuild.json');
    const sampleJson = readFileSync(
      resolve(REPO_ROOT, 'public', 'samples', 'observer-sugarcane-farm.mcbuild.json'),
      'utf8'
    );
    writeFileSync(buildFile, sampleJson, 'utf8');

    try {
      // 1. inspect --summary & check from external cwd
      const inspectOut = execFileSync(
        process.execPath,
        [BUNDLED_CLI, 'inspect', 'test-cottage.mcbuild.json', '--summary'],
        { cwd: tempDir, encoding: 'utf8' }
      );
      expect(inspectOut).toContain('0 error(s)');
      expect(inspectOut).toContain('Spatial QA:');

      const checkOut = execFileSync(
        process.execPath,
        [BUNDLED_CLI, 'check', 'test-cottage.mcbuild.json'],
        { cwd: tempDir, encoding: 'utf8' }
      );
      expect(checkOut).toContain('Rendered PNG preview');
      const pngPath = join(tempDir, 'test-cottage_preview.png');
      expect(existsSync(pngPath)).toBe(true);
      const pngHeader = Array.from(readFileSync(pngPath).subarray(0, 4));
      expect(pngHeader).toEqual([137, 80, 78, 71]);

      // 1b. materials BOM
      const matsOut = execFileSync(
        process.execPath,
        [BUNDLED_CLI, 'materials', 'test-cottage.mcbuild.json'],
        { cwd: tempDir, encoding: 'utf8' }
      );
      expect(matsOut).toContain('Survival Bill of Materials');
      expect(matsOut).toContain('stack(s)');

      // 1c. export -> import round-trip preserves structure and compiles cleanly
      execFileSync(
        process.execPath,
        [BUNDLED_CLI, 'export', 'test-cottage.mcbuild.json', '-o', 'roundtrip.litematic'],
        { cwd: tempDir, encoding: 'utf8' }
      );
      const importOut = execFileSync(
        process.execPath,
        [BUNDLED_CLI, 'import', 'roundtrip.litematic', '-o', 'reimported.mcbuild.json'],
        { cwd: tempDir, encoding: 'utf8' }
      );
      expect(importOut).toContain('compressed ops');
      const recheckOut = execFileSync(
        process.execPath,
        [BUNDLED_CLI, 'validate', 'reimported.mcbuild.json'],
        { cwd: tempDir, encoding: 'utf8' }
      );
      expect(recheckOut).toContain('0 error(s)');

      // 2. blocks lookup from external cwd
      const blocksOut = execFileSync(
        process.execPath,
        [BUNDLED_CLI, 'blocks', 'amethyst'],
        { cwd: tempDir, encoding: 'utf8' }
      );
      expect(blocksOut).toContain('minecraft:amethyst_block');

      // 3. launcher generates standalone offline HTML viewer with embedded build
      const launcherOut = execFileSync(
        process.execPath,
        [BUNDLED_CLI, 'launcher', 'test-cottage.mcbuild.json'],
        { cwd: tempDir, encoding: 'utf8' }
      );
      expect(launcherOut).toContain('view_test-cottage.html');
      expect(existsSync(join(tempDir, 'view_test-cottage.bat'))).toBe(false);

      const htmlPath = join(tempDir, 'view_test-cottage.html');
      expect(existsSync(htmlPath)).toBe(true);
      const htmlText = readFileSync(htmlPath, 'utf8');
      expect(htmlText).toContain('MCBuild 3D Studio -');
      expect(htmlText).toContain('__MCBUILD_OFFLINE_ASSETS__');
      expect(htmlText).toContain('__MCBUILD_EMBEDDED_BUILD__');
      expect(htmlText).toContain('test-cottage.mcbuild.json');

      // 4. view --no-open serves Studio + autoload metadata & file over HTTP
      const child = spawn(
        process.execPath,
        [BUNDLED_CLI, 'view', 'test-cottage.mcbuild.json', '--port', '4410', '--no-open'],
        { cwd: tempDir, stdio: ['ignore', 'pipe', 'pipe'] }
      );

      try {
        const runningUrl = await new Promise<string>((resolveUrl, rejectUrl) => {
          let buf = '';
          const timer = setTimeout(
            () => rejectUrl(new Error(`Timeout waiting for view server. Output:\n${buf}`)),
            10_000
          );
          child.stdout.on('data', (chunk: Buffer) => {
            buf += chunk.toString('utf8');
            const m = buf.match(/http:\/\/127\.0\.0\.1:\d+/);
            if (m) {
              clearTimeout(timer);
              resolveUrl(m[0]);
            }
          });
          child.stderr.on('data', (chunk: Buffer) => {
            buf += chunk.toString('utf8');
          });
          child.on('exit', (code) => {
            clearTimeout(timer);
            rejectUrl(new Error(`view server exited early (${code}). Output:\n${buf}`));
          });
        });

        const metaRes = await fetch(`${runningUrl}/__mcbuild_autoload_meta`);
        expect(metaRes.status).toBe(200);
        expect(await metaRes.json()).toEqual({
          hasFile: true,
          filename: 'test-cottage.mcbuild.json',
          kind: 'json',
        });

        const fileRes = await fetch(`${runningUrl}/__mcbuild_autoload_file`);
        expect(fileRes.status).toBe(200);
        const servedJson = (await fileRes.json()) as { meta: { name: string } };
        expect(servedJson.meta.name).toBe('Observer Sugarcane Farm (8-Bay)');

        const htmlRes = await fetch(`${runningUrl}/index.html`);
        expect(htmlRes.status).toBe(200);
        expect(await htmlRes.text()).toContain('MCBuild Studio');

        const blocksRes = await fetch(`${runningUrl}/mcmeta/blocks.json`);
        expect(blocksRes.status).toBe(200);
        const blocksObj = (await blocksRes.json()) as Record<string, unknown>;
        expect('stone' in blocksObj).toBe(true);

        // 5. SSE /__mcbuild_events broadcasts event: reload when file changes on disk
        const sseAbort = new AbortController();
        const sseRes = await fetch(`${runningUrl}/__mcbuild_events`, {
          signal: sseAbort.signal,
        });
        expect(sseRes.status).toBe(200);
        expect(sseRes.headers.get('content-type')).toContain('text/event-stream');

        const reader = sseRes.body!.getReader();
        const decoder = new TextDecoder();
        let sseBuf = '';
        await new Promise((r) => setTimeout(r, 120));
        writeFileSync(
          buildFile,
          sampleJson.replace('Observer Sugarcane Farm (8-Bay)', 'Observer Sugarcane Farm Reloaded'),
          'utf8'
        );

        const sseDeadline = Date.now() + 6000;
        while (!sseBuf.includes('event: reload') && Date.now() < sseDeadline) {
          const chunk = await Promise.race([
            reader.read(),
            new Promise<null>((r) => setTimeout(() => r(null), 500)),
          ]);
          if (chunk && !chunk.done && chunk.value) {
            sseBuf += decoder.decode(chunk.value, { stream: true });
          }
        }
        sseAbort.abort();
        expect(sseBuf).toContain('event: reload');
        expect(sseBuf).toContain('test-cottage.mcbuild.json');
      } finally {
        if (child.exitCode === null) {
          await new Promise<void>((resolveExit) => {
            child.once('exit', () => resolveExit());
            child.kill();
            setTimeout(resolveExit, 1500).unref();
          });
        }
      }
    } finally {
      rmSync(tempDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    }
  }, 15_000);
});
