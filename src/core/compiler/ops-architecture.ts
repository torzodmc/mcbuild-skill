import type { z } from 'zod';
import type {
  ArchOpSchema,
  BedOpSchema,
  CompoundRoofOpSchema,
  DoorOpSchema,
  DoubleChestOpSchema,
  GableRoofOpSchema,
  HipRoofOpSchema,
  ResolvedOp,
  SpiralStairsOpSchema,
  StairsRunOpSchema,
} from '../schema.ts';
import type { BlockSpec, HorizontalDir, VoxelVolume } from '../types.ts';
import { dirOffset, oppositeDir, rotateHorizontalDir } from '../registry/transform.ts';
import { AIR_STATE } from '../voxel-grid.ts';
import { type CompileContext, normalizeBoxBounds } from './compile-context.ts';

type GableRoofOp = ResolvedOp<z.infer<typeof GableRoofOpSchema>>;
type HipRoofOp = ResolvedOp<z.infer<typeof HipRoofOpSchema>>;
type CompoundRoofOp = ResolvedOp<z.infer<typeof CompoundRoofOpSchema>>;
type ArchOp = ResolvedOp<z.infer<typeof ArchOpSchema>>;
type StairsRunOp = ResolvedOp<z.infer<typeof StairsRunOpSchema>>;
type SpiralStairsOp = ResolvedOp<z.infer<typeof SpiralStairsOpSchema>>;
type DoorOp = ResolvedOp<z.infer<typeof DoorOpSchema>>;
type BedOp = ResolvedOp<z.infer<typeof BedOpSchema>>;
type DoubleChestOp = ResolvedOp<z.infer<typeof DoubleChestOpSchema>>;

function computeSlopeAndBacking(
  ctx: CompileContext,
  grid: VoxelVolume,
  x: number,
  y: number,
  z: number,
  backingSpec: BlockSpec | undefined,
  seed: number,
  label: string
): void {
  if (!backingSpec) return;
  // Place solid underlay at y - 1 using only_air so end gables/walls/beams remain untouched
  ctx.placeSpec(grid, x, y - 1, z, backingSpec, seed, 'only_air', undefined, undefined, label);
}

export function executeGableRoofOp(
  grid: VoxelVolume,
  op: GableRoofOp,
  ctx: CompileContext,
  seed: number
): void {
  const { minX, maxX, minY, minZ, maxZ } = normalizeBoxBounds(op.from, op.to);
  const overhang = op.overhang ?? 1;
  const pitch = op.pitch ?? 'normal';
  const soffitSpec = op.soffitTrimBlock ?? op.stairsBlock;
  const watertight = op.watertight !== false;
  const openSet = new Set<HorizontalDir>(op.openGables ?? []);
  const backingSpec = op.backingBlock ?? op.gableWallBlock;

  const spanMin = (op.ridgeAxis === 'z' ? minX : minZ) - overhang;
  const spanMax = (op.ridgeAxis === 'z' ? maxX : maxZ) + overhang;
  const alongMin = (op.ridgeAxis === 'z' ? minZ : minX) - overhang;
  const alongMax = (op.ridgeAxis === 'z' ? maxZ : maxX) + overhang;
  const endWallMin = op.ridgeAxis === 'z' ? minZ : minX;
  const endWallMax = op.ridgeAxis === 'z' ? maxZ : maxX;
  const wallMin = op.ridgeAxis === 'z' ? minX : minZ;
  const wallMax = op.ridgeAxis === 'z' ? maxX : maxZ;

  const minAlongDir: HorizontalDir = op.ridgeAxis === 'z' ? 'north' : 'west';
  const maxAlongDir: HorizontalDir = op.ridgeAxis === 'z' ? 'south' : 'east';

  const center = (spanMin + spanMax) / 2;
  const maxDist = Math.floor((spanMax - spanMin) / 2);

  for (let u = alongMin; u <= alongMax; u++) {
    // Skip suppressed overhanging gable ends if joined into another wing via openGables
    if (u < endWallMin && openSet.has(minAlongDir)) continue;
    if (u > endWallMax && openSet.has(maxAlongDir)) continue;

    const isEndMinWall = u === endWallMin && !openSet.has(minAlongDir);
    const isEndMaxWall = u === endWallMax && !openSet.has(maxAlongDir);
    const isEndWall = isEndMinWall || isEndMaxWall;

    for (let s = spanMin; s <= spanMax; s++) {
      const distLeft = s - spanMin;
      const distRight = spanMax - s;
      const dist = Math.min(distLeft, distRight);
      const isLeftSide = s < center;
      const isApex = Math.abs(s - center) < 0.25;
      const insideBuilding = s >= wallMin && s <= wallMax && u >= endWallMin && u <= endWallMax;

      const stairFacing: HorizontalDir =
        op.ridgeAxis === 'z'
          ? isLeftSide
            ? 'east'
            : 'west'
          : isLeftSide
            ? 'south'
            : 'north';

      const placeAtSU = (
        sCoord: number,
        yCoord: number,
        uCoord: number,
        spec: BlockSpec,
        props?: Record<string, string>,
        locks?: string[],
        maskOverride = op.mask
      ) => {
        const wx = op.ridgeAxis === 'z' ? sCoord : uCoord;
        const wz = op.ridgeAxis === 'z' ? uCoord : sCoord;
        ctx.placeSpec(grid, wx, yCoord, wz, spec, seed, maskOverride, props, locks, 'gable_roof');
      };

      let slopeY = minY + dist;
      if (pitch === 'steep') slopeY = minY + dist * 2;
      else if (pitch === 'shallow') slopeY = minY + Math.floor(dist / 2);

      // Gable wall fill underneath roof slopes at building end walls
      if (op.gableWallBlock && isEndWall && s >= wallMin && s <= wallMax) {
        for (let gy = minY; gy <= slopeY - 1; gy++) {
          placeAtSU(s, gy, u, op.gableWallBlock);
        }
      }

      if (isApex && (spanMax - spanMin) % 2 === 0) {
        if (pitch === 'shallow') {
          const isTopHalf = dist % 2 === 1;
          placeAtSU(s, slopeY, u, op.slabBlock, { type: isTopHalf ? 'top' : 'bottom' }, ['type']);
        } else {
          if (op.gableWallBlock) {
            placeAtSU(s, slopeY - 1, u, op.gableWallBlock);
          } else {
            placeAtSU(s, slopeY - 1, u, op.slabBlock, { type: 'double' }, ['type']);
          }
          placeAtSU(s, slopeY, u, op.slabBlock, { type: 'bottom' }, ['type']);
        }
        continue;
      }

      if (pitch === 'shallow') {
        const isTopHalf = dist % 2 === 1;
        placeAtSU(s, slopeY, u, op.slabBlock, { type: isTopHalf ? 'top' : 'bottom' }, ['type']);
        if (watertight && insideBuilding && slopeY - 1 >= minY && backingSpec) {
          placeAtSU(s, slopeY - 1, u, backingSpec, undefined, undefined, 'only_air');
        }
      } else if (pitch === 'steep') {
        if (op.gableWallBlock && dist > 0) {
          placeAtSU(s, slopeY - 1, u, op.gableWallBlock);
        } else if (watertight && insideBuilding && dist > 0 && backingSpec) {
          placeAtSU(s, slopeY - 1, u, backingSpec, undefined, undefined, 'only_air');
        }
        placeAtSU(
          s,
          slopeY,
          u,
          op.stairsBlock,
          { facing: stairFacing, half: 'bottom' },
          ['facing', 'half']
        );
      } else {
        // Normal 1:1 stair roof
        placeAtSU(
          s,
          slopeY,
          u,
          op.stairsBlock,
          { facing: stairFacing, half: 'bottom' },
          ['facing', 'half']
        );
        if (watertight && insideBuilding && dist >= overhang && slopeY - 1 >= minY) {
          const wx = op.ridgeAxis === 'z' ? s : u;
          const wz = op.ridgeAxis === 'z' ? u : s;
          computeSlopeAndBacking(ctx, grid, wx, slopeY, wz, backingSpec, seed, 'gable_roof(backing)');
        }
        if (dist === 0 && overhang > 0 && minY - 1 >= 0) {
          placeAtSU(
            s,
            slopeY - 1,
            u,
            soffitSpec,
            { facing: stairFacing, half: 'top' },
            ['facing', 'half']
          );
        } else if ((u === alongMin || u === alongMax) && dist > 0 && dist <= maxDist) {
          placeAtSU(
            s,
            slopeY - 1,
            u,
            soffitSpec,
            { facing: oppositeDir(stairFacing), half: 'top' },
            ['facing', 'half']
          );
        }
      }
    }
  }
}

