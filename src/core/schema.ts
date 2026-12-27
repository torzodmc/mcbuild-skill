import { z } from 'zod';
import type { NumExpr, Vec3Expr } from './expr.ts';
import type { Vec3 } from './types.ts';

export const NumExprSchema = z.union([z.number(), z.string().min(1)]);
export const IntExprSchema = z.union([z.number().int(), z.string().min(1)]);
export const Vec3Schema = z.tuple([z.number().int(), z.number().int(), z.number().int()]);
export const Vec3ExprSchema = z.tuple([IntExprSchema, IntExprSchema, IntExprSchema]);

export const HorizontalDirSchema = z.enum(['north', 'south', 'east', 'west']);
export const Dir6Schema = z.enum(['north', 'south', 'east', 'west', 'up', 'down']);
export const AxisSchema = z.enum(['x', 'y', 'z']);
export const RotationSchema = z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]);
export const MirrorAxisSchema = z.enum(['none', 'x', 'z']);

export const BlockMaskSchema = z.union([
  z.enum(['replace_all', 'only_air', 'only_solid']),
  z
    .object({
      only: z.array(z.string().min(1)).min(1).optional(),
      except: z.array(z.string().min(1)).min(1).optional(),
    })
    .refine((v) => Boolean(v.only || v.except), {
      message: 'Block mask object must specify at least "only" or "except"',
    }),
]);

export const BlockSpecSchema = z.union([
  z.string().min(1),
  z
    .array(
      z.object({
        block: z.string().min(1),
        weight: z.number().positive(),
      })
    )
    .min(1),
]);

const BaseOpFields = {
  mask: BlockMaskSchema.optional(),
  seed: z.number().int().optional(),
};

export const SetOpSchema = z.object({
  op: z.literal('set'),
  pos: Vec3ExprSchema,
  block: BlockSpecSchema,
  ...BaseOpFields,
});

export const PointsOpSchema = z.object({
  op: z.literal('points'),
  entries: z.array(z.tuple([IntExprSchema, IntExprSchema, IntExprSchema, BlockSpecSchema])),
  ...BaseOpFields,
});

export const BoxOpSchema = z.object({
  op: z.literal('box'),
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  block: BlockSpecSchema,
  mode: z.enum(['solid', 'hollow', 'walls', 'frame']).default('solid'),
  wallThickness: z.number().int().min(1).default(1),
  ...BaseOpFields,
});

export const PlaneOpSchema = z.object({
  op: z.literal('plane'),
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  block: BlockSpecSchema,
  ...BaseOpFields,
});

export const LineOpSchema = z.object({
  op: z.literal('line'),
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  block: BlockSpecSchema,
  radius: z.number().min(0).default(0),
  ...BaseOpFields,
});

export const CylinderOpSchema = z.object({
  op: z.literal('cylinder'),
  center: Vec3ExprSchema,
  radius: z.union([z.number().positive(), z.tuple([z.number().positive(), z.number().positive()])]),
  height: IntExprSchema,
  axis: AxisSchema.default('y'),
  hollow: z.boolean().default(false),
  thickness: z.number().min(0.5).default(1),
  block: BlockSpecSchema,
  ...BaseOpFields,
});

export const SphereOrDomeOpSchema = z.object({
  op: z.enum(['sphere', 'dome']),
  center: Vec3ExprSchema,
  radius: z.union([
    z.number().positive(),
    z.tuple([z.number().positive(), z.number().positive(), z.number().positive()]),
  ]),
  hollow: z.boolean().default(false),
  thickness: z.number().min(0.5).default(1.2),
  hemisphere: z.enum(['full', 'top', 'bottom']).optional(),
  block: BlockSpecSchema,
  ...BaseOpFields,
});

export const ConeOrPyramidOpSchema = z.object({
  op: z.enum(['cone', 'pyramid']),
  baseCenter: Vec3ExprSchema,
  radius: z.number().positive(),
  height: IntExprSchema,
  hollow: z.boolean().default(false),
  curve: z.number().positive().default(1),
  block: BlockSpecSchema,
  ...BaseOpFields,
});

export const BezierTubeOpSchema = z.object({
  op: z.literal('bezier_tube'),
  points: z.array(Vec3ExprSchema).min(2),
  radiusStart: z.number().min(0).default(1),
  radiusEnd: z.number().min(0).default(0.5),
  block: BlockSpecSchema,
  ...BaseOpFields,
});

