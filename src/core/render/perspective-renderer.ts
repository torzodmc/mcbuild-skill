import type { CanonicalBlockState, LintIssue, VoxelVolume } from '../types.ts';
import { computeLightGrid } from '../linter/spatial-linter.ts';
import { VoxelGrid, isAirName } from '../voxel-grid.ts';
import { getBlockColorInfo } from './block-palette-colors.ts';
import { RgbaCanvas } from './png-encoder.ts';

export interface CameraShotSpec {
  id: string;
  label?: string;
  pos: [number, number, number];
  lookAt?: [number, number, number];
  yaw?: number;
  pitch?: number;
  fov?: number;
  width?: number;
  height?: number;
  maxDist?: number;
  showHud?: boolean;
  showMarkers?: boolean;
}

export interface PerspectiveRenderOptions {
  issues?: LintIssue[];
  lightGrid?: Uint8Array;
  zoneName?: string;
}

export interface PerspectiveRenderResult {
  png: Uint8Array;
  adjustedPos: [number, number, number];
  wasNudged: boolean;
}

interface SubBoxHit {
  t: number;
  nx: number;
  ny: number;
  nz: number;
  u: number;
  v: number;
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function isOpaqueEyeBlocker(state: CanonicalBlockState): boolean {
  if (isAirName(state.name)) return false;
  const info = getBlockColorInfo(state);
  if (info.alpha < 255) return false;
  if (
    state.name.endsWith('_carpet') ||
    state.name.endsWith('_pressure_plate') ||
    state.name.includes('torch') ||
    state.name.endsWith('_sign') ||
    state.name.endsWith('_banner') ||
    state.name.endsWith('_button') ||
    state.name.endsWith('rail')
  ) {
    return false;
  }
  return info.shape === 'cube' || info.shape === 'slab_top' || info.shape === 'slab_bottom' || info.shape === 'stair';
}

/**
 * If camera eye coordinates fall inside a solid block, searches nearby air cells within radius 1.8.
 */
export function nudgeCameraToAir(
  volume: VoxelVolume,
  pos: [number, number, number]
): { pos: [number, number, number]; wasNudged: boolean } {
  const bx = Math.floor(pos[0]);
  const by = Math.floor(pos[1]);
  const bz = Math.floor(pos[2]);
  if (!volume.inBounds(bx, by, bz) || !isOpaqueEyeBlocker(volume.get(bx, by, bz))) {
    return { pos: [...pos], wasNudged: false };
  }

  const candidateOffsets: [number, number, number][] = [];
  for (const dy of [0, 0.5, -0.5, 1.0]) {
    for (let r = 0.5; r <= 1.8; r += 0.5) {
      for (const [dx, dz] of [
        [r, 0],
        [-r, 0],
        [0, r],
        [0, -r],
        [r, r],
        [-r, r],
        [r, -r],
        [-r, -r],
      ]) {
        candidateOffsets.push([dx, dy, dz]);
      }
    }
  }

  for (const [dx, dy, dz] of candidateOffsets) {
    const nx = pos[0] + dx;
    const ny = pos[1] + dy;
    const nz = pos[2] + dz;
    const ix = Math.floor(nx);
    const iy = Math.floor(ny);
    const iz = Math.floor(nz);
    if (!volume.inBounds(ix, iy, iz)) continue;
    if (!isOpaqueEyeBlocker(volume.get(ix, iy, iz))) {
      return { pos: [nx, ny, nz], wasNudged: true };
    }
  }

  return { pos: [...pos], wasNudged: false };
}

function intersectRayAabb(
  ox: number,
  oy: number,
  oz: number,
  invX: number,
  invY: number,
  invZ: number,
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number
): SubBoxHit | null {
  const tx1 = (minX - ox) * invX;
  const tx2 = (maxX - ox) * invX;
  let tMinX = Math.min(tx1, tx2);
  let tMaxX = Math.max(tx1, tx2);

  const ty1 = (minY - oy) * invY;
  const ty2 = (maxY - oy) * invY;
  const tMinY = Math.min(ty1, ty2);
  const tMaxY = Math.max(ty1, ty2);

  const tz1 = (minZ - oz) * invZ;
  const tz2 = (maxZ - oz) * invZ;
  const tMinZ = Math.min(tz1, tz2);
  const tMaxZ = Math.max(tz1, tz2);

  let tEnter = tMinX;
  let axis = 0; // 0=x, 1=y, 2=z
  if (tMinY > tEnter) {
    tEnter = tMinY;
    axis = 1;
  }
  if (tMinZ > tEnter) {
    tEnter = tMinZ;
    axis = 2;
  }
  const tExit = Math.min(tMaxX, tMaxY, tMaxZ);
  if (tExit < 0 || tEnter > tExit || tExit < 1e-5) {
    return null;
  }

  const t = Math.max(0, tEnter);
  const hx = ox + (1 / invX) * t;
  const hy = oy + (1 / invY) * t;
  const hz = oz + (1 / invZ) * t;

  let nx = 0;
  let ny = 0;
  let nz = 0;
  let u = 0.5;
  let v = 0.5;
  const dx = 1 / invX;
  const dy = 1 / invY;
  const dz = 1 / invZ;

  if (axis === 0) {
    nx = dx > 0 ? -1 : 1;
    u = hz - minZ;
    v = hy - minY;
  } else if (axis === 1) {
    ny = dy > 0 ? -1 : 1;
    u = hx - minX;
    v = hz - minZ;
  } else {
    nz = dz > 0 ? -1 : 1;
    u = hx - minX;
    v = hy - minY;
  }

  return {
    t,
    nx,
    ny,
    nz,
    u: Math.max(0, Math.min(1, u)),
    v: Math.max(0, Math.min(1, v)),
  };
}

function getStairBoxes(
  state: CanonicalBlockState
): Array<[number, number, number, number, number, number]> {
  const isTop = state.properties.half === 'top';
  const baseBox: [number, number, number, number, number, number] = isTop
    ? [0, 0.5, 0, 1, 1, 1]
    : [0, 0, 0, 1, 0.5, 1];
  const stepY0 = isTop ? 0 : 0.5;
  const stepY1 = isTop ? 0.5 : 1;
  const facing = state.properties.facing ?? 'north';

  let stepBox: [number, number, number, number, number, number];
  switch (facing) {
    case 'east':
      stepBox = [0.5, stepY0, 0, 1, stepY1, 1];
      break;
    case 'west':
      stepBox = [0, stepY0, 0, 0.5, stepY1, 1];
      break;
    case 'south':
      stepBox = [0, stepY0, 0.5, 1, stepY1, 1];
      break;
    default:
      stepBox = [0, stepY0, 0, 1, stepY1, 0.5];
      break;
  }
  return [baseBox, stepBox];
}

function getDoorBox(state: CanonicalBlockState): [number, number, number, number, number, number] {
  const facing = state.properties.facing ?? 'south';
  if (state.properties.open === 'true') {
    const hingeLeft = state.properties.hinge !== 'right';
    if (facing === 'south' || facing === 'north') {
      return hingeLeft ? [0, 0, 0, 0.18, 1, 1] : [0.82, 0, 0, 1, 1, 1];
    }
    return hingeLeft ? [0, 0, 0, 1, 1, 0.18] : [0, 0, 0.82, 1, 1, 1];
  }
  switch (facing) {
    case 'south':
      return [0, 0, 0.82, 1, 1, 1];
    case 'north':
      return [0, 0, 0, 1, 1, 0.18];
    case 'east':
      return [0.82, 0, 0, 1, 1, 1];
    default:
      return [0, 0, 0, 0.18, 1, 1];
  }
}

function intersectVoxelSubShape(
  state: CanonicalBlockState,
  shape: ReturnType<typeof getBlockColorInfo>['shape'],
  ox: number,
  oy: number,
  oz: number,
  vx: number,
  vy: number,
  vz: number,
  invX: number,
  invY: number,
  invZ: number
): SubBoxHit | null {
  const lx = ox - vx;
  const ly = oy - vy;
  const lz = oz - vz;

  let boxes: Array<[number, number, number, number, number, number]>;
  const short = state.name.replace(/^minecraft:/, '');
  if (short.endsWith('_door')) {
    boxes = [getDoorBox(state)];
  } else if (short.endsWith('_trapdoor')) {
    boxes = state.properties.open === 'true' ? [getDoorBox(state)] : [[0, 0, 0, 1, 0.18, 1]];
  } else if (shape === 'slab_bottom') {
    boxes = [[0, 0, 0, 1, 0.5, 1]];
  } else if (shape === 'slab_top') {
    boxes = [[0, 0.5, 0, 1, 1, 1]];
  } else if (shape === 'stair') {
    boxes = getStairBoxes(state);
  } else if (short.endsWith('rail') && state.properties.shape?.startsWith('ascending_')) {
    // 4-step sloped ramp approximating the 45-degree ascending rail!
    const sh = state.properties.shape;
    boxes = [];
    for (let s = 0; s < 4; s++) {
      const t0 = s * 0.25;
      const t1 = (s + 1) * 0.25;
      const y0 = t0;
      const y1 = Math.min(1, y0 + 0.14);
      if (sh === 'ascending_east') boxes.push([t0, y0, 0, t1, y1, 1]);
      else if (sh === 'ascending_west') boxes.push([1 - t1, y0, 0, 1 - t0, y1, 1]);
      else if (sh === 'ascending_south') boxes.push([0, y0, t0, 1, y1, t1]);
      else boxes.push([0, y0, 1 - t1, 1, y1, 1 - t0]); // ascending_north
    }
  } else if (shape === 'flat') {
    boxes = [[0, 0, 0, 1, 0.08, 1]];
  } else if (shape === 'thin') {
    if (short.includes('lantern')) {
      boxes = [[0.28, 0.05, 0.28, 0.72, 0.78, 0.72]];
    } else if (short.includes('torch')) {
      boxes = [[0.42, 0.0, 0.42, 0.58, 0.68, 0.58]];
    } else if (short.endsWith('_pane') || short === 'iron_bars') {
      const ew = state.properties.east === 'true' || state.properties.west === 'true';
      const ns = state.properties.north === 'true' || state.properties.south === 'true';
      if (ew && !ns) {
        boxes = [[0, 0, 0.43, 1, 1, 0.57]];
      } else if (ns && !ew) {
        boxes = [[0.43, 0, 0, 0.57, 1, 1]];
      } else {
        boxes = [[0.38, 0, 0.38, 0.62, 1, 0.62]];
      }
    } else {
      boxes = [[0.25, 0, 0.25, 0.75, 1, 0.75]];
    }
  } else {
    boxes = [[0, 0, 0, 1, 1, 1]];
  }

  let best: SubBoxHit | null = null;
  for (const b of boxes) {
    const hit = intersectRayAabb(
      lx,
      ly,
      lz,
      invX,
      invY,
      invZ,
      b[0],
      b[1],
      b[2],
      b[3],
      b[4],
      b[5]
    );
    if (hit && (!best || hit.t < best.t)) {
      best = hit;
    }
  }
  return best;
}

function sampleLightNear(
  volume: VoxelVolume,
  lightGrid: Uint8Array | null,
  vx: number,
  vy: number,
  vz: number,
  nx: number,
  ny: number,
  nz: number
): number {
  if (!lightGrid) return 12;
  const [sx, sy, sz] = volume.size;
  const sxPos = vx + Math.round(nx);
  const syPos = vy + Math.round(ny);
  const szPos = vz + Math.round(nz);
  if (sxPos >= 0 && sxPos < sx && syPos >= 0 && syPos < sy && szPos >= 0 && szPos < sz) {
    return lightGrid[sxPos + szPos * sx + syPos * sx * sz];
  }
  return 10;
}

export interface PerspectiveCanvasResult {
  canvas: RgbaCanvas;
  adjustedPos: [number, number, number];
  wasNudged: boolean;
}

/**
 * Renders a pure-Node 3D perspective camera view onto an RgbaCanvas (for single PNG or contact sheet blitting).
 */
export function renderPerspectiveCanvas(
  volume: VoxelVolume,
  shot: CameraShotSpec,
  options: PerspectiveRenderOptions = {}
): PerspectiveCanvasResult {
  const width = Math.max(160, Math.min(1600, shot.width ?? 800));
  const height = Math.max(120, Math.min(1200, shot.height ?? 540));
  const fovDeg = Math.max(30, Math.min(125, shot.fov ?? 85));
  const maxDist = Math.max(16, shot.maxDist ?? 120);

  const nudged = nudgeCameraToAir(volume, shot.pos);
  const eyeX = nudged.pos[0];
  const eyeY = nudged.pos[1];
  const eyeZ = nudged.pos[2];

  // Camera forward vector: either lookAt target OR yaw (0=+Z south, 90=-X west, 180=-Z north, 270=+X east) + pitch
  let fwdX = 0;
  let fwdY = 0;
  let fwdZ = 1;
  let yawLabel = shot.yaw ?? 0;
  let pitchLabel = shot.pitch ?? -8;

  if (shot.lookAt) {
    const dx = shot.lookAt[0] - eyeX;
    const dy = shot.lookAt[1] - eyeY;
    const dz = shot.lookAt[2] - eyeZ;
    const len = Math.hypot(dx, dy, dz) || 1;
    fwdX = dx / len;
    fwdY = dy / len;
    fwdZ = dz / len;
    yawLabel = Math.round(((Math.atan2(-fwdX, fwdZ) * 180) / Math.PI + 360) % 360);
    pitchLabel = Math.round((Math.asin(Math.max(-1, Math.min(1, fwdY))) * 180) / Math.PI);
  } else {
    const yawRad = ((shot.yaw ?? 0) * Math.PI) / 180;
    const pitchRad = (Math.max(-85, Math.min(85, shot.pitch ?? -8)) * Math.PI) / 180;
    const cp = Math.cos(pitchRad);
    fwdX = -Math.sin(yawRad) * cp;
    fwdY = Math.sin(pitchRad);
    fwdZ = Math.cos(yawRad) * cp;
  }

  // Right = normalize(forward x worldUp(0,1,0)) = (-fwdZ, 0, fwdX) for right-handed?
  // Wait: +X east on right when looking -Z north: cross((0,0,-1), (0,1,0)) = (+1, 0, 0).
  // Indeed cross(fwd, (0,1,0)) = (-fwdZ, 0, fwdX)!
  let rightX = -fwdZ;
  let rightZ = fwdX;
  const rLen = Math.hypot(rightX, rightZ);
  if (rLen < 1e-5) {
    rightX = 1;
    rightZ = 0;
  } else {
    rightX /= rLen;
    rightZ /= rLen;
  }
  const rightY = 0;

  // True Up = right x forward
  const upX = rightY * fwdZ - rightZ * fwdY;
  const upY = rightZ * fwdX - rightX * fwdZ;
  const upZ = rightX * fwdY - rightY * fwdX;

  let lightGrid: Uint8Array | null = options.lightGrid ?? null;
  if (!lightGrid && volume instanceof VoxelGrid) {
    lightGrid = computeLightGrid(volume);
  }

  const [sx, sy, sz] = volume.size;
  const canvas = new RgbaCanvas(width, height, [14, 20, 32, 255]);
  const hudH = shot.showHud !== false ? 26 : 0;

  const aspect = width / height;
  const tanHalfFovX = Math.tan((fovDeg * Math.PI) / 360);
  const tanHalfFovY = tanHalfFovX / aspect;

  for (let py = hudH; py < height; py++) {
    const ndcY = 1 - ((py + 0.5) / height) * 2;
    const skyT = Math.max(0, Math.min(1, 0.5 + ndcY * 0.5));
    const skyR = clampByte(24 + skyT * 52);
    const skyG = clampByte(34 + skyT * 82);
    const skyB = clampByte(54 + skyT * 116);

    for (let px = 0; px < width; px++) {
      const ndcX = ((px + 0.5) / width) * 2 - 1;
      const sxOff = ndcX * tanHalfFovX;
      const syOff = ndcY * tanHalfFovY;

      let dirX = fwdX + rightX * sxOff + upX * syOff;
      let dirY = fwdY + rightY * sxOff + upY * syOff;
      let dirZ = fwdZ + rightZ * sxOff + upZ * syOff;
      const dLen = Math.hypot(dirX, dirY, dirZ) || 1;
      dirX /= dLen;
      dirY /= dLen;
      dirZ /= dLen;

      const invX = Math.abs(dirX) < 1e-8 ? 1e8 : 1 / dirX;
      const invY = Math.abs(dirY) < 1e-8 ? 1e8 : 1 / dirY;
      const invZ = Math.abs(dirZ) < 1e-8 ? 1e8 : 1 / dirZ;

      // Advance ray to build AABB entry if starting outside bounds
      let startT = 0;
      if (eyeX < 0 || eyeX >= sx || eyeY < 0 || eyeY >= sy || eyeZ < 0 || eyeZ >= sz) {
        const entryHit = intersectRayAabb(eyeX, eyeY, eyeZ, invX, invY, invZ, 0, 0, 0, sx, sy, sz);
        if (!entryHit) {
          canvas.setPixel(px, py, skyR, skyG, skyB, 255);
          continue;
        }
        startT = Math.max(0, entryHit.t + 1e-4);
      }

      const ox = eyeX + dirX * startT;
      const oy = eyeY + dirY * startT;
      const oz = eyeZ + dirZ * startT;

      let vx = Math.floor(ox);
      let vy = Math.floor(oy);
      let vz = Math.floor(oz);

      const stepX = dirX >= 0 ? 1 : -1;
      const stepY = dirY >= 0 ? 1 : -1;
      const stepZ = dirZ >= 0 ? 1 : -1;

      const tDeltaX = Math.abs(invX);
      const tDeltaY = Math.abs(invY);
      const tDeltaZ = Math.abs(invZ);

      let tMaxX = (dirX >= 0 ? vx + 1 - ox : ox - vx) * tDeltaX;
      let tMaxY = (dirY >= 0 ? vy + 1 - oy : oy - vy) * tDeltaY;
      let tMaxZ = (dirZ >= 0 ? vz + 1 - oz : oz - vz) * tDeltaZ;

      let accR = 0;
      let accG = 0;
      let accB = 0;
      let accA = 0;
      let marched = startT;

      while (marched < maxDist && vx >= 0 && vx < sx && vy >= 0 && vy < sy && vz >= 0 && vz < sz) {
        if (!volume.isAir(vx, vy, vz)) {
          const st = volume.get(vx, vy, vz);
          const info = getBlockColorInfo(st);
          const subHit = intersectVoxelSubShape(st, info.shape, eyeX, eyeY, eyeZ, vx, vy, vz, invX, invY, invZ);
          if (subHit && subHit.t < maxDist) {
            let faceShade = 0.85;
            if (subHit.ny > 0.5) faceShade = 1.0;
            else if (subHit.ny < -0.5) faceShade = 0.62;
            else if (Math.abs(subHit.nz) > 0.5) faceShade = 0.87;
            else if (Math.abs(subHit.nx) > 0.5) faceShade = 0.75;

            const lightLvl = info.emissive
              ? 15
              : Math.max(
                  sampleLightNear(volume, lightGrid, vx, vy, vz, subHit.nx, subHit.ny, subHit.nz),
                  lightGrid ? lightGrid[vx + vz * sx + vy * sx * sz] : 10
                );
            const lightFactor = info.emissive ? 1.08 : 0.24 + 0.76 * (lightLvl / 15);
            const warmthR = info.emissive ? 1.05 : lightLvl > 0 && lightGrid ? 1.0 + 0.06 * (lightLvl / 15) : 0.94;
            const warmthB = info.emissive ? 0.95 : lightLvl > 0 && lightGrid ? 1.0 - 0.03 * (lightLvl / 15) : 1.06;

            const edgeLine =
              subHit.u < 0.035 || subHit.u > 0.965 || subHit.v < 0.035 || subHit.v > 0.965
                ? 0.9
                : 1.0;

            const distFog = Math.min(0.32, (subHit.t / maxDist) * 0.28);
            const baseR = clampByte(info.r * faceShade * lightFactor * warmthR * edgeLine);
            const baseG = clampByte(info.g * faceShade * lightFactor * edgeLine);
            const baseB = clampByte(info.b * faceShade * lightFactor * warmthB * edgeLine);

            const litR = baseR * (1 - distFog) + skyR * distFog;
            const litG = baseG * (1 - distFog) + skyG * distFog;
            const litB = baseB * (1 - distFog) + skyB * distFog;

            const srcA = info.alpha / 255;
            const contrib = (1 - accA) * srcA;
            accR += litR * contrib;
            accG += litG * contrib;
            accB += litB * contrib;
            accA += contrib;

            if (accA >= 0.97) {
              accA = 1;
              break;
            }
          }
        }

        if (tMaxX < tMaxY && tMaxX < tMaxZ) {
          marched = startT + tMaxX;
          vx += stepX;
          tMaxX += tDeltaX;
        } else if (tMaxY < tMaxZ) {
          marched = startT + tMaxY;
          vy += stepY;
          tMaxY += tDeltaY;
        } else {
          marched = startT + tMaxZ;
          vz += stepZ;
          tMaxZ += tDeltaZ;
        }
      }

      if (accA < 1) {
        const rem = 1 - accA;
        accR += skyR * rem;
        accG += skyG * rem;
        accB += skyB * rem;
      }

      canvas.setPixel(px, py, clampByte(accR), clampByte(accG), clampByte(accB), 255);
    }
  }

  // Optional 3D projected issue pips in view
  if (shot.showMarkers && options.issues && options.issues.length > 0) {
    for (const iss of options.issues) {
      const ix = iss.pos[0] + 0.5 - eyeX;
      const iy = iss.pos[1] + 0.5 - eyeY;
      const iz = iss.pos[2] + 0.5 - eyeZ;
      const zCam = ix * fwdX + iy * fwdY + iz * fwdZ;
      if (zCam <= 0.4 || zCam > 32) continue;
      const xCam = ix * rightX + iy * rightY + iz * rightZ;
      const yCam = ix * upX + iy * upY + iz * upZ;
      const px = Math.round(((xCam / (zCam * tanHalfFovX)) * 0.5 + 0.5) * width);
      const py = Math.round((0.5 - (yCam / (zCam * tanHalfFovY)) * 0.5) * height);
      if (px < 4 || px >= width - 4 || py < hudH + 4 || py >= height - 4) continue;
      const col = iss.severity === 'error' ? ([244, 63, 94, 235] as const) : ([245, 158, 11, 225] as const);
      canvas.fillRect(px - 3, py - 3, 7, 7, [col[0], col[1], col[2], col[3]]);
      canvas.drawRectOutline(px - 4, py - 4, 9, 9, [255, 255, 255, 230]);
    }
  }

  if (hudH > 0) {
    canvas.fillRect(0, 0, width, hudH, [12, 16, 26, 235]);
    canvas.drawLine(0, hudH - 1, width, hudH - 1, [45, 58, 82, 255]);
    const posStr = `${eyeX.toFixed(1)},${eyeY.toFixed(1)},${eyeZ.toFixed(1)}`;
    const tag = (shot.label || shot.id).slice(0, 26);
    const nudgeNote = nudged.wasNudged ? ' [NUDGED]' : '';
    const zoneStr = options.zoneName ? ` | ${options.zoneName}` : '';
    canvas.drawText(
      8,
      9,
      `${tag} | POS ${posStr} | YAW ${yawLabel} P ${pitchLabel}${zoneStr}${nudgeNote}`,
      [226, 236, 248, 255],
      1
    );
  }

  return {
    canvas,
    adjustedPos: nudged.pos,
    wasNudged: nudged.wasNudged,
  };
}

/**
 * Renders a pure-Node 3D perspective camera view through any VoxelVolume (VoxelGrid or SparseChunkGrid).
 */
export function renderPerspectivePng(
  volume: VoxelVolume,
  shot: CameraShotSpec,
  options: PerspectiveRenderOptions = {}
): PerspectiveRenderResult {
  const res = renderPerspectiveCanvas(volume, shot, options);
  return {
    png: res.canvas.toPng(),
    adjustedPos: res.adjustedPos,
    wasNudged: res.wasNudged,
  };
}
