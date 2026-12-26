import type { z } from 'zod';
import type {
  BezierTubeOpSchema,
  BoxOpSchema,
  ConeOrPyramidOpSchema,
  CylinderOpSchema,
  LineOpSchema,
  PlaneOpSchema,
  PointsOpSchema,
  ResolvedOp,
  SetOpSchema,
  SphereOrDomeOpSchema,
} from '../schema.ts';
import type { Axis, Vec3, VoxelVolume } from '../types.ts';
import { type CompileContext, normalizeBoxBounds } from './compile-context.ts';

type SetOp = ResolvedOp<z.infer<typeof SetOpSchema>>;
type PointsOp = ResolvedOp<z.infer<typeof PointsOpSchema>>;
type BoxOp = ResolvedOp<z.infer<typeof BoxOpSchema>>;
type PlaneOp = ResolvedOp<z.infer<typeof PlaneOpSchema>>;
type LineOp = ResolvedOp<z.infer<typeof LineOpSchema>>;
type CylinderOp = ResolvedOp<z.infer<typeof CylinderOpSchema>>;
type SphereOrDomeOp = ResolvedOp<z.infer<typeof SphereOrDomeOpSchema>>;
type ConeOrPyramidOp = ResolvedOp<z.infer<typeof ConeOrPyramidOpSchema>>;
type BezierTubeOp = ResolvedOp<z.infer<typeof BezierTubeOpSchema>>;

function paintSphereBrush(
  grid: VoxelVolume,
  cx: number,
  cy: number,
  cz: number,
  radius: number,
  block: SetOp['block'],
  seed: number,
  ctx: CompileContext,
  mask: SetOp['mask'],
  label: string
): void {
  if (radius <= 0.4) {
    ctx.placeSpec(grid, cx, cy, cz, block, seed, mask, undefined, undefined, label);
    return;
  }
  const rCeil = Math.ceil(radius);
  const r2 = radius * radius;
  for (let dy = -rCeil; dy <= rCeil; dy++) {
    for (let dz = -rCeil; dz <= rCeil; dz++) {
      for (let dx = -rCeil; dx <= rCeil; dx++) {
        if (dx * dx + dy * dy + dz * dz <= r2 + 0.25) {
          ctx.placeSpec(
            grid,
            cx + dx,
            cy + dy,
            cz + dz,
            block,
            seed,
            mask,
            undefined,
            undefined,
            label
          );
        }
      }
    }
  }
}

export function executeSetOp(grid: VoxelVolume, op: SetOp, ctx: CompileContext, seed: number): void {
  const [x, y, z] = op.pos;
  ctx.placeSpec(grid, x, y, z, op.block, seed, op.mask, undefined, undefined, 'set');
}

export function executePointsOp(
  grid: VoxelVolume,
  op: PointsOp,
  ctx: CompileContext,
  seed: number
): void {
  for (const [x, y, z, block] of op.entries) {
    ctx.placeSpec(grid, x, y, z, block, seed, op.mask, undefined, undefined, 'points');
  }
}

export function executeBoxOp(grid: VoxelVolume, op: BoxOp, ctx: CompileContext, seed: number): void {
  const { minX, maxX, minY, maxY, minZ, maxZ } = normalizeBoxBounds(op.from, op.to);
  const t = Math.max(1, op.wallThickness ?? 1);

  for (let y = minY; y <= maxY; y++) {
    for (let z = minZ; z <= maxZ; z++) {
      for (let x = minX; x <= maxX; x++) {
        const onXEdge = x - minX < t || maxX - x < t;
        const onYEdge = y - minY < t || maxY - y < t;
        const onZEdge = z - minZ < t || maxZ - z < t;

        if (op.mode === 'hollow') {
          if (!onXEdge && !onYEdge && !onZEdge) continue;
        } else if (op.mode === 'walls') {
          if (!onXEdge && !onZEdge) continue;
        } else if (op.mode === 'frame') {
          const edgeCount = (onXEdge ? 1 : 0) + (onYEdge ? 1 : 0) + (onZEdge ? 1 : 0);
          if (edgeCount < 2) continue;
          // Auto-align log/pillar axes along frame beams & columns!
          let autoAxis: Axis | undefined;
          if (onXEdge && onZEdge && !onYEdge) autoAxis = 'y';
          else if (onYEdge && onZEdge && !onXEdge) autoAxis = 'x';
          else if (onXEdge && onYEdge && !onZEdge) autoAxis = 'z';
          else autoAxis = 'y';
          ctx.placeSpec(
            grid,
            x,
            y,
            z,
            op.block,
            seed,
            op.mask,
            { axis: autoAxis },
            ['axis'],
            'box(frame)'
          );
          continue;
        }

        ctx.placeSpec(grid, x, y, z, op.block, seed, op.mask, undefined, undefined, 'box');
      }
    }
  }
}

