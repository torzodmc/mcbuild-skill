import type { CanonicalBlockState, HorizontalDir, LintIssue } from '../types.ts';
import type { BlockRegistry } from '../registry/block-registry.ts';
import { dirOffset, oppositeDir } from '../registry/transform.ts';
import { VoxelGrid, isAirName } from '../voxel-grid.ts';

const GRAVITY_BLOCKS = new Set([
  'minecraft:sand',
  'minecraft:red_sand',
  'minecraft:gravel',
  'minecraft:anvil',
  'minecraft:chipped_anvil',
  'minecraft:damaged_anvil',
  'minecraft:dragon_egg',
  'minecraft:suspicious_sand',
  'minecraft:suspicious_gravel',
]);

function isGravityBlock(name: string): boolean {
  return GRAVITY_BLOCKS.has(name) || name.endsWith('_concrete_powder');
}

const WALL_ATTACHED_BLOCKS = new Set([
  'minecraft:wall_torch',
  'minecraft:soul_wall_torch',
  'minecraft:redstone_wall_torch',
  'minecraft:ladder',
  'minecraft:tripwire_hook',
]);

function isWallAttached(state: CanonicalBlockState): boolean {
  const n = state.name;
  if (WALL_ATTACHED_BLOCKS.has(n)) return true;
  if (n.endsWith('_wall_sign') || n.endsWith('_wall_banner')) return true;
  if ((n === 'minecraft:lever' || n.endsWith('_button')) && state.properties.face === 'wall') {
    return true;
  }
  return false;
}

const FLOOR_SUPPORTED_BLOCKS = new Set([
  'minecraft:repeater',
  'minecraft:comparator',
  'minecraft:redstone_wire',
  'minecraft:rail',
  'minecraft:powered_rail',
  'minecraft:detector_rail',
  'minecraft:activator_rail',
  'minecraft:torch',
  'minecraft:soul_torch',
  'minecraft:redstone_torch',
  'minecraft:sugar_cane',
  'minecraft:wheat',
  'minecraft:carrots',
  'minecraft:potatoes',
  'minecraft:beetroots',
  'minecraft:short_grass',
  'minecraft:tall_grass',
  'minecraft:fern',
  'minecraft:flower_pot',
  'minecraft:brewing_stand',
  'minecraft:stonecutter',
]);

function requiresFloorSupport(state: CanonicalBlockState): boolean {
  const n = state.name;
  if (FLOOR_SUPPORTED_BLOCKS.has(n)) return true;
  if (
    n.endsWith('_carpet') ||
    n.endsWith('_pressure_plate') ||
    n.endsWith('_bed') ||
    n.endsWith('_candle') ||
    n === 'minecraft:candle'
  ) {
    return true;
  }
  if (n.endsWith('_door') && state.properties.half === 'lower') return true;
  if ((n === 'minecraft:lever' || n.endsWith('_button')) && state.properties.face === 'floor') {
    return true;
  }
  return false;
}

function isFluidOrAir(name: string): boolean {
  return isAirName(name) || name === 'minecraft:water' || name === 'minecraft:lava';
}

