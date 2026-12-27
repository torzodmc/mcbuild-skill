import type { z } from 'zod';
import { evalIntExpr, resolveVec3Expr, type NumExpr, type Vec3Expr } from '../expr.ts';
import type {
  BuildOp,
  ClearanceOpSchema,
  InZoneOp,
  MirrorOpSchema,
  PlaceOpSchema,
  PolarRepeatOpSchema,
  RepeatOp,
  ReplaceOpSchema,
  ResolvedOp,
  ScatterOpSchema,
} from '../schema.ts';
import type { MirrorAxis, Rotation, Vec3, VoxelVolume } from '../types.ts';
import {
  dirOffset,
  oppositeDir,
  transformBlockState,
  transformCoord,
  transformSize,
} from '../registry/transform.ts';
import { spatialFloat } from '../rng.ts';
import { AIR_STATE, VoxelGrid } from '../voxel-grid.ts';
import { CompileContext, normalizeBoxBounds } from './compile-context.ts';
import { resolveComponentDefinition } from './ops-interior.ts';

type PlaceOp = ResolvedOp<z.infer<typeof PlaceOpSchema>>;
type PolarRepeatOp = ResolvedOp<z.infer<typeof PolarRepeatOpSchema>>;
type MirrorOp = ResolvedOp<z.infer<typeof MirrorOpSchema>>;
type ReplaceOp = ResolvedOp<z.infer<typeof ReplaceOpSchema>>;
type ScatterOp = ResolvedOp<z.infer<typeof ScatterOpSchema>>;
type ClearanceOp = ResolvedOp<z.infer<typeof ClearanceOpSchema>>;

export type OpRunnerFn = (
  grid: VoxelVolume,
  ops: BuildOp[],
  ctx: CompileContext,
  baseSeed: number
) => void;

function shiftNumExpr(val: NumExpr, delta: number): NumExpr {
  if (delta === 0) return val;
  if (typeof val === 'number') return val + delta;
  return `(${val}) + (${delta})`;
}

function shiftVecExpr(v: Vec3Expr, off: Vec3): Vec3Expr {
  return [
    shiftNumExpr(v[0], off[0]),
    shiftNumExpr(v[1], off[1]),
    shiftNumExpr(v[2], off[2]),
  ];
}

export function offsetBuildOp(op: BuildOp, off: Vec3): BuildOp {
  if (off[0] === 0 && off[1] === 0 && off[2] === 0) return op;
  switch (op.op) {
    case 'set':
    case 'door':
    case 'sign':
    case 'container':
    case 'redstone_component':
      return { ...op, pos: shiftVecExpr(op.pos, off) };
    case 'points':
      return {
        ...op,
        entries: op.entries.map(([x, y, z, b]) => [
          shiftNumExpr(x, off[0]),
          shiftNumExpr(y, off[1]),
          shiftNumExpr(z, off[2]),
          b,
        ]),
      };
    case 'box':
    case 'plane':
    case 'line':
    case 'gable_roof':
    case 'hip_roof':
    case 'arch':
    case 'replace':
    case 'scatter':
    case 'clearance':
      return { ...op, from: shiftVecExpr(op.from, off), to: shiftVecExpr(op.to, off) };
    case 'compound_roof':
      return {
        ...op,
        sections: op.sections.map((sec) => ({
          ...sec,
          from: shiftVecExpr(sec.from, off),
          to: shiftVecExpr(sec.to, off),
        })),
      };
    case 'cylinder':
    case 'sphere':
    case 'dome':
    case 'spiral_stairs':
    case 'polar_repeat':
      return { ...op, center: shiftVecExpr(op.center, off) };
    case 'cone':
    case 'pyramid':
      return { ...op, baseCenter: shiftVecExpr(op.baseCenter, off) };
    case 'bezier_tube':
      return { ...op, points: op.points.map((p) => shiftVecExpr(p, off)) };
    case 'stairs_run':
      return { ...op, from: shiftVecExpr(op.from, off) };
    case 'bed':
      return { ...op, footPos: shiftVecExpr(op.footPos, off) };
    case 'double_chest':
      return { ...op, leftPos: shiftVecExpr(op.leftPos, off) };
    case 'hopper_chain':
      return {
        ...op,
        path: op.path.map((p) => shiftVecExpr(p, off)),
        into: shiftVecExpr(op.into, off),
      };
    case 'rail_track':
      return {
        ...op,
        path: op.path.map((p) => shiftVecExpr(p, off)),
      };
    case 'water_stream':
      return { ...op, source: shiftVecExpr(op.source, off) };
    case 'place':
    case 'layers':
      return { ...op, at: shiftVecExpr(op.at, off) };
    case 'place_in_zone':
    case 'room_trim':
      return op;
    case 'repeat':
      return {
        ...op,
        at: op.at ? shiftVecExpr(op.at, off) : undefined,
        template: op.template ? offsetBuildOp(op.template, off) : undefined,
        ops: op.ops ? op.ops.map((sub) => offsetBuildOp(sub, off)) : undefined,
      };
    case 'in_zone':
      return {
        ...op,
        ops: op.ops.map((sub) => offsetBuildOp(sub, off)),
      };
    case 'mirror':
      return {
        ...op,
        box: {
          from: shiftVecExpr(op.box.from, off),
          to: shiftVecExpr(op.box.to, off),
        },
        planeCoord: shiftNumExpr(op.planeCoord, op.axis === 'x' ? off[0] : off[2]),
      };
  }
}