export function executePlaneOp(
  grid: VoxelVolume,
  op: PlaneOp,
  ctx: CompileContext,
  seed: number
): void {
  const { minX, maxX, minY, maxY, minZ, maxZ } = normalizeBoxBounds(op.from, op.to);
  for (let y = minY; y <= maxY; y++) {
    for (let z = minZ; z <= maxZ; z++) {
      for (let x = minX; x <= maxX; x++) {
        ctx.placeSpec(grid, x, y, z, op.block, seed, op.mask, undefined, undefined, 'plane');
      }
    }
  }
}

function paintSphereBrushVisited(
  grid: VoxelVolume,
  cx: number,
  cy: number,
  cz: number,
  radius: number,
  block: SetOp['block'],
  seed: number,
  ctx: CompileContext,
  mask: SetOp['mask'],
  label: string,
  visited: Uint8Array,
  bMinX: number,
  bMinY: number,
  bMinZ: number,
  bw: number,
  bh: number,
  bd: number
): void {
  if (radius <= 0.4) {
    const lx = cx - bMinX;
    const ly = cy - bMinY;
    const lz = cz - bMinZ;
    if (lx >= 0 && lx < bw && ly >= 0 && ly < bh && lz >= 0 && lz < bd) {
      const vi = lx + lz * bw + ly * bw * bd;
      if (visited[vi]) return;
      visited[vi] = 1;
    }
    ctx.placeSpec(grid, cx, cy, cz, block, seed, mask, undefined, undefined, label);
    return;
  }
  const rCeil = Math.ceil(radius);
  const r2Lim = radius * radius + 0.25;
  const x0 = Math.max(-rCeil, bMinX - cx);
  const x1 = Math.min(rCeil, bMinX + bw - 1 - cx);
  const y0 = Math.max(-rCeil, bMinY - cy);
  const y1 = Math.min(rCeil, bMinY + bh - 1 - cy);
  const z0 = Math.max(-rCeil, bMinZ - cz);
  const z1 = Math.min(rCeil, bMinZ + bd - 1 - cz);
  const layerStride = bw * bd;

  for (let dy = y0; dy <= y1; dy++) {
    const dy2 = dy * dy;
    const wy = cy + dy;
    const yOff = (wy - bMinY) * layerStride;
    for (let dz = z0; dz <= z1; dz++) {
      const dyz2 = dy2 + dz * dz;
      if (dyz2 > r2Lim) continue;
      const wz = cz + dz;
      const yzOff = yOff + (wz - bMinZ) * bw;
      for (let dx = x0; dx <= x1; dx++) {
        if (dyz2 + dx * dx <= r2Lim) {
          const wx = cx + dx;
          const vi = yzOff + (wx - bMinX);
          if (visited[vi]) continue;
          visited[vi] = 1;
          ctx.placeSpec(grid, wx, wy, wz, block, seed, mask, undefined, undefined, label);
        }
      }
    }
  }
}

