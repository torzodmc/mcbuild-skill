import type {
  AssemblyModuleReport,
  AssemblyStats,
  LintIssue,
  RawBlocksJson,
  ResolvedPlacement,
  ResolvedSocket,
  Vec3,
} from '../types.ts';
import type { BuildBlueprint } from '../schema.ts';
import { parseBuildBlueprint } from '../schema.ts';
import { evalNumExpr, resolveVec3Expr } from '../expr.ts';
import { BlockRegistry } from '../registry/block-registry.ts';
import {
  transformBlockState,
  transformCoord,
  transformHorizontalDir,
  transformSize,
} from '../registry/transform.ts';
import { VoxelGrid } from '../voxel-grid.ts';
import { SparseChunkGrid } from '../sparse-grid.ts';
import { CompileContext } from '../compiler/compile-context.ts';
import { compileBlueprint, executeOpList } from '../compiler/compile.ts';
import { resolveSparseAutoStatesAtCoords } from '../compiler/auto-state.ts';
import { lintPhysics } from '../linter/physics-linter.ts';
import { lintRedstone } from '../linter/redstone-linter.ts';
import { lintSpatial } from '../linter/spatial-linter.ts';
import type { AssemblyBlueprint } from './assembly-schema.ts';
import { lintAssembly } from './assembly-linter.ts';

export type SyncModuleLoader = (relPath: string) => unknown;
export type AsyncModuleLoader = (relPath: string) => Promise<unknown>;

export interface CompiledModuleCacheEntry {
  moduleKey: string;
  file: string;
  blueprint: BuildBlueprint;
  grid: VoxelGrid;
  explicitLocks: Map<number, Set<string>>;
  issues: LintIssue[];
  reachableTiles: number;
  skyLeakCount: number;
  darkClustersCount: number;
  instanceCount: number;
}

export interface CompiledAssembly {
  assembly: AssemblyBlueprint;
  world: SparseChunkGrid;
  placements: ResolvedPlacement[];
  moduleReports: AssemblyModuleReport[];
  overlapPairs: Array<{ a: string; b: string; count: number; pos: Vec3 }>;
  outOfBoundsPlacements: string[];
  issues: LintIssue[];
  stats: AssemblyStats;
}

function mergeModuleBlueprint(
  rawModule: unknown,
  assembly: AssemblyBlueprint,
  assemblyVars: Record<string, number>
): BuildBlueprint {
  const parsed = parseBuildBlueprint(rawModule);
  return {
    ...parsed,
    vars: { ...assemblyVars, ...parsed.vars },
    palettes: { ...assembly.palettes, ...parsed.palettes },
  };
}

function isAutoStateCandidate(name: string): boolean {
  return (
    name.endsWith('_stairs') ||
    name.endsWith('_fence') ||
    name.endsWith('_wall') ||
    name.endsWith('_pane') ||
    name === 'minecraft:iron_bars' ||
    name === 'minecraft:redstone_wire'
  );
}

function addSeamNeighborCoords(
  coords: Vec3[],
  wx: number,
  wy: number,
  wz: number
): void {
  coords.push([wx, wy, wz]);
  coords.push([wx + 1, wy, wz], [wx - 1, wy, wz]);
  coords.push([wx, wy + 1, wz], [wx, wy - 1, wz]);
  coords.push([wx, wy, wz + 1], [wx, wy, wz - 1]);
}

