import type { Dir6, HorizontalDir, TileEntityItem, Vec3 } from '../types.ts';
import type { VoxelGrid } from '../voxel-grid.ts';
import { dirOffset, rotateHorizontalDir } from '../registry/transform.ts';
import { isFullSolidCube } from '../compiler/auto-state.ts';
import { canonicalBlockEntityId } from '../compiler/ops-redstone.ts';
import {
  computeContainerComparatorSignal,
  getContainerSlotCount,
  getItemMaxStack,
  isContainerBlock,
  resolveCrafterRecipe,
} from './mob-catalog.ts';
import type {
  SimContainerInspection,
  SimContainerSlotView,
  SimEntity,
  SimLootEntry,
} from './sim-types.ts';

function normalizeItemId(id: string): string {
  return id.startsWith('minecraft:') ? id : `minecraft:${id}`;
}

export function canStackMatch(
  a: { id: string; customName?: string },
  b: { id: string; customName?: string }
): boolean {
  return normalizeItemId(a.id) === normalizeItemId(b.id) && (a.customName ?? '') === (b.customName ?? '');
}

const SMELTING_RECIPES: Record<string, string> = {
  'minecraft:raw_iron': 'minecraft:iron_ingot',
  'minecraft:raw_gold': 'minecraft:gold_ingot',
  'minecraft:raw_copper': 'minecraft:copper_ingot',
  'minecraft:cobblestone': 'minecraft:stone',
  'minecraft:sand': 'minecraft:glass',
  'minecraft:kelp': 'minecraft:dried_kelp',
  'minecraft:beef': 'minecraft:cooked_beef',
  'minecraft:porkchop': 'minecraft:cooked_porkchop',
  'minecraft:chicken': 'minecraft:cooked_chicken',
  'minecraft:mutton': 'minecraft:cooked_mutton',
  'minecraft:cod': 'minecraft:cooked_cod',
  'minecraft:potato': 'minecraft:baked_potato',
};

const FUEL_TICKS: Record<string, number> = {
  'minecraft:coal': 1600,
  'minecraft:charcoal': 1600,
  'minecraft:coal_block': 16000,
  'minecraft:blaze_rod': 2400,
  'minecraft:dried_kelp_block': 4000,
  'minecraft:bamboo': 50,
  'minecraft:stick': 100,
  'minecraft:oak_planks': 300,
  'minecraft:spruce_planks': 300,
  'minecraft:lava_bucket': 20000,
};

interface FurnaceRuntime {
  burnRemaining: number;
  cookProgress: number;
}

export class ContainerSimulator {
  private readonly grid: VoxelGrid;
  private readonly hopperCooldowns = new Map<number, number>();
  private readonly furnaceStates = new Map<number, FurnaceRuntime>();

  /** Track cumulative items received by storage containers (chests, barrels, shulkers, hoppers) */
  private readonly collectedCounts = new Map<string, number>();
  private readonly recentCollectEvents: Array<{ tick: number; item: string; count: number }> = [];
  totalItemsCollected = 0;

  constructor(grid: VoxelGrid) {
    this.grid = grid;
  }

  /**
   * Finds the partner half of a Mojang double chest if adjacent with matching block & facing.
   * Returns `{ rightPos, leftPos }` in Mojang CompoundContainer order: RIGHT = slots 0..26, LEFT = 27..53!
   */
  getDoubleChestHalves(x: number, y: number, z: number): { rightPos: Vec3; leftPos: Vec3 } | null {
    if (!this.grid.inBounds(x, y, z)) return null;
    const st = this.grid.get(x, y, z);
    if (st.name !== 'minecraft:chest' && st.name !== 'minecraft:trapped_chest') return null;
    const type = st.properties.type;
    if (type !== 'left' && type !== 'right') return null;
    const facing = (st.properties.facing ?? 'north') as HorizontalDir;
    const offsetDir = type === 'left' ? rotateHorizontalDir(facing, 1) : rotateHorizontalDir(facing, 3);
    const [dx, , dz] = dirOffset(offsetDir);
    const px = x + dx;
    const pz = z + dz;
    if (!this.grid.inBounds(px, y, pz)) return null;
    const partner = this.grid.get(px, y, pz);
    if (
      partner.name !== st.name ||
      partner.properties.facing !== facing ||
      partner.properties.type !== (type === 'left' ? 'right' : 'left')
    ) {
      return null;
    }
    return type === 'right'
      ? { rightPos: [x, y, z], leftPos: [px, y, pz] }
      : { rightPos: [px, y, pz], leftPos: [x, y, z] };
  }

