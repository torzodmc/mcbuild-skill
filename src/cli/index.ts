import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { spawn } from 'node:child_process';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MC_DATA_VERSIONS, type RawBlocksJson, type SchematicMeta } from '../core/types.ts';
import { BlockRegistry } from '../core/registry/block-registry.ts';
import { parseBuildBlueprint } from '../core/schema.ts';
import { compileBlueprint } from '../core/compiler/compile.ts';
import { lintPhysics } from '../core/linter/physics-linter.ts';
import { lintRedstone } from '../core/linter/redstone-linter.ts';
import { renderAsciiSlice, renderElevationSummary } from '../core/ascii/ascii-renderer.ts';
import { exportLitematic } from '../core/schematic/litematic.ts';
import { exportSpongeSchem } from '../core/schematic/sponge-schem.ts';
import { exportVanillaStructure } from '../core/schematic/vanilla-nbt.ts';
import type { VoxelGrid } from '../core/voxel-grid.ts';

const THIS_FILE = fileURLToPath(import.meta.url);

function resolveEngineRoot(): string {
  const here = dirname(THIS_FILE);
  const candidates = [
    resolve(here, '..'), // Bundled at <root>/scripts/mcbuild.mjs
    resolve(here, '..', '..'), // Source at <root>/src/cli/index.ts
    process.cwd(),
  ];
  for (const cand of candidates) {
    if (
      existsSync(join(cand, 'dist', 'mcmeta', 'blocks.json')) ||
      existsSync(join(cand, 'public', 'mcmeta', 'blocks.json'))
    ) {
      return cand;
    }
  }
  throw new Error(
    `Could not locate MCBuild assets (blocks.json) relative to ${THIS_FILE} or ${process.cwd()}`
  );
}

function resolveBlocksJsonPath(engineRoot: string): string {
  const distPath = join(engineRoot, 'dist', 'mcmeta', 'blocks.json');
  if (existsSync(distPath)) return distPath;
  const publicPath = join(engineRoot, 'public', 'mcmeta', 'blocks.json');
  if (existsSync(publicPath)) return publicPath;
  throw new Error(`Missing blocks.json in ${engineRoot}`);
}

function loadRegistry(engineRoot: string): BlockRegistry {
  const blocksPath = resolveBlocksJsonPath(engineRoot);
  const raw = JSON.parse(readFileSync(blocksPath, 'utf8')) as RawBlocksJson;
  return new BlockRegistry(raw);
}

export function runAllLinters(grid: VoxelGrid, registry: BlockRegistry) {
  return [...lintPhysics(grid, registry), ...lintRedstone(grid, registry)];
}

function printHelp(): void {
  console.log(`MCBuild CLI — AI Minecraft Blueprint Compiler, 3D Viewer & Exporter

Usage:
  mcbuild inspect <file.mcbuild.json> [--slice-y 0,2,5] [--slice-z N] [--elevation]
  mcbuild validate <file.mcbuild.json>
  mcbuild blocks <search-query>
  mcbuild export <file.mcbuild.json> -o <out.litematic|out.schem|out.nbt> [--mc-version 1.21.4]
  mcbuild view [file.mcbuild.json|.litematic|.schem|.nbt] [--port 4173] [--no-open]
  mcbuild launcher <file.mcbuild.json|.litematic|.schem|.nbt> [-o view_<name>.bat]
`);
}

function getArgValue(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx !== -1 && idx + 1 < args.length) return args[idx + 1];
  return undefined;
}

type AutoloadKind = 'json' | 'litematic' | 'schem' | 'nbt';

function detectKind(filePath: string): AutoloadKind | null {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.json')) return 'json';
  if (lower.endsWith('.litematic')) return 'litematic';
  if (lower.endsWith('.schem')) return 'schem';
  if (lower.endsWith('.nbt')) return 'nbt';
  return null;
}

function mimeTypeForExt(ext: string): string {
  switch (ext.toLowerCase()) {
    case '.html':
      return 'text/html; charset=utf-8';
    case '.js':
    case '.mjs':
      return 'application/javascript; charset=utf-8';
    case '.css':
      return 'text/css; charset=utf-8';
    case '.json':
    case '.map':
      return 'application/json; charset=utf-8';
    case '.png':
      return 'image/png';
    case '.svg':
      return 'image/svg+xml';
    case '.ico':
      return 'image/x-icon';
    default:
      return 'application/octet-stream';
  }
}

