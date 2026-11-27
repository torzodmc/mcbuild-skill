import { z } from 'zod';
import {
  BlockSpecSchema,
  BuildPassSchema,
  HorizontalDirSchema,
  MirrorAxisSchema,
  RotationSchema,
  Vec3ExprSchema,
} from '../schema.ts';

export const SocketKindSchema = z.enum(['doorway', 'hallway', 'wall_walk', 'bridge']);

export const AssemblySocketSchema = z.object({
  id: z.string().min(1),
  pos: Vec3ExprSchema,
  facing: HorizontalDirSchema,
  width: z.number().int().min(1).max(16).default(2),
  height: z.number().int().min(2).max(16).default(3),
  kind: SocketKindSchema.default('doorway'),
});

export const AssemblyModuleDeclSchema = z.object({
  file: z.string().min(1),
  sockets: z.array(AssemblySocketSchema).default([]),
});

export const PlacementRepeatSchema = z.object({
  count: Vec3ExprSchema,
  step: Vec3ExprSchema,
});

export const AssemblyPlacementSchema = z.object({
  id: z.string().min(1),
  module: z.string().min(1),
  at: Vec3ExprSchema,
  rotate: RotationSchema.default(0),
  mirror: MirrorAxisSchema.default('none'),
  regionGroup: z.string().min(1).optional(),
  repeat: PlacementRepeatSchema.optional(),
  overlapAllowed: z.boolean().default(false),
  mask: z.enum(['replace_all', 'only_air']).default('replace_all'),
});

export const AssemblyConnectionSchema = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
  maxGap: z.number().int().min(0).max(8).default(1),
});

export const AssemblyBlueprintSchema = z.object({
  version: z.literal('1.0').default('1.0'),
  meta: z.object({
    name: z.string().min(1),
    author: z.string().default('MCBuild Architect'),
    description: z.string().default(''),
    style: z.string().default('custom'),
    mode: z.enum(['aesthetic', 'technical', 'hybrid']).default('aesthetic'),
    size: z.tuple([
      z.number().int().min(1).max(1024),
      z.number().int().min(1).max(384),
      z.number().int().min(1).max(1024),
    ]),
    front: HorizontalDirSchema.default('south'),
    mcDataVersion: z.number().int().default(4189),
  }),
  vars: z.record(z.string(), z.union([z.number(), z.string()])).default({}),
  palettes: z.record(z.string(), BlockSpecSchema).default({}),
  sitePasses: z.array(BuildPassSchema).default([]),
  modules: z.record(z.string(), AssemblyModuleDeclSchema),
  placements: z.array(AssemblyPlacementSchema).min(1),
  connections: z.array(AssemblyConnectionSchema).default([]),
});

export type AssemblyBlueprint = z.infer<typeof AssemblyBlueprintSchema>;
export type AssemblySocketInput = z.infer<typeof AssemblySocketSchema>;
export type AssemblyPlacementInput = z.infer<typeof AssemblyPlacementSchema>;
export type AssemblyConnectionInput = z.infer<typeof AssemblyConnectionSchema>;

export class AssemblyValidationError extends Error {
  readonly details: string[];

  constructor(details: string[]) {
    super(`Invalid .mcassembly.json blueprint:\n  - ${details.join('\n  - ')}`);
    this.name = 'AssemblyValidationError';
    this.details = details;
  }
}

export function parseAssemblyBlueprint(raw: unknown): AssemblyBlueprint {
  const result = AssemblyBlueprintSchema.safeParse(raw);
  if (!result.success) {
    const formatted = result.error.issues.map((iss) => {
      const pathStr = iss.path.length > 0 ? iss.path.join('.') : 'root';
      return `[${pathStr}] ${iss.message}`;
    });
    throw new AssemblyValidationError(formatted);
  }
  return result.data;
}
