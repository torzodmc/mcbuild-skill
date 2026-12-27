import { useEffect, useRef, useState } from 'react';
import { Camera, Compass, Footprints, Maximize2, Minimize2, Move3d, Sparkles } from 'lucide-react';
import type { Resources } from 'deepslate';
import type { Vec3, VoxelVolume } from '../../core/types.ts';
import { formatBlockState } from '../../core/registry/block-registry.ts';
import type { MeshBuildProgress } from '../renderer/fast-chunk-mesher.ts';
import {
  type CameraMode,
  type CameraPreset,
  type RaycastHit,
  ViewportController,
} from '../renderer/viewport-controller.ts';
import {
  SHADER_PRESETS,
  SHADER_PRESET_ORDER,
  type ShaderPresetId,
  type ShaderSettings,
} from '../renderer/shader-presets.ts';

interface ViewportCanvasProps {
  resources: Resources | null;
  grid: VoxelVolume | null;
  yRange: [number, number];
  visibleBox?: { from: Vec3; to: Vec3 } | null;
  showGrid: boolean;
  shaderSettings: ShaderSettings;
  cameraMode: CameraMode;
  isFullscreen: boolean;
  isMobileView?: boolean;
  onToggleFullscreen: () => void;
  onToggleCameraMode: (mode: CameraMode) => void;
  onChangeShaderSettings: (next: ShaderSettings) => void;
  onCaptureScreenshot: () => void;
  highlightPos: Vec3 | null;
  focusVoxelRequest?: { pos: Vec3; seq: number } | null;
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
  isFullscreen,
  isMobileView = false,
  onToggleFullscreen,
  onToggleCameraMode,
  onChangeShaderSettings,
  onCaptureScreenshot,
  highlightPos,
  focusVoxelRequest = null,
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
  const onHoverRef = useRef(onHover);
  const onSelectRef = useRef(onSelect);
  onHoverRef.current = onHover;
  onSelectRef.current = onSelect;
  const flySpeedTimerRef = useRef<number | null>(null);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [flySpeedHud, setFlySpeedHud] = useState<number | null>(null);
  const [meshProgress, setMeshProgress] = useState<MeshBuildProgress | null>(null);

  useEffect(() => {
    if (!canvasRef.current || !resources) return;
    const ctrl = new ViewportController(canvasRef.current, resources, {
      onHover: (hit) => onHoverRef.current(hit),
      onSelect: (hit) => onSelectRef.current(hit),
      onPointerLockChange: setPointerLocked,
      onMeshProgress: (p) => {
        setMeshProgress(p.phase === 'done' ? null : p);
      },
      onFlySpeedChange: (spd) => {
        setFlySpeedHud(spd);
        if (flySpeedTimerRef.current !== null) {
          window.clearTimeout(flySpeedTimerRef.current);
        }
        flySpeedTimerRef.current = window.setTimeout(() => {
          setFlySpeedHud(null);
          flySpeedTimerRef.current = null;
        }, 1600);
      },
    });
    ctrl.setShowGrid(showGrid);
    ctrl.setShaderSettings(shaderSettings);
    ctrlRef.current = ctrl;
    onControllerReady(ctrl);
    return () => {
      if (flySpeedTimerRef.current !== null) {
        window.clearTimeout(flySpeedTimerRef.current);
        flySpeedTimerRef.current = null;
      }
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
    if (focusVoxelRequest) {
      ctrlRef.current?.focusPos(focusVoxelRequest.pos);
    }
  }, [focusVoxelRequest]);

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
        className={`block h-full w-full outline-none ${
          cameraMode !== 'orbit'
            ? pointerLocked
              ? 'cursor-none'
              : 'cursor-crosshair'
            : 'cursor-grab active:cursor-grabbing'
        }`}
      />

      {/* Minecraft-style center crosshair when free mouse-look is active */}
      {pointerLocked && cameraMode !== 'orbit' && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
          <div className="relative h-5 w-5 opacity-85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
            <span className="absolute top-1/2 left-0 h-[2px] w-full -translate-y-1/2 bg-white/90" />
            <span className="absolute left-1/2 top-0 h-full w-[2px] -translate-x-1/2 bg-white/90" />
          </div>
        </div>
      )}

      {/* Cardinal Axis & Controls Legend (Desktop only) */}
      {!isMobileView && (
        <div className="pointer-events-none absolute top-3 left-3 z-20 flex items-center gap-2.5 rounded-lg border border-slate-700/60 bg-slate-900/75 px-3 py-1.5 text-[11px] font-medium text-slate-300 backdrop-blur-md">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full bg-red-500" />
            +X East
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full bg-blue-500" />
            +Z South
          </span>
          <span className="text-slate-500">|</span>
          <span className="text-slate-300">
            {cameraMode === 'orbit'
              ? 'Drag: Orbit · Right-Drag: Pan · Scroll: Zoom · F: Fullscreen · L: Lighting'
              : cameraMode === 'walk'
                ? pointerLocked
                  ? 'Mouse: Look · WASD: Walk · Space: Jump · Shift: Sprint · ESC: Unlock Cursor · F: Fullscreen'
                  : 'Click viewport for Mouse-Look · WASD: Walk · Space: Jump · R: Respawn · F: Fullscreen'
                : pointerLocked
                  ? 'Mouse: Look · WASD: Fly · Space/Shift: Up/Down · Ctrl: Boost · Scroll: Speed · ESC: Unlock'
                  : 'Click viewport for Mouse-Look · WASD: Fly · Space/Shift: Up/Down · Ctrl: Boost · F: Fullscreen'}
          </span>
        </div>
      )}