async function listenOnFreePort(server: Server, startPort: number): Promise<number> {
  for (let offset = 0; offset < 48; offset++) {
    const port = startPort + offset;
    try {
      await new Promise<void>((resolveListen, rejectListen) => {
        const onError = (err: NodeJS.ErrnoException) => {
          server.removeListener('listening', onListen);
          rejectListen(err);
        };
        const onListen = () => {
          server.removeListener('error', onError);
          resolveListen();
        };
        server.once('error', onError);
        server.once('listening', onListen);
        server.listen(port, '127.0.0.1');
      });
      return port;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === 'EADDRINUSE' && offset < 47) continue;
      throw err;
    }
  }
  throw new Error(`No free ports found near ${startPort}`);
}

function openBrowserUrl(url: string): void {
  if (process.platform === 'win32') {
    const child = spawn('cmd.exe', ['/c', 'start', '', url], {
      detached: true,
      stdio: 'ignore',
    });
    child.unref();
  } else if (process.platform === 'darwin') {
    const child = spawn('open', [url], { detached: true, stdio: 'ignore' });
    child.unref();
  } else {
    const child = spawn('xdg-open', [url], { detached: true, stdio: 'ignore' });
    child.unref();
  }
}

async function runViewCommand(args: string[], engineRoot: string): Promise<void> {
  const distDir = resolve(engineRoot, 'dist');
  const indexHtml = join(distDir, 'index.html');
  if (!existsSync(indexHtml)) {
    throw new Error(
      `Missing built 3D Studio at ${indexHtml}. Run "npm run build" in ${engineRoot} first.`
    );
  }

  let fileArg: string | undefined;
  for (let i = 1; i < args.length; i++) {
    const a = args[i];
    if (a === '--port') {
      i++;
      continue;
    }
    if (a.startsWith('-')) continue;
    fileArg = a;
    break;
  }

  let absBuildFile: string | null = null;
  let buildKind: AutoloadKind | null = null;
  if (fileArg) {
    absBuildFile = resolve(process.cwd(), fileArg);
    if (!existsSync(absBuildFile)) {
      throw new Error(`Build file not found: ${absBuildFile}`);
    }
    buildKind = detectKind(absBuildFile);
    if (!buildKind) {
      throw new Error(
        `Unsupported file extension for "${fileArg}". Expected .mcbuild.json, .litematic, .schem, or .nbt.`
      );
    }
  }

  const portArg = getArgValue(args, '--port');
  const startPort = portArg ? Math.max(1024, parseInt(portArg, 10) || 4173) : 4173;
  const noOpen = args.includes('--no-open');

  const server = createServer((req, res) => {
    const reqUrl = new URL(req.url ?? '/', 'http://127.0.0.1');

    if (reqUrl.pathname === '/__mcbuild_autoload_meta') {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(
        JSON.stringify({
          hasFile: Boolean(absBuildFile),
          filename: absBuildFile ? basename(absBuildFile) : null,
          kind: buildKind,
        })
      );
      return;
    }

    if (reqUrl.pathname === '/__mcbuild_autoload_file') {
      if (!absBuildFile || !existsSync(absBuildFile)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('No autoload file configured');
        return;
      }
      const data = readFileSync(absBuildFile);
      res.writeHead(200, {
        'Content-Type':
          buildKind === 'json' ? 'application/json; charset=utf-8' : 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      res.end(data);
      return;
    }

    let relPath = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, '');
    if (!relPath) relPath = 'index.html';
    const candidate = resolve(distDir, relPath);
    if (candidate !== distDir && !candidate.startsWith(distDir + sep)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }

    let fileToServe = candidate;
    if (!existsSync(fileToServe) || statSync(fileToServe).isDirectory()) {
      // Fallback to index.html only for root/navigation routes without a file extension
      if (!extname(relPath)) {
        fileToServe = indexHtml;
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
    }

    const body = readFileSync(fileToServe);
    res.writeHead(200, {
      'Content-Type': mimeTypeForExt(extname(fileToServe)),
    });
    res.end(body);
  });

  const boundPort = await listenOnFreePort(server, startPort);
  const url = absBuildFile
    ? `http://127.0.0.1:${boundPort}/?autoload=1`
    : `http://127.0.0.1:${boundPort}/`;

  console.log(`MCBuild 3D Studio running at ${url}`);
  if (absBuildFile) {
    console.log(`Auto-loaded file: ${absBuildFile}`);
  }
  console.log('Press Ctrl+C (or close this window) to stop the local viewer server.');

  if (!noOpen) {
    openBrowserUrl(url);
  }

  const shutdown = () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 500).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

function runLauncherCommand(args: string[], engineRoot: string, registry: BlockRegistry): void {
  const fileArg = args[1];
  if (!fileArg) {
    throw new Error('Usage: mcbuild launcher <build-file> [-o view_<name>.bat]');
  }
  const absBuild = resolve(process.cwd(), fileArg);
  if (!existsSync(absBuild)) {
    throw new Error(`Build file not found: ${absBuild}`);
  }

  const kind = detectKind(absBuild);
  if (!kind) {
    throw new Error(
      `Unsupported build file "${fileArg}". Expected .mcbuild.json, .litematic, .schem, or .nbt.`
    );
  }

  let displayTitle = basename(absBuild);
  if (kind === 'json') {
    const rawJson = JSON.parse(readFileSync(absBuild, 'utf8'));
    const bp = parseBuildBlueprint(rawJson);
    const compiled = compileBlueprint(bp, registry, runAllLinters);
    displayTitle = bp.meta.name;
    if (compiled.stats.errorCount > 0) {
      for (const iss of compiled.issues.filter((i) => i.severity === 'error').slice(0, 10)) {
        console.error(`[ERROR] ${iss.code} @ [${iss.pos.join(',')}]: ${iss.message}`);
      }
      throw new Error(
        `Cannot generate launcher: ${compiled.stats.errorCount} error(s) found in ${absBuild}. Fix errors first.`
      );
    }
  }

  const outArg = getArgValue(args, '-o') ?? getArgValue(args, '--out');
  const slug = basename(absBuild)
    .replace(/\.mcbuild\.json$/i, '')
    .replace(/\.(json|litematic|schem|nbt)$/i, '');
  const absOut = outArg
    ? resolve(process.cwd(), outArg)
    : join(dirname(absBuild), `view_${slug}.bat`);

  const bundledCli = join(engineRoot, 'scripts', 'mcbuild.mjs');
  const sameFolder = resolve(dirname(absOut)) === resolve(dirname(absBuild));
  const targetExpr = sameFolder ? `%~dp0${basename(absBuild)}` : absBuild;

  const invokeLine =
    THIS_FILE.toLowerCase().endsWith('.mjs') || existsSync(bundledCli)
      ? `node "${THIS_FILE.toLowerCase().endsWith('.mjs') ? THIS_FILE : bundledCli}" view "${targetExpr}"`
      : `npx tsx "${THIS_FILE}" view "${targetExpr}"`;

  const batContent = [
    '@echo off',
    `title MCBuild 3D Studio - ${displayTitle}`,
    `echo Starting MCBuild 3D Studio for ${basename(absBuild)}...`,
    invokeLine,
    'if errorlevel 1 pause',
    '',
  ].join('\r\n');

  writeFileSync(absOut, batContent, 'utf8');
  console.log(`Created click-to-view launcher: ${absOut}`);
  console.log(`Double-click it to open "${displayTitle}" directly in the 3D Studio.`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const cmd = args[0];
  if (!cmd || cmd === '--help' || cmd === '-h') {
    printHelp();
    process.exit(0);
  }

  const engineRoot = resolveEngineRoot();

  if (cmd === 'view') {
    await runViewCommand(args, engineRoot);
    return;
  }

  const registry = loadRegistry(engineRoot);

  if (cmd === 'launcher') {
    runLauncherCommand(args, engineRoot, registry);
    return;
  }

  if (cmd === 'blocks') {
    const query = args[1] ?? '';
    const hits = registry.searchBlocks(query, 35);
    console.log(`Found ${hits.length} block(s) matching "${query}":`);
    for (const hit of hits) {
      const propStr = Object.entries(hit.properties)
        .map(([k, vals]) => `${k}=[${vals.join('|')}]`)
        .join(', ');
      console.log(`  ${hit.name}${propStr ? `  (${propStr})` : ''}`);
    }
    return;
  }

  if (cmd === 'validate' || cmd === 'inspect') {
    const fileArg = args[1];
    if (!fileArg) {
      console.error('Error: missing path to .mcbuild.json');
      process.exit(1);
    }
    const rawJson = JSON.parse(readFileSync(resolve(process.cwd(), fileArg), 'utf8'));
    const bp = parseBuildBlueprint(rawJson);
    const compiled = compileBlueprint(bp, registry, runAllLinters);

    console.log(`Build: ${bp.meta.name} (${bp.meta.mode}, size=${bp.meta.size.join('x')})`);
    console.log(
      `Blocks: ${compiled.stats.nonAirBlocks} | Unique States: ${compiled.stats.uniqueStates} | TileEntities: ${compiled.stats.tileEntitiesCount}`
    );
    console.log(
      `Lint Summary: ${compiled.stats.errorCount} error(s), ${compiled.stats.warningCount} warning(s)`
    );

    if (compiled.issues.length > 0) {
      console.log('\nDiagnostics:');
      const shown = compiled.issues.slice(0, 30);
      for (const iss of shown) {
        console.log(
          `  [${iss.severity.toUpperCase()}] ${iss.code} @ [${iss.pos.join(',')}]: ${iss.message}`
        );
      }
      if (compiled.issues.length > shown.length) {
        console.log(`  ... and ${compiled.issues.length - shown.length} more issue(s).`);
      }
    }

    if (cmd === 'inspect') {
      const sliceYArg = getArgValue(args, '--slice-y');
      const sliceZArg = getArgValue(args, '--slice-z');
      const sliceXArg = getArgValue(args, '--slice-x');
      const showElev = args.includes('--elevation') || (!sliceYArg && !sliceZArg && !sliceXArg);

      const yIndices = sliceYArg
        ? sliceYArg.split(',').map((s) => parseInt(s.trim(), 10))
        : [0, Math.min(2, bp.meta.size[1] - 1), Math.floor(bp.meta.size[1] / 2)];

      for (const yi of Array.from(new Set(yIndices))) {
        if (!Number.isNaN(yi)) {
          console.log('\n' + renderAsciiSlice(compiled.grid, { axis: 'y', index: yi }));
        }
      }
      if (sliceZArg) {
        for (const zi of sliceZArg.split(',').map((s) => parseInt(s.trim(), 10))) {
          if (!Number.isNaN(zi)) {
            console.log('\n' + renderAsciiSlice(compiled.grid, { axis: 'z', index: zi }));
          }
        }
      }
      if (sliceXArg) {
        for (const xi of sliceXArg.split(',').map((s) => parseInt(s.trim(), 10))) {
          if (!Number.isNaN(xi)) {
            console.log('\n' + renderAsciiSlice(compiled.grid, { axis: 'x', index: xi }));
          }
        }
      }
      if (showElev) {
        console.log('\n' + renderElevationSummary(compiled.grid));
      }
    }

    if (compiled.stats.errorCount > 0) {
      process.exit(1);
    }
    return;
  }

  if (cmd === 'export') {
    const fileArg = args[1];
    const outArg = getArgValue(args, '-o') ?? getArgValue(args, '--out');
    const mcVer = getArgValue(args, '--mc-version') ?? '1.21.4';
    if (!fileArg || !outArg) {
      console.error('Usage: mcbuild export <file.mcbuild.json> -o <out.litematic|out.schem|out.nbt>');
      process.exit(1);
    }

    const rawJson = JSON.parse(readFileSync(resolve(process.cwd(), fileArg), 'utf8'));
    const bp = parseBuildBlueprint(rawJson);
    const compiled = compileBlueprint(bp, registry, runAllLinters);
    const meta: SchematicMeta = {
      name: bp.meta.name,
      author: bp.meta.author,
      description: bp.meta.description,
      mcDataVersion: MC_DATA_VERSIONS[mcVer] ?? bp.meta.mcDataVersion ?? 4189,
    };

    const ext = extname(outArg).toLowerCase();
    let bytes: Uint8Array;
    if (ext === '.litematic') {
      bytes = exportLitematic(compiled.grid, meta);
    } else if (ext === '.schem') {
      bytes = exportSpongeSchem(compiled.grid, meta);
    } else if (ext === '.nbt') {
      bytes = exportVanillaStructure(compiled.grid, meta);
    } else {
      console.error(`Unsupported export extension "${ext}". Use .litematic, .schem, or .nbt`);
      process.exit(1);
    }

    const absOut = resolve(process.cwd(), outArg);
    writeFileSync(absOut, bytes);
    console.log(
      `Exported ${ext} (${bytes.byteLength} bytes, ${compiled.stats.nonAirBlocks} blocks, DataVersion=${meta.mcDataVersion}) -> ${absOut}`
    );
    return;
  }

  console.error(`Unknown command: ${cmd}`);
  printHelp();
  process.exit(1);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