function assembleFromModules(
  assembly: AssemblyBlueprint,
  registry: BlockRegistry,
  rawModules: Map<string, unknown>
): CompiledAssembly {
  // 1. Resolve global vars
  const globalVars: Record<string, number> = {};
  for (const [k, expr] of Object.entries(assembly.vars ?? {})) {
    const cleanKey = k.startsWith('$') ? k.slice(1) : k;
    globalVars[cleanKey] = evalNumExpr(expr, globalVars);
  }

  // 2. Compile & lint each unique module once into cache
  const moduleCache = new Map<string, CompiledModuleCacheEntry>();
  for (const [modKey, modDecl] of Object.entries(assembly.modules)) {
    const raw = rawModules.get(modKey);
    if (raw === undefined) {
      throw new Error(`Missing loaded source for assembly module "${modKey}" (${modDecl.file})`);
    }
    const mergedBp = mergeModuleBlueprint(raw, assembly, globalVars);
    // Compile with snapshots disabled so large modules don't clone grids redundantly
    const compiled = compileBlueprint(mergedBp, registry, undefined, {
      includePassSnapshots: false,
    });
    const phys = lintPhysics(compiled.grid, registry);
    const reds = lintRedstone(compiled.grid, registry);
    const spat = lintSpatial(compiled.grid, registry, mergedBp, compiled.zones);

    // Rebuild explicitLocks for blocks with author-set non-default props on outer edges
    const modLocks = new Map<number, Set<string>>();
    const allIssues = [...compiled.issues, ...phys, ...reds, ...spat.issues];

    moduleCache.set(modKey, {
      moduleKey: modKey,
      file: modDecl.file,
      blueprint: mergedBp,
      grid: compiled.grid,
      explicitLocks: modLocks,
      issues: allIssues,
      reachableTiles: spat.summary.reachableTiles,
      skyLeakCount: spat.summary.skyLeakCount,
      darkClustersCount: spat.summary.darkClustersCount,
      instanceCount: 0,
    });
  }

  // 3. Allocate sparse 16x16x16 chunk world & run sitePasses directly on it
  const world = new SparseChunkGrid(assembly.meta.size);
  const seamCoords: Vec3[] = [];
  const siteExplicitLocks = new Map<number, Set<string>>();

  if (assembly.sitePasses.length > 0) {
    const siteCtx = new CompileContext(registry, assembly.palettes, {}, globalVars, {});
    for (let pIdx = 0; pIdx < assembly.sitePasses.length; pIdx++) {
      const pass = assembly.sitePasses[pIdx];
      const passSeed = ((pIdx + 1) * 0x9e3779b9) >>> 0;
      executeOpList(world, pass.ops, siteCtx, passSeed);
    }
    world.forEachNonAir((x, y, z, st) => {
      if (isAutoStateCandidate(st.name)) {
        addSeamNeighborCoords(seamCoords, x, y, z);
      }
    });
    for (const [idx, locks] of siteCtx.explicitLocks.entries()) {
      siteExplicitLocks.set(idx, locks);
    }
  }

  // 4. Expand placements (including repeat) & stamp into SparseChunkGrid
  const placements: ResolvedPlacement[] = [];
  const ownerMap = new Map<number, string>();
  const placementInfoMap = new Map<string, { overlapAllowed: boolean }>();
  const overlapBuckets = new Map<string, { a: string; b: string; count: number; pos: Vec3 }>();
  const outOfBoundsPlacements: string[] = [];

  for (const p of assembly.placements) {
    const modEntry = moduleCache.get(p.module);
    const modDecl = assembly.modules[p.module];
    if (!modEntry || !modDecl) {
      throw new Error(
        `Placement "${p.id}" references undefined module "${p.module}". Defined: [${Object.keys(assembly.modules).join(', ')}]`
      );
    }

    const baseAt = resolveVec3Expr(p.at, globalVars);
    const repeatCount: Vec3 = p.repeat ? resolveVec3Expr(p.repeat.count, globalVars) : [1, 1, 1];
    const repeatStep: Vec3 = p.repeat ? resolveVec3Expr(p.repeat.step, globalVars) : [0, 0, 0];
    const totalRepeats = Math.max(1, repeatCount[0]) * Math.max(1, repeatCount[1]) * Math.max(1, repeatCount[2]);

    let linearIdx = 0;
    for (let ry = 0; ry < Math.max(1, repeatCount[1]); ry++) {
      for (let rz = 0; rz < Math.max(1, repeatCount[2]); rz++) {
        for (let rx = 0; rx < Math.max(1, repeatCount[0]); rx++) {
          const instanceId = totalRepeats === 1 ? p.id : `${p.id}_${linearIdx}`;
          linearIdx++;

          const at: Vec3 = [
            baseAt[0] + rx * repeatStep[0],
            baseAt[1] + ry * repeatStep[1],
            baseAt[2] + rz * repeatStep[2],
          ];

          const modSize = modEntry.grid.size;
          const tSize = transformSize(modSize, p.rotate);
          const from: Vec3 = [...at];
          const to: Vec3 = [
            at[0] + tSize[0] - 1,
            at[1] + tSize[1] - 1,
            at[2] + tSize[2] - 1,
          ];

          const inWorld =
            world.inBounds(from[0], from[1], from[2]) &&
            world.inBounds(to[0], to[1], to[2]);
          if (!inWorld) {
            outOfBoundsPlacements.push(instanceId);
          }

          // Transform module sockets into world coordinates
          const resolvedSockets: ResolvedSocket[] = modDecl.sockets.map((s) => {
            const localPos = resolveVec3Expr(s.pos, modEntry.blueprint.vars ? {} : globalVars);
            // Actually use merged module+global vars!
            const modScope: Record<string, number> = { ...globalVars };
            for (const [mk, mv] of Object.entries(modEntry.blueprint.vars ?? {})) {
              const clean = mk.startsWith('$') ? mk.slice(1) : mk;
              modScope[clean] = evalNumExpr(mv, modScope);
            }
            const resolvedLocal = resolveVec3Expr(s.pos, modScope);
            void localPos;
            const relT = transformCoord(resolvedLocal, modSize, p.rotate, p.mirror);
            return {
              id: s.id,
              pos: resolvedLocal,
              facing: s.facing,
              width: s.width,
              height: s.height,
              kind: s.kind,
              worldPos: [at[0] + relT[0], at[1] + relT[1], at[2] + relT[2]],
              worldFacing: transformHorizontalDir(s.facing, p.rotate, p.mirror),
            };
          });

          const regionGroup = p.regionGroup ?? instanceId;
          placementInfoMap.set(instanceId, { overlapAllowed: p.overlapAllowed });
          modEntry.instanceCount++;

          placements.push({
            id: instanceId,
            module: p.module,
            regionGroup,
            at,
            size: tSize,
            from,
            to,
            rotate: p.rotate,
            mirror: p.mirror,
            overlapAllowed: p.overlapAllowed,
            sockets: resolvedSockets,
          });

          // Stamp module voxels into SparseChunkGrid
          const [msx, msy, msz] = modSize;
          modEntry.grid.forEachNonAir((lx, ly, lz, state) => {
            const [tx, ty, tz] = transformCoord([lx, ly, lz], modSize, p.rotate, p.mirror);
            const wx = at[0] + tx;
            const wy = at[1] + ty;
            const wz = at[2] + tz;
            if (!world.inBounds(wx, wy, wz)) return;

            const wIdx = world.index(wx, wy, wz);
            const prevOwner = ownerMap.get(wIdx);
            if (prevOwner && prevOwner !== instanceId) {
              const prevInfo = placementInfoMap.get(prevOwner);
              if (!p.overlapAllowed && !prevInfo?.overlapAllowed && !world.isAir(wx, wy, wz)) {
                const pairKey =
                  prevOwner < instanceId
                    ? `${prevOwner}\0${instanceId}`
                    : `${instanceId}\0${prevOwner}`;
                const bucket = overlapBuckets.get(pairKey);
                if (bucket) {
                  bucket.count++;
                } else {
                  overlapBuckets.set(pairKey, {
                    a: prevOwner,
                    b: instanceId,
                    count: 1,
                    pos: [wx, wy, wz],
                  });
                }
              }
            }

            const transformed = transformBlockState(state, p.rotate, p.mirror);
            const written = world.set(wx, wy, wz, transformed, p.mask);
            if (written) {
              ownerMap.set(wIdx, instanceId);
              if (
                lx === 0 ||
                lx === msx - 1 ||
                lz === 0 ||
                lz === msz - 1 ||
                ly === 0 ||
                ly === msy - 1
              ) {
                addSeamNeighborCoords(seamCoords, wx, wy, wz);
              }

              const te = modEntry.grid.getTileEntity(lx, ly, lz);
              if (te) {
                world.setTileEntity([wx, wy, wz], {
                  id: te.id,
                  signLines: te.signLines ? [...te.signLines] : undefined,
                  items: te.items ? te.items.map((it) => ({ ...it })) : undefined,
                  extraNbt: te.extraNbt ? structuredClone(te.extraNbt) : undefined,
                });
              }
            }
          });
        }
      }
    }
  }

  // 5. Cross-seam neighbor state resolution (walls, fences, panes, corner stairs, redstone)
  if (seamCoords.length > 0) {
    resolveSparseAutoStatesAtCoords(world, seamCoords, siteExplicitLocks, registry);
  }

  // 6. Build module reports & run assembly QA linter
  const moduleReports: AssemblyModuleReport[] = [];
  for (const mod of moduleCache.values()) {
    moduleReports.push({
      module: mod.moduleKey,
      file: mod.file,
      size: [...mod.grid.size],
      nonAirBlocks: mod.grid.countNonAir(),
      instanceCount: mod.instanceCount,
      errorCount: mod.issues.filter((i) => i.severity === 'error').length,
      warningCount: mod.issues.filter((i) => i.severity === 'warning').length,
      reachableTiles: mod.reachableTiles,
      skyLeakCount: mod.skyLeakCount,
      darkClustersCount: mod.darkClustersCount,
    });
  }

  const overlapPairs = Array.from(overlapBuckets.values());
  const draft: Omit<CompiledAssembly, 'issues' | 'stats'> = {
    assembly,
    world,
    placements,
    moduleReports,
    overlapPairs,
    outOfBoundsPlacements,
  };

  const issues = lintAssembly(draft, moduleCache);
  const materials = world.computeBillOfMaterials();

  const stats: AssemblyStats = {
    size: [...world.size],
    volume: world.volume,
    activeChunks: world.getActiveChunkCount(),
    nonAirBlocks: world.countNonAir(),
    uniqueStates: world.palette.length,
    moduleCount: moduleReports.length,
    placementCount: placements.length,
    tileEntitiesCount: world.tileEntities.size,
    errorCount: issues.filter((i) => i.severity === 'error').length,
    warningCount: issues.filter((i) => i.severity === 'warning').length,
    materials,
  };

  return {
    ...draft,
    issues,
    stats,
  };
}

