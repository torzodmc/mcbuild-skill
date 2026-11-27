import type {
  CanonicalBlockState,
  HorizontalDir,
  LintIssue,
  ResolvedZone,
  SpatialSummary,
  SpatialZoneStats,
  Vec3,
} from '../types.ts';
import type { BuildBlueprint } from '../schema.ts';
import type { BlockRegistry } from '../registry/block-registry.ts';
import { dirOffset, oppositeDir } from '../registry/transform.ts';
import { isFullSolidCube } from '../compiler/auto-state.ts';
import { VoxelGrid, isAirName } from '../voxel-grid.ts';

const HORIZONTAL_DIRS: HorizontalDir[] = ['north', 'east', 'south', 'west'];

export interface SpatialLintResult {
  issues: LintIssue[];
  summary: SpatialSummary;
  reachableMask: Uint8Array;
}

function isGlassOrTransparentBarrier(name: string): boolean {
  return (
    name === 'minecraft:glass' ||
    name === 'minecraft:tinted_glass' ||
    name.endsWith('_stained_glass') ||
    name === 'minecraft:glass_pane' ||
    name.endsWith('_stained_glass_pane') ||
    name === 'minecraft:iron_bars'
  );
}

function isEnclosureWallOrOpening(state: CanonicalBlockState): boolean {
  const n = state.name;
  if (isAirName(n)) return false;
  if (n.endsWith('_door') || n.endsWith('_fence_gate') || isGlassOrTransparentBarrier(n)) {
    return true;
  }
  if (isFullSolidCube(state)) return true;
  if (n.endsWith('_stairs') || n.endsWith('_slab') || n.endsWith('_wall') || n.endsWith('_fence')) {
    return true;
  }
  return false;
}

function isPassableForPlayer(state: CanonicalBlockState): boolean {
  const n = state.name;
  if (isAirName(n)) return true;
  if (n.endsWith('_door') || n.endsWith('_fence_gate')) return true;
  if (n.endsWith('_trapdoor') && state.properties.open === 'true') return true;
  if (
    n === 'minecraft:torch' ||
    n === 'minecraft:wall_torch' ||
    n === 'minecraft:soul_torch' ||
    n === 'minecraft:soul_wall_torch' ||
    n === 'minecraft:redstone_torch' ||
    n === 'minecraft:redstone_wall_torch' ||
    n === 'minecraft:ladder' ||
    n === 'minecraft:vine' ||
    n === 'minecraft:redstone_wire' ||
    n === 'minecraft:lever' ||
    n === 'minecraft:flower_pot' ||
    n === 'minecraft:tripwire'
  ) {
    return true;
  }
  if (
    n.endsWith('_sign') ||
    n.endsWith('_wall_sign') ||
    n.endsWith('_hanging_sign') ||
    n.endsWith('_banner') ||
    n.endsWith('_wall_banner') ||
    n.endsWith('_carpet') ||
    n.endsWith('_button') ||
    n.endsWith('_pressure_plate') ||
    n.endsWith('rail')
  ) {
    return true;
  }
  if (n === 'minecraft:lantern' || n === 'minecraft:soul_lantern') {
    // Allow walking under high chains/lanterns? No, lantern collides at head level unless minor, treat non-blocking? Wait: lanterns in doorways hit heads; keep false!
    return false;
  }
  return false;
}

function isWalkableFloor(state: CanonicalBlockState): boolean {
  const n = state.name;
  if (isAirName(n) || n === 'minecraft:water' || n === 'minecraft:lava') return false;
  if (isPassableForPlayer(state)) {
    // Carpets sit atop floor blocks; player stands IN the carpet voxel or atop solid floor below
    return false;
  }
  if (n.endsWith('_fence') || n.endsWith('_wall') || n.endsWith('_fence_gate')) return false;
  if (isFullSolidCube(state)) return true;
  if (n.endsWith('_stairs') || n.endsWith('_slab')) return true;
  if (
    n === 'minecraft:hopper' ||
    n === 'minecraft:chest' ||
    n === 'minecraft:trapped_chest' ||
    n === 'minecraft:ender_chest' ||
    n === 'minecraft:barrel' ||
    n === 'minecraft:enchanting_table' ||
    n === 'minecraft:lectern' ||
    n === 'minecraft:composter' ||
    n === 'minecraft:cauldron' ||
    n === 'minecraft:water_cauldron' ||
    n === 'minecraft:farmland' ||
    n === 'minecraft:dirt_path'
  ) {
    return true;
  }
  return false;
}

function isHalfStepFloor(state: CanonicalBlockState): boolean {
  const n = state.name;
  return (
    (n.endsWith('_stairs') && state.properties.half !== 'top') ||
    (n.endsWith('_slab') && state.properties.type !== 'double')
  );
}

