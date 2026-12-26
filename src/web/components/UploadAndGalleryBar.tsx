import { useRef } from 'react';
import {
  Box,
  Compass,
  Download,
  Eye,
  Footprints,
  Grid,
  Move3d,
  Smartphone,
  Upload,
} from 'lucide-react';
import type { CameraMode, CameraPreset } from '../renderer/viewport-controller.ts';
import type { ShaderSettings } from '../renderer/shader-presets.ts';
import { ShaderControls } from './ShaderControls.tsx';

export interface ShowcaseOption {
  id: string;
  label: string;
  url: string;
  badge: string;
}

export const SHOWCASE_SAMPLES: ShowcaseOption[] = [
  {
    id: 'iron-golem-farm',
    label: 'Iron Golem Farm (Lava Blade)',
    url: '/samples/iron-golem-farm.mcbuild.json',
    badge: 'Live Farm',
  },
  {
    id: 'rail-mob-pickup-grinder',
    label: 'Sloped Rail Mob Pickup & Grinder',
    url: '/samples/rail-mob-pickup-grinder.mcbuild.json',
    badge: 'Rails+Mobs',
  },
  {
    id: 'auto-wool-and-piston-farm',
    label: 'Auto Wool Farm & Redstone Lab',
    url: '/samples/auto-wool-and-piston-farm.mcbuild.json',
    badge: 'Redstone',
  },
  {
    id: 'auto-storage-sorter-8slice',
    label: '8-Slice Item Sorter Hall',
    url: '/samples/auto-storage-sorter-8slice.mcbuild.json',
    badge: 'Redstone',
  },
  {
    id: 'observer-sugarcane-farm',
    label: 'Observer Sugarcane Farm',
    url: '/samples/observer-sugarcane-farm.mcbuild.json',
    badge: 'Live Farm',
  },
  {
    id: 'gothic-alchemist-house',
    label: 'Gothic Alchemist House',
    url: '/samples/gothic-alchemist-house.mcbuild.json',
    badge: 'Architecture',
  },
  {
    id: 'arcane-wizard-tower',
    label: 'Arcane Wizard Tower',
    url: '/samples/arcane-wizard-tower.mcbuild.json',
    badge: 'Architecture',
  },
];

interface UploadAndGalleryBarProps {
  buildName: string;
  selectedSampleId: string;
  onSelectSample: (sample: ShowcaseOption) => void;
  onUploadFile: (file: File) => void;
  cameraMode: CameraMode;
  onToggleCameraMode: (mode: CameraMode) => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  isMobileView: boolean;
  onToggleMobileView: () => void;
  shaderSettings: ShaderSettings;
  onChangeShaderSettings: (next: ShaderSettings) => void;
  onCaptureScreenshot: () => void;
  engineLabel?: string;
  onSnapPreset: (preset: CameraPreset) => void;
  onOpenExport: () => void;
  hasGrid: boolean;
  liveStatus?: 'off' | 'connected' | 'reloading';
}