export function executeHipRoofOp(
  grid: VoxelVolume,
  op: HipRoofOp,
  ctx: CompileContext,
  seed: number
): void {
  const { minX, maxX, minY, minZ, maxZ } = normalizeBoxBounds(op.from, op.to);
  const overhang = op.overhang ?? 1;
  const watertight = op.watertight !== false;
  const backingSpec = op.backingBlock ?? op.slabBlock;
  const x0 = minX - overhang;
  const x1 = maxX + overhang;
  const z0 = minZ - overhang;
  const z1 = maxZ + overhang;

  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      const dxLeft = x - x0;
      const dxRight = x1 - x;
      const dzNorth = z - z0;
      const dzSouth = z1 - z;
      const distX = Math.min(dxLeft, dxRight);
      const distZ = Math.min(dzNorth, dzSouth);
      const dist = Math.min(distX, distZ);
      const y = minY + dist;
      const insideWalls = x >= minX && x <= maxX && z >= minZ && z <= maxZ;

      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      const isCenterX = Math.abs(x - cx) < 0.25;
      const isCenterZ = Math.abs(z - cz) < 0.25;
      if ((isCenterX && distX <= distZ) || (isCenterZ && distZ <= distX)) {
        if (
          (isCenterX && (x1 - x0) % 2 === 0 && dist === distX) ||
          (isCenterZ && (z1 - z0) % 2 === 0 && dist === distZ)
        ) {
          if (watertight && insideWalls && op.backingBlock) {
            ctx.placeSpec(grid, x, y - 1, z, op.backingBlock, seed, 'only_air', undefined, undefined, 'hip_roof(backing)');
          }
          ctx.placeSpec(grid, x, y, z, op.slabBlock, seed, op.mask, { type: 'bottom' }, ['type'], 'hip_roof');
          continue;
        }
      }

      let facing: HorizontalDir;
      if (distX <= distZ) {
        facing = dxLeft <= dxRight ? 'east' : 'west';
      } else {
        facing = dzNorth <= dzSouth ? 'south' : 'north';
      }
      ctx.placeSpec(
        grid,
        x,
        y,
        z,
        op.stairsBlock,
        seed,
        op.mask,
        { facing, half: 'bottom' },
        ['facing', 'half'],
        'hip_roof'
      );
      if (watertight && insideWalls && dist >= overhang && y - 1 >= minY) {
        if (op.backingBlock) {
          ctx.placeSpec(grid, x, y - 1, z, op.backingBlock, seed, 'only_air', undefined, undefined, 'hip_roof(backing)');
        } else if (backingSpec) {
          ctx.placeSpec(grid, x, y - 1, z, backingSpec, seed, 'only_air', { type: 'double' }, ['type'], 'hip_roof(backing)');
        }
      }
    }
  }
}

interface RoofCandidate {
  y: number;
  kind: 'stair' | 'slab' | 'ridge_slab' | 'steep_stair';
  facing?: HorizontalDir;
  slabType?: 'top' | 'bottom' | 'double';
  isOuterEave: boolean;
  isVergeEdge: boolean;
  insideSectionFootprint: boolean;
  sectionIdx: number;
}

/**
 * Unifies multiple overlapping gable/hip roof wings by computing the pointwise
 * `max_k height_k(x, z)` surface with watertight solid backing, valley infill,
 * and exterior-only gables (eliminates stray interior overhangs and seam holes).
 */
