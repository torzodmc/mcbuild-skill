import type { CanonicalBlockState, Dir6, HorizontalDir, Vec3 } from '../types.ts';
import type { BlockRegistry } from '../registry/block-registry.ts';
import type { VoxelGrid } from '../voxel-grid.ts';
import { isAirName } from '../voxel-grid.ts';
import { dirOffset, oppositeDir, rotateHorizontalDir } from '../registry/transform.ts';
import {
  computeRailShape,
  hasSturdyTopForDust,
  isRedstoneConductor,
  resolveAutoStateAtCoord,
} from '../compiler/auto-state.ts';
import { getAnalogBlockOutput, isContainerBlock } from './mob-catalog.ts';
import type { ContainerSimulator } from './container-sim.ts';
import type { SimEntity, SimParticle } from './sim-types.ts';

const HORIZONTAL_DIRS: HorizontalDir[] = ['north', 'east', 'south', 'west'];
const DIRS_6: Dir6[] = ['north', 'east', 'south', 'west', 'up', 'down'];

function oppositeDir6(dir: Dir6): Dir6 {
  if (dir === 'up') return 'down';
  if (dir === 'down') return 'up';
  return oppositeDir(dir);
}

export type PushReaction = 'NORMAL' | 'BLOCK' | 'PUSH_ONLY' | 'DESTROY';

const IMMOVABLE_EXACT = new Set([
  'minecraft:bedrock',
  'minecraft:obsidian',
  'minecraft:crying_obsidian',
  'minecraft:reinforced_deepslate',
  'minecraft:barrier',
  'minecraft:command_block',
  'minecraft:chain_command_block',
  'minecraft:repeating_command_block',
  'minecraft:structure_block',
  'minecraft:jigsaw',
  'minecraft:end_portal',
  'minecraft:end_portal_frame',
  'minecraft:end_gateway',
  'minecraft:nether_portal',
  'minecraft:respawn_anchor',
  'minecraft:lodestone',
  'minecraft:light',
  'minecraft:piston_head',
  'minecraft:moving_piston',
  'minecraft:chest',
  'minecraft:trapped_chest',
  'minecraft:ender_chest',
  'minecraft:barrel',
  'minecraft:hopper',
  'minecraft:dispenser',
  'minecraft:dropper',
  'minecraft:furnace',
  'minecraft:blast_furnace',
  'minecraft:smoker',
  'minecraft:crafter',
  'minecraft:spawner',
  'minecraft:trial_spawner',
  'minecraft:vault',
  'minecraft:enchanting_table',
  'minecraft:brewing_stand',
  'minecraft:beacon',
  'minecraft:jukebox',
  'minecraft:lectern',
  'minecraft:chiseled_bookshelf',
  'minecraft:decorated_pot',
  'minecraft:campfire',
  'minecraft:soul_campfire',
  'minecraft:daylight_detector',
  'minecraft:sculk_sensor',
  'minecraft:calibrated_sculk_sensor',
  'minecraft:sculk_shrieker',
  'minecraft:sculk_catalyst',
  'minecraft:beehive',
  'minecraft:bee_nest',
  'minecraft:bell',
  'minecraft:conduit',
  'minecraft:suspicious_sand',
  'minecraft:suspicious_gravel',
]);

const DESTROY_EXACT = new Set([
  'minecraft:water',
  'minecraft:lava',
  'minecraft:bubble_column',
  'minecraft:fire',
  'minecraft:soul_fire',
  'minecraft:sugar_cane',
  'minecraft:bamboo',
  'minecraft:bamboo_sapling',
  'minecraft:cactus',
  'minecraft:melon',
  'minecraft:pumpkin',
  'minecraft:carved_pumpkin',
  'minecraft:jack_o_lantern',
  'minecraft:wheat',
  'minecraft:carrots',
  'minecraft:potatoes',
  'minecraft:beetroots',
  'minecraft:melon_stem',
  'minecraft:pumpkin_stem',
  'minecraft:attached_melon_stem',
  'minecraft:attached_pumpkin_stem',
  'minecraft:kelp',
  'minecraft:kelp_plant',
  'minecraft:seagrass',
  'minecraft:tall_seagrass',
  'minecraft:short_grass',
  'minecraft:tall_grass',
  'minecraft:fern',
  'minecraft:redstone_wire',
  'minecraft:repeater',
  'minecraft:comparator',
  'minecraft:redstone_torch',
  'minecraft:redstone_wall_torch',
  'minecraft:torch',
  'minecraft:wall_torch',
  'minecraft:soul_torch',
  'minecraft:soul_wall_torch',
  'minecraft:lever',
  'minecraft:tripwire',
  'minecraft:tripwire_hook',
  'minecraft:ladder',
  'minecraft:vine',
  'minecraft:cobweb',
  'minecraft:snow',
  'minecraft:lantern',
  'minecraft:soul_lantern',
  'minecraft:turtle_egg',
  'minecraft:cake',
  'minecraft:scaffolding',
  'minecraft:dragon_egg',
  'minecraft:shulker_box',
  'minecraft:poppy',
  'minecraft:dandelion',
  'minecraft:cornflower',
  'minecraft:wither_rose',
  'minecraft:sweet_berry_bush',
]);

export function getPistonPushReaction(state: CanonicalBlockState): PushReaction {
  const n = state.name;
  if (isAirName(n)) return 'DESTROY';
  if ((n === 'minecraft:piston' || n === 'minecraft:sticky_piston') && state.properties.extended === 'true') {
    return 'BLOCK';
  }
  if (
    IMMOVABLE_EXACT.has(n) ||
    n.endsWith('_sign') ||
    n.endsWith('_wall_sign') ||
    n.endsWith('_hanging_sign') ||
    n.endsWith('_banner') ||
    n.endsWith('_wall_banner') ||
    n.endsWith('_skull') ||
    n.endsWith('_head')
  ) {
    return 'BLOCK';
  }
  if (n.endsWith('_glazed_terracotta')) return 'PUSH_ONLY';
  if (
    DESTROY_EXACT.has(n) ||
    n.endsWith('_shulker_box') ||
    n.endsWith('_door') ||
    n.endsWith('_bed') ||
    n.endsWith('_carpet') ||
    n.endsWith('_leaves') ||
    n.endsWith('_sapling') ||
    n.endsWith('_button') ||
    n.endsWith('_pressure_plate') ||
    n.endsWith('_tulip') ||
    n.endsWith('_flower')
  ) {
    return 'DESTROY';
  }
  return 'NORMAL';
}

export function isStickyBlock(name: string): boolean {
  return name === 'minecraft:slime_block' || name === 'minecraft:honey_block';
}

export function canBlocksStick(a: string, b: string): boolean {
  if (a === 'minecraft:slime_block' && b === 'minecraft:honey_block') return false;
  if (a === 'minecraft:honey_block' && b === 'minecraft:slime_block') return false;
  return isStickyBlock(a) || isStickyBlock(b);
}

export function getDroppedLootForDestroyedBlock(state: CanonicalBlockState): { item: string; count: number } | null {
  const n = state.name;
  if (isAirName(n) || n === 'minecraft:water' || n === 'minecraft:lava' || n === 'minecraft:bubble_column' || n === 'minecraft:fire' || n === 'minecraft:soul_fire') {
    return null;
  }
  if (n === 'minecraft:melon') return { item: 'minecraft:melon_slice', count: 5 };
  if (n === 'minecraft:sugar_cane') return { item: 'minecraft:sugar_cane', count: 1 };
  if (n === 'minecraft:bamboo') return { item: 'minecraft:bamboo', count: 1 };
  if (n === 'minecraft:cactus') return { item: 'minecraft:cactus', count: 1 };
  if (n === 'minecraft:kelp' || n === 'minecraft:kelp_plant') return { item: 'minecraft:kelp', count: 1 };
  if (n === 'minecraft:wheat') {
    return state.properties.age === '7'
      ? { item: 'minecraft:wheat', count: 1 }
      : { item: 'minecraft:wheat_seeds', count: 1 };
  }
  if (n === 'minecraft:carrots') return { item: 'minecraft:carrot', count: state.properties.age === '7' ? 3 : 1 };
  if (n === 'minecraft:potatoes') return { item: 'minecraft:potato', count: state.properties.age === '7' ? 3 : 1 };
  if (n === 'minecraft:beetroots') return { item: 'minecraft:beetroot', count: state.properties.age === '3' ? 1 : 0 };
  if (n === 'minecraft:redstone_wire') return { item: 'minecraft:redstone', count: 1 };
  if (n === 'minecraft:redstone_wall_torch') return { item: 'minecraft:redstone_torch', count: 1 };
  if (n === 'minecraft:wall_torch') return { item: 'minecraft:torch', count: 1 };
  return { item: n, count: 1 };
}

interface ScheduledTick {
  dueTick: number;
  idx: number;
  kind:
    | 'torch'
    | 'repeater'
    | 'comparator'
    | 'observer_on'
    | 'observer_off'
    | 'button_off'
    | 'lamp_off'
    | 'dispenser_fire'
    | 'dropper_fire'
    | 'crafter_fire'
    | 'piston_finish'
    | 'target_off'
    | 'detector_off';
  payload?: unknown;
}

interface ActivePistonAction {
  pistonIdx: number;
  pistonPos: Vec3;
  facing: Dir6;
  sticky: boolean;
  extending: boolean;
  finishTick: number;
  movedBlocks: Array<{ from: Vec3; to: Vec3; state: CanonicalBlockState }>;
}

export interface RedstoneContextCallbacks {
  markDirty: (x: number, y: number, z: number, geom?: boolean, light?: boolean) => void;
  notifyFluid: (x: number, y: number, z: number) => void;
  spawnDroppedItem: (pos: [number, number, number], vel: [number, number, number], id: string, count: number, customName?: string) => void;
  spawnEntityFromDispenser: (kind: string, pos: [number, number, number], vel: [number, number, number]) => void;
  spawnParticle: (p: Omit<SimParticle, 'id'>) => void;
  bonemealBlock: (x: number, y: number, z: number) => boolean;
  shearSheepAt: (x: number, y: number, z: number) => boolean;
  primeTntAt: (x: number, y: number, z: number) => void;
  addMovingPistonEntity: (from: Vec3, to: Vec3, dir: Dir6, state: CanonicalBlockState, extending: boolean, isHead: boolean, sticky: boolean) => void;
  clearMovingPistonsFor: (pistonPos: Vec3) => void;
}

