import { Flame, Lock, MousePointerClick, Package, Train, X, Zap } from 'lucide-react';
import type {
  SimBlockInspection,
  SimContainerSlotView,
  SimEntityInspection,
} from '../../core/sim/sim-types.ts';
import type { Vec3 } from '../../core/types.ts';

interface LiveInspectorPopupProps {
  blockInfo: SimBlockInspection | null;
  entityInfo: SimEntityInspection | null;
  onInteractBlock: (pos: Vec3) => void;
  onClose: () => void;
}

function shortItemName(id: string): string {
  return id
    .replace(/^minecraft:/, '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function itemBadgeAbbrev(id: string): string {
  const parts = id.replace(/^minecraft:/, '').split('_');
  if (parts.length === 1) return parts[0].slice(0, 3).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1].slice(0, 2)).toUpperCase();
}

function SlotGrid({
  totalSlots,
  items,
  disabledSlots,
}: {
  totalSlots: number;
  items: SimContainerSlotView[];
  disabledSlots?: number[];
}) {
  const bySlot = new Map<number, SimContainerSlotView>();
  for (const it of items) bySlot.set(it.slot, it);
  const disabledSet = new Set(disabledSlots ?? []);
  const cols = totalSlots === 5 ? 5 : totalSlots === 9 ? 3 : totalSlots === 3 ? 3 : 9;
  const shownSlots = Math.min(totalSlots, 54);

  return (
    <div
      className="grid gap-1 rounded-md border border-slate-700/80 bg-slate-950/90 p-1.5"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: shownSlots }, (_, slot) => {
        const it = bySlot.get(slot);
        const isDisabled = disabledSet.has(slot);
        return (
          <div
            key={slot}
            title={
              it
                ? `Slot ${slot}: ${shortItemName(it.id)} ×${it.count}${it.customName ? ` ("${it.customName}")` : ''}`
                : isDisabled
                  ? `Slot ${slot}: Disabled`
                  : `Slot ${slot}: Empty`
            }
            className={`relative flex h-8 flex-col items-center justify-center rounded border text-[9px] font-mono leading-none transition ${
              isDisabled
                ? 'border-rose-500/40 bg-rose-950/40 text-rose-400'
                : it
                  ? 'border-emerald-500/40 bg-slate-800/90 text-emerald-200'
                  : 'border-slate-800 bg-slate-900/60 text-slate-600'
            }`}
          >
            {isDisabled ? (
              <Lock className="h-3 w-3 opacity-70" />
            ) : it ? (
              <>
                <span className="font-bold tracking-tight text-[8.5px]">
                  {itemBadgeAbbrev(it.id)}
                </span>
                <span className="mt-0.5 text-[9px] font-bold text-amber-300">
                  {it.count}
                </span>
              </>
            ) : (
              <span className="text-[8px] opacity-35">{slot}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function LiveInspectorPopup({
  blockInfo,
  entityInfo,
  onInteractBlock,
  onClose,
}: LiveInspectorPopupProps) {
  if (!blockInfo && !entityInfo) return null;

  // Hide popup for plain non-redstone, non-container decorative blocks when no entity is selected
  if (!entityInfo && blockInfo) {
    const n = blockInfo.state.name;
    const isInteresting =
      Boolean(blockInfo.container) ||
      blockInfo.isInteractable ||
      blockInfo.redstonePower > 0 ||
      n.includes('redstone') ||
      n.includes('piston') ||
      n.includes('rail') ||
      n === 'minecraft:repeater' ||
      n === 'minecraft:comparator' ||
      n === 'minecraft:observer' ||
      n === 'minecraft:hopper' ||
      n === 'minecraft:crafter' ||
      n === 'minecraft:copper_bulb' ||
      n.endsWith('_copper_bulb') ||
      n === 'minecraft:water' ||
      n === 'minecraft:lava' ||
      n === 'minecraft:bubble_column';
    if (!isInteresting) return null;
  }

  return (
    <div className="absolute bottom-16 right-3 z-30 w-80 max-w-[calc(100%-24px)] rounded-xl border border-slate-700/85 bg-slate-900/95 p-3 text-xs text-slate-100 shadow-2xl backdrop-blur-md">
      {/* Entity Inspection */}
      {entityInfo && (
        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                {entityInfo.kind === 'minecart' ? (
                  <Train className="h-3.5 w-3.5 text-sky-400" />
                ) : (
                  <Package className="h-3.5 w-3.5 text-amber-400" />
                )}
                <span>{entityInfo.label}</span>
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                Pos [{entityInfo.pos.join(', ')}] · Vel [{entityInfo.velocity.join(', ')}]
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {entityInfo.mob && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Health</span>
                <span className="font-mono font-semibold text-rose-300">
                  {entityInfo.mob.hp} / {entityInfo.mob.maxHp} HP
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-rose-500 transition-all"
                  style={{ width: `${Math.max(0, Math.min(100, (entityInfo.mob.hp / entityInfo.mob.maxHp) * 100))}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-1 pt-0.5 text-[10px]">
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300">
                  AI: {entityInfo.mob.aiGoal}
                </span>
                {entityInfo.mob.onFire && (
                  <span className="flex items-center gap-0.5 rounded bg-orange-500/20 px-1.5 py-0.5 text-orange-300 border border-orange-500/40">
                    <Flame className="h-2.5 w-2.5" /> Burning
                  </span>
                )}
                {entityInfo.mob.inWater && (
                  <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-sky-300">In Water</span>
                )}
                {entityInfo.mob.riding && (
                  <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-emerald-300">
                    Riding Minecart
                  </span>
                )}
                {entityInfo.mob.woolColor && (
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-200">
                    Wool: {entityInfo.mob.woolColor} {entityInfo.mob.sheared ? '(Sheared)' : ''}
                  </span>
                )}
              </div>
            </div>
          )}

          {entityInfo.minecart && (
            <div className="flex flex-col gap-2">
              <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                <div className="rounded bg-slate-950/70 px-2 py-1 border border-slate-800">
                  <div className="text-slate-400">Rail Shape</div>
                  <div className="text-sky-300 font-semibold">{entityInfo.minecart.railShape}</div>
                </div>
                <div className="rounded bg-slate-950/70 px-2 py-1 border border-slate-800">
                  <div className="text-slate-400">Slope / Speed</div>
                  <div className="text-emerald-300 font-semibold">
                    {entityInfo.minecart.railPitchDeg}° · {entityInfo.minecart.speedBps} b/s
                  </div>
                </div>
              </div>
              {entityInfo.minecart.hasPassenger && (
                <div className="rounded bg-emerald-500/15 px-2 py-1 text-[11px] text-emerald-300 border border-emerald-500/30">
                  Carrying live mob passenger
                </div>
              )}
              {entityInfo.minecart.totalSlots > 0 && (
                <div>
                  <div className="mb-1 flex items-center justify-between text-[10px] text-slate-400">
                    <span>Cart Inventory ({entityInfo.minecart.items.length}/{entityInfo.minecart.totalSlots})</span>
                    {entityInfo.minecart.variant === 'hopper_minecart' && (
                      <span className={entityInfo.minecart.hopperEnabled ? 'text-emerald-400' : 'text-rose-400'}>
                        {entityInfo.minecart.hopperEnabled ? 'Pickup Active' : 'Locked by Activator'}
                      </span>
                    )}
                  </div>
                  <SlotGrid
                    totalSlots={entityInfo.minecart.totalSlots}
                    items={entityInfo.minecart.items}
                  />
                </div>
              )}
            </div>
          )}

          {entityInfo.item && (
            <div className="rounded bg-slate-950/70 p-2 border border-slate-800 text-[11px]">
              <div className="font-semibold text-emerald-300">
                {shortItemName(entityInfo.item.itemId)} ×{entityInfo.item.count}
              </div>
              {entityInfo.item.customName && (
                <div className="text-[10px] text-amber-300">Named: &ldquo;{entityInfo.item.customName}&rdquo;</div>
              )}
              <div className="mt-0.5 text-[10px] text-slate-400">
                Age: {(entityInfo.item.ageTicks / 20).toFixed(1)}s
              </div>
            </div>
          )}
        </div>
      )}

      {/* Block / Redstone / Container Inspection */}
      {!entityInfo && blockInfo && (
        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-300 truncate">
                {blockInfo.container ? (
                  <Package className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                ) : (
                  <Zap className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                )}
                <span className="truncate">
                  {blockInfo.container ? blockInfo.container.title : shortItemName(blockInfo.state.name)}
                </span>
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                [{blockInfo.pos.join(', ')}] · {blockInfo.state.name.replace(/^minecraft:/, '')}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Redstone Signal Meter */}
          {(blockInfo.redstonePower > 0 ||
            blockInfo.state.name.includes('redstone') ||
            blockInfo.state.name === 'minecraft:repeater' ||
            blockInfo.state.name === 'minecraft:comparator' ||
            blockInfo.state.name === 'minecraft:observer' ||
            blockInfo.state.name.includes('rail') ||
            blockInfo.state.name.includes('piston') ||
            blockInfo.state.name.includes('copper_bulb')) && (
            <div className="rounded-md border border-slate-800 bg-slate-950/80 p-2">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-slate-400">Redstone Signal</span>
                <span className="font-mono font-bold text-rose-300">
                  {blockInfo.redstonePower} / 15
                  <span className="ml-1.5 font-normal text-slate-500">
                    (S:{blockInfo.strongPower} W:{blockInfo.weakPower})
                  </span>
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-red-700 to-rose-400 transition-all"
                  style={{ width: `${(blockInfo.redstonePower / 15) * 100}%` }}
                />
              </div>
              {Object.keys(blockInfo.state.properties).length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1 font-mono text-[10px]">
                  {Object.entries(blockInfo.state.properties).map(([k, v]) => (
                    <span key={k} className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300">
                      {k}=<strong className="text-sky-300">{v}</strong>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Container Slot Grid & Item Breakdown */}
          {blockInfo.container && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-slate-400">
                  Slots: {blockInfo.container.items.length}/{blockInfo.container.totalSlots}
                  {blockInfo.container.locked && (
                    <span className="ml-1.5 rounded bg-rose-500/20 px-1 py-0.5 text-rose-300">
                      LOCKED
                    </span>
                  )}
                </span>
                <span className="font-mono text-amber-300">
                  Comparator: <strong>{blockInfo.container.comparatorSignal}</strong>/15
                </span>
              </div>

              <SlotGrid
                totalSlots={blockInfo.container.totalSlots}
                items={blockInfo.container.items}
                disabledSlots={blockInfo.container.disabledSlots}
              />

              {blockInfo.container.items.length > 0 ? (
                <div className="max-h-24 overflow-y-auto rounded bg-slate-950/70 px-2 py-1 text-[10px] divide-y divide-slate-800/70">
                  {blockInfo.container.items.map((it) => (
                    <div key={`${it.slot}-${it.id}`} className="flex items-center justify-between py-0.5">
                      <span className="truncate text-slate-200">
                        <span className="text-slate-500 mr-1">#{it.slot}</span>
                        {shortItemName(it.id)}
                        {it.customName && (
                          <span className="ml-1 text-amber-300 italic">({it.customName})</span>
                        )}
                      </span>
                      <span className="font-mono font-bold text-emerald-300 pl-2">×{it.count}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-[10px] text-slate-500 py-1">
                  Container is empty
                </div>
              )}
            </div>
          )}

          {/* Quick Interact Button */}
          {blockInfo.isInteractable && (
            <button
              type="button"
              onClick={() => onInteractBlock(blockInfo.pos)}
              className="flex items-center justify-center gap-1.5 rounded-md bg-emerald-500/20 border border-emerald-500/45 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30"
            >
              <MousePointerClick className="h-3.5 w-3.5" />
              <span>{blockInfo.interactHint ?? 'Interact'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
