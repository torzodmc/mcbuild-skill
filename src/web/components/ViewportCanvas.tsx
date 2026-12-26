import { useEffect, useRef } from 'react';
import type { Resources } from 'deepslate';
import type { Vec3, VoxelVolume } from '../../core/types.ts';
import { formatBlockState } from '../../core/registry/block-registry.ts';
import {
  type CameraMode,
  type CameraPreset,
  type RaycastHit,
  ViewportController,
} from '../renderer/viewport-controller.ts';
import type { ShaderSettings } from '../renderer/shader-presets.ts';

interface ViewportCanvasProps {
  resources: Resources | null;
  grid: VoxelVolume | null;
  yRange: [number, number];
  visibleBox?: { from: Vec3; to: Vec3 } | null;
  showGrid: boolean;
  shaderSettings: ShaderSettings;
  cameraMode: CameraMode;
  highlightPos: Vec3 | null;
  hoveredHit: RaycastHit | null;
  selectedHit: RaycastHit | null;
  onHover: (hit: RaycastHit | null) => void;
  onSelect: (hit: RaycastHit | null) => void;
  onControllerReady: (ctrl: ViewportController | null) => void;
  presetRequest: { preset: CameraPreset; seq: number } | null;
  buildSeq: number;
}

export function ViewportCanvas({
  resources,
  grid,
  yRange,
  visibleBox = null,
  showGrid,
  shaderSettings,
  cameraMode,
  highlightPos,
  hoveredHit,
  selectedHit,
  onHover,
  onSelect,
  onControllerReady,
  presetRequest,
  buildSeq,
}: ViewportCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctrlRef = useRef<ViewportController | null>(null);
  const lastBuildSeqRef = useRef<number>(-1);

  useEffect(() => {
    if (!canvasRef.current || !resources) return;
    const ctrl = new ViewportController(canvasRef.current, resources, {
      onHover,
      onSelect,
    });
    ctrl.setShowGrid(showGrid);
    ctrl.setShaderSettings(shaderSettings);
    ctrlRef.current = ctrl;
    onControllerReady(ctrl);
    return () => {
      ctrl.dispose();
      ctrlRef.current = null;
      onControllerReady(null);
    };
  }, [resources]);

  useEffect(() => {
    const ctrl = ctrlRef.current;
    if (!ctrl || !grid) return;
    const isNewBuild = lastBuildSeqRef.current !== buildSeq;
    lastBuildSeqRef.current = buildSeq;
    ctrl.setGrid(grid, yRange, isNewBuild);
  }, [grid, buildSeq]);

  useEffect(() => {
    ctrlRef.current?.setYRange(yRange[0], yRange[1]);
  }, [yRange[0], yRange[1]]);

  useEffect(() => {
    ctrlRef.current?.setVisibleBox(visibleBox ?? null);
  }, [visibleBox]);

  useEffect(() => {
    ctrlRef.current?.setShowGrid(showGrid);
  }, [showGrid]);

  useEffect(() => {
    ctrlRef.current?.setShaderSettings(shaderSettings);
  }, [shaderSettings]);

  useEffect(() => {
    ctrlRef.current?.setCameraMode(cameraMode);
  }, [cameraMode]);

  useEffect(() => {
    ctrlRef.current?.setHighlightPos(highlightPos);
  }, [highlightPos]);

  useEffect(() => {
    if (presetRequest) {
      ctrlRef.current?.snapCamera(presetRequest.preset);
    }
  }, [presetRequest]);

  const activeBlock = selectedHit ?? hoveredHit;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0e141f]">
      <canvas
        ref={canvasRef}
        className="block h-full w-full cursor-grab active:cursor-grabbing outline-none"
      />

      {/* Cardinal Axis Legend */}
      <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-3 rounded-lg border border-slate-700/70 bg-slate-900/80 px-3 py-1.5 text-[11px] font-medium text-slate-300 backdrop-blur-md">
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-full bg-red-500" />
          +X East
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-full bg-blue-500" />
          +Z South
        </span>
        <span className="text-slate-500">|</span>
        <span className="text-slate-400">
          {cameraMode === 'orbit'
            ? 'Drag: Orbit · Right-Drag: Pan · Scroll: Zoom · R: Reset'
            : cameraMode === 'walk'
              ? 'WASD: Walk · Space: Jump · Shift: Sprint · Drag: Look · R: Respawn'
              : 'WASD: Fly · Space/Shift: Up/Down · Drag: Look · Scroll: Speed'}
        </span>
      </div>

      {/* Hovered / Selected Voxel Status Pill */}
      {activeBlock && (
        <div className="pointer-events-none absolute bottom-4 right-4 max-w-md rounded-lg border border-emerald-500/35 bg-slate-900/90 px-3.5 py-2 text-xs shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-2 font-mono text-emerald-300">
            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[11px]">
              [{activeBlock.pos[0]}, {activeBlock.pos[1]}, {activeBlock.pos[2]}]
            </span>
            <span className="truncate font-semibold text-slate-100">
              {activeBlock.state.name}
            </span>
          </div>
          {Object.keys(activeBlock.state.properties).length > 0 && (
            <div className="mt-1 truncate font-mono text-[11px] text-slate-400">
              {formatBlockState(activeBlock.state).replace(activeBlock.state.name, '')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