export function executeCompoundRoofOp(
  grid: VoxelVolume,
  op: CompoundRoofOp,
  ctx: CompileContext,
  seed: number
): void {
  const soffitSpec = op.soffitTrimBlock ?? op.stairsBlock;
  const backingSpec = op.backingBlock ?? op.gableWallBlock;

  const sectionsMeta = op.sections.map((sec, idx) => {
    const b = normalizeBoxBounds(sec.from, sec.to);
    const ov = sec.overhang ?? 1;
    const ridgeAxis =
      sec.ridgeAxis ?? (b.maxX - b.minX >= b.maxZ - b.minZ ? 'x' : 'z');
    return {
      idx,
      ...b,
      overhang: ov,
      style: sec.style ?? 'gable',
      pitch: sec.pitch ?? 'normal',
      ridgeAxis,
      openSet: new Set<HorizontalDir>(sec.openGables ?? []),
    };
  });

  const envelope = new Map<string, RoofCandidate>();
  const coordsMap = new Map<string, [number, number]>();

  const isInsideAnyWallFootprint = (x: number, z: number): boolean =>
    sectionsMeta.some((s) => x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ);

  const isInsideOtherWallFootprint = (x: number, z: number, selfIdx: number): boolean =>
    sectionsMeta.some(
      (s) => s.idx !== selfIdx && x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ
    );

  for (const sec of sectionsMeta) {
    const ov = sec.overhang;
    const x0 = sec.minX - ov;
    const x1 = sec.maxX + ov;
    const z0 = sec.minZ - ov;
    const z1 = sec.maxZ + ov;

    if (sec.style === 'hip') {
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      for (let z = z0; z <= z1; z++) {
        for (let x = x0; x <= x1; x++) {
          const dxLeft = x - x0;
          const dxRight = x1 - x;
          const dzNorth = z - z0;
          const dzSouth = z1 - z;
          const distX = Math.min(dxLeft, dxRight);
          const distZ = Math.min(dzNorth, dzSouth);
          const dist = Math.min(distX, distZ);
          const y = sec.minY + dist;
          const isCenterX = Math.abs(x - cx) < 0.25;
          const isCenterZ = Math.abs(z - cz) < 0.25;
          const isRidge =
            ((isCenterX && (x1 - x0) % 2 === 0 && dist === distX) ||
              (isCenterZ && (z1 - z0) % 2 === 0 && dist === distZ)) &&
            ((isCenterX && distX <= distZ) || (isCenterZ && distZ <= distX));

          const facing: HorizontalDir =
            distX <= distZ
              ? dxLeft <= dxRight
                ? 'east'
                : 'west'
              : dzNorth <= dzSouth
                ? 'south'
                : 'north';

          const cand: RoofCandidate = {
            y,
            kind: isRidge ? 'ridge_slab' : 'stair',
            facing,
            slabType: isRidge ? 'bottom' : undefined,
            isOuterEave: dist === 0 && ov > 0,
            isVergeEdge: false,
            insideSectionFootprint: x >= sec.minX && x <= sec.maxX && z >= sec.minZ && z <= sec.maxZ,
            sectionIdx: sec.idx,
          };
          const key = `${x},${z}`;
          coordsMap.set(key, [x, z]);
          const prev = envelope.get(key);
          if (!prev || cand.y > prev.y || (cand.y === prev.y && cand.kind === 'ridge_slab')) {
            envelope.set(key, cand);
          }
        }
      }
    } else {
      const spanMin = (sec.ridgeAxis === 'z' ? sec.minX : sec.minZ) - ov;
      const spanMax = (sec.ridgeAxis === 'z' ? sec.maxX : sec.maxZ) + ov;
      const alongMin = (sec.ridgeAxis === 'z' ? sec.minZ : sec.minX) - ov;
      const alongMax = (sec.ridgeAxis === 'z' ? sec.maxZ : sec.maxX) + ov;
      const endMin = sec.ridgeAxis === 'z' ? sec.minZ : sec.minX;
      const endMax = sec.ridgeAxis === 'z' ? sec.maxZ : sec.maxX;
      const minAlongDir: HorizontalDir = sec.ridgeAxis === 'z' ? 'north' : 'west';
      const maxAlongDir: HorizontalDir = sec.ridgeAxis === 'z' ? 'south' : 'east';
      const center = (spanMin + spanMax) / 2;

      for (let u = alongMin; u <= alongMax; u++) {
        if (u < endMin && sec.openSet.has(minAlongDir)) continue;
        if (u > endMax && sec.openSet.has(maxAlongDir)) continue;

        for (let s = spanMin; s <= spanMax; s++) {
          const wx = sec.ridgeAxis === 'z' ? s : u;
          const wz = sec.ridgeAxis === 'z' ? u : s;
          const distLeft = s - spanMin;
          const distRight = spanMax - s;
          const dist = Math.min(distLeft, distRight);
          const isLeftSide = s < center;
          const isApex = Math.abs(s - center) < 0.25 && (spanMax - spanMin) % 2 === 0;
          const facing: HorizontalDir =
            sec.ridgeAxis === 'z'
              ? isLeftSide
                ? 'east'
                : 'west'
              : isLeftSide
                ? 'south'
                : 'north';

          let slopeY = sec.minY + dist;
          if (sec.pitch === 'steep') slopeY = sec.minY + dist * 2;
          else if (sec.pitch === 'shallow') slopeY = sec.minY + Math.floor(dist / 2);

          const kind: RoofCandidate['kind'] = isApex
            ? 'ridge_slab'
            : sec.pitch === 'shallow'
              ? 'slab'
              : sec.pitch === 'steep'
                ? 'steep_stair'
                : 'stair';

          const cand: RoofCandidate = {
            y: slopeY,
            kind,
            facing,
            slabType:
              kind === 'ridge_slab'
                ? 'bottom'
                : kind === 'slab'
                  ? dist % 2 === 1
                    ? 'top'
                    : 'bottom'
                  : undefined,
            isOuterEave: dist === 0 && ov > 0 && kind === 'stair',
            isVergeEdge: (u === alongMin || u === alongMax) && dist > 0 && kind === 'stair',
            insideSectionFootprint:
              wx >= sec.minX && wx <= sec.maxX && wz >= sec.minZ && wz <= sec.maxZ,
            sectionIdx: sec.idx,
          };
          const key = `${wx},${wz}`;
          coordsMap.set(key, [wx, wz]);
          const prev = envelope.get(key);
          if (
            !prev ||
            cand.y > prev.y ||
            (cand.y === prev.y && cand.insideSectionFootprint && !prev.insideSectionFootprint)
          ) {
            envelope.set(key, cand);
          }
        }
      }
    }
  }

  // 1. Place the max-height roof surface + solid backing + soffit trim
  const dirs4: [number, number][] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  for (const [key, cell] of envelope.entries()) {
    const [x, z] = coordsMap.get(key)!;
    const insideUnion = isInsideAnyWallFootprint(x, z);
    const baseMinY = sectionsMeta[cell.sectionIdx].minY;

    if (cell.kind === 'ridge_slab') {
      if (backingSpec && cell.y - 1 >= baseMinY) {
        ctx.placeSpec(grid, x, cell.y - 1, z, backingSpec, seed, 'only_air', undefined, undefined, 'compound_roof');
      } else if (cell.y - 1 >= baseMinY) {
        ctx.placeSpec(grid, x, cell.y - 1, z, op.slabBlock, seed, 'only_air', { type: 'double' }, ['type'], 'compound_roof');
      }
      ctx.placeSpec(grid, x, cell.y, z, op.slabBlock, seed, op.mask, { type: 'bottom' }, ['type'], 'compound_roof');
    } else if (cell.kind === 'slab') {
      ctx.placeSpec(grid, x, cell.y, z, op.slabBlock, seed, op.mask, { type: cell.slabType ?? 'bottom' }, ['type'], 'compound_roof');
      if (insideUnion && backingSpec && cell.y - 1 >= baseMinY) {
        ctx.placeSpec(grid, x, cell.y - 1, z, backingSpec, seed, 'only_air', undefined, undefined, 'compound_roof');
      }
    } else {
      ctx.placeSpec(
        grid,
        x,
        cell.y,
        z,
        op.stairsBlock,
        seed,
        op.mask,
        { facing: cell.facing ?? 'north', half: 'bottom' },
        ['facing', 'half'],
        'compound_roof'
      );

      // Solid backing inside building envelope & valley step drops
      let minNeighborY = cell.y;
      for (const [dx, dz] of dirs4) {
        const nb = envelope.get(`${x + dx},${z + dz}`);
        if (nb && nb.y < minNeighborY) minNeighborY = nb.y;
      }
      const dropDepth = cell.y - minNeighborY;
      if (dropDepth > 1 || (insideUnion && cell.y > baseMinY)) {
        const fillBottom = dropDepth > 1 ? minNeighborY : cell.y - 1;
        for (let fy = Math.max(baseMinY, fillBottom); fy <= cell.y - 1; fy++) {
          if (backingSpec) {
            ctx.placeSpec(grid, x, fy, z, backingSpec, seed, 'only_air', undefined, undefined, 'compound_roof(backing)');
          } else {
            ctx.placeSpec(grid, x, fy, z, op.slabBlock, seed, 'only_air', { type: 'double' }, ['type'], 'compound_roof(backing)');
          }
        }
      }

      // Exterior eave / verge soffit trim (only outside wall footprint so never protrudes into rooms!)
      if (!insideUnion && cell.isOuterEave && cell.y - 1 >= 0 && cell.facing) {
        ctx.placeSpec(
          grid,
          x,
          cell.y - 1,
          z,
          soffitSpec,
          seed,
          'only_air',
          { facing: cell.facing, half: 'top' },
          ['facing', 'half'],
          'compound_roof(soffit)'
        );
      } else if (!insideUnion && cell.isVergeEdge && cell.y - 1 >= 0 && cell.facing) {
        ctx.placeSpec(
          grid,
          x,
          cell.y - 1,
          z,
          soffitSpec,
          seed,
          'only_air',
          { facing: oppositeDir(cell.facing), half: 'top' },
          ['facing', 'half'],
          'compound_roof(soffit)'
        );
      }
    }
  }

  // 2. Fill exterior-only gable walls up to winning envelope height
  if (op.gableWallBlock) {
    for (const sec of sectionsMeta) {
      if (sec.style !== 'gable') continue;
      const minAlongDir: HorizontalDir = sec.ridgeAxis === 'z' ? 'north' : 'west';
      const maxAlongDir: HorizontalDir = sec.ridgeAxis === 'z' ? 'south' : 'east';
      const endWalls: number[] = [];
      if (!sec.openSet.has(minAlongDir)) {
        endWalls.push(sec.ridgeAxis === 'z' ? sec.minZ : sec.minX);
      }
      if (!sec.openSet.has(maxAlongDir)) {
        endWalls.push(sec.ridgeAxis === 'z' ? sec.maxZ : sec.maxX);
      }
      const wallMin = sec.ridgeAxis === 'z' ? sec.minX : sec.minZ;
      const wallMax = sec.ridgeAxis === 'z' ? sec.maxX : sec.maxZ;

      for (const u of endWalls) {
        for (let s = wallMin; s <= wallMax; s++) {
          const wx = sec.ridgeAxis === 'z' ? s : u;
          const wz = sec.ridgeAxis === 'z' ? u : s;
          if (isInsideOtherWallFootprint(wx, wz, sec.idx)) continue;
          const win = envelope.get(`${wx},${wz}`);
          if (!win) continue;
          for (let gy = sec.minY; gy <= win.y - 1; gy++) {
            ctx.placeSpec(grid, wx, gy, wz, op.gableWallBlock, seed, op.mask, undefined, undefined, 'compound_roof(gable)');
          }
        }
      }
    }
  }
}

