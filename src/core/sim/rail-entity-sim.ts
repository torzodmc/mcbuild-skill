import type { CanonicalBlockState, HorizontalDir, ResolvedSimSpawner, SimMobType, Vec3 } from '../types.ts';
import type { VoxelGrid } from '../voxel-grid.ts';
import { isAirName } from '../voxel-grid.ts';
import { dirOffset } from '../registry/transform.ts';
import { isFullSolidCube, isRailBlockName } from '../compiler/auto-state.ts';
import { getBlockLightEmission } from '../linter/spatial-linter.ts';
import { getFluidFlowVector, getWaterLevel, isWaterLike } from './fluid-sim.ts';
import { isFireproofItem, MOB_CATALOG } from './mob-catalog.ts';
import type { SimEntity, SimParticle } from './sim-types.ts';

const HORIZONTAL_DIRS: HorizontalDir[] = ['north', 'east', 'south', 'west'];

/**
 * Exact collision height of a block for entities (mobs/items):
 * - Open doors / fence gates / open trapdoors / signs / rails / buttons / flowers / fluids -> 0 (passable!)
 * - Bottom slabs -> 0.5, soul_sand/mud/chest/honey -> 0.875, farmland -> 0.9375, fences/walls -> 1.5
 */
export function getEntityBlockCollisionHeight(state: CanonicalBlockState): number {
  const n = state.name;
  if (isAirName(n)) return 0;
  if (n === 'minecraft:water' || n === 'minecraft:lava' || n === 'minecraft:bubble_column') return 0;
  if (
    isRailBlockName(n) ||
    n === 'minecraft:redstone_wire' ||
    n === 'minecraft:torch' ||
    n === 'minecraft:wall_torch' ||
    n === 'minecraft:soul_torch' ||
    n === 'minecraft:soul_wall_torch' ||
    n === 'minecraft:redstone_torch' ||
    n === 'minecraft:redstone_wall_torch' ||
    n === 'minecraft:lever' ||
    n === 'minecraft:tripwire' ||
    n === 'minecraft:tripwire_hook' ||
    n === 'minecraft:ladder' ||
    n === 'minecraft:vine' ||
    n === 'minecraft:cobweb' ||
    n === 'minecraft:sugar_cane' ||
    n === 'minecraft:wheat' ||
    n === 'minecraft:carrots' ||
    n === 'minecraft:potatoes' ||
    n === 'minecraft:beetroots' ||
    n === 'minecraft:short_grass' ||
    n === 'minecraft:tall_grass' ||
    n === 'minecraft:poppy' ||
    n === 'minecraft:dandelion' ||
    n === 'minecraft:cornflower' ||
    n === 'minecraft:wither_rose' ||
    n === 'minecraft:sweet_berry_bush' ||
    n === 'minecraft:fire' ||
    n === 'minecraft:soul_fire' ||
    n === 'minecraft:kelp' ||
    n === 'minecraft:kelp_plant' ||
    n.endsWith('_sign') ||
    n.endsWith('_wall_sign') ||
    n.endsWith('_hanging_sign') ||
    n.endsWith('_banner') ||
    n.endsWith('_wall_banner') ||
    n.endsWith('_button') ||
    n.endsWith('_pressure_plate') ||
    n.endsWith('_carpet') ||
    n.endsWith('_tulip') ||
    n.endsWith('_sapling')
  ) {
    return 0;
  }
  if (n.endsWith('_door') && state.properties.open === 'true') return 0;
  if (n.endsWith('_fence_gate') && state.properties.open === 'true') return 0;
  if (n.endsWith('_trapdoor')) {
    // Open trapdoor is thin on its side — entities fall right through the gap!
    if (state.properties.open === 'true') return 0;
    return state.properties.half === 'top' ? 1.0 : 0.1875;
  }
  if (n.endsWith('_slab')) {
    return state.properties.type === 'top' || state.properties.type === 'double' ? 1.0 : 0.5;
  }
  if (n.endsWith('_stairs')) {
    return state.properties.half === 'top' ? 1.0 : 0.75;
  }
  if (n.endsWith('_fence') || n.endsWith('_wall') || n.endsWith('_fence_gate')) {
    return 1.5;
  }
  if (n === 'minecraft:soul_sand' || n === 'minecraft:mud' || n === 'minecraft:honey_block' || n === 'minecraft:chest' || n === 'minecraft:trapped_chest') {
    return 0.875;
  }
  if (n === 'minecraft:farmland' || n === 'minecraft:dirt_path') return 0.9375;
  if (n === 'minecraft:campfire' || n === 'minecraft:soul_campfire') return 0.4375;
  if (n === 'minecraft:repeater' || n === 'minecraft:comparator') return 0.125;
  if (n.endsWith('_bed')) return 0.5625;
  return 1.0;
}

/**
 * Mobs treat OPEN trapdoors as full walkable floor (THE core Minecraft mob farm mechanic)!
 */
function isAiWalkableFloor(state: CanonicalBlockState): boolean {
  if (state.name.endsWith('_trapdoor')) return true;
  return getEntityBlockCollisionHeight(state) > 0.1;
}

function getBlockSlipperiness(name: string): number {
  if (name === 'minecraft:blue_ice') return 0.989;
  if (name === 'minecraft:packed_ice' || name === 'minecraft:ice' || name === 'minecraft:frosted_ice') return 0.98;
  if (name === 'minecraft:slime_block') return 0.8;
  return 0.6;
}

/**
 * Rail track geometry definition: entry/exit endpoints in local [0..1] block coordinates + slope pitch!
 */
interface RailTrackSegment {
  p0: [number, number, number];
  p1: [number, number, number];
  pitch: number; // angle along tangent (+PI/4 ascending toward p1)
}

const RAIL_SEGMENTS: Record<string, RailTrackSegment> = {
  north_south: { p0: [0.5, 0.0625, 0.0], p1: [0.5, 0.0625, 1.0], pitch: 0 },
  east_west: { p0: [0.0, 0.0625, 0.5], p1: [1.0, 0.0625, 0.5], pitch: 0 },
  ascending_east: { p0: [0.0, 0.0625, 0.5], p1: [1.0, 1.0625, 0.5], pitch: Math.PI / 4 },
  ascending_west: { p0: [1.0, 0.0625, 0.5], p1: [0.0, 1.0625, 0.5], pitch: Math.PI / 4 },
  ascending_north: { p0: [0.5, 0.0625, 1.0], p1: [0.5, 1.0625, 0.0], pitch: Math.PI / 4 },
  ascending_south: { p0: [0.5, 0.0625, 0.0], p1: [0.5, 1.0625, 1.0], pitch: Math.PI / 4 },
  south_east: { p0: [0.5, 0.0625, 1.0], p1: [1.0, 0.0625, 0.5], pitch: 0 },
  south_west: { p0: [0.5, 0.0625, 1.0], p1: [0.0, 0.0625, 0.5], pitch: 0 },
  north_west: { p0: [0.5, 0.0625, 0.0], p1: [0.0, 0.0625, 0.5], pitch: 0 },
  north_east: { p0: [0.5, 0.0625, 0.0], p1: [1.0, 0.0625, 0.5], pitch: 0 },
};

export interface RailEntitySimCallbacks {
  markDirty: (x: number, y: number, z: number, geom?: boolean, light?: boolean) => void;
  spawnDroppedItem: (pos: [number, number, number], vel: [number, number, number], id: string, count: number, customName?: string) => void;
  spawnMob: (mob: SimMobType, pos: [number, number, number], opts?: { baby?: boolean; woolColor?: string; slimeSize?: 1 | 2 | 4 }) => SimEntity | null;
  spawnParticle: (p: Omit<SimParticle, 'id'>) => void;
  onMobKilled: (mob: SimEntity, xp: number) => void;
  rngNext: () => number;
}

export class RailAndEntitySimulator {
  private readonly grid: VoxelGrid;
  private readonly maxEntities: number;
  private readonly randomTickSpeed: number;
  private readonly mobGriefing: boolean;
  private readonly spawnerTimers = new Map<string, number>();
  private readonly spawnerCounts = new Map<string, number>();

  constructor(
    grid: VoxelGrid,
    opts?: { maxEntities?: number; randomTickSpeed?: number; mobGriefing?: boolean }
  ) {
    this.grid = grid;
    this.maxEntities = opts?.maxEntities ?? 120;
    this.randomTickSpeed = opts?.randomTickSpeed ?? 30;
    this.mobGriefing = opts?.mobGriefing ?? true;
  }

  getSpawnerTotal(id: string): number {
    return this.spawnerCounts.get(id) ?? 0;
  }

