import type { HorizontalDir, ResolvedZone, Vec3, VoxelVolume } from '../types.ts';
import type { SpatialLintResult } from '../linter/spatial-linter.ts';
import {
  analyzeZoneShell,
  isDoorOrOpeningBlockName,
  isStairBlockName,
  isWindowBlockName,
  type WallFeatureSpan,
} from '../compiler/ops-interior.ts';
import { isFullSolidCube } from '../compiler/auto-state.ts';
import { isAirName } from '../voxel-grid.ts';

export interface RoomWallSummary {
  side: HorizontalDir;
  localCoord: number;
  hasShellWall: boolean;
  spans: Array<{ startLocal: number; endLocal: number; length: number; kind: WallFeatureSpan['kind'] }>;
  summaryText: string;
}

export interface RoomRichnessStats {
  innerFloorTiles: number;
  occupiedFloorTiles: number;
  floorCoveragePct: number;
  wallDetailCount: number;
  ceilingDetailCount: number;
  coveredWindowsCount: number;
}

export interface RoomMapReport {
  name: string;
  kind: ResolvedZone['kind'];
  from: Vec3;
  to: Vec3;
  floorY: number;
  minCeilY: number;
  maxCeilY: number;
  isSlopedCeiling: boolean;
  innerMin: [number, number];
  innerMax: [number, number];
  innerSize: Vec3;
  walls: RoomWallSummary[];
  asciiLines: string[];
  richness: RoomRichnessStats;
}

function keyXZ(x: number, z: number): string {
  return `${x},${z}`;
}

export function computeZoneRichnessStats(
  grid: VoxelVolume,
  zone: ResolvedZone
): { stats: RoomRichnessStats; coveredWindowPositions: Vec3[] } {
  const shell = analyzeZoneShell(grid, zone);
  const { innerMinX, innerMaxX, innerMinZ, innerMaxZ, floorY } = shell;
  let innerFloorTiles = 0;
  let occupiedFloorTiles = 0;
  let wallDetailCount = 0;
  let ceilingDetailCount = 0;
  const coveredWindowPositions: Vec3[] = [];
  const coveredSeen = new Set<string>();

  for (let z = innerMinZ; z <= innerMaxZ; z++) {
    for (let x = innerMinX; x <= innerMaxX; x++) {
      innerFloorTiles++;
      const cy = shell.ceilingYAt(x, z);
      const isPerimeter =
        x === innerMinX || x === innerMaxX || z === innerMinZ || z === innerMaxZ;

      let floorHasObj = false;
      for (let y = floorY; y < cy && y <= zone.to[1]; y++) {
        if (!grid.inBounds(x, y, z)) continue;
        const st = grid.get(x, y, z);
        if (isAirName(st.name)) continue;
        if (y === floorY) {
          floorHasObj = true;
        }
        if (isPerimeter && y >= floorY + 1 && y < cy - 1) {
          wallDetailCount++;
        }
        if (y === cy - 1 && cy - floorY >= 3) {
          ceilingDetailCount++;
        }
      }
      if (floorHasObj) occupiedFloorTiles++;
    }
  }

  // Check indoor face of every window cell on the 4 walls
  const sides: HorizontalDir[] = ['north', 'south', 'west', 'east'];
  for (const side of sides) {
    const w = shell.walls[side];
    const alongStart = side === 'north' || side === 'south' ? innerMinX : innerMinZ;
    const alongEnd = side === 'north' || side === 'south' ? innerMaxX : innerMaxZ;
    for (let u = alongStart; u <= alongEnd; u++) {
      const wx = side === 'north' || side === 'south' ? u : w.wallCoord;
      const wz = side === 'north' || side === 'south' ? w.wallCoord : u;
      const ix = side === 'north' || side === 'south' ? u : w.innerCoord;
      const iz = side === 'north' || side === 'south' ? w.innerCoord : u;
      const topCheck = Math.min(grid.size[1] - 1, Math.max(zone.to[1], floorY + 3));
      for (let y = floorY; y <= topCheck; y++) {
        if (!grid.inBounds(wx, y, wz) || !grid.inBounds(ix, y, iz)) continue;
        if (!isWindowBlockName(grid.getName(wx, y, wz))) continue;
        const indoorState = grid.get(ix, y, iz);
        if (
          !isAirName(indoorState.name) &&
          isFullSolidCube(indoorState) &&
          !isWindowBlockName(indoorState.name)
        ) {
          const k = `${ix},${y},${iz}`;
          if (!coveredSeen.has(k)) {
            coveredSeen.add(k);
            coveredWindowPositions.push([ix, y, iz]);
          }
        }
      }
    }
  }

  const floorCoveragePct =
    innerFloorTiles > 0 ? Math.round((occupiedFloorTiles / innerFloorTiles) * 100) : 0;

  return {
    stats: {
      innerFloorTiles,
      occupiedFloorTiles,
      floorCoveragePct,
      wallDetailCount,
      ceilingDetailCount,
      coveredWindowsCount: coveredWindowPositions.length,
    },
    coveredWindowPositions,
  };
}