      {/* Floating Fullscreen Toggle + Quick Controls when in Fullscreen Minecraft Mode (Desktop only) */}
      {!isMobileView && (
      <div className="absolute top-3 right-3 z-30 flex items-center gap-1.5">
        {isFullscreen && (
          <>
            <div className="flex items-center rounded-lg border border-slate-700/75 bg-slate-900/80 p-0.5 text-[11px] backdrop-blur-md">
              <button
                type="button"
                onClick={() => onToggleCameraMode('orbit')}
                className={`flex items-center gap-1 rounded px-2 py-1 font-medium transition ${
                  cameraMode === 'orbit'
                    ? 'bg-emerald-500/25 text-emerald-300'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Compass className="h-3.5 w-3.5" />
                Orbit
              </button>
              <button
                type="button"
                onClick={() => onToggleCameraMode('fly')}
                className={`flex items-center gap-1 rounded px-2 py-1 font-medium transition ${
                  cameraMode === 'fly'
                    ? 'bg-emerald-500/25 text-emerald-300'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Move3d className="h-3.5 w-3.5" />
                Fly
              </button>
              <button
                type="button"
                onClick={() => onToggleCameraMode('walk')}
                className={`flex items-center gap-1 rounded px-2 py-1 font-medium transition ${
                  cameraMode === 'walk'
                    ? 'bg-emerald-500/25 text-emerald-300'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Footprints className="h-3.5 w-3.5" />
                Walk
              </button>
            </div>

            <div className="flex items-center rounded-lg border border-slate-700/75 bg-slate-900/80 px-2 py-1 text-xs backdrop-blur-md">
              <Sparkles className="mr-1 h-3.5 w-3.5 text-amber-300" />
              <select
                aria-label="Fullscreen Shader Preset"
                value={shaderSettings.preset}
                onChange={(e) =>
                  onChangeShaderSettings({
                    ...shaderSettings,
                    preset: e.target.value as ShaderPresetId,
                  })
                }
                className="bg-transparent text-xs font-medium text-slate-100 outline-none cursor-pointer"
              >
                {SHADER_PRESET_ORDER.map((id) => (
                  <option key={id} value={id} className="bg-slate-900 text-slate-100">
                    {SHADER_PRESETS[id].label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onCaptureScreenshot}
              className="flex items-center rounded-lg border border-slate-700/75 bg-slate-900/80 p-1.5 text-slate-200 backdrop-blur-md transition hover:bg-slate-800"
              title="Save PNG screenshot"
            >
              <Camera className="h-4 w-4" />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onToggleFullscreen}
          className="flex items-center gap-1.5 rounded-lg border border-slate-700/75 bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 backdrop-blur-md transition hover:border-emerald-500/50 hover:bg-slate-800 hover:text-white"
          title={isFullscreen ? 'Exit Fullscreen (F)' : 'Minecraft Fullscreen View (F)'}
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="h-3.5 w-3.5 text-emerald-400" />
              <span>Exit Fullscreen</span>
            </>
          ) : (
            <Maximize2 className="h-3.5 w-3.5 text-emerald-400" />
          )}
        </button>
      </div>
      )}

      {/* Brief Fly Speed HUD toast when scrolling speed in Fly mode */}
      {cameraMode === 'fly' && flySpeedHud !== null && (
        <div className="pointer-events-none absolute top-14 right-4 z-30 rounded-lg border border-sky-400/40 bg-slate-900/90 px-3 py-1.5 font-mono text-xs font-semibold text-sky-200 shadow-lg backdrop-blur-md">
          Fly Speed: {flySpeedHud.toFixed(1)} blk/s
        </div>
      )}

      {/* Gentle Walk / Fly free mouse-look prompt pill when unlocked (Desktop only) */}
      {!isMobileView && cameraMode !== 'orbit' && !pointerLocked && (
        <div className="pointer-events-none absolute top-14 left-1/2 z-20 -translate-x-1/2 rounded-full border border-emerald-500/40 bg-slate-900/85 px-4 py-1.5 text-xs font-medium text-emerald-200 shadow-lg backdrop-blur-md">
          Click anywhere on the build to look around freely with your mouse (press <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px] text-white">ESC</kbd> to release cursor)
        </div>
      )}

      {/* Streaming Chunk Mesh Progress Bar for Massive Builds */}
      {meshProgress && (
        <div className="pointer-events-none absolute bottom-16 left-1/2 z-30 w-72 -translate-x-1/2 rounded-xl border border-emerald-500/40 bg-slate-900/90 px-4 py-2.5 text-xs shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between text-emerald-300 font-medium">
            <span>
              {meshProgress.phase === 'lighting'
                ? 'Computing lighting...'
                : `Streaming chunks (${meshProgress.processedChunks}/${meshProgress.totalChunks})`}
            </span>
            <span className="font-mono">{meshProgress.percent}%</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all duration-150"
              style={{ width: `${meshProgress.percent}%` }}
            />
          </div>
        </div>
      )}

      {/* Hovered / Selected Voxel Status Pill (Desktop only) */}
      {!isMobileView && activeBlock && !pointerLocked && (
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