  private ensureTileEntity(x: number, y: number, z: number): TileEntityItem[] {
    let te = this.grid.getTileEntity(x, y, z);
    if (!te) {
      const st = this.grid.get(x, y, z);
      this.grid.setTileEntity([x, y, z], {
        id: canonicalBlockEntityId(st.name),
        items: [],
      });
      te = this.grid.getTileEntity(x, y, z)!;
    }
    if (!te.items) te.items = [];
    return te.items;
  }

  getCombinedItems(x: number, y: number, z: number): { items: TileEntityItem[]; totalSlots: number } {
    const st = this.grid.get(x, y, z);
    const baseSlots = getContainerSlotCount(st.name);
    if (baseSlots <= 0) return { items: [], totalSlots: 0 };

    const dbl = this.getDoubleChestHalves(x, y, z);
    if (dbl) {
      const rItems = this.grid.getTileEntity(...dbl.rightPos)?.items ?? [];
      const lItems = this.grid.getTileEntity(...dbl.leftPos)?.items ?? [];
      const combined: TileEntityItem[] = [];
      for (const it of rItems) {
        if (it.count > 0) combined.push({ ...it });
      }
      for (const it of lItems) {
        if (it.count > 0) combined.push({ ...it, slot: it.slot + 27 });
      }
      combined.sort((a, b) => a.slot - b.slot);
      return { items: combined, totalSlots: 54 };
    }

    const items = (this.grid.getTileEntity(x, y, z)?.items ?? [])
      .filter((it) => it.count > 0)
      .map((it) => ({ ...it }))
      .sort((a, b) => a.slot - b.slot);
    return { items, totalSlots: baseSlots };
  }

  getComparatorSignal(x: number, y: number, z: number): number {
    const { items, totalSlots } = this.getCombinedItems(x, y, z);
    return computeContainerComparatorSignal(items, totalSlots);
  }

  private recordCollection(tick: number, itemId: string, count: number): void {
    if (count <= 0) return;
    const norm = normalizeItemId(itemId);
    this.collectedCounts.set(norm, (this.collectedCounts.get(norm) ?? 0) + count);
    this.totalItemsCollected += count;
    this.recentCollectEvents.push({ tick, item: norm, count });
  }

  private isStorageContainer(name: string): boolean {
    return (
      name === 'minecraft:chest' ||
      name === 'minecraft:trapped_chest' ||
      name === 'minecraft:barrel' ||
      name === 'minecraft:shulker_box' ||
      name.endsWith('_shulker_box')
    );
  }

