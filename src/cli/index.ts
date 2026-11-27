import { existsSync, mkdirSync, readFileSync, statSync, watch, writeFileSync, type FSWatcher } from 'node:fs';
import { createServer, type Server, type ServerResponse } from 'node:http';
import { spawn } from 'node:child_process';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MC_DATA_VERSIONS, type RawBlocksJson, type ResolvedZone, type SchematicMeta, type Vec3 } from '../core/types.ts';
import type { BuildBlueprint } from '../core/schema.ts';
import { BlockRegistry, formatBlockState } from '../core/registry/block-registry.ts';
import { parseBuildBlueprint } from '../core/schema.ts';
import { compileBlueprint } from '../core/compiler/compile.ts';
import { parseAssemblyBlueprint } from '../core/assembly/assembly-schema.ts';
import { compileAssembly, type CompiledAssembly } from '../core/assembly/assembly-compiler.ts';
import { lintPhysics } from '../core/linter/physics-linter.ts';
import { lintRedstone } from '../core/linter/redstone-linter.ts';
import { lintSpatial, lintSpatialIssues } from '../core/linter/spatial-linter.ts';
import {
  createGlobalSymbolMap,
  renderAsciiSlice,
  renderBuildSummary,
  renderElevationSummary,
} from '../core/ascii/ascii-renderer.ts';
import {
  renderAssemblyOverviewPng,
  renderAssemblyWireframePng,
  renderContactSheetPng,
  renderFocusRegionPng,
  renderViewsPng,
  type RenderViewSpec,
} from '../core/render/iso-renderer.ts';
import { exportLitematic, exportMultiRegionLitematic, importLitematic } from '../core/schematic/litematic.ts';
import { exportSpongeSchem, exportSparseSpongeSchem, importSpongeSchem } from '../core/schematic/sponge-schem.ts';
import { exportVanillaStructure, importVanillaStructure } from '../core/schematic/vanilla-nbt.ts';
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

export function runAllLinters(
  grid: VoxelGrid,
  registry: BlockRegistry,
  blueprint?: BuildBlueprint,
  zones?: Record<string, ResolvedZone>
) {
  return [
    ...lintPhysics(grid, registry),
    ...lintRedstone(grid, registry),
    ...lintSpatialIssues(grid, registry, blueprint, zones),
  ];
}

function printHelp(): void {
  console.log(`MCBuild CLI — AI Minecraft Blueprint Compiler, 3D Viewer & Exporter

Usage:
  mcbuild check <file.mcbuild.json|.mcassembly.json> [--no-render] [--no-launcher] [--png out.png] [--wireframe] [--focus id|x0,y0,z0,x1,y1,z1]
  mcbuild render <file.mcbuild.json|.mcassembly.json> [-o out.png] [--views ...] [--wireframe] [--focus id|x0,y0,z0,x1,y1,z1] [--no-markers]
  mcbuild inspect <file.mcbuild.json|.mcassembly.json> [--summary] [--slice-y 0,2,5] [--slice-z N] [--elevation]
  mcbuild validate <file.mcbuild.json|.mcassembly.json>
  mcbuild materials <file.mcbuild.json|.mcassembly.json|.litematic|.schem|.nbt> [--json]
  mcbuild import <file.litematic|.schem|.nbt> [-o out.mcbuild.json]
  mcbuild init-assembly <project-dir> [--size 320x120x320] [--name "Grand Citadel"]
  mcbuild blocks <search-query>
  mcbuild export <file.mcbuild.json|.mcassembly.json> -o <out.litematic|out.schem|out.nbt> [--mc-version 1.21.4]
  mcbuild view [file.mcbuild.json|.mcassembly.json|.litematic|.schem|.nbt] [--port 4173] [--no-open]
  mcbuild launcher <file.mcbuild.json|.mcassembly.json|.litematic|.schem|.nbt> [-o view_<name>.bat]
`);
}

function stripSlug(filePath: string): string {
  return basename(filePath)
    .replace(/\.mcbuild\.json$/i, '')
    .replace(/\.mcassembly\.json$/i, '')
    .replace(/\.(json|litematic|schem|nbt)$/i, '');
}

