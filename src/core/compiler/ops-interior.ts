import type { z } from 'zod';
import { evalIntExpr } from '../expr.ts';
import type {
  BuildOp,
  ComponentDef,
  LayersOpSchema,
  PlaceInZoneOpSchema,
  ResolvedOp,
  RoomTrimOpSchema,
  ZoneAnchorSchema,
} from '../schema.ts';
import type {
  HorizontalDir,
  MirrorAxis,
  ResolvedZone,
  Rotation,
  Vec3,
  VoxelVolume,
} from '../types.ts';
import {
  dirOffset,
  oppositeDir,
  rotateHorizontalDir,
  transformBlockState,
  transformCoord,
  transformSize,
} from '../registry/transform.ts';
import { AIR_STATE, isAirName } from '../voxel-grid.ts';
import type { CompileContext } from './compile-context.ts';
import { executePlaceOp, type OpRunnerFn } from './ops-composition.ts';

type LayersOp = ResolvedOp<z.infer<typeof LayersOpSchema>>;
type PlaceInZoneOpRaw = z.infer<typeof PlaceInZoneOpSchema>;
type RoomTrimOpRaw = z.infer<typeof RoomTrimOpSchema>;
export type ZoneAnchor = z.infer<typeof ZoneAnchorSchema>;

export function isWindowBlockName(name: string): boolean {
  return (
    name === 'minecraft:glass' ||
    name === 'minecraft:tinted_glass' ||
    name.endsWith('_stained_glass') ||
    name === 'minecraft:glass_pane' ||
    name.endsWith('_stained_glass_pane') ||
    name === 'minecraft:iron_bars'
  );
}

export function isDoorOrOpeningBlockName(name: string): boolean {
  return name.endsWith('_door') || name.endsWith('_fence_gate');
}

export function isStairBlockName(name: string): boolean {
  return name.endsWith('_stairs');
}

function isWalkableFloorStair(state: { name: string; properties: Record<string, string> }): boolean {
  return state.name.endsWith('_stairs') && state.properties.half !== 'top';
}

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

export interface WallFeatureSpan {
  start: number;
  end: number;
  kind: 'solid' | 'window' | 'opening';
}

export interface ZoneWallAnalysis {
  side: HorizontalDir;
  /** World X (east/west) or Z (north/south) coordinate of the wall plane */
  wallCoord: number;
  /** World X or Z coordinate immediately inside the room adjacent to this wall */
  innerCoord: number;
  hasShellWall: boolean;
  /** Keys are `"x,z"` for interior floor cells directly adjacent to a window on this wall */
  windowInteriorKeys: Set<string>;
  /** Keys are `"x,z"` for interior floor cells directly adjacent to a door/opening on this wall */
  openingInteriorKeys: Set<string>;
  spans: WallFeatureSpan[];
}

export interface ZoneShellAnalysis {
  zone: ResolvedZone;
  /** True standing air Y directly above the floor slab */
  floorY: number;
  /** Y coordinate of the solid floor slab directly beneath standing space */
  floorDeckY: number;
  innerMinX: number;
  innerMaxX: number;
  innerMinZ: number;
  innerMaxZ: number;
  minCeilY: number;
  maxCeilY: number;
  walls: Record<HorizontalDir, ZoneWallAnalysis>;
  /** World-space `"x,z"` cells immediately in front of any window */
  windowAdjKeys: Set<string>;
  /** World-space `"x,z"` cells forming doorways or 2-block doorway aprons */
  openingApronKeys: Set<string>;
  /** World-space `"x,z"` cells containing stairs inside the zone */
  stairKeys: Set<string>;
  /** Returns the Y coordinate of the first solid ceiling block above (x, z), or zone.to[1] + 1 if open */
  ceilingYAt(x: number, z: number): number;
}

function xzKey(x: number, z: number): string {
  return `${x},${z}`;
}

function isCeilingBlocker(name: string): boolean {
  if (isAirName(name)) return false;
  if (
    name === 'minecraft:chain' ||
    name === 'minecraft:lantern' ||
    name === 'minecraft:soul_lantern' ||
    name.includes('torch') ||
    name.endsWith('_carpet') ||
    name.endsWith('_banner') ||
    name.endsWith('_sign') ||
    name.endsWith('candle') ||
    name === 'minecraft:end_rod'
  ) {
    return false;
  }
  return true;
}

