import type {
  BlockMask,
  BlockSpec,
  CanonicalBlockState,
  LintIssue,
  Vec3,
} from '../types.ts';
import type { BlockRegistry } from '../registry/block-registry.ts';
import { sortProperties } from '../registry/block-registry.ts';
import { SeededRng, hashCoords } from '../rng.ts';
import type { ComponentDef } from '../schema.ts';
import { VoxelGrid } from '../voxel-grid.ts';

export class CompileContext {
  readonly registry: BlockRegistry;
  readonly palettes: Record<string, BlockSpec>;
  readonly components: Record<string, ComponentDef>;
  /** Maps grid voxel index -> property keys explicitly specified by the author (protected from auto-state) */
  readonly explicitLocks = new Map<number, Set<string>>();
  readonly warnings: LintIssue[] = [];
  private oobWarnCount = 0;

  constructor(
    registry: BlockRegistry,
    palettes: Record<string, BlockSpec>,
    components: Record<string, ComponentDef>
  ) {
    this.registry = registry;
    this.palettes = palettes;
    this.components = components;
  }

  resolveBlockSpec(
    spec: BlockSpec,
    seed: number,
    x: number,
    y: number,
    z: number,
    depth = 0
  ): { state: CanonicalBlockState; explicitKeys: Set<string> } {
    if (depth > 8) {
      throw new Error(`Circular palette reference detected for "${String(spec)}"`);
    }

    let chosenStr: string;
    if (typeof spec === 'string') {
      if (spec.startsWith('$')) {
        const ref = this.palettes[spec] ?? this.palettes[spec.slice(1)];
        if (!ref) {
          throw new Error(
            `Unknown palette reference "${spec}". Defined palettes: [${Object.keys(this.palettes).join(', ')}]`
          );
        }
        return this.resolveBlockSpec(ref, seed, x, y, z, depth + 1);
      }
      chosenStr = spec;
    } else {
      const rng = new SeededRng(hashCoords(seed, x, y, z));
      chosenStr = rng.pickWeighted(
        spec.map((entry) => ({ item: entry.block, weight: entry.weight }))
      );
      if (chosenStr.startsWith('$')) {
        return this.resolveBlockSpec(chosenStr, seed, x, y, z, depth + 1);
      }
    }

    return this.registry.parseBlockStateWithMeta(chosenStr);
  }

  private recordOutOfBounds(pos: Vec3, label: string): void {
    if (this.oobWarnCount < 15) {
      this.warnings.push({
        severity: 'warning',
        code: 'OUT_OF_BOUNDS_CLIP',
        pos,
        message: `${label} wrote outside grid bounds at [${pos.join(', ')}] and was clipped.`,
        suggestion: 'Increase meta.size or shift the op coordinates inward.',
      });
    }
    this.oobWarnCount++;
  }

  placeSpec(
    grid: VoxelGrid,
    x: number,
    y: number,
    z: number,
    spec: BlockSpec,
    seed: number,
    mask?: BlockMask,
    overrideProps?: Record<string, string>,
    lockOverrides?: string[],
    opLabel = 'op'
  ): boolean {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (!grid.inBounds(ix, iy, iz)) {
      this.recordOutOfBounds([ix, iy, iz], opLabel);
      return false;
    }

    const parsed = this.resolveBlockSpec(spec, seed, ix, iy, iz);
    const mergedProps = { ...parsed.state.properties };
    const locks = new Set(parsed.explicitKeys);

    if (overrideProps) {
      const allowed = this.registry.getAllowedProperties(parsed.state.name);
      for (const [k, v] of Object.entries(overrideProps)) {
        if (k in allowed && allowed[k].includes(v)) {
          mergedProps[k] = v;
        }
      }
    }
    if (lockOverrides) {
      for (const k of lockOverrides) locks.add(k);
    }

    const finalState: CanonicalBlockState = {
      name: parsed.state.name,
      properties: sortProperties(mergedProps),
    };

    const placed = grid.set(ix, iy, iz, finalState, mask);
    if (placed) {
      const idx = grid.index(ix, iy, iz);
      if (locks.size > 0) {
        this.explicitLocks.set(idx, locks);
      } else {
        this.explicitLocks.delete(idx);
      }
    }
    return placed;
  }

  placeState(
    grid: VoxelGrid,
    x: number,
    y: number,
    z: number,
    state: CanonicalBlockState,
    mask?: BlockMask,
    explicitKeys?: Iterable<string>,
    opLabel = 'op'
  ): boolean {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (!grid.inBounds(ix, iy, iz)) {
      this.recordOutOfBounds([ix, iy, iz], opLabel);
      return false;
    }
    const placed = grid.set(ix, iy, iz, state, mask);
    if (placed) {
      const idx = grid.index(ix, iy, iz);
      const locks = new Set(explicitKeys ?? []);
      if (locks.size > 0) {
        this.explicitLocks.set(idx, locks);
      } else {
        this.explicitLocks.delete(idx);
      }
    }
    return placed;
  }
}

export function normalizeBoxBounds(from: Vec3, to: Vec3): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
} {
  return {
    minX: Math.min(from[0], to[0]),
    maxX: Math.max(from[0], to[0]),
    minY: Math.min(from[1], to[1]),
    maxY: Math.max(from[1], to[1]),
    minZ: Math.min(from[2], to[2]),
    maxZ: Math.max(from[2], to[2]),
  };
}