export class RedstoneSimulator {
  private readonly grid: VoxelGrid;
  private readonly registry: BlockRegistry;
  private readonly containers: ContainerSimulator;

  /** Per-voxel strong power (0..15) and weak power (0..15) computed each tick */
  private readonly strongPower: Uint8Array;
  private readonly weakPower: Uint8Array;
  private readonly dustPower: Uint8Array;
  private readonly prevPowered = new Uint8Array(0); // lazy initialized in constructor

  private readonly scheduleQueue: ScheduledTick[] = [];
  private readonly scheduledKeys = new Set<string>();

  /** Torch burnout history: idx -> array of turn-off ticks within last 60gt */
  private readonly torchOffHistory = new Map<number, number[]>();
  private readonly torchBurnoutUntil = new Map<number, number>();

  /** Piston pulse start ticks to detect 1-2gt sticky-piston block spitting! */
  private readonly pistonExtendStartTick = new Map<number, number>();
  private readonly activePistons = new Map<number, ActivePistonAction>();

  /** Previous comparator output values (0..15) */
  private readonly comparatorOutputs = new Map<number, number>();

  /** Observer state snapshots of watched neighbor block strings */
  private readonly observerSnapshots = new Map<number, string>();

  /** Entity-triggered overrides (pressure plates, detector rails, tripwires) */
  private readonly pressurePlatePower = new Map<number, number>();
  private readonly detectorRailActive = new Map<number, { cartEntity?: SimEntity }>();

  /** Target block pulse timers */
  private readonly targetPower = new Map<number, number>();

  /** Powered rail / activator rail 8-block propagation power map */
  private readonly railPoweredSet = new Set<number>();

  /** Previous tick rising-edge tracking for copper bulbs, dispensers, droppers, crafters, doors */
  private readonly prevMechanismPowered: Uint8Array;

  constructor(grid: VoxelGrid, registry: BlockRegistry, containers: ContainerSimulator) {
    this.grid = grid;
    this.registry = registry;
    this.containers = containers;
    const total = grid.volume;
    this.strongPower = new Uint8Array(total);
    this.weakPower = new Uint8Array(total);
    this.dustPower = new Uint8Array(total);
    this.prevPowered = new Uint8Array(total);
    this.prevMechanismPowered = new Uint8Array(total);

    this.initSnapshots();
    this.recomputePowerNetwork(0);
  }

  private initSnapshots(): void {
    this.grid.forEachNonAir((x, y, z, st, idx) => {
      if (st.name === 'minecraft:observer') {
        const f = (st.properties.facing ?? 'north') as Dir6;
        const [dx, dy, dz] = dirOffset(f);
        this.observerSnapshots.set(idx, this.serializeBlockAt(x + dx, y + dy, z + dz));
      } else if (st.name === 'minecraft:comparator') {
        if (st.properties.powered === 'true') {
          this.comparatorOutputs.set(idx, 15);
        }
      }
    });
  }

  private serializeBlockAt(x: number, y: number, z: number): string {
    if (!this.grid.inBounds(x, y, z)) return 'OOB';
    const st = this.grid.get(x, y, z);
    const props = Object.entries(st.properties)
      .map(([k, v]) => `${k}=${v}`)
      .join(',');
    return `${st.name}[${props}]`;
  }

  private schedule(tick: number, idx: number, kind: ScheduledTick['kind'], payload?: unknown): void {
    const key = `${tick}:${idx}:${kind}`;
    if (this.scheduledKeys.has(key)) return;
    this.scheduledKeys.add(key);
    this.scheduleQueue.push({ dueTick: tick, idx, kind, payload });
  }

  getStrongPower(x: number, y: number, z: number): number {
    if (!this.grid.inBounds(x, y, z)) return 0;
    return this.strongPower[this.grid.index(x, y, z)];
  }

  getWeakPower(x: number, y: number, z: number): number {
    if (!this.grid.inBounds(x, y, z)) return 0;
    return this.weakPower[this.grid.index(x, y, z)];
  }

  getRedstonePowerAt(x: number, y: number, z: number): number {
    if (!this.grid.inBounds(x, y, z)) return 0;
    const idx = this.grid.index(x, y, z);
    return Math.max(this.strongPower[idx], this.weakPower[idx], this.dustPower[idx]);
  }

  /**
   * True if a mechanism (hopper, lamp, door, bulb, piston without QC) at (x, y, z) receives redstone power!
   */
  isMechanismPowered(x: number, y: number, z: number): boolean {
    if (!this.grid.inBounds(x, y, z)) return false;
    const idx = this.grid.index(x, y, z);
    if (this.strongPower[idx] > 0 || this.weakPower[idx] > 0) return true;

    // Check all 6 adjacent blocks for direct emitters or powered conductors
    for (const dir of DIRS_6) {
      const [dx, dy, dz] = dirOffset(dir);
      const nx = x + dx;
      const ny = y + dy;
      const nz = z + dz;
      if (!this.grid.inBounds(nx, ny, nz)) continue;
      if (this.getPowerDeliveredFromTo(nx, ny, nz, x, y, z, dir) > 0) return true;
    }
    return false;
  }

  /**
   * Quasi-Connectivity (Java Edition): Pistons, Sticky Pistons, Dispensers, Droppers
   * are powered if (x, y, z) OR (x, y+1, z) is powered!
   */
  isQcPowered(x: number, y: number, z: number): boolean {
    if (this.isMechanismPowered(x, y, z)) return true;
    if (this.grid.inBounds(x, y + 1, z) && this.isMechanismPowered(x, y + 1, z)) return true;
    return false;
  }

  /**
   * How much power block at (sx, sy, sz) emits into adjacent target (tx, ty, tz)
   * where `dirToSource` is the direction from target -> source (so source -> target is opposite).
   */
  private getPowerDeliveredFromTo(
    sx: number,
    sy: number,
    sz: number,
    _tx: number,
    _ty: number,
    _tz: number,
    dirToSource: Dir6
  ): number {
    const src = this.grid.get(sx, sy, sz);
    const n = src.name;
    const idx = this.grid.index(sx, sy, sz);
    const dirFromSource = oppositeDir6(dirToSource);

    if (n === 'minecraft:redstone_block') return 15;

    if (n === 'minecraft:redstone_torch') {
      if (src.properties.lit === 'false') return 0;
      // Standing torch does NOT power the block below it
      return dirFromSource === 'down' ? 0 : 15;
    }
    if (n === 'minecraft:redstone_wall_torch') {
      if (src.properties.lit === 'false') return 0;
      // Wall torch does NOT power its attached wall block (opposite of facing)
      const attachedDir = oppositeDir((src.properties.facing ?? 'north') as HorizontalDir);
      return dirFromSource === attachedDir ? 0 : 15;
    }

    if (n === 'minecraft:repeater') {
      if (src.properties.powered !== 'true') return 0;
      // Repeater outputs toward opposite(facing)
      const outDir = oppositeDir((src.properties.facing ?? 'north') as HorizontalDir);
      return dirFromSource === outDir ? 15 : 0;
    }

    if (n === 'minecraft:comparator') {
      const out = this.comparatorOutputs.get(idx) ?? (src.properties.powered === 'true' ? 15 : 0);
      if (out <= 0) return 0;
      const outDir = oppositeDir((src.properties.facing ?? 'north') as HorizontalDir);
      return dirFromSource === outDir ? out : 0;
    }

    if (n === 'minecraft:observer') {
      if (src.properties.powered !== 'true') return 0;
      const outDir = oppositeDir6((src.properties.facing ?? 'north') as Dir6);
      return dirFromSource === outDir ? 15 : 0;
    }

    if (n === 'minecraft:lever' || n.endsWith('_button')) {
      return src.properties.powered === 'true' ? 15 : 0;
    }

    if (n.endsWith('_pressure_plate')) {
      const pp = this.pressurePlatePower.get(idx) ?? (src.properties.powered === 'true' ? 15 : 0);
      return pp;
    }

    if (n === 'minecraft:detector_rail') {
      return src.properties.powered === 'true' ? 15 : 0;
    }

    if (n === 'minecraft:tripwire_hook') {
      return src.properties.powered === 'true' ? 15 : 0;
    }

    if (n === 'minecraft:daylight_detector') {
      return parseInt(src.properties.power ?? '0', 10) || 0;
    }

    if (n === 'minecraft:target') {
      return this.targetPower.get(idx) ?? (parseInt(src.properties.power ?? '0', 10) || 0);
    }

    if (n === 'minecraft:redstone_wire') {
      const p = this.dustPower[idx];
      if (p <= 0) return 0;
      if (dirFromSource === 'down') return p;
      if (dirFromSource === 'up') return 0;
      // Horizontal: only powers target if wire points toward dirFromSource (side or up)!
      const conn = src.properties[dirFromSource];
      return conn === 'side' || conn === 'up' ? p : 0;
    }

    // Strongly or weakly powered redstone conductor powers adjacent mechanisms/diodes/torches!
    if (isRedstoneConductor(src)) {
      const s = this.strongPower[idx];
      const w = this.weakPower[idx];
      return Math.max(s, w);
    }

    return 0;
  }

