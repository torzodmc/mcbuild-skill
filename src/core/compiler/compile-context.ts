import type {
  BlockMask,
  BlockSpec,
  CanonicalBlockState,
  LintIssue,
  ResolvedZone,
  Vec3,
  VoxelVolume,
} from '../types.ts';
import type { BlockRegistry } from '../registry/block-registry.ts';
import { sortProperties } from '../registry/block-registry.ts';
import { SeededRng, hashCoords } from '../rng.ts';
import type { ComponentDef } from '../schema.ts';
import { isAirName } from '../voxel-grid.ts';

export interface ProtectedAirEntry {
  label: string;
  enforce: 'block' | 'warn';
}

export interface ActiveClipBox {
  min: Vec3;
  max: Vec3;
  zoneName: string;
}

export class CompileContext {
  readonly registry: BlockRegistry;
  palettes: Record<string, BlockSpec>;
  components: Record<string, ComponentDef>;
  /** Maps grid voxel index -> property keys explicitly specified by the author (protected from auto-state) */
  readonly explicitLocks = new Map<number, Set<string>>();
  /** Maps grid voxel index -> protected airspace reservation */
  readonly protectedAir = new Map<number, ProtectedAirEntry>();
  /** Resolved numeric variables in scope */
  vars: Record<string, number> = {};
  /** Local coordinate origin added by enclosing in_zone op */
  originOffset: Vec3 = [0, 0, 0];
  /** Active zone name when executing inside an in_zone block */
  activeZoneName: string | null = null;
  /** Optional world-coordinate clip box enforced inside boundary-locked in_zone/area blocks */
  activeClip: ActiveClipBox | null = null;
  /** Optional snapshot of structural shell/partition voxels locked against accidental overwrite */
  shellLockedIndices: Set<number> | null = null;
  /** Resolved build zones for spatial QA & summary reporting */
  readonly resolvedZones: Record<string, ResolvedZone> = {};
  readonly warnings: LintIssue[] = [];
  private oobWarnCount = 0;
  private clearanceWarnCount = 0;
  private boundaryErrorCount = 0;
  private shellErrorCount = 0;
  private readonly expandedMaskCache = new WeakMap<object, BlockMask>();
  private readonly weightedSpecCache = new WeakMap<
    object,
    Array<{ item: string; weight: number }>
  >();

  constructor(
    registry: BlockRegistry,
    palettes: Record<string, BlockSpec>,
    components: Record<string, ComponentDef>,
    vars: Record<string, number> = {},
    resolvedZones: Record<string, ResolvedZone> = {}
  ) {
    this.registry = registry;
    this.palettes = palettes;
    this.components = components;
    this.vars = { ...vars };
    this.resolvedZones = { ...resolvedZones };
  }

  private expandSpecBlockNames(entry: string, depth = 0): string[] {
    if (depth > 8) return [];
    const trimmed = entry.trim();
    if (trimmed.startsWith('$')) {
      const ref = this.palettes[trimmed] ?? this.palettes[trimmed.slice(1)];
      if (!ref) return [];
      if (typeof ref === 'string') return this.expandSpecBlockNames(ref, depth + 1);
      return ref.flatMap((w) => this.expandSpecBlockNames(w.block, depth + 1));
    }
    const base = trimmed.split('[')[0].trim();
    if (this.registry.hasBlock(base)) {
      return [this.registry.parseBlockState(base).name];
    }
    return [base.startsWith('minecraft:') ? base : `minecraft:${base}`];
  }

  expandMask(mask?: BlockMask): BlockMask | undefined {
    if (!mask || typeof mask !== 'object') return mask;
    const cached = this.expandedMaskCache.get(mask);
    if (cached) return cached;
    const expanded: BlockMask = {
      only: mask.only ? mask.only.flatMap((s) => this.expandSpecBlockNames(s)) : undefined,
      except: mask.except ? mask.except.flatMap((s) => this.expandSpecBlockNames(s)) : undefined,
    };
    this.expandedMaskCache.set(mask, expanded);
    return expanded;
  }

  registerClearance(
    grid: VoxelVolume,
    x: number,
    y: number,
    z: number,
    label: string,
    enforce: 'block' | 'warn' = 'block'
  ): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (!grid.inBounds(ix, iy, iz)) return;
    this.protectedAir.set(grid.index(ix, iy, iz), { label, enforce });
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
      let weighted = this.weightedSpecCache.get(spec);
      if (!weighted) {
        weighted = spec.map((entry) => ({ item: entry.block, weight: entry.weight }));
        this.weightedSpecCache.set(spec, weighted);
      }
      const rng = new SeededRng(hashCoords(seed, x, y, z));
      chosenStr = rng.pickWeighted(weighted);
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