function safeResolveUnderDir(baseDir: string, relPath: string): string {
  const absBase = resolve(baseDir);
  const absTarget = resolve(absBase, relPath);
  if (absTarget !== absBase && !absTarget.startsWith(absBase + sep)) {
    throw new Error(`Module path escapes assembly folder: ${relPath}`);
  }
  return absTarget;
}

function loadAndCompileAssembly(absAssemblyPath: string, registry: BlockRegistry): CompiledAssembly {
  const baseDir = dirname(absAssemblyPath);
  const raw = JSON.parse(readFileSync(absAssemblyPath, 'utf8'));
  const assembly = parseAssemblyBlueprint(raw);
  return compileAssembly(assembly, registry, (relPath) => {
    const absMod = safeResolveUnderDir(baseDir, relPath);
    if (!existsSync(absMod)) {
      throw new Error(`Missing assembly module file: ${absMod}`);
    }
    return JSON.parse(readFileSync(absMod, 'utf8'));
  });
}

function renderAssemblySummaryText(compiled: CompiledAssembly): string {
  const lines: string[] = [];
  const { assembly, stats, moduleReports, issues } = compiled;
  lines.push(`=== Assembly Summary: ${assembly.meta.name} (${assembly.meta.mode}) ===`);
  lines.push(
    `World Size: ${stats.size.join('x')} | Active 16^3 Chunks: ${stats.activeChunks} | Non-air blocks: ${stats.nonAirBlocks} | Placements: ${stats.placementCount}`
  );
  lines.push(`Diagnostics: ${stats.errorCount} error(s), ${stats.warningCount} warning(s)`);

  lines.push('Modules:');
  for (const m of moduleReports) {
    lines.push(
      `  - ${m.module} (${m.size.join('x')}, x${m.instanceCount}): blocks=${m.nonAirBlocks}, reachable=${m.reachableTiles}, leaks=${m.skyLeakCount}, dark=${m.darkClustersCount}, err=${m.errorCount}, warn=${m.warningCount}`
    );
  }

  lines.push('Top Materials:');
  for (const m of stats.materials.slice(0, 12)) {
    lines.push(`  - ${m.block.replace(/^minecraft:/, '')}: ${m.count}`);
  }
  if (stats.materials.length > 12) {
    lines.push(`  ... +${stats.materials.length - 12} more material(s)`);
  }

  if (issues.length > 0) {
    lines.push('Issues:');
    for (const iss of issues.slice(0, 20)) {
      lines.push(`  [${iss.severity.toUpperCase()}] ${iss.code} @ [${iss.pos.join(',')}]: ${iss.message}`);
    }
    if (issues.length > 20) {
      lines.push(`  ... +${issues.length - 20} more issue(s)`);
    }
  }
  return lines.join('\n');
}

function resolveAssemblyFocusBounds(
  compiled: CompiledAssembly,
  focusArg: string
): { from: Vec3; to: Vec3; label: string } {
  const pl = compiled.placements.find((p) => p.id === focusArg);
  if (pl) {
    const pad = 2;
    return {
      from: [
        Math.max(0, pl.from[0] - pad),
        Math.max(0, pl.from[1]),
        Math.max(0, pl.from[2] - pad),
      ],
      to: [
        Math.min(compiled.world.size[0] - 1, pl.to[0] + pad),
        Math.min(compiled.world.size[1] - 1, pl.to[1] + pad),
        Math.min(compiled.world.size[2] - 1, pl.to[2] + pad),
      ],
      label: `FOCUS: ${pl.id} (${pl.module})`,
    };
  }
  const nums = focusArg.split(',').map((s) => parseInt(s.trim(), 10));
  if (nums.length === 6 && nums.every((n) => !Number.isNaN(n))) {
    return {
      from: [nums[0], nums[1], nums[2]],
      to: [nums[3], nums[4], nums[5]],
      label: `FOCUS: [${nums.slice(0, 3).join(',')}]..[${nums.slice(3, 6).join(',')}]`,
    };
  }
  throw new Error(
    `Invalid --focus target "${focusArg}". Use a placement ID (${compiled.placements.map((p) => p.id).slice(0, 8).join(', ')}) or x0,y0,z0,x1,y1,z1.`
  );
}