  /**
   * Computes exact Mojang comparator rear analog/redstone input signal (0..15).
   */
  private computeComparatorRearInput(x: number, y: number, z: number, facing: HorizontalDir): number {
    const [dx, , dz] = dirOffset(facing);
    const rx = x + dx;
    const ry = y;
    const rz = z + dz;
    if (!this.grid.inBounds(rx, ry, rz)) return 0;

    const rear = this.grid.get(rx, ry, rz);
    const rearIdx = this.grid.index(rx, ry, rz);

    // 1. Direct container or special analog block
    if (isContainerBlock(rear.name)) {
      return this.containers.getComparatorSignal(rx, ry, rz);
    }
    if (rear.name === 'minecraft:detector_rail') {
      const det = this.detectorRailActive.get(rearIdx);
      if (det?.cartEntity?.minecart) {
        const mc = det.cartEntity.minecart;
        if (mc.variant === 'hopper_minecart' || mc.variant === 'chest_minecart') {
          const maxSlots = mc.variant === 'chest_minecart' ? 27 : 5;
          let sum = 0;
          let any = false;
          for (const it of mc.items) {
            if (it.count > 0) {
              any = true;
              sum += Math.min(it.count, 64) / 64;
            }
          }
          return any ? Math.max(1, Math.min(15, Math.floor(1 + (sum / maxSlots) * 14))) : 0;
        }
      }
      return 0;
    }
    const te = this.grid.getTileEntity(rx, ry, rz);
    const directAnalog = getAnalogBlockOutput(rear, te?.items, te?.disabledSlots, te?.lecternPage, te?.outputSignal);
    if (directAnalog > 0 || rear.name === 'minecraft:crafter' || rear.name === 'minecraft:composter' || rear.name.includes('copper_bulb')) {
      return directAnalog;
    }

    // 2. Direct redstone signal at rear
    const directSignal = this.getPowerDeliveredFromTo(rx, ry, rz, x, y, z, facing);
    if (directSignal >= 15) return 15;

    // 3. Read-THROUGH-opaque-conductor rule! (Java Edition: if rear is a conductor with direct signal < 15, read behind it!)
    if (isRedstoneConductor(rear)) {
      const bx = rx + dx;
      const bz = rz + dz;
      if (this.grid.inBounds(bx, ry, bz)) {
        const behind = this.grid.get(bx, ry, bz);
        if (isContainerBlock(behind.name)) {
          const sig = this.containers.getComparatorSignal(bx, ry, bz);
          if (sig > 0) return sig;
        }
        const bTe = this.grid.getTileEntity(bx, ry, bz);
        const behindAnalog = getAnalogBlockOutput(behind, bTe?.items, bTe?.disabledSlots, bTe?.lecternPage, bTe?.outputSignal);
        if (behindAnalog > 0) return behindAnalog;
      }
    }

    return directSignal;
  }

  private computeComparatorSideInput(x: number, y: number, z: number, facing: HorizontalDir): number {
    const leftDir = rotateHorizontalDir(facing, 3);
    const rightDir = rotateHorizontalDir(facing, 1);
    let maxSide = 0;

    for (const sDir of [leftDir, rightDir]) {
      const [dx, , dz] = dirOffset(sDir);
      const sx = x + dx;
      const sz = z + dz;
      if (!this.grid.inBounds(sx, y, sz)) continue;
      const nb = this.grid.get(sx, y, sz);
      const idx = this.grid.index(sx, y, sz);
      let sig = 0;
      if (nb.name === 'minecraft:redstone_wire') {
        sig = this.dustPower[idx];
      } else if (nb.name === 'minecraft:redstone_block') {
        sig = 15;
      } else if (nb.name === 'minecraft:repeater' && nb.properties.powered === 'true') {
        const outDir = oppositeDir((nb.properties.facing ?? 'north') as HorizontalDir);
        if (outDir === oppositeDir(sDir)) sig = 15;
      } else if (nb.name === 'minecraft:comparator') {
        const outDir = oppositeDir((nb.properties.facing ?? 'north') as HorizontalDir);
        if (outDir === oppositeDir(sDir)) sig = this.comparatorOutputs.get(idx) ?? 0;
      }
      if (sig > maxSide) maxSide = sig;
    }
    return maxSide;
  }

  private isRepeaterLocked(x: number, y: number, z: number, facing: HorizontalDir): boolean {
    const leftDir = rotateHorizontalDir(facing, 3);
    const rightDir = rotateHorizontalDir(facing, 1);
    for (const sDir of [leftDir, rightDir]) {
      const [dx, , dz] = dirOffset(sDir);
      const sx = x + dx;
      const sz = z + dz;
      if (!this.grid.inBounds(sx, y, sz)) continue;
      const nb = this.grid.get(sx, y, sz);
      if (nb.name === 'minecraft:repeater' && nb.properties.powered === 'true') {
        const outDir = oppositeDir((nb.properties.facing ?? 'north') as HorizontalDir);
        if (outDir === oppositeDir(sDir)) return true;
      } else if (nb.name === 'minecraft:comparator' && nb.properties.powered === 'true') {
        const outDir = oppositeDir((nb.properties.facing ?? 'north') as HorizontalDir);
        if (outDir === oppositeDir(sDir)) return true;
      }
    }
    return false;
  }