  private checkClearanceCollision(
    grid: VoxelVolume,
    ix: number,
    iy: number,
    iz: number,
    stateName: string,
    opLabel: string
  ): boolean {
    if (isAirName(stateName)) return false;
    const idx = grid.index(ix, iy, iz);
    const guard = this.protectedAir.get(idx);
    if (!guard) return false;

    if (this.clearanceWarnCount < 25) {
      this.warnings.push({
        severity: guard.enforce === 'block' ? 'warning' : 'error',
        code: 'CLEARANCE_COLLISION',
        pos: [ix, iy, iz],
        block: stateName,
        message: `${opLabel} tried to place ${stateName} inside protected airspace "${guard.label}" at [${ix}, ${iy}, ${iz}].`,
        suggestion:
          guard.enforce === 'block'
            ? 'The write was blocked to preserve passable headroom; adjust your floor/wall mask or bounds.'
            : 'Leave stairwell/doorway clearance open or use mask: "only_air".',
      });
    }
    this.clearanceWarnCount++;
    return guard.enforce === 'block';
  }

  snapshotShellLock(grid: VoxelVolume): Set<number> {
    const locked = new Set<number>();
    grid.forEachNonAir((_x, _y, _z, _st, idx) => {
      locked.add(idx);
    });
    return locked;
  }

  private checkIsolationConstraints(
    grid: VoxelVolume,
    ix: number,
    iy: number,
    iz: number,
    stateName: string,
    mask: BlockMask | undefined,
    opLabel: string
  ): boolean {
    if (this.activeClip) {
      const { min, max, zoneName } = this.activeClip;
      if (
        ix < min[0] ||
        ix > max[0] ||
        iy < min[1] ||
        iy > max[1] ||
        iz < min[2] ||
        iz > max[2]
      ) {
        if (this.boundaryErrorCount < 25) {
          this.warnings.push({
            severity: 'error',
            code: 'ZONE_BOUNDARY_VIOLATION',
            pos: [ix, iy, iz],
            block: stateName,
            message: `${opLabel} inside zone "${zoneName}" wrote ${stateName} outside clipped bounds [${min.join(',')}..${max.join(',')}] at [${ix}, ${iy}, ${iz}].`,
            suggestion: 'Keep coordinates inside 0..$zw-1, 0..$zh-1, 0..$zd-1 or expand zone bounds.',
          });
        }
        this.boundaryErrorCount++;
        return true;
      }
    }

    if (this.shellLockedIndices) {
      const idx = grid.index(ix, iy, iz);
      if (this.shellLockedIndices.has(idx) && !grid.isAir(ix, iy, iz)) {
        if (mask === 'only_air') {
          return true;
        }
        if (!(mask && typeof mask === 'object' && mask.only)) {
          if (this.shellErrorCount < 25) {
            const zoneLabel = this.activeClip?.zoneName ?? 'protected_zone';
            this.warnings.push({
              severity: 'error',
              code: 'SHELL_BORDER_VIOLATION',
              pos: [ix, iy, iz],
              block: stateName,
              message: `${opLabel} inside "${zoneLabel}" attempted to overwrite locked shell/partition block ${grid.getName(ix, iy, iz)} at [${ix}, ${iy}, ${iz}].`,
              suggestion: 'Inset interior furnishings inside wall borders or use mask: "only_air".',
            });
          }
          this.shellErrorCount++;
          return true;
        }
      }
    }

    return false;
  }

  placeSpec(
    grid: VoxelVolume,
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
    if (this.checkIsolationConstraints(grid, ix, iy, iz, parsed.state.name, mask, opLabel)) {
      return false;
    }
    if (this.checkClearanceCollision(grid, ix, iy, iz, parsed.state.name, opLabel)) {
      return false;
    }

    let finalState: CanonicalBlockState = parsed.state;
    let locks: Set<string> = parsed.explicitKeys;

    if (overrideProps || lockOverrides) {
      const mergedProps = { ...parsed.state.properties };
      locks = new Set(parsed.explicitKeys);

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
      finalState = {
        name: parsed.state.name,
        properties: sortProperties(mergedProps),
      };
    }

    const resolvedMask = this.expandMask(mask);
    const placed = grid.set(ix, iy, iz, finalState, resolvedMask);
    if (placed) {
      const idx = grid.index(ix, iy, iz);
      if (locks.size > 0) {
        this.explicitLocks.set(idx, locks === parsed.explicitKeys ? new Set(locks) : locks);
      } else if (this.explicitLocks.size > 0) {
        this.explicitLocks.delete(idx);
      }
    }
    return placed;
  }

  placeState(
    grid: VoxelVolume,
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
    if (this.checkIsolationConstraints(grid, ix, iy, iz, state.name, mask, opLabel)) {
      return false;
    }
    if (this.checkClearanceCollision(grid, ix, iy, iz, state.name, opLabel)) {
      return false;
    }

    const resolvedMask = this.expandMask(mask);
    const placed = grid.set(ix, iy, iz, state, resolvedMask);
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
