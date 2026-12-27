import type { ResolvedZone, Vec3, VoxelVolume } from '../types.ts';
import type { SpatialLintResult } from '../linter/spatial-linter.ts';
import { isAirName } from '../voxel-grid.ts';
import { getBlockColorInfo } from './block-palette-colors.ts';
import type { CameraShotSpec } from './perspective-renderer.ts';

export function parseCardinalYaw(dir: string): number | null {
  switch (dir.trim().toLowerCase()) {
    case 'south':
    case 's':
      return 0;
    case 'sw':
    case 'southwest':
      return 45;
    case 'west':
    case 'w':
      return 90;
    case 'nw':
    case 'northwest':
      return 135;
    case 'north':
    case 'n':
      return 180;
    case 'ne':
    case 'northeast':
      return 225;
    case 'east':
    case 'e':
      return 270;
    case 'se':
    case 'southeast':
      return 315;
    default:
      return null;
  }
}

function parseTuple3(raw: string): [number, number, number] {
  const parts = raw.split(',').map((s) => Number(s.trim()));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    throw new Error(`Invalid 3D vector "${raw}". Expected "x,y,z".`);
  }
  return [parts[0], parts[1], parts[2]];
}

export interface ParsedShotCliSpec extends CameraShotSpec {
  outFilename: string;
}

/**
 * Parses CLI --shot "pos=4,3,5 dir=north pitch=-10 fov=85 out=kitchen.png" specifications.
 */
export function parseShotSpecString(raw: string, index: number): ParsedShotCliSpec {
  const tokens: string[] = [];
  const regex = /(\w+="[^"]*"|\w+=\S+)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(raw)) !== null) {
    tokens.push(match[1]);
  }

  let pos: [number, number, number] | null = null;
  let lookAt: [number, number, number] | undefined;
  let yaw: number | undefined;
  let pitch = -8;
  let fov = 85;
  let outFilename = `shot_${index + 1}.png`;
  let label: string | undefined;

  for (const tok of tokens) {
    const eq = tok.indexOf('=');
    const key = tok.slice(0, eq).toLowerCase();
    let val = tok.slice(eq + 1);
    if (val.startsWith('"') && val.endsWith('"')) {
      val = val.slice(1, -1);
    }

    if (key === 'pos') pos = parseTuple3(val);
    else if (key === 'lookat') lookAt = parseTuple3(val);
    else if (key === 'dir') {
      const y = parseCardinalYaw(val);
      if (y === null) throw new Error(`Unknown dir "${val}" in --shot`);
      yaw = y;
    } else if (key === 'yaw') yaw = Number(val);
    else if (key === 'pitch') pitch = Number(val);
    else if (key === 'fov') fov = Number(val);
    else if (key === 'out') outFilename = val.endsWith('.png') ? val : `${val}.png`;
    else if (key === 'label') label = val;
  }

  if (!pos) {
    throw new Error(`--shot "${raw}" must specify pos=x,y,z`);
  }

  const cleanId = outFilename.replace(/\.png$/i, '');
  return {
    id: cleanId,
    label: label ?? cleanId.toUpperCase(),
    pos,
    lookAt,
    yaw: lookAt ? undefined : (yaw ?? 0),
    pitch,
    fov,
    outFilename,
  };
}

function isAirOrTransparentForEye(volume: VoxelVolume, x: number, y: number, z: number): boolean {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  if (!volume.inBounds(ix, iy, iz)) return false;
  const st = volume.get(ix, iy, iz);
  if (isAirName(st.name)) return true;
  const info = getBlockColorInfo(st);
  return info.alpha < 255 || info.shape === 'flat' || info.shape === 'thin';
}

function rayClearDistance(
  volume: VoxelVolume,
  pos: Vec3,
  target: Vec3,
  maxSteps = 24
): number {
  const dx = target[0] - pos[0];
  const dy = target[1] - pos[1];
  const dz = target[2] - pos[2];
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-4) return 0;
  const ux = dx / len;
  const uy = dy / len;
  const uz = dz / len;
  for (let s = 0.5; s <= Math.min(len, maxSteps); s += 0.5) {
    if (!isAirOrTransparentForEye(volume, pos[0] + ux * s, pos[1] + uy * s, pos[2] + uz * s)) {
      return s;
    }
  }
  return Math.min(len, maxSteps);
}

/**
 * Picks optimal unobstructed eye-level diagonal corner camera(s) inside each room/hallway zone.
 */