export const GableRoofOpSchema = z.object({
  op: z.literal('gable_roof'),
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  ridgeAxis: z.enum(['x', 'z']),
  pitch: z.enum(['normal', 'steep', 'shallow']).default('normal'),
  overhang: z.number().int().min(0).max(3).default(1),
  stairsBlock: BlockSpecSchema,
  slabBlock: BlockSpecSchema,
  gableWallBlock: BlockSpecSchema.optional(),
  soffitTrimBlock: BlockSpecSchema.optional(),
  backingBlock: BlockSpecSchema.optional(),
  openGables: z.array(HorizontalDirSchema).optional(),
  watertight: z.boolean().optional(),
  ...BaseOpFields,
});

export const HipRoofOpSchema = z.object({
  op: z.literal('hip_roof'),
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  overhang: z.number().int().min(0).max(3).default(1),
  stairsBlock: BlockSpecSchema,
  slabBlock: BlockSpecSchema,
  backingBlock: BlockSpecSchema.optional(),
  watertight: z.boolean().optional(),
  ...BaseOpFields,
});

export const CompoundRoofSectionSchema = z.object({
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  style: z.enum(['gable', 'hip']).default('gable'),
  ridgeAxis: z.enum(['x', 'z']).optional(),
  pitch: z.enum(['normal', 'steep', 'shallow']).default('normal'),
  overhang: z.number().int().min(0).max(3).default(1),
  openGables: z.array(HorizontalDirSchema).optional(),
});

export const CompoundRoofOpSchema = z.object({
  op: z.literal('compound_roof'),
  sections: z.array(CompoundRoofSectionSchema).min(1),
  stairsBlock: BlockSpecSchema,
  slabBlock: BlockSpecSchema,
  gableWallBlock: BlockSpecSchema.optional(),
  backingBlock: BlockSpecSchema.optional(),
  soffitTrimBlock: BlockSpecSchema.optional(),
  ...BaseOpFields,
});

export const ArchOpSchema = z.object({
  op: z.literal('arch'),
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  style: z.enum(['round', 'pointed_gothic', 'segmental']).default('round'),
  block: BlockSpecSchema,
  trimStairs: BlockSpecSchema.optional(),
  carveInterior: z.boolean().default(true),
  ...BaseOpFields,
});

export const StairsRunOpSchema = z.object({
  op: z.literal('stairs_run'),
  from: Vec3ExprSchema,
  direction: HorizontalDirSchema,
  steps: IntExprSchema,
  width: z.number().int().min(1).default(1),
  stairsBlock: BlockSpecSchema,
  supportBlock: BlockSpecSchema.optional(),
  headroomClear: z.number().int().min(0).default(3),
  landingStart: z.number().int().min(0).max(3).optional(),
  landingEnd: z.number().int().min(0).max(3).optional(),
  railingBlock: BlockSpecSchema.optional(),
  protectClearance: z.boolean().optional(),
  ...BaseOpFields,
});

export const SpiralStairsOpSchema = z.object({
  op: z.literal('spiral_stairs'),
  center: Vec3ExprSchema,
  height: IntExprSchema,
  radius: z.number().int().min(2).max(8).default(2),
  clockwise: z.boolean().default(true),
  stepsPerTurn: z.number().int().min(6).max(16).optional(),
  floors: z.array(z.number().int()).optional(),
  exitDirs: z.array(HorizontalDirSchema).optional(),
  railingBlock: BlockSpecSchema.optional(),
  protectClearance: z.boolean().optional(),
  startAngle: z.number().optional(),
  pillarBlock: BlockSpecSchema,
  stairsBlock: BlockSpecSchema,
  slabBlock: BlockSpecSchema.optional(),
  ...BaseOpFields,
});

export const DoorOpSchema = z.object({
  op: z.literal('door'),
  pos: Vec3ExprSchema,
  block: z.string().min(1),
  facing: HorizontalDirSchema,
  hinge: z.enum(['left', 'right']).default('left'),
  open: z.boolean().default(false),
  lintelBlock: BlockSpecSchema.optional(),
  openHeader: z.boolean().optional(),
  ...BaseOpFields,
});