/**
 * Analyzes a single compiled room/hallway/stairwell zone and builds its exact
 * 2D ASCII blueprint map, BFS circulation paths, per-wall free spans, and richness stats.
 */
export function analyzeRoomMap(
  grid: VoxelVolume,
  zone: ResolvedZone,
  _spatial?: SpatialLintResult
): RoomMapReport {
  const shell = analyzeZoneShell(grid, zone);
  const [x0, , z0] = zone.from;
  const [x1, , z1] = zone.to;
  const { innerMinX, innerMaxX, innerMinZ, innerMaxZ, floorY, minCeilY, maxCeilY } = shell;
  const innerW = Math.max(1, innerMaxX - innerMinX + 1);
  const innerD = Math.max(1, innerMaxZ - innerMinZ + 1);
  const innerH = Math.max(1, minCeilY - floorY);

  // Collect opening interior anchor nodes inside inner bounds for walkway BFS
  const openingNodes: Array<[number, number]> = [];
  const seenNode = new Set<string>();
  const addOpeningNode = (x: number, z: number) => {
    const cx = Math.max(innerMinX, Math.min(innerMaxX, x));
    const cz = Math.max(innerMinZ, Math.min(innerMaxZ, z));
    const k = keyXZ(cx, cz);
    if (!seenNode.has(k)) {
      seenNode.add(k);
      openingNodes.push([cx, cz]);
    }
  };

  for (const side of ['north', 'south', 'east', 'west'] as HorizontalDir[]) {
    for (const k of shell.walls[side].openingInteriorKeys) {
      const [sx, sz] = k.split(',').map(Number);
      addOpeningNode(sx, sz);
    }
  }
  for (const op of zone.openings ?? []) {
    if (op.kind !== 'window') {
      addOpeningNode(op.pos[0], op.pos[2]);
    }
  }

  // Build reserved walkway set:
  // 1. Always protect 2x2 entry apron around every opening (vital for single-door rooms!)
  const walkwayKeys = new Set<string>();
  for (const [ox, oz] of openingNodes) {
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = ox + dx;
        const nz = oz + dz;
        if (
          nx >= innerMinX &&
          nx <= innerMaxX &&
          nz >= innerMinZ &&
          nz <= innerMaxZ &&
          Math.abs(dx) + Math.abs(dz) <= 1
        ) {
          walkwayKeys.add(keyXZ(nx, nz));
        }
      }
    }
  }

  // 2. Connect pairs of openings via shortest BFS path across inner floor
  for (let i = 1; i < openingNodes.length; i++) {
    const start = openingNodes[0];
    const goal = openingNodes[i];
    const parent = new Map<string, string | null>();
    const startK = keyXZ(start[0], start[1]);
    const goalK = keyXZ(goal[0], goal[1]);
    parent.set(startK, null);
    const q: Array<[number, number]> = [start];
    let head = 0;
    let found = false;
    while (head < q.length) {
      const [cx, cz] = q[head++];
      if (cx === goal[0] && cz === goal[1]) {
        found = true;
        break;
      }
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = cx + dx;
        const nz = cz + dz;
        if (nx < innerMinX || nx > innerMaxX || nz < innerMinZ || nz > innerMaxZ) continue;
        const nk = keyXZ(nx, nz);
        if (parent.has(nk)) continue;
        parent.set(nk, keyXZ(cx, cz));
        q.push([nx, nz]);
      }
    }
    if (found) {
      let cur: string | null = goalK;
      while (cur) {
        walkwayKeys.add(cur);
        cur = parent.get(cur) ?? null;
      }
    }
  }

  // Render 2D ASCII map covering zone.from..zone.to (with local x/z indices matching in_zone!)
  const asciiLines: string[] = [];
  const widthTotal = x1 - x0 + 1;
  let xTickTens = '     ';
  let xTickOnes = '     ';
  for (let lx = 0; lx < widthTotal; lx++) {
    xTickTens += lx >= 10 ? String(Math.floor(lx / 10) % 10) : ' ';
    xTickOnes += String(lx % 10);
  }
  if (widthTotal > 10) asciiLines.push(xTickTens);
  asciiLines.push(xTickOnes + '  (local X)');

  for (let z = z0; z <= z1; z++) {
    const lz = z - z0;
    let row = `${String(lz).padStart(3, ' ')}: `;
    for (let x = x0; x <= x1; x++) {
      const isPerimeter = x === x0 || x === x1 || z === z0 || z === z1;
      const k = keyXZ(x, z);

      // Classify cell from compiled grid
      let hasWindow = false;
      let hasDoor = false;
      let hasStair = shell.stairKeys.has(k);
      let hasSolidWall = false;
      let hasInteriorObj = false;

      const scanMaxY = Math.min(grid.size[1] - 1, Math.max(zone.to[1], floorY + 3));
      for (let y = floorY; y <= scanMaxY; y++) {
        if (!grid.inBounds(x, y, z)) continue;
        const nm = grid.getName(x, y, z);
        if (isWindowBlockName(nm)) hasWindow = true;
        if (isDoorOrOpeningBlockName(nm)) hasDoor = true;
        if (isStairBlockName(nm)) hasStair = true;
        if (y <= floorY + 2 && !isAirName(nm) && !isWindowBlockName(nm) && !isDoorOrOpeningBlockName(nm)) {
          if (isPerimeter) hasSolidWall = true;
          else if (y <= floorY + 1) hasInteriorObj = true;
        }
      }

      if (isPerimeter) {
        const isDeclaredOpening = (zone.openings ?? []).some(
          (op) => op.kind !== 'window' && op.pos[0] === x && op.pos[2] === z
        );
        if (hasDoor || isDeclaredOpening || (!hasSolidWall && !hasWindow)) {
          row += 'D';
        } else if (hasWindow) {
          row += 'G';
        } else {
          row += '#';
        }
      } else {
        if (hasStair) {
          row += 'S';
        } else if (hasDoor) {
          row += 'D';
        } else if (hasInteriorObj) {
          row += 'o';
        } else if (walkwayKeys.has(k)) {
          row += '*';
        } else {
          row += '.';
        }
      }
    }
    asciiLines.push(row);
  }

  // Per-wall summary in local in_zone coordinates
  const walls: RoomWallSummary[] = (['north', 'south', 'west', 'east'] as HorizontalDir[]).map(
    (side) => {
      const w = shell.walls[side];
      const baseAxis = side === 'north' || side === 'south' ? x0 : z0;
      const axisName = side === 'north' || side === 'south' ? 'x' : 'z';
      const localCoord =
        side === 'north' || side === 'south' ? w.wallCoord - z0 : w.wallCoord - x0;
      const spans = w.spans.map((sp) => ({
        startLocal: sp.start - baseAxis,
        endLocal: sp.end - baseAxis,
        length: sp.end - sp.start + 1,
        kind: sp.kind,
      }));
      const parts = spans.map(
        (sp) => `${sp.kind} ${axisName}=${sp.startLocal}..${sp.endLocal} (${sp.length}blk)`
      );
      const label = side[0].toUpperCase() + side.slice(1);
      return {
        side,
        localCoord,
        hasShellWall: w.hasShellWall,
        spans,
        summaryText: `${label} (${side === 'north' || side === 'south' ? `z=${localCoord}` : `x=${localCoord}`}${w.hasShellWall ? '' : ', open'}): ${parts.length > 0 ? parts.join(', ') : 'none'}`,
      };
    }
  );

  const { stats: richness } = computeZoneRichnessStats(grid, zone);

  return {
    name: zone.name,
    kind: zone.kind,
    from: zone.from,
    to: zone.to,
    floorY,
    minCeilY,
    maxCeilY,
    isSlopedCeiling: maxCeilY > minCeilY,
    innerMin: [innerMinX, innerMinZ],
    innerMax: [innerMaxX, innerMaxZ],
    innerSize: [innerW, innerH, innerD],
    walls,
    asciiLines,
    richness,
  };
}