  /**
   * Inserts up to `count` of `itemId` into container at (x, y, z).
   * Returns number of items actually inserted.
   */
  insertIntoBlock(
    x: number,
    y: number,
    z: number,
    itemId: string,
    count: number,
    customName?: string,
    fromSide?: Dir6,
    tick = 0,
    trackCollection = false
  ): number {
    if (!this.grid.inBounds(x, y, z) || count <= 0) return 0;
    const st = this.grid.get(x, y, z);
    const n = st.name;

    // Composter special insertion from above
    if (n === 'minecraft:composter') {
      const lvl = parseInt(st.properties.level ?? '0', 10) || 0;
      if (lvl < 7) {
        this.grid.set(x, y, z, { name: n, properties: { ...st.properties, level: String(lvl + 1) } });
        if (lvl + 1 === 7) {
          this.grid.set(x, y, z, { name: n, properties: { ...st.properties, level: '8' } });
        }
        return 1;
      }
      return 0;
    }

    if (!isContainerBlock(n)) return 0;
    const normId = normalizeItemId(itemId);
    const maxStack = getItemMaxStack(normId);

    // Double chest: try RIGHT half first (slots 0..26), then LEFT half (slots 0..26)
    const dbl = this.getDoubleChestHalves(x, y, z);
    if (dbl) {
      let remaining = count;
      const insertedR = this.insertIntoSingleSlots(
        this.ensureTileEntity(...dbl.rightPos),
        27,
        normId,
        remaining,
        maxStack,
        customName
      );
      remaining -= insertedR;
      if (remaining > 0) {
        const insertedL = this.insertIntoSingleSlots(
          this.ensureTileEntity(...dbl.leftPos),
          27,
          normId,
          remaining,
          maxStack,
          customName
        );
        remaining -= insertedL;
      }
      const totalIn = count - remaining;
      if (totalIn > 0 && trackCollection) this.recordCollection(tick, normId, totalIn);
      return totalIn;
    }

    // Crafter special slot-selection order: first empty enabled slot, else lowest-count matching enabled slot!
    if (n === 'minecraft:crafter') {
      const items = this.ensureTileEntity(x, y, z);
      const disabled = new Set(this.grid.getTileEntity(x, y, z)?.disabledSlots ?? []);
      let inserted = 0;
      for (let step = 0; step < count; step++) {
        // 1. Find first empty enabled slot
        let targetSlot = -1;
        for (let s = 0; s < 9; s++) {
          if (disabled.has(s)) continue;
          const existing = items.find((it) => it.slot === s && it.count > 0);
          if (!existing) {
            targetSlot = s;
            break;
          }
        }
        // 2. Otherwise lowest-count matching enabled slot (< maxStack)
        if (targetSlot < 0) {
          let bestCount = Infinity;
          for (let s = 0; s < 9; s++) {
            if (disabled.has(s)) continue;
            const existing = items.find((it) => it.slot === s && it.count > 0);
            if (
              existing &&
              canStackMatch(existing, { id: normId, customName }) &&
              existing.count < maxStack &&
              existing.count < bestCount
            ) {
              bestCount = existing.count;
              targetSlot = s;
            }
          }
        }
        if (targetSlot < 0) break;
        const slotItem = items.find((it) => it.slot === targetSlot && it.count > 0);
        if (slotItem) {
          slotItem.count++;
        } else {
          items.push({ slot: targetSlot, id: normId, count: 1, ...(customName ? { customName } : {}) });
        }
        inserted++;
      }
      return inserted;
    }

    // Furnace / Blast Furnace / Smoker slot routing: top -> 0 (input), side -> 1 (fuel)
    if (n === 'minecraft:furnace' || n === 'minecraft:blast_furnace' || n === 'minecraft:smoker') {
      const targetSlot = fromSide === 'down' ? 0 : 1; // hopper pushing DOWN feeds top(0); pushing sideways feeds fuel(1)
      const items = this.ensureTileEntity(x, y, z);
      const cur = items.find((it) => it.slot === targetSlot && it.count > 0);
      if (cur) {
        if (!canStackMatch(cur, { id: normId, customName })) return 0;
        const canAdd = Math.min(count, maxStack - cur.count);
        cur.count += canAdd;
        return canAdd;
      }
      const canAdd = Math.min(count, maxStack);
      items.push({ slot: targetSlot, id: normId, count: canAdd, ...(customName ? { customName } : {}) });
      return canAdd;
    }

    const slots = getContainerSlotCount(n);
    const items = this.ensureTileEntity(x, y, z);
    const inserted = this.insertIntoSingleSlots(items, slots, normId, count, maxStack, customName);
    if (inserted > 0 && trackCollection && this.isStorageContainer(n)) {
      this.recordCollection(tick, normId, inserted);
    }
    return inserted;
  }

  insertIntoList(
    items: TileEntityItem[],
    totalSlots: number,
    itemId: string,
    count: number,
    customName?: string
  ): number {
    const normId = normalizeItemId(itemId);
    return this.insertIntoSingleSlots(items, totalSlots, normId, count, getItemMaxStack(normId), customName);
  }

  private insertIntoSingleSlots(
    items: TileEntityItem[],
    totalSlots: number,
    normId: string,
    count: number,
    maxStack: number,
    customName?: string
  ): number {
    let remaining = count;

    // 1. Merge into existing matching stacks (slot order)
    items.sort((a, b) => a.slot - b.slot);
    for (let i = 0; i < items.length && remaining > 0; i++) {
      const cur = items[i];
      if (cur.count <= 0) continue;
      if (canStackMatch(cur, { id: normId, customName }) && cur.count < maxStack) {
        const add = Math.min(remaining, maxStack - cur.count);
        cur.count += add;
        remaining -= add;
      }
    }

    // 2. Fill empty slots in ascending slot order
    if (remaining > 0) {
      const occupied = new Set<number>();
      for (const it of items) {
        if (it.count > 0) occupied.add(it.slot);
      }
      for (let s = 0; s < totalSlots && remaining > 0; s++) {
        if (occupied.has(s)) continue;
        const add = Math.min(remaining, maxStack);
        items.push({
          slot: s,
          id: normId,
          count: add,
          ...(customName ? { customName } : {}),
        });
        occupied.add(s);
        remaining -= add;
      }
    }

    // Prune 0-count entries
    for (let i = items.length - 1; i >= 0; i--) {
      if (items[i].count <= 0) items.splice(i, 1);
    }

    return count - remaining;
  }