  /**
   * Recomputes instantaneous strong power, dust BFS (0..15 with transparent upward-only diode!),
   * weak power, and powered/activator rail 8-block chains!
   */
  recomputePowerNetwork(
    dayTime: number,
    markDirty?: (x: number, y: number, z: number, geom?: boolean, light?: boolean) => void
  ): void {
    this.strongPower.fill(0);
    this.weakPower.fill(0);
    this.dustPower.fill(0);
    this.railPoweredSet.clear();

    const dustQueue: number[] = [];
    const wireCoords: Array<{ x: number; y: number; z: number; idx: number }> = [];
    const railSeeds: Array<{ x: number; y: number; z: number; idx: number; kind: string }> = [];

    const setStrong = (x: number, y: number, z: number, val: number) => {
      if (!this.grid.inBounds(x, y, z) || val <= 0) return;
      if (!isRedstoneConductor(this.grid.get(x, y, z))) return;
      const idx = this.grid.index(x, y, z);
      if (val > this.strongPower[idx]) this.strongPower[idx] = val;
    };

    const setWeak = (x: number, y: number, z: number, val: number) => {
      if (!this.grid.inBounds(x, y, z) || val <= 0) return;
      if (!isRedstoneConductor(this.grid.get(x, y, z))) return;
      const idx = this.grid.index(x, y, z);
      if (val > this.weakPower[idx]) this.weakPower[idx] = val;
    };

    // Pass 1: Collect all static emitters -> strongPower into conductors
    const daylightPower = Math.max(0, Math.min(15, Math.round(Math.sin(((dayTime % 24000) / 12000) * Math.PI) * 15)));

    this.grid.forEachNonAir((x, y, z, st, idx) => {
      const n = st.name;
      if (n === 'minecraft:redstone_wire') {
        wireCoords.push({ x, y, z, idx });
        return;
      }

      if (n === 'minecraft:redstone_torch' && st.properties.lit !== 'false') {
        // Strongly powers conductor directly above
        setStrong(x, y + 1, z, 15);
      } else if (n === 'minecraft:redstone_wall_torch' && st.properties.lit !== 'false') {
        setStrong(x, y + 1, z, 15);
      } else if (n === 'minecraft:repeater' && st.properties.powered === 'true') {
        const outDir = oppositeDir((st.properties.facing ?? 'north') as HorizontalDir);
        const [dx, , dz] = dirOffset(outDir);
        setStrong(x + dx, y, z + dz, 15);
      } else if (n === 'minecraft:comparator') {
        const out = this.comparatorOutputs.get(idx) ?? (st.properties.powered === 'true' ? 15 : 0);
        if (out > 0) {
          const outDir = oppositeDir((st.properties.facing ?? 'north') as HorizontalDir);
          const [dx, , dz] = dirOffset(outDir);
          setStrong(x + dx, y, z + dz, out);
        }
      } else if (n === 'minecraft:observer' && st.properties.powered === 'true') {
        const outDir = oppositeDir6((st.properties.facing ?? 'north') as Dir6);
        const [dx, dy, dz] = dirOffset(outDir);
        setStrong(x + dx, y + dy, z + dz, 15);
      } else if ((n === 'minecraft:lever' || n.endsWith('_button')) && st.properties.powered === 'true') {
        const face = st.properties.face ?? 'wall';
        if (face === 'floor') setStrong(x, y - 1, z, 15);
        else if (face === 'ceiling') setStrong(x, y + 1, z, 15);
        else {
          const att = oppositeDir((st.properties.facing ?? 'north') as HorizontalDir);
          const [dx, , dz] = dirOffset(att);
          setStrong(x + dx, y, z + dz, 15);
        }
      } else if (n.endsWith('_pressure_plate')) {
        const p = this.pressurePlatePower.get(idx) ?? (st.properties.powered === 'true' ? 15 : 0);
        if (p > 0) setStrong(x, y - 1, z, p);
      } else if (n === 'minecraft:detector_rail' && st.properties.powered === 'true') {
        setStrong(x, y - 1, z, 15);
      } else if (n === 'minecraft:tripwire_hook' && st.properties.powered === 'true') {
        const att = oppositeDir((st.properties.facing ?? 'north') as HorizontalDir);
        const [dx, , dz] = dirOffset(att);
        setStrong(x + dx, y, z + dz, 15);
      } else if (n === 'minecraft:daylight_detector') {
        const inv = st.properties.inverted === 'true';
        const p = inv ? 15 - daylightPower : daylightPower;
        if (st.properties.power !== String(p)) {
          this.grid.set(x, y, z, { name: n, properties: { ...st.properties, power: String(p) } });
          markDirty?.(x, y, z, false, false);
        }
      }
    });

    // Pass 2: Seed all redstone_wire blocks from adjacent emitters & strongly-powered conductors
    for (let i = 0; i < wireCoords.length; i++) {
      const { x, y, z, idx } = wireCoords[i];
      let seedPow = 0;
      for (const dir of DIRS_6) {
        const [dx, dy, dz] = dirOffset(dir);
        const nx = x + dx;
        const ny = y + dy;
        const nz = z + dz;
        if (!this.grid.inBounds(nx, ny, nz)) continue;
        const nb = this.grid.get(nx, ny, nz);
        if (nb.name === 'minecraft:redstone_wire') continue;
        const nIdx = this.grid.index(nx, ny, nz);

        let p = 0;
        if (isRedstoneConductor(nb)) {
          // ONLY strongly powered conductors power dust! (Weakly powered conductors NEVER power dust!)
          p = this.strongPower[nIdx];
        } else {
          p = this.getPowerDeliveredFromTo(nx, ny, nz, x, y, z, dir);
        }
        if (p > seedPow) seedPow = p;
      }
      if (seedPow > 0) {
        this.dustPower[idx] = seedPow;
        dustQueue.push(idx);
      }
    }

    // Pass 3: BFS propagate redstone dust signal (0..15) with Java transparent-block upward-only diode rule!
    let head = 0;
    while (head < dustQueue.length) {
      const curIdx = dustQueue[head++];
      const curPow = this.dustPower[curIdx];
      if (curPow <= 1) continue;
      const nextPow = curPow - 1;
      const [x, y, z] = this.grid.coordsFromIndex(curIdx);

      const curAboveCuts = this.grid.inBounds(x, y + 1, z) && isRedstoneConductor(this.grid.get(x, y + 1, z));
      const curBelowConductor = y > 0 && isRedstoneConductor(this.grid.get(x, y - 1, z));

      for (const dir of HORIZONTAL_DIRS) {
        const [dx, , dz] = dirOffset(dir);
        const nx = x + dx;
        const nz = z + dz;
        if (!this.grid.inBounds(nx, y, nz)) continue;

        const side = this.grid.get(nx, y, nz);

        // Same level
        if (side.name === 'minecraft:redstone_wire') {
          const nIdx = this.grid.index(nx, y, nz);
          if (nextPow > this.dustPower[nIdx]) {
            this.dustPower[nIdx] = nextPow;
            dustQueue.push(nIdx);
          }
        }

        // Step UP: allowed if (x, y+1, z) is NOT a conductor and (nx, y, nz) has sturdy top (including glass/glowstone/top-slab!)
        if (!curAboveCuts && hasSturdyTopForDust(side) && this.grid.inBounds(nx, y + 1, nz)) {
          if (this.grid.getName(nx, y + 1, nz) === 'minecraft:redstone_wire') {
            const upIdx = this.grid.index(nx, y + 1, nz);
            if (nextPow > this.dustPower[upIdx]) {
              this.dustPower[upIdx] = nextPow;
              dustQueue.push(upIdx);
            }
          }
        }

        // Step DOWN: allowed ONLY if side is NOT a conductor AND current wire sits on a redstone CONDUCTOR!
        // (Transparent-block upward-only diode rule: dust on glass/glowstone/top-slab NEVER powers dust below!)
        if (curBelowConductor && !isRedstoneConductor(side) && y > 0) {
          if (this.grid.getName(nx, y - 1, nz) === 'minecraft:redstone_wire') {
            const dnIdx = this.grid.index(nx, y - 1, nz);
            if (nextPow > this.dustPower[dnIdx]) {
              this.dustPower[dnIdx] = nextPow;
              dustQueue.push(dnIdx);
            }
          }
        }
      }
    }

    // Pass 4: Update wire `power` blockstates & emit weak power from dust into conductors
    for (let i = 0; i < wireCoords.length; i++) {
      const { x, y, z, idx } = wireCoords[i];
      const p = this.dustPower[idx];
      const st = this.grid.get(x, y, z);
      const pStr = String(p);
      if (st.properties.power !== pStr) {
        this.grid.set(x, y, z, {
          name: 'minecraft:redstone_wire',
          properties: { ...st.properties, power: pStr },
        });
        markDirty?.(x, y, z, false, false);
      }

      if (p > 0) {
        // Weakly powers block directly below
        setWeak(x, y - 1, z, p);
        // Weakly powers horizontal conductors that this wire points into (`side` or `up`)
        for (const dir of HORIZONTAL_DIRS) {
          const conn = st.properties[dir];
          if (conn === 'side' || conn === 'up') {
            const [dx, , dz] = dirOffset(dir);
            setWeak(x + dx, y, z + dz, p);
          }
        }
      }
    }

    // Pass 5: Propagate Powered Rail & Activator Rail power (up to 8 rails along connected track!)
    this.grid.forEachNonAir((x, y, z, st, idx) => {
      if (st.name === 'minecraft:powered_rail' || st.name === 'minecraft:activator_rail') {
        if (this.isMechanismPowered(x, y, z)) {
          railSeeds.push({ x, y, z, idx, kind: st.name });
        }
      }
    });

    for (const seed of railSeeds) {
      // BFS along matching rail type up to distance 8
      const q: Array<[number, number, number, number]> = [[seed.x, seed.y, seed.z, 0]];
      const seen = new Set<number>([seed.idx]);
      while (q.length > 0) {
        const [rx, ry, rz, dist] = q.shift()!;
        const rIdx = this.grid.index(rx, ry, rz);
        this.railPoweredSet.add(rIdx);
        if (dist >= 8) continue;
        const rSt = this.grid.get(rx, ry, rz);
        const shape = rSt.properties.shape ?? 'north_south';
        const stepDirs: Array<[number, number, number]> =
          shape === 'east_west' || shape === 'ascending_east' || shape === 'ascending_west'
            ? [
                [1, 0, 0],
                [-1, 0, 0],
                [1, 1, 0],
                [-1, 1, 0],
                [1, -1, 0],
                [-1, -1, 0],
              ]
            : [
                [0, 0, 1],
                [0, 0, -1],
                [0, 1, 1],
                [0, 1, -1],
                [0, -1, 1],
                [0, -1, -1],
              ];
        for (const [dx, dy, dz] of stepDirs) {
          const nx = rx + dx;
          const ny = ry + dy;
          const nz = rz + dz;
          if (!this.grid.inBounds(nx, ny, nz)) continue;
          const nIdx = this.grid.index(nx, ny, nz);
          if (seen.has(nIdx)) continue;
          if (this.grid.getName(nx, ny, nz) !== seed.kind) continue;
          seen.add(nIdx);
          q.push([nx, ny, nz, dist + 1]);
        }
      }
    }
  }

  /**
   * Resolves a piston push or pull block tree (up to 12 movable blocks, exact slime/honey/glazed/DESTROY rules!).
   */
  private resolvePistonMoves(
    pistonPos: Vec3,
    facing: Dir6,
    extending: boolean,
    sticky: boolean
  ): { ok: boolean; toMove: Vec3[]; toDestroy: Vec3[] } {
    const [px, py, pz] = pistonPos;
    const [fdx, fdy, fdz] = dirOffset(facing);
    const moveDir: Dir6 = extending ? facing : oppositeDir6(facing);
    const [mdx, mdy, mdz] = dirOffset(moveDir);

    const startPos: Vec3 = extending
      ? [px + fdx, py + fdy, pz + fdz]
      : [px + fdx * 2, py + fdy * 2, pz + fdz * 2];

    if (!extending && !sticky) {
      return { ok: true, toMove: [], toDestroy: [] };
    }
    if (!this.grid.inBounds(startPos[0], startPos[1], startPos[2])) {
      return { ok: !extending, toMove: [], toDestroy: [] };
    }

    const startState = this.grid.get(startPos[0], startPos[1], startPos[2]);
    if (isAirName(startState.name)) return { ok: true, toMove: [], toDestroy: [] };

    const startReact = getPistonPushReaction(startState);
    if (!extending) {
      // Retracting sticky piston: if pulled block is BLOCK, PUSH_ONLY, or DESTROY, retract head empty!
      if (startReact !== 'NORMAL') return { ok: true, toMove: [], toDestroy: [] };
    } else {
      if (startReact === 'BLOCK') return { ok: false, toMove: [], toDestroy: [] };
      if (startReact === 'DESTROY') return { ok: true, toMove: [], toDestroy: [startPos] };
    }

    const toMove: Vec3[] = [];
    const toDestroy: Vec3[] = [];
    const moveSet = new Set<number>();
    const pistonIdx = this.grid.index(px, py, pz);
    const headIdx = !extending && this.grid.inBounds(px + fdx, py + fdy, pz + fdz)
      ? this.grid.index(px + fdx, py + fdy, pz + fdz)
      : -1;

    const addBlockLine = (origin: Vec3): boolean => {
      const [ox, oy, oz] = origin;
      if (!this.grid.inBounds(ox, oy, oz)) return false;
      const oIdx = this.grid.index(ox, oy, oz);
      if (oIdx === pistonIdx || oIdx === headIdx) return true;
      if (moveSet.has(oIdx)) return true;

      const oState = this.grid.get(ox, oy, oz);
      if (isAirName(oState.name)) return true;
      const oReact = getPistonPushReaction(oState);
      if (oReact === 'BLOCK') return false;
      if (oReact === 'DESTROY') {
        toDestroy.push(origin);
        return true;
      }
      if (!extending && oReact === 'PUSH_ONLY') return true;

      // Walk forward along moveDir to collect contiguous line + verify space
      const line: Vec3[] = [origin];
      let cx = ox;
      let cy = oy;
      let cz = oz;

      // Also pull backward along -moveDir if sticky blocks are chained behind origin
      let bx = ox - mdx;
      let by = oy - mdy;
      let bz = oz - mdz;
      while (this.grid.inBounds(bx, by, bz)) {
        const prevState = this.grid.get(bx + mdx, by + mdy, bz + mdz);
        if (!isStickyBlock(prevState.name)) break;
        const bIdx = this.grid.index(bx, by, bz);
        if (bIdx === pistonIdx || bIdx === headIdx || moveSet.has(bIdx)) break;
        const bState = this.grid.get(bx, by, bz);
        if (isAirName(bState.name)) break;
        if (!canBlocksStick(prevState.name, bState.name)) break;
        if (getPistonPushReaction(bState) !== 'NORMAL') break;
        line.unshift([bx, by, bz]);
        if (toMove.length + line.length > 12) return false;
        bx -= mdx;
        by -= mdy;
        bz -= mdz;
      }

      // Now push forward along +moveDir
      while (true) {
        cx += mdx;
        cy += mdy;
        cz += mdz;
        if (!this.grid.inBounds(cx, cy, cz)) return false;
        const nIdx = this.grid.index(cx, cy, cz);
        if (nIdx === pistonIdx) return false;
        if (nIdx === headIdx) break; // retracting into piston head's vacated space!
        if (moveSet.has(nIdx)) break;
        const nState = this.grid.get(cx, cy, cz);
        if (isAirName(nState.name)) break;
        const nReact = getPistonPushReaction(nState);
        if (nReact === 'BLOCK') return false;
        if (nReact === 'DESTROY') {
          toDestroy.push([cx, cy, cz]);
          break;
        }
        line.push([cx, cy, cz]);
        if (toMove.length + line.length > 12) return false;
      }

      for (const pos of line) {
        const idx = this.grid.index(pos[0], pos[1], pos[2]);
        if (!moveSet.has(idx)) {
          moveSet.add(idx);
          toMove.push(pos);
        }
      }
      if (toMove.length > 12) return false;

      // Expand sticky branches perpendicular/adjacent to slime_block / honey_block
      for (const pos of line) {
        const st = this.grid.get(pos[0], pos[1], pos[2]);
        if (!isStickyBlock(st.name)) continue;
        for (const d of DIRS_6) {
          const [ddx, ddy, ddz] = dirOffset(d);
          const nx = pos[0] + ddx;
          const ny = pos[1] + ddy;
          const nz = pos[2] + ddz;
          if (!this.grid.inBounds(nx, ny, nz)) continue;
          const nIdx = this.grid.index(nx, ny, nz);
          if (nIdx === pistonIdx || nIdx === headIdx || moveSet.has(nIdx)) continue;
          const nb = this.grid.get(nx, ny, nz);
          if (isAirName(nb.name)) continue;
          if (!canBlocksStick(st.name, nb.name)) continue;
          const nbReact = getPistonPushReaction(nb);
          // Slime/honey slides cleanly past immovable BLOCK or PUSH_ONLY neighbors without aborting!
          if (nbReact !== 'NORMAL') continue;
          if (!addBlockLine([nx, ny, nz])) return false;
        }
      }

      return true;
    };

    const ok = addBlockLine(startPos);
    if (!ok || toMove.length > 12) {
      return { ok: false, toMove: [], toDestroy: [] };
    }

    // Order moves furthest-along-moveDir first so writes never overwrite unmoved blocks
    toMove.sort((a, b) => {
      const da = a[0] * mdx + a[1] * mdy + a[2] * mdz;
      const db = b[0] * mdx + b[1] * mdy + b[2] * mdz;
      return db - da;
    });

    return { ok: true, toMove, toDestroy };
  }