export const BedOpSchema = z.object({
  op: z.literal('bed'),
  footPos: Vec3ExprSchema,
  facing: HorizontalDirSchema,
  color: z.string().default('red'),
  ...BaseOpFields,
});

export const ItemStackSchema = z
  .object({
    slot: z.number().int().min(0).max(53).optional(),
    item: z.string().min(1).optional(),
    id: z.string().min(1).optional(),
    count: z.number().int().min(1).max(64).default(1),
    customName: z.string().min(1).optional(),
  })
  .refine((v) => Boolean(v.item || v.id), {
    message: 'Item stack must specify "item" (or legacy "id")',
  })
  .transform(({ item, id, ...rest }) => ({
    ...rest,
    id: (item ?? id)!,
  }));

export const DoubleChestOpSchema = z.object({
  op: z.literal('double_chest'),
  leftPos: Vec3ExprSchema,
  facing: HorizontalDirSchema,
  trapped: z.boolean().default(false),
  items: z.array(ItemStackSchema).optional(),
  ...BaseOpFields,
});

export const SignOpSchema = z.object({
  op: z.literal('sign'),
  pos: Vec3ExprSchema,
  block: z.string().default('oak_sign'),
  facing: HorizontalDirSchema.optional(),
  rotation: z.number().int().min(0).max(15).optional(),
  lines: z.array(z.string()).max(4),
  ...BaseOpFields,
});

export const ContainerOpSchema = z.object({
  op: z.literal('container'),
  pos: Vec3ExprSchema,
  block: z.string().min(1),
  facing: Dir6Schema.optional(),
  items: z.array(ItemStackSchema),
  ...BaseOpFields,
});

export const RedstoneComponentOpSchema = z.object({
  op: z.literal('redstone_component'),
  kind: z.enum([
    'repeater',
    'comparator',
    'observer',
    'piston',
    'sticky_piston',
    'dispenser',
    'dropper',
    'hopper',
    'crafter',
    'copper_bulb',
  ]),
  pos: Vec3ExprSchema,
  signalDir: HorizontalDirSchema.optional(),
  delay: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).optional(),
  locked: z.boolean().optional(),
  readsFrom: HorizontalDirSchema.optional(),
  mode: z.enum(['compare', 'subtract']).optional(),
  watches: Dir6Schema.optional(),
  pushesTo: Dir6Schema.optional(),
  firesTo: Dir6Schema.optional(),
  outputsTo: z.enum(['down', 'north', 'south', 'east', 'west']).optional(),
  lit: z.boolean().optional(),
  powered: z.boolean().optional(),
  items: z.array(ItemStackSchema).optional(),
  disabledSlots: z.array(z.number().int().min(0).max(8)).optional(),
  ...BaseOpFields,
});

export const RailTrackOpSchema = z.object({
  op: z.literal('rail_track'),
  path: z.array(Vec3ExprSchema).min(1),
  poweredIndices: z.array(z.number().int().min(0)).optional(),
  detectorIndices: z.array(z.number().int().min(0)).optional(),
  activatorIndices: z.array(z.number().int().min(0)).optional(),
  supportBlock: BlockSpecSchema.optional(),
  ...BaseOpFields,
});

export const HopperChainOpSchema = z.object({
  op: z.literal('hopper_chain'),
  path: z.array(Vec3ExprSchema).min(1),
  into: Vec3ExprSchema,
  ...BaseOpFields,
});

export const WaterStreamOpSchema = z.object({
  op: z.literal('water_stream'),
  source: Vec3ExprSchema,
  direction: HorizontalDirSchema,
  length: z.number().int().min(1).max(8).default(8),
  channelBlock: BlockSpecSchema.optional(),
  ...BaseOpFields,
});

export const PlaceOpSchema = z.object({
  op: z.literal('place'),
  component: z.string().min(1),
  at: Vec3ExprSchema,
  rotate: RotationSchema.default(0),
  mirror: MirrorAxisSchema.default('none'),
  ...BaseOpFields,
});

export const PolarRepeatOpSchema = z.object({
  op: z.literal('polar_repeat'),
  component: z.string().min(1),
  center: Vec3ExprSchema,
  radius: z.number().int().min(0),
  count: z.union([z.literal(4), z.literal(8)]).default(4),
  baseRotate: RotationSchema.default(0),
  ...BaseOpFields,
});

