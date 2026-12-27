import type {
  BuildStats,
  LintIssue,
  RawBlocksJson,
  ResolvedSimulationConfig,
  ResolvedZone,
  ResolvedZoneOpening,
  Vec3,
  VoxelVolume,
} from '../types.ts';
import {
  parseAreaBlueprint,
  type AreaBlueprint,
  type BuildBlueprint,
  type BuildOp,
  type ResolvedOp,
} from '../schema.ts';
import { evalIntExpr, evalNumExpr, resolveVec3Expr } from '../expr.ts';
import { BlockRegistry } from '../registry/block-registry.ts';
import { VoxelGrid } from '../voxel-grid.ts';
import { CompileContext, normalizeBoxBounds } from './compile-context.ts';
import {
  executeBezierTubeOp,
  executeBoxOp,
  executeConeOrPyramidOp,
  executeCylinderOp,
  executeLineOp,
  executePlaneOp,
  executePointsOp,
  executeSetOp,
  executeSphereOrDomeOp,
} from './ops-primitives.ts';
import {
  executeArchOp,
  executeBedOp,
  executeCompoundRoofOp,
  executeDoorOp,
  executeDoubleChestOp,
  executeGableRoofOp,
  executeHipRoofOp,
  executeSpiralStairsOp,
  executeStairsRunOp,
} from './ops-architecture.ts';
import {
  canonicalBlockEntityId,
  executeContainerOp,
  executeHopperChainOp,
  executeRailTrackOp,
  executeRedstoneComponentOp,
  executeSignOp,
  executeWaterStreamOp,
  normalizeItemStacks,
} from './ops-redstone.ts';
import {
  executeClearanceOp,
  executeInZoneOp,
  executeMirrorOp,
  executePlaceOp,
  executePolarRepeatOp,
  executeRepeatOp,
  executeReplaceOp,
  executeScatterOp,
} from './ops-composition.ts';
import { executeLayersOp, executePlaceInZoneOp, executeRoomTrimOp } from './ops-interior.ts';
import { resolveAutoStates } from './auto-state.ts';

export interface CompiledPassSnapshot {
  id: string;
  description: string;
  grid: VoxelGrid;
}

export interface CompiledBuild {
  blueprint: BuildBlueprint;
  grid: VoxelGrid;
  passSnapshots: CompiledPassSnapshot[];
  zones: Record<string, ResolvedZone>;
  simulation?: ResolvedSimulationConfig;
  issues: LintIssue[];
  stats: BuildStats;
}

function rv(v: [number | string, number | string, number | string], ctx: CompileContext): Vec3 {
  return resolveVec3Expr(v, ctx.vars, ctx.originOffset);
}

function ri(v: number | string, ctx: CompileContext): number {
  return evalIntExpr(v, ctx.vars);
}