/**
 * Scans the real compiled VoxelVolume inside & along a zone's perimeter to discover
 * exact inner wall planes, windows, doorways, staircases, and local ceiling heights
 * (including sloped gable/hip roofs!).
 */
export function analyzeZoneShell(grid: VoxelVolume, zone: ResolvedZone): ZoneShellAnalysis {
  const [x0, y0, z0] = zone.from;
  const [x1, y1, z1] = zone.to;
  const rawFloorY = zone.floorY ?? y0;
  const scanTopY = Math.min(grid.size[1] - 1, Math.max(y1, rawFloorY + 2));

  // First detect rough inner horizontal bounds at rawFloorY + 1 (always above floor slab!)
  const probeWallTopY = Math.min(scanTopY, rawFloorY + 3);
  const probeWallStartY = Math.min(probeWallTopY, rawFloorY + 1);
  const hasWallOnPlane = (side: HorizontalDir): boolean => {
    let total = 0;
    let nonAir = 0;
    if (side === 'north' || side === 'south') {
      const wz = side === 'north' ? z0 : z1;
      for (let x = x0 + 1; x <= x1 - 1; x++) {
        for (let y = probeWallStartY; y <= probeWallTopY; y++) {
          total++;
          if (grid.inBounds(x, y, wz) && !grid.isAir(x, y, wz)) nonAir++;
        }
      }
    } else {
      const wx = side === 'west' ? x0 : x1;
      for (let z = z0 + 1; z <= z1 - 1; z++) {
        for (let y = probeWallStartY; y <= probeWallTopY; y++) {
          total++;
          if (grid.inBounds(wx, y, z) && !grid.isAir(wx, y, z)) nonAir++;
        }
      }
    }
    return total > 0 && nonAir / total >= 0.35;
  };

  const hasNorth = z1 - z0 >= 2 && hasWallOnPlane('north');
  const hasSouth = z1 - z0 >= 2 && hasWallOnPlane('south');
  const hasWest = x1 - x0 >= 2 && hasWallOnPlane('west');
  const hasEast = x1 - x0 >= 2 && hasWallOnPlane('east');

  const innerMinX = hasWest ? x0 + 1 : x0;
  const innerMaxX = hasEast ? x1 - 1 : x1;
  const innerMinZ = hasNorth ? z0 + 1 : z0;
  const innerMaxZ = hasSouth ? z1 - 1 : z1;

  // Auto-detect whether rawFloorY is the SOLID floor deck or the STANDING air above it!
  let floorDeckY = rawFloorY - 1;
  let floorY = rawFloorY;
  {
    let sampleTotal = 0;
    let solidAtRaw = 0;
    let passableAboveRaw = 0;
    for (let z = innerMinZ; z <= innerMaxZ; z++) {
      for (let x = innerMinX; x <= innerMaxX; x++) {
        if (!grid.inBounds(x, rawFloorY, z)) continue;
        sampleTotal++;
        const stRaw = grid.get(x, rawFloorY, z);
        if (!isAirName(stRaw.name) && !stRaw.name.endsWith('_carpet') && !isDoorOrOpeningBlockName(stRaw.name)) {
          solidAtRaw++;
        }
        if (grid.inBounds(x, rawFloorY + 1, z)) {
          const stAbove = grid.get(x, rawFloorY + 1, z);
          if (isAirName(stAbove.name) || stAbove.name.endsWith('_carpet')) {
            passableAboveRaw++;
          }
        }
      }
    }
    if (sampleTotal > 0 && solidAtRaw / sampleTotal >= 0.5 && passableAboveRaw / sampleTotal >= 0.5) {
      floorDeckY = rawFloorY;
      floorY = rawFloorY + 1;
    }
  }

  const windowAdjKeys = new Set<string>();
  const openingApronKeys = new Set<string>();
  const stairKeys = new Set<string>();

  // Scan actual walkable stair treads near floor level (NEVER upside-down half=top ceiling cornices!)
  const stairScanTopY = Math.min(scanTopY, floorY + 2);
  for (let y = floorY; y <= stairScanTopY; y++) {
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        if (!grid.inBounds(x, y, z)) continue;
        const st = grid.get(x, y, z);
        if (isWalkableFloorStair(st)) {
          // Only treat as staircase if either at floorY+1..floorY+2 OR adjacent to another ascending stair
          if (y > floorY) {
            stairKeys.add(xzKey(x, z));
          } else {
            let hasUpperNeighbor = false;
            for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              if (
                grid.inBounds(x + dx, y + 1, z + dz) &&
                isWalkableFloorStair(grid.get(x + dx, y + 1, z + dz))
              ) {
                hasUpperNeighbor = true;
                break;
              }
            }
            if (hasUpperNeighbor) {
              stairKeys.add(xzKey(x, z));
            }
          }
        }
      }
    }
  }

  // Register declared openings & their interior aprons
  for (const op of zone.openings ?? []) {
    const [ox, , oz] = op.pos;
    const [fx, , fz] = dirOffset(op.facing);
    const [bx, , bz] = dirOffset(oppositeDir(op.facing));
    if (op.kind === 'window') {
      windowAdjKeys.add(xzKey(ox, oz));
      windowAdjKeys.add(xzKey(ox + bx, oz + bz));
      windowAdjKeys.add(xzKey(ox + fx, oz + fz));
    } else {
      openingApronKeys.add(xzKey(ox, oz));
      openingApronKeys.add(xzKey(ox + fx, oz + fz));
      openingApronKeys.add(xzKey(ox + bx, oz + bz));
      openingApronKeys.add(xzKey(ox + bx * 2, oz + bz * 2));
      openingApronKeys.add(xzKey(ox + fx * 2, oz + fz * 2));
    }
  }

  // Analyze each wall plane (north, south, east, west) for windows, doors/archways, and solid spans
  const analyzeSide = (side: HorizontalDir, hasShellWall: boolean): ZoneWallAnalysis => {
    const wallCoord =
      side === 'north'
        ? hasShellWall
          ? z0
          : z0 - 1
        : side === 'south'
          ? hasShellWall
            ? z1
            : z1 + 1
          : side === 'west'
            ? hasShellWall
              ? x0
              : x0 - 1
            : hasShellWall
              ? x1
              : x1 + 1;
    const innerCoord =
      side === 'north'
        ? innerMinZ
        : side === 'south'
          ? innerMaxZ
          : side === 'west'
            ? innerMinX
            : innerMaxX;

    const windowInteriorKeys = new Set<string>();
    const openingInteriorKeys = new Set<string>();
    const alongStart = side === 'north' || side === 'south' ? innerMinX : innerMinZ;
    const alongEnd = side === 'north' || side === 'south' ? innerMaxX : innerMaxZ;
    const spans: WallFeatureSpan[] = [];

    let curKind: 'solid' | 'window' | 'opening' | null = null;
    let curStart = alongStart;

    for (let u = alongStart; u <= alongEnd; u++) {
      const wx = side === 'north' || side === 'south' ? u : wallCoord;
      const wz = side === 'north' || side === 'south' ? wallCoord : u;
      const ix = side === 'north' || side === 'south' ? u : innerCoord;
      const iz = side === 'north' || side === 'south' ? innerCoord : u;

      let hasWin = false;
      let hasDoor = false;
      let passableAtFeetAndHead = true;

      for (let y = floorY; y <= Math.min(scanTopY, floorY + 3); y++) {
        if (!grid.inBounds(wx, y, wz)) continue;
        const nm = grid.getName(wx, y, wz);
        if (isWindowBlockName(nm)) hasWin = true;
        if (isDoorOrOpeningBlockName(nm)) hasDoor = true;
        if (y <= floorY + 1 && !isAirName(nm) && !isDoorOrOpeningBlockName(nm)) {
          passableAtFeetAndHead = false;
        }
      }

      // Also check recessed windows 1 block outward (3-plane exterior windows)
      if (!hasWin) {
        const [ox, , oz] = dirOffset(side);
        for (let y = floorY + 1; y <= Math.min(scanTopY, floorY + 3); y++) {
          if (grid.inBounds(wx + ox, y, wz + oz) && isWindowBlockName(grid.getName(wx + ox, y, wz + oz))) {
            hasWin = true;
            break;
          }
        }
      }

      let cellKind: 'solid' | 'window' | 'opening' = 'solid';
      if (hasDoor || (hasShellWall && passableAtFeetAndHead && !hasWin) || openingApronKeys.has(xzKey(wx, wz))) {
        cellKind = 'opening';
        openingInteriorKeys.add(xzKey(ix, iz));
        openingApronKeys.add(xzKey(ix, iz));
        const [inDx, , inDz] = dirOffset(oppositeDir(side));
        openingApronKeys.add(xzKey(ix + inDx, iz + inDz));
      } else if (hasWin || windowAdjKeys.has(xzKey(ix, iz))) {
        cellKind = 'window';
        windowInteriorKeys.add(xzKey(ix, iz));
        windowAdjKeys.add(xzKey(ix, iz));
      }

      if (curKind === null) {
        curKind = cellKind;
        curStart = u;
      } else if (cellKind !== curKind) {
        spans.push({ start: curStart, end: u - 1, kind: curKind });
        curKind = cellKind;
        curStart = u;
      }
    }
    if (curKind !== null && alongStart <= alongEnd) {
      spans.push({ start: curStart, end: alongEnd, kind: curKind });
    }

    return {
      side,
      wallCoord,
      innerCoord,
      hasShellWall,
      windowInteriorKeys,
      openingInteriorKeys,
      spans,
    };
  };

  const walls: Record<HorizontalDir, ZoneWallAnalysis> = {
    north: analyzeSide('north', hasNorth),
    south: analyzeSide('south', hasSouth),
    east: analyzeSide('east', hasEast),
    west: analyzeSide('west', hasWest),
  };

  const ceilingYAt = (x: number, z: number): number => {
    const deckY = y1 + 1;
    // Standard flat ceiling deck directly above zone.to[1]
    if (grid.inBounds(x, deckY, z) && isCeilingBlocker(grid.getName(x, deckY, z))) {
      return deckY;
    }
    // Sloped / vaulted roof inside or above zone: find roof underside from top down so floor furniture & beams never fake a low ceiling!
    const maxScan = Math.min(grid.size[1] - 1, Math.max(y1 + 2, floorY + 12));
    let roofTop = -1;
    for (let y = maxScan; y >= floorY + 2; y--) {
      if (!grid.inBounds(x, y, z)) continue;
      if (isCeilingBlocker(grid.getName(x, y, z))) {
        roofTop = y;
        break;
      }
    }
    if (roofTop < 0) return deckY;
    // Walk downward through the roof shell thickness until reaching the interior airspace beneath the roof
    let roofUnderside = roofTop;
    for (let y = roofTop - 1; y >= floorY + 2; y--) {
      if (!grid.inBounds(x, y, z) || !isCeilingBlocker(grid.getName(x, y, z))) {
        break;
      }
      roofUnderside = y;
    }
    return roofUnderside;
  };

  let minCeilY = Infinity;
  let maxCeilY = 0;
  for (let z = innerMinZ; z <= innerMaxZ; z++) {
    for (let x = innerMinX; x <= innerMaxX; x++) {
      const cy = ceilingYAt(x, z);
      if (cy < minCeilY) minCeilY = cy;
      if (cy > maxCeilY) maxCeilY = cy;
    }
  }
  if (!Number.isFinite(minCeilY)) {
    minCeilY = y1 + 1;
    maxCeilY = y1 + 1;
  }

  return {
    zone,
    floorY,
    floorDeckY,
    innerMinX,
    innerMaxX,
    innerMinZ,
    innerMaxZ,
    minCeilY,
    maxCeilY,
    walls,
    windowAdjKeys,
    openingApronKeys,
    stairKeys,
    ceilingYAt,
  };
}

