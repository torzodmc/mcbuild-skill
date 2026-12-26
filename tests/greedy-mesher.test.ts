import { describe, expect, it } from 'vitest';
import {
  FACE_AXIS_DEFS,
  PACKED_VERTEX_STRIDE,
  mergeGreedySlice16,
} from '../src/web/renderer/greedy-chunk-mesher.ts';
import { MATERIAL_METALLIC, classifyBlockMaterial } from '../src/web/renderer/voxel-lighting.ts';

describe('WebGL 2 Greedy Chunk Mesher & PBR Material Classification', () => {
  it('collapses a solid 16x16 uniform slice (256 faces) into 1 single greedy quad', () => {
    const mask = new Int32Array(256).fill(7);
    const rects: number[] = [];
    const count = mergeGreedySlice16(mask, rects);
    expect(count).toBe(1);
    expect(rects).toEqual([0, 0, 16, 16, 7]);
  });

  it('merges L-shaped & multi-material 16x16 slices accurately with exact cell coverage', () => {
    const mask = new Int32Array(256);
    // Stone frame around a central 8x8 oak floor
    for (let v = 0; v < 16; v++) {
      for (let u = 0; u < 16; u++) {
        const inside = u >= 4 && u < 12 && v >= 4 && v < 12;
        mask[v * 16 + u] = inside ? 2 : 1;
      }
    }
    const rects: number[] = [];
    const count = mergeGreedySlice16(mask, rects);
    // 256 block faces should merge into exactly 5 rectangles (top, left, center, right, bottom)!
    expect(count).toBe(5);

    // Reconstruct every cell from output rects and verify zero overlap & 100% coverage
    const reconstructed = new Int32Array(256);
    for (let i = 0; i < rects.length; i += 5) {
      const [u0, v0, w, h, key] = rects.slice(i, i + 5);
      for (let dv = 0; dv < h; dv++) {
        for (let du = 0; du < w; du++) {
          const idx = (v0 + dv) * 16 + (u0 + du);
          expect(reconstructed[idx]).toBe(0); // zero overlap
          reconstructed[idx] = key;
        }
      }
    }
    for (let v = 0; v < 16; v++) {
      for (let u = 0; u < 16; u++) {
        const expected = u >= 4 && u < 12 && v >= 4 && v < 12 ? 2 : 1;
        expect(reconstructed[v * 16 + u]).toBe(expected);
      }
    }
  });

  it('keeps interleaved vertex stride 4-byte aligned and classifies metallic/polished PBR blocks', () => {
    expect(PACKED_VERTEX_STRIDE).toBe(44);
    expect(PACKED_VERTEX_STRIDE % 4).toBe(0);
    expect(FACE_AXIS_DEFS).toHaveLength(6);

    expect(classifyBlockMaterial({ name: 'minecraft:copper_block', properties: {} })).toBe(
      MATERIAL_METALLIC
    );
    expect(classifyBlockMaterial({ name: 'minecraft:amethyst_block', properties: {} })).toBe(
      MATERIAL_METALLIC
    );
    expect(classifyBlockMaterial({ name: 'minecraft:polished_andesite', properties: {} })).toBe(
      MATERIAL_METALLIC
    );
    expect(classifyBlockMaterial({ name: 'minecraft:smooth_quartz', properties: {} })).toBe(
      MATERIAL_METALLIC
    );
  });
});
