import type { Dir6, HorizontalDir, LintIssue, Vec3 } from '../types.ts';
import type { BlockRegistry } from '../registry/block-registry.ts';
import { dirOffset } from '../registry/transform.ts';
import { isFullSolidCube, isRedstoneConductor } from '../compiler/auto-state.ts';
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
  'minecraft:barrier',
  'minecraft:lodestone',
  'minecraft:respawn_anchor',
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
  'minecraft:jukebox',
  'minecraft:lectern',
  'minecraft:campfire',
  'minecraft:soul_campfire',
  'minecraft:sculk_sensor',
  'minecraft:calibrated_sculk_sensor',
  'minecraft:sculk_shrieker',
  'minecraft:sculk_catalyst',
  'minecraft:beehive',
  'minecraft:bee_nest',
  'minecraft:bell',
  'minecraft:conduit',
  'minecraft:chiseled_bookshelf',
  'minecraft:decorated_pot',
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

    // 3. Piston pushing directly into immovable block (note: shulker boxes are PushReaction.DESTROY in Java!)
    if (n === 'minecraft:piston' || n === 'minecraft:sticky_piston') {
      const facing = (state.properties.facing ?? 'north') as Dir6;
      const [dx, dy, dz] = dirOffset(facing);
      const tx = x + dx;
      const ty = y + dy;
      const tz = z + dz;
      if (grid.inBounds(tx, ty, tz)) {
        const target = grid.getName(tx, ty, tz);
        if (IMMOVABLE_BLOCKS.has(target)) {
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

    // 4. Water/lava colliding with washable redstone components (fluids flow horizontally & DOWN, never UP!)
    if (n === 'minecraft:water' || n === 'minecraft:lava') {
      const dirsFlow: Vec3[] = [
        [1, 0, 0],
        [-1, 0, 0],
        [0, -1, 0],
        [0, 0, 1],
        [0, 0, -1],
      ];
      for (const [dx, dy, dz] of dirsFlow) {
        const nx = x + dx;
        const ny = y + dy;
        const nz = z + dz;
        if (!grid.inBounds(nx, ny, nz)) continue;
        const nbName = grid.getName(nx, ny, nz);
        const isWashable =
          nbName === 'minecraft:redstone_wire' ||
          nbName === 'minecraft:repeater' ||
          nbName === 'minecraft:comparator' ||
          nbName === 'minecraft:redstone_torch' ||
          nbName === 'minecraft:redstone_wall_torch' ||
          nbName === 'minecraft:lever' ||
          nbName.endsWith('_button') ||
          nbName.endsWith('_pressure_plate');
        if (isWashable) {
          issues.push({
            severity: 'error',
            code: 'FLUID_REDSTONE_HAZARD',
            pos: [nx, ny, nz],
            block: nbName,
            message: `${n} at [${x}, ${y}, ${z}] sits directly against fragile redstone component ${nbName} at [${nx}, ${ny}, ${nz}] and will wash it away.`,
            suggestion: `Separate fluids from fragile redstone blocks with a solid wall or glass block.`,
          });
        }
      }
    }
  });

  // 5. Redstone dust >15-block decay without repeater/source re-amplification
  const POWER_SOURCES = new Set([
    'minecraft:redstone_torch',
    'minecraft:redstone_wall_torch',
    'minecraft:redstone_block',
    'minecraft:repeater',
    'minecraft:comparator',
    'minecraft:observer',
    'minecraft:lever',
    'minecraft:target',
    'minecraft:daylight_detector',
    'minecraft:trapped_chest',
    'minecraft:tripwire_hook',
    'minecraft:detector_rail',
    'minecraft:lectern',
    'minecraft:sculk_sensor',
    'minecraft:calibrated_sculk_sensor',
  ]);
  const isPowerSource = (name: string) =>
    POWER_SOURCES.has(name) || name.endsWith('_button') || name.endsWith('_pressure_plate');

  const wireDist = new Map<number, number>();
  const wireQueue: Vec3[] = [];
  const wireNodes: Vec3[] = [];

  grid.forEachNonAir((x, y, z, state) => {
    if (state.name !== 'minecraft:redstone_wire') return;
    wireNodes.push([x, y, z]);
    // Seed wires adjacent (or adjacent via powered solid block) to any power/repeater source at distance 1
    let touchesSource = false;
    const adjDirs: Vec3[] = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];
    for (const [dx, dy, dz] of adjDirs) {
      const nx = x + dx;
      const ny = y + dy;
      const nz = z + dz;
      if (!grid.inBounds(nx, ny, nz)) continue;
      const nb = grid.get(nx, ny, nz);
      if (isPowerSource(nb.name)) {
        touchesSource = true;
        break;
      }
      // Solid block powered orthogonally by torch/repeater/observer/lever/button/pressure plate
      if (isFullSolidCube(nb)) {
        for (const [bx, by, bz] of adjDirs) {
          const px = nx + bx;
          const py = ny + by;
          const pz = nz + bz;
          if (!grid.inBounds(px, py, pz)) continue;
          if (isPowerSource(grid.getName(px, py, pz))) {
            touchesSource = true;
            break;
          }
        }
        if (touchesSource) break;
      }
    }
    if (touchesSource) {
      wireDist.set(grid.index(x, y, z), 1);
      wireQueue.push([x, y, z]);
    }
  });

  if (wireNodes.length > 0) {
    // BFS along connected redstone wire paths (same y or 1-step climb/drop)
    let wqHead = 0;
    while (wqHead < wireQueue.length) {
      const [x, y, z] = wireQueue[wqHead++];
      const d = wireDist.get(grid.index(x, y, z)) ?? 0;
      for (const dir of HORIZONTAL_DIRS) {
        const [ox, , oz] = dirOffset(dir);
        for (const dy of [-1, 0, 1]) {
          const nx = x + ox;
          const ny = y + dy;
          const nz = z + oz;
          if (!grid.inBounds(nx, ny, nz)) continue;
          if (grid.getName(nx, ny, nz) !== 'minecraft:redstone_wire') continue;
          // Same level always connects; +1/-1 connects if upper-corner space above lower wire isn't a conductor cutting it
          const lowerY = Math.min(y, ny);
          const lowX = dy === 1 ? x : nx;
          const lowZ = dy === 1 ? z : nz;
          if (dy !== 0 && isRedstoneConductor(grid.get(lowX, lowerY + 1, lowZ))) continue;

          const nIdx = grid.index(nx, ny, nz);
          const prevDist = wireDist.get(nIdx);
          if (prevDist === undefined || d + 1 < prevDist) {
            wireDist.set(nIdx, d + 1);
            wireQueue.push([nx, ny, nz]);
          }
        }
      }
    }

    let overlengthWarned = false;
    for (const [wx, wy, wz] of wireNodes) {
      const dist = wireDist.get(grid.index(wx, wy, wz)) ?? -1;
      if (dist > 15 && !overlengthWarned) {
        overlengthWarned = true;
        issues.push({
          severity: 'warning',
          code: 'REDSTONE_SIGNAL_OVERLENGTH',
          pos: [wx, wy, wz],
          block: 'minecraft:redstone_wire',
          message: `Redstone dust at [${wx}, ${wy}, ${wz}] is ${dist} blocks from its nearest source/repeater (>15 max signal length).`,
          suggestion: 'Insert a repeater along the wire before step 15 to boost signal back to 15.',
        });
      }
    }
  }

  // 6. Hopper Loop Detector (ignoring intentional comparator-read Etho hopper clocks)
  const hopperTargetIdx = new Map<number, { pos: Vec3; targetIdx: number }>();
  grid.forEachNonAir((x, y, z, state) => {
    if (state.name !== 'minecraft:hopper') return;
    const facing = (state.properties.facing ?? 'down') as Dir6;
    const [dx, dy, dz] = dirOffset(facing);
    const tx = x + dx;
    const ty = y + dy;
    const tz = z + dz;
    if (grid.inBounds(tx, ty, tz) && grid.getName(tx, ty, tz) === 'minecraft:hopper') {
      hopperTargetIdx.set(grid.index(x, y, z), {
        pos: [x, y, z],
        targetIdx: grid.index(tx, ty, tz),
      });
    }
  });

  const reportedLoops = new Set<number>();
  for (const [startIdx, info] of hopperTargetIdx) {
    if (reportedLoops.has(startIdx)) continue;
    const seen = new Map<number, number>();
    let cur: number | undefined = startIdx;
    const path: number[] = [];
    while (cur !== undefined && !seen.has(cur)) {
      seen.set(cur, path.length);
      path.push(cur);
      cur = hopperTargetIdx.get(cur)?.targetIdx;
    }
    if (cur !== undefined && seen.has(cur)) {
      const cycleStart = seen.get(cur)!;
      const cycle = path.slice(cycleStart);
      if (cycle.length >= 2) {
        // Whitelist intentional 2-hopper Etho clocks read by an adjacent comparator
        const isEthoClock =
          cycle.length === 2 &&
          cycle.some((hIdx) => {
            const hPos = hopperTargetIdx.get(hIdx)!.pos;
            return HORIZONTAL_DIRS.some((d) => {
              const [cx, , cz] = dirOffset(d);
              return grid.inBounds(hPos[0] + cx, hPos[1], hPos[2] + cz) &&
                grid.getName(hPos[0] + cx, hPos[1], hPos[2] + cz) === 'minecraft:comparator';
            });
          });
        if (!isEthoClock) {
          for (const nodeIdx of cycle) reportedLoops.add(nodeIdx);
          issues.push({
            severity: 'warning',
            code: 'HOPPER_LOOP',
            pos: info.pos,
            block: 'minecraft:hopper',
            message: `Hopper at [${info.pos.join(', ')}] forms a ${cycle.length}-hopper circular loop that traps items forever.`,
            suggestion: 'Redirect the final hopper out to a chest, barrel, dropper, or water stream.',
          });
        } else {
          for (const nodeIdx of cycle) reportedLoops.add(nodeIdx);
        }
      }
    }
  }

  return issues;
}