export function compileAssembly(
  assembly: AssemblyBlueprint,
  registryOrJson: BlockRegistry | RawBlocksJson,
  loadModuleSync: SyncModuleLoader
): CompiledAssembly {
  const registry =
    registryOrJson instanceof BlockRegistry
      ? registryOrJson
      : new BlockRegistry(registryOrJson);
  const rawModules = new Map<string, unknown>();
  for (const [modKey, decl] of Object.entries(assembly.modules)) {
    rawModules.set(modKey, loadModuleSync(decl.file));
  }
  return assembleFromModules(assembly, registry, rawModules);
}

export async function compileAssemblyAsync(
  assembly: AssemblyBlueprint,
  registryOrJson: BlockRegistry | RawBlocksJson,
  loadModuleAsync: AsyncModuleLoader
): Promise<CompiledAssembly> {
  const registry =
    registryOrJson instanceof BlockRegistry
      ? registryOrJson
      : new BlockRegistry(registryOrJson);
  const rawModules = new Map<string, unknown>();
  await Promise.all(
    Object.entries(assembly.modules).map(async ([modKey, decl]) => {
      const data = await loadModuleAsync(decl.file);
      rawModules.set(modKey, data);
    })
  );
  return assembleFromModules(assembly, registry, rawModules);
}
