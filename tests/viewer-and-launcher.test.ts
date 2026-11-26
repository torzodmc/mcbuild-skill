import { describe, expect, it, beforeAll } from 'vitest';
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const REPO_ROOT = process.cwd();
const BUNDLED_CLI = resolve(REPO_ROOT, 'scripts', 'mcbuild.mjs');
const DIST_INDEX = resolve(REPO_ROOT, 'dist', 'index.html');

describe('Bundled Skill CLI, Auto-Load Viewer & .bat Launcher (External Workspace)', () => {
  beforeAll(() => {
    if (!existsSync(BUNDLED_CLI) || !existsSync(DIST_INDEX)) {
      throw new Error(
        `Missing build artifacts (${BUNDLED_CLI} or ${DIST_INDEX}). Run "npm run build:skill" first.`
      );
    }
  });

  it('runs inspect, blocks, launcher (.bat), and autoload view server cleanly from a temp directory outside the repo', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'mcbuild-ext-'));
    const buildFile = join(tempDir, 'test-cottage.mcbuild.json');
    const sampleJson = readFileSync(
      resolve(REPO_ROOT, 'public', 'samples', 'observer-sugarcane-farm.mcbuild.json'),
      'utf8'
    );
    writeFileSync(buildFile, sampleJson, 'utf8');

    try {
      // 1. inspect from external cwd
      const inspectOut = execFileSync(
        process.execPath,
        [BUNDLED_CLI, 'inspect', 'test-cottage.mcbuild.json'],
        { cwd: tempDir, encoding: 'utf8' }
      );
      expect(inspectOut).toContain('0 error(s)');

      // 2. blocks lookup from external cwd
      const blocksOut = execFileSync(
        process.execPath,
        [BUNDLED_CLI, 'blocks', 'amethyst'],
        { cwd: tempDir, encoding: 'utf8' }
      );
      expect(blocksOut).toContain('minecraft:amethyst_block');

      // 3. launcher generates CRLF .bat pointing to %~dp0test-cottage.mcbuild.json
      const launcherOut = execFileSync(
        process.execPath,
        [BUNDLED_CLI, 'launcher', 'test-cottage.mcbuild.json'],
        { cwd: tempDir, encoding: 'utf8' }
      );
      expect(launcherOut).toContain('view_test-cottage.bat');

      const batPath = join(tempDir, 'view_test-cottage.bat');
      expect(existsSync(batPath)).toBe(true);
      const batText = readFileSync(batPath, 'utf8');
      expect(batText).toContain('\r\n');
      expect(batText).toContain('%~dp0test-cottage.mcbuild.json');
      expect(batText).toContain('mcbuild.mjs');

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
  });
});