export function executePlaceOp(
  grid: VoxelVolume,
  op: PlaceOp,
  ctx: CompileContext,
  seed: number,
  runOps: OpRunnerFn
): void {
  const compDef = ctx.components[op.component];
  if (!compDef) {
    throw new Error(
      `Unknown component "${op.component}". Defined components: [${Object.keys(ctx.components).join(', ')}]`
    );
  }
  const comp = resolveComponentDefinition(compDef);

  const subGrid = new VoxelGrid(comp.size);
  // Component internal coords are local to [0..comp.size-1], inheriting global vars (no parent zone origin offset!)
  const subCtx = new CompileContext(
    ctx.registry,
    ctx.palettes,
    ctx.components,
    ctx.vars,
    ctx.resolvedZones
  );
  runOps(subGrid, comp.ops, subCtx, seed);

  for (const w of subCtx.warnings) {
    const transformed = transformCoord(w.pos, comp.size, op.rotate, op.mirror);
    ctx.warnings.push({
      ...w,
      pos: [transformed[0] + op.at[0], transformed[1] + op.at[1], transformed[2] + op.at[2]],
    });
  }

  const rot: Rotation = op.rotate ?? 0;
  const mir: MirrorAxis = op.mirror ?? 'none';

  // Propagate protectedAir reservations inside component to world coordinates
  for (const [subIdx, guard] of subCtx.protectedAir.entries()) {
    const [lx, ly, lz] = subGrid.coordsFromIndex(subIdx);
    const [tx, ty, tz] = transformCoord([lx, ly, lz], comp.size, rot, mir);
    ctx.registerClearance(grid, op.at[0] + tx, op.at[1] + ty, op.at[2] + tz, guard.label, guard.enforce);
  }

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
          disabledSlots: te.disabledSlots ? [...te.disabledSlots] : undefined,
          extraNbt: te.extraNbt ? structuredClone(te.extraNbt) : undefined,
        });
      }
    }
  });
}