export const MirrorOpSchema = z.object({
  op: z.literal('mirror'),
  box: z.object({
    from: Vec3ExprSchema,
    to: Vec3ExprSchema,
  }),
  axis: z.enum(['x', 'z']),
  planeCoord: IntExprSchema,
  ...BaseOpFields,
});

export const ReplaceOpSchema = z.object({
  op: z.literal('replace'),
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  target: z.union([z.string().min(1), z.array(z.string().min(1)).min(1)]),
  with: BlockSpecSchema,
  chance: z.number().min(0).max(1).default(1),
  ...BaseOpFields,
});

export const ScatterOpSchema = z.object({
  op: z.literal('scatter'),
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  onTopOf: z.array(z.string().min(1)).min(1),
  block: BlockSpecSchema,
  density: z.number().min(0).max(1).default(0.25),
  ...BaseOpFields,
});

export const ClearanceOpSchema = z.object({
  op: z.literal('clearance'),
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  label: z.string().default('reserved_airspace'),
  enforce: z.enum(['block', 'warn']).default('block'),
  carve: z.boolean().default(true),
  ...BaseOpFields,
});

export const LayersOpSchema = z.object({
  op: z.literal('layers'),
  at: Vec3ExprSchema,
  key: z.record(z.string().length(1), BlockSpecSchema),
  layers: z.array(z.array(z.string())).min(1),
  rotate: RotationSchema.default(0),
  mirror: MirrorAxisSchema.default('none'),
  ...BaseOpFields,
});

export const ZoneAnchorSchema = z.enum([
  'north_wall',
  'south_wall',
  'east_wall',
  'west_wall',
  'nw_corner',
  'ne_corner',
  'sw_corner',
  'se_corner',
  'center',
  'ceiling_center',
]);

export const PlaceInZoneOpSchema = z.object({
  op: z.literal('place_in_zone'),
  zone: z.string().min(1).optional(),
  component: z.string().min(1),
  anchor: ZoneAnchorSchema,
  align: z.enum(['start', 'center', 'end']).default('center'),
  offsetAlong: IntExprSchema.default(0),
  inset: IntExprSchema.default(0),
  yOffset: IntExprSchema.default(0),
  front: HorizontalDirSchema.optional(),
  mirror: MirrorAxisSchema.default('none'),
  avoidOpenings: z.boolean().default(true),
  avoidWindows: z.boolean().default(true),
  allowFloating: z.boolean().optional(),
  ...BaseOpFields,
});

export const RoomTrimOpSchema = z.object({
  op: z.literal('room_trim'),
  zone: z.string().min(1).optional(),
  floorBorderBlock: BlockSpecSchema.optional(),
  baseboardBlock: BlockSpecSchema.optional(),
  wainscotBlock: BlockSpecSchema.optional(),
  wainscotHeight: z.number().int().min(1).max(3).default(1),
  cornerPillarBlock: BlockSpecSchema.optional(),
  ceilingBeamBlock: BlockSpecSchema.optional(),
  beamAxis: z.enum(['x', 'z', 'auto']).default('auto'),
  beamSpacing: z.number().int().min(2).max(8).default(3),
  corniceStairsBlock: BlockSpecSchema.optional(),
  skipOpenings: z.boolean().default(true),
  skipWindows: z.boolean().default(true),
  ...BaseOpFields,
});

export interface RepeatOp {
  op: 'repeat';
  count: Vec3Expr;
  step: Vec3Expr;
  component?: string;
  at?: Vec3Expr;
  rotate?: 0 | 90 | 180 | 270;
  mirror?: 'none' | 'x' | 'z';
  template?: BuildOp;
  ops?: BuildOp[];
  mask?: z.infer<typeof BlockMaskSchema>;
  seed?: number;
}

export interface InZoneOp {
  op: 'in_zone';
  zone: string;
  ops: BuildOp[];
  clip?: 'none' | 'bounds' | 'interior';
  protectShell?: boolean;
  protectOpenings?: boolean;
  mask?: z.infer<typeof BlockMaskSchema>;
  seed?: number;
}

