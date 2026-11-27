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
import type { Axis, Vec3 } from '../types.ts';
import type { VoxelGrid } from '../voxel-grid.ts';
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
  grid: VoxelGrid,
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

export function executeSetOp(grid: VoxelGrid, op: SetOp, ctx: CompileContext, seed: number): void {
  const [x, y, z] = op.pos;
  ctx.placeSpec(grid, x, y, z, op.block, seed, op.mask, undefined, undefined, 'set');
}

export function executePointsOp(
  grid: VoxelGrid,
  op: PointsOp,
  ctx: CompileContext,
  seed: number
): void {
  for (const [x, y, z, block] of op.entries) {
    ctx.placeSpec(grid, x, y, z, block, seed, op.mask, undefined, undefined, 'points');
  }
}

export function executeBoxOp(grid: VoxelGrid, op: BoxOp, ctx: CompileContext, seed: number): void {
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
  grid: VoxelGrid,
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

export function executeLineOp(grid: VoxelGrid, op: LineOp, ctx: CompileContext, seed: number): void {
  const [x1, y1, z1] = op.from;
  const [x2, y2, z2] = op.to;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dz = z2 - z1;
  const steps = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz), 1) * 2;
  const radius = op.radius ?? 0;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = Math.round(x1 + dx * t);
    const cy = Math.round(y1 + dy * t);
    const cz = Math.round(z1 + dz * t);
    paintSphereBrush(grid, cx, cy, cz, radius, op.block, seed, ctx, op.mask, 'line');
  }
}

export function executeCylinderOp(
  grid: VoxelGrid,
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
  grid: VoxelGrid,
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
  grid: VoxelGrid,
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
  grid: VoxelGrid,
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
  const steps = Math.max(Math.ceil(approxLen * 3), 16);
  const rStart = op.radiusStart ?? 1;
  const rEnd = op.radiusEnd ?? 0.5;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const [px, py, pz] = evalBezierPoint(op.points, t);
    const radius = rStart + (rEnd - rStart) * t;
    paintSphereBrush(
      grid,
      Math.round(px),
      Math.round(py),
      Math.round(pz),
      radius,
      op.block,
      seed,
      ctx,
      op.mask,
      'bezier_tube'
    );
  }
}
