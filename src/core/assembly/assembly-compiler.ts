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
    name === 'minecraft:redstone_wire' ||
    name === 'minecraft:rail' ||
    name === 'minecraft:powered_rail' ||
    name === 'minecraft:detector_rail' ||
    name === 'minecraft:activator_rail' ||
    name === 'minecraft:chest' ||
    name === 'minecraft:trapped_chest'
  );
}

function addSeamNeighborCoords(
  world: SparseChunkGrid,
  seamSet: Set<number>,
  wx: number,
  wy: number,
  wz: number
): void {
  const push = (x: number, y: number, z: number) => {
    if (world.inBounds(x, y, z)) seamSet.add(world.index(x, y, z));
  };
  for (let dy = -1; dy <= 1; dy++) {
    push(wx, wy + dy, wz);
    push(wx + 1, wy + dy, wz);
    push(wx - 1, wy + dy, wz);
    push(wx, wy + dy, wz + 1);
    push(wx, wy + dy, wz - 1);
  }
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
  const seamIndexSet = new Set<number>();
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
        addSeamNeighborCoords(world, seamIndexSet, x, y, z);
      }
    });
    for (const [idx, locks] of siteCtx.explicitLocks.entries()) {
      siteExplicitLocks.set(idx, locks);
    }
  }

  // 4. Expand placements first & pre-check AABB overlaps so non-overlapping wings skip ownerMap!
  const placements: ResolvedPlacement[] = [];
  const expandedMeta: Array<{
    placement: ResolvedPlacement;
    modEntry: CompiledModuleCacheEntry;
    mask: AssemblyBlueprint['placements'][number]['mask'];
    mayOverlap: boolean;
  }> = [];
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
    const totalRepeats =
      Math.max(1, repeatCount[0]) * Math.max(1, repeatCount[1]) * Math.max(1, repeatCount[2]);

    const modScope: Record<string, number> = { ...globalVars };
    for (const [mk, mv] of Object.entries(modEntry.blueprint.vars ?? {})) {
      const clean = mk.startsWith('$') ? mk.slice(1) : mk;
      modScope[clean] = evalNumExpr(mv, modScope);
    }
    const modSize = modEntry.grid.size;
    const tSize = transformSize(modSize, p.rotate);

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

          const resolvedSockets: ResolvedSocket[] = modDecl.sockets.map((s) => {
            const resolvedLocal = resolveVec3Expr(s.pos, modScope);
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
          modEntry.instanceCount++;
          const resolved: ResolvedPlacement = {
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
          };
          placements.push(resolved);
          expandedMeta.push({
            placement: resolved,
            modEntry,
            mask: p.mask,
            mayOverlap: false,
          });
        }
      }
    }
  }

  // Pairwise AABB overlap check across placements (cheap!) — avoids storing millions of unused ownerMap entries
  for (let i = 0; i < expandedMeta.length; i++) {
    const a = expandedMeta[i].placement;
    for (let j = i + 1; j < expandedMeta.length; j++) {
      const b = expandedMeta[j].placement;
      if (a.overlapAllowed || b.overlapAllowed) continue;
      if (
        a.from[0] <= b.to[0] &&
        a.to[0] >= b.from[0] &&
        a.from[1] <= b.to[1] &&
        a.to[1] >= b.from[1] &&
        a.from[2] <= b.to[2] &&
        a.to[2] >= b.from[2]
      ) {
        expandedMeta[i].mayOverlap = true;
        expandedMeta[j].mayOverlap = true;
      }
    }
  }

  // Pre-cache transformed block states per (module, rotate, mirror) palette -> transforms ~40 entries instead of 500K blocks!
  const transformedPaletteCache = new Map<string, ReturnType<typeof transformBlockState>[]>();
  const ownerMap = new Map<number, number>(); // compact numeric placement index

  for (let pIdx = 0; pIdx < expandedMeta.length; pIdx++) {
    const { placement, modEntry, mask, mayOverlap } = expandedMeta[pIdx];
    const { id: instanceId, at, rotate, mirror } = placement;
    const modSize = modEntry.grid.size;
    const [msx, msy, msz] = modSize;

    const palCacheKey = `${modEntry.moduleKey}|${rotate}|${mirror}`;
    let transformedPalette = transformedPaletteCache.get(palCacheKey);
    if (!transformedPalette) {
      transformedPalette = modEntry.grid.palette.map((st) =>
        transformBlockState(st, rotate, mirror)
      );
      transformedPaletteCache.set(palCacheKey, transformedPalette);
    }

    modEntry.grid.forEachNonAir((lx, ly, lz, _state, localIdx) => {
      const [tx, ty, tz] = transformCoord([lx, ly, lz], modSize, rotate, mirror);
      const wx = at[0] + tx;
      const wy = at[1] + ty;
      const wz = at[2] + tz;
      if (!world.inBounds(wx, wy, wz)) return;

      const wIdx = mayOverlap ? world.index(wx, wy, wz) : -1;
      if (mayOverlap) {
        const prevIdx = ownerMap.get(wIdx);
        if (prevIdx !== undefined && prevIdx !== pIdx && !world.isAir(wx, wy, wz)) {
          const prevOwner = expandedMeta[prevIdx].placement.id;
          const pairKey =
            prevOwner < instanceId ? `${prevOwner}\0${instanceId}` : `${instanceId}\0${prevOwner}`;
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

      const localPalIdx = modEntry.grid.getPaletteIndex(lx, ly, lz);
      const transformed = transformedPalette![localPalIdx];
      const written = world.set(wx, wy, wz, transformed, mask);
      if (written) {
        if (mayOverlap) ownerMap.set(wIdx, pIdx);
        if (
          lx === 0 ||
          lx === msx - 1 ||
          lz === 0 ||
          lz === msz - 1 ||
          ly === 0 ||
          ly === msy - 1
        ) {
          addSeamNeighborCoords(world, seamIndexSet, wx, wy, wz);
        }

        if (modEntry.grid.tileEntities.size > 0) {
          const te = modEntry.grid.tileEntities.get(localIdx);
          if (te) {
            world.setTileEntity([wx, wy, wz], {
              id: te.id,
              signLines: te.signLines ? [...te.signLines] : undefined,
              items: te.items ? te.items.map((it) => ({ ...it })) : undefined,
              extraNbt: te.extraNbt ? structuredClone(te.extraNbt) : undefined,
            });
          }
        }
      }
    });
  }

  // 5. Cross-seam neighbor state resolution (deduplicated integer indices -> zero redundant passes)
  if (seamIndexSet.size > 0) {
    const seamCoords: Vec3[] = [];
    for (const idx of seamIndexSet) {
      seamCoords.push(world.coordsFromIndex(idx));
    }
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