  /**
   * Attempts to extract 1 item from container at (x, y, z) that passes `canAccept`.
   */
  extractOneFromBlock(
    x: number,
    y: number,
    z: number,
    canAccept: (it: TileEntityItem) => boolean
  ): { id: string; customName?: string } | null {
    if (!this.grid.inBounds(x, y, z)) return null;
    const st = this.grid.get(x, y, z);
    const n = st.name;

    // Composter level 8 -> bone_meal
    if (n === 'minecraft:composter' && st.properties.level === '8') {
      const fake: TileEntityItem = { slot: 0, id: 'minecraft:bone_meal', count: 1 };
      if (canAccept(fake)) {
        this.grid.set(x, y, z, { name: n, properties: { ...st.properties, level: '0' } });
        return { id: 'minecraft:bone_meal' };
      }
      return null;
    }

    if (!isContainerBlock(n)) return null;

    // Double chest: pull from RIGHT (0..26) first, then LEFT (27..53)
    const dbl = this.getDoubleChestHalves(x, y, z);
    if (dbl) {
      const rTe = this.grid.getTileEntity(...dbl.rightPos);
      if (rTe?.items) {
        const res = this.extractOneFromList(rTe.items, canAccept);
        if (res) return res;
      }
      const lTe = this.grid.getTileEntity(...dbl.leftPos);
      if (lTe?.items) {
        const res = this.extractOneFromList(lTe.items, canAccept);
        if (res) return res;
      }
      return null;
    }

    // Furnace: hoppers below only extract slot 2 (output)
    const te = this.grid.getTileEntity(x, y, z);
    if (!te?.items || te.items.length === 0) return null;
    if (n === 'minecraft:furnace' || n === 'minecraft:blast_furnace' || n === 'minecraft:smoker') {
      const outSlot = te.items.find((it) => it.slot === 2 && it.count > 0);
      if (outSlot && canAccept(outSlot)) {
        outSlot.count--;
        const res = { id: normalizeItemId(outSlot.id), customName: outSlot.customName };
        if (outSlot.count <= 0) {
          te.items = te.items.filter((it) => it.count > 0);
        }
        return res;
      }
      return null;
    }

    return this.extractOneFromList(te.items, canAccept);
  }

