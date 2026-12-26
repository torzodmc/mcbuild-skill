import { Pause, Play, Plus, RotateCcw, SkipForward, Sparkles, Zap } from 'lucide-react';
import type { ResolvedSimTrigger, SimEntityType } from '../../core/types.ts';
import type { SimStatsSnapshot } from '../../core/sim/sim-types.ts';

const SPEEDS = [0.5, 1, 2, 5, 10] as const;

const QUICK_SPAWN_OPTIONS: Array<{ value: SimEntityType; label: string }> = [
  { value: 'zombie', label: 'Zombie' },
  { value: 'iron_golem', label: 'Iron Golem' },
  { value: 'creeper', label: 'Creeper' },
  { value: 'skeleton', label: 'Skeleton' },
  { value: 'spider', label: 'Spider' },
  { value: 'villager', label: 'Villager' },
  { value: 'sheep', label: 'Sheep' },
  { value: 'chicken', label: 'Chicken' },
  { value: 'cow', label: 'Cow' },
  { value: 'minecart', label: 'Minecart' },
  { value: 'hopper_minecart', label: 'Hopper Minecart' },
  { value: 'chest_minecart', label: 'Chest Minecart' },
  { value: 'item', label: 'Drop Iron Ingot' },
];

interface SimulationBarProps {
  playing: boolean;
  speed: number;
  stats: SimStatsSnapshot;
  triggers: ResolvedSimTrigger[];
  hasRoomsBarAbove?: boolean;
  onTogglePlay: () => void;
  onStepTick: () => void;
  onChangeSpeed: (next: number) => void;
  onReset: () => void;
  onQuickSpawn: (type: SimEntityType) => void;
  onRunTrigger: (triggerId: string) => void;
}

export function SimulationBar({
  playing,
  speed,
  stats,
  triggers,
  hasRoomsBarAbove = false,
  onTogglePlay,
  onStepTick,
  onChangeSpeed,
  onReset,
  onQuickSpawn,
  onRunTrigger,
}: SimulationBarProps) {
  return (
    <div
      className={`absolute left-3 z-20 flex max-w-[calc(100%-24px)] flex-wrap items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] shadow-xl backdrop-blur-md transition-colors ${
        hasRoomsBarAbove ? 'top-24' : 'top-12'
      } ${
        playing
          ? 'border-emerald-500/50 bg-slate-900/92'
          : 'border-slate-700/80 bg-slate-900/88'
      }`}
    >
      {/* Engine Badge */}
      <span className="flex items-center gap-1 font-semibold text-amber-300 pr-0.5">
        <Zap className={`h-3.5 w-3.5 ${playing ? 'text-emerald-400 animate-pulse' : 'text-amber-400'}`} />
        <span>Sim</span>
      </span>

      {/* Play / Pause */}
      <button
        type="button"
        onClick={onTogglePlay}
        className={`flex items-center gap-1 rounded px-2 py-1 font-semibold transition ${
          playing
            ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
        }`}
        title={playing ? 'Pause Minecraft simulation' : 'Run live Minecraft simulation (20 TPS)'}
      >
        {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
        <span>{playing ? 'Pause' : 'Run'}</span>
      </button>

      {/* +1 Tick Step */}
      <button
        type="button"
        onClick={onStepTick}
        className="flex items-center gap-0.5 rounded border border-slate-700 bg-slate-800 px-1.5 py-1 font-mono text-slate-200 hover:bg-slate-700"
        title="Step forward exactly 1 Minecraft game tick (1/20s)"
      >
        <SkipForward className="h-3 w-3 text-sky-400" />
        <span>+1t</span>
      </button>

      {/* Speed Selector */}
      <select
        aria-label="Simulation Speed"
        value={speed}
        onChange={(e) => onChangeSpeed(Number(e.target.value))}
        className="rounded border border-slate-700 bg-slate-800 px-1.5 py-1 font-mono text-[11px] text-slate-200 outline-none focus:border-emerald-500"
        title="Simulation tick speed multiplier (1x = 20 TPS)"
      >
        {SPEEDS.map((sp) => (
          <option key={sp} value={sp}>
            {sp}×
          </option>
        ))}
      </select>

      {/* Reset */}
      <button
        type="button"
        onClick={onReset}
        className="flex items-center rounded border border-slate-700 bg-slate-800 p-1 text-slate-300 hover:bg-slate-700 hover:text-white"
        title="Reset simulation to initial state"
      >
        <RotateCcw className="h-3 w-3" />
      </button>

      {/* Quick Spawn Entity */}
      <label className="flex items-center gap-1 rounded border border-slate-700 bg-slate-800/90 px-1.5 py-0.5 text-slate-200">
        <Plus className="h-3 w-3 text-emerald-400 shrink-0" />
        <select
          aria-label="Quick Spawn Entity"
          value=""
          onChange={(e) => {
            if (e.target.value) {
              onQuickSpawn(e.target.value as SimEntityType);
            }
          }}
          className="bg-transparent text-[11px] text-slate-200 outline-none cursor-pointer"
        >
          <option value="" className="bg-slate-900">
            Spawn...
          </option>
          {QUICK_SPAWN_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-slate-900 text-slate-100">
              {opt.label}
            </option>
          ))}
        </select>
      </label>

      {/* Blueprint Triggers */}
      {triggers.length > 0 && (
        <>
          <div className="h-4 w-px bg-slate-700" />
          {triggers.slice(0, 4).map((tr) => (
            <button
              key={tr.id}
              type="button"
              onClick={() => onRunTrigger(tr.id)}
              className="flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/15 px-2 py-1 font-medium text-amber-200 transition hover:bg-amber-500/25"
              title={`Trigger action: ${tr.action}`}
            >
              <Sparkles className="h-3 w-3 text-amber-400" />
              <span>{tr.label}</span>
            </button>
          ))}
        </>
      )}

      {/* Live Telemetry Pills */}
      <div className="h-4 w-px bg-slate-700 hidden sm:block" />
      <div className="hidden sm:flex items-center gap-2 font-mono text-[10px] text-slate-300">
        <span title="Elapsed game ticks">
          t=<strong className="text-slate-100">{stats.tick}</strong>
        </span>
        {stats.mobCount > 0 && (
          <span className="text-rose-300" title="Active mobs">
            Mobs:<strong>{stats.mobCount}</strong>
          </span>
        )}
        {stats.minecartCount > 0 && (
          <span className="text-sky-300" title="Active minecarts">
            Carts:<strong>{stats.minecartCount}</strong>
          </span>
        )}
        {stats.itemEntityCount > 0 && (
          <span className="text-amber-300" title="Dropped item stacks in world">
            Drops:<strong>{stats.itemEntityCount}</strong>
          </span>
        )}
        {stats.totalItemsCollected > 0 && (
          <span
            className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-emerald-300 border border-emerald-500/35"
            title="Total items collected into storage containers"
          >
            Loot:<strong>{stats.totalItemsCollected}</strong>
          </span>
        )}
      </div>
    </div>
  );
}
