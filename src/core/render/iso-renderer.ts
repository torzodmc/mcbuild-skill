import type { CanonicalBlockState, LintIssue, ResolvedPlacement, ResolvedZone, Vec3 } from '../types.ts';
import type { SpatialLintResult } from '../linter/spatial-linter.ts';
import type { SparseChunkGrid } from '../sparse-grid.ts';
import { VoxelGrid, isAirName } from '../voxel-grid.ts';
import { getBlockColorInfo } from './block-palette-colors.ts';
import { RgbaCanvas, type RgbaColor } from './png-encoder.ts';

export type RenderViewSpec =
  | 'iso-se'
  | 'iso-sw'
  | 'iso-nw'
  | 'iso-ne'
  | 'top'
  | `cutaway-y${number}`
  | `section-z${number}`;

export interface RenderOptions {
  buildName?: string;
  issues?: LintIssue[];
  spatial?: SpatialLintResult;
  showMarkers?: boolean;
  maxPanelsPerRow?: number;
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function shadeRgb(r: number, g: number, b: number, factor: number): [number, number, number] {
  return [clampByte(r * factor), clampByte(g * factor), clampByte(b * factor)];
}

/** Transforms world (x, y, z) to rotated view coordinates (u, v) with det = +1. */
function worldToIsoUV(
  x: number,
  z: number,
  sx: number,
  sz: number,
  angle: 'iso-se' | 'iso-sw' | 'iso-nw' | 'iso-ne'
): { u: number; v: number; su: number; sv: number } {
  switch (angle) {
    case 'iso-se':
      return { u: x, v: z, su: sx, sv: sz };
    case 'iso-sw':
      return { u: z, v: sx - 1 - x, su: sz, sv: sx };
    case 'iso-nw':
      return { u: sx - 1 - x, v: sz - 1 - z, su: sx, sv: sz };
    case 'iso-ne':
      return { u: sz - 1 - z, v: x, su: sz, sv: sx };
  }
}

function isoUVToWorld(
  u: number,
  v: number,
  sx: number,
  sz: number,
  angle: 'iso-se' | 'iso-sw' | 'iso-nw' | 'iso-ne'
): [number, number] {
  switch (angle) {
    case 'iso-se':
      return [u, v];
    case 'iso-sw':
      return [sx - 1 - v, u];
    case 'iso-nw':
      return [sx - 1 - u, sz - 1 - v];
    case 'iso-ne':
      return [v, sz - 1 - u];
  }
}

/** Rasterizes an isometric cube / partial-height voxel aligned at pixel screen center. */
function drawIsoVoxel(
  canvas: RgbaCanvas,
  cx: number,
  bottomCenterY: number,
  tw: number,
  th: number,
  bh: number,
  r: number,
  g: number,
  b: number,
  alpha: number,
  shape: ReturnType<typeof getBlockColorInfo>['shape'],
  aoTop: boolean
): void {
  let yLo = 0;
  let yHi = bh;
  let inset = 0;

  if (shape === 'slab_bottom') {
    yHi = Math.max(1, Math.round(bh * 0.5));
  } else if (shape === 'slab_top') {
    yLo = Math.floor(bh * 0.5);
  } else if (shape === 'flat') {
    yHi = Math.max(1, Math.round(bh * 0.25));
  } else if (shape === 'thin') {
    inset = Math.max(1, Math.floor(tw * 0.3));
  }

  const effTw = Math.max(2, tw - inset);
  const effTh = Math.max(1, Math.round((th * effTw) / Math.max(1, tw)));

  const topShade = aoTop ? 0.87 : 1.0;
  const leftShade = 0.83;
  const rightShade = 0.65;

  const [tr, tg, tb] = shadeRgb(r, g, b, topShade);
  const [lr, lg, lb] = shadeRgb(r, g, b, leftShade);
  const [rr, rg, rb] = shadeRgb(r, g, b, rightShade);

  // Stair step draws lower slab + shifted back step cleanly via two sub-prisms
  if (shape === 'stair') {
    const midH = Math.max(1, Math.round(bh * 0.5));
    drawIsoPrism(canvas, cx, bottomCenterY, effTw, effTh, 0, midH, tr, tg, tb, lr, lg, lb, rr, rg, rb, alpha);
    const subTw = Math.max(1, Math.round(effTw * 0.6));
    const subTh = Math.max(1, Math.round(effTh * 0.6));
    drawIsoPrism(
      canvas,
      cx,
      bottomCenterY - Math.round(effTh * 0.4),
      subTw,
      subTh,
      midH,
      bh,
      tr,
      tg,
      tb,
      lr,
      lg,
      lb,
      rr,
      rg,
      rb,
      alpha
    );
    return;
  }

  drawIsoPrism(canvas, cx, bottomCenterY, effTw, effTh, yLo, yHi, tr, tg, tb, lr, lg, lb, rr, rg, rb, alpha);
}

function drawIsoPrism(
  canvas: RgbaCanvas,
  cx: number,
  bottomCenterY: number,
  tw: number,
  th: number,
  yLo: number,
  yHi: number,
  tr: number,
  tg: number,
  tb: number,
  lr: number,
  lg: number,
  lb: number,
  rr: number,
  rg: number,
  rb: number,
  alpha: number
): void {
  const height = Math.max(1, yHi - yLo);
  // topCenterY is center of the top diamond (at y = yHi above bottomCenterY)
  const topCenterY = bottomCenterY - yHi;

  // 1) Left face (+v side: dx in [-tw, 0]) and Right face (+u side: dx in [0, tw])
  for (let dx = -tw; dx <= tw; dx++) {
    const t = Math.abs(dx) / Math.max(1, tw);
    const isLeft = dx < 0;
    const fr = isLeft ? lr : rr;
    const fg = isLeft ? lg : rg;
    const fb = isLeft ? lb : rb;
    const px = Math.round(cx + dx);
    const yFrontSlope = Math.round(topCenterY + (1 - t) * th);
    for (let k = 0; k < height; k++) {
      canvas.blendPixel(px, yFrontSlope + k, fr, fg, fb, alpha);
    }
  }

  // 2) Top diamond centered at (cx, topCenterY): N=(0,-th), S=(0,+th), W=(-tw,0), E=(+tw,0)
  for (let dy = -th; dy <= th; dy++) {
    const span = Math.round(tw * (1 - Math.abs(dy) / Math.max(1, th)));
    const py = Math.round(topCenterY + dy);
    for (let dx = -span; dx <= span; dx++) {
      canvas.blendPixel(Math.round(cx + dx), py, tr, tg, tb, alpha);
    }
  }
}

function drawMarkerDiamond(canvas: RgbaCanvas, px: number, py: number, color: RgbaColor, r = 4): void {
  const [cr, cg, cb, ca] = color;
  for (let dy = -r; dy <= r; dy++) {
    const span = r - Math.abs(dy);
    for (let dx = -span; dx <= span; dx++) {
      canvas.blendPixel(px + dx, py + dy, cr, cg, cb, ca);
    }
  }
  canvas.drawRectOutline(px - r, py - r, r * 2 + 1, r * 2 + 1, [255, 255, 255, 190]);
}

function autoCutawayY(grid: VoxelGrid): number {
  const [sx, sy, sz] = grid.size;
  let floorY = 0;
  for (let y = 0; y < Math.min(sy, 10); y++) {
    let solid = 0;
    for (let z = 0; z < sz; z++) {
      for (let x = 0; x < sx; x++) {
        if (!grid.isAir(x, y, z)) solid++;
      }
    }
    if (solid > sx * sz * 0.15) {
      floorY = y;
      break;
    }
  }
  return Math.min(sy - 1, floorY + 3);
}

function renderIsoPanel(
  grid: VoxelGrid,
  panelW: number,
  panelH: number,
  angle: 'iso-se' | 'iso-sw' | 'iso-nw' | 'iso-ne',
  maxYClip: number,
  label: string,
  issues?: LintIssue[],
  showMarkers = true
): RgbaCanvas {
  const canvas = new RgbaCanvas(panelW, panelH, [18, 25, 38, 255]);
  const [sx, sy, sz] = grid.size;
  const maxY = Math.max(0, Math.min(sy - 1, maxYClip));

  const su = angle === 'iso-se' || angle === 'iso-nw' ? sx : sz;
  const sv = angle === 'iso-se' || angle === 'iso-nw' ? sz : sx;

  // Choose tile size to fit nicely inside (panelW - 24) x (panelH - 36)
  const availW = panelW - 24;
  const availH = panelH - 38;
  let tw = 8;
  while (tw > 2) {
    const th = Math.max(1, Math.floor(tw * 0.5));
    const bh = Math.max(2, Math.round(tw * 1.15));
    const projW = (su + sv) * tw;
    const projH = (su + sv) * th + (maxY + 1) * bh;
    if (projW <= availW && projH <= availH) break;
    tw--;
  }
  const th = Math.max(1, Math.floor(tw * 0.5));
  const bh = Math.max(2, Math.round(tw * 1.15));
  const projH = (su + sv) * th + (maxY + 1) * bh;
  const originX = Math.round(panelW * 0.5 + ((sv - su) * tw) * 0.5);
  const topMargin = 26 + Math.max(0, Math.floor((availH - projH) * 0.5));
  const originY = topMargin + (maxY + 1) * bh;

  const isOpaqueFull = (wx: number, wy: number, wz: number): boolean => {
    if (!grid.inBounds(wx, wy, wz) || wy > maxY) return false;
    const st = grid.get(wx, wy, wz);
    if (isAirName(st.name)) return false;
    const info = getBlockColorInfo(st);
    return info.alpha === 255 && info.shape === 'cube';
  };

  // Strict Painter's order: ascending depth d = u + v, ascending y inside each vertical column
  const maxDepth = su + sv - 2;
  for (let d = 0; d <= maxDepth; d++) {
    const uMin = Math.max(0, d - (sv - 1));
    const uMax = Math.min(su - 1, d);
    for (let u = uMin; u <= uMax; u++) {
      const v = d - u;
      const [wx, wz] = isoUVToWorld(u, v, sx, sz, angle);
      for (let y = 0; y <= maxY; y++) {
        const st = grid.get(wx, y, wz);
        if (isAirName(st.name)) continue;

        const info = getBlockColorInfo(st);
        if (info.alpha === 255 && info.shape === 'cube') {
          const [wxU, wzU] = isoUVToWorld(u + 1, v, sx, sz, angle);
          const [wxV, wzV] = isoUVToWorld(u, v + 1, sx, sz, angle);
          const hiddenU = u + 1 < su && isOpaqueFull(wxU, y, wzU);
          const hiddenV = v + 1 < sv && isOpaqueFull(wxV, y, wzV);
          const hiddenTop = isOpaqueFull(wx, y + 1, wz);
          if (hiddenU && hiddenV && hiddenTop) continue;
        }

        // Contact AO if a higher block sits right behind-left or behind-right above top face
        const [wxBackU, wzBackU] = isoUVToWorld(u - 1, v, sx, sz, angle);
        const [wxBackV, wzBackV] = isoUVToWorld(u, v - 1, sx, sz, angle);
        const aoTop =
          !info.emissive &&
          ((u > 0 && grid.inBounds(wxBackU, y + 1, wzBackU) && !grid.isAir(wxBackU, y + 1, wzBackU)) ||
            (v > 0 && grid.inBounds(wxBackV, y + 1, wzBackV) && !grid.isAir(wxBackV, y + 1, wzBackV)));

        const screenX = originX + (u - v) * tw;
        const screenBottomY = originY + (u + v) * th - y * bh;

        let r = info.r;
        let g = info.g;
        let b = info.b;
        // Highlight cut plane top slightly
        if (maxYClip < sy - 1 && y === maxY) {
          r = clampByte(r * 1.12 + 12);
          g = clampByte(g * 1.12 + 12);
          b = clampByte(b * 1.12 + 12);
        }

        drawIsoVoxel(canvas, screenX, screenBottomY, tw, th, bh, r, g, b, info.alpha, info.shape, aoTop);
      }
    }
  }

  // Diagnostic beacons overlay
  if (showMarkers && issues) {
    for (const iss of issues) {
      if (!iss.pos) continue;
      const [ix, iy, iz] = iss.pos;
      if (!grid.inBounds(ix, iy, iz) || iy > maxY) continue;
      const { u, v } = worldToIsoUV(ix, iz, sx, sz, angle);
      const px = originX + (u - v) * tw;
      const py = originY + (u + v) * th - iy * bh - Math.round(bh * 0.5);
      const col: RgbaColor =
        iss.severity === 'error' ? [244, 63, 94, 240] : [245, 158, 11, 230];
      drawMarkerDiamond(canvas, px, py, col, Math.max(3, Math.min(5, tw)));
    }
  }

  canvas.drawRectOutline(0, 0, panelW, panelH, [45, 58, 82, 255]);
  canvas.fillRect(1, 1, panelW - 2, 20, [13, 18, 28, 225]);
  canvas.drawText(8, 7, label, [215, 228, 248, 255], 1);
  return canvas;
}

function renderTopPlanPanel(
  grid: VoxelGrid,
  panelW: number,
  panelH: number,
  label: string,
  issues?: LintIssue[],
  showMarkers = true
): RgbaCanvas {
  const canvas = new RgbaCanvas(panelW, panelH, [18, 25, 38, 255]);
  const [sx, sy, sz] = grid.size;
  const cell = Math.max(2, Math.min(18, Math.floor(Math.min((panelW - 24) / sx, (panelH - 36) / sz))));
  const offX = Math.floor((panelW - sx * cell) * 0.5);
  const offY = 24 + Math.floor((panelH - 28 - sz * cell) * 0.5);

  const heightMap = new Int16Array(sx * sz);
  heightMap.fill(-1);

  for (let z = 0; z < sz; z++) {
    for (let x = 0; x < sx; x++) {
      let topOpaqueY = -1;
      for (let y = sy - 1; y >= 0; y--) {
        const st = grid.get(x, y, z);
        if (isAirName(st.name)) continue;
        const info = getBlockColorInfo(st);
        if (info.alpha === 255) {
          topOpaqueY = y;
          break;
        }
      }
      heightMap[x + z * sx] = topOpaqueY;
    }
  }

  for (let z = 0; z < sz; z++) {
    for (let x = 0; x < sx; x++) {
      const topOpaqueY = heightMap[x + z * sx];
      const topVisibleY = topOpaqueY;
      // Blend translucent layers above topOpaqueY
      let r = 22;
      let g = 30;
      let b = 46;
      if (topOpaqueY >= 0) {
        const st = grid.get(x, topOpaqueY, z);
        const info = getBlockColorInfo(st);
        const heightBoost = info.emissive ? 1.0 : 0.72 + (0.28 * topOpaqueY) / Math.max(1, sy - 1);
        [r, g, b] = shadeRgb(info.r, info.g, info.b, heightBoost);
      }
      for (let y = Math.max(0, topVisibleY + 1); y < sy; y++) {
        const st = grid.get(x, y, z);
        if (isAirName(st.name)) continue;
        const info = getBlockColorInfo(st);
        const a = info.alpha / 255;
        r = clampByte(info.r * a + r * (1 - a));
        g = clampByte(info.g * a + g * (1 - a));
        b = clampByte(info.b * a + b * (1 - a));
      }

      if (topOpaqueY >= 0 || r !== 22) {
        const px = offX + x * cell;
        const py = offY + z * cell;
        canvas.fillRect(px, py, cell, cell, [r, g, b, 255]);
        // Step shadow where neighbor south/east is lower
        if (cell >= 3 && x + 1 < sx && heightMap[x + 1 + z * sx] < topOpaqueY) {
          canvas.fillRect(px + cell - 1, py, 1, cell, [0, 0, 0, 55]);
        }
        if (cell >= 3 && z + 1 < sz && heightMap[x + (z + 1) * sx] < topOpaqueY) {
          canvas.fillRect(px, py + cell - 1, cell, 1, [0, 0, 0, 55]);
        }
      }
    }
  }

  if (showMarkers && issues) {
    for (const iss of issues) {
      if (!iss.pos) continue;
      const [ix, , iz] = iss.pos;
      if (ix < 0 || ix >= sx || iz < 0 || iz >= sz) continue;
      const px = offX + Math.round((ix + 0.5) * cell);
      const py = offY + Math.round((iz + 0.5) * cell);
      drawMarkerDiamond(
        canvas,
        px,
        py,
        iss.severity === 'error' ? [244, 63, 94, 240] : [245, 158, 11, 230],
        Math.max(3, Math.floor(cell * 0.5))
      );
    }
  }

  canvas.drawRectOutline(0, 0, panelW, panelH, [45, 58, 82, 255]);
  canvas.fillRect(1, 1, panelW - 2, 20, [13, 18, 28, 225]);
  canvas.drawText(8, 7, label, [215, 228, 248, 255], 1);
  return canvas;
}

function renderSectionZPanel(
  grid: VoxelGrid,
  panelW: number,
  panelH: number,
  cutZ: number,
  label: string,
  issues?: LintIssue[],
  showMarkers = true
): RgbaCanvas {
  const canvas = new RgbaCanvas(panelW, panelH, [18, 25, 38, 255]);
  const [sx, sy, sz] = grid.size;
  const clampedZ = Math.max(0, Math.min(sz - 1, cutZ));
  const cell = Math.max(2, Math.min(18, Math.floor(Math.min((panelW - 24) / sx, (panelH - 36) / sy))));
  const offX = Math.floor((panelW - sx * cell) * 0.5);
  const offY = 24 + Math.floor((panelH - 28 - sy * cell) * 0.5);

  for (let y = 0; y < sy; y++) {
    const drawY = offY + (sy - 1 - y) * cell;
    for (let x = 0; x < sx; x++) {
      // Draw cut plane voxel, or faded interior depth 1..5 blocks behind cutZ
      let chosen: { st: CanonicalBlockState; depth: number } | null = null;
      for (let dz = 0; dz <= 6; dz++) {
        const z = clampedZ - dz;
        if (z < 0) break;
        const st = grid.get(x, y, z);
        if (!isAirName(st.name)) {
          chosen = { st, depth: dz };
          break;
        }
      }
      if (!chosen) continue;

      const info = getBlockColorInfo(chosen.st);
      const fade = chosen.depth === 0 ? 1.0 : Math.max(0.42, 0.82 - chosen.depth * 0.08);
      const [r, g, b] = shadeRgb(info.r, info.g, info.b, fade);
      const drawX = offX + x * cell;
      if (info.shape === 'slab_bottom') {
        canvas.fillRect(drawX, drawY + Math.floor(cell * 0.5), cell, Math.ceil(cell * 0.5), [r, g, b, info.alpha]);
      } else if (info.shape === 'slab_top') {
        canvas.fillRect(drawX, drawY, cell, Math.ceil(cell * 0.5), [r, g, b, info.alpha]);
      } else {
        canvas.fillRect(drawX, drawY, cell, cell, [r, g, b, info.alpha]);
      }
      if (chosen.depth === 0 && cell >= 4) {
        canvas.drawRectOutline(drawX, drawY, cell, cell, [255, 255, 255, 42]);
      }
    }
  }

  if (showMarkers && issues) {
    for (const iss of issues) {
      if (!iss.pos) continue;
      const [ix, iy, iz] = iss.pos;
      if (Math.abs(iz - clampedZ) > 3) continue;
      const px = offX + Math.round((ix + 0.5) * cell);
      const py = offY + Math.round((sy - 1 - iy + 0.5) * cell);
      drawMarkerDiamond(
        canvas,
        px,
        py,
        iss.severity === 'error' ? [244, 63, 94, 240] : [245, 158, 11, 230],
        Math.max(3, Math.floor(cell * 0.5))
      );
    }
  }

  canvas.drawRectOutline(0, 0, panelW, panelH, [45, 58, 82, 255]);
  canvas.fillRect(1, 1, panelW - 2, 20, [13, 18, 28, 225]);
  canvas.drawText(8, 7, label, [215, 228, 248, 255], 1);
  return canvas;
}

function renderSinglePanel(
  grid: VoxelGrid,
  view: RenderViewSpec,
  panelW: number,
  panelH: number,
  options: RenderOptions
): RgbaCanvas {
  const showMarkers = options.showMarkers !== false;
  if (view === 'top') {
    return renderTopPlanPanel(grid, panelW, panelH, 'TOP PLAN', options.issues, showMarkers);
  }
  if (view.startsWith('cutaway-y')) {
    const val = parseInt(view.slice('cutaway-y'.length), 10);
    const yCut = Number.isNaN(val) ? autoCutawayY(grid) : val;
    return renderIsoPanel(
      grid,
      panelW,
      panelH,
      'iso-se',
      yCut,
      `INTERIOR CUTAWAY Y<= ${yCut}`,
      options.issues,
      showMarkers
    );
  }
  if (view.startsWith('section-z')) {
    const val = parseInt(view.slice('section-z'.length), 10);
    const zCut = Number.isNaN(val) ? Math.floor(grid.size[2] / 2) : val;
    return renderSectionZPanel(
      grid,
      panelW,
      panelH,
      zCut,
      `SECTION Z=${zCut}`,
      options.issues,
      showMarkers
    );
  }
  const labels: Record<'iso-se' | 'iso-sw' | 'iso-nw' | 'iso-ne', string> = {
    'iso-se': 'ISO SE (FRONT/RIGHT)',
    'iso-sw': 'ISO SW (FRONT/LEFT)',
    'iso-nw': 'ISO NW (REAR/LEFT)',
    'iso-ne': 'ISO NE (REAR/RIGHT)',
  };
  const angle: 'iso-se' | 'iso-sw' | 'iso-nw' | 'iso-ne' =
    view === 'iso-sw' || view === 'iso-nw' || view === 'iso-ne' ? view : 'iso-se';
  return renderIsoPanel(
    grid,
    panelW,
    panelH,
    angle,
    grid.size[1] - 1,
    labels[angle],
    options.issues,
    showMarkers
  );
}

/**
 * Renders a 6-panel (1280x860) diagnostic contact-sheet PNG directly from VoxelGrid in pure Node.
 */
export function renderContactSheetPng(grid: VoxelGrid, options: RenderOptions = {}): Uint8Array {
  const cutY = autoCutawayY(grid);
  const midZ = Math.floor(grid.size[2] / 2);
  const defaultViews: RenderViewSpec[] = [
    'iso-se',
    'iso-sw',
    'iso-nw',
    'top',
    `cutaway-y${cutY}`,
    `section-z${midZ}`,
  ];
  return renderViewsPng(grid, defaultViews, options);
}

/** Renders arbitrary ordered views into a crisp labeled PNG contact sheet. */
export function renderViewsPng(
  grid: VoxelGrid,
  views: RenderViewSpec[],
  options: RenderOptions = {}
): Uint8Array {
  const cols = views.length === 1 ? 1 : views.length <= 2 ? 2 : options.maxPanelsPerRow ?? 3;
  const rows = Math.max(1, Math.ceil(views.length / cols));
  const width = 1280;
  const height = rows === 2 && cols === 3 ? 860 : 42 + rows * 408 + 10;
  const padX = 12;
  const gap = 10;
  const headerH = 42;
  const panelW = Math.floor((width - padX * 2 - gap * (cols - 1)) / cols);
  const panelH = Math.floor((height - headerH - gap * (rows + 1)) / rows);

  const sheet = new RgbaCanvas(width, height, [11, 15, 24, 255]);

  // Top Header Bar
  sheet.fillRect(0, 0, width, headerH, [19, 27, 43, 255]);
  sheet.fillRect(0, headerH - 1, width, 1, [45, 58, 82, 255]);

  const title = (options.buildName ?? 'MCBUILD PREVIEW').slice(0, 40);
  const errCount = (options.issues ?? []).filter((i) => i.severity === 'error').length;
  const warnCount = (options.issues ?? []).filter((i) => i.severity === 'warning').length;
  const leaks = options.spatial?.summary.skyLeakCount ?? 0;

  sheet.drawText(14, 15, `${title}`, [235, 242, 255, 255], 2);
  const metaText = `SIZE ${grid.size.join('X')} | BLOCKS ${grid.countNonAir()} | ERR ${errCount} | WARN ${warnCount} | LEAKS ${leaks}`;
  const metaColor: RgbaColor =
    errCount > 0 || leaks > 0 ? [251, 113, 133, 255] : warnCount > 0 ? [251, 191, 36, 255] : [52, 211, 153, 255];
  sheet.drawText(Math.max(460, width - metaText.length * 6 - 16), 18, metaText, metaColor, 1);

  for (let i = 0; i < views.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const px = padX + col * (panelW + gap);
    const py = headerH + gap + row * (panelH + gap);
    const panel = renderSinglePanel(grid, views[i], panelW, panelH, options);
    sheet.blit(panel, px, py);
  }

  return sheet.toPng();
}

const MODULE_WIRE_COLORS: RgbaColor[] = [
  [56, 189, 248, 255],
  [52, 211, 153, 255],
  [251, 191, 36, 255],
  [192, 132, 252, 255],
  [248, 113, 113, 255],
  [251, 146, 60, 255],
];

function getModuleWireColor(modName: string): RgbaColor {
  let h = 0;
  for (let i = 0; i < modName.length; i++) h = (h * 31 + modName.charCodeAt(i)) | 0;
  return MODULE_WIRE_COLORS[Math.abs(h) % MODULE_WIRE_COLORS.length];
}

function renderSparseIsoPanel(
  world: SparseChunkGrid,
  cropMin: Vec3,
  cropMax: Vec3,
  panelW: number,
  panelH: number,
  angle: 'iso-se' | 'iso-sw' | 'iso-nw' | 'iso-ne',
  maxYClip: number,
  label: string,
  issues?: LintIssue[],
  showMarkers = true
): RgbaCanvas {
  const canvas = new RgbaCanvas(panelW, panelH, [18, 25, 38, 255]);
  const sx = Math.max(1, cropMax[0] - cropMin[0] + 1);
  const sy = Math.max(1, Math.min(cropMax[1], maxYClip) + 1);
  const sz = Math.max(1, cropMax[2] - cropMin[2] + 1);

  const su = angle === 'iso-se' || angle === 'iso-nw' ? sx : sz;
  const sv = angle === 'iso-se' || angle === 'iso-nw' ? sz : sx;

  const availW = panelW - 28;
  const availH = panelH - 42;
  const tw = Math.min(8, Math.min(availW / Math.max(1, su + sv), availH / Math.max(1, (su + sv) * 0.5 + sy * 1.15)));
  const th = tw * 0.5;
  const bh = tw * 1.15;

  const projH = (su + sv) * th + sy * bh;
  const originX = panelW * 0.5 + (sv - su) * tw * 0.5;
  const topMargin = 26 + Math.max(0, (availH - projH) * 0.5);
  const originY = topMargin + sy * bh;

  const zBuf = new Float32Array(panelW * panelH);
  zBuf.fill(-Infinity);

  const isClippedOpaqueCube = (wx: number, wy: number, wz: number): boolean => {
    if (wy > maxYClip || !world.inBounds(wx, wy, wz)) return false;
    const st = world.get(wx, wy, wz);
    if (isAirName(st.name)) return false;
    const info = getBlockColorInfo(st);
    return info.alpha === 255 && info.shape === 'cube';
  };

  // Iterate only active non-air chunks inside crop bounds & paint with exact depth buffer
  world.forEachNonAirInBox([cropMin[0], 0, cropMin[2]], [cropMax[0], maxYClip, cropMax[2]], (wx, wy, wz, st) => {
    const lx = wx - cropMin[0];
    const lz = wz - cropMin[2];
    const { u, v } = worldToIsoUV(lx, lz, sx, sz, angle);
    const info = getBlockColorInfo(st);

    // Quick visibility cull on viewer-facing sides
    if (info.alpha === 255 && info.shape === 'cube') {
      const [offUX, offUZ] = isoUVToWorld(u + 1, v, sx, sz, angle);
      const [offVX, offVZ] = isoUVToWorld(u, v + 1, sx, sz, angle);
      const nuX = cropMin[0] + offUX;
      const nuZ = cropMin[2] + offUZ;
      const nvX = cropMin[0] + offVX;
      const nvZ = cropMin[2] + offVZ;
      if (
        isClippedOpaqueCube(wx, wy + 1, wz) &&
        isClippedOpaqueCube(nuX, wy, nuZ) &&
        isClippedOpaqueCube(nvX, wy, nvZ)
      ) {
        return;
      }
    }

    const screenX = originX + (u - v) * tw;
    const screenY = originY + (u + v) * th - wy * bh;
    const depth = (u + v) * 1.0001 + wy * 0.02;

    const px0 = Math.floor(screenX - Math.max(0.5, tw));
    const px1 = Math.ceil(screenX + Math.max(0.5, tw));
    const py0 = Math.floor(screenY - Math.max(1, bh + th));
    const py1 = Math.ceil(screenY + Math.max(0.5, th));

    const yFactor = info.emissive ? 1.0 : Math.max(0.68, 0.78 + 0.22 * (wy / Math.max(1, sy)));
    const [lr, lg, lb] = shadeRgb(info.r, info.g, info.b, yFactor);
    const [tr, tg, tb] = shadeRgb(info.r, info.g, info.b, Math.min(1.08, yFactor + 0.14));

    for (let py = py0; py <= py1; py++) {
      if (py < 21 || py >= panelH) continue;
      const isTopPart = py <= Math.floor(screenY - bh * 0.65);
      const r = isTopPart ? tr : lr;
      const g = isTopPart ? tg : lg;
      const b = isTopPart ? tb : lb;
      for (let px = px0; px <= px1; px++) {
        if (px < 0 || px >= panelW) continue;
        const pIdx = py * panelW + px;
        const pixelDepth = depth + (isTopPart ? 0.004 : 0);
        if (pixelDepth >= zBuf[pIdx]) {
          zBuf[pIdx] = pixelDepth;
          canvas.blendPixel(px, py, r, g, b, info.alpha);
        }
      }
    }
  });

  if (showMarkers && issues) {
    for (const iss of issues) {
      if (!iss.pos) continue;
      const [ix, iy, iz] = iss.pos;
      if (ix < cropMin[0] || ix > cropMax[0] || iz < cropMin[2] || iz > cropMax[2] || iy > maxYClip) continue;
      const { u, v } = worldToIsoUV(ix - cropMin[0], iz - cropMin[2], sx, sz, angle);
      const px = Math.round(originX + (u - v) * tw);
      const py = Math.round(originY + (u + v) * th - iy * bh);
      const col: RgbaColor =
        iss.severity === 'error' ? [244, 63, 94, 240] : [245, 158, 11, 230];
      drawMarkerDiamond(canvas, px, py, col, 4);
    }
  }

  canvas.drawRectOutline(0, 0, panelW, panelH, [45, 58, 82, 255]);
  canvas.fillRect(1, 1, panelW - 2, 20, [13, 18, 28, 225]);
  canvas.drawText(8, 7, label, [215, 228, 248, 255], 1);
  return canvas;
}

function renderSparseTopPlanPanel(
  world: SparseChunkGrid,
  placements: ResolvedPlacement[],
  cropMin: Vec3,
  cropMax: Vec3,
  panelW: number,
  panelH: number,
  label: string,
  issues?: LintIssue[],
  showLabels = true
): RgbaCanvas {
  const canvas = new RgbaCanvas(panelW, panelH, [18, 25, 38, 255]);
  const sx = Math.max(1, cropMax[0] - cropMin[0] + 1);
  const sz = Math.max(1, cropMax[2] - cropMin[2] + 1);
  const scale = Math.min((panelW - 24) / sx, (panelH - 36) / sz);
  const offX = (panelW - sx * scale) * 0.5;
  const offY = 24 + (panelH - 28 - sz * scale) * 0.5;
  const maxY = Math.max(1, world.size[1] - 1);

  const heightBuf = new Int32Array(panelW * panelH);
  heightBuf.fill(-1);

  world.forEachNonAirInBox([cropMin[0], 0, cropMin[2]], cropMax, (wx, wy, wz, st) => {
    const px0 = Math.floor(offX + (wx - cropMin[0]) * scale);
    const py0 = Math.floor(offY + (wz - cropMin[2]) * scale);
    const px1 = Math.max(px0, Math.floor(offX + (wx - cropMin[0] + 1) * scale - 0.01));
    const py1 = Math.max(py0, Math.floor(offY + (wz - cropMin[2] + 1) * scale - 0.01));
    const info = getBlockColorInfo(st);
    const boost = info.emissive ? 1.0 : 0.72 + (0.28 * wy) / maxY;
    const [r, g, b] = shadeRgb(info.r, info.g, info.b, boost);

    for (let py = py0; py <= py1; py++) {
      if (py < 21 || py >= panelH) continue;
      for (let px = px0; px <= px1; px++) {
        if (px < 0 || px >= panelW) continue;
        const pIdx = py * panelW + px;
        if (wy > heightBuf[pIdx]) {
          heightBuf[pIdx] = wy;
          canvas.blendPixel(px, py, r, g, b, info.alpha);
        }
      }
    }
  });

  if (showLabels) {
    const labeledModules = new Set<string>();
    for (const pl of placements) {
      const rx0 = Math.round(offX + (pl.from[0] - cropMin[0]) * scale);
      const ry0 = Math.round(offY + (pl.from[2] - cropMin[2]) * scale);
      const rw = Math.max(4, Math.round((pl.to[0] - pl.from[0] + 1) * scale));
      const rh = Math.max(4, Math.round((pl.to[2] - pl.from[2] + 1) * scale));
      const col = getModuleWireColor(pl.module);
      canvas.drawRectOutline(rx0, ry0, rw, rh, [col[0], col[1], col[2], 185]);
      // Label first instance of each module + non-repeated landmarks
      if (!labeledModules.has(pl.module) || rw >= 44) {
        labeledModules.add(pl.module);
        const tag = pl.id.slice(0, 12);
        canvas.fillRect(rx0 + 2, ry0 + 2, tag.length * 6 + 4, 11, [11, 15, 24, 210]);
        canvas.drawText(rx0 + 4, ry0 + 4, tag, col, 1);
      }
    }
  }

  if (issues) {
    for (const iss of issues) {
      if (!iss.pos) continue;
      const [ix, , iz] = iss.pos;
      const px = Math.round(offX + (ix - cropMin[0] + 0.5) * scale);
      const py = Math.round(offY + (iz - cropMin[2] + 0.5) * scale);
      drawMarkerDiamond(
        canvas,
        px,
        py,
        iss.severity === 'error' ? [244, 63, 94, 240] : [245, 158, 11, 230],
        4
      );
    }
  }

  canvas.drawRectOutline(0, 0, panelW, panelH, [45, 58, 82, 255]);
  canvas.fillRect(1, 1, panelW - 2, 20, [13, 18, 28, 225]);
  canvas.drawText(8, 7, label, [215, 228, 248, 255], 1);
  return canvas;
}

function renderSparseSectionZPanel(
  world: SparseChunkGrid,
  cropMin: Vec3,
  cropMax: Vec3,
  panelW: number,
  panelH: number,
  cutZ: number,
  label: string
): RgbaCanvas {
  const canvas = new RgbaCanvas(panelW, panelH, [18, 25, 38, 255]);
  const sx = Math.max(1, cropMax[0] - cropMin[0] + 1);
  const sy = Math.max(1, cropMax[1] + 1);
  const scale = Math.min((panelW - 24) / sx, (panelH - 36) / sy);
  const offX = (panelW - sx * scale) * 0.5;
  const offY = 24 + (panelH - 28 - sy * scale) * 0.5;
  const zMin = Math.max(0, cutZ - 6);
  const zBuf = new Int32Array(panelW * panelH);
  zBuf.fill(-1);

  world.forEachNonAirInBox([cropMin[0], 0, zMin], [cropMax[0], cropMax[1], cutZ], (wx, wy, wz, st) => {
    const px0 = Math.floor(offX + (wx - cropMin[0]) * scale);
    const py0 = Math.floor(offY + (sy - 1 - wy) * scale);
    const px1 = Math.max(px0, Math.floor(offX + (wx - cropMin[0] + 1) * scale - 0.01));
    const py1 = Math.max(py0, Math.floor(offY + (sy - wy) * scale - 0.01));
    const depthDist = cutZ - wz;
    const fade = depthDist === 0 ? 1.0 : Math.max(0.45, 0.85 - depthDist * 0.07);
    const info = getBlockColorInfo(st);
    const [r, g, b] = shadeRgb(info.r, info.g, info.b, fade);

    for (let py = py0; py <= py1; py++) {
      if (py < 21 || py >= panelH) continue;
      for (let px = px0; px <= px1; px++) {
        if (px < 0 || px >= panelW) continue;
        const pIdx = py * panelW + px;
        if (wz >= zBuf[pIdx]) {
          zBuf[pIdx] = wz;
          canvas.blendPixel(px, py, r, g, b, info.alpha);
        }
      }
    }
  });

  canvas.drawRectOutline(0, 0, panelW, panelH, [45, 58, 82, 255]);
  canvas.fillRect(1, 1, panelW - 2, 20, [13, 18, 28, 225]);
  canvas.drawText(8, 7, label, [215, 228, 248, 255], 1);
  return canvas;
}

/**
 * Scale-adaptive 6-panel (1280x860) PNG contact sheet for massive 300-1000+ block sparse assemblies.
 */
export function renderAssemblyOverviewPng(
  world: SparseChunkGrid,
  placements: ResolvedPlacement[],
  options: {
    buildName?: string;
    issues?: LintIssue[];
    showMarkers?: boolean;
    showLabels?: boolean;
  } = {}
): Uint8Array {
  const rawBounds = world.getNonAirBounds();
  const cropMin: Vec3 = rawBounds
    ? [Math.max(0, rawBounds.min[0] - 2), 0, Math.max(0, rawBounds.min[2] - 2)]
    : [0, 0, 0];
  const cropMax: Vec3 = rawBounds
    ? [
        Math.min(world.size[0] - 1, rawBounds.max[0] + 2),
        Math.min(world.size[1] - 1, rawBounds.max[1] + 1),
        Math.min(world.size[2] - 1, rawBounds.max[2] + 2),
      ]
    : [world.size[0] - 1, world.size[1] - 1, world.size[2] - 1];

  const cutY = Math.min(cropMax[1], Math.max(3, Math.floor(cropMax[1] * 0.25)));
  const midZ = Math.floor((cropMin[2] + cropMax[2]) / 2);

  const width = 1280;
  const height = 860;
  const padX = 12;
  const gap = 10;
  const headerH = 42;
  const panelW = Math.floor((width - padX * 2 - gap * 2) / 3);
  const panelH = Math.floor((height - headerH - gap * 3) / 2);

  const sheet = new RgbaCanvas(width, height, [11, 15, 24, 255]);
  sheet.fillRect(0, 0, width, headerH, [19, 27, 43, 255]);
  sheet.fillRect(0, headerH - 1, width, 1, [45, 58, 82, 255]);

  const title = (options.buildName ?? 'ASSEMBLY PREVIEW').slice(0, 38);
  const errCount = (options.issues ?? []).filter((i) => i.severity === 'error').length;
  const warnCount = (options.issues ?? []).filter((i) => i.severity === 'warning').length;
  sheet.drawText(14, 15, title, [235, 242, 255, 255], 2);
  const metaText = `WORLD ${world.size.join('X')} | BLOCKS ${world.countNonAir()} | WINGS ${placements.length} | ERR ${errCount} | WARN ${warnCount}`;
  const metaColor: RgbaColor =
    errCount > 0 ? [251, 113, 133, 255] : warnCount > 0 ? [251, 191, 36, 255] : [52, 211, 153, 255];
  sheet.drawText(Math.max(460, width - metaText.length * 6 - 16), 18, metaText, metaColor, 1);

  const panels = [
    renderSparseIsoPanel(world, cropMin, cropMax, panelW, panelH, 'iso-se', cropMax[1], 'ISO SE OVERVIEW', options.issues, options.showMarkers !== false),
    renderSparseIsoPanel(world, cropMin, cropMax, panelW, panelH, 'iso-sw', cropMax[1], 'ISO SW OVERVIEW', options.issues, options.showMarkers !== false),
    renderSparseIsoPanel(world, cropMin, cropMax, panelW, panelH, 'iso-nw', cropMax[1], 'ISO NW OVERVIEW', options.issues, options.showMarkers !== false),
    renderSparseTopPlanPanel(world, placements, cropMin, cropMax, panelW, panelH, 'TOP PLAN + REGIONS', options.issues, options.showLabels !== false),
    renderSparseIsoPanel(world, cropMin, cropMax, panelW, panelH, 'iso-se', cutY, `CUTAWAY Y<= ${cutY}`, options.issues, options.showMarkers !== false),
    renderSparseSectionZPanel(world, cropMin, cropMax, panelW, panelH, midZ, `SECTION Z=${midZ}`),
  ];

  for (let i = 0; i < panels.length; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    sheet.blit(panels[i], padX + col * (panelW + gap), headerH + gap + row * (panelH + gap));
  }

  return sheet.toPng();
}

/**
 * Fast (<50ms) Stage-1 wireframe massing & socket preview PNG for assembly planning before full detailing.
 */
export function renderAssemblyWireframePng(
  worldSize: Vec3,
  placements: ResolvedPlacement[],
  connections: Array<{ fromPos: Vec3; toPos: Vec3 }>,
  options: { buildName?: string } = {}
): Uint8Array {
  const width = 1280;
  const height = 680;
  const sheet = new RgbaCanvas(width, height, [11, 15, 24, 255]);
  const headerH = 42;
  sheet.fillRect(0, 0, width, headerH, [19, 27, 43, 255]);
  sheet.fillRect(0, headerH - 1, width, 1, [45, 58, 82, 255]);
  sheet.drawText(14, 15, `${(options.buildName ?? 'ASSEMBLY MASSING').slice(0, 38)} (WIREFRAME)`, [235, 242, 255, 255], 2);

  const panelW = 620;
  const panelH = 616;
  const [sx, sy, sz] = worldSize;

  // Left Panel: Top Massing Plan
  const topPanel = new RgbaCanvas(panelW, panelH, [18, 25, 38, 255]);
  const topScale = Math.min((panelW - 40) / Math.max(1, sx), (panelH - 50) / Math.max(1, sz));
  const tOffX = (panelW - sx * topScale) * 0.5;
  const tOffY = 28 + (panelH - 36 - sz * topScale) * 0.5;

  topPanel.drawRectOutline(Math.round(tOffX), Math.round(tOffY), Math.round(sx * topScale), Math.round(sz * topScale), [51, 65, 85, 255]);
  for (const pl of placements) {
    const x0 = Math.round(tOffX + pl.from[0] * topScale);
    const y0 = Math.round(tOffY + pl.from[2] * topScale);
    const w = Math.max(4, Math.round(pl.size[0] * topScale));
    const h = Math.max(4, Math.round(pl.size[2] * topScale));
    const col = getModuleWireColor(pl.module);
    topPanel.fillRect(x0, y0, w, h, [col[0], col[1], col[2], 45]);
    topPanel.drawRectOutline(x0, y0, w, h, col);
    topPanel.drawText(x0 + 3, y0 + 3, pl.id.slice(0, 14), col, 1);
  }
  for (const c of connections) {
    topPanel.drawLine(
      tOffX + c.fromPos[0] * topScale,
      tOffY + c.fromPos[2] * topScale,
      tOffX + c.toPos[0] * topScale,
      tOffY + c.toPos[2] * topScale,
      [52, 211, 153, 255]
    );
  }
  topPanel.drawRectOutline(0, 0, panelW, panelH, [45, 58, 82, 255]);
  topPanel.drawText(8, 7, 'TOP MASSING PLAN + SOCKETS', [215, 228, 248, 255], 1);
  sheet.blit(topPanel, 14, 52);

  // Right Panel: 3D Iso Wireframe Massing
  const isoPanel = new RgbaCanvas(panelW, panelH, [18, 25, 38, 255]);
  const tw = Math.min((panelW - 40) / Math.max(1, sx + sz), (panelH - 50) / Math.max(1, (sx + sz) * 0.5 + sy * 1.15));
  const th = tw * 0.5;
  const bh = tw * 1.15;
  const origX = panelW * 0.5 + (sz - sx) * tw * 0.5;
  const origY = 30 + (panelH - 40 - ((sx + sz) * th + sy * bh)) * 0.5 + sy * bh;
  const proj = (x: number, y: number, z: number): [number, number] => [
    origX + (x - z) * tw,
    origY + (x + z) * th - y * bh,
  ];

  for (const pl of placements) {
    const col = getModuleWireColor(pl.module);
    const [x0, y0, z0] = pl.from;
    const x1 = pl.to[0] + 1;
    const y1 = pl.to[1] + 1;
    const z1 = pl.to[2] + 1;
    const b00 = proj(x0, y0, z0);
    const b10 = proj(x1, y0, z0);
    const b11 = proj(x1, y0, z1);
    const b01 = proj(x0, y0, z1);
    const t00 = proj(x0, y1, z0);
    const t10 = proj(x1, y1, z0);
    const t11 = proj(x1, y1, z1);
    const t01 = proj(x0, y1, z1);
    const edges: [[number, number], [number, number]][] = [
      [b00, b10], [b10, b11], [b11, b01], [b01, b00],
      [t00, t10], [t10, t11], [t11, t01], [t01, t00],
      [b00, t00], [b10, t10], [b11, t11], [b01, t01],
    ];
    for (const [pA, pB] of edges) {
      isoPanel.drawLine(pA[0], pA[1], pB[0], pB[1], col);
    }
  }
  isoPanel.drawRectOutline(0, 0, panelW, panelH, [45, 58, 82, 255]);
  isoPanel.drawText(8, 7, 'ISO SE 3D MASSING', [215, 228, 248, 255], 1);
  sheet.blit(isoPanel, 646, 52);

  return sheet.toPng();
}

/**
 * Crops a tight [from..to] sub-region out of a SparseChunkGrid and renders full-detail 6-panel PNG inspection.
 */
export function renderFocusRegionPng(
  world: SparseChunkGrid,
  from: Vec3,
  to: Vec3,
  options: RenderOptions = {}
): Uint8Array {
  const x0 = Math.max(0, Math.min(from[0], to[0]));
  const y0 = Math.max(0, Math.min(from[1], to[1]));
  const z0 = Math.max(0, Math.min(from[2], to[2]));
  const x1 = Math.min(world.size[0] - 1, Math.max(from[0], to[0]));
  const y1 = Math.min(world.size[1] - 1, Math.max(from[1], to[1]));
  const z1 = Math.min(world.size[2] - 1, Math.max(from[2], to[2]));

  const subGrid = world.extractSubGrid([x0, y0, z0], [x1, y1, z1]);
  const shiftedIssues = (options.issues ?? [])
    .filter((iss) => {
      if (!iss.pos) return false;
      const [ix, iy, iz] = iss.pos;
      return ix >= x0 && ix <= x1 && iy >= y0 && iy <= y1 && iz >= z0 && iz <= z1;
    })
    .map((iss) => ({
      ...iss,
      pos: [iss.pos[0] - x0, iss.pos[1] - y0, iss.pos[2] - z0] as Vec3,
    }));

  return renderContactSheetPng(subGrid, {
    ...options,
    issues: shiftedIssues,
  });
}

/**
 * Extracts distinct interior floor elevations from declared zones or walkable solid plane histograms.
 */
export function detectDistinctFloorYs(
  grid: VoxelGrid,
  zones?: Record<string, ResolvedZone>
): number[] {
  const ySet = new Set<number>();
  if (zones) {
    for (const z of Object.values(zones)) {
      if (z.kind === 'room' || z.kind === 'hallway' || z.kind === 'stairwell') {
        ySet.add(z.floorY ?? z.from[1]);
      }
    }
  }
  if (ySet.size > 0) {
    return [...ySet].sort((a, b) => a - b);
  }

  // Fallback histogram of Y planes with abundant walkable head-clear air
  const [sx, sy, sz] = grid.size;
  const counts = new Int32Array(sy);
  for (let y = 1; y < sy - 2; y++) {
    for (let z = 1; z < sz - 1; z++) {
      for (let x = 1; x < sx - 1; x++) {
        if (!grid.isAir(x, y - 1, z) && isAirName(grid.getName(x, y, z)) && isAirName(grid.getName(x, y + 1, z))) {
          counts[y]++;
        }
      }
    }
  }
  const peak = Math.max(8, ...Array.from(counts));
  const selected: number[] = [];
  for (let y = 1; y < sy - 2; y++) {
    if (counts[y] >= Math.max(10, Math.floor(peak * 0.25))) {
      if (selected.length === 0 || y - selected[selected.length - 1] >= 3) {
        selected.push(y);
      }
    }
  }
  return selected.length > 0 ? selected : [autoCutawayY(grid)];
}

/**
 * Renders a crisp high-resolution annotated 2D top-down architectural floorplan at walkable floor level `floorY`.
 */
export function renderFloorPlanPng(
  grid: VoxelGrid,
  floorY: number,
  options: {
    buildName?: string;
    zones?: Record<string, ResolvedZone>;
    spatial?: SpatialLintResult;
    issues?: LintIssue[];
    showMarkers?: boolean;
  } = {}
): Uint8Array {
  const width = 800;
  const height = 800;
  const canvas = new RgbaCanvas(width, height, [15, 21, 34, 255]);
  const [sx, sy, sz] = grid.size;
  const scale = Math.max(4, Math.min(36, Math.floor(Math.min((width - 48) / sx, (height - 84) / sz))));
  const offX = Math.floor((width - sx * scale) * 0.5);
  const offY = 48 + Math.floor((height - 64 - sz * scale) * 0.5);
  const yFloorSlab = Math.max(0, floorY - 1);
  const yWall = Math.min(sy - 1, floorY + 1);
  const yFeet = Math.min(sy - 1, floorY);

  for (let z = 0; z < sz; z++) {
    for (let x = 0; x < sx; x++) {
      const px = offX + x * scale;
      const py = offY + z * scale;

      const floorSt = grid.get(x, yFloorSlab, z);
      if (!isAirName(floorSt.name)) {
        const fi = getBlockColorInfo(floorSt);
        canvas.fillRect(px, py, scale, scale, [fi.r, fi.g, fi.b, 145]);
      }

      const feetSt = grid.get(x, yFeet, z);
      const wallSt = grid.get(x, yWall, z);
      if (!isAirName(wallSt.name) && wallSt.name !== 'minecraft:torch' && !wallSt.name.endsWith('_lantern')) {
        const wi = getBlockColorInfo(wallSt);
        const factor = wallSt.name.endsWith('_door') ? 1.15 : 0.72;
        const [r, g, b] = shadeRgb(wi.r, wi.g, wi.b, factor);
        canvas.fillRect(px, py, scale, scale, [r, g, b, wi.alpha]);
      } else if (!isAirName(feetSt.name)) {
        const ki = getBlockColorInfo(feetSt);
        canvas.fillRect(px, py, scale, scale, [ki.r, ki.g, ki.b, ki.alpha]);
        if (feetSt.name.endsWith('_stairs')) {
          canvas.drawRectOutline(px, py, scale, scale, [250, 204, 21, 210]);
        }
      }

      // Highlight unreachable enclosed floor tiles softly
      if (options.spatial && isAirName(feetSt.name) && !isAirName(floorSt.name)) {
        const rIdx = grid.index(x, yFeet, z);
        if (options.spatial.reachableMask[rIdx] === 1) {
          canvas.fillRect(px, py, scale, scale, [56, 189, 248, 22]);
        }
      }
    }
  }

  // Draw Zone Outlines & Labels matching floorY
  if (options.zones) {
    const palette: RgbaColor[] = [
      [56, 189, 248, 230],
      [52, 211, 153, 230],
      [251, 146, 60, 230],
      [192, 132, 252, 230],
      [250, 204, 21, 230],
    ];
    let zIdx = 0;
    for (const [zName, zone] of Object.entries(options.zones)) {
      const fy = zone.floorY ?? zone.from[1];
      if (floorY < zone.from[1] - 1 || (fy !== floorY && (floorY < zone.from[1] || floorY > zone.to[1]))) {
        continue;
      }
      const col = palette[zIdx % palette.length];
      zIdx++;
      const zx = offX + zone.from[0] * scale;
      const zy = offY + zone.from[2] * scale;
      const zw = Math.max(4, (zone.to[0] - zone.from[0] + 1) * scale);
      const zd = Math.max(4, (zone.to[2] - zone.from[2] + 1) * scale);
      canvas.drawRectOutline(zx, zy, zw, zd, col);
      const tag = zName.slice(0, 14);
      canvas.fillRect(zx + 2, zy + 2, tag.length * 6 + 6, 11, [11, 15, 24, 220]);
      canvas.drawText(zx + 5, zy + 4, tag, col, 1);

      if (zone.openings) {
        for (const op of zone.openings) {
          const ox = offX + Math.round((op.pos[0] + 0.5) * scale);
          const oz = offY + Math.round((op.pos[2] + 0.5) * scale);
          canvas.fillRect(ox - 3, oz - 3, 7, 7, [34, 197, 94, 235]);
        }
      }
    }
  }

  if (options.showMarkers !== false && options.issues) {
    for (const iss of options.issues) {
      if (!iss.pos) continue;
      if (Math.abs(iss.pos[1] - floorY) > 3) continue;
      const px = offX + Math.round((iss.pos[0] + 0.5) * scale);
      const py = offY + Math.round((iss.pos[2] + 0.5) * scale);
      drawMarkerDiamond(
        canvas,
        px,
        py,
        iss.severity === 'error' ? [244, 63, 94, 245] : [245, 158, 11, 235],
        Math.max(4, Math.floor(scale * 0.45))
      );
    }
  }

  canvas.fillRect(0, 0, width, 36, [11, 15, 24, 255]);
  canvas.drawText(
    14,
    12,
    `${(options.buildName ?? 'BUILD').toUpperCase()} - FLOOR PLAN Y=${floorY}`,
    [226, 236, 248, 255],
    2
  );
  return canvas.toPng();
}

/**
 * Renders separate high-resolution PNG files for exteriors, per-story floorplans, and cross-section (--split mode).
 */
export function renderSplitViewsPngs(
  grid: VoxelGrid,
  options: RenderOptions & { zones?: Record<string, ResolvedZone> } = {}
): Array<{ filename: string; label: string; png: Uint8Array }> {
  const out: Array<{ filename: string; label: string; png: Uint8Array }> = [];
  const w = 800;
  const h = 600;
  const showMarkers = options.showMarkers !== false;

  const isoAngles: Array<{ view: 'iso-se' | 'iso-sw' | 'iso-nw'; filename: string; label: string }> = [
    { view: 'iso-se', filename: 'ext_iso_se.png', label: 'ISO SE (FRONT/RIGHT)' },
    { view: 'iso-sw', filename: 'ext_iso_sw.png', label: 'ISO SW (FRONT/LEFT)' },
    { view: 'iso-nw', filename: 'ext_iso_nw.png', label: 'ISO NW (REAR/LEFT)' },
  ];
  for (const a of isoAngles) {
    const panel = renderIsoPanel(grid, w, h, a.view, grid.size[1] - 1, a.label, options.issues, showMarkers);
    out.push({ filename: a.filename, label: a.label, png: panel.toPng() });
  }

  const topPanel = renderTopPlanPanel(grid, 800, 800, 'TOP PLAN', options.issues, showMarkers);
  out.push({ filename: 'ext_top.png', label: 'TOP PLAN', png: topPanel.toPng() });

  const midZ = Math.floor(grid.size[2] / 2);
  const secPanel = renderSectionZPanel(grid, w, h, midZ, `SECTION Z=${midZ}`, options.issues, showMarkers);
  out.push({ filename: `section_z${midZ}.png`, label: `SECTION Z=${midZ}`, png: secPanel.toPng() });

  const floorYs = detectDistinctFloorYs(grid, options.zones);
  for (const fy of floorYs) {
    out.push({
      filename: `floor_y${fy}.png`,
      label: `FLOOR PLAN Y=${fy}`,
      png: renderFloorPlanPng(grid, fy, {
        buildName: options.buildName,
        zones: options.zones,
        spatial: options.spatial,
        issues: options.issues,
        showMarkers,
      }),
    });
  }

  return out;
}
