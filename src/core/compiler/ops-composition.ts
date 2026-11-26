import type { z } from 'zod';
import type {
  BuildOp,
  MirrorOpSchema,
  PlaceOpSchema,
  PolarRepeatOpSchema,
  RepeatOp,
  ReplaceOpSchema,
  ScatterOpSchema,
} from '../schema.ts';
import type { MirrorAxis, Rotation, Vec3 } from '../types.ts';
import {
  transformBlockState,
  transformCoord,
  transformSize,
} from '../registry/transform.ts';
import { spatialFloat } from '../rng.ts';
import { VoxelGrid } from '../voxel-grid.ts';
import { CompileContext, normalizeBoxBounds } from './compile-context.ts';

type PlaceOp = z.infer<typeof PlaceOpSchema>;
type PolarRepeatOp = z.infer<typeof PolarRepeatOpSchema>;
type MirrorOp = z.infer<typeof MirrorOpSchema>;
type ReplaceOp = z.infer<typeof ReplaceOpSchema>;
type ScatterOp = z.infer<typeof ScatterOpSchema>;

export type OpRunnerFn = (
  grid: VoxelGrid,
  ops: BuildOp[],
  ctx: CompileContext,
  baseSeed: number
) => void;

function shiftVec(v: Vec3, off: Vec3): Vec3 {
  return [v[0] + off[0], v[1] + off[1], v[2] + off[2]];
}

export function offsetBuildOp(op: BuildOp, off: Vec3): BuildOp {
  if (off[0] === 0 && off[1] === 0 && off[2] === 0) return op;
  switch (op.op) {
    case 'set':
    case 'door':
    case 'sign':
    case 'container':
    case 'redstone_component':
      return { ...op, pos: shiftVec(op.pos, off) };
    case 'points':
      return {
        ...op,
        entries: op.entries.map(([x, y, z, b]) => [x + off[0], y + off[1], z + off[2], b]),
      };
    case 'box':
    case 'plane':
    case 'line':
    case 'gable_roof':
    case 'hip_roof':
    case 'arch':
    case 'replace':
    case 'scatter':
      return { ...op, from: shiftVec(op.from, off), to: shiftVec(op.to, off) };
    case 'cylinder':
    case 'sphere':
    case 'dome':
    case 'spiral_stairs':
    case 'polar_repeat':
      return { ...op, center: shiftVec(op.center, off) };
    case 'cone':
    case 'pyramid':
      return { ...op, baseCenter: shiftVec(op.baseCenter, off) };
    case 'bezier_tube':
      return { ...op, points: op.points.map((p) => shiftVec(p, off)) };
    case 'stairs_run':
      return { ...op, from: shiftVec(op.from, off) };
    case 'bed':
      return { ...op, footPos: shiftVec(op.footPos, off) };
    case 'double_chest':
      return { ...op, leftPos: shiftVec(op.leftPos, off) };
    case 'hopper_chain':
      return {
        ...op,
        path: op.path.map((p) => shiftVec(p, off)),
        into: shiftVec(op.into, off),
      };
    case 'water_stream':
      return { ...op, source: shiftVec(op.source, off) };
    case 'place':
      return { ...op, at: shiftVec(op.at, off) };
    case 'repeat':
      return {
        ...op,
        at: op.at ? shiftVec(op.at, off) : undefined,
        template: op.template ? offsetBuildOp(op.template, off) : undefined,
        ops: op.ops ? op.ops.map((sub) => offsetBuildOp(sub, off)) : undefined,
      };
    case 'mirror':
      return {
        ...op,
        box: {
          from: shiftVec(op.box.from, off),
          to: shiftVec(op.box.to, off),
        },
        planeCoord: op.planeCoord + (op.axis === 'x' ? off[0] : off[2]),
      };
  }
}