export function executeArchOp(
  grid: VoxelVolume,
  op: ArchOp,
  ctx: CompileContext,
  seed: number
): void {
  const { minX, maxX, minY, maxY, minZ, maxZ } = normalizeBoxBounds(op.from, op.to);
  const spanAlongX = maxX - minX >= maxZ - minZ;
  const spanMin = spanAlongX ? minX : minZ;
  const spanMax = spanAlongX ? maxX : maxZ;
  const depthMin = spanAlongX ? minZ : minX;
  const depthMax = spanAlongX ? maxZ : maxX;
  const halfSpan = Math.max(1, (spanMax - spanMin) / 2);
  const centerS = (spanMin + spanMax) / 2;
  const archHeight = Math.max(1, maxY - minY);
  const springY = minY + Math.floor(archHeight * 0.45);
  const curveH = Math.max(1, maxY - springY);

  for (let d = depthMin; d <= depthMax; d++) {
    for (let s = spanMin; s <= spanMax; s++) {
      const normX = Math.abs(s - centerS) / halfSpan;
      let archY: number;
      if (op.style === 'pointed_gothic') {
        archY = springY + curveH * Math.pow(Math.max(0, 1 - normX), 0.72);
      } else if (op.style === 'segmental') {
        archY = springY + curveH * Math.sqrt(Math.max(0, 1 - normX * normX * 0.75));
      } else {
        archY = springY + curveH * Math.sqrt(Math.max(0, 1 - normX * normX));
      }
      const archIntY = Math.round(archY);

      for (let y = minY; y <= maxY; y++) {
        const wx = spanAlongX ? s : d;
        const wz = spanAlongX ? d : s;
        const isJamb = s === spanMin || s === spanMax;

        if (isJamb || y > archIntY) {
          ctx.placeSpec(grid, wx, y, wz, op.block, seed, op.mask, undefined, undefined, 'arch');
        } else if (
          y === archIntY &&
          op.trimStairs &&
          s !== spanMin &&
          s !== spanMax &&
          Math.abs(s - centerS) >= 0.8
        ) {
          const trimFacing: HorizontalDir = spanAlongX
            ? s < centerS
              ? 'west'
              : 'east'
            : s < centerS
              ? 'north'
              : 'south';
          ctx.placeSpec(
            grid,
            wx,
            y,
            wz,
            op.trimStairs,
            seed,
            op.mask,
            { facing: trimFacing, half: 'top' },
            ['facing', 'half'],
            'arch'
          );
        } else if (op.carveInterior !== false && y < archIntY) {
          ctx.placeState(grid, wx, y, wz, AIR_STATE, op.mask, undefined, 'arch');
        }
      }
    }
  }
}