export function executeLineOp(grid: VoxelVolume, op: LineOp, ctx: CompileContext, seed: number): void {
  const [x1, y1, z1] = op.from;
  const [x2, y2, z2] = op.to;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dy, dz);
  const radius = op.radius ?? 0;
  const stepDist = radius >= 2 ? Math.max(0.5, Math.min(1.5, radius * 0.25)) : 0.5;
  const steps = Math.max(Math.ceil(len / stepDist), 1);

  if (radius >= 1.5) {
    const rPad = Math.ceil(radius) + 1;
    const bMinX = Math.max(0, Math.min(x1, x2) - rPad);
    const bMaxX = Math.min(grid.size[0] - 1, Math.max(x1, x2) + rPad);
    const bMinY = Math.max(0, Math.min(y1, y2) - rPad);
    const bMaxY = Math.min(grid.size[1] - 1, Math.max(y1, y2) + rPad);
    const bMinZ = Math.max(0, Math.min(z1, z2) - rPad);
    const bMaxZ = Math.min(grid.size[2] - 1, Math.max(z1, z2) + rPad);
    const bw = bMaxX - bMinX + 1;
    const bh = bMaxY - bMinY + 1;
    const bd = bMaxZ - bMinZ + 1;
    if (bw > 0 && bh > 0 && bd > 0 && bw * bh * bd <= 8_000_000) {
      const visited = new Uint8Array(bw * bh * bd);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        paintSphereBrushVisited(
          grid,
          Math.round(x1 + dx * t),
          Math.round(y1 + dy * t),
          Math.round(z1 + dz * t),
          radius,
          op.block,
          seed,
          ctx,
          op.mask,
          'line',
          visited,
          bMinX,
          bMinY,
          bMinZ,
          bw,
          bh,
          bd
        );
      }
      return;
    }
  }

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = Math.round(x1 + dx * t);
    const cy = Math.round(y1 + dy * t);
    const cz = Math.round(z1 + dz * t);
    paintSphereBrush(grid, cx, cy, cz, radius, op.block, seed, ctx, op.mask, 'line');
  }
}

export function executeCylinderOp(
  grid: VoxelVolume,
  op: CylinderOp,
  ctx: CompileContext,
  seed: number
): void {
  const [cx, cy, cz] = op.center;
  const [r1, r2] = Array.isArray(op.radius) ? op.radius : [op.radius, op.radius];
  const axis = op.axis ?? 'y';
  const hollow = op.hollow ?? false;
  const thickness = op.thickness ?? 1;
  const innerR1 = Math.max(0, r1 - thickness);
  const innerR2 = Math.max(0, r2 - thickness);
  const maxR1 = Math.ceil(r1);
  const maxR2 = Math.ceil(r2);

  for (let h = 0; h < op.height; h++) {
    for (let b = -maxR2; b <= maxR2; b++) {
      for (let a = -maxR1; a <= maxR1; a++) {
        const normOuter = (a * a) / (r1 * r1) + (b * b) / (r2 * r2);
        if (normOuter > 1.04) continue;
        if (hollow && innerR1 > 0 && innerR2 > 0) {
          const normInner = (a * a) / (innerR1 * innerR1) + (b * b) / (innerR2 * innerR2);
          if (normInner < 0.96) continue;
        }
        let wx = cx;
        let wy = cy;
        let wz = cz;
        if (axis === 'y') {
          wx += a;
          wy += h;
          wz += b;
        } else if (axis === 'x') {
          wx += h;
          wy += a;
          wz += b;
        } else {
          wx += a;
          wy += b;
          wz += h;
        }
        ctx.placeSpec(grid, wx, wy, wz, op.block, seed, op.mask, undefined, undefined, 'cylinder');
      }
    }
  }
}

