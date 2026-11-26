import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, extname } from 'node:path';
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

function loadRegistry(): BlockRegistry {
  const blocksPath = resolve(process.cwd(), 'public', 'mcmeta', 'blocks.json');
  const raw = JSON.parse(readFileSync(blocksPath, 'utf8')) as RawBlocksJson;
  return new BlockRegistry(raw);
}

export function runAllLinters(grid: VoxelGrid, registry: BlockRegistry) {
  return [...lintPhysics(grid, registry), ...lintRedstone(grid, registry)];
}

function printHelp(): void {
  console.log(`MCBuild CLI — AI Minecraft Blueprint Compiler & Inspector

Usage:
  npm run mcbuild -- inspect <file.mcbuild.json> [--slice-y 0,2,5] [--slice-z N] [--elevation]
  npm run mcbuild -- validate <file.mcbuild.json>
  npm run mcbuild -- blocks <search-query>
  npm run mcbuild -- export <file.mcbuild.json> -o <out.litematic|out.schem|out.nbt> [--mc-version 1.21.4]
`);
}

function getArgValue(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx !== -1 && idx + 1 < args.length) return args[idx + 1];
  return undefined;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const cmd = args[0];
  if (!cmd || cmd === '--help' || cmd === '-h') {
    printHelp();
    process.exit(0);
  }

  const registry = loadRegistry();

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
      console.error('Usage: npm run mcbuild -- export <file.mcbuild.json> -o <out.litematic|out.schem|out.nbt>');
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
