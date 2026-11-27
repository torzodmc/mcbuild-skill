import type { LintIssue, ResolvedPlacement, ResolvedSocket, Vec3 } from '../types.ts';
import type { CompiledAssembly, CompiledModuleCacheEntry } from './assembly-compiler.ts';
import { isFullSolidCube } from '../compiler/auto-state.ts';
import { dirOffset } from '../registry/transform.ts';
import { isAirName } from '../voxel-grid.ts';

function isCorridorPassable(blockName: string, state: { name: string; properties: Record<string, string> }): boolean {
  if (isAirName(blockName)) return true;
  if (blockName.endsWith('_door') || blockName.endsWith('_fence_gate')) return true;
  if (blockName.endsWith('_trapdoor') && state.properties.open === 'true') return true;
  if (
    blockName.endsWith('_carpet') ||
    blockName.endsWith('_sign') ||
    blockName.endsWith('_wall_sign') ||
    blockName.endsWith('_banner') ||
    blockName.endsWith('_wall_banner') ||
    blockName.endsWith('_pressure_plate') ||
    blockName.endsWith('_button') ||
    blockName.includes('torch')
  ) {
    return true;
  }
  return !isFullSolidCube(state);
}

export function lintAssembly(
  draft: Omit<CompiledAssembly, 'issues' | 'stats'>,
  moduleCache: Map<string, CompiledModuleCacheEntry>
): LintIssue[] {
  const issues: LintIssue[] = [];
  const { assembly, world, placements, overlapPairs, outOfBoundsPlacements } = draft;

  // Map placement IDs and first instance origin per module key for informative coordinates
  const placementById = new Map<string, ResolvedPlacement>();
  const firstPlacementForModule = new Map<string, ResolvedPlacement>();
  for (const pl of placements) {
    placementById.set(pl.id, pl);
    if (!firstPlacementForModule.has(pl.module)) {
      firstPlacementForModule.set(pl.module, pl);
    }
  }

  // 1. Per-module QA issues (deduplicated once per unique module file, translated to first placement coordinates)
  for (const [modKey, cacheEntry] of moduleCache.entries()) {
    if (cacheEntry.instanceCount === 0) continue;
    const firstPl = firstPlacementForModule.get(modKey);
    const origin = firstPl ? firstPl.at : ([0, 0, 0] as Vec3);
    for (const mIss of cacheEntry.issues) {
      issues.push({
        severity: mIss.severity,
        code: mIss.code,
        pos: [origin[0] + mIss.pos[0], origin[1] + mIss.pos[1], origin[2] + mIss.pos[2]],
        block: mIss.block,
        message: `[module:${modKey}] ${mIss.message}`,
        suggestion: mIss.suggestion,
      });
    }
  }

  // 2. Placement out-of-bounds checks
  for (const plId of outOfBoundsPlacements) {
    const pl = placementById.get(plId);
    issues.push({
      severity: 'error',
      code: 'PLACEMENT_OUT_OF_BOUNDS',
      pos: pl ? pl.at : [0, 0, 0],
      message: `Placement "${plId}" (${pl ? `${pl.from.join(',')}..${pl.to.join(',')}` : 'unknown'}) extends outside assembly size ${world.size.join('x')}.`,
      suggestion: 'Increase assembly meta.size or shift the placement coordinate inward.',
    });
  }

  // 3. Unintended placement overlap warnings (>= 4 solid blocks colliding)
  for (const pair of overlapPairs) {
    if (pair.count >= 4) {
      issues.push({
        severity: 'warning',
        code: 'PLACEMENT_OVERLAP',
        pos: pair.pos,
        message: `Placements "${pair.a}" and "${pair.b}" overlap on ${pair.count} solid blocks near [${pair.pos.join(', ')}].`,
        suggestion: 'Adjust placement offset, set mask: "only_air", or mark overlapAllowed: true if intentional.',
      });
    }
  }

  // 4. Cross-module socket & seam walkthrough validation
  const resolveEndpoint = (ref: string): { placement: ResolvedPlacement; socket: ResolvedSocket } | null => {
    const dot = ref.lastIndexOf('.');
    if (dot <= 0) return null;
    const plId = ref.slice(0, dot);
    const sockId = ref.slice(dot + 1);
    const pl = placementById.get(plId);
    if (!pl) return null;
    const socket = pl.sockets.find((s) => s.id === sockId);
    if (!socket) return null;
    return { placement: pl, socket };
  };

  for (const conn of assembly.connections) {
    const a = resolveEndpoint(conn.from);
    const b = resolveEndpoint(conn.to);
    if (!a || !b) {
      issues.push({
        severity: 'error',
        code: 'SOCKET_NOT_FOUND',
        pos: a ? a.socket.worldPos : b ? b.socket.worldPos : [0, 0, 0],
        message: `Connection "${conn.from}" -> "${conn.to}" references an unknown placement or socket id.`,
        suggestion: 'Check placement IDs (including _0, _1 suffixes for repeated placements) and module socket definitions.',
      });
      continue;
    }

    const pA = a.socket.worldPos;
    const pB = b.socket.worldPos;
    const dx = Math.abs(pA[0] - pB[0]);
    const dy = Math.abs(pA[1] - pB[1]);
    const dz = Math.abs(pA[2] - pB[2]);
    const horizDist = Math.hypot(dx, dz);

    // Adjacent sockets separated by up to (maxGap + 1) blocks (1 = directly touching faces across border)
    if (horizDist > conn.maxGap + 1.5 || dy > 1) {
      issues.push({
        severity: 'error',
        code: 'SOCKET_MISMATCH',
        pos: pA,
        message: `Socket connection "${conn.from}" [${pA.join(',')}] -> "${conn.to}" [${pB.join(',')}] is misaligned (horizontal dist=${horizDist.toFixed(1)}, dy=${dy}, maxGap=${conn.maxGap}).`,
        suggestion: 'Adjust placement coordinates or local module socket positions so doorway/walkway openings meet flush.',
      });
      continue;
    }

    // Verify unobstructed 1x2 player passage at both socket mouths and 1 step past them
    const [ax, , az] = dirOffset(a.socket.worldFacing);
    const [bx, , bz] = dirOffset(b.socket.worldFacing);
    const checkPoints: Vec3[] = [
      pA,
      [pA[0] + ax, pA[1], pA[2] + az],
      pB,
      [pB[0] + bx, pB[1], pB[2] + bz],
    ];

    let blockedPos: Vec3 | null = null;
    for (const pt of checkPoints) {
      const [px, py, pz] = pt;
      if (!world.inBounds(px, py, pz) || !world.inBounds(px, py + 1, pz)) continue;
      const stFeet = world.get(px, py, pz);
      const stHead = world.get(px, py + 1, pz);
      if (!isCorridorPassable(stFeet.name, stFeet) || !isCorridorPassable(stHead.name, stHead)) {
        blockedPos = pt;
        break;
      }
    }

    if (blockedPos) {
      issues.push({
        severity: 'error',
        code: 'SEAM_BLOCKED',
        pos: blockedPos,
        block: world.getName(blockedPos[0], blockedPos[1], blockedPos[2]),
        message: `Connected seam "${conn.from}" -> "${conn.to}" is blocked at [${blockedPos.join(',')}] by ${world.getName(blockedPos[0], blockedPos[1], blockedPos[2])}.`,
        suggestion: 'Carve the 1x2 doorway/wall-walk opening all the way to the outer module boundary.',
      });
    }
  }

  return issues;
}