  private startPistonAction(
    tick: number,
    pistonPos: Vec3,
    facing: Dir6,
    sticky: boolean,
    extending: boolean,
    spitBlock: boolean,
    cb: RedstoneContextCallbacks
  ): boolean {
    const [px, py, pz] = pistonPos;
    const pIdx = this.grid.index(px, py, pz);
    if (this.activePistons.has(pIdx)) return false;

    const [fdx, fdy, fdz] = dirOffset(facing);
    const hx = px + fdx;
    const hy = py + fdy;
    const hz = pz + fdz;
    if (!this.grid.inBounds(hx, hy, hz)) return false;

    const effectiveSticky = sticky && !spitBlock;
    const plan = this.resolvePistonMoves(pistonPos, facing, extending, effectiveSticky);
    if (!plan.ok) return false;

    const moveDir: Dir6 = extending ? facing : oppositeDir6(facing);
    const [mdx, mdy, mdz] = dirOffset(moveDir);

    // Destroy push-reaction DESTROY blocks and drop their survival loot!
    for (const dp of plan.toDestroy) {
      const dSt = this.grid.get(dp[0], dp[1], dp[2]);
      const drop = getDroppedLootForDestroyedBlock(dSt);
      if (drop && drop.count > 0) {
        cb.spawnDroppedItem(
          [dp[0] + 0.5, dp[1] + 0.5, dp[2] + 0.5],
          [mdx * 0.12, 0.14, mdz * 0.12],
          drop.item,
          drop.count
        );
      }
      this.grid.set(dp[0], dp[1], dp[2], { name: 'minecraft:air', properties: {} });
      cb.markDirty(dp[0], dp[1], dp[2], true, false);
      cb.notifyFluid(dp[0], dp[1], dp[2]);
    }

    // Snapshot & clear moving blocks into animated moving_piston entities
    const movedBlocks: Array<{ from: Vec3; to: Vec3; state: CanonicalBlockState }> = [];
    for (const pos of plan.toMove) {
      const st = this.grid.get(pos[0], pos[1], pos[2]);
      const to: Vec3 = [pos[0] + mdx, pos[1] + mdy, pos[2] + mdz];
      movedBlocks.push({ from: pos, to, state: st });
    }
    for (const m of movedBlocks) {
      this.grid.set(m.from[0], m.from[1], m.from[2], { name: 'minecraft:air', properties: {} });
      cb.markDirty(m.from[0], m.from[1], m.from[2], true, true);
      cb.addMovingPistonEntity(m.from, m.to, moveDir, m.state, extending, false, sticky);
    }

    // Update piston base & head immediately
    const baseName = sticky ? 'minecraft:sticky_piston' : 'minecraft:piston';
    if (extending) {
      this.grid.set(px, py, pz, {
        name: baseName,
        properties: { extended: 'true', facing },
      });
      this.grid.set(hx, hy, hz, {
        name: 'minecraft:moving_piston',
        properties: { facing, type: sticky ? 'sticky' : 'normal' },
      });
      cb.addMovingPistonEntity(
        [px, py, pz],
        [hx, hy, hz],
        facing,
        {
          name: 'minecraft:piston_head',
          properties: { facing, short: 'false', type: sticky ? 'sticky' : 'normal' },
        },
        true,
        true,
        sticky
      );
      this.pistonExtendStartTick.set(pIdx, tick);
    } else {
      // Retracting: clear head block & animate retraction
      if (this.grid.getName(hx, hy, hz) === 'minecraft:piston_head') {
        this.grid.set(hx, hy, hz, { name: 'minecraft:air', properties: {} });
        cb.markDirty(hx, hy, hz, true, true);
      }
      cb.addMovingPistonEntity(
        [hx, hy, hz],
        [px, py, pz],
        oppositeDir6(facing),
        {
          name: 'minecraft:piston_head',
          properties: { facing, short: 'true', type: sticky ? 'sticky' : 'normal' },
        },
        false,
        true,
        sticky
      );
      this.grid.set(px, py, pz, {
        name: baseName,
        properties: { extended: 'false', facing },
      });
    }
    cb.markDirty(px, py, pz, true, true);
    cb.markDirty(hx, hy, hz, true, true);

    const finishTick = tick + 2; // 2gt smooth animation!
    this.activePistons.set(pIdx, {
      pistonIdx: pIdx,
      pistonPos,
      facing,
      sticky,
      extending,
      finishTick,
      movedBlocks,
    });
    this.schedule(finishTick, pIdx, 'piston_finish');
    return true;
  }

  private finishPistonAction(tick: number, pIdx: number, cb: RedstoneContextCallbacks): void {
    const act = this.activePistons.get(pIdx);
    if (!act) return;
    this.activePistons.delete(pIdx);
    cb.clearMovingPistonsFor(act.pistonPos);

    const [px, py, pz] = act.pistonPos;
    const [fdx, fdy, fdz] = dirOffset(act.facing);
    const hx = px + fdx;
    const hy = py + fdy;
    const hz = pz + fdz;

    // Place final piston head if extending
    if (act.extending && this.grid.inBounds(hx, hy, hz)) {
      this.grid.set(hx, hy, hz, {
        name: 'minecraft:piston_head',
        properties: { facing: act.facing, short: 'false', type: act.sticky ? 'sticky' : 'normal' },
      });
      cb.markDirty(hx, hy, hz, true, true);
      cb.notifyFluid(hx, hy, hz);
    }

    // Place arrived moved blocks!
    for (const m of act.movedBlocks) {
      const [tx, ty, tz] = m.to;
      if (!this.grid.inBounds(tx, ty, tz)) continue;
      this.grid.set(tx, ty, tz, m.state);
      cb.markDirty(tx, ty, tz, true, true);
      cb.notifyFluid(tx, ty, tz);
      resolveAutoStateAtCoord(this.grid, tx, ty, tz, this.registry);

      // Moving-observer rule (Java Edition): an observer moved by a piston pulses 2gt after arrival!
      if (m.state.name === 'minecraft:observer') {
        const oIdx = this.grid.index(tx, ty, tz);
        const f = (m.state.properties.facing ?? 'north') as Dir6;
        const [odx, ody, odz] = dirOffset(f);
        this.observerSnapshots.set(oIdx, this.serializeBlockAt(tx + odx, ty + ody, tz + odz));
        this.schedule(tick + 2, oIdx, 'observer_on');
      }
    }
  }