  /**
   * Checks whether a mob of size (w, h) fits with unobstructed clearance at (cx, footY, cz).
   */
  private hasMobClearance(cx: number, footY: number, cz: number, w: number, h: number): boolean {
    const hw = w * 0.45;
    const minX = Math.floor(cx - hw);
    const maxX = Math.floor(cx + hw);
    const minZ = Math.floor(cz - hw);
    const maxZ = Math.floor(cz + hw);
    const minY = Math.floor(footY + 0.05);
    const maxY = Math.floor(footY + h - 0.05);

    for (let by = minY; by <= maxY; by++) {
      for (let bz = minZ; bz <= maxZ; bz++) {
        for (let bx = minX; bx <= maxX; bx++) {
          if (!this.grid.inBounds(bx, by, bz)) return false;
          const st = this.grid.get(bx, by, bz);
          const colH = getEntityBlockCollisionHeight(st);
          if (colH <= 0) continue;
          const topY = by + colH;
          const botY =
            st.name.endsWith('_slab') && st.properties.type === 'top'
              ? by + 0.5
              : st.name.endsWith('_trapdoor') && st.properties.open !== 'true' && st.properties.half === 'top'
                ? by + 0.8125
                : by;
          if (topY > footY + 0.05 && botY < footY + h - 0.05) {
            return false;
          }
        }
      }
    }
    return true;
  }

  /**
   * Computes approximate local block light at (x, y, z) by scanning emitters within Manhattan 14 blocks (fast dark-room check!).
   */
  private sampleLocalBlockLight(x: number, y: number, z: number): number {
    let maxL = 0;
    const r = 10;
    const x0 = Math.max(0, x - r);
    const x1 = Math.min(this.grid.size[0] - 1, x + r);
    const y0 = Math.max(0, y - 6);
    const y1 = Math.min(this.grid.size[1] - 1, y + 6);
    const z0 = Math.max(0, z - r);
    const z1 = Math.min(this.grid.size[2] - 1, z + r);
    for (let cy = y0; cy <= y1; cy++) {
      for (let cz = z0; cz <= z1; cz++) {
        for (let cx = x0; cx <= x1; cx++) {
          const emit = getBlockLightEmission(this.grid.get(cx, cy, cz));
          if (emit <= 0) continue;
          const dist = Math.abs(cx - x) + Math.abs(cy - y) + Math.abs(cz - z);
          if (emit - dist > maxL) maxL = emit - dist;
        }
      }
    }
    return maxL;
  }

  private isSpawnableFloorBlock(state: CanonicalBlockState): boolean {
    const n = state.name;
    if (isAirName(n)) return false;
    if (n === 'minecraft:glass' || n.endsWith('_stained_glass') || n === 'minecraft:tinted_glass') return false;
    if (n.endsWith('_leaves') || n.endsWith('_carpet') || n.endsWith('_button') || n === 'minecraft:bedrock') return false;
    if (n === 'minecraft:water' || n === 'minecraft:lava' || n === 'minecraft:bubble_column') return false;
    if (n.endsWith('_slab')) return state.properties.type === 'top' || state.properties.type === 'double';
    if (n.endsWith('_stairs')) return state.properties.half === 'top';
    return isFullSolidCube(state);
  }

  /**
   * Runs configured spawners (`point`, `zone`, `dark_room`, `villager_golem`, `cage`) AND automatic `minecraft:spawner` blocks!
   */
  tickSpawners(
    tick: number,
    spawners: ResolvedSimSpawner[],
    entities: SimEntity[],
    cb: RailEntitySimCallbacks,
    forceSpawnerId?: string
  ): void {
    const activeMobs = entities.filter((e) => !e.removed && e.kind === 'mob');
    if (activeMobs.length >= this.maxEntities) return;

    // 1. Auto-detect minecraft:spawner cage blocks in grid if not already covered
    const effectiveSpawners: ResolvedSimSpawner[] = [...spawners];
    this.grid.forEachNonAir((x, y, z, st) => {
      if (st.name !== 'minecraft:spawner') return;
      const te = this.grid.getTileEntity(x, y, z);
      const id = `cage_${x}_${y}_${z}`;
      if (!effectiveSpawners.some((s) => s.id === id)) {
        effectiveSpawners.push({
          id,
          type: 'cage',
          mob: (te?.spawnerMob as SimMobType) ?? 'zombie',
          pos: [x, y, z],
          intervalTicks: 100,
          count: 1,
          maxNearby: 6,
          enabled: true,
        });
      }
    });

    for (const sp of effectiveSpawners) {
      if (!sp.enabled && forceSpawnerId !== sp.id) continue;
      if (forceSpawnerId && forceSpawnerId !== sp.id) continue;

      const prevTimer = this.spawnerTimers.get(sp.id) ?? Math.max(0, sp.intervalTicks - 20);
      const nextTimer = forceSpawnerId === sp.id ? sp.intervalTicks : prevTimer + 1;
      if (nextTimer < sp.intervalTicks) {
        this.spawnerTimers.set(sp.id, nextTimer);
        continue;
      }
      this.spawnerTimers.set(sp.id, 0);

      // Count nearby mobs matching spawner region
      const center = sp.pos
        ? sp.pos
        : sp.from && sp.to
          ? [
              (sp.from[0] + sp.to[0]) * 0.5,
              (sp.from[1] + sp.to[1]) * 0.5,
              (sp.from[2] + sp.to[2]) * 0.5,
            ]
          : [this.grid.size[0] * 0.5, this.grid.size[1] * 0.5, this.grid.size[2] * 0.5];

      const nearby = activeMobs.filter(
        (m) =>
          Math.abs(m.x - center[0]) <= 18 &&
          Math.abs(m.y - center[1]) <= 18 &&
          Math.abs(m.z - center[2]) <= 18
      ).length;
      if (nearby >= sp.maxNearby) continue;

      const pickMob = (): SimMobType =>
        Array.isArray(sp.mob)
          ? sp.mob[Math.floor(cb.rngNext() * sp.mob.length)]
          : sp.mob;

      if (sp.type === 'villager_golem') {
        // Require >= 3 villagers + no existing iron golem within 16b!
        const golemsNearby = activeMobs.filter(
          (m) =>
            m.mob?.mobType === 'iron_golem' &&
            Math.hypot(m.x - center[0], m.y - center[1], m.z - center[2]) <= 18
        ).length;
        if (golemsNearby > 0) continue;

        const villagers = activeMobs.filter((m) => m.mob?.mobType === 'villager');
        const zombies = activeMobs.filter((m) => m.mob?.mobType === 'zombie');
        const scaredCount = villagers.filter((v) =>
          zombies.some((z) => Math.hypot(v.x - z.x, v.y - z.y, v.z - z.z) <= 10)
        ).length;
        if (villagers.length < 3 || (zombies.length > 0 && scaredCount < 1)) continue;

        const minX = sp.from ? Math.min(sp.from[0], sp.to?.[0] ?? sp.from[0]) : Math.max(1, Math.floor(center[0] - 6));
        const maxX = sp.to ? Math.max(sp.from?.[0] ?? sp.to[0], sp.to[0]) : Math.min(this.grid.size[0] - 2, Math.floor(center[0] + 6));
        const minY = sp.from ? Math.min(sp.from[1], sp.to?.[1] ?? sp.from[1]) : Math.max(1, Math.floor(center[1] - 4));
        const maxY = sp.to ? Math.max(sp.from?.[1] ?? sp.to[1], sp.to[1]) : Math.min(this.grid.size[1] - 4, Math.floor(center[1] + 6));
        const minZ = sp.from ? Math.min(sp.from[2], sp.to?.[2] ?? sp.from[2]) : Math.max(1, Math.floor(center[2] - 6));
        const maxZ = sp.to ? Math.max(sp.from?.[2] ?? sp.to[2], sp.to[2]) : Math.min(this.grid.size[2] - 2, Math.floor(center[2] + 6));

        for (let attempt = 0; attempt < 24; attempt++) {
          const sx = minX + Math.floor(cb.rngNext() * (maxX - minX + 1));
          const sy = minY + Math.floor(cb.rngNext() * (maxY - minY + 1));
          const sz = minZ + Math.floor(cb.rngNext() * (maxZ - minZ + 1));
          if (!this.grid.inBounds(sx, sy, sz) || sy <= 0) continue;
          if (!this.isSpawnableFloorBlock(this.grid.get(sx, sy - 1, sz))) continue;
          const atFeet = this.grid.get(sx, sy, sz);
          if (!isAirName(atFeet.name) && !isWaterLike(atFeet)) continue;
          if (!this.hasMobClearance(sx + 0.5, sy, sz + 0.5, 1.4, 2.7)) continue;
          const spawned = cb.spawnMob('iron_golem', [sx + 0.5, sy, sz + 0.5]);
          if (spawned) {
            this.spawnerCounts.set(sp.id, (this.spawnerCounts.get(sp.id) ?? 0) + 1);
            break;
          }
        }
        continue;
      }

      for (let c = 0; c < sp.count; c++) {
        if (entities.filter((e) => !e.removed && e.kind === 'mob').length >= this.maxEntities) break;
        const mobType = pickMob();
        const spec = MOB_CATALOG[mobType];
        const w = sp.baby ? spec.babyWidth : spec.width;
        const h = sp.baby ? spec.babyHeight : spec.height;

        if (sp.type === 'point' && sp.pos) {
          const px = sp.pos[0] + 0.5;
          const py = sp.pos[1];
          const pz = sp.pos[2] + 0.5;
          const spawned = cb.spawnMob(mobType, [px, py, pz], { baby: sp.baby, woolColor: sp.woolColor });
          if (spawned) this.spawnerCounts.set(sp.id, (this.spawnerCounts.get(sp.id) ?? 0) + 1);
          continue;
        }

        const minX = sp.type === 'cage' && sp.pos
          ? Math.max(0, sp.pos[0] - 4)
          : sp.from && sp.to
            ? Math.min(sp.from[0], sp.to[0])
            : 1;
        const maxX = sp.type === 'cage' && sp.pos
          ? Math.min(this.grid.size[0] - 1, sp.pos[0] + 4)
          : sp.from && sp.to
            ? Math.max(sp.from[0], sp.to[0])
            : this.grid.size[0] - 2;
        const minY = sp.type === 'cage' && sp.pos
          ? Math.max(1, sp.pos[1] - 1)
          : sp.from && sp.to
            ? Math.min(sp.from[1], sp.to[1])
            : 1;
        const maxY = sp.type === 'cage' && sp.pos
          ? Math.min(this.grid.size[1] - 2, sp.pos[1] + 1)
          : sp.from && sp.to
            ? Math.max(sp.from[1], sp.to[1])
            : this.grid.size[1] - 2;
        const minZ = sp.type === 'cage' && sp.pos
          ? Math.max(0, sp.pos[2] - 4)
          : sp.from && sp.to
            ? Math.min(sp.from[2], sp.to[2])
            : 1;
        const maxZ = sp.type === 'cage' && sp.pos
          ? Math.min(this.grid.size[2] - 1, sp.pos[2] + 4)
          : sp.from && sp.to
            ? Math.max(sp.from[2], sp.to[2])
            : this.grid.size[2] - 2;

        for (let attempt = 0; attempt < 20; attempt++) {
          const sx = minX + Math.floor(cb.rngNext() * (maxX - minX + 1));
          const sy = minY + Math.floor(cb.rngNext() * (maxY - minY + 1));
          const sz = minZ + Math.floor(cb.rngNext() * (maxZ - minZ + 1));
          if (!this.grid.inBounds(sx, sy, sz) || sy <= 0) continue;

          if (sp.type === 'dark_room' || sp.requireSolidFloor) {
            if (!this.isSpawnableFloorBlock(this.grid.get(sx, sy - 1, sz))) continue;
          }
          if (sp.type === 'dark_room' || sp.lightMax !== undefined) {
            const maxL = sp.lightMax ?? 0;
            if (this.sampleLocalBlockLight(sx, sy, sz) > maxL) continue;
          }
          if (!this.hasMobClearance(sx + 0.5, sy, sz + 0.5, w, h)) continue;

          const spawned = cb.spawnMob(mobType, [sx + 0.5, sy, sz + 0.5], {
            baby: sp.baby,
            woolColor: sp.woolColor,
          });
          if (spawned) {
            this.spawnerCounts.set(sp.id, (this.spawnerCounts.get(sp.id) ?? 0) + 1);
            break;
          }
        }
      }
    }
    void tick;
  }

