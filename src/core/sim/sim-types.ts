import type {
  CanonicalBlockState,
  Dir6,
  HorizontalDir,
  ResolvedSimulationConfig,
  SimEntityType,
  SimMobType,
  TileEntityItem,
  Vec3,
} from '../types.ts';

export type SimEntityKind =
  | 'mob'
  | 'minecart'
  | 'item'
  | 'moving_piston'
  | 'tnt'
  | 'xp_orb';

export type MinecartVariant =
  | 'minecart'
  | 'hopper_minecart'
  | 'chest_minecart'
  | 'tnt_minecart';

export interface SimMobState {
  mobType: SimMobType;
  hp: number;
  maxHp: number;
  width: number;
  height: number;
  baby: boolean;
  hurtTicks: number;
  deathTicks: number; // 0 = alive; 1..16 = dying tilt animation before removal
  fireTicks: number;
  airTicks: number;
  fallDistance: number;
  walkPhase: number;
  walkSpeed: number;
  aiTimer: number;
  aiGoal: 'idle' | 'wander' | 'flee' | 'chase' | 'eat_grass' | 'panic' | 'riding';
  targetYaw: number;
  woolColor?: string;
  sheared?: boolean;
  sitting?: boolean;
  slimeSize?: 1 | 2 | 4;
  eggTimer?: number;
  golemCooldown?: number;
  panickedTicks?: number;
  nameTag?: string;
  mountCooldown: number;
  ridingEntityId: string | null;
}

export interface SimMinecartState {
  variant: MinecartVariant;
  railPitch: number; // radians: +PI/4 or -PI/4 on ascending rails, 0 on flat
  railShape: string;
  passengerId: string | null;
  hopperEnabled: boolean;
  items: TileEntityItem[]; // 5 slots for hopper_minecart, 27 for chest_minecart
  fuseTicks?: number;
}

export interface SimItemState {
  itemId: string;
  count: number;
  customName?: string;
  ageTicks: number;
  pickupDelay: number;
  bobPhase: number;
}

export interface SimMovingPistonState {
  movedState: CanonicalBlockState;
  fromPos: Vec3;
  toPos: Vec3;
  dir: Dir6;
  progress: number; // 0 -> 1 over 2 ticks
  prevProgress: number;
  extending: boolean;
  isHead: boolean;
  sticky: boolean;
}

export interface SimEntity {
  id: string;
  kind: SimEntityKind;
  x: number;
  y: number;
  z: number;
  prevX: number;
  prevY: number;
  prevZ: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  prevYaw: number;
  pitch: number;
  onGround: boolean;
  inWater: boolean;
  inLava: boolean;
  removed: boolean;
  mob?: SimMobState;
  minecart?: SimMinecartState;
  item?: SimItemState;
  movingPiston?: SimMovingPistonState;
  tntFuse?: number;
  xpValue?: number;
}

export type SimParticleKind =
  | 'redstone'
  | 'bubble_up'
  | 'bubble_down'
  | 'flame'
  | 'smoke'
  | 'splash'
  | 'sparkle';

export interface SimParticle {
  id: number;
  kind: SimParticleKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  size: number;
  r: number;
  g: number;
  b: number;
}

export interface SimTickDelta {
  tick: number;
  dirtyVoxels: Vec3[];
  geometryChanged: boolean;
  lightChanged: boolean;
  hasEntityMotion: boolean;
}

export interface SimContainerSlotView {
  slot: number;
  id: string;
  count: number;
  customName?: string;
}

export interface SimContainerInspection {
  pos: Vec3;
  blockName: string;
  title: string;
  totalSlots: number;
  comparatorSignal: number;
  isDoubleChest: boolean;
  partnerPos?: Vec3;
  locked?: boolean;
  disabledSlots?: number[];
  items: SimContainerSlotView[];
}

export interface SimBlockInspection {
  pos: Vec3;
  state: CanonicalBlockState;
  redstonePower: number;
  strongPower: number;
  weakPower: number;
  isInteractable: boolean;
  interactHint?: string;
  container?: SimContainerInspection;
}

export interface SimEntityInspection {
  id: string;
  kind: SimEntityKind;
  label: string;
  pos: [number, number, number];
  velocity: [number, number, number];
  mob?: {
    mobType: SimMobType;
    hp: number;
    maxHp: number;
    baby: boolean;
    aiGoal: string;
    onFire: boolean;
    inWater: boolean;
    riding: boolean;
    woolColor?: string;
    sheared?: boolean;
    nameTag?: string;
  };
  minecart?: {
    variant: MinecartVariant;
    railShape: string;
    railPitchDeg: number;
    speedBps: number;
    hasPassenger: boolean;
    hopperEnabled: boolean;
    totalSlots: number;
    items: SimContainerSlotView[];
  };
  item?: {
    itemId: string;
    count: number;
    customName?: string;
    ageTicks: number;
  };
}

export interface SimLootEntry {
  item: string;
  count: number;
  perHour: number;
}

export interface SimSpawnerStatus {
  id: string;
  type: 'point' | 'zone' | 'dark_room' | 'villager_golem' | 'cage';
  mobLabel: string;
  enabled: boolean;
  intervalTicks: number;
  totalSpawned: number;
}

export interface SimStatsSnapshot {
  tick: number;
  elapsedSec: number;
  mobCount: number;
  minecartCount: number;
  itemEntityCount: number;
  totalMobsSpawned: number;
  totalMobsKilled: number;
  totalItemsDropped: number;
  totalItemsCollected: number;
  totalXpCollected: number;
  collectedLoot: SimLootEntry[];
  spawners: SimSpawnerStatus[];
}

export interface SpawnEntityRequest {
  type: SimEntityType;
  pos: [number, number, number];
  facing?: HorizontalDir;
  velocity?: [number, number, number];
  baby?: boolean;
  woolColor?: string;
  sheared?: boolean;
  sitting?: boolean;
  inMinecart?: boolean;
  nameTag?: string;
  slimeSize?: 1 | 2 | 4;
  item?: string;
  count?: number;
  items?: TileEntityItem[];
}

export interface SimEngineOptions {
  config?: ResolvedSimulationConfig;
  seed?: number;
}