  /**
   * Fires a Dispenser or Dropper at (x, y, z) using Mojang Java 1.21.4 semantics!
   */
  private fireDispenserOrDropper(
    tick: number,
    x: number,
    y: number,
    z: number,
    isDispenser: boolean,
    cb: RedstoneContextCallbacks
  ): void {
    const st = this.grid.get(x, y, z);
    const te = this.grid.getTileEntity(x, y, z);
    if (!te?.items || te.items.length === 0) return;

    const nonEmpty = te.items.filter((it) => it.count > 0);
    if (nonEmpty.length === 0) return;
    // Deterministic-friendly pseudo-random slot selection
    const chosen = nonEmpty[(tick + x * 7 + y * 13 + z * 19) % nonEmpty.length];

    const facing = (st.properties.facing ?? 'north') as Dir6;
    const [dx, dy, dz] = dirOffset(facing);
    const tx = x + dx;
    const ty = y + dy;
    const tz = z + dz;
    const itemId = chosen.id.startsWith('minecraft:') ? chosen.id : `minecraft:${chosen.id}`;

    if (!isDispenser) {
      // DROPPER: insert into container in front (no eject if full!), else eject item entity
      if (this.grid.inBounds(tx, ty, tz) && isContainerBlock(this.grid.getName(tx, ty, tz))) {
        const added = this.containers.insertIntoBlock(tx, ty, tz, itemId, 1, chosen.customName, facing, tick, true);
        if (added > 0) {
          chosen.count--;
          te.items = te.items.filter((it) => it.count > 0);
        }
        return;
      }
      chosen.count--;
      te.items = te.items.filter((it) => it.count > 0);
      cb.spawnDroppedItem(
        [x + 0.5 + dx * 0.7, y + 0.5 + dy * 0.7, z + 0.5 + dz * 0.7],
        [dx * 0.22, dy * 0.22 + 0.08, dz * 0.22],
        itemId,
        1,
        chosen.customName
      );
      return;
    }

    // DISPENSER special behaviors!
    if (itemId === 'minecraft:water_bucket' || itemId === 'minecraft:lava_bucket') {
      const fluidBlock = itemId === 'minecraft:water_bucket' ? 'minecraft:water' : 'minecraft:lava';
      if (this.grid.inBounds(tx, ty, tz)) {
        const target = this.grid.get(tx, ty, tz);
        if (isAirName(target.name) || target.name === fluidBlock) {
          this.grid.set(tx, ty, tz, { name: fluidBlock, properties: { level: '0' } });
          cb.markDirty(tx, ty, tz, false, fluidBlock === 'minecraft:lava');
          cb.notifyFluid(tx, ty, tz);
          chosen.id = 'minecraft:bucket';
          return;
        }
        if (fluidBlock === 'minecraft:water' && 'waterlogged' in target.properties && target.properties.waterlogged !== 'true') {
          this.grid.set(tx, ty, tz, { name: target.name, properties: { ...target.properties, waterlogged: 'true' } });
          cb.markDirty(tx, ty, tz, false, false);
          cb.notifyFluid(tx, ty, tz);
          chosen.id = 'minecraft:bucket';
          return;
        }
      }
      return;
    }

    if (itemId === 'minecraft:bucket') {
      if (this.grid.inBounds(tx, ty, tz)) {
        const target = this.grid.get(tx, ty, tz);
        if ((target.name === 'minecraft:water' && target.properties.level === '0') || target.name === 'minecraft:bubble_column') {
          this.grid.set(tx, ty, tz, { name: 'minecraft:air', properties: {} });
          cb.markDirty(tx, ty, tz, false, false);
          cb.notifyFluid(tx, ty, tz);
          chosen.id = 'minecraft:water_bucket';
          return;
        }
        if (target.name === 'minecraft:lava' && target.properties.level === '0') {
          this.grid.set(tx, ty, tz, { name: 'minecraft:air', properties: {} });
          cb.markDirty(tx, ty, tz, false, true);
          cb.notifyFluid(tx, ty, tz);
          chosen.id = 'minecraft:lava_bucket';
          return;
        }
        if (target.properties.waterlogged === 'true') {
          this.grid.set(tx, ty, tz, { name: target.name, properties: { ...target.properties, waterlogged: 'false' } });
          cb.markDirty(tx, ty, tz, false, false);
          cb.notifyFluid(tx, ty, tz);
          chosen.id = 'minecraft:water_bucket';
          return;
        }
      }
      return;
    }

    if (itemId === 'minecraft:shears') {
      // Shear adult sheep in front (wool farm!) — does not consume shears
      cb.shearSheepAt(tx, ty, tz);
      return;
    }

    if (itemId === 'minecraft:bone_meal') {
      if (cb.bonemealBlock(tx, ty, tz)) {
        chosen.count--;
        te.items = te.items.filter((it) => it.count > 0);
      }
      return;
    }

    if (itemId === 'minecraft:egg') {
      chosen.count--;
      te.items = te.items.filter((it) => it.count > 0);
      // 1/8 chance (boosted slightly to 1/4 for snappy demo feel) spawns a baby chicken!
      if ((tick + x + z) % 4 === 0) {
        cb.spawnEntityFromDispenser('baby_chicken', [tx + 0.5, ty + 0.25, tz + 0.5], [dx * 0.1, 0.08, dz * 0.1]);
      }
      return;
    }

    if (
      itemId === 'minecraft:minecart' ||
      itemId === 'minecraft:hopper_minecart' ||
      itemId === 'minecraft:chest_minecart' ||
      itemId === 'minecraft:tnt_minecart'
    ) {
      chosen.count--;
      te.items = te.items.filter((it) => it.count > 0);
      cb.spawnEntityFromDispenser(itemId.replace(/^minecraft:/, ''), [tx + 0.5, ty + 0.1, tz + 0.5], [dx * 0.2, 0, dz * 0.2]);
      return;
    }

    if (itemId === 'minecraft:tnt') {
      chosen.count--;
      te.items = te.items.filter((it) => it.count > 0);
      cb.primeTntAt(tx, ty, tz);
      return;
    }

    // Default: eject item entity!
    chosen.count--;
    te.items = te.items.filter((it) => it.count > 0);
    cb.spawnDroppedItem(
      [x + 0.5 + dx * 0.7, y + 0.5 + dy * 0.7, z + 0.5 + dz * 0.7],
      [dx * 0.24, dy * 0.24 + 0.1, dz * 0.24],
      itemId,
      1,
      chosen.customName
    );
  }

  /**
   * Direct player-like block interaction (click lever, button, door, trapdoor, fence gate, repeater, comparator, copper bulb).
   */
  interactBlock(
    tick: number,
    pos: Vec3,
    cb: RedstoneContextCallbacks
  ): boolean {
    const [x, y, z] = pos;
    if (!this.grid.inBounds(x, y, z)) return false;
    const st = this.grid.get(x, y, z);
    const n = st.name;
    const idx = this.grid.index(x, y, z);

    if (n === 'minecraft:lever') {
      const next = st.properties.powered === 'true' ? 'false' : 'true';
      this.grid.set(x, y, z, { name: n, properties: { ...st.properties, powered: next } });
      cb.markDirty(x, y, z, false, false);
      this.recomputePowerNetwork(6000, cb.markDirty);
      return true;
    }

    if (n.endsWith('_button')) {
      if (st.properties.powered === 'true') return true;
      const dur = n === 'minecraft:stone_button' || n === 'minecraft:polished_blackstone_button' ? 20 : 30;
      this.grid.set(x, y, z, { name: n, properties: { ...st.properties, powered: 'true' } });
      cb.markDirty(x, y, z, false, false);
      this.schedule(tick + dur, idx, 'button_off');
      this.recomputePowerNetwork(6000, cb.markDirty);
      return true;
    }

    if (n === 'minecraft:repeater') {
      const curDelay = parseInt(st.properties.delay ?? '1', 10) || 1;
      const nextDelay = (curDelay % 4) + 1;
      this.grid.set(x, y, z, { name: n, properties: { ...st.properties, delay: String(nextDelay) } });
      cb.markDirty(x, y, z, false, false);
      return true;
    }

    if (n === 'minecraft:comparator') {
      const nextMode = st.properties.mode === 'subtract' ? 'compare' : 'subtract';
      this.grid.set(x, y, z, { name: n, properties: { ...st.properties, mode: nextMode } });
      cb.markDirty(x, y, z, false, false);
      return true;
    }

    if (n.endsWith('_trapdoor') || n.endsWith('_fence_gate')) {
      const next = st.properties.open === 'true' ? 'false' : 'true';
      this.grid.set(x, y, z, { name: n, properties: { ...st.properties, open: next } });
      cb.markDirty(x, y, z, true, false);
      cb.notifyFluid(x, y, z);
      return true;
    }

    if (n.endsWith('_door') && n !== 'minecraft:iron_door') {
      const next = st.properties.open === 'true' ? 'false' : 'true';
      this.grid.set(x, y, z, { name: n, properties: { ...st.properties, open: next } });
      cb.markDirty(x, y, z, true, false);
      const otherY = st.properties.half === 'lower' ? y + 1 : y - 1;
      if (this.grid.inBounds(x, otherY, z) && this.grid.getName(x, otherY, z) === n) {
        const ost = this.grid.get(x, otherY, z);
        this.grid.set(x, otherY, z, { name: n, properties: { ...ost.properties, open: next } });
        cb.markDirty(x, otherY, z, true, false);
      }
      return true;
    }

    if (n === 'minecraft:target') {
      this.targetPower.set(idx, 15);
      this.grid.set(x, y, z, { name: n, properties: { ...st.properties, power: '15' } });
      cb.markDirty(x, y, z, false, false);
      this.schedule(tick + 8, idx, 'target_off');
      this.recomputePowerNetwork(6000, cb.markDirty);
      return true;
    }

    if (n === 'minecraft:copper_bulb' || n.endsWith('_copper_bulb')) {
      const nextLit = st.properties.lit === 'true' ? 'false' : 'true';
      this.grid.set(x, y, z, { name: n, properties: { ...st.properties, lit: nextLit } });
      cb.markDirty(x, y, z, false, true);
      return true;
    }

    return false;
  }