export function executeStairsRunOp(
  grid: VoxelVolume,
  op: StairsRunOp,
  ctx: CompileContext,
  seed: number
): void {
  const [fx, fy, fz] = op.from;
  const [dx, , dz] = dirOffset(op.direction);
  const sideDir = rotateHorizontalDir(op.direction, 1);
  const [sx, , sz] = dirOffset(sideDir);
  const width = op.width ?? 1;
  const headroom = op.headroomClear ?? 3;
  const landingStart = op.landingStart ?? 0;
  const landingEnd = op.landingEnd ?? 0;
  const protect = op.protectClearance !== false;

  // Start landing behind step 0
  for (let l = 1; l <= landingStart; l++) {
    const lx = fx - dx * l;
    const lz = fz - dz * l;
    for (let w = 0; w < width; w++) {
      const wx = lx + sx * w;
      const wz = lz + sz * w;
      if (op.supportBlock && fy - 1 >= 0) {
        ctx.placeSpec(grid, wx, fy - 1, wz, op.supportBlock, seed, op.mask, undefined, undefined, 'stairs_run(landing)');
      }
      for (let h = 0; h < Math.max(2, headroom); h++) {
        ctx.placeState(grid, wx, fy + h, wz, AIR_STATE, undefined, undefined, 'stairs_run');
        if (protect) ctx.registerClearance(grid, wx, fy + h, wz, 'stairs_run entry landing', 'block');
      }
    }
  }

  for (let i = 0; i < op.steps; i++) {
    const cx = fx + dx * i;
    const cy = fy + i;
    const cz = fz + dz * i;

    for (let w = 0; w < width; w++) {
      const wx = cx + sx * w;
      const wz = cz + sz * w;

      if (op.supportBlock) {
        for (let sy = fy; sy < cy; sy++) {
          ctx.placeSpec(grid, wx, sy, wz, op.supportBlock, seed, op.mask, undefined, undefined, 'stairs_run');
        }
      }

      ctx.placeSpec(
        grid,
        wx,
        cy,
        wz,
        op.stairsBlock,
        seed,
        op.mask,
        { facing: op.direction, half: 'bottom' },
        ['facing', 'half'],
        'stairs_run'
      );

      for (let h = 1; h <= headroom; h++) {
        ctx.placeState(grid, wx, cy + h, wz, AIR_STATE, undefined, undefined, 'stairs_run');
        if (protect) {
          ctx.registerClearance(grid, wx, cy + h, wz, 'stairs_run headroom', 'block');
        }
      }
    }

    if (op.railingBlock) {
      const leftRailX = cx - sx;
      const leftRailZ = cz - sz;
      const rightRailX = cx + sx * width;
      const rightRailZ = cz + sz * width;
      ctx.placeSpec(grid, leftRailX, cy + 1, leftRailZ, op.railingBlock, seed, 'only_air', undefined, undefined, 'stairs_run(rail)');
      ctx.placeSpec(grid, rightRailX, cy + 1, rightRailZ, op.railingBlock, seed, 'only_air', undefined, undefined, 'stairs_run(rail)');
    }
  }

  // Top exit landing at fy + steps - 1 level extending forward past last step
  const topY = fy + op.steps - 1;
  for (let l = 0; l < landingEnd; l++) {
    const lx = fx + dx * (op.steps + l);
    const lz = fz + dz * (op.steps + l);
    for (let w = 0; w < width; w++) {
      const wx = lx + sx * w;
      const wz = lz + sz * w;
      if (op.supportBlock) {
        ctx.placeSpec(grid, wx, topY, wz, op.supportBlock, seed, op.mask, undefined, undefined, 'stairs_run(top_landing)');
      }
      for (let h = 1; h <= Math.max(2, headroom); h++) {
        ctx.placeState(grid, wx, topY + h, wz, AIR_STATE, undefined, undefined, 'stairs_run');
        if (protect) ctx.registerClearance(grid, wx, topY + h, wz, 'stairs_run exit landing', 'block');
      }
    }
  }
}

function tangentToFacing(dx: number, dz: number, cw: boolean): HorizontalDir {
  // CW tangent around +Y down-view: (dx, dz) -> (-dz, dx); CCW -> (dz, -dx)
  const tx = cw ? -dz : dz;
  const tz = cw ? dx : -dx;
  if (Math.abs(tx) >= Math.abs(tz)) {
    return tx >= 0 ? 'east' : 'west';
  }
  return tz >= 0 ? 'south' : 'north';
}