export function planRoomCameraShots(
  volume: VoxelVolume,
  zones: Record<string, ResolvedZone>,
  options: { zoneFilter?: string[]; corners?: number; width?: number; height?: number } = {}
): Array<CameraShotSpec & { zoneName: string; outFilename: string }> {
  const wantedCorners = Math.max(1, Math.min(2, options.corners ?? 1));
  const filterSet = options.zoneFilter ? new Set(options.zoneFilter) : null;
  const shots: Array<CameraShotSpec & { zoneName: string; outFilename: string }> = [];

  for (const [zName, zone] of Object.entries(zones)) {
    if (filterSet && !filterSet.has(zName)) continue;
    if (!filterSet && zone.kind !== 'room' && zone.kind !== 'hallway' && zone.kind !== 'stairwell') {
      continue;
    }

    const baseFloorY = zone.floorY ?? zone.from[1];
    const eyeY = Math.min(zone.to[1] - 0.35, baseFloorY + 1.65);
    const ix0 = zone.from[0] + (zone.to[0] - zone.from[0] >= 4 ? 1.5 : 0.8);
    const ix1 = zone.to[0] - (zone.to[0] - zone.from[0] >= 4 ? 0.5 : 0.2);
    const iz0 = zone.from[2] + (zone.to[2] - zone.from[2] >= 4 ? 1.5 : 0.8);
    const iz1 = zone.to[2] - (zone.to[2] - zone.from[2] >= 4 ? 0.5 : 0.2);
    const cx = (zone.from[0] + zone.to[0] + 1) * 0.5;
    const cz = (zone.from[2] + zone.to[2] + 1) * 0.5;
    const lookTarget: [number, number, number] = [cx, baseFloorY + 1.0, cz];

    const candidates: Array<{ pos: [number, number, number]; tag: string; score: number }> = [
      { pos: [ix0, eyeY, iz1], tag: 'sw', score: 0 },
      { pos: [ix1, eyeY, iz0], tag: 'ne', score: 0 },
      { pos: [ix1, eyeY, iz1], tag: 'se', score: 0 },
      { pos: [ix0, eyeY, iz0], tag: 'nw', score: 0 },
      // Secondary slightly inset corners in case corner pillars occupy the exact corner cell
      { pos: [Math.min(cx, ix0 + 1), eyeY, Math.max(cz, iz1 - 1)], tag: 'sw_in', score: 0 },
      { pos: [Math.max(cx, ix1 - 1), eyeY, Math.min(cz, iz0 + 1)], tag: 'ne_in', score: 0 },
    ];

    for (const c of candidates) {
      if (!isAirOrTransparentForEye(volume, c.pos[0], c.pos[1], c.pos[2])) {
        c.score = -1;
        continue;
      }
      c.score = rayClearDistance(volume, c.pos, lookTarget);
    }

    const ranked = candidates.filter((c) => c.score > 0).sort((a, b) => b.score - a.score);
    const fallback: Array<{ pos: [number, number, number]; tag: string }> =
      ranked.length > 0
        ? ranked.slice(0, wantedCorners)
        : [{ pos: [cx, eyeY, Math.min(iz1, cz + 1.2)], tag: 'center' }];

    for (let i = 0; i < fallback.length; i++) {
      const pick = fallback[i];
      const suffix = fallback.length > 1 ? `_${pick.tag}` : '';
      const cleanSlug = zName.toLowerCase().replace(/[^a-z0-9-_]+/g, '_');
      shots.push({
        id: `${cleanSlug}${suffix}`,
        label: `ROOM: ${zName} (${pick.tag.toUpperCase()})`,
        pos: pick.pos,
        lookAt: lookTarget,
        fov: 88,
        width: options.width,
        height: options.height,
        zoneName: zName,
        outFilename: `room_${cleanSlug}${suffix}.png`,
      });
    }
  }

  return shots;
}

/**
 * Generates eye-level bottom-approach and top-landing perspectives for each interior staircase flight.
 */
export function planStairCameraShots(
  volume: VoxelVolume,
  spatial: SpatialLintResult,
  options: { width?: number; height?: number } = {}
): Array<CameraShotSpec & { outFilename: string }> {
  const shots: Array<CameraShotSpec & { outFilename: string }> = [];

  for (let i = 0; i < spatial.stairFlights.length; i++) {
    const fl = spatial.stairFlights[i];
    const bottomTread =
      fl.treads.find(([, ty]) => ty === fl.minY) ?? fl.treads[0];
    const topTread =
      fl.treads.find(([, ty]) => ty === fl.maxY) ?? fl.treads[fl.treads.length - 1];

    // 1. Bottom approach camera looking UP at the lower treads
    const entryBase = fl.bottomEntryPos ?? [bottomTread[0], fl.minY, bottomTread[2]];
    const dirToTreadX = bottomTread[0] - entryBase[0];
    const dirToTreadZ = bottomTread[2] - entryBase[2];
    const stepLen = Math.hypot(dirToTreadX, dirToTreadZ) || 1;
    let camX = entryBase[0] + 0.5 - (dirToTreadX / stepLen) * 1.2;
    const camY = entryBase[1] + 1.62;
    let camZ = entryBase[2] + 0.5 - (dirToTreadZ / stepLen) * 1.2;
    if (!isAirOrTransparentForEye(volume, camX, camY, camZ)) {
      camX = entryBase[0] + 0.5;
      camZ = entryBase[2] + 0.5;
    }

    shots.push({
      id: `stair_${i + 1}_bottom`,
      label: `STAIR #${i + 1} BOTTOM (Y=${fl.minY}..${fl.maxY})`,
      pos: [camX, camY, camZ],
      lookAt: [topTread[0] + 0.5, Math.min(fl.maxY + 1.0, fl.minY + 2.5), topTread[2] + 0.5],
      fov: 88,
      width: options.width,
      height: options.height,
      outFilename: `stair_${i + 1}_bottom.png`,
    });

    // 2. Top landing camera looking DOWN the staircase
    const exitBase = fl.topExitPos ?? [topTread[0], fl.maxY + 1, topTread[2]];
    shots.push({
      id: `stair_${i + 1}_top`,
      label: `STAIR #${i + 1} TOP LANDING`,
      pos: [exitBase[0] + 0.5, exitBase[1] + 1.62, exitBase[2] + 0.5],
      lookAt: [bottomTread[0] + 0.5, bottomTread[1] + 0.5, bottomTread[2] + 0.5],
      fov: 88,
      width: options.width,
      height: options.height,
      outFilename: `stair_${i + 1}_top.png`,
    });
  }

  return shots;
}