export type BuildOp =
  | z.infer<typeof SetOpSchema>
  | z.infer<typeof PointsOpSchema>
  | z.infer<typeof BoxOpSchema>
  | z.infer<typeof PlaneOpSchema>
  | z.infer<typeof LineOpSchema>
  | z.infer<typeof CylinderOpSchema>
  | z.infer<typeof SphereOrDomeOpSchema>
  | z.infer<typeof ConeOrPyramidOpSchema>
  | z.infer<typeof BezierTubeOpSchema>
  | z.infer<typeof GableRoofOpSchema>
  | z.infer<typeof HipRoofOpSchema>
  | z.infer<typeof CompoundRoofOpSchema>
  | z.infer<typeof ArchOpSchema>
  | z.infer<typeof StairsRunOpSchema>
  | z.infer<typeof SpiralStairsOpSchema>
  | z.infer<typeof DoorOpSchema>
  | z.infer<typeof BedOpSchema>
  | z.infer<typeof DoubleChestOpSchema>
  | z.infer<typeof SignOpSchema>
  | z.infer<typeof ContainerOpSchema>
  | z.infer<typeof RedstoneComponentOpSchema>
  | z.infer<typeof RailTrackOpSchema>
  | z.infer<typeof HopperChainOpSchema>
  | z.infer<typeof WaterStreamOpSchema>
  | z.infer<typeof PlaceOpSchema>
  | RepeatOp
  | InZoneOp
  | z.infer<typeof PolarRepeatOpSchema>
  | z.infer<typeof MirrorOpSchema>
  | z.infer<typeof ReplaceOpSchema>
  | z.infer<typeof ScatterOpSchema>
  | z.infer<typeof ClearanceOpSchema>
  | z.infer<typeof LayersOpSchema>
  | z.infer<typeof PlaceInZoneOpSchema>
  | z.infer<typeof RoomTrimOpSchema>;

/** Utility mapping an op schema type (with Vec3Expr/NumExpr) to concrete resolved numbers */
export type ResolvedOp<T> = {
  [K in keyof T]: T[K] extends Vec3Expr
    ? Vec3
    : T[K] extends Vec3Expr | undefined
      ? Vec3 | undefined
      : T[K] extends Vec3Expr[]
        ? Vec3[]
        : T[K] extends Array<[NumExpr, NumExpr, NumExpr, infer B]>
          ? Array<[number, number, number, B]>
          : K extends 'height' | 'steps' | 'planeCoord'
            ? number
            : K extends 'sections'
              ? T[K] extends Array<infer S>
                ? Array<ResolvedOp<S>>
                : T[K]
              : K extends 'box'
                ? T[K] extends { from: Vec3Expr; to: Vec3Expr }
                  ? { from: Vec3; to: Vec3 }
                  : T[K]
                : T[K];
};

export const RepeatOpSchema = z.object({
  op: z.literal('repeat'),
  count: Vec3ExprSchema,
  step: Vec3ExprSchema,
  component: z.string().min(1).optional(),
  at: Vec3ExprSchema.optional(),
  rotate: RotationSchema.optional(),
  mirror: MirrorAxisSchema.optional(),
  template: z.lazy((): z.ZodType<BuildOp, z.ZodTypeDef, unknown> => BuildOpSchema).optional(),
  ops: z.array(z.lazy((): z.ZodType<BuildOp, z.ZodTypeDef, unknown> => BuildOpSchema)).optional(),
  ...BaseOpFields,
});

export const InZoneOpSchema = z.object({
  op: z.literal('in_zone'),
  zone: z.string().min(1),
  ops: z.array(z.lazy((): z.ZodType<BuildOp, z.ZodTypeDef, unknown> => BuildOpSchema)),
  clip: z.enum(['none', 'bounds', 'interior']).optional(),
  protectShell: z.boolean().optional(),
  protectOpenings: z.boolean().optional(),
  ...BaseOpFields,
});