export function executeSpiralStairsOp(
  grid: VoxelVolume,
  op: SpiralStairsOp,
  ctx: CompileContext,
  seed: number
): void {
  const [cx, cy, cz] = op.center;
  const radius = op.radius ?? 2;
  const cw = op.clockwise !== false;
  const stepsPerTurn = op.stepsPerTurn ?? (radius <= 2 ? 8 : 12);
  const protect = op.protectClearance !== false;
  const startAngleRad = ((op.startAngle ?? 0) * Math.PI) / 180;
  const floorSet = new Set<number>(op.floors ?? []);
  const maxFloorDy =
    op.floors && op.floors.length > 0
      ? Math.max(...op.floors.map((fy) => fy - cy))
      : -1;
  const totalLevels = Math.max(op.height, maxFloorDy + 1);

  // Central pillar
  for (let dy = 0; dy < totalLevels; dy++) {
    ctx.placeSpec(grid, cx, cy + dy, cz, op.pillarBlock, seed, op.mask, undefined, undefined, 'spiral_stairs');
  }

  // Pre-collect zone opening targets near this stairwell so floor landings ALWAYS bridge cleanly into rooms!
  const detectExitDirsAtFloor = (stepY: number): HorizontalDir[] => {
    if (op.exitDirs && op.exitDirs.length > 0) return op.exitDirs;
    const dirs = new Set<HorizontalDir>();
    const cardinals: Array<{ dir: HorizontalDir; dx: number; dz: number }> = [
      { dir: 'north', dx: 0, dz: -1 },
      { dir: 'south', dx: 0, dz: 1 },
      { dir: 'east', dx: 1, dz: 0 },
      { dir: 'west', dx: -1, dz: 0 },
    ];

    // 1. Check declared zone openings near stepY / stepY+1 around the stairwell perimeter
    for (const z of Object.values(ctx.resolvedZones)) {
      for (const opn of z.openings ?? []) {
        if (opn.kind === 'window') continue;
        if (Math.abs(opn.pos[1] - (stepY + 1)) > 1 && Math.abs(opn.pos[1] - stepY) > 1) continue;
        const ox = opn.pos[0] - cx;
        const oz = opn.pos[2] - cz;
        if (Math.hypot(ox, oz) > radius + 3.5) continue;
        if (Math.abs(ox) >= Math.abs(oz)) {
          dirs.add(ox >= 0 ? 'east' : 'west');
        } else {
          dirs.add(oz >= 0 ? 'south' : 'north');
        }
      }
    }

    // 2. If enclosed in a stairwell shaft (>= 2 solid wall sides), also detect carved archways/doors through the shaft wall
    let solidSides = 0;
    const openCandidates: HorizontalDir[] = [];
    for (const c of cardinals) {
      let wallBlocked = false;
      let hasOpening = false;
      for (const dist of [radius + 1, radius + 2]) {
        const ex = cx + c.dx * dist;
        const ez = cz + c.dz * dist;
        if (!grid.inBounds(ex, stepY + 1, ez) || !grid.inBounds(ex, stepY + 2, ez)) continue;
        const b1 = grid.getName(ex, stepY + 1, ez);
        const b2 = grid.getName(ex, stepY + 2, ez);
        const pass1 = b1 === 'minecraft:air' || b1.endsWith('_door');
        const pass2 = b2 === 'minecraft:air' || b2.endsWith('_door');
        const hasRoomFloor =
          grid.inBounds(cx + c.dx * (radius + 2), stepY, cz + c.dz * (radius + 2)) &&
          !grid.isAir(cx + c.dx * (radius + 2), stepY, cz + c.dz * (radius + 2));
        if (!pass1 || !pass2) {
          wallBlocked = true;
          break;
        }
        if (pass1 && pass2 && hasRoomFloor) {
          hasOpening = true;
        }
      }
      if (wallBlocked) solidSides++;
      else if (hasOpening) openCandidates.push(c.dir);
    }
    if (solidSides >= 2) {
      for (const d of openCandidates) dirs.add(d);
    }

    return Array.from(dirs);
  };

  // Partition ALL annular integer offsets inside radius into gap-free angular sectors
  interface AnnularCell {
    dx: number;
    dz: number;
    dist: number;
    facing: HorizontalDir;
  }
  const sectors: AnnularCell[][] = Array.from({ length: stepsPerTurn }, () => []);
  const rMax = Math.ceil(radius + 0.35);

  for (let dz = -rMax; dz <= rMax; dz++) {
    for (let dx = -rMax; dx <= rMax; dx++) {
      const dist = Math.hypot(dx, dz);
      if (dist <= 0.5 || dist > radius + 0.35) continue;

      let theta = Math.atan2(dx, -dz); // 0 = North (-Z), +PI/2 = East (+X)
      if (!cw) theta = -theta;
      theta -= startAngleRad;
      const twoPi = Math.PI * 2;
      const norm = ((theta % twoPi) + twoPi) % twoPi;
      const sector = Math.floor((norm / twoPi) * stepsPerTurn) % stepsPerTurn;

      sectors[sector].push({
        dx,
        dz,
        dist,
        facing: tangentToFacing(dx, dz, cw),
      });
    }
  }

  // Track exit doorway clearance columns so railings NEVER block floor exits
  const exitClearKeys = new Set<string>();
  // Defer headroom clearance registration until after all landings & exit bridges are placed
  // so earlier lower treads never block the spiral's own upper floor landings!
  const deferredClearances: Array<[number, number, number, string]> = [];

  for (let dy = 0; dy < totalLevels; dy++) {
    const s = dy % stepsPerTurn;
    const stepY = cy + dy;
    const cells = sectors[s];
    const isFloorLanding = floorSet.has(stepY);

    for (const cell of cells) {
      const tx = cx + cell.dx;
      const tz = cz + cell.dz;

      // Clear 3-block vertical shaft headroom above every walkable step
      for (let h = 1; h <= 3; h++) {
        ctx.placeState(grid, tx, stepY + h, tz, AIR_STATE, undefined, undefined, 'spiral_stairs');
        if (protect) {
          deferredClearances.push([tx, stepY + h, tz, 'spiral_stairs headroom']);
        }
      }

      if (isFloorLanding) {
        const landingBlock = op.slabBlock ?? op.pillarBlock;
        ctx.placeSpec(
          grid,
          tx,
          stepY,
          tz,
          landingBlock,
          seed,
          op.mask,
          op.slabBlock ? { type: 'double' } : undefined,
          op.slabBlock ? ['type'] : undefined,
          'spiral_stairs(landing)'
        );
      } else if (cell.dist <= 1.55 || !op.slabBlock) {
        ctx.placeSpec(
          grid,
          tx,
          stepY,
          tz,
          op.stairsBlock,
          seed,
          op.mask,
          { facing: cell.facing, half: 'bottom' },
          ['facing', 'half'],
          'spiral_stairs'
        );
      } else {
        ctx.placeSpec(
          grid,
          tx,
          stepY,
          tz,
          op.slabBlock,
          seed,
          op.mask,
          { type: 'bottom' },
          ['type'],
          'spiral_stairs'
        );
      }

      // Under-tread soffit slab/block so spiral underside is solid and never shows diagonal gaps
      if (dy > 0 && stepY - 1 >= cy) {
        const underBlock = op.slabBlock ?? op.stairsBlock;
        ctx.placeSpec(
          grid,
          tx,
          stepY - 1,
          tz,
          underBlock,
          seed,
          'only_air',
          op.slabBlock ? { type: 'top' } : { facing: cell.facing, half: 'top' },
          op.slabBlock ? ['type'] : ['facing', 'half'],
          'spiral_stairs(underside)'
        );
      }
    }

    // Build connected floor landing deck bridging cleanly from the spiral tread to EVERY detected room exit!
    if (isFloorLanding) {
      const bridgeBlock = op.slabBlock ?? op.pillarBlock;
      const exitDirs = detectExitDirsAtFloor(stepY);
      const hasLowerSteps = dy > 0;
      const hasUpperSteps = dy + 1 < totalLevels;

      // Sectors that MUST stay open to preserve 3-block vertical headroom for approaching/departing treads
      const blockedSectors = new Set<number>();
      if (hasLowerSteps) {
        blockedSectors.add((s - 1 + stepsPerTurn) % stepsPerTurn);
        blockedSectors.add((s - 2 + stepsPerTurn) % stepsPerTurn);
        blockedSectors.add((s - 3 + stepsPerTurn) % stepsPerTurn);
      }
      if (hasUpperSteps) {
        blockedSectors.add((s + 1) % stepsPerTurn);
        blockedSectors.add((s + 2) % stepsPerTurn);
        blockedSectors.add((s + 3) % stepsPerTurn);
      }

      // Only expand landing ring when explicit room exits exist (never clutter standalone spiral shafts!)
      if (exitDirs.length > 0) {
        for (let secIdx = 0; secIdx < stepsPerTurn; secIdx++) {
          if (blockedSectors.has(secIdx)) continue;
          for (const lcell of sectors[secIdx]) {
            const lx = cx + lcell.dx;
            const lz = cz + lcell.dz;
            ctx.placeSpec(
              grid,
              lx,
              stepY,
              lz,
              bridgeBlock,
              seed,
              op.mask,
              op.slabBlock ? { type: 'double' } : undefined,
              op.slabBlock ? ['type'] : undefined,
              'spiral_stairs(landing_ring)'
            );
            for (let h = 1; h <= 3; h++) {
              ctx.placeState(grid, lx, stepY + h, lz, AIR_STATE, undefined, undefined, 'spiral_stairs(landing_ring)');
              if (protect) {
                deferredClearances.push([lx, stepY + h, lz, 'spiral_stairs landing headroom']);
              }
            }
          }
        }

        // Bridge cleanly outward to every detected exit doorway (keeping lower/upper tread headroom intact)
        for (const ed of exitDirs) {
          const [edx, , edz] = dirOffset(ed);
          for (let dist = radius; dist <= radius + 1; dist++) {
            const bx = cx + edx * dist;
            const bz = cz + edz * dist;
            // Skip placing a slab at dist===radius if a lower tread is only 1-2 blocks below it
            if (dist === radius && hasLowerSteps) {
              const bBelow1 = grid.inBounds(bx, stepY - 1, bz) && grid.getName(bx, stepY - 1, bz).endsWith('_stairs');
              const bBelow2 = grid.inBounds(bx, stepY - 2, bz) && grid.getName(bx, stepY - 2, bz).endsWith('_stairs');
              if (bBelow1 || bBelow2) continue;
            }
            exitClearKeys.add(`${bx},${stepY + 1},${bz}`);
            exitClearKeys.add(`${bx},${stepY + 2},${bz}`);
            ctx.placeSpec(
              grid,
              bx,
              stepY,
              bz,
              bridgeBlock,
              seed,
              op.mask,
              op.slabBlock ? { type: 'double' } : undefined,
              op.slabBlock ? ['type'] : undefined,
              'spiral_stairs(exit)'
            );
            for (let h = 1; h <= 3; h++) {
              ctx.placeState(grid, bx, stepY + h, bz, AIR_STATE, undefined, undefined, 'spiral_stairs(exit)');
              if (protect) {
                deferredClearances.push([bx, stepY + h, bz, 'spiral_stairs floor exit']);
              }
            }
          }
        }
      } else {
        const midAngle = ((s + 0.5) / stepsPerTurn) * Math.PI * 2;
        const effAngle = (cw ? midAngle : -midAngle) + startAngleRad;
        const ex = cx + Math.round(Math.sin(effAngle) * (radius + 1));
        const ez = cz + Math.round(-Math.cos(effAngle) * (radius + 1));
        exitClearKeys.add(`${ex},${stepY + 1},${ez}`);
        ctx.placeSpec(
          grid,
          ex,
          stepY,
          ez,
          bridgeBlock,
          seed,
          op.mask,
          op.slabBlock ? { type: 'double' } : undefined,
          op.slabBlock ? ['type'] : undefined,
          'spiral_stairs(exit)'
        );
        for (let h = 1; h <= 3; h++) {
          ctx.placeState(grid, ex, stepY + h, ez, AIR_STATE, undefined, undefined, 'spiral_stairs(exit)');
          if (protect) {
            deferredClearances.push([ex, stepY + h, ez, 'spiral_stairs floor exit']);
          }
        }
      }
    }

    if (op.railingBlock && !isFloorLanding) {
      // Never place a railing at the elevation of any floor landing (stepY+1 === floor+1) or across an exit!
      const nearFloorExit = floorSet.has(stepY) || floorSet.has(stepY + 1) || floorSet.has(stepY - 1);
      if (!nearFloorExit) {
        for (const cell of cells) {
          if (cell.dist >= radius - 0.35) {
            const nx = Math.sign(cell.dx);
            const nz = Math.sign(cell.dz);
            const rx = cx + cell.dx + nx;
            const rz = cz + cell.dz + nz;
            if (exitClearKeys.has(`${rx},${stepY + 1},${rz}`)) continue;
            ctx.placeSpec(grid, rx, stepY + 1, rz, op.railingBlock, seed, 'only_air', undefined, undefined, 'spiral_stairs(rail)');
          }
        }
      }
    }
  }

  for (const [qx, qy, qz, label] of deferredClearances) {
    if (grid.inBounds(qx, qy, qz) && grid.isAir(qx, qy, qz)) {
      ctx.registerClearance(grid, qx, qy, qz, label, 'block');
    }
  }
}

