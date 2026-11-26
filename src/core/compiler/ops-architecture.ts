import type { z } from 'zod';
import type {
  ArchOpSchema,
  BedOpSchema,
  DoorOpSchema,
  DoubleChestOpSchema,
  GableRoofOpSchema,
  HipRoofOpSchema,
  SpiralStairsOpSchema,
  StairsRunOpSchema,
} from '../schema.ts';
import type { HorizontalDir, Vec3 } from '../types.ts';
import { dirOffset, oppositeDir, rotateHorizontalDir } from '../registry/transform.ts';
import type { VoxelGrid } from '../voxel-grid.ts';
import { AIR_STATE } from '../voxel-grid.ts';
import { type CompileContext, normalizeBoxBounds } from './compile-context.ts';

type GableRoofOp = z.infer<typeof GableRoofOpSchema>;
type HipRoofOp = z.infer<typeof HipRoofOpSchema>;
type ArchOp = z.infer<typeof ArchOpSchema>;
type StairsRunOp = z.infer<typeof StairsRunOpSchema>;
type SpiralStairsOp = z.infer<typeof SpiralStairsOpSchema>;
type DoorOp = z.infer<typeof DoorOpSchema>;
type BedOp = z.infer<typeof BedOpSchema>;
type DoubleChestOp = z.infer<typeof DoubleChestOpSchema>;

