import type { LintIssue, ResolvedZone } from '../types.ts';
import { computeLightGrid, type SpatialLintResult } from '../linter/spatial-linter.ts';
import type { VoxelGrid } from '../voxel-grid.ts';
import { planRoomCameraShots, planStairCameraShots } from './interior-cameras.ts';
import { renderPerspectiveCanvas, type CameraShotSpec } from './perspective-renderer.ts';
import { RgbaCanvas } from './png-encoder.ts';

export interface InteriorContactSheetResult {
  png: Uint8Array;
  shotCount: number;
  labels: string[];
}

/**
 * Composes up to 6 eye-level 3D interior perspective cameras (rooms + opposite corners + stairs)
 * into a single 1280x860 contact sheet PNG for rapid visual QA of interiors.
 * Returns null if the build has no interior zones (room/hallway/stairwell).
 */
export function renderInteriorContactSheetPng(
  grid: VoxelGrid,
  zones: Record<string, ResolvedZone>,
  spatial: SpatialLintResult,
  issues: LintIssue[],
  options: { buildName?: string; showMarkers?: boolean } = {}
): InteriorContactSheetResult | null {
  const interiorZones = Object.values(zones).filter(
    (z) => z.kind === 'room' || z.kind === 'hallway' || z.kind === 'stairwell'
  );
  if (interiorZones.length === 0) return null;

  // 1. Primary corner shot for each interior zone
  const primaryRoomShots = planRoomCameraShots(grid, zones, { corners: 1 });
  const selectedShots: Array<CameraShotSpec & { zoneName?: string }> = [];
  const seenPosKeys = new Set<string>();
  const posKey = (p: [number, number, number]) =>
    `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)},${Math.round(p[2] * 2)}`;

  const pushUnique = (shot: CameraShotSpec & { zoneName?: string }) => {
    if (selectedShots.length >= 6) return;
    const k = posKey(shot.pos);
    if (seenPosKeys.has(k)) return;
    seenPosKeys.add(k);
    selectedShots.push(shot);
  };

  for (const s of primaryRoomShots) pushUnique(s);

  // 2. If room count < 6, add opposite-corner shots for larger rooms and staircase bottom/top views
  if (selectedShots.length < 6) {
    const dualCornerShots = planRoomCameraShots(grid, zones, { corners: 2 });
    for (const s of dualCornerShots) pushUnique(s);
  }
  if (selectedShots.length < 6 && spatial.stairFlights.length > 0) {
    const stairShots = planStairCameraShots(grid, spatial);
    for (const s of stairShots) pushUnique(s);
  }

  if (selectedShots.length === 0) return null;

  const sheetW = 960;
  const sheetH = 640;
  const headerH = 30;
  const pad = 8;

  const cols = selectedShots.length === 1 ? 1 : selectedShots.length <= 4 ? 2 : 3;
  const rows = selectedShots.length <= 2 ? 1 : 2;
  const cellW = Math.floor((sheetW - pad * (cols + 1)) / cols);
  const cellH = Math.floor((sheetH - headerH - pad * (rows + 1)) / rows);

  const sheet = new RgbaCanvas(sheetW, sheetH, [12, 16, 26, 255]);
  sheet.fillRect(0, 0, sheetW, headerH, [16, 23, 38, 255]);
  sheet.drawLine(0, headerH - 1, sheetW, headerH - 1, [45, 62, 92, 255]);

  const title = `INTERIOR EYE-LEVEL QA: ${(options.buildName ?? 'MCBUILD').slice(0, 42)} (${selectedShots.length} VIEWS)`;
  sheet.drawText(14, 12, title, [167, 243, 208, 255], 1);

  const lightGrid = computeLightGrid(grid);
  const labels: string[] = [];

  for (let i = 0; i < selectedShots.length; i++) {
    const shot = selectedShots[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const dstX = pad + col * (cellW + pad);
    const dstY = headerH + pad + row * (cellH + pad);

    const rendered = renderPerspectiveCanvas(
      grid,
      {
        ...shot,
        width: cellW,
        height: cellH,
        showHud: true,
        showMarkers: options.showMarkers !== false,
      },
      {
        issues,
        lightGrid,
        zoneName: shot.zoneName,
      }
    );

    sheet.blit(rendered.canvas, dstX, dstY);
    sheet.drawRectOutline(dstX, dstY, cellW, cellH, [52, 70, 102, 255]);
    labels.push(shot.label ?? shot.id);
  }

  return {
    png: sheet.toPng(),
    shotCount: selectedShots.length,
    labels,
  };
}