export function executeDoorOp(
  grid: VoxelVolume,
  op: DoorOp,
  ctx: CompileContext,
  seed: number
): void {
  const [x, y, z] = op.pos;
  const baseProps = {
    facing: op.facing,
    hinge: op.hinge ?? 'left',
    open: op.open ? 'true' : 'false',
  };
  ctx.placeSpec(
    grid,
    x,
    y,
    z,
    op.block,
    seed,
    op.mask,
    { ...baseProps, half: 'lower' },
    ['facing', 'hinge', 'open', 'half'],
    'door'
  );
  ctx.placeSpec(
    grid,
    x,
    y + 1,
    z,
    op.block,
    seed,
    op.mask,
    { ...baseProps, half: 'upper' },
    ['facing', 'hinge', 'open', 'half'],
    'door'
  );
  // Auto-seal accidental empty air header at y+2 directly above a wall-mounted door (eliminates floating holes over doors!)
  if (!op.openHeader && grid.inBounds(x, y + 2, z) && grid.isAir(x, y + 2, z)) {
    const wallAlongX = op.facing === 'north' || op.facing === 'south';
    const perpOffsets: Array<[number, number]> = wallAlongX
      ? [[-1, 0], [1, 0], [-2, 0], [2, 0]]
      : [[0, -1], [0, 1], [0, -2], [0, 2]];
    let flankingWallState = null;
    for (const [pdx, pdz] of perpOffsets) {
      const fx = x + pdx;
      const fz = z + pdz;
      if (!grid.inBounds(fx, y + 2, fz)) continue;
      const cand = grid.get(fx, y + 2, fz);
      if (
        cand.name !== 'minecraft:air' &&
        !cand.name.endsWith('_door') &&
        !cand.name.endsWith('_pane') &&
        !cand.name.endsWith('_carpet') &&
        !cand.name.includes('torch')
      ) {
        flankingWallState = cand;
        break;
      }
    }
    if (op.lintelBlock) {
      ctx.placeSpec(grid, x, y + 2, z, op.lintelBlock, seed, 'only_air', undefined, undefined, 'door(lintel)');
    } else if (flankingWallState) {
      ctx.placeState(grid, x, y + 2, z, flankingWallState, 'only_air', undefined, 'door(lintel)');
    }
  }
  // Protect front/back 1x2 entry columns from accidental later block overwrites
  const [fx, , fz] = dirOffset(op.facing);
  const [bx, , bz] = dirOffset(oppositeDir(op.facing));
  for (const [px, pz] of [
    [x + fx, z + fz],
    [x + bx, z + bz],
  ]) {
    ctx.registerClearance(grid, px, y, pz, `door entry [${x},${y},${z}]`, 'warn');
    ctx.registerClearance(grid, px, y + 1, pz, `door entry [${x},${y},${z}]`, 'warn');
  }
}