export function UploadAndGalleryBar({
  buildName,
  selectedSampleId,
  onSelectSample,
  onUploadFile,
  cameraMode,
  onToggleCameraMode,
  showGrid,
  onToggleGrid,
  isMobileView,
  onToggleMobileView,
  shaderSettings,
  onChangeShaderSettings,
  onCaptureScreenshot,
  engineLabel,
  onSnapPreset,
  onOpenExport,
  hasGrid,
  liveStatus = 'off',
}: UploadAndGalleryBarProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  return (
    <header className="flex h-13 shrink-0 items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/95 px-3 overflow-visible">
      <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <Box className="h-4.5 w-4.5" />
          </div>
          <div className="leading-tight hidden sm:block">
            <div className="text-sm font-bold tracking-tight text-slate-100 whitespace-nowrap">
              MCBuild Studio
            </div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400 whitespace-nowrap">
              DSL · 3D · Litematic
            </div>
          </div>
        </div>

        <div className="h-5 w-px bg-slate-800 shrink-0" />

        <label className="flex items-center gap-1.5 text-xs text-slate-400 min-w-0 shrink">
          <span className="hidden 2xl:inline shrink-0">Showcase:</span>
          <select
            value={selectedSampleId}
            onChange={(e) => {
              const found = SHOWCASE_SAMPLES.find((s) => s.id === e.target.value);
              if (found) onSelectSample(found);
            }}
            className="w-full max-w-[135px] xl:max-w-[180px] truncate rounded-md border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs font-medium text-slate-100 outline-none focus:border-emerald-500"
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
        </label>

        <input
          ref={inputRef}
          type="file"
          accept=".json,.mcbuild.json,.mcassembly.json,.litematic,.schem,.nbt,.txt"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUploadFile(file);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex shrink-0 items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/90 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-700 whitespace-nowrap"
        >
          <Upload className="h-3.5 w-3.5 text-emerald-400" />
          <span className="hidden xl:inline">Open File</span>
          <span className="xl:hidden">Open</span>
        </button>
      </div>

      {/* Camera & Viewport Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="hidden md:flex items-center rounded-md border border-slate-700 bg-slate-800/80 p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => onToggleCameraMode('orbit')}
            className={`flex items-center gap-1 rounded px-2 py-1 font-medium transition ${
              cameraMode === 'orbit'
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'text-slate-400 hover:text-slate-200'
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
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'text-slate-400 hover:text-slate-200'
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
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="First-person 1.8m player walkthrough with collision & stair climbing"
          >
            <Footprints className="h-3.5 w-3.5" />
            Walk
          </button>
        </div>

        {liveStatus !== 'off' && (
          <span
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300"
            title="Live auto-reload connected to mcbuild view server"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                liveStatus === 'reloading' ? 'bg-amber-400 animate-ping' : 'bg-emerald-400 animate-pulse'
              }`}
            />
            {liveStatus === 'reloading' ? 'Reloading' : 'Live'}
          </span>
        )}

        <div className="hidden lg:flex items-center gap-1 rounded-md border border-slate-800 bg-slate-950/60 p-0.5 text-[11px]">
          {(['iso', 'north', 'south', 'east', 'west', 'top'] as CameraPreset[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onSnapPreset(p)}
              className="rounded px-2 py-1 font-medium uppercase text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              title={`Snap view: ${p}`}
            >
              {p === 'iso' ? <Eye className="h-3.5 w-3.5" /> : p[0]}
            </button>
          ))}
        </div>

        <ShaderControls
          settings={shaderSettings}
          onChange={onChangeShaderSettings}
          onCaptureScreenshot={onCaptureScreenshot}
          disabled={!hasGrid}
          engineLabel={engineLabel}
        />

        <button
          type="button"
          onClick={onToggleMobileView}
          className={`flex shrink-0 items-center gap-1 rounded-md border px-2 py-1.5 text-xs font-medium transition whitespace-nowrap ${
            isMobileView
              ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300'
              : 'border-slate-700 bg-slate-800/90 text-slate-200 hover:border-emerald-500/50 hover:text-white'
          }`}
          title="Switch to Mobile View with touch gestures and on-screen arrow controls"
        >
          <Smartphone className="h-3.5 w-3.5 text-emerald-400" />
          <span className="hidden sm:inline">Mobile View</span>
        </button>

        <button
          type="button"
          onClick={onToggleGrid}
          className={`flex items-center gap-1 rounded-md border px-2 py-1.5 text-xs font-medium transition ${
            showGrid
              ? 'border-slate-600 bg-slate-800 text-slate-200'
              : 'border-slate-800 bg-slate-900 text-slate-500'
          }`}
          title="Toggle bounding grid"
        >
          <Grid className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          disabled={!hasGrid}
          onClick={onOpenExport}
          className="flex shrink-0 items-center gap-1.5 rounded-md bg-emerald-500 px-2.5 py-1.5 text-xs font-semibold text-slate-950 shadow-sm transition hover:bg-emerald-400 disabled:opacity-40 whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Export Schematic</span>
          <span className="xl:hidden">Export</span>
        </button>
      </div>
    </header>
  );
}