  extractOneFromList(
    items: TileEntityItem[],
    canAccept: (it: TileEntityItem) => boolean
  ): { id: string; customName?: string } | null {
    items.sort((a, b) => a.slot - b.slot);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.count <= 0) continue;
      if (!canAccept(it)) continue;
      it.count--;
      const res = { id: normalizeItemId(it.id), customName: it.customName };
      if (it.count <= 0) items.splice(i, 1);
      return res;
    }
    return null;
  }

  canListAccept(items: TileEntityItem[], totalSlots: number, itemId: string, customName?: string): boolean {
    const normId = normalizeItemId(itemId);
    const maxStack = getItemMaxStack(normId);
    let occupied = 0;
    for (const it of items) {
      if (it.count <= 0) continue;
      occupied++;
      if (canStackMatch(it, { id: normId, customName }) && it.count < maxStack) return true;
    }
    return occupied < totalSlots;
  }

  canBlockAccept(x: number, y: number, z: number, itemId: string, customName?: string, fromSide?: Dir6): boolean {
    if (!this.grid.inBounds(x, y, z)) return false;
    const st = this.grid.get(x, y, z);
    const n = st.name;
    if (n === 'minecraft:composter') return (parseInt(st.properties.level ?? '0', 10) || 0) < 7;
    if (!isContainerBlock(n)) return false;
    if (n === 'minecraft:furnace' || n === 'minecraft:blast_furnace' || n === 'minecraft:smoker') {
      const targetSlot = fromSide === 'down' ? 0 : 1;
      const cur = this.grid.getTileEntity(x, y, z)?.items?.find((it) => it.slot === targetSlot && it.count > 0);
      if (!cur) return true;
      return canStackMatch(cur, { id: itemId, customName }) && cur.count < getItemMaxStack(itemId);
    }
    const { items, totalSlots } = this.getCombinedItems(x, y, z);
    if (n === 'minecraft:crafter') {
      const disabledCount = this.grid.getTileEntity(x, y, z)?.disabledSlots?.length ?? 0;
      return this.canListAccept(items, Math.max(0, 9 - disabledCount), itemId, customName);
    }
    return this.canListAccept(items, totalSlots, itemId, customName);
  }

  /**
   * Executes a Crafter pulse (consumes 1 of each occupied slot & inserts or ejects crafted result).
   */
  fireCrafter(
    x: number,
    y: number,
    z: number,
    tick: number,
    spawnDroppedItem: (pos: [number, number, number], vel: [number, number, number], id: string, count: number) => void
  ): boolean {
    const st = this.grid.get(x, y, z);
    if (st.name !== 'minecraft:crafter') return false;
    const te = this.grid.getTileEntity(x, y, z);
    if (!te?.items || te.items.length === 0) return false;

    const slots: Array<string | null> = new Array(9).fill(null);
    for (const it of te.items) {
      if (it.slot >= 0 && it.slot < 9 && it.count > 0) {
        slots[it.slot] = normalizeItemId(it.id);
      }
    }
    const recipe = resolveCrafterRecipe(slots);
    if (!recipe) return false;

    // Consume 1 from each occupied slot
    for (const it of te.items) {
      if (it.slot >= 0 && it.slot < 9 && it.count > 0) it.count--;
    }
    te.items = te.items.filter((it) => it.count > 0);

    // Output front direction from crafter `orientation` ("<front>_<top>")
    const front = (st.properties.orientation?.split('_')[0] ?? 'north') as Dir6;
    const [dx, dy, dz] = dirOffset(front);
    const tx = x + dx;
    const ty = y + dy;
    const tz = z + dz;

    const inserted = this.insertIntoBlock(tx, ty, tz, recipe.output, recipe.count, undefined, front, tick, true);
    const leftover = recipe.count - inserted;
    if (leftover > 0) {
      spawnDroppedItem(
        [x + 0.5 + dx * 0.65, y + 0.5 + dy * 0.65, z + 0.5 + dz * 0.65],
        [dx * 0.16, dy * 0.16 + 0.06, dz * 0.16],
        recipe.output,
        leftover
      );
    }
    return true;
  }

  /**
   * Advances all hoppers (8gt cooldown, push/pull/item pickup), hopper minecarts (1gt through-solid pickup!),
   * and furnaces/smokers/blast furnaces for 1 game tick.
   */
  tickContainers(
    tick: number,
    entities: SimEntity[],
    isBlockPowered: (x: number, y: number, z: number) => boolean,
    markDirty: (x: number, y: number, z: number, geom?: boolean, light?: boolean) => void
  ): void {
    // 1. Collect all hoppers and furnaces (scan grid; typical redstone builds are <= 64^3 so ultra-fast)
    const hoppers: Array<{ x: number; y: number; z: number; idx: number; facing: Dir6 }> = [];
    const furnaces: Array<{ x: number; y: number; z: number; idx: number; name: string }> = [];

    this.grid.forEachNonAir((x, y, z, st, idx) => {
      if (st.name === 'minecraft:hopper') {
        hoppers.push({ x, y, z, idx, facing: (st.properties.facing ?? 'down') as Dir6 });
      } else if (
        st.name === 'minecraft:furnace' ||
        st.name === 'minecraft:blast_furnace' ||
        st.name === 'minecraft:smoker'
      ) {
        furnaces.push({ x, y, z, idx, name: st.name });
      }
    });

    // 2. Tick Hopper Minecarts (instant 1gt pull from container above AND pickup through full solid block!)
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (e.removed || e.kind !== 'minecart' || e.minecart?.variant !== 'hopper_minecart') continue;
      if (!e.minecart.hopperEnabled) continue;

      const bx = Math.floor(e.x);
      const by = Math.floor(e.y);
      const bz = Math.floor(e.z);

      // Pull from container directly above (y+1)
      let pulled = false;
      if (this.grid.inBounds(bx, by + 1, bz) && isContainerBlock(this.grid.getName(bx, by + 1, bz))) {
        const res = this.extractOneFromBlock(bx, by + 1, bz, (it) =>
          this.canListAccept(e.minecart!.items, 5, it.id, it.customName)
        );
        if (res) {
          this.insertIntoList(e.minecart.items, 5, res.id, 1, res.customName);
          pulled = true;
        }
      }

      // Suck item entities from [cx-0.5..cx+0.5, cy..cy+2.05, cz-0.5..cz+0.5] (THROUGH full solid block above!)
      if (!pulled) {
        for (let j = 0; j < entities.length; j++) {
          const itemEnt = entities[j];
          if (itemEnt.removed || itemEnt.kind !== 'item' || !itemEnt.item) continue;
          if (
            Math.abs(itemEnt.x - e.x) <= 0.72 &&
            Math.abs(itemEnt.z - e.z) <= 0.72 &&
            itemEnt.y >= e.y - 0.1 &&
            itemEnt.y <= e.y + 2.15
          ) {
            const added = this.insertIntoList(
              e.minecart.items,
              5,
              itemEnt.item.itemId,
              itemEnt.item.count,
              itemEnt.item.customName
            );
            if (added > 0) {
              itemEnt.item.count -= added;
              if (itemEnt.item.count <= 0) itemEnt.removed = true;
            }
          }
        }
      }
    }

    // 3. Tick Stationary Hoppers (8gt cooldown, redstone-lockable)
    for (let i = 0; i < hoppers.length; i++) {
      const h = hoppers[i];
      const powered = isBlockPowered(h.x, h.y, h.z);
      const curState = this.grid.get(h.x, h.y, h.z);
      const shouldEnabled = powered ? 'false' : 'true';
      if (curState.properties.enabled !== shouldEnabled) {
        this.grid.set(h.x, h.y, h.z, {
          name: 'minecraft:hopper',
          properties: { ...curState.properties, enabled: shouldEnabled },
        });
      }

      let cd = this.hopperCooldowns.get(h.idx) ?? 0;
      if (cd > 0) {
        cd--;
        this.hopperCooldowns.set(h.idx, cd);
        continue;
      }
      if (powered) continue;

      let acted = false;
      const myItems = this.ensureTileEntity(h.x, h.y, h.z);

      // 3a. PUSH 1 item to container or chest/hopper minecart at facing target
      if (myItems.length > 0) {
        const [dx, dy, dz] = dirOffset(h.facing);
        const tx = h.x + dx;
        const ty = h.y + dy;
        const tz = h.z + dz;

        // Check block container target first
        if (this.grid.inBounds(tx, ty, tz) && (isContainerBlock(this.grid.getName(tx, ty, tz)) || this.grid.getName(tx, ty, tz) === 'minecraft:composter')) {
          const targetWasEmptyHopper =
            this.grid.getName(tx, ty, tz) === 'minecraft:hopper' &&
            (this.grid.getTileEntity(tx, ty, tz)?.items?.length ?? 0) === 0;
          const extracted = this.extractOneFromList(myItems, (it) =>
            this.canBlockAccept(tx, ty, tz, it.id, it.customName, h.facing)
          );
          if (extracted) {
            const targetName = this.grid.getName(tx, ty, tz);
            this.insertIntoBlock(
              tx,
              ty,
              tz,
              extracted.id,
              1,
              extracted.customName,
              h.facing,
              tick,
              this.isStorageContainer(targetName)
            );
            if (targetWasEmptyHopper) {
              // Prevent same-tick double-hop down vertical hopper chains!
              this.hopperCooldowns.set(this.grid.index(tx, ty, tz), 8);
            }
            acted = true;
          }
        } else {
          // Check minecart with chest/hopper at target voxel
          const cart = entities.find(
            (e) =>
              !e.removed &&
              e.kind === 'minecart' &&
              (e.minecart?.variant === 'hopper_minecart' || e.minecart?.variant === 'chest_minecart') &&
              Math.floor(e.x) === tx &&
              Math.floor(e.y) === ty &&
              Math.floor(e.z) === tz
          );
          if (cart?.minecart) {
            const maxSlots = cart.minecart.variant === 'chest_minecart' ? 27 : 5;
            const extracted = this.extractOneFromList(myItems, (it) =>
              this.canListAccept(cart.minecart!.items, maxSlots, it.id, it.customName)
            );
            if (extracted) {
              this.insertIntoList(cart.minecart.items, maxSlots, extracted.id, 1, extracted.customName);
              acted = true;
            }
          }
        }
      }

      // 3b. PULL 1 item from container / minecart directly above (y+1) OR suck dropped items above!
      const ay = h.y + 1;
      let hasContainerAbove = false;
      if (this.grid.inBounds(h.x, ay, h.z)) {
        const aboveName = this.grid.getName(h.x, ay, h.z);
        if (isContainerBlock(aboveName) || aboveName === 'minecraft:composter') {
          hasContainerAbove = true;
          const extracted = this.extractOneFromBlock(h.x, ay, h.z, (it) =>
            this.canListAccept(myItems, 5, it.id, it.customName)
          );
          if (extracted) {
            this.insertIntoList(myItems, 5, extracted.id, 1, extracted.customName);
            acted = true;
          }
        }
      }

      if (!hasContainerAbove) {
        // Pull from chest/hopper minecart sitting on rail/block directly above hopper (y+1)
        const cartAbove = entities.find(
          (e) =>
            !e.removed &&
            e.kind === 'minecart' &&
            (e.minecart?.variant === 'hopper_minecart' || e.minecart?.variant === 'chest_minecart') &&
            Math.abs(e.x - (h.x + 0.5)) <= 0.72 &&
            Math.abs(e.z - (h.z + 0.5)) <= 0.72 &&
            e.y >= h.y + 0.8 &&
            e.y <= h.y + 1.8
        );
        if (cartAbove?.minecart) {
          const extracted = this.extractOneFromList(cartAbove.minecart.items, (it) =>
            this.canListAccept(myItems, 5, it.id, it.customName)
          );
          if (extracted) {
            this.insertIntoList(myItems, 5, extracted.id, 1, extracted.customName);
            acted = true;
          }
        }

        // Suck item entities in bowl [x..x+1, y+0.6..y+2.05, z..z+1] if NOT blocked by full solid cube at y+1!
        const aboveState = this.grid.inBounds(h.x, ay, h.z) ? this.grid.get(h.x, ay, h.z) : null;
        const blockedByFullCube =
          aboveState !== null &&
          isFullSolidCube(aboveState) &&
          aboveState.name !== 'minecraft:soul_sand' &&
          aboveState.name !== 'minecraft:mud' &&
          aboveState.name !== 'minecraft:honey_block';
        if (!blockedByFullCube) {
          for (let j = 0; j < entities.length; j++) {
            const itemEnt = entities[j];
            if (itemEnt.removed || itemEnt.kind !== 'item' || !itemEnt.item) continue;
            if (
              itemEnt.x >= h.x - 0.1 &&
              itemEnt.x <= h.x + 1.1 &&
              itemEnt.z >= h.z - 0.1 &&
              itemEnt.z <= h.z + 1.1 &&
              itemEnt.y >= h.y + 0.55 &&
              itemEnt.y <= h.y + 2.08
            ) {
              const added = this.insertIntoList(
                myItems,
                5,
                itemEnt.item.itemId,
                itemEnt.item.count,
                itemEnt.item.customName
              );
              if (added > 0) {
                itemEnt.item.count -= added;
                if (itemEnt.item.count <= 0) itemEnt.removed = true;
                // Only record item-entity -> hopper collection if hopper doesn't push into storage
                // (Actually track storage chest insertions so items aren't double-counted; if hopper points into non-storage, record here)
                const [dx, dy, dz] = dirOffset(h.facing);
                const tName = this.grid.inBounds(h.x + dx, h.y + dy, h.z + dz)
                  ? this.grid.getName(h.x + dx, h.y + dy, h.z + dz)
                  : 'minecraft:air';
                if (!this.isStorageContainer(tName) && tName !== 'minecraft:hopper') {
                  this.recordCollection(tick, itemEnt.item.itemId, added);
                }
                acted = true;
                break;
              }
            }
          }
        }
      }

      if (acted) {
        this.hopperCooldowns.set(h.idx, 7); // 8gt total cycle (this tick + 7 wait ticks)
      }
    }

    // 4. Tick Furnaces / Blast Furnaces / Smokers
    for (let i = 0; i < furnaces.length; i++) {
      const f = furnaces[i];
      const te = this.grid.getTileEntity(f.x, f.y, f.z);
      if (!te?.items) continue;
      let rt = this.furnaceStates.get(f.idx);
      if (!rt) {
        rt = { burnRemaining: 0, cookProgress: 0 };
        this.furnaceStates.set(f.idx, rt);
      }
      const inSlot = te.items.find((it) => it.slot === 0 && it.count > 0);
      const fuelSlot = te.items.find((it) => it.slot === 1 && it.count > 0);
      const outSlot = te.items.find((it) => it.slot === 2 && it.count > 0);
      const resultId = inSlot ? SMELTING_RECIPES[normalizeItemId(inSlot.id)] : undefined;
      const canSmelt = Boolean(
        resultId && (!outSlot || (normalizeItemId(outSlot.id) === resultId && outSlot.count < 64))
      );

      if (rt.burnRemaining > 0) rt.burnRemaining--;
      if (rt.burnRemaining === 0 && canSmelt && fuelSlot) {
        const ft = FUEL_TICKS[normalizeItemId(fuelSlot.id)] ?? 200;
        rt.burnRemaining = ft;
        fuelSlot.count--;
        if (fuelSlot.count <= 0) {
          te.items = te.items.filter((it) => it.count > 0);
        }
      }

      const cookTime = f.name === 'minecraft:furnace' ? 200 : 100;
      if (rt.burnRemaining > 0 && canSmelt && inSlot && resultId) {
        rt.cookProgress++;
        if (rt.cookProgress >= cookTime) {
          rt.cookProgress = 0;
          inSlot.count--;
          if (outSlot) outSlot.count++;
          else te.items.push({ slot: 2, id: resultId, count: 1 });
          te.items = te.items.filter((it) => it.count > 0);
        }
      } else {
        rt.cookProgress = 0;
      }

      const curSt = this.grid.get(f.x, f.y, f.z);
      const shouldLit = rt.burnRemaining > 0 ? 'true' : 'false';
      if (curSt.properties.lit !== shouldLit) {
        this.grid.set(f.x, f.y, f.z, {
          name: curSt.name,
          properties: { ...curSt.properties, lit: shouldLit },
        });
        markDirty(f.x, f.y, f.z, false, true);
      }
    }
  }

  inspectContainer(x: number, y: number, z: number, locked?: boolean): SimContainerInspection | undefined {
    if (!this.grid.inBounds(x, y, z)) return undefined;
    const st = this.grid.get(x, y, z);
    if (!isContainerBlock(st.name)) return undefined;
    const { items, totalSlots } = this.getCombinedItems(x, y, z);
    const dbl = this.getDoubleChestHalves(x, y, z);
    const shortName = st.name.replace(/^minecraft:/, '').replace(/_/g, ' ');
    const title = dbl
      ? `Double ${shortName.replace(/\b\w/g, (c) => c.toUpperCase())}`
      : shortName.replace(/\b\w/g, (c) => c.toUpperCase());

    const views: SimContainerSlotView[] = items.map((it) => ({
      slot: it.slot,
      id: normalizeItemId(it.id),
      count: it.count,
      ...(it.customName ? { customName: it.customName } : {}),
    }));

    return {
      pos: [x, y, z],
      blockName: st.name,
      title,
      totalSlots,
      comparatorSignal: computeContainerComparatorSignal(items, totalSlots),
      isDoubleChest: Boolean(dbl),
      partnerPos: dbl
        ? dbl.leftPos[0] === x && dbl.leftPos[2] === z
          ? dbl.rightPos
          : dbl.leftPos
        : undefined,
      locked,
      disabledSlots: this.grid.getTileEntity(x, y, z)?.disabledSlots,
      items: views,
    };
  }

  getLootSummary(currentTick: number): SimLootEntry[] {
    // Prune events older than 1200 ticks (60 sec rolling window for smooth items/hr!)
    const windowTicks = Math.min(Math.max(currentTick, 20), 1200);
    const cutoff = currentTick - windowTicks;
    while (this.recentCollectEvents.length > 0 && this.recentCollectEvents[0].tick < cutoff) {
      this.recentCollectEvents.shift();
    }

    const recentByItem = new Map<string, number>();
    for (const ev of this.recentCollectEvents) {
      recentByItem.set(ev.item, (recentByItem.get(ev.item) ?? 0) + ev.count);
    }

    const scaleToHour = 72000 / Math.max(windowTicks, 20);
    const out: SimLootEntry[] = [];
    for (const [item, count] of this.collectedCounts.entries()) {
      const recent = recentByItem.get(item) ?? 0;
      out.push({
        item,
        count,
        perHour: Math.round(recent * scaleToHour),
      });
    }
    out.sort((a, b) => b.count - a.count || a.item.localeCompare(b.item));
    return out;
  }
}