export function rotationToFace(fromDir: HorizontalDir, targetDir: HorizontalDir): Rotation {
  for (let steps = 0; steps < 4; steps++) {
    if (rotateHorizontalDir(fromDir, steps) === targetDir) {
      return (steps * 90) as Rotation;
    }
  }
  return 0;
}

function defaultDesiredFacingForAnchor(anchor: ZoneAnchor): HorizontalDir {
  switch (anchor) {
    case 'north_wall':
    case 'nw_corner':
    case 'ne_corner':
      return 'south';
    case 'south_wall':
    case 'sw_corner':
    case 'se_corner':
      return 'north';
    case 'east_wall':
      return 'west';
    case 'west_wall':
      return 'east';
    case 'center':
    case 'ceiling_center':
      return 'south';
  }
}

/**
 * Anchors any custom AI component cleanly inside a room zone:
 * - Auto-rotates the component so its `front` faces into the room
 * - Snaps flush against the actual inner wall / corner / floor / local ceiling (even sloped roofs!)
 * - Checks window & doorway collision masks and searches safe lateral shifts along the wall
 *   before emitting a clear `INTERIOR_ANCHOR_BLOCKED` warning instead of covering windows or blocking doors
 */
export function executePlaceInZoneOp(
  grid: VoxelVolume,
  op: PlaceInZoneOpRaw,
  ctx: CompileContext,
  seed: number,
  runOps: OpRunnerFn
): void {
  const zoneName = op.zone ?? ctx.activeZoneName;
  if (!zoneName) {
    throw new Error(
      `place_in_zone requires "zone" when used outside an in_zone block.`
    );
  }
  const zone = ctx.resolvedZones[zoneName];
  if (!zone) {
    throw new Error(
      `Unknown zone "${zoneName}" in place_in_zone. Defined zones: [${Object.keys(ctx.resolvedZones).join(', ')}]`
    );
  }
  const compDef = ctx.components[op.component];
  if (!compDef) {
    throw new Error(
      `Unknown component "${op.component}" in place_in_zone. Defined components: [${Object.keys(ctx.components).join(', ')}]`
    );
  }

  const comp = resolveComponentDefinition(compDef);
  const shell = analyzeZoneShell(grid, zone);

  const desiredFacing = op.front ?? defaultDesiredFacingForAnchor(op.anchor);
  const rotate = rotationToFace(comp.front, desiredFacing);
  const mirror: MirrorAxis = op.mirror ?? 'none';
  const [rw, rh, rd] = transformSize(comp.size, rotate);

  const offsetAlong = evalIntExpr(op.offsetAlong ?? 0, ctx.vars);
  const inset = evalIntExpr(op.inset ?? 0, ctx.vars);
  const yOffset = evalIntExpr(op.yOffset ?? 0, ctx.vars);
  const align = op.align ?? 'center';

  const alignCoord = (minC: number, maxC: number, span: number): number => {
    if (align === 'start') return minC + offsetAlong;
    if (align === 'end') return maxC - span + 1 + offsetAlong;
    return Math.floor((minC + maxC + 1 - span) / 2) + offsetAlong;
  };

  let ax = alignCoord(shell.innerMinX, shell.innerMaxX, rw);
  let az = alignCoord(shell.innerMinZ, shell.innerMaxZ, rd);
  let ay = shell.floorY + yOffset;

  // Grounding guard: if AI passed yOffset > 0 trying to compensate for floorY=deckY and the piece would float in air, snap it onto the real floor!
  if (op.anchor !== 'ceiling_center' && !op.allowFloating && yOffset > 0 && ay > shell.floorY) {
    let anySupportBelow = false;
    for (let dz = 0; dz < rd && !anySupportBelow; dz++) {
      for (let dx = 0; dx < rw && !anySupportBelow; dx++) {
        const sx = ax + dx;
        const sz = az + dz;
        if (grid.inBounds(sx, ay - 1, sz) && !grid.isAir(sx, ay - 1, sz)) {
          anySupportBelow = true;
        }
      }
    }
    if (!anySupportBelow) {
      ay = shell.floorY;
    }
  }

  switch (op.anchor) {
    case 'north_wall':
      az = shell.innerMinZ + inset;
      break;
    case 'south_wall':
      az = shell.innerMaxZ - rd + 1 - inset;
      break;
    case 'west_wall':
      ax = shell.innerMinX + inset;
      break;
    case 'east_wall':
      ax = shell.innerMaxX - rw + 1 - inset;
      break;
    case 'nw_corner':
      ax = shell.innerMinX + inset + offsetAlong;
      az = shell.innerMinZ + inset;
      break;
    case 'ne_corner':
      ax = shell.innerMaxX - rw + 1 - inset + offsetAlong;
      az = shell.innerMinZ + inset;
      break;
    case 'sw_corner':
      ax = shell.innerMinX + inset + offsetAlong;
      az = shell.innerMaxZ - rd + 1 - inset;
      break;
    case 'se_corner':
      ax = shell.innerMaxX - rw + 1 - inset + offsetAlong;
      az = shell.innerMaxZ - rd + 1 - inset;
      break;
    case 'center':
      // ax & az already centered
      break;
    case 'ceiling_center': {
      let localMinCeil = Infinity;
      for (let dz = 0; dz < rd; dz++) {
        for (let dx = 0; dx < rw; dx++) {
          const cy = shell.ceilingYAt(ax + dx, az + dz);
          if (cy < localMinCeil) localMinCeil = cy;
        }
      }
      if (!Number.isFinite(localMinCeil)) localMinCeil = shell.minCeilY;
      ay = localMinCeil - rh + yOffset;
      break;
    }
  }

  const avoidWindows = op.avoidWindows !== false && op.anchor !== 'ceiling_center';
  const avoidOpenings = op.avoidOpenings !== false && op.anchor !== 'ceiling_center';

  const hasConflictAt = (candX: number, candZ: number): string | null => {
    if (
      candX < shell.innerMinX ||
      candX + rw - 1 > shell.innerMaxX ||
      candZ < shell.innerMinZ ||
      candZ + rd - 1 > shell.innerMaxZ
    ) {
      return 'out_of_inner_bounds';
    }
    for (let dz = 0; dz < rd; dz++) {
      for (let dx = 0; dx < rw; dx++) {
        const wx = candX + dx;
        const wz = candZ + dz;
        const key = xzKey(wx, wz);
        if (avoidOpenings && (shell.openingApronKeys.has(key) || shell.stairKeys.has(key))) {
          return 'opening_or_stair';
        }
        if (avoidWindows && shell.windowAdjKeys.has(key)) {
          // Only conflict if the component rises up to window height (floorY + 1 or higher)
          if (ay + rh - 1 >= shell.floorY + 1) {
            return 'window';
          }
        }
        // 3D Occupancy check: prevent mashing two pieces on top of each other into messy rubble!
        for (let dy = 0; dy < rh; dy++) {
          const wy = ay + dy;
          if (!grid.inBounds(wx, wy, wz)) continue;
          const existing = grid.getName(wx, wy, wz);
          if (!isAirName(existing) && !existing.endsWith('_carpet')) {
            return 'existing_furniture';
          }
        }
      }
    }
    return null;
  };

  let finalX = ax;
  let finalZ = az;
  let conflict = hasConflictAt(finalX, finalZ);

  if (conflict && (op.anchor === 'north_wall' || op.anchor === 'south_wall' || op.anchor === 'east_wall' || op.anchor === 'west_wall')) {
    const alongX = op.anchor === 'north_wall' || op.anchor === 'south_wall';
    const maxShift = alongX
      ? shell.innerMaxX - shell.innerMinX + 1
      : shell.innerMaxZ - shell.innerMinZ + 1;
    let found = false;
    for (let step = 1; step <= maxShift && !found; step++) {
      for (const dir of [1, -1]) {
        const cx = alongX ? ax + step * dir : ax;
        const cz = alongX ? az : az + step * dir;
        if (hasConflictAt(cx, cz) === null) {
          finalX = cx;
          finalZ = cz;
          conflict = null;
          found = true;
          break;
        }
      }
    }
  } else if (conflict === 'existing_furniture' && op.anchor === 'center') {
    const maxRad = Math.max(shell.innerMaxX - shell.innerMinX, shell.innerMaxZ - shell.innerMinZ);
    let found = false;
    for (let r = 1; r <= maxRad && !found; r++) {
      for (const [dx, dz] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, r], [r, -r], [-r, -r]]) {
        if (hasConflictAt(ax + dx, az + dz) === null) {
          finalX = ax + dx;
          finalZ = az + dz;
          conflict = null;
          found = true;
          break;
        }
      }
    }
  }

  if (conflict && conflict !== 'out_of_inner_bounds') {
    ctx.warnings.push({
      severity: 'warning',
      code: 'INTERIOR_ANCHOR_BLOCKED',
      pos: [finalX, ay, finalZ],
      message: `place_in_zone("${op.component}" @ ${op.anchor} in "${zoneName}") could not fit without blocking a ${conflict.replace(/_/g, ' ')} — placement skipped to keep the room clear.`,
      suggestion: 'Use a smaller custom component, pick another wall anchor, or set avoidWindows/avoidOpenings: false if intentional.',
    });
    return;
  }

  // Execute world-space placement cleanly (bypassing any outer in_zone originOffset since finalX/Y/Z are already world coordinates)
  const prevOrigin = ctx.originOffset;
  ctx.originOffset = [0, 0, 0];
  try {
    executePlaceOp(
      grid,
      {
        op: 'place',
        component: op.component,
        at: [finalX, ay, finalZ],
        rotate,
        mirror,
        mask: op.mask,
        seed,
      },
      ctx,
      seed,
      runOps
    );
  } finally {
    ctx.originOffset = prevOrigin;
  }
}