function collectResolvedConnectionLines(compiled: CompiledAssembly): Array<{ fromPos: Vec3; toPos: Vec3 }> {
  const byId = new Map(compiled.placements.map((p) => [p.id, p]));
  const lines: Array<{ fromPos: Vec3; toPos: Vec3 }> = [];
  for (const c of compiled.assembly.connections) {
    const resolveRef = (ref: string): Vec3 | null => {
      const dot = ref.lastIndexOf('.');
      if (dot <= 0) return null;
      const pl = byId.get(ref.slice(0, dot));
      const sk = pl?.sockets.find((s) => s.id === ref.slice(dot + 1));
      return sk?.worldPos ?? null;
    };
    const pA = resolveRef(c.from);
    const pB = resolveRef(c.to);
    if (pA && pB) lines.push({ fromPos: pA, toPos: pB });
  }
  return lines;
}

function createLauncherFile(
  absBuild: string,
  displayTitle: string,
  absOut: string,
  engineRoot: string
): void {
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
}

function greedyCuboidCompress(grid: VoxelGrid): Array<
  | { op: 'set'; pos: Vec3; block: string }
  | { op: 'box'; from: Vec3; to: Vec3; block: string }
> {
  const [sx, sy, sz] = grid.size;
  const visited = new Uint8Array(sx * sy * sz);
  const ops: Array<
    | { op: 'set'; pos: Vec3; block: string }
    | { op: 'box'; from: Vec3; to: Vec3; block: string }
  > = [];

  for (let y = 0; y < sy; y++) {
    for (let z = 0; z < sz; z++) {
      for (let x = 0; x < sx; x++) {
        const idx = grid.index(x, y, z);
        if (visited[idx]) continue;
        const pIdx = grid.data[idx];
        if (pIdx === 0) continue;
        const st = grid.palette[pIdx];
        if (!st || st.name === 'minecraft:air' || st.name === 'minecraft:cave_air' || st.name === 'minecraft:void_air') {
          continue;
        }

        let maxX = x;
        while (maxX + 1 < sx) {
          const nIdx = grid.index(maxX + 1, y, z);
          if (visited[nIdx] || grid.data[nIdx] !== pIdx) break;
          maxX++;
        }

        let maxZ = z;
        outerZ: while (maxZ + 1 < sz) {
          for (let cx = x; cx <= maxX; cx++) {
            const nIdx = grid.index(cx, y, maxZ + 1);
            if (visited[nIdx] || grid.data[nIdx] !== pIdx) break outerZ;
          }
          maxZ++;
        }

        let maxY = y;
        outerY: while (maxY + 1 < sy) {
          for (let cz = z; cz <= maxZ; cz++) {
            for (let cx = x; cx <= maxX; cx++) {
              const nIdx = grid.index(cx, maxY + 1, cz);
              if (visited[nIdx] || grid.data[nIdx] !== pIdx) break outerY;
            }
          }
          maxY++;
        }

        for (let cy = y; cy <= maxY; cy++) {
          for (let cz = z; cz <= maxZ; cz++) {
            for (let cx = x; cx <= maxX; cx++) {
              visited[grid.index(cx, cy, cz)] = 1;
            }
          }
        }

        const blockStr = formatBlockState(st).replace(/^minecraft:/, '');
        if (x === maxX && y === maxY && z === maxZ) {
          ops.push({ op: 'set', pos: [x, y, z], block: blockStr });
        } else {
          ops.push({ op: 'box', from: [x, y, z], to: [maxX, maxY, maxZ], block: blockStr });
        }
      }
    }
  }

  return ops;
}

function getArgValue(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx !== -1 && idx + 1 < args.length) return args[idx + 1];
  return undefined;
}

type AutoloadKind = 'json' | 'assembly' | 'litematic' | 'schem' | 'nbt';

