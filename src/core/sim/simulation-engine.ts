import type {
  CanonicalBlockState,
  Dir6,
  HorizontalDir,
  ResolvedSimulationConfig,
  SimMobType,
  Vec3,
} from '../types.ts';
import type { BlockRegistry } from '../registry/block-registry.ts';
import type { VoxelGrid } from '../voxel-grid.ts';
import { dirOffset } from '../registry/transform.ts';
import { isRailBlockName } from '../compiler/auto-state.ts';
import { isContainerBlock, MOB_CATALOG } from './mob-catalog.ts';
import { ContainerSimulator } from './container-sim.ts';
import { FluidSimulator } from './fluid-sim.ts';
import { getDroppedLootForDestroyedBlock, RedstoneSimulator } from './redstone-sim.ts';
import { RailAndEntitySimulator } from './rail-entity-sim.ts';
import type {
  MinecartVariant,
  SimBlockInspection,
  SimEngineOptions,
  SimEntity,
  SimEntityInspection,
  SimParticle,
  SimStatsSnapshot,
  SimTickDelta,
  SpawnEntityRequest,
} from './sim-types.ts';

function facingToYaw(facing?: HorizontalDir): number {
  switch (facing) {
    case 'north':
      return Math.PI;
    case 'east':
      return Math.PI * 0.5;
    case 'west':
      return -Math.PI * 0.5;
    case 'south':
    default:
      return 0;
  }
}

