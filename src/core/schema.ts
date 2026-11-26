import { z } from 'zod';

export const Vec3Schema = z.tuple([z.number().int(), z.number().int(), z.number().int()]);
export const HorizontalDirSchema = z.enum(['north', 'south', 'east', 'west']);
export const Dir6Schema = z.enum(['north', 'south', 'east', 'west', 'up', 'down']);
export const AxisSchema = z.enum(['x', 'y', 'z']);
export const RotationSchema = z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]);
export const MirrorAxisSchema = z.enum(['none', 'x', 'z']);

export const BlockMaskSchema = z.union([
  z.enum(['replace_all', 'only_air', 'only_solid']),
  z.object({ only: z.array(z.string().min(1)).min(1) }),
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
  pos: Vec3Schema,
  block: BlockSpecSchema,
  ...BaseOpFields,
});

export const PointsOpSchema = z.object({
  op: z.literal('points'),
  entries: z.array(z.tuple([z.number().int(), z.number().int(), z.number().int(), BlockSpecSchema])),
  ...BaseOpFields,
});

export const BoxOpSchema = z.object({
  op: z.literal('box'),
  from: Vec3Schema,
  to: Vec3Schema,
  block: BlockSpecSchema,
  mode: z.enum(['solid', 'hollow', 'walls', 'frame']).default('solid'),
  wallThickness: z.number().int().min(1).default(1),
  ...BaseOpFields,
});

export const PlaneOpSchema = z.object({
  op: z.literal('plane'),
  from: Vec3Schema,
  to: Vec3Schema,
  block: BlockSpecSchema,
  ...BaseOpFields,
});

export const LineOpSchema = z.object({
  op: z.literal('line'),
  from: Vec3Schema,
  to: Vec3Schema,
  block: BlockSpecSchema,
  radius: z.number().min(0).default(0),
  ...BaseOpFields,
});

export const CylinderOpSchema = z.object({
  op: z.literal('cylinder'),
  center: Vec3Schema,
  radius: z.union([z.number().positive(), z.tuple([z.number().positive(), z.number().positive()])]),
  height: z.number().int().min(1),
  axis: AxisSchema.default('y'),
  hollow: z.boolean().default(false),
  thickness: z.number().min(0.5).default(1),
  block: BlockSpecSchema,
  ...BaseOpFields,
});

export const SphereOrDomeOpSchema = z.object({
  op: z.enum(['sphere', 'dome']),
  center: Vec3Schema,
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
  baseCenter: Vec3Schema,
  radius: z.number().positive(),
  height: z.number().int().min(1),
  hollow: z.boolean().default(false),
  curve: z.number().positive().default(1),
  block: BlockSpecSchema,
  ...BaseOpFields,
});

export const BezierTubeOpSchema = z.object({
  op: z.literal('bezier_tube'),
  points: z.array(Vec3Schema).min(2),
  radiusStart: z.number().min(0).default(1),
  radiusEnd: z.number().min(0).default(0.5),
  block: BlockSpecSchema,
  ...BaseOpFields,
});

export const GableRoofOpSchema = z.object({
  op: z.literal('gable_roof'),
  from: Vec3Schema,
  to: Vec3Schema,
  ridgeAxis: z.enum(['x', 'z']),
  pitch: z.enum(['normal', 'steep', 'shallow']).default('normal'),
  overhang: z.number().int().min(0).max(3).default(1),
  stairsBlock: BlockSpecSchema,
  slabBlock: BlockSpecSchema,
  gableWallBlock: BlockSpecSchema.optional(),
  soffitTrimBlock: BlockSpecSchema.optional(),
  ...BaseOpFields,
});

export const HipRoofOpSchema = z.object({
  op: z.literal('hip_roof'),
  from: Vec3Schema,
  to: Vec3Schema,
  overhang: z.number().int().min(0).max(3).default(1),
  stairsBlock: BlockSpecSchema,
  slabBlock: BlockSpecSchema,
  ...BaseOpFields,
});

