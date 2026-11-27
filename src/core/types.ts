export type Vec3 = [number, number, number];

export type HorizontalDir = 'north' | 'south' | 'east' | 'west';
export type Dir6 = HorizontalDir | 'up' | 'down';
export type Axis = 'x' | 'y' | 'z';
export type Rotation = 0 | 90 | 180 | 270;
export type MirrorAxis = 'none' | 'x' | 'z';

export interface CanonicalBlockState {
  /** Always prefixed with namespace, e.g. "minecraft:oak_stairs" */
  name: string;
  /** Sorted key->value map of blockstate properties */
  properties: Record<string, string>;
}

export interface TileEntityItem {
  slot: number;
  id: string;
  count: number;
}

export interface TileEntityData {
  /** Block entity ID, e.g. "minecraft:chest", "minecraft:oak_sign" */
  id: string;
  pos: Vec3;
  /** Sign lines (1..4) for signs */
  signLines?: string[];
  /** Optional container preview items */
  items?: TileEntityItem[];
  /** Raw extra NBT tags preserved across round-trips */
  extraNbt?: Record<string, unknown>;
}

export type LintSeverity = 'error' | 'warning';

export interface LintIssue {
  severity: LintSeverity;
  code: string;
  pos: Vec3;
  block?: string;
  message: string;
  suggestion?: string;
}

export interface MaterialEntry {
  block: string;
  item: string;
  count: number;
  stacks: number;
  remainder: number;
  shulkers: number;
}

export interface BuildStats {
  size: Vec3;
  volume: number;
  nonAirBlocks: number;
  uniqueStates: number;
  tileEntitiesCount: number;
  errorCount: number;
  warningCount: number;
  materials: MaterialEntry[];
}

export type BlockMask =
  | 'replace_all'
  | 'only_air'
  | 'only_solid'
  | { only?: string[]; except?: string[] };

export type ZoneKind = 'room' | 'hallway' | 'stairwell' | 'farm_bay' | 'exterior';

export type ZoneOpeningKind = 'door' | 'archway' | 'stair_entry' | 'stair_exit' | 'window';

export interface ResolvedZoneOpening {
  id: string;
  pos: Vec3;
  facing: HorizontalDir;
  width: number;
  height: number;
  kind: ZoneOpeningKind;
  connectsTo?: string;
}

export interface ResolvedZone {
  name: string;
  from: Vec3;
  to: Vec3;
  kind: ZoneKind;
  floorY?: number;
  parent?: string;
  allowOverlap?: boolean;
  openings?: ResolvedZoneOpening[];
}

export interface VoxelVolume {
  readonly size: Vec3;
  readonly volume: number;
  readonly palette: CanonicalBlockState[];
  inBounds(x: number, y: number, z: number): boolean;
  index(x: number, y: number, z: number): number;
  getPaletteIndex(x: number, y: number, z: number): number;
  get(x: number, y: number, z: number): CanonicalBlockState;
  getName(x: number, y: number, z: number): string;
  isAir(x: number, y: number, z: number): boolean;
  set(x: number, y: number, z: number, state: CanonicalBlockState, mask?: BlockMask): boolean;
  setTileEntity(pos: Vec3, data: Omit<TileEntityData, 'pos'>): void;
  getTileEntity(x: number, y: number, z: number): TileEntityData | undefined;
  getAllTileEntities(): TileEntityData[];
  countNonAir(): number;
  forEachNonAir(
    cb: (x: number, y: number, z: number, state: CanonicalBlockState, idx: number) => void
  ): void;
  computeBillOfMaterials(): MaterialEntry[];
}

export type SocketKind = 'doorway' | 'hallway' | 'wall_walk' | 'bridge';

export interface AssemblySocketDef {
  id: string;
  pos: Vec3;
  facing: HorizontalDir;
  width: number;
  height: number;
  kind: SocketKind;
}

export interface ResolvedSocket extends AssemblySocketDef {
  worldPos: Vec3;
  worldFacing: HorizontalDir;
}

export interface ResolvedPlacement {
  id: string;
  module: string;
  regionGroup: string;
  at: Vec3;
  size: Vec3;
  from: Vec3;
  to: Vec3;
  rotate: Rotation;
  mirror: MirrorAxis;
  overlapAllowed: boolean;
  sockets: ResolvedSocket[];
}

export interface AssemblyModuleReport {
  module: string;
  file: string;
  size: Vec3;
  nonAirBlocks: number;
  instanceCount: number;
  errorCount: number;
  warningCount: number;
  reachableTiles: number;
  skyLeakCount: number;
  darkClustersCount: number;
}

export interface AssemblyStats {
  size: Vec3;
  volume: number;
  activeChunks: number;
  nonAirBlocks: number;
  uniqueStates: number;
  moduleCount: number;
  placementCount: number;
  tileEntitiesCount: number;
  errorCount: number;
  warningCount: number;
  materials: MaterialEntry[];
}

export interface SpatialZoneStats {
  name: string;
  kind: ZoneKind;
  from: Vec3;
  to: Vec3;
  reachableFloorTiles: number;
  darkSpawnTiles: number;
  volume?: number;
  nonAirBlocks?: number;
}

export interface SpatialSummary {
  reachableTiles: number;
  staircasesChecked: number;
  unreachableRooms: number;
  skyLeakCount: number;
  blockedWindowCount: number;
  darkClustersCount: number;
  zones: SpatialZoneStats[];
}

export interface WeightedBlockOption {
  block: string;
  weight: number;
}

export type BlockSpec = string | WeightedBlockOption[];

export type RawBlocksJson = Record<
  string,
  [Record<string, string[]>, Record<string, string>]
>;

export interface SchematicMeta {
  name: string;
  author: string;
  description: string;
  mcDataVersion: number;
  regionName?: string;
  timeCreated?: number;
  timeModified?: number;
}

export const MC_DATA_VERSIONS: Record<string, number> = {
  '1.21.4': 4189,
  '1.21.1': 3955,
  '1.20.4': 3700,
  '1.20.1': 3465,
};