export function renderRoomMapsText(
  grid: VoxelVolume,
  zones: Record<string, ResolvedZone>,
  spatial?: SpatialLintResult,
  opts: { zoneFilter?: string[] } = {}
): string {
  const filterSet = opts.zoneFilter && opts.zoneFilter.length > 0 ? new Set(opts.zoneFilter) : null;
  const targets = Object.values(zones).filter((z) => {
    if (filterSet) return filterSet.has(z.name);
    return z.kind === 'room' || z.kind === 'hallway' || z.kind === 'stairwell';
  });

  if (targets.length === 0) {
    return 'No interior zones defined in blueprint. Add top-level "zones" (kind: "room" | "hallway" | "stairwell") to inspect per-room floor/wall maps.';
  }

  const out: string[] = [];
  out.push(
    'Legend: #=Wall  G=Window  D=Door/Archway  S=Stairs  *=Walkway/Apron  o=Furniture/Object  .=Free Floor'
  );
  out.push('');

  for (const zone of targets) {
    const r = analyzeRoomMap(grid, zone, spatial);
    const ceilStr = r.isSlopedCeiling
      ? `sloped Y=${r.minCeilY}..${r.maxCeilY}`
      : `flat Y=${r.minCeilY}`;
    out.push(
      `=== ROOM: ${r.name} (${r.kind}) | world=[${r.from.join(',')}..${r.to.join(',')}] | inner=${r.innerSize.join('x')} | floorY=${r.floorY} | ceiling=${ceilStr} ===`
    );
    out.push(
      `Richness: floor=${r.richness.floorCoveragePct}% (${r.richness.occupiedFloorTiles}/${r.richness.innerFloorTiles} tiles), wallDetail=${r.richness.wallDetailCount}, ceilDetail=${r.richness.ceilingDetailCount}, coveredWindows=${r.richness.coveredWindowsCount}`
    );
    out.push('Walls (in_zone local coords):');
    for (const w of r.walls) {
      out.push(`  - ${w.summaryText}`);
    }
    out.push(...r.asciiLines);
    out.push('');
  }

  return out.join('\n');
}