export function executePlaceOp(
  grid: VoxelGrid,
  op: PlaceOp,
  ctx: CompileContext,
  seed: number,
  runOps: OpRunnerFn
): void {
  const comp = ctx.components[op.component];
  if (!comp) {
    throw new Error(
      `Unknown component "${op.component}". Defined components: [${Object.keys(ctx.components).join(', ')}]`
    );
  }

  const subGrid = new VoxelGrid(comp.size);
  const subCtx = new CompileContext(ctx.registry, ctx.palettes, ctx.components);
  runOps(subGrid, comp.ops, subCtx, seed);

  // Merge any warnings produced inside component offset into world coords
  for (const w of subCtx.warnings) {
    const transformed = transformCoord(w.pos, comp.size, op.rotate, op.mirror);
    ctx.warnings.push({
      ...w,
      pos: [transformed[0] + op.at[0], transformed[1] + op.at[1], transformed[2] + op.at[2]],
    });
  }

  const rot: Rotation = op.rotate ?? 0;
  const mir: MirrorAxis = op.mirror ?? 'none';

  subGrid.forEachNonAir((lx, ly, lz, state, subIdx) => {
    const [tx, ty, tz] = transformCoord([lx, ly, lz], comp.size, rot, mir);
    const wx = op.at[0] + tx;
    const wy = op.at[1] + ty;
    const wz = op.at[2] + tz;
    const transformedState = transformBlockState(state, rot, mir);
    const locks = subCtx.explicitLocks.get(subIdx);
    const placed = ctx.placeState(
      grid,
      wx,
      wy,
      wz,
      transformedState,
      op.mask,
      locks,
      `place(${op.component})`
    );
    if (placed) {
      const te = subGrid.getTileEntity(lx, ly, lz);
      if (te) {
        grid.setTileEntity([wx, wy, wz], {
          ...te,
          signLines: te.signLines ? [...te.signLines] : undefined,
          items: te.items ? te.items.map((it) => ({ ...it })) : undefined,
        });
      }
    }
  });
}

export function executeRepeatOp(
  grid: VoxelGrid,
  op: RepeatOp,
  ctx: CompileContext,
  seed: number,
  runOps: OpRunnerFn
): void {
  const [nx, ny, nz] = op.count;
  const [dx, dy, dz] = op.step;

  for (let iy = 0; iy < ny; iy++) {
    for (let iz = 0; iz < nz; iz++) {
      for (let ix = 0; ix < nx; ix++) {
        const offset: Vec3 = [ix * dx, iy * dy, iz * dz];
        const iterSeed = seed ^ ((ix * 73856093) ^ (iy * 19349663) ^ (iz * 83492791));

        if (op.component) {
          const baseAt = op.at ?? [0, 0, 0];
          executePlaceOp(
            grid,
            {
              op: 'place',
              component: op.component,
              at: shiftVec(baseAt, offset),
              rotate: op.rotate ?? 0,
              mirror: op.mirror ?? 'none',
              mask: op.mask,
              seed: iterSeed,
            },
            ctx,
            iterSeed,
            runOps
          );
        }
        if (op.template) {
          runOps(grid, [offsetBuildOp(op.template, offset)], ctx, iterSeed);
        }
        if (op.ops && op.ops.length > 0) {
          runOps(
            grid,
            op.ops.map((sub) => offsetBuildOp(sub, offset)),
            ctx,
            iterSeed
          );
        }
      }
    }
  }
}

export function executePolarRepeatOp(
  grid: VoxelGrid,
  op: PolarRepeatOp,
  ctx: CompileContext,
  seed: number,
  runOps: OpRunnerFn
): void {
  const comp = ctx.components[op.component];
  if (!comp) {
    throw new Error(
      `Unknown component "${op.component}" in polar_repeat. Defined: [${Object.keys(ctx.components).join(', ')}]`
    );
  }
  const [cx, cy, cz] = op.center;
  const count = op.count ?? 4;
  const baseRot = op.baseRotate ?? 0;

  const entries: { dx: number; dz: number; rot: Rotation }[] = [
    { dx: 0, dz: -op.radius, rot: ((0 + baseRot) % 360) as Rotation },
    { dx: op.radius, dz: 0, rot: ((90 + baseRot) % 360) as Rotation },
    { dx: 0, dz: op.radius, rot: ((180 + baseRot) % 360) as Rotation },
    { dx: -op.radius, dz: 0, rot: ((270 + baseRot) % 360) as Rotation },
  ];

  if (count === 8) {
    const diag = Math.round(op.radius * Math.SQRT1_2);
    entries.push(
      { dx: diag, dz: -diag, rot: ((0 + baseRot) % 360) as Rotation },
      { dx: diag, dz: diag, rot: ((90 + baseRot) % 360) as Rotation },
      { dx: -diag, dz: diag, rot: ((180 + baseRot) % 360) as Rotation },
      { dx: -diag, dz: -diag, rot: ((270 + baseRot) % 360) as Rotation }
    );
  }

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const [rsx, , rsz] = transformSize(comp.size, e.rot);
    const at: Vec3 = [
      cx + e.dx - Math.floor(rsx / 2),
      cy,
      cz + e.dz - Math.floor(rsz / 2),
    ];
    executePlaceOp(
      grid,
      {
        op: 'place',
        component: op.component,
        at,
        rotate: e.rot,
        mirror: 'none',
        mask: op.mask,
        seed: seed + i * 997,
      },
      ctx,
      seed + i * 997,
      runOps
    );
  }
}