  /**
   * Advances ALL redstone circuits, scheduled delays, pistons, observers, comparators,
   * repeaters, torches, copper bulbs, lamps, dispensers, droppers, crafters, rails, and plates by 1 game tick!
   */
  tickRedstone(
    tick: number,
    dayTime: number,
    entities: SimEntity[],
    cb: RedstoneContextCallbacks
  ): void {
    // 1. Update entity-driven sensors (pressure plates, detector rails, tripwires)
    this.updateEntitySensors(tick, entities, cb);

    // 2. Execute all scheduled component ticks due on or before `tick`
    this.runScheduledTicks(tick, cb);

    // 3. Recompute instantaneous wire/conductor/rail power network
    this.recomputePowerNetwork(dayTime, cb.markDirty);

    // 4. Evaluate stateful components & schedule delayed transitions (2gt torches/comparators, 2-8gt repeaters, pistons, bulbs, lamps, observers, dispensers/droppers/crafters, doors/trapdoors/rails!)
    const size = this.grid.size;
    this.grid.forEachNonAir((x, y, z, st, idx) => {
      const n = st.name;

      // 4a. Redstone Torch / Wall Torch (2gt delay + 8-in-60gt burnout!)
      if (n === 'minecraft:redstone_torch' || n === 'minecraft:redstone_wall_torch') {
        const sup: Vec3 =
          n === 'minecraft:redstone_torch'
            ? [x, y - 1, z]
            : (() => {
                const att = oppositeDir((st.properties.facing ?? 'north') as HorizontalDir);
                const [dx, , dz] = dirOffset(att);
                return [x + dx, y, z + dz] as Vec3;
              })();
        const supPowered =
          this.grid.inBounds(sup[0], sup[1], sup[2]) &&
          (this.strongPower[this.grid.index(sup[0], sup[1], sup[2])] > 0 ||
            this.weakPower[this.grid.index(sup[0], sup[1], sup[2])] > 0);
        const burnedOut = (this.torchBurnoutUntil.get(idx) ?? 0) > tick;
        const wantLit = !supPowered && !burnedOut;
        const isLit = st.properties.lit !== 'false';
        if (wantLit !== isLit) {
          this.schedule(tick + 2, idx, 'torch', wantLit);
        }
        return;
      }

      // 4b. Repeater (2/4/6/8gt delay + side-locking!)
      if (n === 'minecraft:repeater') {
        const facing = (st.properties.facing ?? 'north') as HorizontalDir;
        const locked = this.isRepeaterLocked(x, y, z, facing);
        if ((st.properties.locked === 'true') !== locked) {
          this.grid.set(x, y, z, { name: n, properties: { ...st.properties, locked: locked ? 'true' : 'false' } });
          cb.markDirty(x, y, z, false, false);
        }
        if (locked) return;

        const [dx, , dz] = dirOffset(facing);
        const rx = x + dx;
        const rz = z + dz;
        const inPow = this.grid.inBounds(rx, y, rz) ? this.getPowerDeliveredFromTo(rx, y, rz, x, y, z, facing) : 0;
        const wantOn = inPow > 0;
        const isOn = st.properties.powered === 'true';
        if (wantOn !== isOn) {
          const delayGt = (parseInt(st.properties.delay ?? '1', 10) || 1) * 2;
          this.schedule(tick + delayGt, idx, 'repeater', wantOn);
        }
        return;
      }

      // 4c. Comparator (2gt delay, compare/subtract, container & read-through-opaque!)
      if (n === 'minecraft:comparator') {
        const facing = (st.properties.facing ?? 'north') as HorizontalDir;
        const rear = this.computeComparatorRearInput(x, y, z, facing);
        const side = this.computeComparatorSideInput(x, y, z, facing);
        const mode = st.properties.mode ?? 'compare';
        const wantOut = mode === 'subtract' ? Math.max(0, rear - side) : rear >= side ? rear : 0;
        const curOut = this.comparatorOutputs.get(idx) ?? (st.properties.powered === 'true' ? 15 : 0);
        if (wantOut !== curOut) {
          this.schedule(tick + 2, idx, 'comparator', wantOut);
        }
        return;
      }

      // 4d. Observer (detects ANY state change in watched block -> 2gt delay -> 2gt pulse!)
      if (n === 'minecraft:observer') {
        const f = (st.properties.facing ?? 'north') as Dir6;
        const [dx, dy, dz] = dirOffset(f);
        const curSnap = this.serializeBlockAt(x + dx, y + dy, z + dz);
        const prevSnap = this.observerSnapshots.get(idx);
        if (prevSnap === undefined) {
          this.observerSnapshots.set(idx, curSnap);
        } else if (curSnap !== prevSnap) {
          this.observerSnapshots.set(idx, curSnap);
          if (st.properties.powered !== 'true') {
            this.schedule(tick + 2, idx, 'observer_on');
          }
        }
        return;
      }

      // 4e. Piston & Sticky Piston (QC, 12-block push, slime/honey glue, 1-2gt sticky block spit!)
      if (n === 'minecraft:piston' || n === 'minecraft:sticky_piston') {
        if (this.activePistons.has(idx)) return;
        const facing = (st.properties.facing ?? 'north') as Dir6;
        const sticky = n === 'minecraft:sticky_piston';
        const extended = st.properties.extended === 'true';
        const powered = this.isQcPowered(x, y, z);

        if (powered && !extended) {
          this.startPistonAction(tick, [x, y, z], facing, sticky, true, false, cb);
        } else if (!powered && extended) {
          const extStart = this.pistonExtendStartTick.get(idx) ?? -999;
          const pulseLen = tick - extStart;
          // Java 1-tick (<= 2gt) pulse sticky-piston block spitting!
          const spit = sticky && pulseLen <= 2;
          this.startPistonAction(tick, [x, y, z], facing, sticky, false, spit, cb);
        }
        return;
      }

      // 4f. Copper Bulb (0gt rising-edge T-flip-flop!)
      if (n === 'minecraft:copper_bulb' || n.endsWith('_copper_bulb')) {
        const powered = this.isMechanismPowered(x, y, z);
        const wasPowered = this.prevMechanismPowered[idx] === 1;
        this.prevMechanismPowered[idx] = powered ? 1 : 0;
        let lit = st.properties.lit === 'true';
        let changed = (st.properties.powered === 'true') !== powered;
        if (powered && !wasPowered) {
          lit = !lit;
          changed = true;
        }
        if (changed) {
          this.grid.set(x, y, z, {
            name: n,
            properties: { ...st.properties, powered: powered ? 'true' : 'false', lit: lit ? 'true' : 'false' },
          });
          cb.markDirty(x, y, z, false, true);
        }
        return;
      }

      // 4g. Redstone Lamp (0gt ON, 4gt OFF)
      if (n === 'minecraft:redstone_lamp') {
        const powered = this.isMechanismPowered(x, y, z);
        const isLit = st.properties.lit === 'true';
        if (powered && !isLit) {
          this.grid.set(x, y, z, { name: n, properties: { ...st.properties, lit: 'true' } });
          cb.markDirty(x, y, z, false, true);
        } else if (!powered && isLit) {
          this.schedule(tick + 4, idx, 'lamp_off');
        }
        return;
      }

      // 4h. Dispenser & Dropper (QC + 4gt fire delay on rising edge!)
      if (n === 'minecraft:dispenser' || n === 'minecraft:dropper') {
        const powered = this.isQcPowered(x, y, z);
        const wasPowered = this.prevMechanismPowered[idx] === 1;
        this.prevMechanismPowered[idx] = powered ? 1 : 0;
        if (powered && !wasPowered) {
          this.grid.set(x, y, z, { name: n, properties: { ...st.properties, triggered: 'true' } });
          this.schedule(tick + 4, idx, n === 'minecraft:dispenser' ? 'dispenser_fire' : 'dropper_fire');
        } else if (!powered && st.properties.triggered === 'true') {
          this.grid.set(x, y, z, { name: n, properties: { ...st.properties, triggered: 'false' } });
        }
        return;
      }

      // 4i. Crafter (rising edge -> 4gt craft!)
      if (n === 'minecraft:crafter') {
        const powered = this.isMechanismPowered(x, y, z);
        const wasPowered = this.prevMechanismPowered[idx] === 1;
        this.prevMechanismPowered[idx] = powered ? 1 : 0;
        if (powered && !wasPowered) {
          this.grid.set(x, y, z, { name: n, properties: { ...st.properties, triggered: 'true', crafting: 'true' } });
          cb.markDirty(x, y, z, false, false);
          this.schedule(tick + 4, idx, 'crafter_fire');
        } else if (!powered && st.properties.triggered === 'true') {
          this.grid.set(x, y, z, { name: n, properties: { ...st.properties, triggered: 'false' } });
          cb.markDirty(x, y, z, false, false);
        }
        return;
      }

      // 4j. Powered Rail & Activator Rail
      if (n === 'minecraft:powered_rail' || n === 'minecraft:activator_rail') {
        const powered = this.railPoweredSet.has(idx);
        const cur = st.properties.powered === 'true';
        if (powered !== cur) {
          this.grid.set(x, y, z, { name: n, properties: { ...st.properties, powered: powered ? 'true' : 'false' } });
          cb.markDirty(x, y, z, false, false);
        }
        return;
      }

      // 4k. Curved T-junction regular rail redstone switching!
      if (n === 'minecraft:rail') {
        const powered = this.isMechanismPowered(x, y, z);
        const wasPowered = this.prevMechanismPowered[idx] === 1;
        this.prevMechanismPowered[idx] = powered ? 1 : 0;
        if (powered !== wasPowered) {
          const newShape = computeRailShape(this.grid, x, y, z, st, powered);
          if (newShape !== st.properties.shape) {
            this.grid.set(x, y, z, { name: n, properties: { ...st.properties, shape: newShape } });
            cb.markDirty(x, y, z, false, false);
          }
        }
        return;
      }

      // 4l. Doors, Trapdoors, Fence Gates reacting to redstone power edges
      if (n.endsWith('_trapdoor') || n.endsWith('_fence_gate')) {
        const powered = this.isMechanismPowered(x, y, z);
        const wasPowered = this.prevMechanismPowered[idx] === 1;
        this.prevMechanismPowered[idx] = powered ? 1 : 0;
        if (powered !== wasPowered) {
          this.grid.set(x, y, z, {
            name: n,
            properties: { ...st.properties, open: powered ? 'true' : 'false', powered: powered ? 'true' : 'false' },
          });
          cb.markDirty(x, y, z, true, false);
          cb.notifyFluid(x, y, z);
        }
        return;
      }
      if (n.endsWith('_door') && st.properties.half === 'lower') {
        const powered =
          this.isMechanismPowered(x, y, z) ||
          (y + 1 < size[1] && this.isMechanismPowered(x, y + 1, z));
        const wasPowered = this.prevMechanismPowered[idx] === 1;
        this.prevMechanismPowered[idx] = powered ? 1 : 0;
        if (powered !== wasPowered) {
          const openStr = powered ? 'true' : 'false';
          this.grid.set(x, y, z, { name: n, properties: { ...st.properties, open: openStr, powered: openStr } });
          cb.markDirty(x, y, z, true, false);
          if (y + 1 < size[1] && this.grid.getName(x, y + 1, z) === n) {
            const topSt = this.grid.get(x, y + 1, z);
            this.grid.set(x, y + 1, z, { name: n, properties: { ...topSt.properties, open: openStr, powered: openStr } });
            cb.markDirty(x, y + 1, z, true, false);
          }
        }
        return;
      }

      // 4m. TNT ignition!
      if (n === 'minecraft:tnt' && this.isMechanismPowered(x, y, z)) {
        this.grid.set(x, y, z, { name: 'minecraft:air', properties: {} });
        cb.markDirty(x, y, z, true, false);
        cb.primeTntAt(x, y, z);
      }

      // 4n. Emit subtle redstone particles on high-power dust/torches for visual life!
      if (tick % 12 === 0 && n === 'minecraft:redstone_wire' && this.dustPower[idx] > 0) {
        if (((x * 31 + y * 17 + z * 13 + tick) & 15) === 0) {
          cb.spawnParticle({
            kind: 'redstone',
            x: x + 0.25 + ((tick * 13 + x) % 50) * 0.01,
            y: y + 0.14,
            z: z + 0.25 + ((tick * 7 + z) % 50) * 0.01,
            vx: 0,
            vy: 0.018,
            vz: 0,
            age: 0,
            maxAge: 14,
            size: 0.1,
            r: 1.0,
            g: 0.08,
            b: 0.08,
          });
        }
      }
    });

    // Save previous power snapshot
    this.prevPowered.set(this.dustPower);
  }

