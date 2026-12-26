import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  Code2,
  Package,
  Play,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { BuildStats, LintIssue, Vec3 } from '../../core/types.ts';
import type { SimStatsSnapshot } from '../../core/sim/sim-types.ts';

interface InspectorTabsProps {
  buildName: string;
  buildDescription: string;
  stats: BuildStats | null;
  issues: LintIssue[];
  jsonSource: string;
  compileError: string | null;
  focusEditorSeq?: number;
  simStats?: SimStatsSnapshot | null;
  simPlaying?: boolean;
  onToggleSpawner?: (spawnerId: string, enabled: boolean) => void;
  onTriggerSpawnerNow?: (spawnerId: string) => void;
  onChangeJsonSource: (next: string) => void;
  onRecompile: (overrideJson?: string) => void;
  onFocusVoxel: (pos: Vec3) => void;
}

type TabId = 'materials' | 'diagnostics' | 'simulation' | 'editor';

export function InspectorTabs({
  buildName,
  buildDescription,
  stats,
  issues,
  jsonSource,
  compileError,
  focusEditorSeq,
  simStats = null,
  simPlaying = false,
  onToggleSpawner,
  onTriggerSpawnerNow,
  onChangeJsonSource,
  onRecompile,
  onFocusVoxel,
}: InspectorTabsProps) {
  const [activeTab, setActiveTab] = useState<TabId>('materials');
  const [search, setSearch] = useState('');
  const [copiedBom, setCopiedBom] = useState(false);

  useEffect(() => {
    if (focusEditorSeq && focusEditorSeq > 0) {
      setActiveTab('editor');
    }
  }, [focusEditorSeq]);

  const filteredMaterials = useMemo(() => {
    if (!stats) return [];
    const q = search.trim().toLowerCase();
    if (!q) return stats.materials;
    return stats.materials.filter(
      (m) => m.item.toLowerCase().includes(q) || m.block.toLowerCase().includes(q)
    );
  }, [stats, search]);

  const copyBomMarkdown = async () => {
    if (!stats) return;
    const lines = [
      `# Material List: ${buildName}`,
      `Size: ${stats.size.join(' × ')} | Total Blocks: ${stats.nonAirBlocks}`,
      '',
      '| Item | Count | Stacks | Shulkers |',
      '|---|---:|---:|---:|',
      ...stats.materials.map(
        (m) =>
          `| \`${m.item.replace('minecraft:', '')}\` | ${m.count} | ${m.stacks}×64 + ${m.remainder} | ${m.shulkers} |`
      ),
    ];
    await navigator.clipboard.writeText(lines.join('\n'));
    setCopiedBom(true);
    setTimeout(() => setCopiedBom(false), 1800);
  };

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warnCount = issues.filter((i) => i.severity === 'warning').length;

  return (
    <aside className="flex h-[42%] lg:h-full w-full lg:w-[400px] shrink-0 flex-col border-t lg:border-t-0 lg:border-l border-slate-800 bg-slate-900">
      {/* Build Header Summary */}
      <div className="border-b border-slate-800 px-4 py-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-slate-100">{buildName}</h2>
            {buildDescription && (
              <p className="mt-0.5 line-clamp-2 text-xs text-slate-400">
                {buildDescription}
              </p>
            )}
          </div>
          {stats && (
            <span className="shrink-0 rounded border border-slate-700 bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
              {stats.size.join('×')}
            </span>
          )}
        </div>

        {stats && (
          <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-md bg-slate-950/70 px-2 py-1.5 border border-slate-800">
              <div className="font-mono text-xs font-semibold text-slate-100">
                {stats.nonAirBlocks.toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-400">Blocks</div>
            </div>
            <div className="rounded-md bg-slate-950/70 px-2 py-1.5 border border-slate-800">
              <div className="font-mono text-xs font-semibold text-slate-100">
                {stats.materials.length}
              </div>
              <div className="text-[10px] text-slate-400">Materials</div>
            </div>
            <div className="rounded-md bg-slate-950/70 px-2 py-1.5 border border-slate-800">
              <div
                className={`font-mono text-xs font-semibold ${
                  errorCount > 0
                    ? 'text-red-400'
                    : warnCount > 0
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                }`}
              >
                {errorCount === 0 && warnCount === 0 ? 'Clean' : `${errorCount}E / ${warnCount}W`}
              </div>
              <div className="text-[10px] text-slate-400">Physics Lint</div>
            </div>
          </div>
        )}
      </div>

      {/* Tab Navigation */}
      <div className="grid grid-cols-4 border-b border-slate-800 bg-slate-950/50 text-[11px] font-medium">
        <button
          type="button"
          onClick={() => setActiveTab('materials')}
          className={`flex items-center justify-center gap-1 py-2.5 border-b-2 transition ${
            activeTab === 'materials'
              ? 'border-emerald-400 text-emerald-300 bg-slate-900'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Package className="h-3.5 w-3.5" />
          <span>Blocks</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('diagnostics')}
          className={`flex items-center justify-center gap-1 py-2.5 border-b-2 transition ${
            activeTab === 'diagnostics'
              ? 'border-emerald-400 text-emerald-300 bg-slate-900'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          <span>Lint ({issues.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('simulation')}
          className={`flex items-center justify-center gap-1 py-2.5 border-b-2 transition ${
            activeTab === 'simulation'
              ? 'border-emerald-400 text-emerald-300 bg-slate-900'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Activity className={`h-3.5 w-3.5 ${simPlaying ? 'text-emerald-400' : ''}`} />
          <span>Sim</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('editor')}
          className={`flex items-center justify-center gap-1 py-2.5 border-b-2 transition ${
            activeTab === 'editor'
              ? 'border-emerald-400 text-emerald-300 bg-slate-900'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Code2 className="h-3.5 w-3.5" />
          <span>JSON</span>
          {compileError && (
            <span className="h-1.5 w-1.5 rounded-full bg-red-400" title="Compile error" />
          )}
        </button>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3">
        {activeTab === 'materials' && (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter blocks (e.g. spruce, hopper)..."
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 placeholder-slate-500 outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={copyBomMarkdown}
                className="flex shrink-0 items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
                title="Copy Markdown table"
              >
                <ClipboardCopy className="h-3.5 w-3.5 text-emerald-400" />
                <span>{copiedBom ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <div className="overflow-hidden rounded-lg border border-slate-800 bg-slate-950/60">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-slate-900/90 text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="px-2.5 py-2">Survival Item</th>
                    <th className="px-2 py-2 text-right">Qty</th>
                    <th className="px-2.5 py-2 text-right">Stacks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredMaterials.map((m) => (
                    <tr key={m.item} className="hover:bg-slate-800/40">
                      <td className="px-2.5 py-1.5 font-mono text-[11px] text-slate-200">
                        {m.item.replace('minecraft:', '')}
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono font-semibold text-emerald-300">
                        {m.count}
                      </td>
                      <td className="px-2.5 py-1.5 text-right font-mono text-[11px] text-slate-400">
                        {m.stacks > 0 ? `${m.stacks}×64+${m.remainder}` : `${m.remainder}`}
                        {m.shulkers >= 0.5 && (
                          <span className="ml-1 text-sky-400">({m.shulkers}sb)</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredMaterials.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-3 py-6 text-center text-slate-500">
                        No materials found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'diagnostics' && (
          <div className="flex flex-col gap-2">
            {issues.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-emerald-500/25 bg-emerald-500/5 py-10 text-center">
                <CheckCircle2 className="h-8 w-8 text-emerald-400 mb-2" />
                <div className="text-sm font-medium text-emerald-300">
                  Zero Physics or Redstone Issues
                </div>
                <p className="mt-1 max-w-xs text-xs text-slate-400">
                  All attachments, hoppers, fluids, doors, and redstone blocks passed automated inspection.
                </p>
              </div>
            ) : (
              issues.map((iss, idx) => (
                <button
                  key={`${iss.code}-${idx}`}
                  type="button"
                  onClick={() => onFocusVoxel(iss.pos)}
                  className="flex flex-col gap-1 rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 text-left transition hover:border-slate-600 hover:bg-slate-800/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`flex items-center gap-1 text-[11px] font-semibold ${
                        iss.severity === 'error' ? 'text-red-400' : 'text-amber-400'
                      }`}
                    >
                      {iss.severity === 'error' ? (
                        <XCircle className="h-3.5 w-3.5" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5" />
                      )}
                      {iss.code}
                    </span>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                      [{iss.pos.join(', ')}]
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{iss.message}</p>
                  {iss.suggestion && (
                    <p className="text-[11px] text-slate-400">Fix: {iss.suggestion}</p>
                  )}
                </button>
              ))
            )}
          </div>
        )}

        {activeTab === 'simulation' && (
          <div className="flex flex-col gap-3 text-xs">
            {!simStats ? (
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-4 text-center text-slate-400">
                Live Redstone &amp; Farm Simulation runs on single-build blueprints and schematics.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-md border border-slate-800 bg-slate-950/70 p-2">
                    <div className="font-mono text-sm font-bold text-emerald-300">
                      {simStats.totalItemsCollected}
                    </div>
                    <div className="text-[10px] text-slate-400">Collected</div>
                  </div>
                  <div className="rounded-md border border-slate-800 bg-slate-950/70 p-2">
                    <div className="font-mono text-sm font-bold text-rose-300">
                      {simStats.totalMobsKilled}
                    </div>
                    <div className="text-[10px] text-slate-400">Mobs Killed</div>
                  </div>
                  <div className="rounded-md border border-slate-800 bg-slate-950/70 p-2">
                    <div className="font-mono text-sm font-bold text-sky-300">
                      {simStats.elapsedSec}s
                    </div>
                    <div className="text-[10px] text-slate-400">Sim Time</div>
                  </div>
                </div>

                {/* Farm Loot Ledger */}
                <div className="rounded-lg border border-slate-800 bg-slate-950/60 overflow-hidden">
                  <div className="border-b border-slate-800 bg-slate-900/90 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300">
                    Farm Loot Output (Storage Containers)
                  </div>
                  {simStats.collectedLoot.length === 0 ? (
                    <div className="px-3 py-4 text-center text-[11px] text-slate-500">
                      {simStats.tick > 0 ? (
                        <>Simulating — waiting for farm drops to enter storage containers…</>
                      ) : (
                        <>
                          Press <strong>Run</strong> in the top-left Sim bar to watch farms produce loot!
                        </>
                      )}
                    </div>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
                        <tr>
                          <th className="px-2.5 py-1.5">Item</th>
                          <th className="px-2 py-1.5 text-right">Qty</th>
                          <th className="px-2.5 py-1.5 text-right">Est / hr</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {simStats.collectedLoot.map((l) => (
                          <tr key={l.item} className="hover:bg-slate-800/40">
                            <td className="px-2.5 py-1 font-mono text-[11px] text-slate-200">
                              {l.item.replace(/^minecraft:/, '')}
                            </td>
                            <td className="px-2 py-1 text-right font-mono font-semibold text-emerald-300">
                              {l.count}
                            </td>
                            <td className="px-2.5 py-1 text-right font-mono text-[11px] text-amber-300">
                              {l.perHour.toLocaleString()}/hr
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                {/* Spawners */}
                {simStats.spawners.length > 0 && (
                  <div className="rounded-lg border border-slate-800 bg-slate-950/60 overflow-hidden">
                    <div className="border-b border-slate-800 bg-slate-900/90 px-2.5 py-1.5 text-[11px] font-semibold text-sky-300">
                      Configured Spawners ({simStats.spawners.length})
                    </div>
                    <div className="divide-y divide-slate-800/70 p-2 flex flex-col gap-1.5">
                      {simStats.spawners.map((sp) => (
                        <div key={sp.id} className="flex items-center justify-between gap-2 pt-1 first:pt-0">
                          <div className="min-w-0">
                            <div className="truncate font-mono text-[11px] text-slate-200">
                              {sp.id} <span className="text-slate-500">({sp.type})</span>
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {sp.mobLabel} · every {(sp.intervalTicks / 20).toFixed(1)}s · spawned {sp.totalSpawned}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onToggleSpawner?.(sp.id, !sp.enabled)}
                              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                sp.enabled
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                  : 'bg-slate-800 text-slate-400 border border-slate-700'
                              }`}
                            >
                              {sp.enabled ? 'ON' : 'OFF'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onTriggerSpawnerNow?.(sp.id)}
                              className="flex items-center gap-0.5 rounded bg-sky-500/20 border border-sky-500/40 px-1.5 py-0.5 text-[10px] font-semibold text-sky-200 hover:bg-sky-500/30"
                              title="Spawn immediately"
                            >
                              <Sparkles className="h-2.5 w-2.5" />
                              Spawn
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 text-[11px] text-slate-400 leading-relaxed">
                  <strong className="text-slate-200">Interactive Controls:</strong> Click any{' '}
                  <span className="text-emerald-300">lever, button, repeater, comparator, door, or trapdoor</span>{' '}
                  in 3D to toggle it live. Click any{' '}
                  <span className="text-amber-300">chest, hopper, dispenser, crafter, minecart, or mob</span>{' '}
                  to inspect its exact live inventory, power level, or HP!
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'editor' && (
          <div className="flex h-full flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-400">
                Paste AI <code className="text-emerald-300">.mcbuild.json</code> below &amp; press Ctrl+Enter
              </span>
              <button
                type="button"
                onClick={() => onRecompile()}
                className="flex items-center gap-1 rounded bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
              >
                <Play className="h-3 w-3" />
                Compile
              </button>
            </div>

            {compileError && (
              <div className="max-h-28 overflow-y-auto rounded-md border border-red-500/40 bg-red-950/50 p-2 font-mono text-[11px] text-red-300 whitespace-pre-wrap">
                {compileError}
              </div>
            )}

            <textarea
              value={jsonSource}
              onChange={(e) => onChangeJsonSource(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  onRecompile();
                }
              }}
              spellCheck={false}
              className="min-h-[380px] flex-1 w-full resize-none rounded-md border border-slate-700 bg-slate-950 p-2.5 font-mono text-[11px] leading-relaxed text-slate-200 outline-none focus:border-emerald-500"
              placeholder='Paste .mcbuild.json here (or drop a .mcbuild.json / .litematic file onto the window)...'
            />
          </div>
        )}
      </div>
    </aside>
  );
}