  /**
   * Advances all Minecarts, Mobs, Dropped Items, Moving Pistons, and Primed TNT by 1 game tick!
   */
  tickEntities(
    tick: number,
    entities: SimEntity[],
    cb: RailEntitySimCallbacks
  ): void {
    const byId = new Map<string, SimEntity>();
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (!e.removed) byId.set(e.id, e);
    }

    // 1. Save previous positions for smooth 60 FPS render interpolation
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (e.removed) continue;
      e.prevX = e.x;
      e.prevY = e.y;
      e.prevZ = e.z;
      e.prevYaw = e.yaw;
      if (e.movingPiston) {
        e.movingPiston.prevProgress = e.movingPiston.progress;
        e.movingPiston.progress = Math.min(1, e.movingPiston.progress + 0.5);
      }
    }

    // 2. Tick Minecarts (rail following, 45° ascending slopes, curves, powered boosts, activator eject, mob boarding!)
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (e.removed || e.kind !== 'minecart' || !e.minecart) continue;
      this.tickMinecart(tick, e, entities, byId, cb);
    }

    // 3. Tick Mobs (AI, physics, open trapdoor walk-off, bubble columns, fall damage, lava blade, hazards, death & loot!)
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (e.removed || e.kind !== 'mob' || !e.mob) continue;
      this.tickMob(tick, e, entities, byId, cb);
    }

    // 4. Tick Dropped Item Entities (gravity, water/bubble/ice transport, stack merging, lava/cactus burn, despawn!)
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (e.removed || e.kind !== 'item' || !e.item) continue;
      this.tickItemEntity(tick, e, entities, cb);
    }

    // 5. Tick Primed TNT (80gt fuse -> visual smoke/sparkle pop, safe non-griefing or light particle burst)
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (e.removed || e.kind !== 'tnt') continue;
      e.vy -= 0.04;
      e.x += e.vx;
      e.y += e.vy;
      e.z += e.vz;
      if (e.y < 1) {
        e.y = 1;
        e.vy = 0;
      }
      e.tntFuse = (e.tntFuse ?? 80) - 1;
      if (e.tntFuse <= 0) {
        e.removed = true;
        for (let k = 0; k < 14; k++) {
          cb.spawnParticle({
            kind: 'smoke',
            x: e.x + (cb.rngNext() - 0.5) * 1.4,
            y: e.y + 0.5 + cb.rngNext() * 1.2,
            z: e.z + (cb.rngNext() - 0.5) * 1.4,
            vx: (cb.rngNext() - 0.5) * 0.25,
            vy: 0.08 + cb.rngNext() * 0.14,
            vz: (cb.rngNext() - 0.5) * 0.25,
            age: 0,
            maxAge: 22,
            size: 0.35,
            r: 0.9,
            g: 0.85,
            b: 0.8,
          });
        }
      }
    }

    // 6. Prune removed entities
    for (let i = entities.length - 1; i >= 0; i--) {
      if (entities[i].removed) entities.splice(i, 1);
    }
  }

  private tickMinecart(
    tick: number,
    cart: SimEntity,
    entities: SimEntity[],
    byId: Map<string, SimEntity>,
    cb: RailEntitySimCallbacks
  ): void {
    const mc = cart.minecart!;
    let bx = Math.floor(cart.x);
    let by = Math.floor(cart.y);
    let bz = Math.floor(cart.z);

    // Also check rail 1 block below (coming off top of ascending rail!)
    if (
      (!this.grid.inBounds(bx, by, bz) || !isRailBlockName(this.grid.getName(bx, by, bz))) &&
      this.grid.inBounds(bx, by - 1, bz) &&
      isRailBlockName(this.grid.getName(bx, by - 1, bz))
    ) {
      by -= 1;
    }

    const onRail = this.grid.inBounds(bx, by, bz) && isRailBlockName(this.grid.getName(bx, by, bz));
    if (onRail) {
      const railSt = this.grid.get(bx, by, bz);
      const shape = railSt.properties.shape || 'north_south';
      mc.railShape = shape;
      const seg = RAIL_SEGMENTS[shape] ?? RAIL_SEGMENTS.north_south;

      // Tangent vector from p0 -> p1
      const tx = seg.p1[0] - seg.p0[0];
      const ty = seg.p1[1] - seg.p0[1];
      const tz = seg.p1[2] - seg.p0[2];
      const tLen = Math.hypot(tx, tz) || 1;
      const ux = tx / tLen;
      const uz = tz / tLen;

      // Slope gravity: ascending rails pull downhill unless powered!
      if (shape === 'ascending_east') cart.vx -= 0.0078125;
      else if (shape === 'ascending_west') cart.vx += 0.0078125;
      else if (shape === 'ascending_south') cart.vz -= 0.0078125;
      else if (shape === 'ascending_north') cart.vz += 0.0078125;

      // Project horizontal velocity onto track direction (preserving speed cleanly through curves!)
      const rawSpeed = Math.hypot(cart.vx, cart.vz);
      const dot = cart.vx * ux + cart.vz * uz;
      const sign = dot >= 0 ? 1 : -1;
      let speed = rawSpeed;

      // Powered Rail boost / unpowered brake!
      if (railSt.name === 'minecraft:powered_rail') {
        if (railSt.properties.powered === 'true') {
          if (speed > 0.01) {
            speed = Math.min(0.4, speed + 0.06);
          } else {
            // Stationary powered rail next to solid bumper launches away from bumper!
            const p0BlockX = bx + (ux > 0.5 ? -1 : ux < -0.5 ? 1 : 0);
            const p0BlockZ = bz + (uz > 0.5 ? -1 : uz < -0.5 ? 1 : 0);
            const p1BlockX = bx + (ux > 0.5 ? 1 : ux < -0.5 ? -1 : 0);
            const p1BlockZ = bz + (uz > 0.5 ? 1 : uz < -0.5 ? -1 : 0);
            const solidP0 = this.grid.inBounds(p0BlockX, by, p0BlockZ) && isFullSolidCube(this.grid.get(p0BlockX, by, p0BlockZ));
            const solidP1 = this.grid.inBounds(p1BlockX, by, p1BlockZ) && isFullSolidCube(this.grid.get(p1BlockX, by, p1BlockZ));
            if (solidP0 && !solidP1) {
              cart.vx = ux * 0.25;
              cart.vz = uz * 0.25;
              speed = 0.25;
            } else if (solidP1 && !solidP0) {
              cart.vx = -ux * 0.25;
              cart.vz = -uz * 0.25;
              speed = 0.25;
            } else {
              speed = 0.22;
            }
          }
        } else {
          // Unpowered powered rail acts as strong brake
          speed = speed < 0.03 ? 0 : speed * 0.5;
        }
      } else {
        // Gentle rail drag
        speed = Math.min(0.4, speed * (mc.passengerId ? 0.996 : 0.96));
      }

      // Apply velocity along track tangent
      const dirSign = rawSpeed > 0.005 ? sign : (cart.vx * ux + cart.vz * uz >= 0 ? 1 : -1);
      cart.vx = ux * speed * dirSign;
      cart.vz = uz * speed * dirSign;

      // Advance along track
      let nx = cart.x + cart.vx;
      let nz = cart.z + cart.vz;

      // Check solid bumper collision ahead -> reverse cleanly (shuttle loop!)
      const nextBx = Math.floor(nx + Math.sign(cart.vx) * 0.35);
      const nextBz = Math.floor(nz + Math.sign(cart.vz) * 0.35);
      const climbY =
        (shape === 'ascending_east' && cart.vx > 0) ||
        (shape === 'ascending_west' && cart.vx < 0) ||
        (shape === 'ascending_south' && cart.vz > 0) ||
        (shape === 'ascending_north' && cart.vz < 0)
          ? by + 1
          : by;
      if (
        (nextBx !== bx || nextBz !== bz) &&
        (!this.grid.inBounds(nextBx, climbY, nextBz) ||
          (isFullSolidCube(this.grid.get(nextBx, climbY, nextBz)) &&
            !isRailBlockName(this.grid.getName(nextBx, climbY, nextBz))))
      ) {
        cart.vx = -cart.vx * 0.85;
        cart.vz = -cart.vz * 0.85;
        nx = cart.x + cart.vx;
        nz = cart.z + cart.vz;
      }

      // Snap perpendicularly onto rail centerline & exact Y along 45-degree slope!
      const lx = nx - bx;
      const lz = nz - bz;
      const segDx = seg.p1[0] - seg.p0[0];
      const segDz = seg.p1[2] - seg.p0[2];
      const segLenSq = segDx * segDx + segDz * segDz || 1;
      let t = ((lx - seg.p0[0]) * segDx + (lz - seg.p0[2]) * segDz) / segLenSq;
      const clampedT = Math.max(0, Math.min(1, t));

      // Keep lateral alignment tight on straight/ascending rails while allowing smooth crossing into next block
      const targetX = bx + seg.p0[0] + segDx * t;
      const targetZ = bz + seg.p0[2] + segDz * t;
      cart.x = cart.x + (targetX - cart.x) * 0.65 + (nx - cart.x) * 0.35;
      cart.z = cart.z + (targetZ - cart.z) * 0.65 + (nz - cart.z) * 0.35;
      cart.y = by + seg.p0[1] + ty * clampedT;
      cart.vy = 0;
      cart.onGround = true;

      // Smooth yaw & 45° slope pitch for 3D rendering!
      if (speed > 0.008) {
        cart.yaw = Math.atan2(cart.vx, cart.vz);
      } else {
        cart.yaw = Math.atan2(ux, uz);
      }
      // Pitch: +PI/4 when nose faces uphill, -PI/4 when nose faces downhill!
      if (seg.pitch > 0) {
        const moveDotSlope = Math.sin(cart.yaw) * ux + Math.cos(cart.yaw) * uz;
        mc.railPitch = moveDotSlope >= 0 ? Math.PI / 4 : -Math.PI / 4;
      } else {
        mc.railPitch = 0;
      }

      // Activator Rail effects!
      if (railSt.name === 'minecraft:activator_rail') {
        const powered = railSt.properties.powered === 'true';
        if (mc.variant === 'hopper_minecart') {
          mc.hopperEnabled = !powered;
        }
        if (powered && mc.passengerId) {
          const rider = byId.get(mc.passengerId);
          if (rider?.mob) {
            rider.mob.ridingEntityId = null;
            rider.mob.mountCooldown = 25;
            rider.y = cart.y + 0.9;
            rider.vy = 0.25;
            rider.vx = cart.vx * 0.4;
            rider.vz = cart.vz * 0.4;
          }
          mc.passengerId = null;
        }
      }
    } else {
      // Off-rail gravity & ground friction
      mc.railShape = 'off_rail';
      mc.railPitch = 0;
      cart.vy -= 0.04;
      cart.vx *= 0.9;
      cart.vz *= 0.9;
      cart.x += cart.vx;
      cart.y += cart.vy;
      cart.z += cart.vz;

      const fx = Math.floor(cart.x);
      const fy = Math.floor(cart.y);
      const fz = Math.floor(cart.z);
      if (this.grid.inBounds(fx, fy, fz)) {
        const colH = getEntityBlockCollisionHeight(this.grid.get(fx, fy, fz));
        if (colH > 0 && cart.y < fy + colH) {
          cart.y = fy + colH;
          cart.vy = 0;
          cart.onGround = true;
        }
      }
    }

    // Automatic Mob Boarding into empty normal minecart!
    if (mc.variant === 'minecart' && !mc.passengerId) {
      for (let j = 0; j < entities.length; j++) {
        const m = entities[j];
        if (m.removed || m.kind !== 'mob' || !m.mob || m.mob.deathTicks > 0) continue;
        if (m.mob.ridingEntityId || m.mob.mountCooldown > 0) continue;
        const spec = MOB_CATALOG[m.mob.mobType];
        if (!spec.canRideMinecart) continue;
        if (
          Math.abs(m.x - cart.x) <= 0.85 &&
          Math.abs(m.z - cart.z) <= 0.85 &&
          Math.abs(m.y - cart.y) <= 0.85
        ) {
          mc.passengerId = m.id;
          m.mob.ridingEntityId = cart.id;
          m.mob.aiGoal = 'riding';
          m.mob.fallDistance = 0;
          break;
        }
      }
    }

    // Lock passenger neatly inside minecart seat!
    if (mc.passengerId) {
      const rider = byId.get(mc.passengerId);
      if (!rider || rider.removed || (rider.mob && rider.mob.deathTicks > 0)) {
        mc.passengerId = null;
      } else {
        rider.x = cart.x;
        rider.y = cart.y + 0.16;
        rider.z = cart.z;
        rider.vx = cart.vx;
        rider.vy = cart.vy;
        rider.vz = cart.vz;
        rider.yaw = cart.yaw;
        rider.onGround = true;
        if (rider.mob) rider.mob.fallDistance = 0;
      }
    }
    void tick;
    void cb;
  }

  private damageMob(
    mob: SimEntity,
    amount: number,
    byFire: boolean,
    cb: RailEntitySimCallbacks
  ): void {
    const m = mob.mob!;
    if (m.deathTicks > 0 || m.hurtTicks > 0 || amount <= 0) return;
    m.hp = Math.max(0, m.hp - amount);
    m.hurtTicks = 10; // 0.5s invulnerability frames (Java exact)
    if (byFire) m.fireTicks = Math.max(m.fireTicks, 60);

    if (m.hp <= 0) {
      m.deathTicks = 1;
      // Drop authentic Minecraft loot immediately at mob death location!
      const spec = MOB_CATALOG[m.mobType];
      const onFire = byFire || m.fireTicks > 0;
      const isBaby = m.baby;
      if (!isBaby || spec.hostile) {
        for (const entry of spec.loot) {
          if (entry.requireUnsheared && m.sheared) continue;
          if (entry.chance !== undefined && cb.rngNext() > entry.chance) continue;
          const cnt =
            entry.min === entry.max
              ? entry.min
              : entry.min + Math.floor(cb.rngNext() * (entry.max - entry.min + 1));
          if (cnt <= 0) continue;
          let itemId = onFire && entry.cookedItem ? entry.cookedItem : entry.item;
          if (itemId === 'minecraft:white_wool' && m.woolColor) {
            itemId = `minecraft:${m.woolColor}_wool`;
          }
          cb.spawnDroppedItem(
            [mob.x, mob.y + 0.35, mob.z],
            [(cb.rngNext() - 0.5) * 0.14, 0.16, (cb.rngNext() - 0.5) * 0.14],
            itemId,
            cnt
          );
        }
      }
      const xp =
        spec.xpMax > spec.xpMin
          ? spec.xpMin + Math.floor(cb.rngNext() * (spec.xpMax - spec.xpMin + 1))
          : spec.xpMin;
      cb.onMobKilled(mob, xp);

      // Slime splitting: large (4) -> 2 medium (2), medium (2) -> 2 small (1)
      if (m.mobType === 'slime' && (m.slimeSize ?? 1) > 1) {
        const nextSize = (m.slimeSize === 4 ? 2 : 1) as 1 | 2;
        for (let s = 0; s < 2; s++) {
          cb.spawnMob('slime', [mob.x + (s === 0 ? -0.3 : 0.3), mob.y + 0.2, mob.z], {
            slimeSize: nextSize,
          });
        }
      }
    }
  }

  private tickMob(
    tick: number,
    mob: SimEntity,
    entities: SimEntity[],
    byId: Map<string, SimEntity>,
    cb: RailEntitySimCallbacks
  ): void {
    const m = mob.mob!;
    const spec = MOB_CATALOG[m.mobType];

    if (m.hurtTicks > 0) m.hurtTicks--;
    if (m.mountCooldown > 0) m.mountCooldown--;

    // Dying tilt animation (12 ticks then poof smoke!)
    if (m.deathTicks > 0) {
      m.deathTicks++;
      if (m.deathTicks >= 12) {
        mob.removed = true;
        for (let k = 0; k < 8; k++) {
          cb.spawnParticle({
            kind: 'smoke',
            x: mob.x + (cb.rngNext() - 0.5) * m.width,
            y: mob.y + cb.rngNext() * m.height,
            z: mob.z + (cb.rngNext() - 0.5) * m.width,
            vx: (cb.rngNext() - 0.5) * 0.04,
            vy: 0.04 + cb.rngNext() * 0.04,
            vz: (cb.rngNext() - 0.5) * 0.04,
            age: 0,
            maxAge: 16,
            size: 0.28,
            r: 0.92,
            g: 0.92,
            b: 0.95,
          });
        }
      }
      return;
    }

    // Check fluid/block hazards across full mob AABB footprint (essential for wide 1.4b Iron Golems & Spiders!)
    const bx = Math.floor(mob.x);
    const bz = Math.floor(mob.z);
    const footBy = Math.floor(mob.y + 0.05);
    const midBy = Math.floor(mob.y + m.height * 0.5);
    const headBy = Math.floor(mob.y + m.height - 0.12);

    const feetSt = this.grid.inBounds(bx, footBy, bz) ? this.grid.get(bx, footBy, bz) : null;
    const midSt = this.grid.inBounds(bx, midBy, bz) ? this.grid.get(bx, midBy, bz) : null;
    const headSt = this.grid.inBounds(bx, headBy, bz) ? this.grid.get(bx, headBy, bz) : null;

    let anyWater = Boolean((feetSt && isWaterLike(feetSt)) || (midSt && isWaterLike(midSt)));
    let waterSampleX = bx;
    let waterSampleZ = bz;
    if (!anyWater) {
      const hwF = m.width * 0.44;
      const samplePts: Array<[number, number]> = [
        [Math.floor(mob.x - hwF), Math.floor(mob.z - hwF)],
        [Math.floor(mob.x + hwF), Math.floor(mob.z - hwF)],
        [Math.floor(mob.x - hwF), Math.floor(mob.z + hwF)],
        [Math.floor(mob.x + hwF), Math.floor(mob.z + hwF)],
      ];
      for (const [sx, sz] of samplePts) {
        if (this.grid.inBounds(sx, footBy, sz) && isWaterLike(this.grid.get(sx, footBy, sz))) {
          anyWater = true;
          waterSampleX = sx;
          waterSampleZ = sz;
          break;
        }
      }
    }
    mob.inWater = anyWater;
    mob.inLava = Boolean(
      (feetSt && feetSt.name === 'minecraft:lava') ||
        (midSt && midSt.name === 'minecraft:lava') ||
        (headSt && headSt.name === 'minecraft:lava')
    );

    // 1. Lava & Fire damage (exact Java lava blade: Iron Golem head at y+2 touches lava while babies/loot below stay dry!)
    if (mob.inLava && !spec.fireImmune) {
      m.fireTicks = 300;
      this.damageMob(mob, 4, true, cb);
      if (tick % 4 === 0) {
        cb.spawnParticle({
          kind: 'flame',
          x: mob.x + (cb.rngNext() - 0.5) * m.width,
          y: mob.y + m.height * 0.7,
          z: mob.z + (cb.rngNext() - 0.5) * m.width,
          vx: 0,
          vy: 0.05,
          vz: 0,
          age: 0,
          maxAge: 10,
          size: 0.16,
          r: 1.0,
          g: 0.45,
          b: 0.1,
        });
      }
    }
    if (m.fireTicks > 0) {
      if (mob.inWater) {
        m.fireTicks = 0;
      } else {
        m.fireTicks--;
        if (!spec.fireImmune && m.fireTicks % 20 === 0) {
          this.damageMob(mob, 1, true, cb);
        }
      }
    }

    // 2. Campfire, Magma, Cactus, Wither Rose, Sweet Berry Bush, Water-damage (Enderman/Blaze/Snow Golem)
    if (feetSt) {
      if (feetSt.name === 'minecraft:campfire' && feetSt.properties.lit !== 'false' && !spec.fireImmune) {
        this.damageMob(mob, 1, true, cb);
      } else if (feetSt.name === 'minecraft:soul_campfire' && feetSt.properties.lit !== 'false' && !spec.fireImmune) {
        this.damageMob(mob, 2, true, cb);
      } else if (feetSt.name === 'minecraft:wither_rose' && !spec.witherImmune) {
        if (tick % 40 === 0) this.damageMob(mob, 1, false, cb);
      } else if (feetSt.name === 'minecraft:sweet_berry_bush') {
        if (Math.hypot(mob.vx, mob.vz) > 0.02) this.damageMob(mob, 1, false, cb);
      }
    }
    // Check block directly under feet for magma_block
    if (footBy > 0 && this.grid.inBounds(bx, footBy - 1, bz)) {
      const belowSt = this.grid.get(bx, footBy - 1, bz);
      if (belowSt.name === 'minecraft:magma_block' && !spec.fireImmune) {
        this.damageMob(mob, 1, false, cb);
      }
    }
    // Check horizontal adjacency for cactus
    for (const d of HORIZONTAL_DIRS) {
      const [dx, , dz] = dirOffset(d);
      if (this.grid.inBounds(bx + dx, footBy, bz + dz) && this.grid.getName(bx + dx, footBy, bz + dz) === 'minecraft:cactus') {
        if (Math.abs(mob.x - (bx + dx + 0.5)) < m.width * 0.5 + 0.5 && Math.abs(mob.z - (bz + dz + 0.5)) < m.width * 0.5 + 0.5) {
          this.damageMob(mob, 1, false, cb);
        }
      }
    }
    if (mob.inWater && spec.waterDamages) {
      this.damageMob(mob, 1, false, cb);
    }

    // Drowning
    if (headSt && isWaterLike(headSt) && !spec.drownImmune) {
      m.airTicks = Math.max(0, m.airTicks - 1);
      if (m.airTicks === 0 && tick % 20 === 0) this.damageMob(mob, 2, false, cb);
    } else {
      m.airTicks = 300;
    }

    // Suffocation if head inside full opaque cube
    if (headSt && isFullSolidCube(headSt) && !headSt.name.includes('glass') && !headSt.name.endsWith('_leaves')) {
      this.damageMob(mob, 1, false, cb);
    }

    // Entity cramming (>= 24 entities overlapping same spot -> 6 HP / 10gt!)
    if (tick % 10 === 0) {
      let overlap = 0;
      for (let j = 0; j < entities.length; j++) {
        const other = entities[j];
        if (other === mob || other.removed || (other.kind !== 'mob' && other.kind !== 'minecart')) continue;
        if (
          Math.abs(other.x - mob.x) < 0.7 &&
          Math.abs(other.z - mob.z) < 0.7 &&
          Math.abs(other.y - mob.y) < 1.2
        ) {
          overlap++;
        }
      }
      if (overlap >= 23) {
        this.damageMob(mob, 6, false, cb);
      }
    }

    // If riding a minecart, skip walking/gravity physics!
    if (m.ridingEntityId && byId.has(m.ridingEntityId)) {
      return;
    } else if (m.ridingEntityId) {
      m.ridingEntityId = null;
    }

    // Special Passive Farm Behaviors
    // Sheep eats grass_block -> turns to dirt & regrows wool! (Classic Observer + Dispenser Shears Wool Farm!)
    if (m.mobType === 'sheep' && this.mobGriefing && mob.onGround && footBy > 0) {
      if (m.sheared && this.grid.inBounds(bx, footBy - 1, bz) && this.grid.getName(bx, footBy - 1, bz) === 'minecraft:grass_block') {
        if (cb.rngNext() < 0.035) {
          this.grid.set(bx, footBy - 1, bz, { name: 'minecraft:dirt', properties: {} });
          cb.markDirty(bx, footBy - 1, bz, false, false);
          m.sheared = false;
          m.aiGoal = 'eat_grass';
        }
      }
    }

    // Chicken egg laying (faster demo cadence than 6000gt so chicken farms visibly produce!)
    if (m.mobType === 'chicken' && !m.baby) {
      m.eggTimer = (m.eggTimer ?? 240) - 1;
      if (m.eggTimer <= 0) {
        m.eggTimer = 240 + Math.floor(cb.rngNext() * 120);
        cb.spawnDroppedItem([mob.x, mob.y + 0.3, mob.z], [0, 0.1, 0], 'minecraft:egg', 1);
      }
    }

    // AI Steering (fleeing cats/zombies, chasing endermites/turtle_eggs, walking off open trapdoors!)
    let moveDesired = false;
    let speed = spec.walkSpeed;

    if (!m.sitting) {
      m.aiTimer--;
      let overrideGoal = false;

      // Creeper flees Cat within 6 blocks!
      if (m.mobType === 'creeper') {
        const cat = entities.find(
          (o) => !o.removed && o.mob?.mobType === 'cat' && Math.hypot(o.x - mob.x, o.y - mob.y, o.z - mob.z) <= 6.5
        );
        if (cat) {
          m.targetYaw = Math.atan2(mob.x - cat.x, mob.z - cat.z);
          m.aiGoal = 'flee';
          moveDesired = true;
          speed *= 1.25;
          overrideGoal = true;
        }
      }

      // Villager panics from Zombie within 8 blocks!
      if (m.mobType === 'villager') {
        const zmb = entities.find(
          (o) => !o.removed && o.mob?.mobType === 'zombie' && Math.hypot(o.x - mob.x, o.y - mob.y, o.z - mob.z) <= 9
        );
        if (zmb) {
          m.targetYaw = Math.atan2(mob.x - zmb.x, mob.z - zmb.z);
          m.aiGoal = 'panic';
          m.panickedTicks = 40;
          moveDesired = true;
          overrideGoal = true;
        }
      }

      // Enderman rushes Endermite within 32 blocks!
      if (m.mobType === 'enderman') {
        const mite = entities.find(
          (o) => !o.removed && o.mob?.mobType === 'endermite' && Math.hypot(o.x - mob.x, o.z - mob.z) <= 32
        );
        if (mite) {
          m.targetYaw = Math.atan2(mite.x - mob.x, mite.z - mob.z);
          m.aiGoal = 'chase';
          moveDesired = true;
          speed *= 1.35;
          overrideGoal = true;
        }
      }

      // Zombie / Drowned / Zombified Piglin seeks nearby turtle_egg!
      if (
        !overrideGoal &&
        (m.mobType === 'zombie' || m.mobType === 'drowned' || m.mobType === 'zombified_piglin')
      ) {
        // Quick local scan for turtle_egg within 8 blocks
        let eggPos: Vec3 | null = null;
        let bestD = 999;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dz = -8; dz <= 8; dz++) {
            for (let dx = -8; dx <= 8; dx++) {
              const ex = bx + dx;
              const ey = footBy + dy;
              const ez = bz + dz;
              if (!this.grid.inBounds(ex, ey, ez)) continue;
              if (this.grid.getName(ex, ey, ez) === 'minecraft:turtle_egg') {
                const d = Math.hypot(dx, dy, dz);
                if (d < bestD) {
                  bestD = d;
                  eggPos = [ex, ey, ez];
                }
              }
            }
          }
        }
        if (eggPos) {
          m.targetYaw = Math.atan2(eggPos[0] + 0.5 - mob.x, eggPos[2] + 0.5 - mob.z);
          m.aiGoal = 'chase';
          moveDesired = true;
          overrideGoal = true;
        }
      }

      // Normal wandering AI (with authentic open-trapdoor ledge walk-off!)
      if (!overrideGoal) {
        if (m.aiTimer <= 0) {
          m.aiTimer = 25 + Math.floor(cb.rngNext() * 45);
          if (cb.rngNext() < 0.72) {
            m.aiGoal = 'wander';
            m.targetYaw = cb.rngNext() * Math.PI * 2;
          } else {
            m.aiGoal = 'idle';
          }
        }
        if (m.aiGoal === 'wander') moveDesired = true;
      }
    }

    // Apply walking intent (checking wall collision + open-trapdoor walk-off!)
    if (moveDesired && !mob.inWater) {
      const wantVx = Math.sin(m.targetYaw) * speed;
      const wantVz = Math.cos(m.targetYaw) * speed;
      // Check if step ahead has a drop WITHOUT open trapdoor (avoid walking off plain ledges unless panicking/chasing)
      const lookX = Math.floor(mob.x + Math.sin(m.targetYaw) * (m.width * 0.5 + 0.45));
      const lookZ = Math.floor(mob.z + Math.cos(m.targetYaw) * (m.width * 0.5 + 0.45));
      const aheadFloor =
        footBy > 0 && this.grid.inBounds(lookX, footBy - 1, lookZ)
          ? this.grid.get(lookX, footBy - 1, lookZ)
          : null;
      const aheadTrapdoor =
        this.grid.inBounds(lookX, footBy, lookZ) && this.grid.getName(lookX, footBy, lookZ).endsWith('_trapdoor');
      const looksWalkable = Boolean((aheadFloor && isAiWalkableFloor(aheadFloor)) || aheadTrapdoor);

      if (looksWalkable || m.aiGoal === 'flee' || m.aiGoal === 'chase' || m.aiGoal === 'panic') {
        mob.vx = mob.vx * 0.45 + wantVx * 0.55;
        mob.vz = mob.vz * 0.45 + wantVz * 0.55;
        mob.yaw = m.targetYaw;
      } else {
        // Turn away from open drop without trapdoor
        m.targetYaw += Math.PI * (0.6 + cb.rngNext() * 0.8);
        mob.vx *= 0.4;
        mob.vz *= 0.4;
      }
    } else if (!mob.inWater) {
      const belowBlock = footBy > 0 && this.grid.inBounds(bx, footBy - 1, bz) ? this.grid.getName(bx, footBy - 1, bz) : 'minecraft:stone';
      const slip = getBlockSlipperiness(belowBlock);
      mob.vx *= slip * 0.82;
      mob.vz *= slip * 0.82;
    }

    // Water & Bubble Column physics!
    if (mob.inWater) {
      m.fallDistance = 0;
      const bCol = feetSt?.name === 'minecraft:bubble_column'
        ? feetSt
        : midSt?.name === 'minecraft:bubble_column'
          ? midSt
          : null;
      if (bCol) {
        const [fx, , fz] = getFluidFlowVector(this.grid, waterSampleX, footBy, waterSampleZ, 'water');
        mob.vx = mob.vx * 0.85 + fx * 0.055;
        mob.vz = mob.vz * 0.85 + fz * 0.055;
        if (bCol.properties.drag === 'true') {
          mob.vy = Math.max(-0.45, mob.vy - 0.08);
        } else {
          // Soul sand upward bubble elevator!
          mob.vy = Math.min(0.55, mob.vy + 0.14);
        }
      } else {
        const [fx, fy, fz] = getFluidFlowVector(this.grid, waterSampleX, footBy, waterSampleZ, 'water');
        mob.vx = mob.vx * 0.82 + fx * 0.045;
        mob.vz = mob.vz * 0.82 + fz * 0.045;
        if (spec.sinksInWater) {
          mob.vy = Math.max(-0.12, mob.vy - 0.025 + fy * 0.02);
        } else {
          // Bob near water surface
          mob.vy = Math.max(-0.08, Math.min(0.14, mob.vy * 0.8 + 0.028));
        }
      }
    } else if (mob.inLava) {
      m.fallDistance = 0;
      mob.vx *= 0.55;
      mob.vz *= 0.55;
      mob.vy = Math.max(-0.1, mob.vy * 0.55 - 0.02);
    } else {
      // Air gravity (chickens flap slowly with low terminal velocity!)
      const grav = m.mobType === 'chicken' ? 0.025 : 0.08;
      const term = m.mobType === 'chicken' ? -0.14 : -3.92;
      mob.vy = Math.max(term, (mob.vy - grav) * 0.98);
      if (feetSt && (feetSt.name === 'minecraft:cobweb' || feetSt.name === 'minecraft:ladder' || feetSt.name === 'minecraft:vine')) {
        mob.vy = Math.max(-0.08, mob.vy);
        m.fallDistance = 0;
      }
    }

    // Move X & Z with axis-separated block collision (+ automatic 1-block step-up if walking!)
    const tryMoveAxis = (nx: number, nz: number): boolean => {
      if (this.hasMobClearance(nx, mob.y, nz, m.width, m.height)) {
        mob.x = nx;
        mob.z = nz;
        return true;
      }
      // Step-up 0.6 blocks (slabs/stairs)
      if (mob.onGround && this.hasMobClearance(nx, mob.y + 0.55, nz, m.width, m.height)) {
        mob.x = nx;
        mob.y += 0.55;
        mob.z = nz;
        return true;
      }
      return false;
    };

    if (!tryMoveAxis(mob.x + mob.vx, mob.z)) {
      mob.vx = 0;
      if (m.aiGoal === 'wander') m.targetYaw += Math.PI * 0.75;
    }
    if (!tryMoveAxis(mob.x, mob.z + mob.vz)) {
      mob.vz = 0;
      if (m.aiGoal === 'wander') m.targetYaw += Math.PI * 0.75;
    }

    // Move Y with floor landing & EXACT Minecraft fall damage!
    const nextY = mob.y + mob.vy;
    if (mob.vy <= 0) {
      const checkY = Math.floor(nextY);
      const hw = m.width * 0.42;
      let highestFloor = -1e9;
      let floorBlockName = 'minecraft:air';

      for (let cz = Math.floor(mob.z - hw); cz <= Math.floor(mob.z + hw); cz++) {
        for (let cx = Math.floor(mob.x - hw); cx <= Math.floor(mob.x + hw); cx++) {
          for (let cy = Math.floor(mob.y); cy >= Math.max(0, checkY); cy--) {
            if (!this.grid.inBounds(cx, cy, cz)) continue;
            const st = this.grid.get(cx, cy, cz);
            const colH = getEntityBlockCollisionHeight(st);
            if (colH <= 0) continue;
            const topY = cy + colH;
            if (topY <= mob.y + 0.12 && topY >= nextY - 0.01 && topY > highestFloor) {
              highestFloor = topY;
              floorBlockName = st.name;
            }
          }
        }
      }

      if (highestFloor > -1e8) {
        // Landed!
        if (m.fallDistance > 3 && !spec.fallImmune && !mob.inWater) {
          if (floorBlockName === 'minecraft:slime_block') {
            mob.vy = Math.min(0.95, Math.abs(mob.vy) * 0.8);
            m.fallDistance = 0;
            mob.y = highestFloor;
            mob.onGround = false;
          } else {
            let mult = 1.0;
            if (floorBlockName === 'minecraft:hay_block' || floorBlockName === 'minecraft:honey_block') mult = 0.2;
            else if (floorBlockName.endsWith('_bed')) mult = 0.5;
            const fallDmg = Math.ceil((m.fallDistance - 3) * mult);
            mob.y = highestFloor;
            mob.vy = 0;
            mob.onGround = true;
            m.fallDistance = 0;
            if (fallDmg > 0) this.damageMob(mob, fallDmg, false, cb);
          }
        } else {
          mob.y = highestFloor;
          mob.vy = 0;
          mob.onGround = true;
          m.fallDistance = 0;
        }
      } else {
        if (!mob.inWater && !mob.inLava) {
          m.fallDistance += Math.max(0, mob.y - nextY);
        }
        mob.y = nextY;
        mob.onGround = false;
      }
    } else {
      // Moving upward (jump / bubble column)
      if (this.hasMobClearance(mob.x, nextY, mob.z, m.width, m.height)) {
        mob.y = nextY;
      } else {
        mob.vy = 0;
      }
      mob.onGround = false;
      m.fallDistance = 0;
    }

    // Clamp inside world or kill in void
    if (mob.y < -4) {
      mob.removed = true;
      return;
    }

    // Advance walk cycle animation
    const horizSpd = Math.hypot(mob.x - mob.prevX, mob.z - mob.prevZ);
    m.walkSpeed = horizSpd;
    m.walkPhase += horizSpd * 3.8;
  }

  private tickItemEntity(
    tick: number,
    ent: SimEntity,
    entities: SimEntity[],
    cb: RailEntitySimCallbacks
  ): void {
    const it = ent.item!;
    it.ageTicks++;
    if (it.pickupDelay > 0) it.pickupDelay--;
    if (it.ageTicks >= 6000 || ent.y < -4) {
      ent.removed = true;
      return;
    }

    const bx = Math.floor(ent.x);
    const by = Math.floor(ent.y + 0.05);
    const bz = Math.floor(ent.z);

    const curSt = this.grid.inBounds(bx, by, bz) ? this.grid.get(bx, by, bz) : null;
    ent.inWater = Boolean(curSt && isWaterLike(curSt));
    ent.inLava = Boolean(curSt && curSt.name === 'minecraft:lava');

    // Lava, Fire, or Cactus destroys items (except netherite in lava/fire!)
    if (
      (ent.inLava || curSt?.name === 'minecraft:fire' || curSt?.name === 'minecraft:soul_fire') &&
      !isFireproofItem(it.itemId)
    ) {
      ent.removed = true;
      cb.spawnParticle({
        kind: 'flame',
        x: ent.x,
        y: ent.y + 0.15,
        z: ent.z,
        vx: 0,
        vy: 0.05,
        vz: 0,
        age: 0,
        maxAge: 10,
        size: 0.14,
        r: 1.0,
        g: 0.5,
        b: 0.1,
      });
      return;
    }
    if (curSt?.name === 'minecraft:cactus') {
      ent.removed = true;
      return;
    }

    // Bubble column / Water stream transport vs Gravity + Packed/Blue Ice sliding!
    if (ent.inWater && curSt) {
      if (curSt.name === 'minecraft:bubble_column') {
        ent.vy = curSt.properties.drag === 'true' ? Math.max(-0.35, ent.vy - 0.08) : Math.min(0.45, ent.vy + 0.12);
        ent.vx *= 0.85;
        ent.vz *= 0.85;
      } else {
        const [fx, fy, fz] = getFluidFlowVector(this.grid, bx, by, bz, 'water');
        ent.vx = ent.vx * 0.9 + fx * 0.048;
        ent.vz = ent.vz * 0.9 + fz * 0.048;
        // Gently float up near top of water channel
        const waterTop = by + (getWaterLevel(curSt) === 0 ? 0.88 : Math.max(0.2, (8 - (getWaterLevel(curSt) & 7)) / 9));
        if (ent.y < waterTop - 0.15) ent.vy = Math.min(0.09, ent.vy + 0.02);
        else ent.vy = Math.max(-0.05, fy * 0.04);
      }
    } else {
      ent.vy = Math.max(-0.8, ent.vy - 0.04);
      if (ent.onGround && by > 0 && this.grid.inBounds(bx, by - 1, bz)) {
        const slip = getBlockSlipperiness(this.grid.getName(bx, by - 1, bz));
        ent.vx *= slip * 0.91;
        ent.vz *= slip * 0.91;
      } else {
        ent.vx *= 0.98;
        ent.vz *= 0.98;
      }
    }

    // Simple block collision for item entity
    const nx = ent.x + ent.vx;
    const nz = ent.z + ent.vz;
    const nBx = Math.floor(nx);
    const nBz = Math.floor(nz);
    if (this.grid.inBounds(nBx, by, bz) && getEntityBlockCollisionHeight(this.grid.get(nBx, by, bz)) >= 0.85 && nBx !== bx) {
      ent.vx = 0;
    } else {
      ent.x = nx;
    }
    if (this.grid.inBounds(Math.floor(ent.x), by, nBz) && getEntityBlockCollisionHeight(this.grid.get(Math.floor(ent.x), by, nBz)) >= 0.85 && nBz !== bz) {
      ent.vz = 0;
    } else {
      ent.z = nz;
    }

    // Y floor landing (also eject upward if stuck inside solid block like wool farm sheep shearing!)
    const ny = ent.y + ent.vy;
    const fx = Math.floor(ent.x);
    const fy = Math.floor(ny);
    const fz = Math.floor(ent.z);
    if (ent.vy <= 0 && this.grid.inBounds(fx, fy, fz)) {
      const colH = getEntityBlockCollisionHeight(this.grid.get(fx, fy, fz));
      if (colH > 0 && ny < fy + colH) {
        ent.y = fy + colH;
        ent.vy = 0;
        ent.onGround = true;
      } else {
        ent.y = ny;
        ent.onGround = false;
      }
    } else {
      ent.y = ny;
      ent.onGround = false;
    }

    // Stack merging with nearby identical item entities (every 10gt)
    if (tick % 10 === 0 && it.count < 64) {
      for (let j = 0; j < entities.length; j++) {
        const other = entities[j];
        if (other === ent || other.removed || other.kind !== 'item' || !other.item) continue;
        if (other.item.itemId !== it.itemId || (other.item.customName ?? '') !== (it.customName ?? '')) continue;
        if (Math.hypot(other.x - ent.x, other.y - ent.y, other.z - ent.z) <= 0.75) {
          const take = Math.min(other.item.count, 64 - it.count);
          if (take > 0) {
            it.count += take;
            other.item.count -= take;
            if (other.item.count <= 0) other.removed = true;
          }
          if (it.count >= 64) break;
        }
      }
    }
  }

  /**
   * Random-tick Crop, Sugarcane, Bamboo, Cactus, Kelp, Melon/Pumpkin & Grass Spread simulation!
   */
  tickRandomGrowth(
    cb: RailEntitySimCallbacks,
    boostFactor = 1
  ): void {
    const speed = this.randomTickSpeed * boostFactor;
    if (speed <= 0) return;
    const [sx, sy, sz] = this.grid.size;
    // Sample proportional to volume (~randomTickSpeed per 4096 voxels, min 1 attempt when speed > 0)
    const attempts = Math.max(1, Math.min(180, Math.round((this.grid.volume / 4096) * speed)));

    for (let i = 0; i < attempts; i++) {
      const x = Math.floor(cb.rngNext() * sx);
      const y = Math.floor(cb.rngNext() * sy);
      const z = Math.floor(cb.rngNext() * sz);
      this.tryGrowAt(x, y, z, cb, false);
    }
  }

  /**
   * Forces immediate growth burst across crops/grass (used by Bone Meal & "Grow Crops" trigger button!).
   */
  bonemealAt(x: number, y: number, z: number, cb: RailEntitySimCallbacks): boolean {
    if (!this.grid.inBounds(x, y, z)) return false;
    return this.tryGrowAt(x, y, z, cb, true);
  }

  growAllCropsOnce(cb: RailEntitySimCallbacks): void {
    const coords: Vec3[] = [];
    this.grid.forEachNonAir((x, y, z, st) => {
      if (
        st.name === 'minecraft:sugar_cane' ||
        st.name === 'minecraft:bamboo' ||
        st.name === 'minecraft:cactus' ||
        st.name === 'minecraft:kelp' ||
        st.name === 'minecraft:wheat' ||
        st.name === 'minecraft:carrots' ||
        st.name === 'minecraft:potatoes' ||
        st.name === 'minecraft:beetroots' ||
        st.name === 'minecraft:melon_stem' ||
        st.name === 'minecraft:pumpkin_stem' ||
        st.name === 'minecraft:grass_block'
      ) {
        coords.push([x, y, z]);
      }
    });
    for (const [x, y, z] of coords) {
      this.tryGrowAt(x, y, z, cb, true);
    }
  }

  private tryGrowAt(
    x: number,
    y: number,
    z: number,
    cb: RailEntitySimCallbacks,
    forceGrow: boolean
  ): boolean {
    const st = this.grid.get(x, y, z);
    const n = st.name;

    // 1. Sugarcane (grows up to 3 blocks tall when soil has adjacent water!)
    if (n === 'minecraft:sugar_cane') {
      if (forceGrow && cb.rngNext() > 0.99) return false; // bonemeal doesn't work on cane in Java, only grow_crops trigger!
      if (!this.grid.inBounds(x, y + 1, z) || !isAirName(this.grid.getName(x, y + 1, z))) return false;
      let height = 1;
      while (y - height >= 0 && this.grid.getName(x, y - height, z) === 'minecraft:sugar_cane') height++;
      if (height >= 3) return false;
      // Verify soil water adjacency
      const soilY = y - height;
      if (soilY >= 0) {
        const hasWater = HORIZONTAL_DIRS.some((d) => {
          const [dx, , dz] = dirOffset(d);
          return this.grid.inBounds(x + dx, soilY, z + dz) && isWaterLike(this.grid.get(x + dx, soilY, z + dz));
        });
        if (!hasWater) return false;
      }
      const age = parseInt(st.properties.age ?? '0', 10) || 0;
      if (forceGrow || age >= 4) {
        this.grid.set(x, y, z, { name: n, properties: { age: '0' } });
        this.grid.set(x, y + 1, z, { name: n, properties: { age: '0' } });
        cb.markDirty(x, y + 1, z, true, false);
        return true;
      } else {
        this.grid.set(x, y, z, { name: n, properties: { age: String(age + 1) } });
        return false;
      }
    }

    // 2. Bamboo (grows up to 12 tall!)
    if (n === 'minecraft:bamboo') {
      if (!this.grid.inBounds(x, y + 1, z) || !isAirName(this.grid.getName(x, y + 1, z))) return false;
      let height = 1;
      while (y - height >= 0 && this.grid.getName(x, y - height, z) === 'minecraft:bamboo') height++;
      if (height >= 12) return false;
      this.grid.set(x, y + 1, z, { name: 'minecraft:bamboo', properties: { age: '1', leaves: height >= 2 ? 'large' : 'small', stage: '0' } });
      cb.markDirty(x, y + 1, z, true, false);
      return true;
    }

    // 3. Cactus (grows up to 3 tall — AND auto-breaks if any horizontal neighbor is solid, dropping cactus!)
    if (n === 'minecraft:cactus') {
      if (!this.grid.inBounds(x, y + 1, z) || !isAirName(this.grid.getName(x, y + 1, z))) return false;
      let height = 1;
      while (y - height >= 0 && this.grid.getName(x, y - height, z) === 'minecraft:cactus') height++;
      if (height >= 3) return false;
      const blockedAbove = HORIZONTAL_DIRS.some((d) => {
        const [dx, , dz] = dirOffset(d);
        return this.grid.inBounds(x + dx, y + 1, z + dz) && !isAirName(this.grid.getName(x + dx, y + 1, z + dz));
      });
      if (blockedAbove) {
        // Classic passive cactus farm: newly grown top cactus immediately pops off as an item entity!
        cb.spawnDroppedItem(
          [x + 0.5, y + 1.4, z + 0.5],
          [(cb.rngNext() - 0.5) * 0.16, 0.12, (cb.rngNext() - 0.5) * 0.16],
          'minecraft:cactus',
          1
        );
        return true;
      }
      this.grid.set(x, y + 1, z, { name: 'minecraft:cactus', properties: { age: '0' } });
      cb.markDirty(x, y + 1, z, true, false);
      return true;
    }

    // 4. Kelp (submerged in water, grows upward!)
    if (n === 'minecraft:kelp') {
      if (this.grid.inBounds(x, y + 1, z) && this.grid.getName(x, y + 1, z) === 'minecraft:water') {
        const age = parseInt(st.properties.age ?? '0', 10) || 0;
        if (age < 25) {
          this.grid.set(x, y, z, { name: 'minecraft:kelp_plant', properties: {} });
          this.grid.set(x, y + 1, z, { name: 'minecraft:kelp', properties: { age: String(age + 1) } });
          cb.markDirty(x, y, z, false, false);
          cb.markDirty(x, y + 1, z, false, false);
          return true;
        }
      }
      return false;
    }

    // 5. Melon & Pumpkin stems -> attach fruit block (triggers observers!)
    if (n === 'minecraft:melon_stem' || n === 'minecraft:pumpkin_stem') {
      const age = parseInt(st.properties.age ?? '0', 10) || 0;
      if (age < 7) {
        this.grid.set(x, y, z, { name: n, properties: { age: String(forceGrow ? 7 : age + 1) } });
        cb.markDirty(x, y, z, false, false);
        return true;
      }
      const fruit = n === 'minecraft:melon_stem' ? 'minecraft:melon' : 'minecraft:pumpkin';
      const attached = n === 'minecraft:melon_stem' ? 'minecraft:attached_melon_stem' : 'minecraft:attached_pumpkin_stem';
      const dir = HORIZONTAL_DIRS[Math.floor(cb.rngNext() * 4)];
      const [dx, , dz] = dirOffset(dir);
      const fx = x + dx;
      const fz = z + dz;
      if (
        this.grid.inBounds(fx, y, fz) &&
        isAirName(this.grid.getName(fx, y, fz)) &&
        y > 0 &&
        ['minecraft:dirt', 'minecraft:grass_block', 'minecraft:farmland', 'minecraft:mud', 'minecraft:moss_block'].includes(
          this.grid.getName(fx, y - 1, fz)
        )
      ) {
        this.grid.set(fx, y, fz, { name: fruit, properties: {} });
        this.grid.set(x, y, z, { name: attached, properties: { facing: dir } });
        cb.markDirty(fx, y, fz, true, false);
        cb.markDirty(x, y, z, false, false);
        return true;
      }
      return false;
    }

    // 6. Standard Crops (wheat/carrots/potatoes/beetroots)
    if (n === 'minecraft:wheat' || n === 'minecraft:carrots' || n === 'minecraft:potatoes' || n === 'minecraft:beetroots') {
      const maxAge = n === 'minecraft:beetroots' ? 3 : 7;
      const age = parseInt(st.properties.age ?? '0', 10) || 0;
      if (age < maxAge) {
        this.grid.set(x, y, z, { name: n, properties: { age: String(Math.min(maxAge, age + (forceGrow ? 2 : 1))) } });
        cb.markDirty(x, y, z, false, false);
        return true;
      }
      return false;
    }

    // 7. Grass Spread (grass_block -> nearby dirt! Essential for automatic Wool Farms!)
    if (n === 'minecraft:grass_block') {
      for (let k = 0; k < (forceGrow ? 4 : 2); k++) {
        const dx = Math.floor(cb.rngNext() * 3) - 1;
        const dy = Math.floor(cb.rngNext() * 4) - 2;
        const dz = Math.floor(cb.rngNext() * 3) - 1;
        const tx = x + dx;
        const ty = y + dy;
        const tz = z + dz;
        if (!this.grid.inBounds(tx, ty, tz)) continue;
        if (this.grid.getName(tx, ty, tz) !== 'minecraft:dirt') continue;
        const above = this.grid.inBounds(tx, ty + 1, tz) ? this.grid.get(tx, ty + 1, tz) : null;
        if (!above || !isFullSolidCube(above) || above.name.includes('glass')) {
          this.grid.set(tx, ty, tz, { name: 'minecraft:grass_block', properties: { snowy: 'false' } });
          cb.markDirty(tx, ty, tz, false, false);
          return true;
        }
      }
    }

    return false;
  }
}
