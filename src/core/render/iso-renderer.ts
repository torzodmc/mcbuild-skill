import type { CanonicalBlockState, LintIssue } from '../types.ts';
import type { SpatialLintResult } from '../linter/spatial-linter.ts';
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