export function executeRepeatOp(
  grid: VoxelVolume,
  op: RepeatOp,
  ctx: CompileContext,
  seed: number,
  runOps: OpRunnerFn
): void {
  const [nx, ny, nz] = resolveVec3Expr(op.count, ctx.vars);
  const [dx, dy, dz] = resolveVec3Expr(op.step, ctx.vars);

  for (let iy = 0; iy < ny; iy++) {
    for (let iz = 0; iz < nz; iz++) {
      for (let ix = 0; ix < nx; ix++) {
        const offset: Vec3 = [ix * dx, iy * dy, iz * dz];
        const iterSeed = seed ^ ((ix * 73856093) ^ (iy * 19349663) ^ (iz * 83492791));

        if (op.component) {
          const baseAt = op.at ? resolveVec3Expr(op.at, ctx.vars, ctx.originOffset) : [...ctx.originOffset] as Vec3;
          executePlaceOp(
            grid,
            {
              op: 'place',
              component: op.component,
              at: [baseAt[0] + offset[0], baseAt[1] + offset[1], baseAt[2] + offset[2]],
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

export function executeInZoneOp(
  grid: VoxelVolume,
  op: InZoneOp,
  ctx: CompileContext,
  seed: number,
  runOps: OpRunnerFn
): void {
  const zone = ctx.resolvedZones[op.zone];
  if (!zone) {
    throw new Error(
      `Unknown zone "${op.zone}". Defined zones: [${Object.keys(ctx.resolvedZones).join(', ')}]`
    );
  }
  const prevOffset = ctx.originOffset;
  const prevZoneName = ctx.activeZoneName;
  const prevVars = ctx.vars;
  const prevClip = ctx.activeClip;
  const prevShellLock = ctx.shellLockedIndices;

  const zw = zone.to[0] - zone.from[0] + 1;
  const zh = zone.to[1] - zone.from[1] + 1;
  const zd = zone.to[2] - zone.from[2] + 1;

  ctx.originOffset = [
    prevOffset[0] + zone.from[0],
    prevOffset[1] + zone.from[1],
    prevOffset[2] + zone.from[2],
  ];
  ctx.activeZoneName = op.zone;
  ctx.vars = {
    ...prevVars,
    zw,
    zh,
    zd,
    zcx: Math.floor((zw - 1) / 2),
    zcz: Math.floor((zd - 1) / 2),
  };

  if (op.clip === 'bounds') {
    ctx.activeClip = {
      min: [...zone.from],
      max: [...zone.to],
      zoneName: op.zone,
    };
  } else if (op.clip === 'interior') {
    ctx.activeClip = {
      min: [
        zone.from[0] + (zw >= 3 ? 1 : 0),
        zone.from[1],
        zone.from[2] + (zd >= 3 ? 1 : 0),
      ],
      max: [
        zone.to[0] - (zw >= 3 ? 1 : 0),
        zone.to[1],
        zone.to[2] - (zd >= 3 ? 1 : 0),
      ],
      zoneName: op.zone,
    };
  }

  if (op.protectShell) {
    ctx.shellLockedIndices = prevShellLock ?? ctx.snapshotShellLock(grid);
  }

  const protectOpenings = op.protectOpenings ?? (op.clip !== undefined && op.clip !== 'none');
  if (protectOpenings && zone.openings && zone.openings.length > 0) {
    for (const opening of zone.openings) {
      const [ox, oy, oz] = opening.pos;
      const [fx, , fz] = dirOffset(opening.facing);
      const [bx, , bz] = dirOffset(oppositeDir(opening.facing));
      const maxH = Math.max(2, opening.height);
      const offsets: Array<[number, number]> =
        opening.kind === 'window'
          ? [[bx, bz]]
          : [
              [0, 0],
              [fx, fz],
              [bx, bz],
            ];
      for (const [dx, dz] of offsets) {
        for (let dy = 0; dy < maxH; dy++) {
          ctx.registerClearance(grid, ox + dx, oy + dy, oz + dz, `zone_opening:${opening.id}`, 'block');
        }
      }
    }
  }

  try {
    runOps(grid, op.ops, ctx, seed);
  } finally {
    ctx.originOffset = prevOffset;
    ctx.activeZoneName = prevZoneName;
    ctx.vars = prevVars;
    ctx.activeClip = prevClip;
    ctx.shellLockedIndices = prevShellLock;
  }
}

export function executeClearanceOp(
  grid: VoxelVolume,
  op: ClearanceOp,
  ctx: CompileContext
): void {
  const { minX, maxX, minY, maxY, minZ, maxZ } = normalizeBoxBounds(op.from, op.to);
  for (let y = minY; y <= maxY; y++) {
    for (let z = minZ; z <= maxZ; z++) {
      for (let x = minX; x <= maxX; x++) {
        if (op.carve !== false) {
          grid.set(x, y, z, AIR_STATE);
        }
        ctx.registerClearance(grid, x, y, z, op.label, op.enforce);
      }
    }
  }
}

export function executePolarRepeatOp(
  grid: VoxelVolume,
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
    const resolvedComp = resolveComponentDefinition(comp);
    const [rsx, , rsz] = transformSize(resolvedComp.size, e.rot);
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
  grid: VoxelVolume,
  op: MirrorOp,
  ctx: CompileContext
): void {
  const { minX, maxX, minY, maxY, minZ, maxZ } = normalizeBoxBounds(op.box.from, op.box.to);
  const planeCoord = evalIntExpr(op.planeCoord, ctx.vars);

  const snapshot: {
    pos: Vec3;
    state: ReturnType<VoxelVolume['get']>;
    locks?: Set<string>;
    te?: ReturnType<VoxelVolume['getTileEntity']>;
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
    const tx = op.axis === 'x' ? 2 * planeCoord - sx : sx;
    const tz = op.axis === 'z' ? 2 * planeCoord - sz : sz;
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
        disabledSlots: item.te.disabledSlots ? [...item.te.disabledSlots] : undefined,
        extraNbt: item.te.extraNbt ? structuredClone(item.te.extraNbt) : undefined,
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
  grid: VoxelVolume,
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
  grid: VoxelVolume,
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