export function executeGableRoofOp(
  grid: VoxelGrid,
  op: GableRoofOp,
  ctx: CompileContext,
  seed: number
): void {
  const { minX, maxX, minY, minZ, maxZ } = normalizeBoxBounds(op.from, op.to);
  const overhang = op.overhang ?? 1;
  const pitch = op.pitch ?? 'normal';
  const soffitSpec = op.soffitTrimBlock ?? op.stairsBlock;

  const spanMin = (op.ridgeAxis === 'z' ? minX : minZ) - overhang;
  const spanMax = (op.ridgeAxis === 'z' ? maxX : maxZ) + overhang;
  const alongMin = (op.ridgeAxis === 'z' ? minZ : minX) - overhang;
  const alongMax = (op.ridgeAxis === 'z' ? maxZ : maxX) + overhang;
  const endWallMin = op.ridgeAxis === 'z' ? minZ : minX;
  const endWallMax = op.ridgeAxis === 'z' ? maxZ : maxX;
  const wallMin = op.ridgeAxis === 'z' ? minX : minZ;
  const wallMax = op.ridgeAxis === 'z' ? maxX : maxZ;

  const center = (spanMin + spanMax) / 2;
  const maxDist = Math.floor((spanMax - spanMin) / 2);

  for (let u = alongMin; u <= alongMax; u++) {
    const isEndWall = u === endWallMin || u === endWallMax;

    for (let s = spanMin; s <= spanMax; s++) {
      const distLeft = s - spanMin;
      const distRight = spanMax - s;
      const dist = Math.min(distLeft, distRight);
      const isLeftSide = s < center;
      const isApex = Math.abs(s - center) < 0.25;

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
        spec: GableRoofOp['stairsBlock'],
        props?: Record<string, string>,
        locks?: string[]
      ) => {
        const wx = op.ridgeAxis === 'z' ? sCoord : uCoord;
        const wz = op.ridgeAxis === 'z' ? uCoord : sCoord;
        ctx.placeSpec(grid, wx, yCoord, wz, spec, seed, op.mask, props, locks, 'gable_roof');
      };

      // Compute slope Y
      let slopeY = minY + dist;
      if (pitch === 'steep') slopeY = minY + dist * 2;
      else if (pitch === 'shallow') slopeY = minY + Math.floor(dist / 2);

      // Gable wall fill underneath roof slopes at building end walls
      if (op.gableWallBlock && isEndWall && s >= wallMin && s <= wallMax) {
        const fillTop = isApex ? slopeY - 1 : slopeY - 1;
        for (let gy = minY; gy <= fillTop; gy++) {
          placeAtSU(s, gy, u, op.gableWallBlock);
        }
      }

      if (isApex && (spanMax - spanMin) % 2 === 0) {
        // Odd roof width: solid beam support + ridge slab on top
        if (pitch === 'shallow') {
          const isTopHalf = dist % 2 === 1;
          placeAtSU(
            s,
            slopeY,
            u,
            op.slabBlock,
            { type: isTopHalf ? 'top' : 'bottom' },
            ['type']
          );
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
        placeAtSU(
          s,
          slopeY,
          u,
          op.slabBlock,
          { type: isTopHalf ? 'top' : 'bottom' },
          ['type']
        );
      } else if (pitch === 'steep') {
        if (op.gableWallBlock && dist > 0) {
          placeAtSU(s, slopeY - 1, u, op.gableWallBlock);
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
        // Add upside-down soffit bracket on outer eave and underside along gables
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
          // Underside inverted stairs along front/back overhanging verge for thick medieval trim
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
  grid: VoxelGrid,
  op: HipRoofOp,
  ctx: CompileContext,
  seed: number
): void {
  const { minX, maxX, minY, minZ, maxZ } = normalizeBoxBounds(op.from, op.to);
  const overhang = op.overhang ?? 1;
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

      // Ridge crest when along the inner plateau
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      const isCenterX = Math.abs(x - cx) < 0.25;
      const isCenterZ = Math.abs(z - cz) < 0.25;
      if ((isCenterX && distX <= distZ) || (isCenterZ && distZ <= distX)) {
        if ((isCenterX && (x1 - x0) % 2 === 0 && dist === distX) || (isCenterZ && (z1 - z0) % 2 === 0 && dist === distZ)) {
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
    }
  }
}

export function executeArchOp(
  grid: VoxelGrid,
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
      const normX = Math.abs(s - centerS) / halfSpan; // 0 at center, 1 at jambs
      let archY: number;
      if (op.style === 'pointed_gothic') {
        // Pointed ogival curve peaking sharply at center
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
        } else if (y === archIntY && op.trimStairs && s !== spanMin && s !== spanMax && Math.abs(s - centerS) >= 0.8) {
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
  grid: VoxelGrid,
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
      }
    }
  }
}

export function executeSpiralStairsOp(
  grid: VoxelGrid,
  op: SpiralStairsOp,
  ctx: CompileContext,
  seed: number
): void {
  const [cx, cy, cz] = op.center;
  const radius = op.radius ?? 2;
  const cw = op.clockwise !== false;

  // Central pillar
  for (let dy = 0; dy < op.height; dy++) {
    ctx.placeSpec(grid, cx, cy + dy, cz, op.pillarBlock, seed, op.mask, undefined, undefined, 'spiral_stairs');
  }

  // Generate 8 radial steps per full rotation
  const offsets: { dx: number; dz: number; facing: HorizontalDir }[] = [
    { dx: 0, dz: -1, facing: cw ? 'east' : 'west' },
    { dx: 1, dz: -1, facing: cw ? 'south' : 'west' },
    { dx: 1, dz: 0, facing: cw ? 'south' : 'north' },
    { dx: 1, dz: 1, facing: cw ? 'west' : 'north' },
    { dx: 0, dz: 1, facing: cw ? 'west' : 'east' },
    { dx: -1, dz: 1, facing: cw ? 'north' : 'east' },
    { dx: -1, dz: 0, facing: cw ? 'north' : 'south' },
    { dx: -1, dz: -1, facing: cw ? 'east' : 'south' },
  ];
  const stepOrder = cw ? offsets : [offsets[0], ...offsets.slice(1).reverse()];

  for (let dy = 0; dy < op.height; dy++) {
    const slot = stepOrder[dy % stepOrder.length];
    const stepY = cy + dy;

    for (let r = 1; r <= radius; r++) {
      const tx = cx + slot.dx * r;
      const tz = cz + slot.dz * r;
      // Clear 2 blocks of headroom above each tread
      ctx.placeState(grid, tx, stepY + 1, tz, AIR_STATE, undefined, undefined, 'spiral_stairs');
      ctx.placeState(grid, tx, stepY + 2, tz, AIR_STATE, undefined, undefined, 'spiral_stairs');

      if (r === 1 || !op.slabBlock) {
        ctx.placeSpec(
          grid,
          tx,
          stepY,
          tz,
          op.stairsBlock,
          seed,
          op.mask,
          { facing: slot.facing, half: 'bottom' },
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
    }
  }
}

export function executeDoorOp(
  grid: VoxelGrid,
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
}

export function executeBedOp(
  grid: VoxelGrid,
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
  grid: VoxelGrid,
  op: DoubleChestOp,
  ctx: CompileContext,
  seed: number
): void {
  const [lx, ly, lz] = op.leftPos;
  // Relative to someone facing the front of the chest (opposite of chest facing):
  // Chest `type=left` is on the player's RIGHT? Actually in MC: looking AT a north-facing chest (looking south):
  // right side is -X (west), left side is +X (east). Wait: let's verify Mojang chest convention!
  // In Minecraft: chest facing=north -> front faces North (-Z). Facing the chest (looking South), left hand is East (+X), right hand is West (-X).
  // Specifically, Mojang's `ChestBlock.getConnectedDirection(left)` returns `facing.getClockWise()` for `type=left`!
  // North clockwise = East (+X). East clockwise = South (+Z). South clockwise = West (-X). West clockwise = North (-Z).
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
    const leftItems = op.items.filter((i) => i.slot < 27);
    const rightItems = op.items
      .filter((i) => i.slot >= 27)
      .map((i) => ({ ...i, slot: i.slot - 27 }));
    if (leftItems.length > 0) {
      grid.setTileEntity([lx, ly, lz], { id: chestId, items: leftItems });
    }
    if (rightItems.length > 0) {
      grid.setTileEntity([lx + dx, ly, lz + dz], { id: chestId, items: rightItems });
    }
  }
}
