import { useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  Footprints,
  Layers,
  Maximize2,
  Minimize2,
  Monitor,
  Move3d,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { BuildStats, ResolvedZone } from '../../core/types.ts';
import type { SimStatsSnapshot } from '../../core/sim/simulation-engine.ts';
import type { CameraMode, CameraPreset } from '../renderer/viewport-controller.ts';
import {
  SHADER_PRESETS,
  SHADER_PRESET_ORDER,
  type ShaderPresetId,
  type ShaderSettings,
} from '../renderer/shader-presets.ts';
import { SHOWCASE_SAMPLES, type ShowcaseOption } from './UploadAndGalleryBar.tsx';

interface MobileControlsOverlayProps {
  buildName: string;
  selectedSampleId: string;
  onSelectSample: (sample: ShowcaseOption) => void;
  onUploadFile: (file: File) => void;
  cameraMode: CameraMode;
  onToggleCameraMode: (mode: CameraMode) => void;
  onVirtualKey: (code: string, pressed: boolean) => void;
  onZoomOrbit: (factor: number) => void;
  onSnapPreset: (preset: CameraPreset) => void;
  onRespawnWalk: () => void;
  onCycleFlySpeed: (mult: number) => void;
  shaderSettings: ShaderSettings;
  onChangeShaderSettings: (next: ShaderSettings) => void;
  onCaptureScreenshot: () => void;
  onOpenExport: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onExitMobileView: () => void;
  stats: BuildStats | null;
  maxGridY: number;
  yRange: [number, number];
  onChangeYRange: (range: [number, number]) => void;
  simStats: SimStatsSnapshot | null;
  simPlaying: boolean;
  simSpeed: number;
  onToggleSimPlay: () => void;
  onStepSimTick: () => void;
  onChangeSimSpeed: (speed: number) => void;
  onResetSim: () => void;
  rooms: ResolvedZone[];
  activeRoomId: string | null;
  onSelectRoom: (room: ResolvedZone | null) => void;
}

const FLY_SPEED_STEPS = [
  { label: '0.5×', mult: 0.5 },
  { label: '1×', mult: 1.0 },
  { label: '2×', mult: 2.0 },
];

export function MobileControlsOverlay({
  buildName,
  selectedSampleId,
  onSelectSample,
  onUploadFile,
  cameraMode,
  onToggleCameraMode,
  onVirtualKey,
  onZoomOrbit,
  onSnapPreset,
  onRespawnWalk,
  onCycleFlySpeed,
  shaderSettings,
  onChangeShaderSettings,
  onCaptureScreenshot,
  onOpenExport,
  isFullscreen,
  onToggleFullscreen,
  onExitMobileView,
  stats,
  maxGridY,
  yRange,
  onChangeYRange,
  simStats,
  simPlaying,
  simSpeed,
  onToggleSimPlay,
  onStepSimTick,
  onChangeSimSpeed,
  onResetSim,
  rooms,
  activeRoomId,
  onSelectRoom,
}: MobileControlsOverlayProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'controls' | 'sim' | 'blocks'>('controls');
  const [flySpeedIdx, setFlySpeedIdx] = useState(1);
  const [pressedKeys, setPressedKeys] = useState<Record<string, boolean>>({});

  const bindHoldKey = (code: string) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      setPressedKeys((prev) => ({ ...prev, [code]: true }));
      onVirtualKey(code, true);
    },
    onPointerUp: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setPressedKeys((prev) => ({ ...prev, [code]: false }));
      onVirtualKey(code, false);
    },
    onPointerCancel: () => {
      setPressedKeys((prev) => ({ ...prev, [code]: false }));
      onVirtualKey(code, false);
    },
    onLostPointerCapture: () => {
      setPressedKeys((prev) => ({ ...prev, [code]: false }));
      onVirtualKey(code, false);
    },
  });

  const cycleShader = () => {
    const idx = SHADER_PRESET_ORDER.indexOf(shaderSettings.preset);
    const nextPreset = SHADER_PRESET_ORDER[(idx + 1) % SHADER_PRESET_ORDER.length];
    onChangeShaderSettings({ ...shaderSettings, preset: nextPreset });
  };

  const cycleSpeed = () => {
    const nextIdx = (flySpeedIdx + 1) % FLY_SPEED_STEPS.length;
    setFlySpeedIdx(nextIdx);
    onCycleFlySpeed(FLY_SPEED_STEPS[nextIdx].mult);
  };

  const padBtnClass = (code: string) =>
    `mobile-pad-btn flex h-13 w-13 items-center justify-center rounded-2xl border backdrop-blur-md shadow-lg ${
      pressedKeys[code]
        ? 'border-emerald-400 bg-emerald-500/45 text-white scale-95'
        : 'border-white/20 bg-slate-900/65 text-slate-100'
    }`;

  return (
    <>
      {isFullscreen ? (
        /* Immersive Mobile Fullscreen Exit Button */
        <div
          className="pointer-events-none fixed top-0 right-0 z-40 flex items-center gap-1.5"
          style={{
            paddingTop: 'max(0.6rem, env(safe-area-inset-top))',
            paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
          }}
        >
          <button
            type="button"
            onClick={cycleShader}
            className="pointer-events-auto flex items-center justify-center rounded-xl border border-slate-700/70 bg-slate-900/75 p-2 text-amber-200 shadow-xl backdrop-blur-md active:scale-95"
            title="Cycle Shader Preset"
            aria-label="Cycle Shader Preset"
          >
            <Sparkles className="h-4 w-4 text-amber-300" />
          </button>
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-emerald-500/45 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-emerald-200 shadow-xl backdrop-blur-md active:scale-95"
            title="Exit Fullscreen"
          >
            <Minimize2 className="h-3.5 w-3.5 text-emerald-400" />
            <span>Exit</span>
          </button>
        </div>
      ) : (
      <>
      {/* Compact Safe-Area Top Bar */}
      <div
        className="pointer-events-none fixed top-0 left-0 right-0 z-40 flex flex-wrap items-center justify-between gap-2 px-3 pb-2"
        style={{
          paddingTop: 'max(0.6rem, env(safe-area-inset-top))',
          paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
          paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
        }}
      >
        {/* Mode Switcher Pill */}
        <div className="pointer-events-auto flex items-center rounded-xl border border-slate-700/80 bg-slate-900/85 p-1 shadow-xl backdrop-blur-md">
          {(
            [
              { id: 'orbit', label: 'Orbit', Icon: Compass },
              { id: 'fly', label: 'Fly', Icon: Move3d },
              { id: 'walk', label: 'Walk', Icon: Footprints },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onToggleCameraMode(id)}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition active:scale-95 ${
                cameraMode === id
                  ? 'bg-emerald-500 text-slate-950 shadow'
                  : 'text-slate-300'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Right Quick Buttons: Fullscreen + Tools Drawer + Desktop View */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          {simStats && (
            <button
              type="button"
              onClick={onToggleSimPlay}
              className={`flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold shadow-xl backdrop-blur-md active:scale-95 ${
                simPlaying
                  ? 'border-emerald-400/60 bg-emerald-500/25 text-emerald-200'
                  : 'border-slate-700/80 bg-slate-900/85 text-slate-200'
              }`}
              title={simPlaying ? 'Pause Simulation' : 'Play Simulation'}
            >
              {simPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{simPlaying ? 'Live' : 'Sim'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={cycleShader}
            className="flex items-center gap-1 rounded-xl border border-slate-700/80 bg-slate-900/85 px-2.5 py-2 text-xs font-medium text-amber-200 shadow-xl backdrop-blur-md active:scale-95"
            title="Cycle Shader Preset"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span className="hidden sm:inline">{SHADER_PRESETS[shaderSettings.preset].label}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              onToggleFullscreen();
            }}
            className="flex items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/85 p-2 text-emerald-300 shadow-xl backdrop-blur-md active:scale-95"
            title="Fullscreen View"
            aria-label="Enter Fullscreen"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            className={`flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold shadow-xl backdrop-blur-md active:scale-95 ${
              drawerOpen
                ? 'border-emerald-400 bg-emerald-500/30 text-emerald-100'
                : 'border-slate-700/80 bg-slate-900/85 text-slate-100'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-400" />
            <span>Tools</span>
          </button>

          <button
            type="button"
            onClick={onExitMobileView}
            className="flex items-center gap-1 rounded-xl border border-slate-700/80 bg-slate-900/85 px-2.5 py-2 text-xs font-medium text-slate-300 shadow-xl backdrop-blur-md active:scale-95"
            title="Switch back to Desktop View"
          >
            <Monitor className="h-3.5 w-3.5 text-sky-400" />
            <span className="hidden xs:inline sm:inline">Desktop</span>
          </button>
        </div>
      </div>

      {/* Subtle Touch Hint Pill */}
      <div
        className="pointer-events-none fixed left-1/2 z-30 -translate-x-1/2 rounded-full border border-slate-700/60 bg-slate-900/70 px-3 py-1 text-[11px] font-medium text-slate-300 backdrop-blur-md whitespace-nowrap"
        style={{ top: 'calc(max(0.6rem, env(safe-area-inset-top)) + 3.1rem)' }}
      >
        {cameraMode === 'orbit'
          ? '1 Finger: Orbit · 2 Fingers: Zoom & Pan · Arrows: Rotate'
          : cameraMode === 'fly'
            ? 'Drag screen: Look · Arrows: Fly · Up/Down: Altitude'
            : 'Drag screen: Look · Arrows: Walk · Jump button: Jump'}
      </div>
      </>
      )}

      {/* Bottom-Left Minecraft-Style Directional Arrow Pad (hidden in Orbit Fullscreen for pure view) */}
      {(!isFullscreen || cameraMode !== 'orbit') && (
      <div
        className="pointer-events-none fixed bottom-0 left-0 z-40 select-none"
        style={{
          paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
          paddingLeft: 'max(1rem, env(safe-area-inset-left))',
        }}
      >
        <div className="pointer-events-auto grid grid-cols-3 grid-rows-3 gap-1.5">
          <div />
          <button
            type="button"
            aria-label={cameraMode === 'orbit' ? 'Rotate Up' : 'Move Forward'}
            className={padBtnClass('KeyW')}
            {...bindHoldKey('KeyW')}
          >
            <ArrowUp className="h-6 w-6" />
          </button>
          <div />

          <button
            type="button"
            aria-label={cameraMode === 'orbit' ? 'Rotate Left' : 'Move Left'}
            className={padBtnClass('KeyA')}
            {...bindHoldKey('KeyA')}
          >
            <ArrowLeft className="h-6 w-6" />
          </button>
          <div className="flex h-13 w-13 items-center justify-center rounded-2xl border border-white/10 bg-slate-950/45 text-[10px] font-bold uppercase tracking-wider text-slate-400 backdrop-blur-sm">
            {cameraMode === 'orbit' ? 'Rot' : cameraMode === 'fly' ? 'Fly' : 'Move'}
          </div>
          <button
            type="button"
            aria-label={cameraMode === 'orbit' ? 'Rotate Right' : 'Move Right'}
            className={padBtnClass('KeyD')}
            {...bindHoldKey('KeyD')}
          >
            <ArrowRight className="h-6 w-6" />
          </button>

          <div />
          <button
            type="button"
            aria-label={cameraMode === 'orbit' ? 'Rotate Down' : 'Move Backward'}
            className={padBtnClass('KeyS')}
            {...bindHoldKey('KeyS')}
          >
            <ArrowDown className="h-6 w-6" />
          </button>
          <div />
        </div>
      </div>
      )}

      {/* Bottom-Right Vertical / Jump / Zoom Action Pad (hidden in Orbit Fullscreen for pure view) */}
      {(!isFullscreen || cameraMode !== 'orbit') && (
      <div
        className="pointer-events-none fixed bottom-0 right-0 z-40 select-none"
        style={{
          paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
          paddingRight: 'max(1rem, env(safe-area-inset-right))',
        }}
      >
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          {cameraMode === 'fly' && (
            <>
              <button
                type="button"
                onClick={cycleSpeed}
                className="mobile-pad-btn rounded-xl border border-sky-400/40 bg-slate-900/75 px-3 py-1.5 text-xs font-semibold text-sky-200 backdrop-blur-md shadow"
              >
                Speed {FLY_SPEED_STEPS[flySpeedIdx].label}
              </button>
              <button
                type="button"
                aria-label="Fly Up"
                className={`${padBtnClass('Space')} w-15 flex-col gap-0.5`}
                {...bindHoldKey('Space')}
              >
                <ChevronUp className="h-5 w-5" />
                <span className="text-[10px] font-semibold">Up</span>
              </button>
              <button
                type="button"
                aria-label="Fly Down"
                className={`${padBtnClass('ShiftLeft')} w-15 flex-col gap-0.5`}
                {...bindHoldKey('ShiftLeft')}
              >
                <ChevronDown className="h-5 w-5" />
                <span className="text-[10px] font-semibold">Down</span>
              </button>
            </>
          )}

          {cameraMode === 'walk' && (
            <>
              <button
                type="button"
                onClick={onRespawnWalk}
                className="mobile-pad-btn flex items-center gap-1 rounded-xl border border-slate-600/70 bg-slate-900/75 px-3 py-2 text-xs font-semibold text-slate-200 backdrop-blur-md shadow"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Respawn
              </button>
              <button
                type="button"
                aria-label="Jump"
                className={`mobile-pad-btn flex h-16 w-16 flex-col items-center justify-center rounded-full border shadow-xl backdrop-blur-md ${
                  pressedKeys['Space']
                    ? 'border-emerald-300 bg-emerald-500/60 text-white scale-95'
                    : 'border-emerald-400/50 bg-slate-900/75 text-emerald-200'
                }`}
                {...bindHoldKey('Space')}
              >
                <ChevronUp className="h-6 w-6" />
                <span className="text-[10px] font-bold uppercase">Jump</span>
              </button>
            </>
          )}

          {cameraMode === 'orbit' && (
            <>
              <button
                type="button"
                aria-label="Zoom In"
                onClick={() => onZoomOrbit(0.8)}
                className="mobile-pad-btn flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-slate-900/70 text-slate-100 shadow-lg backdrop-blur-md"
              >
                <ZoomIn className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Zoom Out"
                onClick={() => onZoomOrbit(1.25)}
                className="mobile-pad-btn flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-slate-900/70 text-slate-100 shadow-lg backdrop-blur-md"
              >
                <ZoomOut className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Reset Camera"
                onClick={() => onSnapPreset('iso')}
                className="mobile-pad-btn flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/40 bg-slate-900/75 text-emerald-300 shadow-lg backdrop-blur-md"
                title="Reset View"
              >
                <RotateCcw className="h-4.5 w-4.5" />
              </button>
            </>
          )}
        </div>
      </div>
      )}

      {/* Slide-Up Mobile Tools Bottom Sheet */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-xs" onClick={() => setDrawerOpen(false)}>
          <div
            className="mobile-scroll flex max-h-[75dvh] w-full flex-col rounded-t-2xl border-t border-slate-700 bg-slate-900/98 shadow-2xl"
            style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-slate-100">{buildName}</div>
                {stats && (
                  <div className="text-[11px] text-slate-400">
                    {stats.nonAirBlocks.toLocaleString()} blocks · {stats.size.join('×')}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="grid grid-cols-3 gap-1 border-b border-slate-800 bg-slate-950/60 p-1.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setDrawerTab('controls')}
                className={`rounded-lg py-2 ${
                  drawerTab === 'controls' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400'
                }`}
              >
                Build &amp; View
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('sim')}
                className={`rounded-lg py-2 ${
                  drawerTab === 'sim' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400'
                }`}
              >
                Sim {simStats && simStats.totalItemsCollected > 0 ? `(${simStats.totalItemsCollected})` : ''}
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('blocks')}
                className={`rounded-lg py-2 ${
                  drawerTab === 'blocks' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400'
                }`}
              >
                Blocks &amp; Export
              </button>
            </div>

            {/* Sheet Body */}
            <div className="mobile-scroll flex-1 overflow-y-auto p-4 space-y-4">
              {drawerTab === 'controls' && (
                <>
                  {/* Showcase / File */}
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-300">Blueprint / Sample</label>
                    <div className="flex gap-2">
                      <select
                        value={selectedSampleId}
                        onChange={(e) => {
                          const found = SHOWCASE_SAMPLES.find((s) => s.id === e.target.value);
                          if (found) {
                            onSelectSample(found);
                            setDrawerOpen(false);
                          }
                        }}
                        className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100"
                      >
                        {SHOWCASE_SAMPLES.map((s) => (
                          <option key={s.id} value={s.id}>
                            [{s.badge}] {s.label}
                          </option>
                        ))}
                        {selectedSampleId === 'custom' && (
                          <option value="custom">Custom: {buildName}</option>
                        )}
                      </select>
                      <label className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-emerald-300">
                        <Upload className="h-4 w-4" />
                        <span>Open</span>
                        <input
                          type="file"
                          accept=".json,.mcbuild.json,.mcassembly.json,.litematic,.schem,.nbt,.txt"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              onUploadFile(file);
                              setDrawerOpen(false);
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Camera Presets */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-300">Camera Angles</div>
                    <div className="grid grid-cols-3 gap-2">
                      {(['iso', 'north', 'south', 'east', 'west', 'top'] as CameraPreset[]).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => {
                            onSnapPreset(p);
                            setDrawerOpen(false);
                          }}
                          className="rounded-xl border border-slate-700 bg-slate-800/80 py-2 text-xs font-semibold uppercase text-slate-200 active:bg-emerald-500/30"
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Y-Layer Slicer */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-semibold text-slate-300">
                        <Layers className="h-3.5 w-3.5 text-emerald-400" />
                        Top Y-Slice Layer
                      </span>
                      <span className="font-mono text-emerald-300">
                        {yRange[0]}..{yRange[1]} / {maxGridY}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0, maxGridY)}
                      value={yRange[1]}
                      onChange={(e) => onChangeYRange([yRange[0], Number(e.target.value)])}
                      className="w-full accent-emerald-400"
                    />
                  </div>

                  {/* Shaders */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-300">Lighting &amp; Shaders</div>
                    <div className="grid grid-cols-2 gap-2">
                      {SHADER_PRESET_ORDER.map((id) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onChangeShaderSettings({ ...shaderSettings, preset: id as ShaderPresetId })}
                          className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                            shaderSettings.preset === id
                              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                              : 'border-slate-700 bg-slate-800/80 text-slate-300'
                          }`}
                        >
                          {SHADER_PRESETS[id].label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Rooms */}
                  {rooms.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-slate-300">Rooms</div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectRoom(null);
                            setDrawerOpen(false);
                          }}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                            activeRoomId === null
                              ? 'border-sky-400 bg-sky-500/25 text-sky-200'
                              : 'border-slate-700 bg-slate-800 text-slate-300'
                          }`}
                        >
                          All Build
                        </button>
                        {rooms.map((r) => (
                          <button
                            key={r.name}
                            type="button"
                            onClick={() => {
                              onSelectRoom(r);
                              setDrawerOpen(false);
                            }}
                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-mono ${
                              activeRoomId === r.name
                                ? 'border-sky-400 bg-sky-500/25 text-sky-200'
                                : 'border-slate-700 bg-slate-800 text-slate-300'
                            }`}
                          >
                            {r.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Quick Screenshot */}
                  <button
                    type="button"
                    onClick={() => {
                      onCaptureScreenshot();
                      setDrawerOpen(false);
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 py-2.5 text-xs font-semibold text-slate-100"
                  >
                    <Camera className="h-4 w-4 text-emerald-400" />
                    Save PNG Screenshot
                  </button>
                </>
              )}

              {drawerTab === 'sim' && (
                simStats ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={onToggleSimPlay}
                        className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950"
                      >
                        {simPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                        {simPlaying ? 'Pause' : 'Run'}
                      </button>
                      <button
                        type="button"
                        onClick={onStepSimTick}
                        className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200"
                      >
                        +1t
                      </button>
                      <select
                        value={String(simSpeed)}
                        onChange={(e) => onChangeSimSpeed(Number(e.target.value))}
                        className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-100"
                      >
                        <option value="0.5">0.5×</option>
                        <option value="1">1×</option>
                        <option value="2">2×</option>
                        <option value="5">5×</option>
                        <option value="10">10×</option>
                      </select>
                      <button
                        type="button"
                        onClick={onResetSim}
                        className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-300"
                      >
                        Reset
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                        <div className="font-mono text-sm font-bold text-emerald-300">{simStats.totalItemsCollected}</div>
                        <div className="text-[10px] text-slate-400">Loot</div>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                        <div className="font-mono text-sm font-bold text-rose-300">{simStats.mobCount}</div>
                        <div className="text-[10px] text-slate-400">Mobs</div>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                        <div className="font-mono text-sm font-bold text-sky-300">{simStats.elapsedSec}s</div>
                        <div className="text-[10px] text-slate-400">Sim Time</div>
                      </div>
                    </div>
                    {simStats.collectedLoot.length > 0 && (
                      <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 space-y-1.5">
                        <div className="text-xs font-semibold text-emerald-300">Collected Loot</div>
                        {simStats.collectedLoot.map((l) => (
                          <div key={l.item} className="flex justify-between font-mono text-xs">
                            <span className="text-slate-200">{l.item.replace(/^minecraft:/, '')}</span>
                            <span className="text-emerald-300">
                              {l.count} <span className="text-amber-300">({l.perHour}/hr)</span>
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-center text-xs text-slate-400">
                    Live redstone &amp; farm simulation runs on standard single builds (≤ 1M voxels).
                  </div>
                )
              )}

              {drawerTab === 'blocks' && (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onOpenExport();
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-xs font-bold text-slate-950"
                  >
                    <Download className="h-4 w-4" />
                    Export Schematic (.litematic / .schem / .nbt)
                  </button>
                  {stats && (
                    <div className="rounded-xl border border-slate-800 bg-slate-950/60 divide-y divide-slate-800/70">
                      {stats.materials.slice(0, 40).map((m) => (
                        <div key={m.item} className="flex items-center justify-between px-3 py-2 text-xs">
                          <span className="font-mono text-slate-200">{m.item.replace(/^minecraft:/, '')}</span>
                          <span className="font-mono font-semibold text-emerald-300">
                            {m.count.toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
