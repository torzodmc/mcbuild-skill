import { existsSync, mkdirSync, readFileSync, statSync, watch, writeFileSync, type FSWatcher } from 'node:fs';
import { createServer, type Server, type ServerResponse } from 'node:http';
import { spawn } from 'node:child_process';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MC_DATA_VERSIONS, type LintIssue, type RawBlocksJson, type ResolvedZone, type SchematicMeta, type Vec3, type VoxelVolume } from '../core/types.ts';
import { BlockRegistry, formatBlockState } from '../core/registry/block-registry.ts';
import { parseAreaBlueprint, parseBuildBlueprint, type BuildBlueprint } from '../core/schema.ts';
import { compileBlueprintWithAreasSync } from '../core/compiler/compile.ts';
import { parseAssemblyBlueprint } from '../core/assembly/assembly-schema.ts';
import { compileAssembly, type CompiledAssembly } from '../core/assembly/assembly-compiler.ts';
import { lintPhysics } from '../core/linter/physics-linter.ts';
import { lintRedstone } from '../core/linter/redstone-linter.ts';
import { computeLightGrid, lintSpatial, lintSpatialIssues, type SpatialLintResult } from '../core/linter/spatial-linter.ts';
import {
  createGlobalSymbolMap,
  renderAsciiSlice,
  renderBuildSummary,
  renderElevationSummary,
} from '../core/ascii/ascii-renderer.ts';
import { analyzeRoomMap, renderRoomMapsText } from '../core/ascii/room-map.ts';
import {
  detectDistinctFloorYs,
  renderAssemblyOverviewPng,
  renderAssemblyWireframePng,
  renderContactSheetPng,
  renderFloorPlanPng,
  renderFocusRegionPng,
  renderSplitViewsPngs,
  renderViewsPng,
  type RenderViewSpec,
} from '../core/render/iso-renderer.ts';
import { renderPerspectivePng, type CameraShotSpec } from '../core/render/perspective-renderer.ts';
import { renderInteriorContactSheetPng } from '../core/render/interior-contact-sheet.ts';
import { parseShotSpecString, planRoomCameraShots, planStairCameraShots } from '../core/render/interior-cameras.ts';
import { exportLitematic, exportMultiRegionLitematic, importLitematic } from '../core/schematic/litematic.ts';
import { exportSpongeSchem, exportSparseSpongeSchem, importSpongeSchem } from '../core/schematic/sponge-schem.ts';
import { exportVanillaStructure, importVanillaStructure } from '../core/schematic/vanilla-nbt.ts';
import { SimulationEngine } from '../core/sim/simulation-engine.ts';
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
  mcbuild check <file.mcbuild.json|.mcassembly.json> [--no-render] [--no-launcher] [--png out.png] [--split] [--interiors|--no-interiors] [--out-dir <dir>] [--wireframe] [--focus id|x0,y0,z0,x1,y1,z1]
  mcbuild room-map <file.mcbuild.json> [--zone <id>] [--json]
  mcbuild sim <file.mcbuild.json> [--ticks 200] [--trigger <id>] [--inspect x,y,z] [--json]
  mcbuild render <file.mcbuild.json|.mcassembly.json> [-o out.png] [--views ...] [--split] [--out-dir <dir>] [--wireframe] [--focus id|x0,y0,z0,x1,y1,z1] [--no-markers]
  mcbuild snap <file.mcbuild.json|.mcassembly.json|.litematic|.schem|.nbt> [--all-rooms] [--corners] [--all-stairs] [--all-floors] [--zone <id>] [--shot "..."] [--shots-file <json>] [--size WxH] [--out-dir <dir>] [--no-markers]
  mcbuild inspect <file.mcbuild.json|.mcassembly.json> [--summary] [--slice-y 0,2,5] [--slice-z N] [--elevation]
  mcbuild validate <file.mcbuild.json|.mcassembly.json>
  mcbuild materials <file.mcbuild.json|.mcassembly.json|.litematic|.schem|.nbt> [--json]
  mcbuild import <file.litematic|.schem|.nbt> [-o out.mcbuild.json]
  mcbuild init-assembly <project-dir> [--size 320x120x320] [--name "Grand Citadel"]
  mcbuild blocks <search-query>
  mcbuild export <file.mcbuild.json|.mcassembly.json> -o <out.litematic|out.schem|out.nbt> [--mc-version 1.21.4]
  mcbuild view [file.mcbuild.json|.mcassembly.json|.litematic|.schem|.nbt] [--port 4173] [--no-open]
  mcbuild launcher <file.mcbuild.json|.mcassembly.json|.litematic|.schem|.nbt> [-o view_<name>.html]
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

