import { useEffect, useRef, useState } from 'react';
import { Camera, SlidersHorizontal, Sparkles } from 'lucide-react';
import {
  DEFAULT_SHADER_SETTINGS,
  SHADER_PRESETS,
  SHADER_PRESET_ORDER,
  type ShaderPresetId,
  type ShaderSettings,
  type ShadowQuality,
} from '../renderer/shader-presets.ts';

interface ShaderControlsProps {
  settings: ShaderSettings;
  onChange: (next: ShaderSettings) => void;
  onCaptureScreenshot: () => void;
  disabled?: boolean;
  engineLabel?: string;
}

export function ShaderControls({
  settings,
  onChange,
  onCaptureScreenshot,
  disabled = false,
  engineLabel,
}: ShaderControlsProps) {
  const [open, setOpen] = useState(false);
  const popRef = useRef<HTMLDivElement | null>(null);
  const presetCfg = SHADER_PRESETS[settings.preset];

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  const setPreset = (preset: ShaderPresetId) => {
    onChange({ ...settings, preset });
  };

  return (
    <div ref={popRef} className="relative flex items-center gap-1 shrink-0">
      <div className="flex items-center rounded-md border border-slate-700 bg-slate-800/90 px-1.5 py-0.5 text-xs">
        <Sparkles className="mr-1 h-3.5 w-3.5 text-amber-300 shrink-0" />
        <select
          aria-label="Shader Lighting Preset"
          value={settings.preset}
          onChange={(e) => setPreset(e.target.value as ShaderPresetId)}
          className="bg-transparent py-1 pr-1 text-xs font-medium text-slate-100 outline-none cursor-pointer"
          title="Shader lighting preset (press L to cycle)"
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
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center rounded-md border px-2 py-1.5 text-xs transition ${
          open
            ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
            : 'border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-700'
        }`}
        title="Shader lighting & atmosphere settings"
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        disabled={disabled}
        onClick={onCaptureScreenshot}
        className="flex items-center rounded-md border border-slate-700 bg-slate-800/90 px-2 py-1.5 text-xs text-slate-300 transition hover:bg-slate-700 hover:text-slate-100 disabled:opacity-40"
        title="Save current 3D view as PNG screenshot"
      >
        <Camera className="h-3.5 w-3.5" />
      </button>

      {open && (
        <div className="absolute top-10 right-0 z-50 w-68 rounded-xl border border-slate-700 bg-slate-900/95 p-3 text-xs text-slate-200 shadow-2xl backdrop-blur-md">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="font-semibold text-amber-300">Atmosphere &amp; Shaders</span>
            <button
              type="button"
              onClick={() => onChange({ ...DEFAULT_SHADER_SETTINGS })}
              className="text-[11px] text-slate-400 hover:text-slate-100 underline"
            >
              Reset
            </button>
          </div>

          <div className="mb-3 grid grid-cols-3 gap-1">
            {SHADER_PRESET_ORDER.map((id) => {
              const p = SHADER_PRESETS[id];
              const active = settings.preset === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPreset(id)}
                  className={`rounded-md border px-1.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                      : 'border-slate-700/80 bg-slate-800/70 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {p.shortLabel}
                </button>
              );
            })}
          </div>

          {presetCfg.isFlat ? (
            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 text-[11px] text-slate-400">
              Neutral flat inspection mode active. Switch to any atmospheric preset to enable sunlight, shadows, sky, glowing lanterns, and bloom.
            </div>
          ) : (
            <div className="space-y-2.5">
              <div>
                <div className="mb-1 flex justify-between text-[11px] text-slate-400">
                  <span>Sun Direction</span>
                  <span className="font-mono text-slate-200">
                    {Math.round(presetCfg.sunAzimuthDeg + settings.sunAzimuthOffset)}°
                  </span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={2}
                  value={settings.sunAzimuthOffset}
                  onChange={(e) =>
                    onChange({ ...settings, sunAzimuthOffset: Number(e.target.value) })
                  }
                  className="w-full accent-amber-400"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[11px] text-slate-400">
                  <span>Sun Height</span>
                  <span className="font-mono text-slate-200">
                    {Math.round(
                      Math.max(
                        8,
                        Math.min(82, presetCfg.sunElevationDeg + settings.sunElevationOffset)
                      )
                    )}
                    °
                  </span>
                </div>
                <input
                  type="range"
                  min={-30}
                  max={30}
                  step={1}
                  value={settings.sunElevationOffset}
                  onChange={(e) =>
                    onChange({ ...settings, sunElevationOffset: Number(e.target.value) })
                  }
                  className="w-full accent-amber-400"
                />
              </div>

              <div>
                <div className="mb-1 text-[11px] text-slate-400">Shadows (Soft PCF)</div>
                <div className="grid grid-cols-3 gap-1">
                  {(['off', 'soft', 'crisp'] as ShadowQuality[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => onChange({ ...settings, shadowQuality: q })}
                      className={`rounded border px-2 py-1 text-[11px] capitalize transition ${
                        settings.shadowQuality === q
                          ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300'
                          : 'border-slate-700 bg-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px]">
                {(
                  [
                    ['ssao', 'SSAO Contact'],
                    ['pbrDetail', 'PBR Sheen'],
                    ['bloom', 'Lantern Bloom'],
                    ['sunShafts', 'Sun Shafts'],
                    ['clouds', 'Sky Clouds'],
                    ['fog', 'Distance Fog'],
                    ['waterEffects', 'Water Sheen'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center gap-1.5 rounded border border-slate-800 bg-slate-950/60 px-2 py-1.5 hover:border-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={settings[key]}
                      onChange={(e) => onChange({ ...settings, [key]: e.target.checked })}
                      className="accent-amber-400"
                    />
                    <span className="text-slate-300">{label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="mt-2.5 border-t border-slate-800 pt-2 text-[10px] text-slate-500 space-y-1">
            {engineLabel && (
              <div className="font-mono text-[10px] text-emerald-400/90">{engineLabel}</div>
            )}
            <div>
              Press <kbd className="rounded bg-slate-800 px-1 py-0.5 text-slate-300">L</kbd> to cycle lighting · <kbd className="rounded bg-slate-800 px-1 py-0.5 text-slate-300">F</kbd> Fullscreen. Runs 100% offline.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
