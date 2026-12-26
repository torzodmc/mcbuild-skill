import { describe, expect, it, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { NbtFile } from 'deepslate';
import type { RawBlocksJson } from '../src/core/types.ts';
import { BlockRegistry } from '../src/core/registry/block-registry.ts';
import { parseBuildBlueprint } from '../src/core/schema.ts';
import { compileBlueprint } from '../src/core/compiler/compile.ts';
import { lintPhysics } from '../src/core/linter/physics-linter.ts';
import { lintRedstone } from '../src/core/linter/redstone-linter.ts';
import { lintSpatial, lintSpatialIssues } from '../src/core/linter/spatial-linter.ts';
import { exportLitematic, importLitematic } from '../src/core/schematic/litematic.ts';

let registry: BlockRegistry;

beforeAll(() => {
  const raw = JSON.parse(
    readFileSync(resolve(process.cwd(), 'public/mcmeta/blocks.json'), 'utf8')
  ) as RawBlocksJson;
  registry = new BlockRegistry(raw);
});

const SAMPLE_FILES = [
  'public/samples/gothic-alchemist-house.mcbuild.json',
  'public/samples/arcane-wizard-tower.mcbuild.json',
  'public/samples/auto-storage-sorter-8slice.mcbuild.json',
  'public/samples/observer-sugarcane-farm.mcbuild.json',
  'public/samples/iron-golem-farm.mcbuild.json',
  'public/samples/rail-mob-pickup-grinder.mcbuild.json',
  'public/samples/auto-wool-and-piston-farm.mcbuild.json',
];

describe('Showcase Builds E2E Verification', () => {
  for (const relPath of SAMPLE_FILES) {
    it(`${relPath} compiles with 0 errors and round-trips through .litematic`, () => {
      const json = JSON.parse(readFileSync(resolve(process.cwd(), relPath), 'utf8'));
      const bp = parseBuildBlueprint(json);
      const compiled = compileBlueprint(bp, registry, (grid, reg, blueprint, zones) => [
        ...lintPhysics(grid, reg),
        ...lintRedstone(grid, reg),
        ...lintSpatialIssues(grid, reg, blueprint, zones),
      ]);

      expect(compiled.issues.filter((i) => i.severity === 'error')).toEqual([]);
      expect(compiled.issues).toEqual([]);
      const spatial = lintSpatial(compiled.grid, registry, bp, compiled.zones);
      expect(spatial.summary.skyLeakCount).toBe(0);
      expect(spatial.summary.unreachableRooms).toBe(0);
      expect(compiled.stats.nonAirBlocks).toBeGreaterThan(50);

      const bytes = exportLitematic(compiled.grid, {
        name: bp.meta.name,
        author: bp.meta.author,
        description: bp.meta.description,
        mcDataVersion: bp.meta.mcDataVersion,
      });
      expect(() => NbtFile.read(bytes)).not.toThrow();

      const decoded = importLitematic(bytes, registry);
      expect(decoded.grid.countNonAir()).toBe(compiled.grid.countNonAir());
    });
  }
});