function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class SimulationEngine {
  readonly baseGrid: VoxelGrid;
  readonly grid: VoxelGrid;
  readonly registry: BlockRegistry;
  readonly config: ResolvedSimulationConfig;

  readonly containers: ContainerSimulator;
  readonly fluids: FluidSimulator;
  readonly redstone: RedstoneSimulator;
  readonly railEntities: RailAndEntitySimulator;

  readonly entities: SimEntity[] = [];
  readonly particles: SimParticle[] = [];

  tick = 0;
  totalMobsSpawned = 0;
  totalMobsKilled = 0;
  totalItemsDropped = 0;
  totalXpCollected = 0;

  private nextEntityId = 1;
  private nextParticleId = 1;
  private readonly rng: () => number;

  constructor(baseGrid: VoxelGrid, registry: BlockRegistry, opts?: SimEngineOptions) {
    this.baseGrid = baseGrid;
    this.grid = baseGrid.clone();
    this.registry = registry;
    this.rng = createMulberry32(opts?.seed ?? 133742);

    this.config = opts?.config
      ? structuredClone(opts.config)
      : {
          enabled: true,
          autoStart: false,
          tickRate: 20,
          randomTickSpeed: 30,
          mobGriefing: true,
          dayTime: 6000,
          dimension: 'overworld',
          maxEntities: 120,
          spawners: [],
          entities: [],
          triggers: [],
        };

    this.containers = new ContainerSimulator(this.grid);
    this.fluids = new FluidSimulator(this.grid, this.config.dimension);
    this.redstone = new RedstoneSimulator(this.grid, this.registry, this.containers);
    this.railEntities = new RailAndEntitySimulator(this.grid, {
      maxEntities: this.config.maxEntities,
      randomTickSpeed: this.config.randomTickSpeed,
      mobGriefing: this.config.mobGriefing,
    });

    // Spawn all initial entities defined in blueprint.simulation.entities!
    for (const ent of this.config.entities) {
      this.spawnEntity(ent);
    }
  }

  private createCallbacks(
    dirtyMap: Map<number, Vec3>,
    flags: { geom: boolean; light: boolean }
  ) {
    const markDirty = (x: number, y: number, z: number, geom = false, light = false) => {
      if (!this.grid.inBounds(x, y, z)) return;
      dirtyMap.set(this.grid.index(x, y, z), [x, y, z]);
      if (geom) flags.geom = true;
      if (light) flags.light = true;
    };

    const spawnDroppedItem = (
      pos: [number, number, number],
      vel: [number, number, number],
      itemId: string,
      count: number,
      customName?: string
    ) => {
      if (count <= 0) return;
      const norm = itemId.startsWith('minecraft:') ? itemId : `minecraft:${itemId}`;
      this.totalItemsDropped += count;
      this.entities.push({
        id: `ent_${this.nextEntityId++}`,
        kind: 'item',
        x: pos[0],
        y: pos[1],
        z: pos[2],
        prevX: pos[0],
        prevY: pos[1],
        prevZ: pos[2],
        vx: vel[0],
        vy: vel[1],
        vz: vel[2],
        yaw: this.rng() * Math.PI * 2,
        prevYaw: 0,
        pitch: 0,
        onGround: false,
        inWater: false,
        inLava: false,
        removed: false,
        item: {
          itemId: norm,
          count,
          ...(customName ? { customName } : {}),
          ageTicks: 0,
          pickupDelay: 5,
          bobPhase: this.rng() * Math.PI * 2,
        },
      });
    };

    const spawnParticle = (p: Omit<SimParticle, 'id'>) => {
      if (this.particles.length >= 420) this.particles.shift();
      this.particles.push({ ...p, id: this.nextParticleId++ });
    };

    const spawnMob = (
      mobType: SimMobType,
      pos: [number, number, number],
      opts?: { baby?: boolean; woolColor?: string; slimeSize?: 1 | 2 | 4; sheared?: boolean; sitting?: boolean; nameTag?: string; facing?: HorizontalDir }
    ): SimEntity | null => {
      return this.spawnEntity({
        type: mobType,
        pos,
        baby: opts?.baby,
        woolColor: opts?.woolColor,
        slimeSize: opts?.slimeSize,
        sheared: opts?.sheared,
        sitting: opts?.sitting,
        nameTag: opts?.nameTag,
        facing: opts?.facing,
      });
    };

    const railCb = {
      markDirty,
      spawnDroppedItem,
      spawnMob,
      spawnParticle,
      onMobKilled: (_mob: SimEntity, xp: number) => {
        this.totalMobsKilled++;
        this.totalXpCollected += xp;
      },
      rngNext: this.rng,
    };

    const redstoneCb = {
      markDirty,
      notifyFluid: (x: number, y: number, z: number) => this.fluids.notifyBlockChanged(x, y, z),
      spawnDroppedItem,
      spawnParticle,
      spawnEntityFromDispenser: (kind: string, pos: [number, number, number], vel: [number, number, number]) => {
        if (kind === 'baby_chicken') {
          this.spawnEntity({ type: 'chicken', pos, velocity: vel, baby: true });
        } else if (
          kind === 'minecart' ||
          kind === 'hopper_minecart' ||
          kind === 'chest_minecart' ||
          kind === 'tnt_minecart'
        ) {
          this.spawnEntity({ type: kind, pos, velocity: vel });
        }
      },
      bonemealBlock: (x: number, y: number, z: number) => this.railEntities.bonemealAt(x, y, z, railCb),
      shearSheepAt: (x: number, y: number, z: number) => {
        for (const e of this.entities) {
          if (e.removed || e.kind !== 'mob' || e.mob?.mobType !== 'sheep' || e.mob.sheared || e.mob.baby) continue;
          if (Math.hypot(e.x - (x + 0.5), e.y - y, e.z - (z + 0.5)) <= 1.6) {
            e.mob.sheared = true;
            const wool = `minecraft:${e.mob.woolColor ?? 'white'}_wool`;
            const count = 1 + Math.floor(this.rng() * 3);
            spawnDroppedItem(
              [e.x, e.y + 0.6, e.z],
              [(this.rng() - 0.5) * 0.14, 0.18, (this.rng() - 0.5) * 0.14],
              wool,
              count
            );
            return true;
          }
        }
        return false;
      },
      primeTntAt: (x: number, y: number, z: number) => {
        this.entities.push({
          id: `ent_${this.nextEntityId++}`,
          kind: 'tnt',
          x: x + 0.5,
          y: y + 0.1,
          z: z + 0.5,
          prevX: x + 0.5,
          prevY: y + 0.1,
          prevZ: z + 0.5,
          vx: 0,
          vy: 0.2,
          vz: 0,
          yaw: 0,
          prevYaw: 0,
          pitch: 0,
          onGround: false,
          inWater: false,
          inLava: false,
          removed: false,
          tntFuse: 80,
        });
      },
      addMovingPistonEntity: (
        from: Vec3,
        to: Vec3,
        dir: Dir6,
        movedState: CanonicalBlockState,
        extending: boolean,
        isHead: boolean,
        sticky: boolean
      ) => {
        this.entities.push({
          id: `mp_${this.nextEntityId++}`,
          kind: 'moving_piston',
          x: from[0],
          y: from[1],
          z: from[2],
          prevX: from[0],
          prevY: from[1],
          prevZ: from[2],
          vx: 0,
          vy: 0,
          vz: 0,
          yaw: 0,
          prevYaw: 0,
          pitch: 0,
          onGround: false,
          inWater: false,
          inLava: false,
          removed: false,
          movingPiston: {
            movedState,
            fromPos: from,
            toPos: to,
            dir,
            progress: 0,
            prevProgress: 0,
            extending,
            isHead,
            sticky,
          },
        });
      },
      clearMovingPistonsFor: (pistonPos: Vec3) => {
        for (const e of this.entities) {
          if (e.kind === 'moving_piston' && e.movingPiston) {
            // Remove finished piston animations
            if (e.movingPiston.progress >= 0.99 || (e.movingPiston.fromPos[0] === pistonPos[0] && e.movingPiston.fromPos[1] === pistonPos[1] && e.movingPiston.fromPos[2] === pistonPos[2])) {
              e.removed = true;
            }
          }
        }
      },
    };

    return { markDirty, spawnDroppedItem, spawnParticle, railCb, redstoneCb };
  }

  /**
   * Spawns a mob, minecart (optionally carrying a mob!), or dropped item into the simulation.
   */
  spawnEntity(req: SpawnEntityRequest): SimEntity | null {
    const [x, y, z] = req.pos;
    const vx = req.velocity?.[0] ?? 0;
    const vy = req.velocity?.[1] ?? 0;
    const vz = req.velocity?.[2] ?? 0;
    const yaw = facingToYaw(req.facing);

    if (req.type === 'item') {
      const id = `ent_${this.nextEntityId++}`;
      const norm = (req.item ?? 'minecraft:cobblestone').startsWith('minecraft:')
        ? req.item ?? 'minecraft:cobblestone'
        : `minecraft:${req.item}`;
      const ent: SimEntity = {
        id,
        kind: 'item',
        x,
        y,
        z,
        prevX: x,
        prevY: y,
        prevZ: z,
        vx,
        vy,
        vz,
        yaw,
        prevYaw: yaw,
        pitch: 0,
        onGround: false,
        inWater: false,
        inLava: false,
        removed: false,
        item: {
          itemId: norm,
          count: req.count ?? 1,
          ageTicks: 0,
          pickupDelay: 0,
          bobPhase: this.rng() * Math.PI * 2,
        },
      };
      this.entities.push(ent);
      return ent;
    }

    if (
      req.type === 'minecart' ||
      req.type === 'hopper_minecart' ||
      req.type === 'chest_minecart' ||
      req.type === 'tnt_minecart'
    ) {
      // Snap neatly onto rail center if placed on a rail voxel
      let cx = x;
      let cy = y;
      let cz = z;
      const bx = Math.floor(x);
      const by = Math.floor(y);
      const bz = Math.floor(z);
      let railShape = 'off_rail';
      if (this.grid.inBounds(bx, by, bz) && isRailBlockName(this.grid.getName(bx, by, bz))) {
        cx = bx + 0.5;
        cy = by + 0.0625;
        cz = bz + 0.5;
        railShape = this.grid.get(bx, by, bz).properties.shape || 'north_south';
      }
      const ent: SimEntity = {
        id: `cart_${this.nextEntityId++}`,
        kind: 'minecart',
        x: cx,
        y: cy,
        z: cz,
        prevX: cx,
        prevY: cy,
        prevZ: cz,
        vx,
        vy,
        vz,
        yaw,
        prevYaw: yaw,
        pitch: 0,
        onGround: true,
        inWater: false,
        inLava: false,
        removed: false,
        minecart: {
          variant: req.type as MinecartVariant,
          railPitch: 0,
          railShape,
          passengerId: null,
          hopperEnabled: true,
          items: req.items ? req.items.map((it) => ({ ...it })) : [],
        },
      };
      this.entities.push(ent);
      return ent;
    }

    // Mob entity!
    const mobType = req.type as SimMobType;
    const spec = MOB_CATALOG[mobType];
    if (!spec) return null;

    const baby = Boolean(req.baby);
    const slimeSize = mobType === 'slime' ? (req.slimeSize ?? 2) : undefined;
    const width =
      mobType === 'slime'
        ? (slimeSize ?? 2) * 0.51
        : baby
          ? spec.babyWidth
          : spec.width;
    const height =
      mobType === 'slime'
        ? (slimeSize ?? 2) * 0.51
        : baby
          ? spec.babyHeight
          : spec.height;
    const maxHp =
      mobType === 'slime'
        ? slimeSize === 4
          ? 16
          : slimeSize === 2
            ? 4
            : 1
        : spec.maxHp;

    let cartId: string | null = null;
    if (req.inMinecart) {
      const cart = this.spawnEntity({ type: 'minecart', pos: [x, y, z], facing: req.facing, velocity: req.velocity });
      if (cart) cartId = cart.id;
    }

    const ent: SimEntity = {
      id: `mob_${this.nextEntityId++}`,
      kind: 'mob',
      x,
      y: cartId ? y + 0.16 : y,
      z,
      prevX: x,
      prevY: cartId ? y + 0.16 : y,
      prevZ: z,
      vx,
      vy,
      vz,
      yaw,
      prevYaw: yaw,
      pitch: 0,
      onGround: false,
      inWater: false,
      inLava: false,
      removed: false,
      mob: {
        mobType,
        hp: maxHp,
        maxHp,
        width,
        height,
        baby,
        hurtTicks: 0,
        deathTicks: 0,
        fireTicks: 0,
        airTicks: 300,
        fallDistance: 0,
        walkPhase: 0,
        walkSpeed: 0,
        aiTimer: 15,
        aiGoal: cartId ? 'riding' : 'idle',
        targetYaw: yaw,
        woolColor: mobType === 'sheep' ? (req.woolColor ?? 'white') : undefined,
        sheared: req.sheared ?? false,
        sitting: req.sitting ?? false,
        slimeSize,
        eggTimer: mobType === 'chicken' ? 180 : undefined,
        nameTag: req.nameTag,
        mountCooldown: 0,
        ridingEntityId: cartId,
      },
    };
    this.entities.push(ent);
    this.totalMobsSpawned++;

    if (cartId) {
      const cart = this.entities.find((e) => e.id === cartId);
      if (cart?.minecart) cart.minecart.passengerId = ent.id;
    }

    return ent;
  }

  /**
   * Advances the entire Minecraft world simulation by 1 game tick (1/20 s)!
   */
  stepTick(): SimTickDelta {
    this.tick++;
    const dirtyMap = new Map<number, Vec3>();
    const flags = { geom: false, light: false };
    const { markDirty, spawnDroppedItem, spawnParticle, railCb, redstoneCb } = this.createCallbacks(
      dirtyMap,
      flags
    );

    // 1. Fluids (Water 5gt / Lava 30gt / Bubble Columns / Cobble-Obsidian Mixing)
    this.fluids.tickFluids(this.tick, markDirty, (wx, wy, wz, washedState) => {
      const drop = getDroppedLootForDestroyedBlock(washedState);
      if (drop && drop.count > 0) {
        spawnDroppedItem([wx + 0.5, wy + 0.3, wz + 0.5], [0, 0.1, 0], drop.item, drop.count);
      }
    });

    // 2. Redstone Circuits, Pistons, Observers, Comparators, Repeaters, Torches, Bulbs, Dispensers, Crafters
    this.redstone.tickRedstone(this.tick, this.config.dayTime, this.entities, redstoneCb);

    // 3. Containers, Hoppers (8gt), Hopper Minecarts (1gt through-solid pickup!), Furnaces
    this.containers.tickContainers(
      this.tick,
      this.entities,
      (x, y, z) => this.redstone.isMechanismPowered(x, y, z),
      markDirty
    );

    // 4. Spawners (Point, Zone, Dark-Room, Villager Iron Golem, Spawner Cages)
    this.railEntities.tickSpawners(this.tick, this.config.spawners, this.entities, railCb);

    // 5. Minecarts, Mobs, Dropped Items, Moving Pistons, TNT
    this.railEntities.tickEntities(this.tick, this.entities, railCb);

    // 6. Random-Tick Crops & Grass Spread
    this.railEntities.tickRandomGrowth(railCb);

    // 7. Emit ambient bubble-column particles & advance particle lifetimes
    if (this.tick % 4 === 0) {
      this.grid.forEachNonAir((x, y, z, st) => {
        if (st.name === 'minecraft:bubble_column' && ((x * 19 + y * 7 + z * 13 + this.tick) & 7) === 0) {
          const isDown = st.properties.drag === 'true';
          spawnParticle({
            kind: isDown ? 'bubble_down' : 'bubble_up',
            x: x + 0.25 + this.rng() * 0.5,
            y: y + (isDown ? 0.85 : 0.15),
            z: z + 0.25 + this.rng() * 0.5,
            vx: 0,
            vy: isDown ? -0.09 : 0.11,
            vz: 0,
            age: 0,
            maxAge: 14,
            size: 0.14,
            r: 0.72,
            g: 0.94,
            b: 1.0,
          });
        }
      });
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age++;
      p.x += p.vx;
      p.y += p.vy;
      p.z += p.vz;
      if (p.age >= p.maxAge) this.particles.splice(i, 1);
    }

    return {
      tick: this.tick,
      dirtyVoxels: Array.from(dirtyMap.values()),
      geometryChanged: flags.geom,
      lightChanged: flags.light,
      hasEntityMotion: this.entities.length > 0 || this.particles.length > 0,
    };
  }

  /**
   * Steps N ticks synchronously (useful for CLI `mcbuild sim` and unit tests!).
   */
  stepTicks(count: number): SimTickDelta {
    const allDirty = new Map<number, Vec3>();
    let geom = false;
    let light = false;
    let motion = false;
    for (let i = 0; i < count; i++) {
      const d = this.stepTick();
      for (const pos of d.dirtyVoxels) {
        allDirty.set(this.grid.index(pos[0], pos[1], pos[2]), pos);
      }
      if (d.geometryChanged) geom = true;
      if (d.lightChanged) light = true;
      if (d.hasEntityMotion) motion = true;
    }
    return {
      tick: this.tick,
      dirtyVoxels: Array.from(allDirty.values()),
      geometryChanged: geom,
      lightChanged: light,
      hasEntityMotion: motion,
    };
  }

  /**
   * Handles live player-style click interaction on a voxel (toggle lever, push button, cycle repeater, etc.).
   */
  interactBlock(pos: Vec3): SimTickDelta {
    const dirtyMap = new Map<number, Vec3>();
    const flags = { geom: false, light: false };
    const { redstoneCb } = this.createCallbacks(dirtyMap, flags);
    this.redstone.interactBlock(this.tick, pos, redstoneCb);
    return {
      tick: this.tick,
      dirtyVoxels: Array.from(dirtyMap.values()),
      geometryChanged: flags.geom,
      lightChanged: flags.light,
      hasEntityMotion: this.entities.length > 0,
    };
  }

  /**
   * Executes a blueprint-defined simulation trigger (pulse button, toggle lever, inject items, trigger spawner, grow crops).
   */
  runTrigger(triggerId: string): SimTickDelta {
    const tr = this.config.triggers.find((t) => t.id === triggerId);
    const dirtyMap = new Map<number, Vec3>();
    const flags = { geom: false, light: false };
    if (!tr) {
      return { tick: this.tick, dirtyVoxels: [], geometryChanged: false, lightChanged: false, hasEntityMotion: false };
    }
    const { railCb, redstoneCb } = this.createCallbacks(dirtyMap, flags);

    if ((tr.action === 'pulse_button' || tr.action === 'toggle_lever') && tr.pos) {
      this.redstone.interactBlock(this.tick, tr.pos, redstoneCb);
    } else if (tr.action === 'inject_items' && tr.pos && tr.items) {
      for (const it of tr.items) {
        this.containers.insertIntoBlock(
          tr.pos[0],
          tr.pos[1],
          tr.pos[2],
          it.id,
          it.count,
          it.customName,
          undefined,
          this.tick,
          false
        );
      }
    } else if (tr.action === 'trigger_spawner') {
      this.railEntities.tickSpawners(this.tick, this.config.spawners, this.entities, railCb, tr.spawnerId);
    } else if (tr.action === 'grow_crops') {
      this.railEntities.growAllCropsOnce(railCb);
    }

    return {
      tick: this.tick,
      dirtyVoxels: Array.from(dirtyMap.values()),
      geometryChanged: flags.geom,
      lightChanged: flags.light,
      hasEntityMotion: this.entities.length > 0,
    };
  }

  toggleSpawner(spawnerId: string, enabled: boolean): void {
    const sp = this.config.spawners.find((s) => s.id === spawnerId);
    if (sp) sp.enabled = enabled;
  }

  triggerSpawnerNow(spawnerId: string): SimTickDelta {
    const dirtyMap = new Map<number, Vec3>();
    const flags = { geom: false, light: false };
    const { railCb } = this.createCallbacks(dirtyMap, flags);
    this.railEntities.tickSpawners(this.tick, this.config.spawners, this.entities, railCb, spawnerId);
    return {
      tick: this.tick,
      dirtyVoxels: Array.from(dirtyMap.values()),
      geometryChanged: flags.geom,
      lightChanged: flags.light,
      hasEntityMotion: this.entities.length > 0,
    };
  }

  inspectBlock(pos: Vec3): SimBlockInspection | null {
    const [x, y, z] = pos;
    if (!this.grid.inBounds(x, y, z)) return null;
    const state = this.grid.get(x, y, z);
    const n = state.name;
    const strongPower = this.redstone.getStrongPower(x, y, z);
    const weakPower = this.redstone.getWeakPower(x, y, z);
    const redstonePower = this.redstone.getRedstonePowerAt(x, y, z);

    let isInteractable = false;
    let interactHint: string | undefined;
    if (n === 'minecraft:lever') {
      isInteractable = true;
      interactHint = 'Click to flip lever';
    } else if (n.endsWith('_button')) {
      isInteractable = true;
      interactHint = 'Click to press button';
    } else if (n === 'minecraft:repeater') {
      isInteractable = true;
      interactHint = 'Click to cycle delay (1-4t)';
    } else if (n === 'minecraft:comparator') {
      isInteractable = true;
      interactHint = 'Click to toggle Compare / Subtract';
    } else if (n.endsWith('_trapdoor') || n.endsWith('_fence_gate') || (n.endsWith('_door') && n !== 'minecraft:iron_door')) {
      isInteractable = true;
      interactHint = 'Click to open / close';
    } else if (n === 'minecraft:target') {
      isInteractable = true;
      interactHint = 'Click to pulse target block';
    } else if (n === 'minecraft:copper_bulb' || n.endsWith('_copper_bulb')) {
      isInteractable = true;
      interactHint = 'Click to toggle bulb';
    }

    const locked = n === 'minecraft:hopper' ? this.redstone.isMechanismPowered(x, y, z) : undefined;
    const container = isContainerBlock(n) ? this.containers.inspectContainer(x, y, z, locked) : undefined;

    return {
      pos: [x, y, z],
      state,
      redstonePower,
      strongPower,
      weakPower,
      isInteractable,
      interactHint,
      container,
    };
  }

  inspectEntity(entityId: string): SimEntityInspection | null {
    const e = this.entities.find((ent) => ent.id === entityId && !ent.removed);
    if (!e) return null;

    if (e.kind === 'mob' && e.mob) {
      const spec = MOB_CATALOG[e.mob.mobType];
      return {
        id: e.id,
        kind: e.kind,
        label: e.mob.nameTag ? `${e.mob.nameTag} (${spec.label})` : `${e.mob.baby ? 'Baby ' : ''}${spec.label}`,
        pos: [Number(e.x.toFixed(2)), Number(e.y.toFixed(2)), Number(e.z.toFixed(2))],
        velocity: [Number(e.vx.toFixed(2)), Number(e.vy.toFixed(2)), Number(e.vz.toFixed(2))],
        mob: {
          mobType: e.mob.mobType,
          hp: Math.ceil(e.mob.hp),
          maxHp: e.mob.maxHp,
          baby: e.mob.baby,
          aiGoal: e.mob.aiGoal,
          onFire: e.mob.fireTicks > 0,
          inWater: e.inWater,
          riding: Boolean(e.mob.ridingEntityId),
          woolColor: e.mob.woolColor,
          sheared: e.mob.sheared,
          nameTag: e.mob.nameTag,
        },
      };
    }

    if (e.kind === 'minecart' && e.minecart) {
      const mc = e.minecart;
      const totalSlots = mc.variant === 'chest_minecart' ? 27 : mc.variant === 'hopper_minecart' ? 5 : 0;
      const speedBps = Number((Math.hypot(e.vx, e.vz) * 20).toFixed(1));
      return {
        id: e.id,
        kind: e.kind,
        label: mc.variant.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        pos: [Number(e.x.toFixed(2)), Number(e.y.toFixed(2)), Number(e.z.toFixed(2))],
        velocity: [Number(e.vx.toFixed(2)), Number(e.vy.toFixed(2)), Number(e.vz.toFixed(2))],
        minecart: {
          variant: mc.variant,
          railShape: mc.railShape,
          railPitchDeg: Math.round((mc.railPitch * 180) / Math.PI),
          speedBps,
          hasPassenger: Boolean(mc.passengerId),
          hopperEnabled: mc.hopperEnabled,
          totalSlots,
          items: mc.items.map((it) => ({
            slot: it.slot,
            id: it.id,
            count: it.count,
            ...(it.customName ? { customName: it.customName } : {}),
          })),
        },
      };
    }

    if (e.kind === 'item' && e.item) {
      return {
        id: e.id,
        kind: e.kind,
        label: `${e.item.itemId.replace(/^minecraft:/, '')} ×${e.item.count}`,
        pos: [Number(e.x.toFixed(2)), Number(e.y.toFixed(2)), Number(e.z.toFixed(2))],
        velocity: [Number(e.vx.toFixed(2)), Number(e.vy.toFixed(2)), Number(e.vz.toFixed(2))],
        item: {
          itemId: e.item.itemId,
          count: e.item.count,
          customName: e.item.customName,
          ageTicks: e.item.ageTicks,
        },
      };
    }

    return {
      id: e.id,
      kind: e.kind,
      label: e.kind,
      pos: [Number(e.x.toFixed(2)), Number(e.y.toFixed(2)), Number(e.z.toFixed(2))],
      velocity: [Number(e.vx.toFixed(2)), Number(e.vy.toFixed(2)), Number(e.vz.toFixed(2))],
    };
  }

  getStats(): SimStatsSnapshot {
    let mobCount = 0;
    let minecartCount = 0;
    let itemEntityCount = 0;
    for (let i = 0; i < this.entities.length; i++) {
      const e = this.entities[i];
      if (e.removed) continue;
      if (e.kind === 'mob') mobCount++;
      else if (e.kind === 'minecart') minecartCount++;
      else if (e.kind === 'item') itemEntityCount++;
    }

    return {
      tick: this.tick,
      elapsedSec: Number((this.tick / 20).toFixed(1)),
      mobCount,
      minecartCount,
      itemEntityCount,
      totalMobsSpawned: this.totalMobsSpawned,
      totalMobsKilled: this.totalMobsKilled,
      totalItemsDropped: this.totalItemsDropped,
      totalItemsCollected: this.containers.totalItemsCollected,
      totalXpCollected: this.totalXpCollected,
      collectedLoot: this.containers.getLootSummary(this.tick),
      spawners: this.config.spawners.map((s) => ({
        id: s.id,
        type: s.type,
        mobLabel: Array.isArray(s.mob) ? s.mob.join(', ') : s.mob,
        enabled: s.enabled,
        intervalTicks: s.intervalTicks,
        totalSpawned: this.railEntities.getSpawnerTotal(s.id),
      })),
    };
  }
}

export type {
  SimBlockInspection,
  SimContainerInspection,
  SimEntity,
  SimEntityInspection,
  SimParticle,
  SimStatsSnapshot,
  SimTickDelta,
  SpawnEntityRequest,
} from './sim-types.ts';
export { MOB_CATALOG, computeContainerComparatorSignal, getContainerSlotCount } from './mob-catalog.ts';
export { dirOffset };