function getAllArgValues(args: string[], flag: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === flag && i + 1 < args.length) {
      out.push(args[i + 1]);
      i++;
    } else if (args[i].startsWith(`${flag}=`)) {
      out.push(args[i].slice(flag.length + 1));
    }
  }
  return out;
}

function resolveSafeSubpath(baseDir: string, relPath: string): string {
  const resolvedBase = resolve(baseDir);
  const candidate = resolve(resolvedBase, relPath);
  if (candidate !== resolvedBase && !candidate.startsWith(resolvedBase + sep)) {
    throw new Error(`Path escapes project directory: "${relPath}"`);
  }
  return candidate;
}

function loadAndCompileBlueprintWithAreas(
  absBuild: string,
  registry: BlockRegistry,
  skipLinters = false
) {
  const bp = parseBuildBlueprint(JSON.parse(readFileSync(absBuild, 'utf8')));
  const baseDir = dirname(absBuild);
  return compileBlueprintWithAreasSync(
    bp,
    registry,
    (relPath) => {
      const absArea = resolveSafeSubpath(baseDir, relPath);
      if (!existsSync(absArea)) {
        throw new Error(`Missing area file "${relPath}" referenced by ${basename(absBuild)}`);
      }
      return parseAreaBlueprint(JSON.parse(readFileSync(absArea, 'utf8')));
    },
    skipLinters ? undefined : runAllLinters
  );
}