export function executeSphereOrDomeOp(
  grid: VoxelVolume,
  op: SphereOrDomeOp,
  ctx: CompileContext,
  seed: number
): void {
  const [cx, cy, cz] = op.center;
  const [rx, ry, rz] = Array.isArray(op.radius)
    ? op.radius
    : [op.radius, op.radius, op.radius];
  const hemi = op.hemisphere ?? (op.op === 'dome' ? 'top' : 'full');
  const hollow = op.hollow ?? false;
  const thickness = op.thickness ?? 1.2;

  const yStart = hemi === 'top' ? 0 : -Math.ceil(ry);
  const yEnd = hemi === 'bottom' ? 0 : Math.ceil(ry);
  const xLim = Math.ceil(rx);
  const zLim = Math.ceil(rz);

  const irx = Math.max(0.01, rx - thickness);
  const iry = Math.max(0.01, ry - thickness);
  const irz = Math.max(0.01, rz - thickness);

  for (let dy = yStart; dy <= yEnd; dy++) {
    for (let dz = -zLim; dz <= zLim; dz++) {
      for (let dx = -xLim; dx <= xLim; dx++) {
        const dOuter = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) + (dz * dz) / (rz * rz);
        if (dOuter > 1.03) continue;
        if (hollow) {
          const dInner = (dx * dx) / (irx * irx) + (dy * dy) / (iry * iry) + (dz * dz) / (irz * irz);
          if (dInner < 0.96) {
            // Keep voxel if any 6-connected face neighbor falls outside the outer ellipsoid (6-connected watertightness!)
            const onSurface =
              ((dx + 1) * (dx + 1)) / (rx * rx) + (dy * dy) / (ry * ry) + (dz * dz) / (rz * rz) > 1.03 ||
              ((dx - 1) * (dx - 1)) / (rx * rx) + (dy * dy) / (ry * ry) + (dz * dz) / (rz * rz) > 1.03 ||
              (dx * dx) / (rx * rx) + ((dy + 1) * (dy + 1)) / (ry * ry) + (dz * dz) / (rz * rz) > 1.03 ||
              (dx * dx) / (rx * rx) + ((dy - 1) * (dy - 1)) / (ry * ry) + (dz * dz) / (rz * rz) > 1.03 ||
              (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) + ((dz + 1) * (dz + 1)) / (rz * rz) > 1.03 ||
              (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) + ((dz - 1) * (dz - 1)) / (rz * rz) > 1.03;
            if (!onSurface) continue;
          }
        }
        ctx.placeSpec(
          grid,
          cx + dx,
          cy + dy,
          cz + dz,
          op.block,
          seed,
          op.mask,
          undefined,
          undefined,
          op.op
        );
      }
    }
  }
}

export function executeConeOrPyramidOp(
  grid: VoxelVolume,
  op: ConeOrPyramidOp,
  ctx: CompileContext,
  seed: number
): void {
  const [cx, cy, cz] = op.baseCenter;
  const isPyramid = op.op === 'pyramid';
  const hollow = op.hollow ?? false;
  const curve = op.curve ?? 1;

  const radiusAt = (layerY: number): number => {
    const t = op.height <= 1 ? 0 : layerY / (op.height - 1);
    return op.radius * Math.pow(Math.max(0, 1 - t), curve);
  };

  for (let dy = 0; dy < op.height; dy++) {
    const localR = radiusAt(dy);
    const prevR = dy > 0 ? radiusAt(dy - 1) : localR;
    const nextR = dy < op.height - 1 ? radiusAt(dy + 1) : 0;
    const rCeil = Math.ceil(localR);
    // Guarantee overlap with adjacent layers above/below so concave (curve < 1) spires never form sky pinholes
    const innerR = Math.max(0, Math.min(localR - 1.25, Math.min(prevR, nextR) - 0.35));

    for (let dz = -rCeil; dz <= rCeil; dz++) {
      for (let dx = -rCeil; dx <= rCeil; dx++) {
        const dist = isPyramid ? Math.max(Math.abs(dx), Math.abs(dz)) : Math.hypot(dx, dz);
        if (dist > localR + 0.35) continue;
        if (hollow && dy > 0 && dy < op.height - 1 && dist < innerR) continue;
        ctx.placeSpec(
          grid,
          cx + dx,
          cy + dy,
          cz + dz,
          op.block,
          seed,
          op.mask,
          undefined,
          undefined,
          op.op
        );
      }
    }
  }
}

