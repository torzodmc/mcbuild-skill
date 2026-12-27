import type { z } from 'zod';
import type {
  BuildOp,
  ComponentDef,
  LayersOpSchema,
  ResolvedOp,
} from '../schema.ts';
import type {
  HorizontalDir,
  MirrorAxis,
  Rotation,
  Vec3,
  VoxelVolume,
} from '../types.ts';
import {
  transformBlockState,
  transformCoord,
} from '../registry/transform.ts';
import { AIR_STATE } from '../voxel-grid.ts';
import type { CompileContext } from './compile-context.ts';

type LayersOp = ResolvedOp<z.infer<typeof LayersOpSchema>>;

export function computeLayersSize(layers: ReadonlyArray<ReadonlyArray<string>>): Vec3 {
  const sy = Math.max(1, layers.length);
  let sz = 1;
  let sx = 1;
  for (let y = 0; y < layers.length; y++) {
    const slice = layers[y];
    if (slice.length > sz) sz = slice.length;
    for (let z = 0; z < slice.length; z++) {
      if (slice[z].length > sx) sx = slice[z].length;
    }
  }
  return [sx, sy, sz];
}

export interface ResolvedComponentDef {
  size: Vec3;
  ops: BuildOp[];
  front: HorizontalDir;
}

export function resolveComponentDefinition(comp: ComponentDef): ResolvedComponentDef {
  const front: HorizontalDir = comp.front ?? 'south';
  if (comp.layers && comp.key) {
    const size = comp.size ?? computeLayersSize(comp.layers);
    const layerOp: BuildOp = {
      op: 'layers',
      at: [0, 0, 0],
      key: comp.key,
      layers: comp.layers,
      rotate: 0,
      mirror: 'none',
    };
    const ops: BuildOp[] = comp.ops ? [layerOp, ...comp.ops] : [layerOp];
    return { size, ops, front };
  }
  return {
    size: comp.size ?? [1, 1, 1],
    ops: comp.ops ?? [],
    front,
  };
}

/**
 * Draws a custom 3D structure from bottom-to-top ASCII layer slices:
 *   layers[dy][dz][dx]
 *   '.' or ' ' = skip (keep existing block)
 *   '_'        = explicit air carve
 *   other char = lookup in `key` (supports $palettes, weighted mixes, blockstates)
 */
export function executeLayersOp(
  grid: VoxelVolume,
  op: LayersOp,
  ctx: CompileContext,
  seed: number
): void {
  const size = computeLayersSize(op.layers);
  const rot: Rotation = op.rotate ?? 0;
  const mir: MirrorAxis = op.mirror ?? 'none';

  for (let dy = 0; dy < op.layers.length; dy++) {
    const slice = op.layers[dy];
    for (let dz = 0; dz < slice.length; dz++) {
      const row = slice[dz];
      for (let dx = 0; dx < row.length; dx++) {
        const ch = row[dx];
        if (ch === '.' || ch === ' ') continue;

        const [tx, ty, tz] = transformCoord([dx, dy, dz], size, rot, mir);
        const wx = op.at[0] + tx;
        const wy = op.at[1] + ty;
        const wz = op.at[2] + tz;

        if (ch === '_') {
          ctx.placeState(grid, wx, wy, wz, AIR_STATE, op.mask, undefined, 'layers');
          continue;
        }

        const spec = op.key[ch];
        if (!spec) {
          throw new Error(
            `Unknown symbol "${ch}" in layers op at (layer ${dy}, row ${dz}, col ${dx}). Defined keys: [${Object.keys(op.key).join(', ')}]`
          );
        }

        const parsed = ctx.resolveBlockSpec(spec, seed, wx, wy, wz);
        const transformed = transformBlockState(parsed.state, rot, mir);
        ctx.placeState(grid, wx, wy, wz, transformed, op.mask, parsed.explicitKeys, 'layers');
      }
    }
  }
}