  private updateEntitySensors(
    tick: number,
    entities: SimEntity[],
    cb: RedstoneContextCallbacks
  ): void {
    const newPlateCounts = new Map<number, { total: number; mobs: number }>();
    const newDetRails = new Map<number, { cartEntity?: SimEntity }>();

    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (e.removed || e.kind === 'moving_piston') continue;
      const bx = Math.floor(e.x);
      const by = Math.floor(e.y + 0.05);
      const bz = Math.floor(e.z);
      if (!this.grid.inBounds(bx, by, bz)) continue;
      const idx = this.grid.index(bx, by, bz);
      const st = this.grid.get(bx, by, bz);

      if (st.name.endsWith('_pressure_plate')) {
        const rec = newPlateCounts.get(idx) ?? { total: 0, mobs: 0 };
        rec.total++;
        if (e.kind === 'mob') rec.mobs++;
        newPlateCounts.set(idx, rec);
      } else if (st.name === 'minecraft:detector_rail' && e.kind === 'minecart') {
        newDetRails.set(idx, { cartEntity: e });
      }
    }

    // Update pressure plates
    const touchedPlates = new Set<number>([...this.pressurePlatePower.keys(), ...newPlateCounts.keys()]);
    for (const idx of touchedPlates) {
      const [x, y, z] = this.grid.coordsFromIndex(idx);
      const st = this.grid.get(x, y, z);
      if (!st.name.endsWith('_pressure_plate')) {
        this.pressurePlatePower.delete(idx);
        continue;
      }
      const counts = newPlateCounts.get(idx);
      let pow = 0;
      if (counts) {
        if (st.name === 'minecraft:light_weighted_pressure_plate') {
          pow = Math.min(15, counts.total);
        } else if (st.name === 'minecraft:heavy_weighted_pressure_plate') {
          pow = Math.min(15, Math.ceil(counts.total / 10));
        } else if (st.name === 'minecraft:stone_pressure_plate' || st.name === 'minecraft:polished_blackstone_pressure_plate') {
          pow = counts.mobs > 0 ? 15 : 0;
        } else {
          pow = counts.total > 0 ? 15 : 0;
        }
      }
      const prev = this.pressurePlatePower.get(idx) ?? 0;
      if (pow !== prev) {
        if (pow > 0) this.pressurePlatePower.set(idx, pow);
        else this.pressurePlatePower.delete(idx);
        const nextProps = { ...st.properties };
        if ('power' in nextProps) nextProps.power = String(pow);
        else nextProps.powered = pow > 0 ? 'true' : 'false';
        this.grid.set(x, y, z, { name: st.name, properties: nextProps });
        cb.markDirty(x, y, z, false, false);
      }
    }

    // Update detector rails (active while cart present, stays on min 20gt after leaving)
    for (const [idx, info] of newDetRails.entries()) {
      this.detectorRailActive.set(idx, info);
      const [x, y, z] = this.grid.coordsFromIndex(idx);
      const st = this.grid.get(x, y, z);
      if (st.properties.powered !== 'true') {
        this.grid.set(x, y, z, { name: st.name, properties: { ...st.properties, powered: 'true' } });
        cb.markDirty(x, y, z, false, false);
      }
    }
    for (const idx of Array.from(this.detectorRailActive.keys())) {
      if (!newDetRails.has(idx)) {
        this.detectorRailActive.delete(idx);
        this.schedule(tick + 10, idx, 'detector_off');
      }
    }
  }

  private runScheduledTicks(tick: number, cb: RedstoneContextCallbacks): void {
    // Drain all items due at `tick`
    let i = 0;
    while (i < this.scheduleQueue.length) {
      const ev = this.scheduleQueue[i];
      if (ev.dueTick > tick) {
        i++;
        continue;
      }
      this.scheduleQueue.splice(i, 1);
      this.scheduledKeys.delete(`${ev.dueTick}:${ev.idx}:${ev.kind}`);

      const [x, y, z] = this.grid.coordsFromIndex(ev.idx);
      if (!this.grid.inBounds(x, y, z)) continue;
      const st = this.grid.get(x, y, z);

      switch (ev.kind) {
        case 'torch': {
          if (st.name !== 'minecraft:redstone_torch' && st.name !== 'minecraft:redstone_wall_torch') break;
          const wantLit = Boolean(ev.payload);
          const isLit = st.properties.lit !== 'false';
          if (wantLit === isLit) break;

          if (!wantLit) {
            // Record turn-off for 8-in-60gt burnout check
            const hist = (this.torchOffHistory.get(ev.idx) ?? []).filter((t) => tick - t <= 60);
            hist.push(tick);
            this.torchOffHistory.set(ev.idx, hist);
            if (hist.length >= 8) {
              this.torchBurnoutUntil.set(ev.idx, tick + 160);
            }
          }
          this.grid.set(x, y, z, { name: st.name, properties: { ...st.properties, lit: wantLit ? 'true' : 'false' } });
          cb.markDirty(x, y, z, false, true);
          break;
        }

        case 'repeater': {
          if (st.name !== 'minecraft:repeater') break;
          const facing = (st.properties.facing ?? 'north') as HorizontalDir;
          if (this.isRepeaterLocked(x, y, z, facing)) break;
          const wantOn = Boolean(ev.payload);
          if ((st.properties.powered === 'true') !== wantOn) {
            this.grid.set(x, y, z, { name: st.name, properties: { ...st.properties, powered: wantOn ? 'true' : 'false' } });
            cb.markDirty(x, y, z, false, true);
          }
          break;
        }

        case 'comparator': {
          if (st.name !== 'minecraft:comparator') break;
          const wantOut = Number(ev.payload) || 0;
          this.comparatorOutputs.set(ev.idx, wantOut);
          const wantOn = wantOut > 0;
          if ((st.properties.powered === 'true') !== wantOn) {
            this.grid.set(x, y, z, { name: st.name, properties: { ...st.properties, powered: wantOn ? 'true' : 'false' } });
            cb.markDirty(x, y, z, false, false);
          }
          break;
        }

        case 'observer_on': {
          if (st.name !== 'minecraft:observer') break;
          this.grid.set(x, y, z, { name: st.name, properties: { ...st.properties, powered: 'true' } });
          cb.markDirty(x, y, z, false, false);
          this.schedule(tick + 2, ev.idx, 'observer_off');
          break;
        }

        case 'observer_off': {
          if (st.name !== 'minecraft:observer') break;
          this.grid.set(x, y, z, { name: st.name, properties: { ...st.properties, powered: 'false' } });
          cb.markDirty(x, y, z, false, false);
          break;
        }

        case 'button_off': {
          if (!st.name.endsWith('_button')) break;
          this.grid.set(x, y, z, { name: st.name, properties: { ...st.properties, powered: 'false' } });
          cb.markDirty(x, y, z, false, false);
          break;
        }

        case 'target_off': {
          if (st.name !== 'minecraft:target') break;
          this.targetPower.delete(ev.idx);
          this.grid.set(x, y, z, { name: st.name, properties: { ...st.properties, power: '0' } });
          cb.markDirty(x, y, z, false, false);
          break;
        }

        case 'detector_off': {
          if (st.name !== 'minecraft:detector_rail') break;
          if (!this.detectorRailActive.has(ev.idx) && st.properties.powered === 'true') {
            this.grid.set(x, y, z, { name: st.name, properties: { ...st.properties, powered: 'false' } });
            cb.markDirty(x, y, z, false, false);
          }
          break;
        }

        case 'lamp_off': {
          if (st.name !== 'minecraft:redstone_lamp') break;
          if (!this.isMechanismPowered(x, y, z) && st.properties.lit === 'true') {
            this.grid.set(x, y, z, { name: st.name, properties: { ...st.properties, lit: 'false' } });
            cb.markDirty(x, y, z, false, true);
          }
          break;
        }

        case 'dispenser_fire': {
          if (st.name === 'minecraft:dispenser') {
            this.fireDispenserOrDropper(tick, x, y, z, true, cb);
          }
          break;
        }

        case 'dropper_fire': {
          if (st.name === 'minecraft:dropper') {
            this.fireDispenserOrDropper(tick, x, y, z, false, cb);
          }
          break;
        }

        case 'crafter_fire': {
          if (st.name === 'minecraft:crafter') {
            this.containers.fireCrafter(x, y, z, tick, (pos, vel, id, cnt) =>
              cb.spawnDroppedItem(pos, vel, id, cnt)
            );
            const cur = this.grid.get(x, y, z);
            this.grid.set(x, y, z, { name: cur.name, properties: { ...cur.properties, crafting: 'false' } });
            cb.markDirty(x, y, z, false, false);
          }
          break;
        }

        case 'piston_finish': {
          this.finishPistonAction(tick, ev.idx, cb);
          break;
        }
      }
    }
  }
}