/**
 * Style-agnostic architectural surface trim inside a room zone:
 * adds optional floor borders, corner pillars, wainscoting/baseboards,
 * auto-aligned ceiling beams, and inward upside-down cornice stairs while
 * automatically skipping doors, archways, windows, and staircases.
 */
export function executeRoomTrimOp(
  grid: VoxelVolume,
  op: RoomTrimOpRaw,
  ctx: CompileContext,
  seed: number
): void {
  const zoneName = op.zone ?? ctx.activeZoneName;
  if (!zoneName) {
    throw new Error(`room_trim requires "zone" when used outside an in_zone block.`);
  }
  const zone = ctx.resolvedZones[zoneName];
  if (!zone) {
    throw new Error(
      `Unknown zone "${zoneName}" in room_trim. Defined zones: [${Object.keys(ctx.resolvedZones).join(', ')}]`
    );
  }

  const shell = analyzeZoneShell(grid, zone);
  const skipOpenings = op.skipOpenings !== false;
  const skipWindows = op.skipWindows !== false;
  const { innerMinX, innerMaxX, innerMinZ, innerMaxZ, floorY } = shell;
  if (innerMinX > innerMaxX || innerMinZ > innerMaxZ) return;

  const isBlockedXZ = (x: number, z: number, checkWin: boolean): boolean => {
    const k = xzKey(x, z);
    if (shell.stairKeys.has(k)) return true;
    if (skipOpenings && shell.openingApronKeys.has(k)) return true;
    if (checkWin && skipWindows && shell.windowAdjKeys.has(k)) return true;
    return false;
  };

  // 1. Floor border inlay (replaces solid existing floor blocks at shell.floorDeckY around inner perimeter)
  if (op.floorBorderBlock && shell.floorDeckY >= 0) {
    const fy = shell.floorDeckY;
    for (let z = innerMinZ; z <= innerMaxZ; z++) {
      for (let x = innerMinX; x <= innerMaxX; x++) {
        const isEdge = x === innerMinX || x === innerMaxX || z === innerMinZ || z === innerMaxZ;
        if (!isEdge) continue;
        if (shell.stairKeys.has(xzKey(x, z))) continue;
        if (!grid.inBounds(x, fy, z) || grid.isAir(x, fy, z)) continue;
        const curName = grid.getName(x, fy, z);
        if (isStairBlockName(curName) || isDoorOrOpeningBlockName(curName)) continue;
        ctx.placeSpec(
          grid,
          x,
          fy,
          z,
          op.floorBorderBlock,
          seed ^ 0x101,
          op.mask ?? 'only_solid',
          undefined,
          undefined,
          'room_trim:floorBorder'
        );
      }
    }
  }

  // 2. Corner pillars (axis=y at the 4 inner room corners, skipping openings/windows/stairs)
  if (op.cornerPillarBlock) {
    const corners: Array<[number, number]> = [
      [innerMinX, innerMinZ],
      [innerMaxX, innerMinZ],
      [innerMinX, innerMaxZ],
      [innerMaxX, innerMaxZ],
    ];
    for (const [cx, cz] of corners) {
      if (isBlockedXZ(cx, cz, true)) continue;
      const topY = Math.min(zone.to[1], shell.ceilingYAt(cx, cz) - 1);
      for (let y = floorY; y <= topY; y++) {
        if (!grid.inBounds(cx, y, cz)) continue;
        if (isStairBlockName(grid.getName(cx, y, cz)) || isDoorOrOpeningBlockName(grid.getName(cx, y, cz))) {
          continue;
        }
        ctx.placeSpec(
          grid,
          cx,
          y,
          cz,
          op.cornerPillarBlock,
          seed ^ 0x202,
          op.mask ?? 'only_air',
          { axis: 'y' },
          ['axis'],
          'room_trim:cornerPillar'
        );
      }
    }
  }

  // 3. Baseboard / Wainscoting along inner wall faces (only_air so walls/stairs/doors remain untouched)
  const trimSpec = op.wainscotBlock ?? op.baseboardBlock;
  if (trimSpec) {
    const trimH = op.wainscotBlock ? Math.max(1, Math.min(3, op.wainscotHeight ?? 1)) : 1;
    const sides: HorizontalDir[] = ['north', 'south', 'west', 'east'];
    for (const side of sides) {
      const w = shell.walls[side];
      if (!w.hasShellWall) continue;
      const alongStart = side === 'north' || side === 'south' ? innerMinX : innerMinZ;
      const alongEnd = side === 'north' || side === 'south' ? innerMaxX : innerMaxZ;
      for (let u = alongStart; u <= alongEnd; u++) {
        const x = side === 'north' || side === 'south' ? u : w.innerCoord;
        const z = side === 'north' || side === 'south' ? w.innerCoord : u;
        if (isBlockedXZ(x, z, false)) continue;
        const winAdj = skipWindows && shell.windowAdjKeys.has(xzKey(x, z));
        for (let dy = 0; dy < trimH; dy++) {
          const y = floorY + dy;
          if (winAdj && dy >= 1) continue; // Keep windowsill level or skip window panes completely
          if (winAdj && grid.inBounds(side === 'north' || side === 'south' ? u : w.wallCoord, y, side === 'north' || side === 'south' ? w.wallCoord : u) && isWindowBlockName(grid.getName(side === 'north' || side === 'south' ? u : w.wallCoord, y, side === 'north' || side === 'south' ? w.wallCoord : u))) {
            continue;
          }
          if (y >= shell.ceilingYAt(x, z)) continue;
          ctx.placeSpec(
            grid,
            x,
            y,
            z,
            trimSpec,
            seed ^ 0x303,
            op.mask ?? 'only_air',
            undefined,
            undefined,
            'room_trim:wainscot'
          );
        }
      }
    }
  }

  // 4. Ceiling beams (auto-aligned axis spanning the shorter horizontal span when beamAxis='auto')
  if (op.ceilingBeamBlock) {
    const innerW = innerMaxX - innerMinX + 1;
    const innerD = innerMaxZ - innerMinZ + 1;
    const axis: 'x' | 'z' =
      op.beamAxis === 'auto' ? (innerW <= innerD ? 'x' : 'z') : op.beamAxis ?? 'x';
    const spacing = Math.max(2, Math.min(8, op.beamSpacing ?? 3));

    if (axis === 'z') {
      // Beams run North-South (along Z) spaced along X
      for (let x = innerMinX + spacing - 1; x <= innerMaxX - 1; x += spacing) {
        for (let z = innerMinZ; z <= innerMaxZ; z++) {
          if (shell.stairKeys.has(xzKey(x, z))) continue;
          const cy = shell.ceilingYAt(x, z);
          if (cy - floorY < 4) continue; // Preserve >= 3 blocks standing headroom!
          const by = cy - 1;
          ctx.placeSpec(
            grid,
            x,
            by,
            z,
            op.ceilingBeamBlock,
            seed ^ 0x404,
            op.mask ?? 'only_air',
            { axis: 'z' },
            ['axis'],
            'room_trim:ceilingBeam'
          );
        }
      }
    } else {
      // Beams run West-East (along X) spaced along Z
      for (let z = innerMinZ + spacing - 1; z <= innerMaxZ - 1; z += spacing) {
        for (let x = innerMinX; x <= innerMaxX; x++) {
          if (shell.stairKeys.has(xzKey(x, z))) continue;
          const cy = shell.ceilingYAt(x, z);
          if (cy - floorY < 4) continue;
          const by = cy - 1;
          ctx.placeSpec(
            grid,
            x,
            by,
            z,
            op.ceilingBeamBlock,
            seed ^ 0x404,
            op.mask ?? 'only_air',
            { axis: 'x' },
            ['axis'],
            'room_trim:ceilingBeam'
          );
        }
      }
    }
  }

  // 5. Upper wall-ceiling cornice (upside-down stairs hugging solid walls)
  if (op.corniceStairsBlock) {
    const sides: HorizontalDir[] = ['north', 'south', 'west', 'east'];
    for (const side of sides) {
      const w = shell.walls[side];
      if (!w.hasShellWall) continue;
      const alongStart = side === 'north' || side === 'south' ? innerMinX : innerMinZ;
      const alongEnd = side === 'north' || side === 'south' ? innerMaxX : innerMaxZ;
      for (let u = alongStart; u <= alongEnd; u++) {
        const x = side === 'north' || side === 'south' ? u : w.innerCoord;
        const z = side === 'north' || side === 'south' ? w.innerCoord : u;
        if (shell.stairKeys.has(xzKey(x, z))) continue;
        if (skipWindows && shell.windowAdjKeys.has(xzKey(x, z))) continue;
        const cy = shell.ceilingYAt(x, z);
        if (cy - floorY < 4) continue;
        const by = cy - 1;
        ctx.placeSpec(
          grid,
          x,
          by,
          z,
          op.corniceStairsBlock,
          seed ^ 0x505,
          op.mask ?? 'only_air',
          { facing: side, half: 'top' },
          ['facing', 'half'],
          'room_trim:cornice'
        );
      }
    }
  }
}
