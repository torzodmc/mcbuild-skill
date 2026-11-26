import type { BuildStats, LintIssue, RawBlocksJson } from '../types.ts';
import type { BuildBlueprint, BuildOp } from '../schema.ts';
import { BlockRegistry } from '../registry/block-registry.ts';
import { VoxelGrid } from '../voxel-grid.ts';
import { CompileContext } from './compile-context.ts';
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
  executeDoorOp,
  executeDoubleChestOp,
  executeGableRoofOp,
  executeHipRoofOp,
  executeSpiralStairsOp,
  executeStairsRunOp,
} from './ops-architecture.ts';
import {
  executeContainerOp,
  executeHopperChainOp,
  executeRedstoneComponentOp,
  executeSignOp,
  executeWaterStreamOp,
} from './ops-redstone.ts';
import {
  executeMirrorOp,
  executePlaceOp,
  executePolarRepeatOp,
  executeRepeatOp,
  executeReplaceOp,
  executeScatterOp,
} from './ops-composition.ts';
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
  issues: LintIssue[];
  stats: BuildStats;
}

function executeSingleOp(
  grid: VoxelGrid,
  op: BuildOp,
  ctx: CompileContext,
  seed: number
): void {
  switch (op.op) {
    case 'set':
      executeSetOp(grid, op, ctx, seed);
      break;
    case 'points':
      executePointsOp(grid, op, ctx, seed);
      break;
    case 'box':
      executeBoxOp(grid, op, ctx, seed);
      break;
    case 'plane':
      executePlaneOp(grid, op, ctx, seed);
      break;
    case 'line':
      executeLineOp(grid, op, ctx, seed);
      break;
    case 'cylinder':
      executeCylinderOp(grid, op, ctx, seed);
      break;
    case 'sphere':
    case 'dome':
      executeSphereOrDomeOp(grid, op, ctx, seed);
      break;
    case 'cone':
    case 'pyramid':
      executeConeOrPyramidOp(grid, op, ctx, seed);
      break;
    case 'bezier_tube':
      executeBezierTubeOp(grid, op, ctx, seed);
      break;
    case 'gable_roof':
      executeGableRoofOp(grid, op, ctx, seed);
      break;
    case 'hip_roof':
      executeHipRoofOp(grid, op, ctx, seed);
      break;
    case 'arch':
      executeArchOp(grid, op, ctx, seed);
      break;
    case 'stairs_run':
      executeStairsRunOp(grid, op, ctx, seed);
      break;
    case 'spiral_stairs':
      executeSpiralStairsOp(grid, op, ctx, seed);
      break;
    case 'door':
      executeDoorOp(grid, op, ctx, seed);
      break;
    case 'bed':
      executeBedOp(grid, op, ctx, seed);
      break;
    case 'double_chest':
      executeDoubleChestOp(grid, op, ctx, seed);
      break;
    case 'sign':
      executeSignOp(grid, op, ctx, seed);
      break;
    case 'container':
      executeContainerOp(grid, op, ctx, seed);
      break;
    case 'redstone_component':
      executeRedstoneComponentOp(grid, op, ctx, seed);
      break;
    case 'hopper_chain':
      executeHopperChainOp(grid, op, ctx, seed);
      break;
    case 'water_stream':
      executeWaterStreamOp(grid, op, ctx, seed);
      break;
    case 'place':
      executePlaceOp(grid, op, ctx, seed, executeOpList);
      break;
    case 'repeat':
      executeRepeatOp(grid, op, ctx, seed, executeOpList);
      break;
    case 'polar_repeat':
      executePolarRepeatOp(grid, op, ctx, seed, executeOpList);
      break;
    case 'mirror':
      executeMirrorOp(grid, op, ctx);
      break;
    case 'replace':
      executeReplaceOp(grid, op, ctx, seed);
      break;
    case 'scatter':
      executeScatterOp(grid, op, ctx, seed);
      break;
  }
}

export function executeOpList(
  grid: VoxelGrid,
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

export type ExternalLinterFn = (grid: VoxelGrid, registry: BlockRegistry) => LintIssue[];

export function compileBlueprint(
  blueprint: BuildBlueprint,
  registryOrJson: BlockRegistry | RawBlocksJson,
  extraLinter?: ExternalLinterFn
): CompiledBuild {
  const registry =
    registryOrJson instanceof BlockRegistry
      ? registryOrJson
      : new BlockRegistry(registryOrJson);

  const grid = new VoxelGrid(blueprint.meta.size);
  const ctx = new CompileContext(registry, blueprint.palettes, blueprint.components);
  const passSnapshots: CompiledPassSnapshot[] = [];

  for (let pIdx = 0; pIdx < blueprint.passes.length; pIdx++) {
    const pass = blueprint.passes[pIdx];
    const passSeed = ((pIdx + 1) * 0x9e3779b9) >>> 0;
    executeOpList(grid, pass.ops, ctx, passSeed);

    const snap = grid.clone();
    resolveAutoStates(snap, ctx.explicitLocks, registry);
    passSnapshots.push({
      id: pass.id,
      description: pass.description,
      grid: snap,
    });
  }

  resolveAutoStates(grid, ctx.explicitLocks, registry);

  const issues: LintIssue[] = [...ctx.warnings];
  if (extraLinter) {
    issues.push(...extraLinter(grid, registry));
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
    issues,
    stats,
  };
}