function evalBezierPoint(pts: Vec3[], t: number): [number, number, number] {
  // De Casteljau's algorithm supports quadratic, cubic, or higher-order curves cleanly
  let curr: [number, number, number][] = pts.map(([x, y, z]) => [x, y, z]);
  while (curr.length > 1) {
    const next: [number, number, number][] = [];
    for (let i = 0; i < curr.length - 1; i++) {
      next.push([
        curr[i][0] + (curr[i + 1][0] - curr[i][0]) * t,
        curr[i][1] + (curr[i + 1][1] - curr[i][1]) * t,
        curr[i][2] + (curr[i + 1][2] - curr[i][2]) * t,
      ]);
    }
    curr = next;
  }
  return curr[0];
}

export function executeBezierTubeOp(
  grid: VoxelVolume,
  op: BezierTubeOp,
  ctx: CompileContext,
  seed: number
): void {
  let approxLen = 0;
  for (let i = 0; i < op.points.length - 1; i++) {
    const a = op.points[i];
    const b = op.points[i + 1];
    approxLen += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  const rStart = op.radiusStart ?? 1;
  const rEnd = op.radiusEnd ?? 0.5;
  const minR = Math.min(rStart, rEnd);
  const maxR = Math.max(rStart, rEnd);
  // Adaptive step spacing: dense for thin tubes, smoothly spaced for colossal radius-20+ tubes (zero scalloping!)
  const stepDist = minR >= 3 ? Math.max(0.5, Math.min(1.5, minR * 0.25)) : 0.4;
  const steps = Math.max(Math.ceil(approxLen / stepDist), 16);

  // Pre-evaluate curve samples and compute tight clamped bounding box for 1-write-per-voxel deduplication
  const samples: Array<[number, number, number, number]> = new Array(steps + 1);
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const [px, py, pz] = evalBezierPoint(op.points, t);
    const rx = Math.round(px);
    const ry = Math.round(py);
    const rz = Math.round(pz);
    const radius = rStart + (rEnd - rStart) * t;
    samples[i] = [rx, ry, rz, radius];
    if (rx < minX) minX = rx;
    if (rx > maxX) maxX = rx;
    if (ry < minY) minY = ry;
    if (ry > maxY) maxY = ry;
    if (rz < minZ) minZ = rz;
    if (rz > maxZ) maxZ = rz;
  }

  const rPad = Math.ceil(maxR) + 1;
  const bMinX = Math.max(0, minX - rPad);
  const bMaxX = Math.min(grid.size[0] - 1, maxX + rPad);
  const bMinY = Math.max(0, minY - rPad);
  const bMaxY = Math.min(grid.size[1] - 1, maxY + rPad);
  const bMinZ = Math.max(0, minZ - rPad);
  const bMaxZ = Math.min(grid.size[2] - 1, maxZ + rPad);
  const bw = bMaxX - bMinX + 1;
  const bh = bMaxY - bMinY + 1;
  const bd = bMaxZ - bMinZ + 1;

  if (bw > 0 && bh > 0 && bd > 0 && bw * bh * bd <= 8_000_000) {
    const visited = new Uint8Array(bw * bh * bd);
    for (let i = 0; i <= steps; i++) {
      const [rx, ry, rz, radius] = samples[i];
      paintSphereBrushVisited(
        grid,
        rx,
        ry,
        rz,
        radius,
        op.block,
        seed,
        ctx,
        op.mask,
        'bezier_tube',
        visited,
        bMinX,
        bMinY,
        bMinZ,
        bw,
        bh,
        bd
      );
    }
    return;
  }

  for (let i = 0; i <= steps; i++) {
    const [rx, ry, rz, radius] = samples[i];
    paintSphereBrush(grid, rx, ry, rz, radius, op.block, seed, ctx, op.mask, 'bezier_tube');
  }
}