function executeSingleOp(
  grid: VoxelVolume,
  op: BuildOp,
  ctx: CompileContext,
  seed: number
): void {
  switch (op.op) {
    case 'set':
      executeSetOp(grid, { ...op, pos: rv(op.pos, ctx) } as ResolvedOp<typeof op>, ctx, seed);
      break;
    case 'points':
      executePointsOp(
        grid,
        {
          ...op,
          entries: op.entries.map(([x, y, z, b]) => {
            const [rx, ry, rz] = rv([x, y, z], ctx);
            return [rx, ry, rz, b] as [number, number, number, typeof b];
          }),
        } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'box':
      executeBoxOp(
        grid,
        { ...op, from: rv(op.from, ctx), to: rv(op.to, ctx) } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'plane':
      executePlaneOp(
        grid,
        { ...op, from: rv(op.from, ctx), to: rv(op.to, ctx) } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'line':
      executeLineOp(
        grid,
        { ...op, from: rv(op.from, ctx), to: rv(op.to, ctx) } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'cylinder':
      executeCylinderOp(
        grid,
        {
          ...op,
          center: rv(op.center, ctx),
          height: ri(op.height, ctx),
        } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'sphere':
    case 'dome':
      executeSphereOrDomeOp(
        grid,
        { ...op, center: rv(op.center, ctx) } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'cone':
    case 'pyramid':
      executeConeOrPyramidOp(
        grid,
        {
          ...op,
          baseCenter: rv(op.baseCenter, ctx),
          height: ri(op.height, ctx),
        } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'bezier_tube':
      executeBezierTubeOp(
        grid,
        { ...op, points: op.points.map((p) => rv(p, ctx)) } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'gable_roof':
      executeGableRoofOp(
        grid,
        { ...op, from: rv(op.from, ctx), to: rv(op.to, ctx) } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'hip_roof':
      executeHipRoofOp(
        grid,
        { ...op, from: rv(op.from, ctx), to: rv(op.to, ctx) } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'compound_roof':
      executeCompoundRoofOp(
        grid,
        {
          ...op,
          sections: op.sections.map((sec) => ({
            ...sec,
            from: rv(sec.from, ctx),
            to: rv(sec.to, ctx),
          })),
        } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'arch':
      executeArchOp(
        grid,
        { ...op, from: rv(op.from, ctx), to: rv(op.to, ctx) } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'stairs_run':
      executeStairsRunOp(
        grid,
        {
          ...op,
          from: rv(op.from, ctx),
          steps: ri(op.steps, ctx),
        } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'spiral_stairs':
      executeSpiralStairsOp(
        grid,
        {
          ...op,
          center: rv(op.center, ctx),
          height: ri(op.height, ctx),
        } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'door':
      executeDoorOp(grid, { ...op, pos: rv(op.pos, ctx) } as ResolvedOp<typeof op>, ctx, seed);
      break;
    case 'bed':
      executeBedOp(
        grid,
        { ...op, footPos: rv(op.footPos, ctx) } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'double_chest':
      executeDoubleChestOp(
        grid,
        { ...op, leftPos: rv(op.leftPos, ctx) } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'sign':
      executeSignOp(grid, { ...op, pos: rv(op.pos, ctx) } as ResolvedOp<typeof op>, ctx, seed);
      break;
    case 'container':
      executeContainerOp(
        grid,
        { ...op, pos: rv(op.pos, ctx) } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'redstone_component':
      executeRedstoneComponentOp(
        grid,
        { ...op, pos: rv(op.pos, ctx) } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'rail_track':
      executeRailTrackOp(
        grid,
        { ...op, path: op.path.map((p) => rv(p, ctx)) } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'hopper_chain':
      executeHopperChainOp(
        grid,
        {
          ...op,
          path: op.path.map((p) => rv(p, ctx)),
          into: rv(op.into, ctx),
        } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'water_stream':
      executeWaterStreamOp(
        grid,
        { ...op, source: rv(op.source, ctx) } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'place':
      executePlaceOp(
        grid,
        { ...op, at: rv(op.at, ctx) } as ResolvedOp<typeof op>,
        ctx,
        seed,
        executeOpList
      );
      break;
    case 'layers':
      executeLayersOp(
        grid,
        { ...op, at: rv(op.at, ctx) } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'place_in_zone':
      executePlaceInZoneOp(grid, op, ctx, seed, executeOpList);
      break;
    case 'room_trim':
      executeRoomTrimOp(grid, op, ctx, seed);
      break;
    case 'repeat':
      executeRepeatOp(grid, op, ctx, seed, executeOpList);
      break;
    case 'in_zone':
      executeInZoneOp(grid, op, ctx, seed, executeOpList);
      break;
    case 'polar_repeat':
      executePolarRepeatOp(
        grid,
        { ...op, center: rv(op.center, ctx) } as ResolvedOp<typeof op>,
        ctx,
        seed,
        executeOpList
      );
      break;
    case 'mirror':
      executeMirrorOp(
        grid,
        {
          ...op,
          box: {
            from: rv(op.box.from, ctx),
            to: rv(op.box.to, ctx),
          },
          planeCoord:
            ri(op.planeCoord, ctx) + (op.axis === 'x' ? ctx.originOffset[0] : ctx.originOffset[2]),
        } as ResolvedOp<typeof op>,
        ctx
      );
      break;
    case 'replace':
      executeReplaceOp(
        grid,
        { ...op, from: rv(op.from, ctx), to: rv(op.to, ctx) } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'scatter':
      executeScatterOp(
        grid,
        { ...op, from: rv(op.from, ctx), to: rv(op.to, ctx) } as ResolvedOp<typeof op>,
        ctx,
        seed
      );
      break;
    case 'clearance':
      executeClearanceOp(
        grid,
        { ...op, from: rv(op.from, ctx), to: rv(op.to, ctx) } as ResolvedOp<typeof op>,
        ctx
      );
      break;
  }
}

export function executeOpList(
  grid: VoxelVolume,
  ops: BuildOp[],
  ctx: CompileContext,
  baseSeed: number
): void {
  for (let i = 0; i < ops.length; i++) {
    const op = ops[i];
    const seed = op.seed ?? (baseSeed ^ ((i + 1) * 2654435761)) >>> 0;
    executeSingleOp(grid, op, ctx, seed);
  }
}

export type ExternalLinterFn = (
  grid: VoxelGrid,
  registry: BlockRegistry,
  blueprint?: BuildBlueprint,
  zones?: Record<string, ResolvedZone>
) => LintIssue[];

export interface CompileProgressInfo {
  phase: 'parsing' | 'compiling' | 'autostate' | 'linting' | 'done';
  percent: number;
  label: string;
}

export interface CompileBlueprintOptions {
  includePassSnapshots?: boolean;
  loadedAreas?: Record<string, AreaBlueprint>;
  onProgress?: (info: CompileProgressInfo) => void;
}

const AUTO_PASS_SNAPSHOT_VOLUME_LIMIT = 500_000;

export function compileBlueprint(
  blueprint: BuildBlueprint,
  registryOrJson: BlockRegistry | RawBlocksJson,
  extraLinter?: ExternalLinterFn,
  options?: CompileBlueprintOptions
): CompiledBuild {
  const totalVolume =
    blueprint.meta.size[0] * blueprint.meta.size[1] * blueprint.meta.size[2];
  const includeSnapshots =
    options?.includePassSnapshots !== undefined
      ? options.includePassSnapshots
      : totalVolume <= AUTO_PASS_SNAPSHOT_VOLUME_LIMIT;
  const registry =
    registryOrJson instanceof BlockRegistry
      ? registryOrJson
      : new BlockRegistry(registryOrJson);

  // Resolve top-level vars sequentially so later vars can derive from earlier vars
  const resolvedVars: Record<string, number> = {};
  for (const [key, rawExpr] of Object.entries(blueprint.vars ?? {})) {
    const cleanKey = key.startsWith('$') ? key.slice(1) : key;
    resolvedVars[cleanKey] = evalNumExpr(rawExpr, resolvedVars);
  }

  // Resolve named spatial zones using vars
  const resolvedZones: Record<string, ResolvedZone> = {};
  for (const [zName, zDef] of Object.entries(blueprint.zones ?? {})) {
    const f = resolveVec3Expr(zDef.from, resolvedVars);
    const t = resolveVec3Expr(zDef.to, resolvedVars);
    const b = normalizeBoxBounds(f, t);
    const floorY = zDef.floorY !== undefined ? evalIntExpr(zDef.floorY, resolvedVars) : undefined;
    const openings: ResolvedZoneOpening[] | undefined = zDef.openings?.map((op, idx) => ({
      id: op.id ?? `opening_${idx + 1}`,
      pos: resolveVec3Expr(op.pos, resolvedVars),
      facing: op.facing,
      width: op.width,
      height: op.height,
      kind: op.kind,
      connectsTo: op.connectsTo,
    }));
    resolvedZones[zName] = {
      name: zName,
      from: [b.minX, b.minY, b.minZ],
      to: [b.maxX, b.maxY, b.maxZ],
      kind: zDef.kind ?? 'room',
      floorY,
      parent: zDef.parent,
      allowOverlap: zDef.allowOverlap,
      openings,
    };
  }

  const grid = new VoxelGrid(blueprint.meta.size);
  const ctx = new CompileContext(
    registry,
    blueprint.palettes,
    blueprint.components,
    resolvedVars,
    resolvedZones
  );
  const passSnapshots: CompiledPassSnapshot[] = [];

  for (let pIdx = 0; pIdx < blueprint.passes.length; pIdx++) {
    const pass = blueprint.passes[pIdx];
    const passSeed = ((pIdx + 1) * 0x9e3779b9) >>> 0;
    executeOpList(grid, pass.ops, ctx, passSeed);

    if (includeSnapshots) {
      const snap = grid.clone();
      resolveAutoStates(snap, ctx.explicitLocks, registry);
      passSnapshots.push({
        id: pass.id,
        description: pass.description,
        grid: snap,
      });
    }
  }

  // Execute modular area files (.mcarea.json) if loaded, enforcing zone clip & shell protection
  const loadedAreas = options?.loadedAreas;
  if (loadedAreas) {
    const orderedKeys = blueprint.areaFiles
      ? Object.keys(blueprint.areaFiles)
      : Object.keys(loadedAreas);
    const seen = new Set<string>();
    const allKeys = [...orderedKeys, ...Object.keys(loadedAreas).filter((k) => !orderedKeys.includes(k))];

    for (let aIdx = 0; aIdx < allKeys.length; aIdx++) {
      const areaKey = allKeys[aIdx];
      if (seen.has(areaKey)) continue;
      seen.add(areaKey);
      const areaBp = loadedAreas[areaKey];
      if (!areaBp) continue;

      const prevVars = ctx.vars;
      const prevPalettes = ctx.palettes;
      const prevComponents = ctx.components;

      const areaVars: Record<string, number> = { ...prevVars };
      for (const [k, rawExpr] of Object.entries(areaBp.vars ?? {})) {
        const clean = k.startsWith('$') ? k.slice(1) : k;
        areaVars[clean] = evalNumExpr(rawExpr, areaVars);
      }

      ctx.vars = areaVars;
      ctx.palettes = { ...prevPalettes, ...areaBp.palettes };
      ctx.components = { ...prevComponents, ...areaBp.components };

      try {
        for (let apIdx = 0; apIdx < areaBp.passes.length; apIdx++) {
          const areaPass = areaBp.passes[apIdx];
          const passSeed = (((aIdx + 1) * 131 + apIdx + 1) * 0x9e3779b9) >>> 0;
          executeInZoneOp(
            grid,
            {
              op: 'in_zone',
              zone: areaBp.zone || areaKey,
              ops: areaPass.ops,
              clip: areaBp.clip,
              protectShell: areaBp.protectShell,
              protectOpenings: areaBp.protectOpenings,
            },
            ctx,
            passSeed,
            executeOpList
          );

          if (includeSnapshots) {
            const snap = grid.clone();
            resolveAutoStates(snap, ctx.explicitLocks, registry);
            passSnapshots.push({
              id: `${areaKey}:${areaPass.id}`,
              description: areaPass.description,
              grid: snap,
            });
          }
        }
      } finally {
        ctx.vars = prevVars;
        ctx.palettes = prevPalettes;
        ctx.components = prevComponents;
      }
    }
  }

  resolveAutoStates(grid, ctx.explicitLocks, registry);

  // Apply top-level world-space blockEntities & containers (overriding/merging per-op TEs)
  const topBlockEntities = [
    ...(blueprint.blockEntities ?? []),
    ...(blueprint.containers ?? []),
  ];
  for (const be of topBlockEntities) {
    const pos = resolveVec3Expr(be.pos, resolvedVars);
    if (!grid.inBounds(pos[0], pos[1], pos[2])) continue;
    const st = grid.get(pos[0], pos[1], pos[2]);
    const prev = grid.getTileEntity(pos[0], pos[1], pos[2]);
    grid.setTileEntity(pos, {
      id: prev?.id ?? canonicalBlockEntityId(st.name),
      signLines: be.signLines ? [...be.signLines, '', '', '', ''].slice(0, 4) : prev?.signLines,
      items: be.items ? normalizeItemStacks(be.items) : prev?.items,
      spawnerMob: be.spawnerMob ?? prev?.spawnerMob,
      disabledSlots: be.crafterDisabledSlots ? [...be.crafterDisabledSlots] : prev?.disabledSlots,
      lecternPage: be.lecternPage ?? prev?.lecternPage,
      jukeboxRecord: be.jukeboxRecord ?? prev?.jukeboxRecord,
      outputSignal: be.comparatorSignal ?? prev?.outputSignal,
      extraNbt: prev?.extraNbt,
    });
  }

  // Resolve top-level simulation config with $var expression evaluation
  let resolvedSimulation: ResolvedSimulationConfig | undefined;
  if (blueprint.simulation) {
    const sim = blueprint.simulation;
    resolvedSimulation = {
      enabled: sim.enabled,
      autoStart: sim.autoStart,
      tickRate: sim.tickRate,
      randomTickSpeed: sim.randomTickSpeed,
      mobGriefing: sim.mobGriefing,
      dayTime: sim.dayTime,
      dimension: sim.dimension,
      maxEntities: sim.maxEntities,
      spawners: sim.spawners.map((sp) => ({
        ...sp,
        pos: sp.pos ? resolveVec3Expr(sp.pos, resolvedVars) : undefined,
        from: sp.from ? resolveVec3Expr(sp.from, resolvedVars) : undefined,
        to: sp.to ? resolveVec3Expr(sp.to, resolvedVars) : undefined,
      })),
      entities: sim.entities.map((ent) => ({
        ...ent,
        pos: [
          evalNumExpr(ent.pos[0], resolvedVars),
          evalNumExpr(ent.pos[1], resolvedVars),
          evalNumExpr(ent.pos[2], resolvedVars),
        ] as [number, number, number],
        items: ent.items ? normalizeItemStacks(ent.items, 27) : undefined,
      })),
      triggers: sim.triggers.map((tr) => ({
        ...tr,
        pos: tr.pos ? resolveVec3Expr(tr.pos, resolvedVars) : undefined,
        items: tr.items ? normalizeItemStacks(tr.items, 27) : undefined,
      })),
    };
  }

  const issues: LintIssue[] = [...ctx.warnings];
  if (extraLinter) {
    issues.push(...extraLinter(grid, registry, blueprint, resolvedZones));
  }

  const materials = grid.computeBillOfMaterials();
  const stats: BuildStats = {
    size: [grid.size[0], grid.size[1], grid.size[2]],
    volume: grid.volume,
    nonAirBlocks: grid.countNonAir(),
    uniqueStates: grid.palette.length,
    tileEntitiesCount: grid.tileEntities.size,
    errorCount: issues.filter((i) => i.severity === 'error').length,
    warningCount: issues.filter((i) => i.severity === 'warning').length,
    materials,
  };

  return {
    blueprint,
    grid,
    passSnapshots,
    zones: resolvedZones,
    ...(resolvedSimulation ? { simulation: resolvedSimulation } : {}),
    issues,
    stats,
  };
}

export function compileBlueprintWithAreasSync(
  blueprint: BuildBlueprint,
  registryOrJson: BlockRegistry | RawBlocksJson,
  loadAreaSync: (relPath: string) => unknown,
  extraLinter?: ExternalLinterFn,
  options?: Omit<CompileBlueprintOptions, 'loadedAreas'>
): CompiledBuild {
  const loadedAreas: Record<string, AreaBlueprint> = {};
  for (const [key, relPath] of Object.entries(blueprint.areaFiles ?? {})) {
    loadedAreas[key] = parseAreaBlueprint(loadAreaSync(relPath));
  }
  return compileBlueprint(blueprint, registryOrJson, extraLinter, {
    ...options,
    loadedAreas,
  });
}

export async function compileBlueprintWithAreasAsync(
  blueprint: BuildBlueprint,
  registryOrJson: BlockRegistry | RawBlocksJson,
  loadAreaAsync: (relPath: string) => Promise<unknown>,
  extraLinter?: ExternalLinterFn,
  options?: Omit<CompileBlueprintOptions, 'loadedAreas'>
): Promise<CompiledBuild> {
  const loadedAreas: Record<string, AreaBlueprint> = {};
  for (const [key, relPath] of Object.entries(blueprint.areaFiles ?? {})) {
    loadedAreas[key] = parseAreaBlueprint(await loadAreaAsync(relPath));
  }
  return compileBlueprintAsync(blueprint, registryOrJson, extraLinter, {
    ...options,
    loadedAreas,
  });
}

function yieldBrowserSlice(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => setTimeout(resolve, 0));
    } else {
      setTimeout(resolve, 0);
    }
  });
}

/**
 * Browser-friendly async blueprint compiler that yields a paint frame between
 * passes (and inside massive passes) so live progress bars animate smoothly
 * even on 6.5-million-block 256×256×256 mega builds!
 */
export async function compileBlueprintAsync(
  blueprint: BuildBlueprint,
  registryOrJson: BlockRegistry | RawBlocksJson,
  extraLinter?: ExternalLinterFn,
  options?: CompileBlueprintOptions
): Promise<CompiledBuild> {
  const onProgress = options?.onProgress;
  const totalVolume =
    blueprint.meta.size[0] * blueprint.meta.size[1] * blueprint.meta.size[2];
  const includeSnapshots =
    options?.includePassSnapshots !== undefined
      ? options.includePassSnapshots
      : totalVolume <= AUTO_PASS_SNAPSHOT_VOLUME_LIMIT;
  const registry =
    registryOrJson instanceof BlockRegistry
      ? registryOrJson
      : new BlockRegistry(registryOrJson);

  // Small builds (< 250k voxels) compile in < 20ms synchronously with zero overhead
  if (totalVolume < 250_000 && !onProgress) {
    return compileBlueprint(blueprint, registry, extraLinter, options);
  }

  onProgress?.({
    phase: 'compiling',
    percent: 5,
    label: `Preparing ${blueprint.meta.size.join('×')} volume...`,
  });
  await yieldBrowserSlice();

  const resolvedVars: Record<string, number> = {};
  for (const [key, rawExpr] of Object.entries(blueprint.vars ?? {})) {
    const cleanKey = key.startsWith('$') ? key.slice(1) : key;
    resolvedVars[cleanKey] = evalNumExpr(rawExpr, resolvedVars);
  }

  const resolvedZones: Record<string, ResolvedZone> = {};
  for (const [zName, zDef] of Object.entries(blueprint.zones ?? {})) {
    const f = resolveVec3Expr(zDef.from, resolvedVars);
    const t = resolveVec3Expr(zDef.to, resolvedVars);
    const b = normalizeBoxBounds(f, t);
    const floorY = zDef.floorY !== undefined ? evalIntExpr(zDef.floorY, resolvedVars) : undefined;
    const openings: ResolvedZoneOpening[] | undefined = zDef.openings?.map((op, idx) => ({
      id: op.id ?? `opening_${idx + 1}`,
      pos: resolveVec3Expr(op.pos, resolvedVars),
      facing: op.facing,
      width: op.width,
      height: op.height,
      kind: op.kind,
      connectsTo: op.connectsTo,
    }));
    resolvedZones[zName] = {
      name: zName,
      from: [b.minX, b.minY, b.minZ],
      to: [b.maxX, b.maxY, b.maxZ],
      kind: zDef.kind ?? 'room',
      floorY,
      parent: zDef.parent,
      allowOverlap: zDef.allowOverlap,
      openings,
    };
  }

  const grid = new VoxelGrid(blueprint.meta.size);
  const ctx = new CompileContext(
    registry,
    blueprint.palettes,
    blueprint.components,
    resolvedVars,
    resolvedZones
  );
  const passSnapshots: CompiledPassSnapshot[] = [];
  const totalPasses = blueprint.passes.length;
  let lastYieldMs = performance.now();

  for (let pIdx = 0; pIdx < totalPasses; pIdx++) {
    const pass = blueprint.passes[pIdx];
    const passSeed = ((pIdx + 1) * 0x9e3779b9) >>> 0;
    const passPct = 10 + Math.round((pIdx / Math.max(1, totalPasses)) * 62);
    onProgress?.({
      phase: 'compiling',
      percent: passPct,
      label: `Compiling pass ${pIdx + 1}/${totalPasses}: ${pass.id.replace(/_/g, ' ')}`,
    });
    if (performance.now() - lastYieldMs >= 30 || totalVolume > 500_000) {
      await yieldBrowserSlice();
      lastYieldMs = performance.now();
    }

    for (let oi = 0; oi < pass.ops.length; oi++) {
      const op = pass.ops[oi];
      const seed = op.seed ?? (passSeed ^ ((oi + 1) * 2654435761)) >>> 0;
      executeSingleOp(grid, op, ctx, seed);
      if (oi + 1 < pass.ops.length && performance.now() - lastYieldMs >= 65) {
        const subPct =
          10 +
          Math.round(
            ((pIdx + (oi + 1) / Math.max(1, pass.ops.length)) / Math.max(1, totalPasses)) * 62
          );
        onProgress?.({
          phase: 'compiling',
          percent: subPct,
          label: `Compiling pass ${pIdx + 1}/${totalPasses} (${Math.round(((oi + 1) / pass.ops.length) * 100)}%)...`,
        });
        await yieldBrowserSlice();
        lastYieldMs = performance.now();
      }
    }

    if (includeSnapshots) {
      const snap = grid.clone();
      resolveAutoStates(snap, ctx.explicitLocks, registry);
      passSnapshots.push({
        id: pass.id,
        description: pass.description,
        grid: snap,
      });
    }
  }

  // Execute modular area files (.mcarea.json) if loaded
  const loadedAreas = options?.loadedAreas;
  if (loadedAreas) {
    const orderedKeys = blueprint.areaFiles
      ? Object.keys(blueprint.areaFiles)
      : Object.keys(loadedAreas);
    const seen = new Set<string>();
    const allKeys = [...orderedKeys, ...Object.keys(loadedAreas).filter((k) => !orderedKeys.includes(k))];

    for (let aIdx = 0; aIdx < allKeys.length; aIdx++) {
      const areaKey = allKeys[aIdx];
      if (seen.has(areaKey)) continue;
      seen.add(areaKey);
      const areaBp = loadedAreas[areaKey];
      if (!areaBp) continue;

      const prevVars = ctx.vars;
      const prevPalettes = ctx.palettes;
      const prevComponents = ctx.components;
      const areaVars: Record<string, number> = { ...prevVars };
      for (const [k, rawExpr] of Object.entries(areaBp.vars ?? {})) {
        const clean = k.startsWith('$') ? k.slice(1) : k;
        areaVars[clean] = evalNumExpr(rawExpr, areaVars);
      }
      ctx.vars = areaVars;
      ctx.palettes = { ...prevPalettes, ...areaBp.palettes };
      ctx.components = { ...prevComponents, ...areaBp.components };

      try {
        for (let apIdx = 0; apIdx < areaBp.passes.length; apIdx++) {
          const areaPass = areaBp.passes[apIdx];
          const passSeed = (((aIdx + 1) * 131 + apIdx + 1) * 0x9e3779b9) >>> 0;
          executeInZoneOp(
            grid,
            {
              op: 'in_zone',
              zone: areaBp.zone || areaKey,
              ops: areaPass.ops,
              clip: areaBp.clip,
              protectShell: areaBp.protectShell,
              protectOpenings: areaBp.protectOpenings,
            },
            ctx,
            passSeed,
            executeOpList
          );

          if (includeSnapshots) {
            const snap = grid.clone();
            resolveAutoStates(snap, ctx.explicitLocks, registry);
            passSnapshots.push({
              id: `${areaKey}:${areaPass.id}`,
              description: areaPass.description,
              grid: snap,
            });
          }
        }
      } finally {
        ctx.vars = prevVars;
        ctx.palettes = prevPalettes;
        ctx.components = prevComponents;
      }
    }
  }

  onProgress?.({
    phase: 'autostate',
    percent: 78,
    label: 'Connecting stairs, walls, fences & rails...',
  });
  await yieldBrowserSlice();
  resolveAutoStates(grid, ctx.explicitLocks, registry);

  // Apply top-level world-space blockEntities & containers
  const topBlockEntities = [
    ...(blueprint.blockEntities ?? []),
    ...(blueprint.containers ?? []),
  ];
  for (const be of topBlockEntities) {
    const pos = resolveVec3Expr(be.pos, resolvedVars);
    if (!grid.inBounds(pos[0], pos[1], pos[2])) continue;
    const st = grid.get(pos[0], pos[1], pos[2]);
    const prev = grid.getTileEntity(pos[0], pos[1], pos[2]);
    grid.setTileEntity(pos, {
      id: prev?.id ?? canonicalBlockEntityId(st.name),
      signLines: be.signLines ? [...be.signLines, '', '', '', ''].slice(0, 4) : prev?.signLines,
      items: be.items ? normalizeItemStacks(be.items) : prev?.items,
      spawnerMob: be.spawnerMob ?? prev?.spawnerMob,
      disabledSlots: be.crafterDisabledSlots ? [...be.crafterDisabledSlots] : prev?.disabledSlots,
      lecternPage: be.lecternPage ?? prev?.lecternPage,
      jukeboxRecord: be.jukeboxRecord ?? prev?.jukeboxRecord,
      outputSignal: be.comparatorSignal ?? prev?.outputSignal,
      extraNbt: prev?.extraNbt,
    });
  }

  let resolvedSimulation: ResolvedSimulationConfig | undefined;
  if (blueprint.simulation) {
    const sim = blueprint.simulation;
    resolvedSimulation = {
      enabled: sim.enabled,
      autoStart: sim.autoStart,
      tickRate: sim.tickRate,
      randomTickSpeed: sim.randomTickSpeed,
      mobGriefing: sim.mobGriefing,
      dayTime: sim.dayTime,
      dimension: sim.dimension,
      maxEntities: sim.maxEntities,
      spawners: sim.spawners.map((sp) => ({
        ...sp,
        pos: sp.pos ? resolveVec3Expr(sp.pos, resolvedVars) : undefined,
        from: sp.from ? resolveVec3Expr(sp.from, resolvedVars) : undefined,
        to: sp.to ? resolveVec3Expr(sp.to, resolvedVars) : undefined,
      })),
      entities: sim.entities.map((ent) => ({
        ...ent,
        pos: [
          evalNumExpr(ent.pos[0], resolvedVars),
          evalNumExpr(ent.pos[1], resolvedVars),
          evalNumExpr(ent.pos[2], resolvedVars),
        ] as [number, number, number],
        items: ent.items ? normalizeItemStacks(ent.items, 27) : undefined,
      })),
      triggers: sim.triggers.map((tr) => ({
        ...tr,
        pos: tr.pos ? resolveVec3Expr(tr.pos, resolvedVars) : undefined,
        items: tr.items ? normalizeItemStacks(tr.items, 27) : undefined,
      })),
    };
  }

  const issues: LintIssue[] = [...ctx.warnings];
  if (extraLinter) {
    onProgress?.({
      phase: 'linting',
      percent: 88,
      label: 'Running physics & redstone checks...',
    });
    await yieldBrowserSlice();
    issues.push(...extraLinter(grid, registry, blueprint, resolvedZones));
  }

  onProgress?.({
    phase: 'done',
    percent: 96,
    label: 'Computing materials & preparing 3D chunks...',
  });
  await yieldBrowserSlice();

  const materials = grid.computeBillOfMaterials();
  const stats: BuildStats = {
    size: [grid.size[0], grid.size[1], grid.size[2]],
    volume: grid.volume,
    nonAirBlocks: grid.countNonAir(),
    uniqueStates: grid.palette.length,
    tileEntitiesCount: grid.tileEntities.size,
    errorCount: issues.filter((i) => i.severity === 'error').length,
    warningCount: issues.filter((i) => i.severity === 'warning').length,
    materials,
  };

  return {
    blueprint,
    grid,
    passSnapshots,
    zones: resolvedZones,
    ...(resolvedSimulation ? { simulation: resolvedSimulation } : {}),
    issues,
    stats,
  };
}