export const ArchOpSchema = z.object({
  op: z.literal('arch'),
  from: Vec3Schema,
  to: Vec3Schema,
  style: z.enum(['round', 'pointed_gothic', 'segmental']).default('round'),
  block: BlockSpecSchema,
  trimStairs: BlockSpecSchema.optional(),
  carveInterior: z.boolean().default(true),
  ...BaseOpFields,
});

export const StairsRunOpSchema = z.object({
  op: z.literal('stairs_run'),
  from: Vec3Schema,
  direction: HorizontalDirSchema,
  steps: z.number().int().min(1),
  width: z.number().int().min(1).default(1),
  stairsBlock: BlockSpecSchema,
  supportBlock: BlockSpecSchema.optional(),
  headroomClear: z.number().int().min(0).default(3),
  ...BaseOpFields,
});

export const SpiralStairsOpSchema = z.object({
  op: z.literal('spiral_stairs'),
  center: Vec3Schema,
  height: z.number().int().min(2),
  radius: z.number().int().min(2).max(8).default(2),
  clockwise: z.boolean().default(true),
  pillarBlock: BlockSpecSchema,
  stairsBlock: BlockSpecSchema,
  slabBlock: BlockSpecSchema.optional(),
  ...BaseOpFields,
});

export const DoorOpSchema = z.object({
  op: z.literal('door'),
  pos: Vec3Schema,
  block: z.string().min(1),
  facing: HorizontalDirSchema,
  hinge: z.enum(['left', 'right']).default('left'),
  open: z.boolean().default(false),
  ...BaseOpFields,
});

export const BedOpSchema = z.object({
  op: z.literal('bed'),
  footPos: Vec3Schema,
  facing: HorizontalDirSchema,
  color: z.string().default('red'),
  ...BaseOpFields,
});

export const DoubleChestOpSchema = z.object({
  op: z.literal('double_chest'),
  leftPos: Vec3Schema,
  facing: HorizontalDirSchema,
  trapped: z.boolean().default(false),
  items: z
    .array(
      z.object({
        slot: z.number().int().min(0).max(53),
        id: z.string().min(1),
        count: z.number().int().min(1).max(64).default(1),
      })
    )
    .optional(),
  ...BaseOpFields,
});

export const SignOpSchema = z.object({
  op: z.literal('sign'),
  pos: Vec3Schema,
  block: z.string().default('oak_sign'),
  facing: HorizontalDirSchema.optional(),
  rotation: z.number().int().min(0).max(15).optional(),
  lines: z.array(z.string()).max(4),
  ...BaseOpFields,
});

export const ContainerOpSchema = z.object({
  op: z.literal('container'),
  pos: Vec3Schema,
  block: z.string().min(1),
  facing: Dir6Schema.optional(),
  items: z.array(
    z.object({
      slot: z.number().int().min(0).max(53),
      id: z.string().min(1),
      count: z.number().int().min(1).max(64).default(1),
    })
  ),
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
  pos: Vec3Schema,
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
  ...BaseOpFields,
});

export const HopperChainOpSchema = z.object({
  op: z.literal('hopper_chain'),
  path: z.array(Vec3Schema).min(1),
  into: Vec3Schema,
  ...BaseOpFields,
});

export const WaterStreamOpSchema = z.object({
  op: z.literal('water_stream'),
  source: Vec3Schema,
  direction: HorizontalDirSchema,
  length: z.number().int().min(1).max(8).default(8),
  channelBlock: BlockSpecSchema.optional(),
  ...BaseOpFields,
});

export const PlaceOpSchema = z.object({
  op: z.literal('place'),
  component: z.string().min(1),
  at: Vec3Schema,
  rotate: RotationSchema.default(0),
  mirror: MirrorAxisSchema.default('none'),
  ...BaseOpFields,
});

export const PolarRepeatOpSchema = z.object({
  op: z.literal('polar_repeat'),
  component: z.string().min(1),
  center: Vec3Schema,
  radius: z.number().int().min(0),
  count: z.union([z.literal(4), z.literal(8)]).default(4),
  baseRotate: RotationSchema.default(0),
  ...BaseOpFields,
});

