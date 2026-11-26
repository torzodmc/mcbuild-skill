import { ChevronDown, ChevronUp, Layers } from 'lucide-react';
import type { CompiledPassSnapshot } from '../../core/compiler/compile.ts';

interface LayerAndPassControlsProps {
  maxGridY: number;
  yRange: [number, number];
  singleLayerMode: boolean;
  onChangeYRange: (next: [number, number]) => void;
  onToggleSingleLayer: (enabled: boolean) => void;
  passes: CompiledPassSnapshot[];
  activePassIndex: number; // -1 means final compiled grid (after auto-state)
  onSelectPass: (idx: number) => void;
}

export function LayerAndPassControls({
  maxGridY,
  yRange,
  singleLayerMode,
  onChangeYRange,
  onToggleSingleLayer,
  passes,
  activePassIndex,
  onSelectPass,
}: LayerAndPassControlsProps) {
  const stepY = (delta: number) => {
    const nextMax = Math.max(0, Math.min(maxGridY, yRange[1] + delta));
    if (singleLayerMode) {
      onChangeYRange([nextMax, nextMax]);
    } else {
      onChangeYRange([Math.min(yRange[0], nextMax), nextMax]);
    }
  };

  return (
    <div className="pointer-events-auto absolute bottom-4 left-4 z-10 flex flex-col gap-2 max-w-[calc(100%-2rem)] sm:max-w-lg">
      {/* AI Build Pass Scrubber */}
      {passes.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/90 px-2.5 py-2 backdrop-blur-md shadow-xl">
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Build Passes
          </span>
          {passes.map((p, idx) => {
            const active = activePassIndex === idx;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPass(idx)}
                title={p.description || p.id}
                className={`rounded px-2 py-1 text-[11px] font-medium transition ${
                  active
                    ? 'bg-sky-500/25 text-sky-300 border border-sky-500/40'
                    : 'bg-slate-800/80 text-slate-300 border border-slate-700/60 hover:bg-slate-700'
                }`}
              >
                {idx + 1}. {p.id.replace(/^\d+_/, '').replace(/_/g, ' ')}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onSelectPass(-1)}
            className={`rounded px-2 py-1 text-[11px] font-semibold transition ${
              activePassIndex === -1
                ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
                : 'bg-slate-800/80 text-slate-300 border border-slate-700/60 hover:bg-slate-700'
            }`}
          >
            Final
          </button>
        </div>
      )}

      {/* Litematica Y-Layer Slicer */}
      <div className="flex items-center gap-3 rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 backdrop-blur-md shadow-xl">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-200 shrink-0">
          <Layers className="h-3.5 w-3.5 text-emerald-400" />
          <span>Y-Layer</span>
        </div>

        <button
          type="button"
          onClick={() => stepY(-1)}
          className="rounded border border-slate-700 bg-slate-800 p-1 text-slate-300 hover:bg-slate-700"
          title="Step down 1 layer"
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </button>

        <div className="flex items-center gap-2 min-w-[140px]">
          {!singleLayerMode && (
            <input
              type="range"
              min={0}
              max={maxGridY}
              value={yRange[0]}
              onChange={(e) => {
                const v = Number(e.target.value);
                onChangeYRange([v, Math.max(v, yRange[1])]);
              }}
              className="w-20 accent-emerald-500"
              title="Min Y layer"
            />
          )}
          <input
            type="range"
            min={0}
            max={maxGridY}
            value={yRange[1]}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (singleLayerMode) {
                onChangeYRange([v, v]);
              } else {
                onChangeYRange([Math.min(yRange[0], v), v]);
              }
            }}
            className="w-28 accent-emerald-400"
            title="Max Y layer"
          />
          <span className="font-mono text-xs text-emerald-300 w-14 text-right">
            {singleLayerMode ? `Y=${yRange[1]}` : `${yRange[0]}..${yRange[1]}`}
          </span>
        </div>

        <button
          type="button"
          onClick={() => stepY(1)}
          className="rounded border border-slate-700 bg-slate-800 p-1 text-slate-300 hover:bg-slate-700"
          title="Step up 1 layer"
        >
          <ChevronUp className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => {
            const next = !singleLayerMode;
            onToggleSingleLayer(next);
            if (next) {
              onChangeYRange([yRange[1], yRange[1]]);
            } else {
              onChangeYRange([0, maxGridY]);
            }
          }}
          className={`rounded border px-2 py-1 text-[11px] font-medium transition shrink-0 ${
            singleLayerMode
              ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300'
              : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
          }`}
        >
          Single
        </button>

        {(yRange[0] !== 0 || yRange[1] !== maxGridY) && (
          <button
            type="button"
            onClick={() => {
              onToggleSingleLayer(false);
              onChangeYRange([0, maxGridY]);
            }}
            className="text-[11px] text-slate-400 hover:text-slate-200 underline"
          >
            All
          </button>
        )}
      </div>
    </div>
  );
}