function isSpawnableSurface(state: CanonicalBlockState): boolean {
  const n = state.name;
  if (isAirName(n) || isGlassOrTransparentBarrier(n)) return false;
  if (n.endsWith('_slab')) return state.properties.type === 'top' || state.properties.type === 'double';
  if (n.endsWith('_stairs')) return state.properties.half === 'top';
  if (n === 'minecraft:bedrock' || n.endsWith('_leaves')) return false;
  return isFullSolidCube(state);
}

function getBlockLightEmission(state: CanonicalBlockState): number {
  const n = state.name;
  if (
    n === 'minecraft:lantern' ||
    n === 'minecraft:glowstone' ||
    n === 'minecraft:sea_lantern' ||
    n === 'minecraft:shroomlight' ||
    n === 'minecraft:jack_o_lantern' ||
    n === 'minecraft:beacon' ||
    n === 'minecraft:conduit' ||
    n === 'minecraft:end_rod' ||
    n === 'minecraft:ochre_froglight' ||
    n === 'minecraft:verdant_froglight' ||
    n === 'minecraft:pearlescent_froglight' ||
    n === 'minecraft:campfire' ||
    n === 'minecraft:lava'
  ) {
    return 15;
  }
  if (n === 'minecraft:redstone_lamp') {
    return state.properties.lit === 'true' ? 15 : 0;
  }
  if (n === 'minecraft:torch' || n === 'minecraft:wall_torch') return 14;
  if (
    n === 'minecraft:soul_lantern' ||
    n === 'minecraft:soul_torch' ||
    n === 'minecraft:soul_wall_torch' ||
    n === 'minecraft:soul_campfire'
  ) {
    return 10;
  }
  if (n === 'minecraft:redstone_torch' || n === 'minecraft:redstone_wall_torch') return 7;
  if (n.endsWith('candle') && state.properties.lit === 'true') {
    const count = Number(state.properties.candles ?? '1');
    return Math.min(12, Math.max(3, count * 3));
  }
  if (n === 'minecraft:magma_block') return 3;
  return 0;
}

function isHeatOrChimneySource(name: string): boolean {
  return (
    name === 'minecraft:campfire' ||
    name === 'minecraft:soul_campfire' ||
    name === 'minecraft:furnace' ||
    name === 'minecraft:blast_furnace' ||
    name === 'minecraft:smoker' ||
    name === 'minecraft:fire' ||
    name === 'minecraft:soul_fire'
  );
}

function computeLightGrid(grid: VoxelGrid): Uint8Array {
  const [sx, sy, sz] = grid.size;
  const light = new Uint8Array(sx * sy * sz);
  const queueX: number[] = [];
  const queueY: number[] = [];
  const queueZ: number[] = [];

  grid.forEachNonAir((x, y, z, state) => {
    const emit = getBlockLightEmission(state);
    if (emit > 0) {
      const idx = grid.index(x, y, z);
      if (emit > light[idx]) {
        light[idx] = emit;
        queueX.push(x);
        queueY.push(y);
        queueZ.push(z);
      }
    }
  });

  const dirs6: Vec3[] = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];

  let head = 0;
  while (head < queueX.length) {
    const x = queueX[head];
    const y = queueY[head];
    const z = queueZ[head];
    head++;
    const curLight = light[grid.index(x, y, z)];
    if (curLight <= 1) continue;
    const nextLevel = curLight - 1;

    for (const [dx, dy, dz] of dirs6) {
      const nx = x + dx;
      const ny = y + dy;
      const nz = z + dz;
      if (!grid.inBounds(nx, ny, nz)) continue;
      const nbState = grid.get(nx, ny, nz);
      if (isFullSolidCube(nbState) && !isGlassOrTransparentBarrier(nbState.name)) continue;
      const nIdx = grid.index(nx, ny, nz);
      if (nextLevel > light[nIdx]) {
        light[nIdx] = nextLevel;
        queueX.push(nx);
        queueY.push(ny);
        queueZ.push(nz);
      }
    }
  }

  return light;
}