export function executeMirrorOp(
  grid: VoxelGrid,
  op: MirrorOp,
  ctx: CompileContext
): void {
  const { minX, maxX, minY, maxY, minZ, maxZ } = normalizeBoxBounds(op.box.from, op.box.to);

  // Snapshot source voxels so mirroring overlapping regions never feeds back on itself
  const snapshot: {
    pos: Vec3;
    state: ReturnType<VoxelGrid['get']>;
    locks?: Set<string>;
    te?: ReturnType<VoxelGrid['getTileEntity']>;
  }[] = [];

  for (let y = minY; y <= maxY; y++) {
    for (let z = minZ; z <= maxZ; z++) {
      for (let x = minX; x <= maxX; x++) {
        if (!grid.inBounds(x, y, z) || grid.isAir(x, y, z)) continue;
        const idx = grid.index(x, y, z);
        snapshot.push({
          pos: [x, y, z],
          state: grid.get(x, y, z),
          locks: ctx.explicitLocks.get(idx),
          te: grid.getTileEntity(x, y, z),
        });
      }
    }
  }

  for (const item of snapshot) {
    const [sx, sy, sz] = item.pos;
    const tx = op.axis === 'x' ? 2 * op.planeCoord - sx : sx;
    const tz = op.axis === 'z' ? 2 * op.planeCoord - sz : sz;
    const mirroredState = transformBlockState(item.state, 0, op.axis);
    const placed = ctx.placeState(
      grid,
      tx,
      sy,
      tz,
      mirroredState,
      op.mask,
      item.locks,
      'mirror'
    );
    if (placed && item.te) {
      grid.setTileEntity([tx, sy, tz], {
        ...item.te,
        signLines: item.te.signLines ? [...item.te.signLines] : undefined,
        items: item.te.items ? item.te.items.map((it) => ({ ...it })) : undefined,
      });
    }
  }
}

function normalizeTargetSet(target: string | string[]): Set<string> {
  const arr = Array.isArray(target) ? target : [target];
  const out = new Set<string>();
  for (const raw of arr) {
    const t = raw.trim().toLowerCase();
    out.add(t.startsWith('minecraft:') ? t : `minecraft:${t}`);
  }
  return out;
}

export function executeReplaceOp(
  grid: VoxelGrid,
  op: ReplaceOp,
  ctx: CompileContext,
  seed: number
): void {
  const { minX, maxX, minY, maxY, minZ, maxZ } = normalizeBoxBounds(op.from, op.to);
  const targets = normalizeTargetSet(op.target);
  const chance = op.chance ?? 1;

  for (let y = minY; y <= maxY; y++) {
    for (let z = minZ; z <= maxZ; z++) {
      for (let x = minX; x <= maxX; x++) {
        if (!grid.inBounds(x, y, z)) continue;
        const curName = grid.getName(x, y, z);
        if (!targets.has(curName)) continue;
        if (chance < 1 && spatialFloat(seed, x, y, z) > chance) continue;
        ctx.placeSpec(grid, x, y, z, op.with, seed, op.mask, undefined, undefined, 'replace');
      }
    }
  }
}

export function executeScatterOp(
  grid: VoxelGrid,
  op: ScatterOp,
  ctx: CompileContext,
  seed: number
): void {
  const { minX, maxX, minY, maxY, minZ, maxZ } = normalizeBoxBounds(op.from, op.to);
  const supportTargets = normalizeTargetSet(op.onTopOf);
  const density = op.density ?? 0.25;

  for (let y = minY; y <= maxY; y++) {
    for (let z = minZ; z <= maxZ; z++) {
      for (let x = minX; x <= maxX; x++) {
        if (!grid.inBounds(x, y, z) || y <= 0) continue;
        if (!grid.isAir(x, y, z)) continue;
        const belowName = grid.getName(x, y - 1, z);
        if (!supportTargets.has(belowName)) continue;
        if (spatialFloat(seed ^ 0x9e3779b9, x, y, z) > density) continue;
        ctx.placeSpec(grid, x, y, z, op.block, seed, op.mask, undefined, undefined, 'scatter');
      }
    }
  }
}
