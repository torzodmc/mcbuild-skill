import { Identifier } from 'deepslate';
import { describe, expect, it } from 'vitest';
import { isFullSolidCube } from '../src/core/compiler/auto-state.ts';
import { VoxelGrid } from '../src/core/voxel-grid.ts';
import { SparseChunkGrid } from '../src/core/sparse-grid.ts';
import { getBlockFlagsForRender } from '../src/web/renderer/tint-colors.ts';
import {
  MATERIAL_EMISSIVE,
  MATERIAL_FOLIAGE,
  MATERIAL_GLASS,
  MATERIAL_WATER,
  buildVoxelLightingSampler,
  classifyBlockMaterial,
  getBlockLightColor,
} from '../src/web/renderer/voxel-lighting.ts';
import {
  SHADER_PRESETS,
  SHADER_PRESET_ORDER,
  computeSunDirection,
} from '../src/web/renderer/shader-presets.ts';

describe('Voxel Shader Lighting & Presets', () => {
  it('propagates warm lantern and cool soul-lantern RGB light with solid-wall occlusion (dense BFS)', () => {
    const grid = new VoxelGrid([16, 10, 16]);
    // Sealed dividing stone wall at x = 8
    for (let y = 0; y < 10; y++) {
      for (let z = 0; z < 16; z++) {
        grid.set(8, y, z, { name: 'minecraft:stone_bricks', properties: {} });
      }
    }
    grid.set(4, 3, 8, { name: 'minecraft:lantern', properties: { hanging: 'true' } });
    grid.set(12, 3, 8, { name: 'minecraft:soul_lantern', properties: { hanging: 'true' } });

    const sampler = buildVoxelLightingSampler(grid);
    expect(sampler.isDense).toBe(true);

    const warmNear = sampler.sampleBlockLight(5, 3, 8);
    expect(warmNear[0]).toBeGreaterThan(warmNear[2]); // amber red > blue

    const coolNear = sampler.sampleBlockLight(11, 3, 8);
    expect(coolNear[2]).toBeGreaterThan(coolNear[0]); // soul cyan blue > red

    // Warm lantern must NOT leak through solid stone wall into x=9
    const behindWallWarm = sampler.sampleBlockLight(9, 3, 8);
    expect(behindWallWarm[0]).toBeLessThan(coolNear[0] + 0.05);
  });

  it('occludes sky light beneath solid roofs and darkens corner AO creases', () => {
    const grid = new VoxelGrid([12, 10, 12]);
    for (let x = 2; x <= 9; x++) {
      for (let z = 2; z <= 9; z++) {
        grid.set(x, 0, z, { name: 'minecraft:stone_bricks', properties: {} });
        grid.set(x, 6, z, { name: 'minecraft:spruce_planks', properties: {} });
      }
    }
    for (let y = 1; y <= 5; y++) {
      for (let x = 2; x <= 9; x++) {
        grid.set(x, y, 2, { name: 'minecraft:stone_bricks', properties: {} });
        grid.set(x, y, 9, { name: 'minecraft:stone_bricks', properties: {} });
      }
      for (let z = 2; z <= 9; z++) {
        grid.set(2, y, z, { name: 'minecraft:stone_bricks', properties: {} });
        grid.set(9, y, z, { name: 'minecraft:stone_bricks', properties: {} });
      }
    }

    const sampler = buildVoxelLightingSampler(grid);
    expect(sampler.sampleSkyLight(5, 8, 5)).toBeCloseTo(1.0);
    expect(sampler.sampleSkyLight(5, 2, 5)).toBeLessThan(0.1);

    // Inner corner floor vertex at (3, 1, 3) bordered by walls at x=2 and z=2 should darken AO
    const aoCorner = sampler.sampleCornerAo(3, 0, 3, 3.0, 1.0, 3.0, 0, 1, 0);
    const aoOpen = sampler.sampleCornerAo(5, 0, 5, 5.5, 1.0, 5.5, 0, 1, 0);
    expect(aoCorner).toBeLessThan(aoOpen);
  });

  it('uses sparse spatial-hash sampler on massive assemblies without allocating giant arrays', () => {
    const world = new SparseChunkGrid([320, 84, 320]);
    world.set(100, 10, 100, { name: 'minecraft:sea_lantern', properties: {} });
    // Place a 5x5 solid roof slab above the lantern
    for (let x = 98; x <= 102; x++) {
      for (let z = 98; z <= 102; z++) {
        world.set(x, 20, z, { name: 'minecraft:stone_bricks', properties: {} });
      }
    }

    const sampler = buildVoxelLightingSampler(world);
    expect(sampler.isDense).toBe(false);

    const glow = sampler.sampleBlockLight(102, 10, 100);
    expect(glow[2]).toBeGreaterThan(0.6); // icy aqua sea lantern
    expect(sampler.sampleSkyLight(100, 10, 100)).toBeLessThan(0.4);
    expect(sampler.sampleSkyLight(100, 25, 100)).toBeCloseTo(1.0);
  });

  it('classifies emissive, water, foliage, and glass materials accurately', () => {
    expect(classifyBlockMaterial({ name: 'minecraft:lantern', properties: {} })).toBe(
      MATERIAL_EMISSIVE
    );
    expect(classifyBlockMaterial({ name: 'minecraft:water', properties: {} })).toBe(MATERIAL_WATER);
    expect(classifyBlockMaterial({ name: 'minecraft:azalea_leaves', properties: {} })).toBe(
      MATERIAL_FOLIAGE
    );
    expect(classifyBlockMaterial({ name: 'minecraft:glass_pane', properties: {} })).toBe(
      MATERIAL_GLASS
    );
    expect(
      classifyBlockMaterial({ name: 'minecraft:copper_bulb', properties: { lit: 'true' } })
    ).toBe(MATERIAL_EMISSIVE);
    expect(
      classifyBlockMaterial({ name: 'minecraft:copper_bulb', properties: { lit: 'false' } })
    ).not.toBe(MATERIAL_EMISSIVE);

    const ochre = getBlockLightColor({ name: 'minecraft:ochre_froglight', properties: {} });
    const soul = getBlockLightColor({ name: 'minecraft:soul_torch', properties: {} });
    expect(ochre[0]).toBeGreaterThan(soul[0]);
    expect(soul[2]).toBeGreaterThan(ochre[2]);
  });

  it('provides valid normalized sun directions and non-blinding bloom thresholds for every shader preset', () => {
    expect(SHADER_PRESET_ORDER).toContain('golden_hour');
    expect(SHADER_PRESET_ORDER).toContain('studio_flat');
    for (const id of SHADER_PRESET_ORDER) {
      const cfg = SHADER_PRESETS[id];
      const [sx, sy, sz] = computeSunDirection(cfg, 0, 0);
      expect(Math.hypot(sx, sy, sz)).toBeCloseTo(1.0, 5);
      expect(sy).toBeGreaterThan(0);
      if (!cfg.isFlat && id !== 'moonlight') {
        expect(cfg.bloomThreshold).toBeGreaterThanOrEqual(1.2);
      }
    }
  });

  it('never marks flowers, potted plants, grates, or carpets as full opaque cubes (prevents void holes under flowers)', () => {
    const nonSolidBlocks = [
      'poppy',
      'dandelion',
      'cornflower',
      'red_tulip',
      'open_eyeblossom',
      'closed_eyeblossom',
      'potted_poppy',
      'potted_azalea_bush',
      'azalea',
      'flowering_azalea',
      'short_grass',
      'pale_hanging_moss',
      'moss_carpet',
      'pale_moss_carpet',
      'copper_grate',
      'oxidized_copper_grate',
      'campfire',
      'snow',
    ];
    for (const name of nonSolidBlocks) {
      expect(isFullSolidCube({ name: `minecraft:${name}`, properties: {} })).toBe(false);
      expect(getBlockFlagsForRender(Identifier.create(name)).opaque).toBe(false);
    }
    expect(isFullSolidCube({ name: 'minecraft:grass_block', properties: {} })).toBe(true);
    expect(getBlockFlagsForRender(Identifier.create('grass_block')).opaque).toBe(true);
  });
});