export const BuildOpSchema: z.ZodType<BuildOp, z.ZodTypeDef, unknown> = z.discriminatedUnion('op', [
  SetOpSchema,
  PointsOpSchema,
  BoxOpSchema,
  PlaneOpSchema,
  LineOpSchema,
  CylinderOpSchema,
  SphereOrDomeOpSchema,
  ConeOrPyramidOpSchema,
  BezierTubeOpSchema,
  GableRoofOpSchema,
  HipRoofOpSchema,
  CompoundRoofOpSchema,
  ArchOpSchema,
  StairsRunOpSchema,
  SpiralStairsOpSchema,
  DoorOpSchema,
  BedOpSchema,
  DoubleChestOpSchema,
  SignOpSchema,
  ContainerOpSchema,
  RedstoneComponentOpSchema,
  RailTrackOpSchema,
  HopperChainOpSchema,
  WaterStreamOpSchema,
  PlaceOpSchema,
  RepeatOpSchema,
  InZoneOpSchema,
  PolarRepeatOpSchema,
  MirrorOpSchema,
  ReplaceOpSchema,
  ScatterOpSchema,
  ClearanceOpSchema,
  LayersOpSchema,
  PlaceInZoneOpSchema,
  RoomTrimOpSchema,
]);

const OPENING_KIND_SYNONYMS: Record<
  string,
  'door' | 'archway' | 'stair_entry' | 'stair_exit' | 'window'
> = {
  arch: 'archway',
  archway: 'archway',
  passage: 'archway',
  opening: 'archway',
  corridor: 'archway',
  tunnel: 'archway',
  portal: 'archway',
  door: 'door',
  doorway: 'door',
  gate: 'door',
  entrance: 'door',
  exit: 'door',
  trapdoor: 'door',
  hatch: 'door',
  stair_entry: 'stair_entry',
  stairway: 'stair_entry',
  stairs: 'stair_entry',
  stair: 'stair_entry',
  staircase: 'stair_entry',
  ladder: 'stair_entry',
  stair_exit: 'stair_exit',
  landing: 'stair_exit',
  stair_top: 'stair_exit',
  window: 'window',
  balcony: 'window',
};

const ZONE_KIND_SYNONYMS: Record<
  string,
  'room' | 'hallway' | 'stairwell' | 'farm_bay' | 'exterior'
> = {
  room: 'room',
  chamber: 'room',
  bedroom: 'room',
  kitchen: 'room',
  study: 'room',
  library: 'room',
  basement: 'room',
  attic: 'room',
  cellar: 'room',
  storage: 'room',
  workshop: 'room',
  tower: 'room',
  hall: 'room',
  interior: 'room',
  hallway: 'hallway',
  corridor: 'hallway',
  foyer: 'hallway',
  entry: 'hallway',
  entryway: 'hallway',
  landing: 'hallway',
  passage: 'hallway',
  gallery: 'hallway',
  stairwell: 'stairwell',
  stairs: 'stairwell',
  staircase: 'stairwell',
  stairway: 'stairwell',
  farm_bay: 'farm_bay',
  farm: 'farm_bay',
  redstone: 'farm_bay',
  storage_bay: 'farm_bay',
  machine: 'farm_bay',
  exterior: 'exterior',
  garden: 'exterior',
  courtyard: 'exterior',
  patio: 'exterior',
  porch: 'exterior',
  balcony: 'exterior',
  terrace: 'exterior',
  roof: 'exterior',
  yard: 'exterior',
};

function normalizeEnumAlias(val: unknown, table: Record<string, string>): unknown {
  if (typeof val !== 'string') return val;
  const key = val.trim().toLowerCase();
  return table[key] ?? val.trim();
}

export const ZoneOpeningSchema = z
  .object({
    id: z.string().min(1).optional(),
    pos: Vec3ExprSchema,
    facing: HorizontalDirSchema.default('south'),
    width: z.number().int().min(1).max(8).default(1),
    height: z.number().int().min(2).max(8).default(2),
    kind: z.preprocess(
      (v) => normalizeEnumAlias(v, OPENING_KIND_SYNONYMS),
      z.enum(['door', 'archway', 'stair_entry', 'stair_exit', 'window']).default('door')
    ),
    connectsTo: z.string().min(1).optional(),
    connect: z.string().min(1).optional(),
  })
  .transform(({ connect, connectsTo, ...rest }) => ({
    ...rest,
    ...(connectsTo ?? connect ? { connectsTo: connectsTo ?? connect } : {}),
  }));

export const ZoneDefSchema = z.object({
  from: Vec3ExprSchema,
  to: Vec3ExprSchema,
  kind: z.preprocess(
    (v) => normalizeEnumAlias(v, ZONE_KIND_SYNONYMS),
    z.enum(['room', 'hallway', 'stairwell', 'farm_bay', 'exterior']).default('room')
  ),
  floorY: IntExprSchema.optional(),
  parent: z.string().min(1).optional(),
  allowOverlap: z.boolean().optional(),
  openings: z.array(ZoneOpeningSchema).optional(),
});

