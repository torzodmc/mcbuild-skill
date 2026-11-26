import type { Dir6, HorizontalDir, LintIssue } from '../types.ts';
import type { BlockRegistry } from '../registry/block-registry.ts';
import { dirOffset } from '../registry/transform.ts';
import { VoxelGrid, isAirName } from '../voxel-grid.ts';

const VALID_HOPPER_TARGETS = new Set([
  'minecraft:chest',
  'minecraft:trapped_chest',
  'minecraft:barrel',
  'minecraft:hopper',
  'minecraft:dropper',
  'minecraft:dispenser',
  'minecraft:furnace',
  'minecraft:blast_furnace',
  'minecraft:smoker',
  'minecraft:crafter',
  'minecraft:composter',
  'minecraft:brewing_stand',
  'minecraft:chiseled_bookshelf',
  'minecraft:jukebox',
  'minecraft:decorated_pot',
  'minecraft:rail',
  'minecraft:powered_rail',
  'minecraft:detector_rail',
  'minecraft:activator_rail',
  'minecraft:shulker_box',
]);

function isValidHopperTarget(name: string): boolean {
  return VALID_HOPPER_TARGETS.has(name) || name.endsWith('_shulker_box');
}

const IMMOVABLE_BLOCKS = new Set([
  'minecraft:obsidian',
  'minecraft:crying_obsidian',
  'minecraft:bedrock',
  'minecraft:reinforced_deepslate',
  'minecraft:chest',
  'minecraft:trapped_chest',
  'minecraft:ender_chest',
  'minecraft:barrel',
  'minecraft:hopper',
  'minecraft:dropper',
  'minecraft:dispenser',
  'minecraft:furnace',
  'minecraft:blast_furnace',
  'minecraft:smoker',
  'minecraft:crafter',
  'minecraft:spawner',
  'minecraft:trial_spawner',
  'minecraft:vault',
  'minecraft:enchanting_table',
  'minecraft:brewing_stand',
  'minecraft:beacon',
]);

const HORIZONTAL_DIRS: HorizontalDir[] = ['north', 'east', 'south', 'west'];

export function lintRedstone(grid: VoxelGrid, _registry: BlockRegistry): LintIssue[] {
  const issues: LintIssue[] = [];

  grid.forEachNonAir((x, y, z, state) => {
    const n = state.name;

    // 1. Hopper output validation (ignore intentional sideways lock-reading hoppers? Wait:
    // In ImpulseSV sorters, the filter hopper points sideways into a comparator OR solid wall intentionally!
    // Wait: let's check if target is AIR or solid stone! Actually in ImpulseSV sorters, filter hoppers
    // point into the back wall or comparator so items NEVER drain out; whereas pointing into AIR is
    // almost always a bug, and pointing into a random stone block triggers a gentle warning EXCEPT if a
    // comparator reads it! Look how smart that check is: only warn on solid block if NO comparator sits beside it!)
    if (n === 'minecraft:hopper') {
      const facing = (state.properties.facing ?? 'down') as Dir6;
      const [dx, dy, dz] = dirOffset(facing);
      const tx = x + dx;
      const ty = y + dy;
      const tz = z + dz;
      if (grid.inBounds(tx, ty, tz)) {
        const target = grid.getName(tx, ty, tz);
        if (!isValidHopperTarget(target)) {
          // Check if a comparator is reading this hopper from any horizontal side
          const readByComparator = HORIZONTAL_DIRS.some((d) => {
            const [cx, , cz] = dirOffset(d);
            const nb = grid.get(x + cx, y, z + cz);
            return nb.name === 'minecraft:comparator';
          });
          if (!readByComparator) {
            issues.push({
              severity: 'warning',
              code: 'HOPPER_INVALID_TARGET',
              pos: [x, y, z],
              block: n,
              message: `Hopper[facing=${facing}] at [${x}, ${y}, ${z}] points into ${target} at [${tx}, ${ty}, ${tz}], which is not an inventory container.`,
              suggestion: 'Point the hopper into a chest, barrel, hopper, crafter, or use hopper_chain.',
            });
          }
        }
      }
    }

    // 2. Uncontained source/flowing fluid check
    if ((n === 'minecraft:water' || n === 'minecraft:lava') && state.properties.level === '0') {
      const below = y > 0 ? grid.getName(x, y - 1, z) : 'minecraft:stone';
      const belowSolid = !isAirName(below) && below !== 'minecraft:water' && below !== 'minecraft:lava';
      if (belowSolid) {
        for (const dir of HORIZONTAL_DIRS) {
          const [dx, , dz] = dirOffset(dir);
          const nx = x + dx;
          const nz = z + dz;
          if (!grid.inBounds(nx, y, nz)) continue;
          if (isAirName(grid.getName(nx, y, nz))) {
            issues.push({
              severity: 'warning',
              code: 'UNCONTAINED_FLUID',
              pos: [x, y, z],
              block: n,
              message: `${n} source at [${x}, ${y}, ${z}] sits on a solid floor adjacent to air at [${nx}, ${y}, ${nz}] and will spill.`,
              suggestion: `Enclose [${nx}, ${y}, ${nz}] with a solid block/glass/sign or continue a water_stream channel.`,
            });
            break;
          }
        }
      }
    }

    // 3. Piston pushing directly into immovable block
    if (n === 'minecraft:piston' || n === 'minecraft:sticky_piston') {
      const facing = (state.properties.facing ?? 'north') as Dir6;
      const [dx, dy, dz] = dirOffset(facing);
      const tx = x + dx;
      const ty = y + dy;
      const tz = z + dz;
      if (grid.inBounds(tx, ty, tz)) {
        const target = grid.getName(tx, ty, tz);
        if (IMMOVABLE_BLOCKS.has(target) || target.endsWith('_shulker_box')) {
          issues.push({
            severity: 'error',
            code: 'PISTON_IMMOVABLE_BLOCK',
            pos: [x, y, z],
            block: n,
            message: `${n}[facing=${facing}] at [${x}, ${y}, ${z}] faces immovable block ${target} at [${tx}, ${ty}, ${tz}].`,
            suggestion: 'Move the immovable block or rotate piston facing.',
          });
        }
      }
    }
  });

  return issues;
}