function escapeHtmlText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function createStandaloneHtmlViewer(
  absBuild: string,
  displayTitle: string,
  absOut: string,
  engineRoot: string
): void {
  const distTemplate = join(engineRoot, 'dist', 'standalone-template.html');
  const toolsTemplate = join(engineRoot, 'tools', 'standalone-template.html');
  const templatePath = existsSync(distTemplate) ? distTemplate : toolsTemplate;
  if (!existsSync(templatePath)) {
    throw new Error(
      `Missing offline HTML viewer template at "${distTemplate}" or "${toolsTemplate}". Run "npm run build:offline" first.`
    );
  }

  const lower = absBuild.toLowerCase();
  let kind: 'json' | 'assembly' | 'litematic' | 'schem' | 'nbt' = 'json';
  if (lower.endsWith('.mcassembly.json')) kind = 'assembly';
  else if (lower.endsWith('.litematic')) kind = 'litematic';
  else if (lower.endsWith('.schem') || lower.endsWith('.schematic')) kind = 'schem';
  else if (lower.endsWith('.nbt')) kind = 'nbt';

  let content: string;
  let linkedFiles: Record<string, unknown> | undefined;
  const buildDir = dirname(absBuild);

  if (kind === 'litematic' || kind === 'schem' || kind === 'nbt') {
    content = readFileSync(absBuild).toString('base64');
  } else {
    content = readFileSync(absBuild, 'utf8');
    const parsedRaw = JSON.parse(content);
    if (kind === 'assembly') {
      const assembly = parseAssemblyBlueprint(parsedRaw);
      linkedFiles = {};
      for (const modDef of Object.values(assembly.modules)) {
        if (modDef.file in linkedFiles) continue;
        const modAbs = resolveSafeSubpath(buildDir, modDef.file);
        if (!existsSync(modAbs)) {
          throw new Error(`Missing assembly module file referenced by viewer: "${modDef.file}"`);
        }
        linkedFiles[modDef.file] = JSON.parse(readFileSync(modAbs, 'utf8'));
      }
    } else {
      const bp = parseBuildBlueprint(parsedRaw);
      if (bp.areaFiles && Object.keys(bp.areaFiles).length > 0) {
        linkedFiles = {};
        for (const relPath of Object.values(bp.areaFiles)) {
          if (relPath in linkedFiles) continue;
          const areaAbs = resolveSafeSubpath(buildDir, relPath);
          if (!existsSync(areaAbs)) {
            throw new Error(`Missing area file referenced by viewer: "${relPath}"`);
          }
          linkedFiles[relPath] = JSON.parse(readFileSync(areaAbs, 'utf8'));
        }
      }
    }
  }

  const payload = {
    filename: basename(absBuild),
    kind,
    content,
    ...(linkedFiles ? { linkedFiles } : {}),
  };
  const safeJson = JSON.stringify(payload)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

  const safeTitle = escapeHtmlText(displayTitle);
  const templateHtml = readFileSync(templatePath, 'utf8');
  const outHtml = templateHtml
    .replace('/*__MCBUILD_EMBEDDED_BUILD_JSON__*/null', () => safeJson)
    .replace('<title>MCBuild 3D Studio</title>', () => `<title>MCBuild 3D Studio - ${safeTitle}</title>`);

  mkdirSync(dirname(absOut), { recursive: true });
  writeFileSync(absOut, outHtml, 'utf8');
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
          if (buildKind === 'assembly' || buildKind === 'json') {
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
      } else if (buildKind === 'json') {
        const areasDir = join(baseDir, 'areas');
        if (existsSync(areasDir)) {
          watchers.push(
            watch(areasDir, (_eventType, changedName) => {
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

    if (reqUrl.pathname === '/__mcbuild_area_file') {
      const rel = reqUrl.searchParams.get('path') ?? '';
      if (!absBuildFile || buildKind !== 'json' || !rel) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
      try {
        const absArea = safeResolveUnderDir(dirname(absBuildFile), rel);
        if (!existsSync(absArea)) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Area file not found');
          return;
        }
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
        });
        res.end(readFileSync(absArea, 'utf8'));
      } catch {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Forbidden');
      }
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
    throw new Error('Usage: mcbuild launcher <build-file> [-o view_<name>.html]');
  }
  const absBuild = resolve(process.cwd(), fileArg);
  if (!existsSync(absBuild)) {
    throw new Error(`Build file not found: ${absBuild}`);
  }

  const kind = detectKind(absBuild);
  if (!kind) {
    throw new Error(
      `Unsupported build file "${fileArg}". Expected .mcbuild.json, .mcassembly.json, .litematic, .schem, or .nbt.`
    );
  }

  let displayTitle = basename(absBuild);
  if (kind === 'json') {
    const compiled = loadAndCompileBlueprintWithAreas(absBuild, registry);
    displayTitle = compiled.blueprint.meta.name;
    if (compiled.stats.errorCount > 0) {
      for (const iss of compiled.issues.filter((i) => i.severity === 'error').slice(0, 10)) {
        console.error(`[ERROR] ${iss.code} @ [${iss.pos.join(',')}]: ${iss.message}`);
      }
      throw new Error(
        `Cannot generate viewer HTML: ${compiled.stats.errorCount} error(s) found in ${absBuild}. Fix errors first.`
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
        `Cannot generate viewer HTML: ${compiled.stats.errorCount} error(s) found in ${absBuild}. Fix errors first.`
      );
    }
  }

  const outArg = getArgValue(args, '-o') ?? getArgValue(args, '--out');
  const slug = stripSlug(absBuild);
  const absOut = outArg
    ? resolve(process.cwd(), outArg)
    : join(dirname(absBuild), `view_${slug}.html`);

  createStandaloneHtmlViewer(absBuild, displayTitle, absOut, engineRoot);
  console.log(`Created offline HTML 3D Studio viewer: ${absOut}`);
  console.log(`Open or double-click it in any browser to view "${displayTitle}".`);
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
      const compiled = loadAndCompileBlueprintWithAreas(absFile, registry);
      const g = compiled.grid;
      bom = g.computeBillOfMaterials();
      totalBlocks = g.countNonAir();
      buildName = compiled.blueprint.meta.name;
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
          const absHtml = join(dirname(absBuild), `view_${slug}.html`);
          createStandaloneHtmlViewer(absBuild, compiled.assembly.meta.name, absHtml, engineRoot);
          console.log(`Updated offline viewer -> ${absHtml}`);
        }
        if (compiled.stats.errorCount > 0) {
          process.exit(1);
        }
      }
      return;
    }

    const compiled = loadAndCompileBlueprintWithAreas(absBuild, registry);
    const bp = compiled.blueprint;
    const spatial = lintSpatial(compiled.grid, registry, bp, compiled.zones);
    const viewsArg = getArgValue(args, '--views');
    const outDirArg = getArgValue(args, '--out-dir');
    const useSplit = args.includes('--split') || Boolean(outDirArg);

    if (cmd === 'check') {
      console.log(renderBuildSummary(compiled, spatial));
    } else {
      console.log(
        `Rendered ${bp.meta.name}: ${compiled.stats.nonAirBlocks} blocks | ${compiled.stats.errorCount} error(s), ${compiled.stats.warningCount} warning(s)`
      );
    }

    const skipRender = cmd === 'check' && args.includes('--no-render');
    if (!skipRender) {
      if (useSplit) {
        const splitDir = outDirArg
          ? resolve(process.cwd(), outDirArg)
          : join(dirname(absBuild), `${slug}_previews`);
        mkdirSync(splitDir, { recursive: true });
        const splitPngs = renderSplitViewsPngs(compiled.grid, {
          buildName: bp.meta.name,
          issues: compiled.issues,
          spatial,
          zones: compiled.zones,
          showMarkers: !noMarkers,
        });
        for (const item of splitPngs) {
          writeFileSync(join(splitDir, item.filename), item.png);
        }
        console.log(`Rendered ${splitPngs.length} split PNG views -> ${splitDir}`);
        for (const item of splitPngs) {
          console.log(`  - ${join(splitDir, item.filename)} (${item.label})`);
        }
      } else {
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
        const noInteriors = args.includes('--no-interiors');
        const forceInteriors = args.includes('--interiors');
        const interiorZoneStats = spatial.summary.zones.filter(
          (z) => z.kind === 'room' || z.kind === 'hallway' || z.kind === 'stairwell'
        );
        if (interiorZoneStats.length > 0 && bp.meta.mode !== 'technical') {
          console.log('Interior Room Telemetry:');
          for (const z of interiorZoneStats) {
            console.log(
              `  - ${z.name} (${z.kind}): floor=${z.floorCoveragePct ?? 0}%, wallDetail=${z.wallDetailCount ?? 0}, ceilDetail=${z.ceilingDetailCount ?? 0}, coveredWin=${z.coveredWindowsCount ?? 0}, dark=${z.darkSpawnTiles}`
            );
          }
        }
        if (!noInteriors && (forceInteriors || (!args.includes('--split') && bp.meta.mode !== 'technical' && interiorZoneStats.length > 0))) {
          const intSheet = renderInteriorContactSheetPng(
            compiled.grid,
            compiled.zones,
            spatial,
            compiled.issues,
            { buildName: bp.meta.name, showMarkers: !noMarkers }
          );
          if (intSheet) {
            const absIntPng = join(dirname(absBuild), `${slug}_interiors.png`);
            writeFileSync(absIntPng, intSheet.png);
            console.log(
              `Rendered eye-level interior sheet (${intSheet.shotCount} views) -> ${absIntPng}`
            );
          }
        }
      }
    }

    if (cmd === 'check') {
      if (compiled.stats.errorCount === 0 && !args.includes('--no-launcher')) {
        const absHtml = join(dirname(absBuild), `view_${slug}.html`);
        createStandaloneHtmlViewer(absBuild, bp.meta.name, absHtml, engineRoot);
        console.log(`Updated offline viewer -> ${absHtml}`);
      }
      if (compiled.stats.errorCount > 0) {
        process.exit(1);
      }
    }
    return;
  }

  if (cmd === 'snap') {
    const fileArg = args[1];
    if (!fileArg) {
      console.error('Usage: mcbuild snap <file> [--all-rooms] [--corners] [--all-stairs] [--all-floors] [--zone <id>] [--shot "..."] [--shots-file <json>] [--size WxH] [--out-dir <dir>] [--no-markers]');
      process.exit(1);
    }
    const absFile = resolve(process.cwd(), fileArg);
    if (!existsSync(absFile)) {
      throw new Error(`Build file not found: ${absFile}`);
    }
    const kind = detectKind(absFile);
    if (!kind) {
      throw new Error(`Unsupported file extension for snap: "${fileArg}"`);
    }

    let volume: VoxelVolume;
    let gridForFloorPlan: VoxelGrid | null = null;
    let buildName = basename(absFile);
    let zones: Record<string, ResolvedZone> = {};
    let issues: LintIssue[] = [];
    let spatial: SpatialLintResult | null = null;
    let lightGrid: Uint8Array | undefined;

    if (kind === 'assembly') {
      const compiled = loadAndCompileAssembly(absFile, registry);
      volume = compiled.world;
      buildName = compiled.assembly.meta.name;
      issues = compiled.issues;
    } else if (kind === 'json') {
      const compiled = loadAndCompileBlueprintWithAreas(absFile, registry);
      volume = compiled.grid;
      gridForFloorPlan = compiled.grid;
      buildName = compiled.blueprint.meta.name;
      zones = compiled.zones;
      issues = compiled.issues;
      spatial = lintSpatial(compiled.grid, registry, compiled.blueprint, compiled.zones);
      lightGrid = computeLightGrid(compiled.grid);
    } else {
      const bytes = readFileSync(absFile);
      const imported =
        kind === 'litematic'
          ? importLitematic(bytes, registry)
          : kind === 'schem'
            ? importSpongeSchem(bytes, registry)
            : importVanillaStructure(bytes, registry);
      volume = imported.grid;
      gridForFloorPlan = imported.grid;
      buildName = imported.meta.name || buildName;
      spatial = lintSpatial(imported.grid, registry);
      issues = [...lintPhysics(imported.grid, registry), ...lintRedstone(imported.grid, registry), ...spatial.issues];
      lightGrid = computeLightGrid(imported.grid);
    }

    const sizeArg = getArgValue(args, '--size');
    let camW: number | undefined;
    let camH: number | undefined;
    if (sizeArg) {
      const m = /^(\d+)x(\d+)$/i.exec(sizeArg.trim());
      if (!m) {
        throw new Error(`Invalid --size "${sizeArg}". Expected WxH (e.g. 800x540).`);
      }
      camW = parseInt(m[1], 10);
      camH = parseInt(m[2], 10);
    }

    const noMarkers = args.includes('--no-markers');
    const corners = args.includes('--corners') ? 2 : 1;
    const zoneFilters = getAllArgValues(args, '--zone');
    const shotStrings = getAllArgValues(args, '--shot');
    const shotsFileArg = getArgValue(args, '--shots-file');

    const hasExplicitSelector =
      args.includes('--all-rooms') ||
      args.includes('--all-stairs') ||
      args.includes('--all-floors') ||
      zoneFilters.length > 0 ||
      shotStrings.length > 0 ||
      Boolean(shotsFileArg);

    const wantRooms = args.includes('--all-rooms') || zoneFilters.length > 0 || !hasExplicitSelector;
    const wantStairs = args.includes('--all-stairs') || !hasExplicitSelector;
    const wantFloors = args.includes('--all-floors') || !hasExplicitSelector;

    const outDirArg = getArgValue(args, '--out-dir') ?? getArgValue(args, '-o');
    const outDir = outDirArg
      ? resolve(process.cwd(), outDirArg)
      : join(dirname(absFile), `${stripSlug(absFile)}_snaps`);
    mkdirSync(outDir, { recursive: true });

    const plannedShots: Array<CameraShotSpec & { outFilename: string; zoneName?: string }> = [];

    if (wantRooms) {
      if (Object.keys(zones).length > 0) {
        plannedShots.push(
          ...planRoomCameraShots(volume, zones, {
            zoneFilter: zoneFilters.length > 0 ? zoneFilters : undefined,
            corners,
            width: camW,
            height: camH,
          })
        );
      } else if (args.includes('--all-rooms') || zoneFilters.length > 0) {
        console.log('Note: No named zones defined in this build; add top-level "zones" or pass --shot "pos=x,y,z dir=north".');
      }
    }

    if (wantStairs && spatial && spatial.stairFlights.length > 0) {
      plannedShots.push(
        ...planStairCameraShots(volume, spatial, {
          width: camW,
          height: camH,
        })
      );
    }

    for (let i = 0; i < shotStrings.length; i++) {
      const parsedShot = parseShotSpecString(shotStrings[i], i);
      plannedShots.push({
        ...parsedShot,
        width: camW ?? parsedShot.width,
        height: camH ?? parsedShot.height,
      });
    }

    if (shotsFileArg) {
      const absShotsFile = resolve(process.cwd(), shotsFileArg);
      const rawShots = JSON.parse(readFileSync(absShotsFile, 'utf8'));
      if (!Array.isArray(rawShots)) {
        throw new Error(`Expected JSON array in --shots-file "${shotsFileArg}"`);
      }
      for (let i = 0; i < rawShots.length; i++) {
        const entry = rawShots[i] as Partial<CameraShotSpec> & { out?: string; outFilename?: string; zoneName?: string };
        if (!Array.isArray(entry.pos) || entry.pos.length !== 3) {
          throw new Error(`Invalid shot #${i + 1} in "${shotsFileArg}": missing pos=[x,y,z]`);
        }
        const outNameRaw = entry.outFilename ?? entry.out ?? `${entry.id ?? `file_shot_${i + 1}`}.png`;
        plannedShots.push({
          id: entry.id ?? `file_shot_${i + 1}`,
          label: entry.label,
          pos: entry.pos as [number, number, number],
          lookAt: entry.lookAt as [number, number, number] | undefined,
          yaw: entry.yaw,
          pitch: entry.pitch,
          fov: entry.fov,
          width: camW ?? entry.width,
          height: camH ?? entry.height,
          maxDist: entry.maxDist,
          showHud: entry.showHud,
          zoneName: entry.zoneName,
          outFilename: outNameRaw.endsWith('.png') ? outNameRaw : `${outNameRaw}.png`,
        });
      }
    }

    const writtenFiles: string[] = [];
    for (const s of plannedShots) {
      const res = renderPerspectivePng(
        volume,
        { ...s, showMarkers: !noMarkers },
        { issues, lightGrid, zoneName: s.zoneName }
      );
      const safeFilename = basename(s.outFilename);
      const destPath = join(outDir, safeFilename);
      writeFileSync(destPath, res.png);
      writtenFiles.push(destPath);
      console.log(
        `  - ${safeFilename} | eye=[${res.adjustedPos.map((n) => n.toFixed(1)).join(',')}]${res.wasNudged ? ' (nudged)' : ''}`
      );
    }

    if (wantFloors) {
      if (gridForFloorPlan) {
        const floorYs = detectDistinctFloorYs(gridForFloorPlan, zones);
        for (const fy of floorYs) {
          const floorPng = renderFloorPlanPng(gridForFloorPlan, fy, {
            buildName,
            zones,
            spatial: spatial ?? undefined,
            issues,
            showMarkers: !noMarkers,
          });
          const destPath = join(outDir, `floor_y${fy}.png`);
          writeFileSync(destPath, floorPng);
          writtenFiles.push(destPath);
          console.log(`  - floor_y${fy}.png | floorplan Y=${fy}`);
        }
      } else if (args.includes('--all-floors')) {
        console.log('Note: --all-floors 2D floorplans apply to .mcbuild.json / schematics; use --shot or render --focus on .mcassembly.json.');
      }
    }

    console.log(`Snapped ${writtenFiles.length} perspective/floorplan image(s) for "${buildName}" -> ${outDir}`);
    return;
  }

  if (cmd === 'validate' || cmd === 'inspect') {
    const fileArg = args[1];
    if (!fileArg) {
      console.error('Error: missing path to .mcbuild.json or .mcassembly.json');
      process.exit(1);
    }
    const absFile = resolve(process.cwd(), fileArg);
    const compileOnly = args.includes('--compile-only');
    if (detectKind(absFile) === 'assembly') {
      const compiled = loadAndCompileAssembly(absFile, registry);
      console.log(renderAssemblySummaryText(compiled));
      if (!compileOnly && compiled.stats.errorCount > 0) process.exit(1);
      return;
    }
    const compiled = loadAndCompileBlueprintWithAreas(absFile, registry, compileOnly);
    const bp = compiled.blueprint;
    if (compileOnly) {
      console.log(
        `OK: compiled "${bp.meta.name}" (${compiled.stats.nonAirBlocks} blocks, ${compiled.stats.uniqueStates} states)`
      );
      return;
    }
    const spatial = lintSpatial(compiled.grid, registry, bp, compiled.zones);

    if (args.includes('--summary')) {
      console.log(renderBuildSummary(compiled, spatial));
      if (!compileOnly && compiled.stats.errorCount > 0) process.exit(1);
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

    if (!compileOnly && compiled.stats.errorCount > 0) {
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

    const compiled = loadAndCompileBlueprintWithAreas(absFile, registry);
    const bp = compiled.blueprint;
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

  if (cmd === 'room-map') {
    const fileArg = args[1];
    if (!fileArg) {
      console.error('Usage: mcbuild room-map <file.mcbuild.json> [--zone <id>] [--json]');
      process.exit(1);
    }
    const absFile = resolve(process.cwd(), fileArg);
    const compiled = loadAndCompileBlueprintWithAreas(absFile, registry);
    const spatial = lintSpatial(compiled.grid, registry, compiled.blueprint, compiled.zones);
    const zoneFilter = getAllArgValues(args, '--zone');
    const asJson = args.includes('--json');

    if (asJson) {
      const filterSet = zoneFilter.length > 0 ? new Set(zoneFilter) : null;
      const rooms = Object.values(compiled.zones)
        .filter((z) =>
          filterSet
            ? filterSet.has(z.name)
            : z.kind === 'room' || z.kind === 'hallway' || z.kind === 'stairwell'
        )
        .map((z) => analyzeRoomMap(compiled.grid, z, spatial));
      console.log(JSON.stringify({ name: compiled.blueprint.meta.name, rooms }, null, 2));
      return;
    }

    console.log(renderRoomMapsText(compiled.grid, compiled.zones, spatial, { zoneFilter }));
    return;
  }

  if (cmd === 'sim') {
    const fileArg = args[1];
    if (!fileArg) {
      console.error('Usage: mcbuild sim <file.mcbuild.json> [--ticks 200] [--trigger <id>] [--inspect x,y,z] [--json]');
      process.exit(1);
    }
    const absFile = resolve(process.cwd(), fileArg);
    const compiled = loadAndCompileBlueprintWithAreas(absFile, registry);
    const ticks = Math.max(0, parseInt(getArgValue(args, '--ticks') ?? '200', 10) || 200);
    const triggers = getAllArgValues(args, '--trigger');
    const inspects = getAllArgValues(args, '--inspect');
    const asJson = args.includes('--json');

    const engine = new SimulationEngine(compiled.grid, registry, {
      config: compiled.simulation,
    });
    for (const tid of triggers) {
      engine.runTrigger(tid);
    }
    engine.stepTicks(ticks);

    const stats = engine.getStats();
    const inspectedBlocks = inspects
      .map((raw) => raw.split(',').map((s) => parseInt(s.trim(), 10)))
      .filter((n) => n.length === 3 && n.every((v) => !Number.isNaN(v)))
      .map((pos) => engine.inspectBlock([pos[0], pos[1], pos[2]]));

    if (asJson) {
      console.log(JSON.stringify({ stats, inspectedBlocks }, null, 2));
      return;
    }

    console.log(`=== Simulation Report: ${compiled.blueprint.meta.name} (${stats.tick} ticks / ${stats.elapsedSec}s) ===`);
    console.log(
      `Entities: ${stats.mobCount} mobs | ${stats.minecartCount} minecarts | ${stats.itemEntityCount} dropped items`
    );
    console.log(
      `Totals: spawned=${stats.totalMobsSpawned}, killed=${stats.totalMobsKilled}, dropped=${stats.totalItemsDropped}, collected=${stats.totalItemsCollected}, xp=${stats.totalXpCollected}`
    );
    if (stats.collectedLoot.length > 0) {
      console.log('Collected Loot:');
      for (const l of stats.collectedLoot) {
        console.log(`  - ${l.item.replace(/^minecraft:/, '')}: ${l.count} (~${l.perHour}/hr)`);
      }
    }
    for (const blk of inspectedBlocks) {
      if (!blk) continue;
      console.log(
        `Block @ [${blk.pos.join(',')}]: ${formatBlockState(blk.state)} | power=${blk.redstonePower} (strong=${blk.strongPower}, weak=${blk.weakPower})`
      );
      if (blk.container) {
        console.log(
          `  Container "${blk.container.title}" (${blk.container.items.length}/${blk.container.totalSlots} slots, comparator=${blk.container.comparatorSignal}):`
        );
        for (const it of blk.container.items) {
          console.log(
            `    slot ${it.slot}: ${it.id.replace(/^minecraft:/, '')} x${it.count}${it.customName ? ` ("${it.customName}")` : ''}`
          );
        }
      }
    }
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