export const ComponentDefSchema = z
  .object({
    size: Vec3Schema.optional(),
    ops: z.array(BuildOpSchema).optional(),
    key: z.record(z.string().length(1), BlockSpecSchema).optional(),
    layers: z.array(z.array(z.string())).min(1).optional(),
    front: HorizontalDirSchema.default('south'),
  })
  .refine(
    (c) =>
      (Boolean(c.size) && Boolean(c.ops)) ||
      (Boolean(c.key) && Boolean(c.layers)),
    {
      message: 'Component must specify either { size, ops } or { key, layers }',
    }
  );

export const BuildPassSchema = z.object({
  id: z.string().min(1),
  description: z.string().default(''),
  ops: z.array(BuildOpSchema),
});

export const AreaBlueprintSchema = z.object({
  version: z.literal('1.0').default('1.0'),
  zone: z.string().min(1),
  clip: z.enum(['bounds', 'interior']).default('bounds'),
  protectShell: z.boolean().default(true),
  protectOpenings: z.boolean().default(true),
  vars: z.record(z.string(), z.union([z.number(), z.string()])).default({}),
  palettes: z.record(z.string(), BlockSpecSchema).default({}),
  components: z.record(z.string(), ComponentDefSchema).default({}),
  passes: z.array(BuildPassSchema).min(1),
});

export const BlockEntityEntrySchema = z
  .object({
    pos: Vec3ExprSchema,
    items: z.array(ItemStackSchema).optional(),
    signLines: z.array(z.string()).max(4).optional(),
    signText: z.array(z.string()).max(4).optional(),
    spawnerMob: z.string().min(1).optional(),
    crafterDisabledSlots: z.array(z.number().int().min(0).max(8)).optional(),
    lecternPage: z.number().int().min(0).optional(),
    jukeboxRecord: z.string().min(1).optional(),
    comparatorSignal: z.number().int().min(0).max(15).optional(),
  })
  .transform(({ signText, signLines, ...rest }) => ({
    ...rest,
    ...(signLines ?? signText ? { signLines: signLines ?? signText } : {}),
  }));

export const SimMobTypeSchema = z.enum([
  'zombie',
  'skeleton',
  'creeper',
  'spider',
  'witch',
  'enderman',
  'iron_golem',
  'villager',
  'chicken',
  'cow',
  'sheep',
  'pig',
  'slime',
  'zombified_piglin',
  'blaze',
  'wither_skeleton',
  'guardian',
  'drowned',
  'cat',
  'snow_golem',
  'endermite',
]);

export const SimEntityTypeSchema = z.union([
  SimMobTypeSchema,
  z.enum(['minecart', 'hopper_minecart', 'chest_minecart', 'tnt_minecart', 'item']),
]);

export const SimSpawnerSchema = z.object({
  id: z.string().min(1),
  type: z.enum(['point', 'zone', 'dark_room', 'villager_golem', 'cage']).default('point'),
  mob: z.union([SimMobTypeSchema, z.array(SimMobTypeSchema).min(1)]).default('zombie'),
  pos: Vec3ExprSchema.optional(),
  from: Vec3ExprSchema.optional(),
  to: Vec3ExprSchema.optional(),
  intervalTicks: z.number().int().min(1).max(24000).default(60),
  count: z.number().int().min(1).max(16).default(1),
  maxNearby: z.number().int().min(1).max(128).default(16),
  baby: z.boolean().optional(),
  woolColor: z.string().optional(),
  lightMax: z.number().int().min(0).max(15).optional(),
  requireSolidFloor: z.boolean().optional(),
  enabled: z.boolean().default(true),
});

export const SimInitialEntitySchema = z.object({
  id: z.string().min(1).optional(),
  type: SimEntityTypeSchema,
  pos: z.tuple([NumExprSchema, NumExprSchema, NumExprSchema]),
  facing: HorizontalDirSchema.optional(),
  velocity: z.tuple([z.number(), z.number(), z.number()]).optional(),
  baby: z.boolean().optional(),
  woolColor: z.string().optional(),
  sheared: z.boolean().optional(),
  sitting: z.boolean().optional(),
  inMinecart: z.boolean().optional(),
  nameTag: z.string().optional(),
  slimeSize: z.union([z.literal(1), z.literal(2), z.literal(4)]).optional(),
  item: z.string().min(1).optional(),
  count: z.number().int().min(1).max(64).optional(),
  items: z.array(ItemStackSchema).optional(),
});