export const MirrorOpSchema = z.object({
  op: z.literal('mirror'),
  box: z.object({
    from: Vec3Schema,
    to: Vec3Schema,
  }),
  axis: z.enum(['x', 'z']),
  planeCoord: z.number().int(),
  ...BaseOpFields,
});

export const ReplaceOpSchema = z.object({
  op: z.literal('replace'),
  from: Vec3Schema,
  to: Vec3Schema,
  target: z.union([z.string().min(1), z.array(z.string().min(1)).min(1)]),
  with: BlockSpecSchema,
  chance: z.number().min(0).max(1).default(1),
  ...BaseOpFields,
});

export const ScatterOpSchema = z.object({
  op: z.literal('scatter'),
  from: Vec3Schema,
  to: Vec3Schema,
  onTopOf: z.array(z.string().min(1)).min(1),
  block: BlockSpecSchema,
  density: z.number().min(0).max(1).default(0.25),
  ...BaseOpFields,
});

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
  | z.infer<typeof ArchOpSchema>
  | z.infer<typeof StairsRunOpSchema>
  | z.infer<typeof SpiralStairsOpSchema>
  | z.infer<typeof DoorOpSchema>
  | z.infer<typeof BedOpSchema>
  | z.infer<typeof DoubleChestOpSchema>
  | z.infer<typeof SignOpSchema>
  | z.infer<typeof ContainerOpSchema>
  | z.infer<typeof RedstoneComponentOpSchema>
  | z.infer<typeof HopperChainOpSchema>
  | z.infer<typeof WaterStreamOpSchema>
  | z.infer<typeof PlaceOpSchema>
  | RepeatOp
  | z.infer<typeof PolarRepeatOpSchema>
  | z.infer<typeof MirrorOpSchema>
  | z.infer<typeof ReplaceOpSchema>
  | z.infer<typeof ScatterOpSchema>;

export interface RepeatOp {
  op: 'repeat';
  count: [number, number, number];
  step: [number, number, number];
  component?: string;
  at?: [number, number, number];
  rotate?: 0 | 90 | 180 | 270;
  mirror?: 'none' | 'x' | 'z';
  template?: BuildOp;
  ops?: BuildOp[];
  mask?: z.infer<typeof BlockMaskSchema>;
  seed?: number;
}

export const RepeatOpSchema = z.object({
  op: z.literal('repeat'),
  count: Vec3Schema,
  step: Vec3Schema,
  component: z.string().min(1).optional(),
  at: Vec3Schema.optional(),
  rotate: RotationSchema.optional(),
  mirror: MirrorAxisSchema.optional(),
  template: z.lazy((): z.ZodType<BuildOp, z.ZodTypeDef, unknown> => BuildOpSchema).optional(),
  ops: z.array(z.lazy((): z.ZodType<BuildOp, z.ZodTypeDef, unknown> => BuildOpSchema)).optional(),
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
  ArchOpSchema,
  StairsRunOpSchema,
  SpiralStairsOpSchema,
  DoorOpSchema,
  BedOpSchema,
  DoubleChestOpSchema,
  SignOpSchema,
  ContainerOpSchema,
  RedstoneComponentOpSchema,
  HopperChainOpSchema,
  WaterStreamOpSchema,
  PlaceOpSchema,
  RepeatOpSchema,
  PolarRepeatOpSchema,
  MirrorOpSchema,
  ReplaceOpSchema,
  ScatterOpSchema,
]);

export const ComponentDefSchema = z.object({
  size: Vec3Schema,
  ops: z.array(BuildOpSchema),
});

export const BuildPassSchema = z.object({
  id: z.string().min(1),
  description: z.string().default(''),
  ops: z.array(BuildOpSchema),
});

export const BuildBlueprintSchema = z.object({
  version: z.literal('1.0').default('1.0'),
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
  palettes: z.record(z.string(), BlockSpecSchema).default({}),
  components: z.record(z.string(), ComponentDefSchema).default({}),
  passes: z.array(BuildPassSchema).min(1),
});

export type ComponentDef = z.infer<typeof ComponentDefSchema>;
export type BuildPass = z.infer<typeof BuildPassSchema>;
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