export function lintSpatial(
  grid: VoxelGrid,
  _registry: BlockRegistry,
  blueprint?: BuildBlueprint,
  zones?: Record<string, ResolvedZone>
): SpatialLintResult {
  const [sx, sy, sz] = grid.size;
  const issues: LintIssue[] = [];
  const totalVoxels = sx * sy * sz;
  const reachable = new Uint8Array(totalVoxels);
  const isTechnical = blueprint?.meta.mode === 'technical';

  const canStand = (x: number, feetY: number, z: number): boolean => {
    if (!grid.inBounds(x, feetY, z) || !grid.inBounds(x, feetY + 1, z)) return false;
    if (feetY <= 0) return false;
    const floorState = grid.get(x, feetY - 1, z);
    if (!isWalkableFloor(floorState)) return false;
    const feetState = grid.get(x, feetY, z);
    const headState = grid.get(x, feetY + 1, z);
    return isPassableForPlayer(feetState) && isPassableForPlayer(headState);
  };

  const canStandInPlace = (x: number, feetY: number, z: number): boolean => {
    if (!grid.inBounds(x, feetY, z) || !grid.inBounds(x, feetY + 1, z)) return false;
    return isPassableForPlayer(grid.get(x, feetY, z)) && isPassableForPlayer(grid.get(x, feetY + 1, z));
  };

  // --- 1. Exterior Door Check & 1x2 Walkability BFS Seeds ---
  const doorPositions: Array<{ pos: Vec3; facing: HorizontalDir }> = [];
  grid.forEachNonAir((x, y, z, state) => {
    if (state.name.endsWith('_door') && state.properties.half === 'lower') {
      const facing = (state.properties.facing as HorizontalDir | undefined) ?? 'south';
      doorPositions.push({ pos: [x, y, z], facing });
    }
  });

  const walkQueue: Vec3[] = [];
  const enqueueWalk = (x: number, feetY: number, z: number) => {
    if (!grid.inBounds(x, feetY, z)) return;
    const idx = grid.index(x, feetY, z);
    if (reachable[idx]) return;
    if (!canStand(x, feetY, z)) return;
    reachable[idx] = 1;
    walkQueue.push([x, feetY, z]);
  };

  for (const door of doorPositions) {
    const [dx, dy, dz] = door.pos;
    const [fx, , fz] = dirOffset(door.facing);
    const [bx, , bz] = dirOffset(oppositeDir(door.facing));

    const frontClear =
      canStandInPlace(dx + fx, dy, dz + fz) || canStandInPlace(dx + fx, dy - 1, dz + fz);
    const backClear =
      canStandInPlace(dx + bx, dy, dz + bz) || canStandInPlace(dx + bx, dy - 1, dz + bz);
    const doorItselfClear = canStand(dx, dy, dz);

    if (!doorItselfClear || !frontClear || !backClear) {
      issues.push({
        severity: 'error',
        code: 'DOOR_BLOCKED',
        pos: [dx, dy, dz],
        block: grid.getName(dx, dy, dz),
        message: `Doorway at [${dx}, ${dy}, ${dz}] lacks 1x2 clear entry/exit space on one or both sides.`,
        suggestion: 'Ensure at least 2 air blocks above floor on both the front and interior sides of every door.',
      });
    }

    enqueueWalk(dx, dy, dz);
    enqueueWalk(dx + fx, dy, dz + fz);
    enqueueWalk(dx + fx, dy - 1, dz + fz);
    enqueueWalk(dx + bx, dy, dz + bz);
    enqueueWalk(dx + bx, dy - 1, dz + bz);
  }

  // Fallback walkability seed when doors don't exist (open porch, pavilion, etc.)
  if (doorPositions.length === 0 && !isTechnical) {
    for (let z = 0; z < sz; z++) {
      for (let x = 0; x < sx; x++) {
        if (x === 0 || z === 0 || x === sx - 1 || z === sz - 1) {
          for (let y = 1; y <= Math.min(3, sy - 2); y++) {
            enqueueWalk(x, y, z);
          }
        }
      }
    }
  }

  // Run 1x2 Hitbox Walkability BFS
  let wHead = 0;
  while (wHead < walkQueue.length) {
    const [x, y, z] = walkQueue[wHead++];
    const curFloor = grid.get(x, y - 1, z);
    const curFeet = grid.get(x, y, z);

    // Ladder climbing vertically
    if (curFeet.name === 'minecraft:ladder') {
      if (y + 1 < sy - 1 && grid.getName(x, y + 1, z) === 'minecraft:ladder') {
        if (canStandInPlace(x, y + 1, z)) {
          const idxUp = grid.index(x, y + 1, z);
          if (!reachable[idxUp]) {
            reachable[idxUp] = 1;
            walkQueue.push([x, y + 1, z]);
          }
        }
      }
      if (y - 1 >= 1) enqueueWalk(x, y - 1, z);
    }

    for (const dir of HORIZONTAL_DIRS) {
      const [ox, , oz] = dirOffset(dir);
      const nx = x + ox;
      const nz = z + oz;
      if (!grid.inBounds(nx, y, nz)) continue;

      // Same-level step
      enqueueWalk(nx, y, nz);

      // Step up 1 block (stair/slab step-up or 1-block jump when headroom above source allows)
      if (y + 1 < sy - 1 && grid.inBounds(nx, y + 1, nz)) {
        const targetStep = grid.get(nx, y, nz);
        const canStep =
          isHalfStepFloor(targetStep) ||
          isHalfStepFloor(curFloor) ||
          (grid.inBounds(x, y + 2, z) && isPassableForPlayer(grid.get(x, y + 2, z)));
        if (canStep) {
          enqueueWalk(nx, y + 1, nz);
        }
      }

      // Step down 1..2 blocks safely
      if (y - 1 >= 1 && canStandInPlace(nx, y, nz)) {
        enqueueWalk(nx, y - 1, nz);
        if (y - 2 >= 1 && canStandInPlace(nx, y - 1, nz)) {
          enqueueWalk(nx, y - 2, nz);
        }
      }

      // Climb adjacent ladder
      if (grid.inBounds(nx, y, nz) && grid.getName(nx, y, nz) === 'minecraft:ladder' && canStandInPlace(nx, y, nz)) {
        const lIdx = grid.index(nx, y, nz);
        if (!reachable[lIdx]) {
          reachable[lIdx] = 1;
          walkQueue.push([nx, y, nz]);
        }
      }
    }
  }

  // --- 2. Two-Pass Sky-Leak Detector & Enclosed Interior Mapping ---
  // Pass 1: Identify direct vertical sky air cells & 2D-horizontally-enclosed air per Y slice
  const directSky = new Uint8Array(totalVoxels);
  const coveredXZ = new Uint8Array(sx * sz);
  for (let z = 0; z < sz; z++) {
    for (let x = 0; x < sx; x++) {
      let seenOverhead = false;
      for (let y = sy - 1; y >= 0; y--) {
        const st = grid.get(x, y, z);
        if (!isAirName(st.name)) {
          seenOverhead = true;
          if (y > 0) coveredXZ[x + z * sx] = 1;
        } else if (!seenOverhead) {
          directSky[grid.index(x, y, z)] = 1;
        }
      }
    }
  }

  const enclosed2D = new Uint8Array(totalVoxels);
  if (!isTechnical) {
    for (let y = 1; y < sy - 1; y++) {
      const outside2D = new Uint8Array(sx * sz);
      const q2: number[] = [];
      const trySeed2D = (px: number, pz: number) => {
        const i2 = px + pz * sx;
        if (outside2D[i2]) return;
        const st = grid.get(px, y, pz);
        if (isEnclosureWallOrOpening(st)) return;
        outside2D[i2] = 1;
        q2.push(i2);
      };
      for (let x = 0; x < sx; x++) {
        trySeed2D(x, 0);
        trySeed2D(x, sz - 1);
      }
      for (let z = 0; z < sz; z++) {
        trySeed2D(0, z);
        trySeed2D(sx - 1, z);
      }
      let h2 = 0;
      while (h2 < q2.length) {
        const i2 = q2[h2++];
        const cx = i2 % sx;
        const cz = Math.floor(i2 / sx);
        if (cx > 0) trySeed2D(cx - 1, cz);
        if (cx + 1 < sx) trySeed2D(cx + 1, cz);
        if (cz > 0) trySeed2D(cx, cz - 1);
        if (cz + 1 < sz) trySeed2D(cx, cz + 1);
      }
      for (let z = 1; z < sz - 1; z++) {
        for (let x = 1; x < sx - 1; x++) {
          const i2 = x + z * sx;
          if (!outside2D[i2]) {
            const st = grid.get(x, y, z);
            if (!isEnclosureWallOrOpening(st)) {
              enclosed2D[grid.index(x, y, z)] = 1;
            }
          }
        }
      }
    }
  }

  let roofLeaks = 0;
  if (!isTechnical) {
    // Group 2D-enclosed regions into 3D interior components (flooding horizontally/downward/upward through enclosed cells),
    // and check for open sky columns inside primarily-roofed components or 6-connected leaks to exterior.
    const visitedInterior = new Uint8Array(totalVoxels);
    const dirs6: Vec3[] = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];
    const reportedLeaks = new Set<string>();

    for (let y = 1; y < sy - 1; y++) {
      for (let z = 1; z < sz - 1; z++) {
        for (let x = 1; x < sx - 1; x++) {
          const startIdx = grid.index(x, y, z);
          if (!enclosed2D[startIdx] || visitedInterior[startIdx]) continue;

          // Collect connected component within enclosed2D
          const comp: Vec3[] = [];
          const q: Vec3[] = [[x, y, z]];
          visitedInterior[startIdx] = 1;
          let head = 0;
          let coveredCount = 0;
          const xzFootprint = new Map<string, Vec3>();

          while (head < q.length) {
            const [cx, cy, cz] = q[head++];
            comp.push([cx, cy, cz]);
            if (coveredXZ[cx + cz * sx]) coveredCount++;
            const xzKey = `${cx},${cz}`;
            if (!xzFootprint.has(xzKey) || cy > (xzFootprint.get(xzKey)![1])) {
              xzFootprint.set(xzKey, [cx, cy, cz]);
            }

            for (const [dx, dy, dz] of dirs6) {
              const nx = cx + dx;
              const ny = cy + dy;
              const nz = cz + dz;
              if (!grid.inBounds(nx, ny, nz)) continue;
              const nIdx = grid.index(nx, ny, nz);
              if (!enclosed2D[nIdx] || visitedInterior[nIdx]) continue;
              visitedInterior[nIdx] = 1;
              q.push([nx, ny, nz]);
            }
          }

          // Ignore open outdoor walled courtyards with mostly open sky (< 45% covered)
          const coveredRatio = comp.length > 0 ? coveredCount / comp.length : 0;
          if (comp.length < 4 || coveredRatio < 0.45) continue;

          // Check 1: Vertical sky leak straight above any cell in this roofed interior footprint
          for (const [, [cx, topEnclosedY, cz]] of xzFootprint) {
            if (!directSky[grid.index(cx, topEnclosedY, cz)]) continue;

            // Whitelist chimneys above campfire/furnace/fire
            let isChimney = false;
            for (let cy = topEnclosedY; cy >= 1; cy--) {
              if (isHeatOrChimneySource(grid.getName(cx, cy, cz))) {
                isChimney = true;
                break;
              }
            }
            if (isChimney) continue;

            // Locate highest rim voxel bordered by surrounding roof blocks
            let leakY = topEnclosedY;
            for (let scanY = Math.min(sy - 2, topEnclosedY + 24); scanY >= topEnclosedY; scanY--) {
              const hasRimNeighbor = HORIZONTAL_DIRS.some((d) => {
                const [ox, , oz] = dirOffset(d);
                return grid.inBounds(cx + ox, scanY, cz + oz) && !grid.isAir(cx + ox, scanY, cz + oz);
              });
              if (hasRimNeighbor && directSky[grid.index(cx, scanY, cz)]) {
                leakY = scanY;
                break;
              }
            }

            const key = `${cx},${leakY},${cz}`;
            if (!reportedLeaks.has(key) && roofLeaks < 20) {
              reportedLeaks.add(key);
              roofLeaks++;
              issues.push({
                severity: 'error',
                code: 'ROOF_OR_WALL_LEAK',
                pos: [cx, leakY, cz],
                message: `Watertight roof/ceiling leak at [${cx}, ${leakY}, ${cz}]: enclosed interior sees open sky.`,
                suggestion:
                  'Seal with solid backing (backingBlock), extend dormer cheek walls, or place glass/slab over this gap.',
              });
            }
          }

          // Check 2: 6-connected upward diagonal pinhole through shell (when directSky was blocked directly overhead)
          // Flood outward strictly UP (dy >= 0) and horizontally from top cells to see if air slips diagonally out through roof shell
          const shellVisited = new Set<number>();
          const shellQueue: Vec3[] = [];
          for (const cell of comp) {
            const idx = grid.index(cell[0], cell[1], cell[2]);
            shellVisited.add(idx);
            shellQueue.push(cell);
          }
          let sHead = 0;
          while (sHead < shellQueue.length) {
            const [cx, cy, cz] = shellQueue[sHead++];
            for (const [dx, dy, dz] of dirs6) {
              if (dy < 0 && !enclosed2D[grid.index(cx, cy, cz)]) continue;
              const nx = cx + dx;
              const ny = cy + dy;
              const nz = cz + dz;
              if (!grid.inBounds(nx, ny, nz)) continue;
              const nIdx = grid.index(nx, ny, nz);
              if (shellVisited.has(nIdx)) continue;
              const st = grid.get(nx, ny, nz);
              if (isEnclosureWallOrOpening(st)) continue;

              // Wait: only inspect transitions OUT of enclosed2D into roof shell (coveredXZ) that immediately hit directSky!
              if (!enclosed2D[nIdx] && !coveredXZ[cx + cz * sx] && !coveredXZ[nx + nz * sx]) continue;
              if (!enclosed2D[nIdx] && directSky[nIdx]) {
                // Whitelist chimneys above campfire/furnace/fire in 6-connected check as well
                let isChimney = false;
                for (let cy = ny; cy >= 1; cy--) {
                  if (isHeatOrChimneySource(grid.getName(nx, cy, nz))) {
                    isChimney = true;
                    break;
                  }
                }
                if (isChimney) continue;

                // Only flag if surrounded on >= 2 horizontal sides by roof/wall blocks (pinhole neck, not open front porch!)
                let rimSides = 0;
                for (const d of HORIZONTAL_DIRS) {
                  const [ox, , oz] = dirOffset(d);
                  if (grid.inBounds(nx + ox, ny, nz + oz) && !grid.isAir(nx + ox, ny, nz + oz)) {
                    rimSides++;
                  }
                }
                if (rimSides >= 2) {
                  const key = `${nx},${ny},${nz}`;
                  if (!reportedLeaks.has(key) && roofLeaks < 20) {
                    reportedLeaks.add(key);
                    roofLeaks++;
                    issues.push({
                      severity: 'error',
                      code: 'ROOF_OR_WALL_LEAK',
                      pos: [nx, ny, nz],
                      message: `6-connected roof/shell pinhole at [${nx}, ${ny}, ${nz}] leaks from enclosed interior to outside air.`,
                      suggestion: 'Add backingBlock under roof stairs or enable watertight cone/dome shell fill.',
                    });
                  }
                }
                continue;
              }
              if (enclosed2D[nIdx] || coveredXZ[nx + nz * sx]) {
                shellVisited.add(nIdx);
                shellQueue.push([nx, ny, nz]);
              }
            }
          }
        }
      }
    }
  }

  // --- 3. Staircase Headroom & Unreachability Check ---
  let staircasesChecked = 0;
  if (!isTechnical) {
    const reportedStairs = new Set<string>();
    const stairVisited = new Uint8Array(totalVoxels);

    grid.forEachNonAir((x, y, z, state) => {
      const n = state.name;
      if (!n.endsWith('_stairs') || state.properties.half === 'top') return;

      // Check headroom if any neighbor around this stair tread IS reachable by player, OR tread itself can be stood on
      const feetY = y + 1;
      const nearbyReachable =
        (grid.inBounds(x, feetY, z) && reachable[grid.index(x, feetY, z)] === 1) ||
        HORIZONTAL_DIRS.some((d) => {
          const [ox, , oz] = dirOffset(d);
          return (
            (grid.inBounds(x + ox, y, z + oz) && reachable[grid.index(x + ox, y, z + oz)] === 1) ||
            (grid.inBounds(x + ox, feetY, z + oz) && reachable[grid.index(x + ox, feetY, z + oz)] === 1)
          );
        });

      if (nearbyReachable && grid.inBounds(x, y + 2, z)) {
        const b1 = grid.get(x, y + 1, z);
        const b2 = grid.get(x, y + 2, z);
        if (!isPassableForPlayer(b1) || !isPassableForPlayer(b2)) {
          const key = `${x},${y},${z}`;
          if (!reportedStairs.has(key)) {
            reportedStairs.add(key);
            issues.push({
              severity: 'error',
              code: 'STAIR_HEADROOM_BLOCKED',
              pos: [x, y, z],
              block: n,
              message: `Staircase tread at [${x}, ${y}, ${z}] has blocked player headroom above it (${!isPassableForPlayer(b1) ? b1.name : b2.name}).`,
              suggestion: 'Clear at least 3 air blocks above every staircase tread or enable protectClearance.',
            });
          }
        }
      }

      // Check detached/unreachable interior climbing stair flights (>= 3 rising steps inside enclosed space)
      const idx = grid.index(x, y, z);
      if (stairVisited[idx]) return;
      const cluster: Vec3[] = [];
      const sq: Vec3[] = [[x, y, z]];
      stairVisited[idx] = 1;
      let sHead = 0;
      let anyReachable = false;
      let anyInsideEnclosed = false;
      let skyExposedCount = 0;
      let minY = y;
      let maxY = y;

      while (sHead < sq.length) {
        const [cx, cy, cz] = sq[sHead++];
        cluster.push([cx, cy, cz]);
        minY = Math.min(minY, cy);
        maxY = Math.max(maxY, cy);
        if (grid.inBounds(cx, cy + 1, cz)) {
          if (directSky[grid.index(cx, cy + 1, cz)]) skyExposedCount++;
          if (reachable[grid.index(cx, cy + 1, cz)]) anyReachable = true;
          if (enclosed2D[grid.index(cx, cy + 1, cz)]) anyInsideEnclosed = true;
        }
        for (let dy = -1; dy <= 1; dy++) {
          for (const d of HORIZONTAL_DIRS) {
            const [ox, , oz] = dirOffset(d);
            const nx = cx + ox;
            const ny = cy + dy;
            const nz = cz + oz;
            if (!grid.inBounds(nx, ny, nz)) continue;
            const nIdx = grid.index(nx, ny, nz);
            if (stairVisited[nIdx]) continue;
            const nb = grid.get(nx, ny, nz);
            if (nb.name.endsWith('_stairs') && nb.properties.half !== 'top') {
              stairVisited[nIdx] = 1;
              sq.push([nx, ny, nz]);
            }
          }
        }
      }

      const isRoofSlope = cluster.length >= 12 && skyExposedCount / cluster.length >= 0.35;
      if (!isRoofSlope && (anyInsideEnclosed || anyReachable) && cluster.length >= 2) {
        staircasesChecked++;
      }
      if (!isRoofSlope && anyInsideEnclosed && !anyReachable && maxY - minY >= 2 && cluster.length >= 3) {
        issues.push({
          severity: 'warning',
          code: 'STAIR_UNREACHABLE',
          pos: cluster[0],
          block: n,
          message: `Interior staircase flight (${cluster.length} treads, y=${minY}..${maxY}) is unreachable from exterior doors.`,
          suggestion: 'Connect its bottom landing to a walkable room/doorway or open blocked doorway.',
        });
      }
    });
  }

  // --- 4. Blocked Window Check ---
  let blockedWindows = 0;
  grid.forEachNonAir((x, y, z, state) => {
    const n = state.name;
    if (!isGlassOrTransparentBarrier(n) || n === 'minecraft:iron_bars') return;
    const isPane = n.endsWith('_pane');
    if (!isPane) return; // Check panes & stained glass panes explicitly where in-wall orientation is unambiguous

    const hasNSWall =
      grid.inBounds(x, y, z - 1) &&
      !grid.isAir(x, y, z - 1) &&
      grid.inBounds(x, y, z + 1) &&
      !grid.isAir(x, y, z + 1);
    const hasEWWall =
      grid.inBounds(x - 1, y, z) &&
      !grid.isAir(x - 1, y, z) &&
      grid.inBounds(x + 1, y, z) &&
      !grid.isAir(x + 1, y, z);

    const checkAxis = (ax: number, az: number, bx: number, bz: number) => {
      if (!grid.inBounds(x + ax, y, z + az) || !grid.inBounds(x + bx, y, z + bz)) return false;
      const sa = grid.get(x + ax, y, z + az);
      const sb = grid.get(x + bx, y, z + bz);
      const aAir = isAirName(sa.name);
      const bAir = isAirName(sb.name);
      const aSolid = isFullSolidCube(sa) && !isGlassOrTransparentBarrier(sa.name);
      const bSolid = isFullSolidCube(sb) && !isGlassOrTransparentBarrier(sb.name);
      return (aAir && bSolid) || (bAir && aSolid) || (aSolid && bSolid);
    };

    if (hasEWWall && !hasNSWall && checkAxis(0, -1, 0, 1)) {
      blockedWindows++;
      issues.push({
        severity: 'warning',
        code: 'WINDOW_BLOCKED',
        pos: [x, y, z],
        block: n,
        message: `Window pane ${n} at [${x}, ${y}, ${z}] has a solid opaque block directly against its north/south face.`,
        suggestion: 'Move bookshelves/walls away from the window pane or shift the window frame.',
      });
    } else if (hasNSWall && !hasEWWall && checkAxis(-1, 0, 1, 0)) {
      blockedWindows++;
      issues.push({
        severity: 'warning',
        code: 'WINDOW_BLOCKED',
        pos: [x, y, z],
        block: n,
        message: `Window pane ${n} at [${x}, ${y}, ${z}] has a solid opaque block directly against its east/west face.`,
        suggestion: 'Move bookshelves/walls away from the window pane or shift the window frame.',
      });
    }
  });

  // --- 5. Block-Light (0..15) Survival Mob-Spawn Check ---
  const light = computeLightGrid(grid);
  let darkClusterCount = 0;

  if (!isTechnical) {
    const darkVisited = new Uint8Array(totalVoxels);
    for (let y = 1; y < sy - 1; y++) {
      for (let z = 1; z < sz - 1; z++) {
        for (let x = 1; x < sx - 1; x++) {
          const idx = grid.index(x, y, z);
          if (darkVisited[idx]) continue;
          if (!enclosed2D[idx]) continue;
          if (!canStandInPlace(x, y, z)) continue;
          if (!isSpawnableSurface(grid.get(x, y - 1, z))) continue;
          if (light[idx] > 0) continue;

          // Group connected dark spawnable spots on nearby y levels
          const cluster: Vec3[] = [];
          const q: Vec3[] = [[x, y, z]];
          darkVisited[idx] = 1;
          let head = 0;
          while (head < q.length) {
            const [cx, cy, cz] = q[head++];
            cluster.push([cx, cy, cz]);
            for (const [ox, , oz] of HORIZONTAL_DIRS.map((d) => dirOffset(d))) {
              for (const dy of [-1, 0, 1]) {
                const nx = cx + ox;
                const ny = cy + dy;
                const nz = cz + oz;
                if (!grid.inBounds(nx, ny, nz) || ny <= 0 || ny >= sy - 1) continue;
                const nIdx = grid.index(nx, ny, nz);
                if (darkVisited[nIdx] || !enclosed2D[nIdx]) continue;
                if (!canStandInPlace(nx, ny, nz)) continue;
                if (!isSpawnableSurface(grid.get(nx, ny - 1, nz))) continue;
                if (light[nIdx] > 0) continue;
                darkVisited[nIdx] = 1;
                q.push([nx, ny, nz]);
              }
            }
          }

          if (cluster.length >= 4) {
            darkClusterCount++;
            const mid = cluster[Math.floor(cluster.length / 2)];
            issues.push({
              severity: 'warning',
              code: 'DARK_INDOOR_SPAWN',
              pos: mid,
              message: `Dark unlit indoor spawn cluster (${cluster.length} spawnable floor blocks at block-light 0 around [${mid.join(', ')}]).`,
              suggestion: 'Place lanterns, torches, candles, or glowstone to bring indoor floor light above 0.',
            });
          }
        }
      }
    }
  }

  // --- 6. Zone-Level Stats & Unreachable Room Warnings ---
  let reachableTiles = 0;
  for (let i = 0; i < totalVoxels; i++) {
    if (reachable[i]) reachableTiles++;
  }

  let unreachableRooms = 0;
  const zoneStatsList: SpatialZoneStats[] = [];
  if (zones) {
    for (const [zoneName, zone] of Object.entries(zones)) {
      const [x0, y0, z0] = zone.from;
      const [x1, y1, z1] = zone.to;
      let volume = 0;
      let airCount = 0;
      let reachableFloorTiles = 0;
      let darkSpawnTiles = 0;

      for (let y = Math.max(0, y0); y <= Math.min(sy - 1, y1); y++) {
        for (let z = Math.max(0, z0); z <= Math.min(sz - 1, z1); z++) {
          for (let x = Math.max(0, x0); x <= Math.min(sx - 1, x1); x++) {
            volume++;
            const idx = grid.index(x, y, z);
            if (grid.isAir(x, y, z)) airCount++;
            if (reachable[idx] && !grid.getName(x, y, z).endsWith('_door') && !grid.getName(x, y, z).endsWith('_fence_gate')) {
              reachableFloorTiles++;
            }
            if (
              enclosed2D[idx] &&
              canStandInPlace(x, y, z) &&
              y > 0 &&
              isSpawnableSurface(grid.get(x, y - 1, z)) &&
              light[idx] === 0
            ) {
              darkSpawnTiles++;
            }
          }
        }
      }

      const airRatio = volume > 0 ? airCount / volume : 0;
      const centerPos: Vec3 = [
        Math.floor((x0 + x1) / 2),
        Math.min(sy - 1, y0 + 1),
        Math.floor((z0 + z1) / 2),
      ];

      zoneStatsList.push({
        name: zoneName,
        kind: zone.kind,
        from: zone.from,
        to: zone.to,
        reachableFloorTiles,
        darkSpawnTiles,
      });

      const checkReach = !isTechnical && (zone.kind === 'room' || zone.kind === 'hallway');
      if (checkReach && reachableFloorTiles === 0 && doorPositions.length > 0) {
        unreachableRooms++;
        issues.push({
          severity: 'warning',
          code: 'UNREACHABLE_ROOM',
          pos: centerPos,
          message: `Zone "${zoneName}" (${zone.kind}) has no 1x2 walkable path from any exterior door.`,
          suggestion: `Add a doorway, archway, stairs_run, or spiral_stairs landing leading into zone "${zoneName}".`,
        });
      }
      if (checkReach && zone.kind === 'room' && volume >= 64 && airRatio > 0.94) {
        issues.push({
          severity: 'warning',
          code: 'SPARSE_INTERIOR',
          pos: centerPos,
          message: `Room zone "${zoneName}" is ${(airRatio * 100).toFixed(1)}% empty air (missing interior furniture/decor).`,
          suggestion: 'Furnish the room with tables, shelving, storage, seating, carpets, or lighting.',
        });
      }
    }
  }

  return {
    issues,
    reachableMask: reachable,
    summary: {
      reachableTiles,
      staircasesChecked,
      unreachableRooms,
      skyLeakCount: roofLeaks,
      blockedWindowCount: blockedWindows,
      darkClustersCount: darkClusterCount,
      zones: zoneStatsList,
    },
  };
}

export function lintSpatialIssues(
  grid: VoxelGrid,
  registry: BlockRegistry,
  blueprint?: BuildBlueprint,
  zones?: Record<string, ResolvedZone>
): LintIssue[] {
  return lintSpatial(grid, registry, blueprint, zones).issues;
}