export const SimTriggerSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  action: z.enum(['pulse_button', 'toggle_lever', 'inject_items', 'trigger_spawner', 'grow_crops']),
  pos: Vec3ExprSchema.optional(),
  items: z.array(ItemStackSchema).optional(),
  spawnerId: z.string().optional(),
});

export const SimulationConfigSchema = z.object({
  enabled: z.boolean().default(true),
  autoStart: z.boolean().default(false),
  tickRate: z.number().min(1).max(100).default(20),
  randomTickSpeed: z.number().int().min(0).max(300).default(30),
  mobGriefing: z.boolean().default(true),
  dayTime: z.number().int().min(0).max(24000).default(6000),
  dimension: z.enum(['overworld', 'nether', 'end']).default('overworld'),
  maxEntities: z.number().int().min(1).max(500).default(120),
  spawners: z.array(SimSpawnerSchema).default([]),
  entities: z.array(SimInitialEntitySchema).default([]),
  triggers: z.array(SimTriggerSchema).default([]),
});

export const BuildBlueprintSchema = z.object({
  version: z.enum(['1.0', '1.1', '1.2']).default('1.0'),
  meta: z.object({
    name: z.string().min(1),
    author: z.string().default('MCBuild Architect'),
    description: z.string().default(''),
    style: z.string().default('custom'),
    mode: z.enum(['aesthetic', 'technical', 'hybrid']).default('aesthetic'),
    size: z.tuple([
      z.number().int().min(1).max(256),
      z.number().int().min(1).max(256),
      z.number().int().min(1).max(256),
    ]),
    front: HorizontalDirSchema.default('south'),
    mcDataVersion: z.number().int().default(4189),
  }),
  vars: z.record(z.string(), z.union([z.number(), z.string()])).default({}),
  zones: z.record(z.string(), ZoneDefSchema).default({}),
  areaFiles: z.record(z.string().min(1), z.string().min(1)).optional(),
  palettes: z.record(z.string(), BlockSpecSchema).default({}),
  components: z.record(z.string(), ComponentDefSchema).default({}),
  passes: z.array(BuildPassSchema).min(1),
  blockEntities: z.array(BlockEntityEntrySchema).optional(),
  containers: z.array(BlockEntityEntrySchema).optional(),
  simulation: SimulationConfigSchema.optional(),
});

export type ZoneOpeningDef = z.infer<typeof ZoneOpeningSchema>;
export type ZoneDef = z.infer<typeof ZoneDefSchema>;
export type ComponentDef = z.infer<typeof ComponentDefSchema>;
export type BuildPass = z.infer<typeof BuildPassSchema>;
export type AreaBlueprint = z.infer<typeof AreaBlueprintSchema>;
export type BuildBlueprint = z.infer<typeof BuildBlueprintSchema>;

export class BlueprintValidationError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super(`Invalid .mcbuild.json blueprint:\n${issues.map((i) => `  - ${i}`).join('\n')}`);
    this.name = 'BlueprintValidationError';
    this.issues = issues;
  }
}

export function parseBuildBlueprint(input: unknown): BuildBlueprint {
  const result = BuildBlueprintSchema.safeParse(input);
  if (!result.success) {
    const formatted = result.error.issues.map((iss) => {
      const pathStr = iss.path.length > 0 ? iss.path.join('.') : '<root>';
      return `[${pathStr}] ${iss.message}`;
    });
    throw new BlueprintValidationError(formatted);
  }
  return result.data;
}

export function parseAreaBlueprint(input: unknown): AreaBlueprint {
  const result = AreaBlueprintSchema.safeParse(input);
  if (!result.success) {
    const formatted = result.error.issues.map((iss) => {
      const pathStr = iss.path.length > 0 ? iss.path.join('.') : '<root>';
      return `[${pathStr}] ${iss.message}`;
    });
    throw new BlueprintValidationError(formatted);
  }
  return result.data;
}