export function lintPhysics(grid: VoxelGrid, _registry: BlockRegistry): LintIssue[] {
  const issues: LintIssue[] = [];

  grid.forEachNonAir((x, y, z, state) => {
    const n = state.name;

    // 1. Gravity blocks over air/fluid
    if (isGravityBlock(n) && y > 0) {
      const below = grid.getName(x, y - 1, z);
      if (isFluidOrAir(below)) {
        issues.push({
          severity: 'warning',
          code: 'GRAVITY_FLOATING',
          pos: [x, y, z],
          block: n,
          message: `Gravity-affected block ${n} at [${x}, ${y}, ${z}] has no solid support beneath it.`,
          suggestion: 'Place a solid block, slab, or string beneath gravity blocks.',
        });
      }
    }

    // 2. Wall-mounted attachments (wall_torch, wall_sign, ladder, wall lever/button)
    if (isWallAttached(state)) {
      const facing = state.properties.facing as HorizontalDir | undefined;
      if (facing) {
        const [dx, , dz] = dirOffset(oppositeDir(facing));
        const sx = x + dx;
        const sz = z + dz;
        if (grid.inBounds(sx, y, sz) && isFluidOrAir(grid.getName(sx, y, sz))) {
          issues.push({
            severity: 'error',
            code: 'UNSUPPORTED_ATTACHMENT',
            pos: [x, y, z],
            block: n,
            message: `Wall-mounted ${n}[facing=${facing}] at [${x}, ${y}, ${z}] has air/fluid behind it at [${sx}, ${y}, ${sz}].`,
            suggestion: `Place a supporting solid block at [${sx}, ${y}, ${sz}] or change facing.`,
          });
        }
      }
    }

    // 3. Ceiling-mounted or floor-mounted lanterns
    if (n === 'minecraft:lantern' || n === 'minecraft:soul_lantern') {
      if (state.properties.hanging === 'true') {
        if (grid.inBounds(x, y + 1, z) && isFluidOrAir(grid.getName(x, y + 1, z))) {
          issues.push({
            severity: 'error',
            code: 'UNSUPPORTED_ATTACHMENT',
            pos: [x, y, z],
            block: n,
            message: `Hanging ${n} at [${x}, ${y}, ${z}] has no block above it to hang from.`,
            suggestion: `Place a chain, slab, fence, or block at [${x}, ${y + 1}, ${z}].`,
          });
        }
      } else if (y > 0 && isFluidOrAir(grid.getName(x, y - 1, z))) {
        issues.push({
          severity: 'error',
          code: 'UNSUPPORTED_FLOOR_BLOCK',
          pos: [x, y, z],
          block: n,
          message: `Standing ${n} at [${x}, ${y}, ${z}] floats over air/fluid.`,
          suggestion: `Place a block beneath [${x}, ${y}, ${z}] or set hanging=true.`,
        });
      }
    }

    // 4. Floor-supported non-floating blocks (repeaters, comparators, dust, rails, crops, doors, beds)
    if (requiresFloorSupport(state) && y > 0) {
      const below = grid.getName(x, y - 1, z);
      if (isFluidOrAir(below)) {
        issues.push({
          severity: 'error',
          code: 'UNSUPPORTED_FLOOR_BLOCK',
          pos: [x, y, z],
          block: n,
          message: `${n} at [${x}, ${y}, ${z}] requires a block directly beneath it (found ${below}).`,
          suggestion: `Place a supporting block at [${x}, ${y - 1}, ${z}].`,
        });
      }
    }

    // 5. Multi-block integrity: Doors & Beds
    if (n.endsWith('_door')) {
      const half = state.properties.half;
      if (half === 'lower') {
        const up = grid.get(x, y + 1, z);
        if (up.name !== n || up.properties.half !== 'upper') {
          issues.push({
            severity: 'error',
            code: 'ORPHAN_MULTIBLOCK',
            pos: [x, y, z],
            block: n,
            message: `Lower door half at [${x}, ${y}, ${z}] is missing its upper half at [${x}, ${y + 1}, ${z}].`,
            suggestion: 'Use the "door" op so both halves are placed atomically.',
          });
        }
      } else if (half === 'upper') {
        const down = grid.get(x, y - 1, z);
        if (down.name !== n || down.properties.half !== 'lower') {
          issues.push({
            severity: 'error',
            code: 'ORPHAN_MULTIBLOCK',
            pos: [x, y, z],
            block: n,
            message: `Upper door half at [${x}, ${y}, ${z}] is missing its lower half at [${x}, ${y - 1}, ${z}].`,
            suggestion: 'Use the "door" op so both halves are placed atomically.',
          });
        }
      }
    }

    if (n.endsWith('_bed')) {
      const facing = state.properties.facing as HorizontalDir | undefined;
      if (facing) {
        if (state.properties.part === 'foot') {
          const [dx, , dz] = dirOffset(facing);
          const head = grid.get(x + dx, y, z + dz);
          if (head.name !== n || head.properties.part !== 'head') {
            issues.push({
              severity: 'error',
              code: 'ORPHAN_MULTIBLOCK',
              pos: [x, y, z],
              block: n,
              message: `Bed foot at [${x}, ${y}, ${z}] is missing bed head at [${x + dx}, ${y}, ${z + dz}].`,
              suggestion: 'Use the "bed" op so both halves are placed atomically.',
            });
          }
        } else if (state.properties.part === 'head') {
          const [dx, , dz] = dirOffset(oppositeDir(facing));
          const foot = grid.get(x + dx, y, z + dz);
          if (foot.name !== n || foot.properties.part !== 'foot') {
            issues.push({
              severity: 'error',
              code: 'ORPHAN_MULTIBLOCK',
              pos: [x, y, z],
              block: n,
              message: `Bed head at [${x}, ${y}, ${z}] is missing bed foot at [${x + dx}, ${y}, ${z + dz}].`,
              suggestion: 'Use the "bed" op so both halves are placed atomically.',
            });
          }
        }
      }
    }
  });

  return issues;
}