function detectKind(filePath: string): AutoloadKind | null {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.mcassembly.json')) return 'assembly';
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
        `Unsupported file extension for "${fileArg}". Expected .mcbuild.json, .mcassembly.json, .litematic, .schem, or .nbt.`
      );
    }
  }

  const portArg = getArgValue(args, '--port');
  const startPort = portArg ? Math.max(1024, parseInt(portArg, 10) || 4173) : 4173;
  const noOpen = args.includes('--no-open');
  const sseClients = new Set<ServerResponse>();
  const watchers: FSWatcher[] = [];
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  const broadcastReload = () => {
    const payload = `event: reload\ndata: ${JSON.stringify({
      filename: absBuildFile ? basename(absBuildFile) : null,
      ts: Date.now(),
    })}\n\n`;
    for (const client of sseClients) {
      try {
        client.write(payload);
      } catch {
        sseClients.delete(client);
      }
    }
  };

  if (absBuildFile) {
    const targetName = basename(absBuildFile);
    const baseDir = dirname(absBuildFile);
    try {
      watchers.push(
        watch(baseDir, (_eventType, changedName) => {
          const fname = changedName?.toString() ?? '';
          if (buildKind === 'assembly') {
            if (fname && !fname.toLowerCase().endsWith('.json')) return;
          } else if (fname && fname !== targetName) {
            return;
          }
          if (debounceTimer) clearTimeout(debounceTimer);
          debounceTimer = setTimeout(broadcastReload, 180);
        })
      );
      if (buildKind === 'assembly') {
        const modulesDir = join(baseDir, 'modules');
        if (existsSync(modulesDir)) {
          watchers.push(
            watch(modulesDir, (_eventType, changedName) => {
              const fname = changedName?.toString() ?? '';
              if (fname && !fname.toLowerCase().endsWith('.json')) return;
              if (debounceTimer) clearTimeout(debounceTimer);
              debounceTimer = setTimeout(broadcastReload, 200);
            })
          );
        }
      }
    } catch {
      // Ignore fs.watch failure on unsupported virtual filesystems
    }
  }

  const keepaliveTimer = setInterval(() => {
    for (const client of sseClients) {
      try {
        client.write(': ping\n\n');
      } catch {
        sseClients.delete(client);
      }
    }
  }, 20_000);
  keepaliveTimer.unref();

  const server = createServer((req, res) => {
    const reqUrl = new URL(req.url ?? '/', 'http://127.0.0.1');

    if (reqUrl.pathname === '/__mcbuild_events') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      res.write(': connected\n\n');
      sseClients.add(res);
      req.on('close', () => {
        sseClients.delete(res);
      });
      return;
    }

    if (reqUrl.pathname === '/__mcbuild_assembly_module') {
      const rel = reqUrl.searchParams.get('path') ?? '';
      if (!absBuildFile || buildKind !== 'assembly' || !rel) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
      try {
        const absMod = safeResolveUnderDir(dirname(absBuildFile), rel);
        if (!existsSync(absMod)) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Module not found');
          return;
        }
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
        });
        res.end(readFileSync(absMod));
      } catch (err) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(err instanceof Error ? err.message : 'Forbidden');
      }
      return;
    }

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
          buildKind === 'json' || buildKind === 'assembly'
            ? 'application/json; charset=utf-8'
            : 'application/octet-stream',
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
    if (debounceTimer) clearTimeout(debounceTimer);
    clearInterval(keepaliveTimer);
    for (const w of watchers) {
      w.close();
    }
    for (const client of sseClients) {
      try {
        client.end();
      } catch {
        // ignore
      }
    }
    sseClients.clear();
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
  } else if (kind === 'assembly') {
    const compiled = loadAndCompileAssembly(absBuild, registry);
    displayTitle = compiled.assembly.meta.name;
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
  const slug = stripSlug(absBuild);
  const absOut = outArg
    ? resolve(process.cwd(), outArg)
    : join(dirname(absBuild), `view_${slug}.bat`);

  createLauncherFile(absBuild, displayTitle, absOut, engineRoot);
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

  if (cmd === 'init-assembly') {
    const dirArg = args[1];
    if (!dirArg) {
      console.error('Usage: mcbuild init-assembly <project-dir> [--size 320x120x320] [--name "Grand Citadel"]');
      process.exit(1);
    }
    const absDir = resolve(process.cwd(), dirArg);
    const slug = basename(absDir)
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'mega-build';
    const sizeArg = getArgValue(args, '--size') ?? '320x120x320';
    const dims = sizeArg.split('x').map((s) => Math.max(16, parseInt(s.trim(), 10) || 120));
    const size: Vec3 = [dims[0] ?? 320, dims[1] ?? 120, dims[2] ?? 320];
    const projectName = getArgValue(args, '--name') ?? `Mega Project (${slug})`;

    mkdirSync(join(absDir, 'modules'), { recursive: true });
    const manifestPath = join(absDir, `${slug}.mcassembly.json`);
    const starter = {
      version: '1.0',
      meta: {
        name: projectName,
        author: 'MCBuild Architect',
        description: 'Multi-module large-scale Minecraft assembly.',
        style: 'medieval_gothic',
        mode: 'aesthetic',
        size,
        front: 'south',
        mcDataVersion: 4189,
      },
      vars: { groundY: 0 },
      palettes: {
        $wall_stone: [
          { block: 'stone_bricks', weight: 65 },
          { block: 'cracked_stone_bricks', weight: 20 },
          { block: 'mossy_stone_bricks', weight: 15 },
        ],
        $roof: 'deepslate_tile_stairs',
        $timber: 'stripped_spruce_log',
      },
      sitePasses: [],
      modules: {},
      placements: [
        { id: 'placeholder_core', module: 'main_keep', at: [Math.floor(size[0] / 2) - 16, 1, Math.floor(size[2] / 2) - 16] },
      ],
      connections: [],
    };
    writeFileSync(manifestPath, JSON.stringify(starter, null, 2), 'utf8');
    console.log(`Initialized mega-assembly workspace -> ${manifestPath}`);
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

  if (cmd === 'materials') {
    const fileArg = args[1];
    if (!fileArg) {
      console.error('Usage: mcbuild materials <file.mcbuild.json|.litematic|.schem|.nbt> [--json]');
      process.exit(1);
    }
    const absFile = resolve(process.cwd(), fileArg);
    const kind = detectKind(absFile);
    let bom: ReturnType<VoxelGrid['computeBillOfMaterials']>;
    let totalBlocks: number;
    let buildName = basename(absFile);
    if (kind === 'assembly') {
      const compiled = loadAndCompileAssembly(absFile, registry);
      bom = compiled.stats.materials;
      totalBlocks = compiled.stats.nonAirBlocks;
      buildName = compiled.assembly.meta.name;
    } else if (kind === 'json') {
      const bp = parseBuildBlueprint(JSON.parse(readFileSync(absFile, 'utf8')));
      const g = compileBlueprint(bp, registry).grid;
      bom = g.computeBillOfMaterials();
      totalBlocks = g.countNonAir();
      buildName = bp.meta.name;
    } else if (kind === 'litematic') {
      const imp = importLitematic(readFileSync(absFile), registry);
      bom = imp.grid.computeBillOfMaterials();
      totalBlocks = imp.grid.countNonAir();
      buildName = imp.meta.name || buildName;
    } else if (kind === 'schem') {
      const imp = importSpongeSchem(readFileSync(absFile), registry);
      bom = imp.grid.computeBillOfMaterials();
      totalBlocks = imp.grid.countNonAir();
      buildName = imp.meta.name || buildName;
    } else if (kind === 'nbt') {
      const imp = importVanillaStructure(readFileSync(absFile), registry);
      bom = imp.grid.computeBillOfMaterials();
      totalBlocks = imp.grid.countNonAir();
      buildName = imp.meta.name || buildName;
    } else {
      throw new Error(`Unsupported file "${fileArg}"`);
    }

    if (args.includes('--json')) {
      console.log(JSON.stringify({ name: buildName, totalBlocks, materials: bom }, null, 2));
      return;
    }
    console.log(`Survival Bill of Materials: ${buildName} (${totalBlocks} blocks)`);
    for (const item of bom) {
      const stacks = Math.floor(item.count / 64);
      const rem = item.count % 64;
      const shulkers = Math.floor(item.count / 1728);
      const stackLabel =
        stacks > 0
          ? `${stacks} stack(s)${rem > 0 ? ` + ${rem}` : ''}${shulkers > 0 ? ` (${shulkers} shulker)` : ''}`
          : `${rem}`;
      console.log(`  ${String(item.count).padStart(6, ' ')}  ${item.block.replace(/^minecraft:/, '').padEnd(32, ' ')}  [${stackLabel}]`);
    }
    return;
  }

  if (cmd === 'import') {
    const fileArg = args[1];
    if (!fileArg) {
      console.error('Usage: mcbuild import <file.litematic|.schem|.nbt> [-o out.mcbuild.json]');
      process.exit(1);
    }
    const absIn = resolve(process.cwd(), fileArg);
    const kind = detectKind(absIn);
    if (kind !== 'litematic' && kind !== 'schem' && kind !== 'nbt') {
      throw new Error(`Unsupported schematic extension for import: ${fileArg}`);
    }
    const bytes = readFileSync(absIn);
    const imported =
      kind === 'litematic'
        ? importLitematic(bytes, registry)
        : kind === 'schem'
          ? importSpongeSchem(bytes, registry)
          : importVanillaStructure(bytes, registry);

    const ops = greedyCuboidCompress(imported.grid);
    const outArg = getArgValue(args, '-o') ?? getArgValue(args, '--out');
    const slug = stripSlug(absIn);
    const absOut = outArg
      ? resolve(process.cwd(), outArg)
      : join(dirname(absIn), `${slug}.mcbuild.json`);

    const blueprint = {
      version: '1.1',
      meta: {
        name: imported.meta.name || slug,
        author: imported.meta.author || 'MCBuild Import',
        description: imported.meta.description || `Imported from ${basename(absIn)}`,
        size: imported.grid.size,
        mode: 'aesthetic',
        mcDataVersion: 4189,
      },
      passes: [
        {
          id: 'imported',
          label: 'Imported Schematic Geometry',
          ops,
        },
      ],
    };

    writeFileSync(absOut, JSON.stringify(blueprint, null, 2), 'utf8');
    console.log(
      `Imported ${imported.grid.countNonAir()} blocks -> ${ops.length} compressed ops -> ${absOut}`
    );
    return;
  }

  if (cmd === 'render' || cmd === 'check') {
    const fileArg = args[1];
    if (!fileArg) {
      console.error(`Usage: mcbuild ${cmd} <file.mcbuild.json|.mcassembly.json>`);
      process.exit(1);
    }
    const absBuild = resolve(process.cwd(), fileArg);
    const kind = detectKind(absBuild);
    const slug = stripSlug(absBuild);
    const noMarkers = args.includes('--no-markers');

    if (kind === 'assembly') {
      const compiled = loadAndCompileAssembly(absBuild, registry);
      const wireframe = args.includes('--wireframe');
      const focusArg = getArgValue(args, '--focus');

      if (cmd === 'check') {
        console.log(renderAssemblySummaryText(compiled));
      } else {
        console.log(
          `Rendered ${compiled.assembly.meta.name}: ${compiled.stats.nonAirBlocks} blocks | ${compiled.stats.placementCount} placements | ${compiled.stats.errorCount} error(s), ${compiled.stats.warningCount} warning(s)`
        );
      }

      const skipRender = cmd === 'check' && args.includes('--no-render');
      if (!skipRender) {
        const outPngArg =
          cmd === 'render'
            ? getArgValue(args, '-o') ?? getArgValue(args, '--out')
            : getArgValue(args, '--png');
        const absPng = outPngArg
          ? resolve(process.cwd(), outPngArg)
          : join(dirname(absBuild), `${slug}_preview.png`);

        let pngBytes: Uint8Array;
        if (wireframe) {
          pngBytes = renderAssemblyWireframePng(
            compiled.world.size,
            compiled.placements,
            collectResolvedConnectionLines(compiled),
            { buildName: compiled.assembly.meta.name }
          );
        } else if (focusArg) {
          const focus = resolveAssemblyFocusBounds(compiled, focusArg);
          pngBytes = renderFocusRegionPng(compiled.world, focus.from, focus.to, {
            buildName: focus.label,
            issues: compiled.issues,
            showMarkers: !noMarkers,
          });
        } else {
          pngBytes = renderAssemblyOverviewPng(compiled.world, compiled.placements, {
            buildName: compiled.assembly.meta.name,
            issues: compiled.issues,
            showMarkers: !noMarkers,
          });
        }
        writeFileSync(absPng, pngBytes);
        console.log(`Rendered PNG preview -> ${absPng}`);
      }

      if (cmd === 'check') {
        if (compiled.stats.errorCount === 0 && !args.includes('--no-launcher')) {
          const absBat = join(dirname(absBuild), `view_${slug}.bat`);
          createLauncherFile(absBuild, compiled.assembly.meta.name, absBat, engineRoot);
          console.log(`Updated launcher -> ${absBat}`);
        }
        if (compiled.stats.errorCount > 0) {
          process.exit(1);
        }
      }
      return;
    }

    const rawJson = JSON.parse(readFileSync(absBuild, 'utf8'));
    const bp = parseBuildBlueprint(rawJson);
    const compiled = compileBlueprint(bp, registry, runAllLinters);
    const spatial = lintSpatial(compiled.grid, registry, bp, compiled.zones);
    const viewsArg = getArgValue(args, '--views');

    if (cmd === 'check') {
      console.log(renderBuildSummary(compiled, spatial));
    } else {
      console.log(
        `Rendered ${bp.meta.name}: ${compiled.stats.nonAirBlocks} blocks | ${compiled.stats.errorCount} error(s), ${compiled.stats.warningCount} warning(s)`
      );
    }

    const skipRender = cmd === 'check' && args.includes('--no-render');
    if (!skipRender) {
      const outPngArg =
        cmd === 'render'
          ? getArgValue(args, '-o') ?? getArgValue(args, '--out')
          : getArgValue(args, '--png');
      const absPng = outPngArg
        ? resolve(process.cwd(), outPngArg)
        : join(dirname(absBuild), `${slug}_preview.png`);

      const pngBytes = viewsArg
        ? renderViewsPng(
            compiled.grid,
            viewsArg.split(',').map((s) => s.trim()) as RenderViewSpec[],
            {
              buildName: bp.meta.name,
              issues: compiled.issues,
              spatial,
              showMarkers: !noMarkers,
            }
          )
        : renderContactSheetPng(compiled.grid, {
            buildName: bp.meta.name,
            issues: compiled.issues,
            spatial,
            showMarkers: !noMarkers,
          });
      writeFileSync(absPng, pngBytes);
      console.log(`Rendered PNG preview -> ${absPng}`);
    }

    if (cmd === 'check') {
      if (compiled.stats.errorCount === 0 && !args.includes('--no-launcher')) {
        const absBat = join(dirname(absBuild), `view_${slug}.bat`);
        createLauncherFile(absBuild, bp.meta.name, absBat, engineRoot);
        console.log(`Updated launcher -> ${absBat}`);
      }
      if (compiled.stats.errorCount > 0) {
        process.exit(1);
      }
    }
    return;
  }

  if (cmd === 'validate' || cmd === 'inspect') {
    const fileArg = args[1];
    if (!fileArg) {
      console.error('Error: missing path to .mcbuild.json or .mcassembly.json');
      process.exit(1);
    }
    const absFile = resolve(process.cwd(), fileArg);
    if (detectKind(absFile) === 'assembly') {
      const compiled = loadAndCompileAssembly(absFile, registry);
      console.log(renderAssemblySummaryText(compiled));
      if (compiled.stats.errorCount > 0) process.exit(1);
      return;
    }
    const rawJson = JSON.parse(readFileSync(absFile, 'utf8'));
    const bp = parseBuildBlueprint(rawJson);
    const compiled = compileBlueprint(bp, registry, runAllLinters);
    const spatial = lintSpatial(compiled.grid, registry, bp, compiled.zones);

    if (args.includes('--summary')) {
      console.log(renderBuildSummary(compiled, spatial));
      if (compiled.stats.errorCount > 0) process.exit(1);
      return;
    }

    console.log(`Build: ${bp.meta.name} (${bp.meta.mode}, size=${bp.meta.size.join('x')})`);
    console.log(
      `Blocks: ${compiled.stats.nonAirBlocks} | Unique States: ${compiled.stats.uniqueStates} | TileEntities: ${compiled.stats.tileEntitiesCount}`
    );
    console.log(
      `Lint Summary: ${compiled.stats.errorCount} error(s), ${compiled.stats.warningCount} warning(s) | SkyLeaks: ${spatial.summary.skyLeakCount} | Reachable: ${spatial.summary.reachableTiles}`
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
      const symbolMap = createGlobalSymbolMap(compiled.grid);
      const sliceYArg = getArgValue(args, '--slice-y');
      const sliceZArg = getArgValue(args, '--slice-z');
      const sliceXArg = getArgValue(args, '--slice-x');
      const showElev = args.includes('--elevation') || (!sliceYArg && !sliceZArg && !sliceXArg);

      const yIndices = sliceYArg
        ? sliceYArg.split(',').map((s) => parseInt(s.trim(), 10))
        : [0, Math.min(2, bp.meta.size[1] - 1), Math.floor(bp.meta.size[1] / 2)];

      for (const yi of Array.from(new Set(yIndices))) {
        if (!Number.isNaN(yi)) {
          console.log('\n' + renderAsciiSlice(compiled.grid, { axis: 'y', index: yi, symbolMap }));
        }
      }
      if (sliceZArg) {
        for (const zi of sliceZArg.split(',').map((s) => parseInt(s.trim(), 10))) {
          if (!Number.isNaN(zi)) {
            console.log('\n' + renderAsciiSlice(compiled.grid, { axis: 'z', index: zi, symbolMap }));
          }
        }
      }
      if (sliceXArg) {
        for (const xi of sliceXArg.split(',').map((s) => parseInt(s.trim(), 10))) {
          if (!Number.isNaN(xi)) {
            console.log('\n' + renderAsciiSlice(compiled.grid, { axis: 'x', index: xi, symbolMap }));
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
      console.error('Usage: mcbuild export <file.mcbuild.json|.mcassembly.json> -o <out.litematic|out.schem|out.nbt>');
      process.exit(1);
    }

    const absFile = resolve(process.cwd(), fileArg);
    const ext = extname(outArg).toLowerCase();
    const absOut = resolve(process.cwd(), outArg);

    if (detectKind(absFile) === 'assembly') {
      const compiled = loadAndCompileAssembly(absFile, registry);
      const meta: SchematicMeta = {
        name: compiled.assembly.meta.name,
        author: compiled.assembly.meta.author,
        description: compiled.assembly.meta.description,
        mcDataVersion: MC_DATA_VERSIONS[mcVer] ?? compiled.assembly.meta.mcDataVersion ?? 4189,
      };
      let bytes: Uint8Array;
      if (ext === '.litematic') {
        bytes = exportMultiRegionLitematic(compiled.world, compiled.placements, meta);
      } else if (ext === '.schem') {
        bytes = exportSparseSpongeSchem(compiled.world, meta);
      } else if (ext === '.nbt') {
        console.error('Vanilla .nbt Structure Blocks cap at 48x48x48. Use .litematic (multi-region) or .schem for large assemblies.');
        process.exit(1);
      } else {
        console.error(`Unsupported export extension "${ext}". Use .litematic or .schem`);
        process.exit(1);
      }
      writeFileSync(absOut, bytes);
      console.log(
        `Exported multi-region ${ext} (${bytes.byteLength} bytes, ${compiled.stats.nonAirBlocks} blocks, DataVersion=${meta.mcDataVersion}) -> ${absOut}`
      );
      return;
    }

    const rawJson = JSON.parse(readFileSync(absFile, 'utf8'));
    const bp = parseBuildBlueprint(rawJson);
    const compiled = compileBlueprint(bp, registry, runAllLinters);
    const meta: SchematicMeta = {
      name: bp.meta.name,
      author: bp.meta.author,
      description: bp.meta.description,
      mcDataVersion: MC_DATA_VERSIONS[mcVer] ?? bp.meta.mcDataVersion ?? 4189,
    };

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