export function executeBedOp(
  grid: VoxelVolume,
  op: BedOp,
  ctx: CompileContext,
  seed: number
): void {
  const [fx, fy, fz] = op.footPos;
  const [dx, , dz] = dirOffset(op.facing);
  const bedId = op.color.endsWith('_bed') ? op.color : `${op.color}_bed`;
  ctx.placeSpec(
    grid,
    fx,
    fy,
    fz,
    bedId,
    seed,
    op.mask,
    { facing: op.facing, part: 'foot' },
    ['facing', 'part'],
    'bed'
  );
  ctx.placeSpec(
    grid,
    fx + dx,
    fy,
    fz + dz,
    bedId,
    seed,
    op.mask,
    { facing: op.facing, part: 'head' },
    ['facing', 'part'],
    'bed'
  );
}

export function executeDoubleChestOp(
  grid: VoxelVolume,
  op: DoubleChestOp,
  ctx: CompileContext,
  seed: number
): void {
  const [lx, ly, lz] = op.leftPos;
  const partnerDir = rotateHorizontalDir(op.facing, 1);
  const [dx, , dz] = dirOffset(partnerDir);
  const chestId = op.trapped ? 'minecraft:trapped_chest' : 'minecraft:chest';

  ctx.placeSpec(
    grid,
    lx,
    ly,
    lz,
    chestId,
    seed,
    op.mask,
    { facing: op.facing, type: 'left' },
    ['facing', 'type'],
    'double_chest'
  );
  ctx.placeSpec(
    grid,
    lx + dx,
    ly,
    lz + dz,
    chestId,
    seed,
    op.mask,
    { facing: op.facing, type: 'right' },
    ['facing', 'type'],
    'double_chest'
  );

  if (op.items && op.items.length > 0) {
    // Auto-assign omitted slots 0..53; Mojang ChestBlock.COMBINER maps RIGHT=0..26, LEFT=27..53!
    const used = new Set<number>();
    for (const it of op.items) {
      if (it.slot !== undefined) used.add(it.slot);
    }
    let nextSlot = 0;
    const rightItems: Array<{ slot: number; id: string; count: number; customName?: string }> = [];
    const leftItems: Array<{ slot: number; id: string; count: number; customName?: string }> = [];
    for (const it of op.items) {
      let slot = it.slot;
      if (slot === undefined) {
        while (used.has(nextSlot) && nextSlot < 54) nextSlot++;
        slot = Math.min(nextSlot, 53);
        used.add(slot);
        nextSlot++;
      }
      const normId = it.id.startsWith('minecraft:') ? it.id : `minecraft:${it.id}`;
      const entry = {
        slot: slot < 27 ? slot : slot - 27,
        id: normId,
        count: it.count,
        ...(it.customName ? { customName: it.customName } : {}),
      };
      if (slot < 27) rightItems.push(entry);
      else leftItems.push(entry);
    }
    if (rightItems.length > 0) {
      grid.setTileEntity([lx + dx, ly, lz + dz], { id: chestId, items: rightItems });
    }
    if (leftItems.length > 0) {
      grid.setTileEntity([lx, ly, lz], { id: chestId, items: leftItems });
    }
  }
}
