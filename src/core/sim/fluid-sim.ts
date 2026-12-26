import type { CanonicalBlockState, HorizontalDir } from '../types.ts';
import type { VoxelGrid } from '../voxel-grid.ts';
import { isAirName } from '../voxel-grid.ts';
import { dirOffset } from '../registry/transform.ts';

const HORIZONTAL_DIRS: HorizontalDir[] = ['north', 'east', 'south', 'west'];

/**
 * Blocks that stop water/lava flow while letting mobs & dropped items pass freely!
 * Core to Minecraft mob grinders, lava blades, item elevators, and water-stream ice highways.
 */
export function isFlowBlockingNonSolid(state: CanonicalBlockState): boolean {
  const n = state.name;
  if (
    n.endsWith('_sign') ||
    n.endsWith('_wall_sign') ||
    n.endsWith('_hanging_sign') ||
    n.endsWith('_wall_hanging_sign') ||
    n.endsWith('_banner') ||
    n.endsWith('_wall_banner') ||
    n.endsWith('_fence_gate') ||
    n.endsWith('_door') ||
    n.endsWith('_trapdoor') ||
    n.endsWith('_button') ||
    n.endsWith('_pressure_plate') ||
    n === 'minecraft:ladder' ||
    n === 'minecraft:vine' ||
    n === 'minecraft:sugar_cane' ||
    n === 'minecraft:bamboo' ||
    n === 'minecraft:cobweb' ||
    n === 'minecraft:kelp' ||
    n === 'minecraft:kelp_plant' ||
    n === 'minecraft:bubble_column'
  ) {
    return true;
  }
  return false;
}

export function isFluidWashable(name: string): boolean {
  return (
    name === 'minecraft:redstone_wire' ||
    name === 'minecraft:repeater' ||
    name === 'minecraft:comparator' ||
    name === 'minecraft:redstone_torch' ||
    name === 'minecraft:redstone_wall_torch' ||
    name === 'minecraft:torch' ||
    name === 'minecraft:wall_torch' ||
    name === 'minecraft:soul_torch' ||
    name === 'minecraft:soul_wall_torch' ||
    name === 'minecraft:lever' ||
    name === 'minecraft:short_grass' ||
    name === 'minecraft:tall_grass' ||
    name === 'minecraft:poppy' ||
    name === 'minecraft:dandelion' ||
    name === 'minecraft:wheat' ||
    name === 'minecraft:carrots' ||
    name === 'minecraft:potatoes' ||
    name === 'minecraft:beetroots' ||
    name.endsWith('_carpet') ||
    name === 'minecraft:snow' ||
    name === 'minecraft:rail' ||
    name === 'minecraft:powered_rail' ||
    name === 'minecraft:detector_rail' ||
    name === 'minecraft:activator_rail'
  );
}

export function isWaterLike(state: CanonicalBlockState): boolean {
  return (
    state.name === 'minecraft:water' ||
    state.name === 'minecraft:bubble_column' ||
    state.properties.waterlogged === 'true'
  );
}

export function isWaterSource(state: CanonicalBlockState): boolean {
  if (state.name === 'minecraft:water') return (parseInt(state.properties.level ?? '0', 10) || 0) === 0;
  if (state.name === 'minecraft:bubble_column') return true;
  return state.properties.waterlogged === 'true';
}

export function getWaterLevel(state: CanonicalBlockState): number {
  if (state.name === 'minecraft:water') return parseInt(state.properties.level ?? '0', 10) || 0;
  if (state.name === 'minecraft:bubble_column') return 0;
  if (state.properties.waterlogged === 'true') return 0;
  return -1;
}

export function getLavaLevel(state: CanonicalBlockState): number {
  if (state.name === 'minecraft:lava') return parseInt(state.properties.level ?? '0', 10) || 0;
  return -1;
}

export function canFluidEnter(state: CanonicalBlockState): boolean {
  if (isAirName(state.name)) return true;
  if (state.name === 'minecraft:water' || state.name === 'minecraft:lava') return true;
  if (isFlowBlockingNonSolid(state)) return false;
  return isFluidWashable(state.name);
}

export function isSolidFluidFloor(state: CanonicalBlockState): boolean {
  if (isAirName(state.name)) return false;
  if (state.name === 'minecraft:water' || state.name === 'minecraft:lava' || state.name === 'minecraft:bubble_column') {
    return false;
  }
  if (isFlowBlockingNonSolid(state)) return false;
  if (isFluidWashable(state.name)) return false;
  return true;
}

/**
 * Computes vanilla horizontal flow push vector for entities inside water or lava at (x, y, z).
 */
export function getFluidFlowVector(
  grid: VoxelGrid,
  x: number,
  y: number,
  z: number,
  fluid: 'water' | 'lava'
): [number, number, number] {
  if (!grid.inBounds(x, y, z)) return [0, 0, 0];
  const st = grid.get(x, y, z);
  const getLvl = fluid === 'water' ? getWaterLevel : getLavaLevel;
  const rawSelf = getLvl(st);
  if (rawSelf < 0) return [0, 0, 0];

  const effLevel = (lvl: number): number => (lvl >= 8 ? 0 : lvl);
  const selfEff = effLevel(rawSelf);

  let fx = 0;
  let fz = 0;

  for (const dir of HORIZONTAL_DIRS) {
    const [dx, , dz] = dirOffset(dir);
    const nx = x + dx;
    const nz = z + dz;
    if (!grid.inBounds(nx, y, nz)) continue;
    const nb = grid.get(nx, y, nz);
    const nbRaw = getLvl(nb);

    if (nbRaw >= 0) {
      const nbEff = effLevel(nbRaw);
      const diff = nbEff - selfEff;
      if (diff !== 0) {
        fx += dx * diff;
        fz += dz * diff;
      }
    } else if (canFluidEnter(nb)) {
      // Check drop-off below neighbor
      const nbBelow = grid.inBounds(nx, y - 1, nz) ? getLvl(grid.get(nx, y - 1, nz)) : -1;
      if (nbBelow >= 0) {
        const diff = effLevel(nbBelow) - (selfEff - 8);
        fx += dx * diff;
        fz += dz * diff;
      }
    }
  }

  const mag = Math.hypot(fx, fz);
  if (mag > 1e-4) {
    return [fx / mag, rawSelf >= 8 ? -0.4 : 0, fz / mag];
  }
  return [0, rawSelf >= 8 ? -0.4 : 0, 0];
}

export class FluidSimulator {
  private readonly grid: VoxelGrid;
  private readonly isNether: boolean;
  private readonly dirtyWater = new Set<number>();
  private readonly dirtyLava = new Set<number>();

  constructor(grid: VoxelGrid, dimension: 'overworld' | 'nether' | 'end' = 'overworld') {
    this.grid = grid;
    this.isNether = dimension === 'nether';
    this.seedAllFluids();
  }

  seedAllFluids(): void {
    this.grid.forEachNonAir((_x, _y, _z, st, idx) => {
      if (st.name === 'minecraft:water' || st.name === 'minecraft:bubble_column' || st.properties.waterlogged === 'true') {
        this.dirtyWater.add(idx);
      } else if (st.name === 'minecraft:lava') {
        this.dirtyLava.add(idx);
      }
    });
  }

  notifyBlockChanged(x: number, y: number, z: number): void {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          const nz = z + dz;
          if (!this.grid.inBounds(nx, ny, nz)) continue;
          const idx = this.grid.index(nx, ny, nz);
          const st = this.grid.get(nx, ny, nz);
          if (isWaterLike(st) || isAirName(st.name)) this.dirtyWater.add(idx);
          if (st.name === 'minecraft:lava' || isAirName(st.name)) this.dirtyLava.add(idx);
        }
      }
    }
  }

  /**
   * Shortest-path BFS (up to `maxDist` blocks) to find horizontal directions leading to a drop-off.
   */
  private findDownhillDirections(
    x: number,
    y: number,
    z: number,
    maxDist: number
  ): HorizontalDir[] {
    if (y <= 0) return [...HORIZONTAL_DIRS];
    let bestDist = maxDist + 1;
    const distByDir: Record<HorizontalDir, number> = {
      north: 99,
      east: 99,
      south: 99,
      west: 99,
    };

    for (const startDir of HORIZONTAL_DIRS) {
      const [sdx, , sdz] = dirOffset(startDir);
      const sx = x + sdx;
      const sz = z + sdz;
      if (!this.grid.inBounds(sx, y, sz)) continue;
      if (!canFluidEnter(this.grid.get(sx, y, sz))) continue;

      // BFS from (sx, y, sz) up to maxDist
      const visited = new Set<number>();
      const queue: Array<[number, number, number]> = [[sx, sz, 1]];
      visited.add(sx + sz * this.grid.size[0]);
      let found = 99;

      while (queue.length > 0) {
        const [cx, cz, dist] = queue.shift()!;
        if (dist >= bestDist) break;
        if (canFluidEnter(this.grid.get(cx, y - 1, cz))) {
          found = dist;
          break;
        }
        if (dist >= maxDist) continue;
        for (const d of HORIZONTAL_DIRS) {
          const [dx, , dz] = dirOffset(d);
          const nx = cx + dx;
          const nz = cz + dz;
          if (!this.grid.inBounds(nx, y, nz)) continue;
          const k = nx + nz * this.grid.size[0];
          if (visited.has(k)) continue;
          if (!canFluidEnter(this.grid.get(nx, y, nz))) continue;
          visited.add(k);
          queue.push([nx, nz, dist + 1]);
        }
      }

      distByDir[startDir] = found;
      if (found < bestDist) bestDist = found;
    }

    if (bestDist > maxDist) return [...HORIZONTAL_DIRS];
    return HORIZONTAL_DIRS.filter((d) => distByDir[d] === bestDist);
  }

  /**
   * Checks water + lava interactions at (x, y, z) when lava or water arrives.
   */
  private tryMixFluid(
    x: number,
    y: number,
    z: number,
    placedFluid: 'water' | 'lava',
    markDirty: (x: number, y: number, z: number, geom?: boolean, light?: boolean) => void
  ): boolean {
    const st = this.grid.get(x, y, z);
    if (placedFluid === 'lava') {
      // Basalt generator: lava next to blue_ice and on top of soul_soil!
      if (y > 0 && this.grid.getName(x, y - 1, z) === 'minecraft:soul_soil') {
        for (const d of HORIZONTAL_DIRS) {
          const [dx, , dz] = dirOffset(d);
          if (this.grid.inBounds(x + dx, y, z + dz) && this.grid.getName(x + dx, y, z + dz) === 'minecraft:blue_ice') {
            this.grid.set(x, y, z, { name: 'minecraft:basalt', properties: { axis: 'y' } });
            markDirty(x, y, z, true, true);
            this.notifyBlockChanged(x, y, z);
            return true;
          }
        }
      }
      // Check water neighbors
      for (const d of HORIZONTAL_DIRS) {
        const [dx, , dz] = dirOffset(d);
        if (this.grid.inBounds(x + dx, y, z + dz) && isWaterLike(this.grid.get(x + dx, y, z + dz))) {
          const isSrc = getLavaLevel(st) === 0;
          this.grid.set(x, y, z, {
            name: isSrc ? 'minecraft:obsidian' : 'minecraft:cobblestone',
            properties: {},
          });
          markDirty(x, y, z, true, true);
          this.notifyBlockChanged(x, y, z);
          return true;
        }
      }
      // Lava falling onto water -> stone!
      if (y > 0 && isWaterLike(this.grid.get(x, y - 1, z))) {
        this.grid.set(x, y - 1, z, { name: 'minecraft:stone', properties: {} });
        markDirty(x, y - 1, z, true, true);
        this.notifyBlockChanged(x, y - 1, z);
        return true;
      }
    } else {
      // Water touching lava
      for (const d of HORIZONTAL_DIRS) {
        const [dx, , dz] = dirOffset(d);
        const nx = x + dx;
        const nz = z + dz;
        if (!this.grid.inBounds(nx, y, nz)) continue;
        const nb = this.grid.get(nx, y, nz);
        if (nb.name === 'minecraft:lava') {
          const isSrc = getLavaLevel(nb) === 0;
          this.grid.set(nx, y, nz, {
            name: isSrc ? 'minecraft:obsidian' : 'minecraft:cobblestone',
            properties: {},
          });
          markDirty(nx, y, nz, true, true);
          this.notifyBlockChanged(nx, y, nz);
        }
      }
    }
    return false;
  }

  /**
   * Synchronizes Soul Sand (drag=false upward) and Magma Block (drag=true downward) bubble columns
   * across any contiguous vertical stack of water source blocks!
   */
  private updateBubbleColumnsAt(
    x: number,
    y: number,
    z: number,
    markDirty: (x: number, y: number, z: number, geom?: boolean, light?: boolean) => void
  ): void {
    const cur = this.grid.get(x, y, z);
    if (cur.name !== 'minecraft:water' && cur.name !== 'minecraft:bubble_column') return;
    if (cur.name === 'minecraft:water' && (parseInt(cur.properties.level ?? '0', 10) || 0) !== 0) return;

    const below = y > 0 ? this.grid.get(x, y - 1, z) : null;
    if (!below) return;

    let wantDrag: 'true' | 'false' | null = null;
    if (below.name === 'minecraft:soul_sand') wantDrag = 'false';
    else if (below.name === 'minecraft:magma_block') wantDrag = 'true';
    else if (below.name === 'minecraft:bubble_column') {
      wantDrag = below.properties.drag === 'true' ? 'true' : 'false';
    }

    if (wantDrag !== null) {
      if (cur.name !== 'minecraft:bubble_column' || cur.properties.drag !== wantDrag) {
        this.grid.set(x, y, z, {
          name: 'minecraft:bubble_column',
          properties: { drag: wantDrag },
        });
        markDirty(x, y, z, false, false);
        if (this.grid.inBounds(x, y + 1, z)) {
          this.dirtyWater.add(this.grid.index(x, y + 1, z));
        }
      }
    } else if (cur.name === 'minecraft:bubble_column') {
      this.grid.set(x, y, z, { name: 'minecraft:water', properties: { level: '0' } });
      markDirty(x, y, z, false, false);
      if (this.grid.inBounds(x, y + 1, z)) {
        this.dirtyWater.add(this.grid.index(x, y + 1, z));
      }
    }
  }

  tickFluids(
    tick: number,
    markDirty: (x: number, y: number, z: number, geom?: boolean, light?: boolean) => void,
    onWashBlock?: (x: number, y: number, z: number, state: CanonicalBlockState) => void
  ): void {
    // Water ticks every 5 game ticks (4x/sec)
    if (tick % 5 === 0 && this.dirtyWater.size > 0) {
      const batch = Array.from(this.dirtyWater);
      this.dirtyWater.clear();
      this.stepFluidBatch(batch, 'water', 1, 7, 4, markDirty, onWashBlock);
    }

    // Lava ticks every 30 gt in Overworld (10 gt in Nether)
    const lavaInterval = this.isNether ? 10 : 30;
    if (tick % lavaInterval === 0 && this.dirtyLava.size > 0) {
      const batch = Array.from(this.dirtyLava);
      this.dirtyLava.clear();
      this.stepFluidBatch(
        batch,
        'lava',
        this.isNether ? 1 : 2,
        this.isNether ? 7 : 6,
        this.isNether ? 4 : 2,
        markDirty,
        onWashBlock
      );
    }
  }

  private stepFluidBatch(
    indices: number[],
    fluid: 'water' | 'lava',
    stepCost: number,
    maxLevel: number,
    slopeSearchDist: number,
    markDirty: (x: number, y: number, z: number, geom?: boolean, light?: boolean) => void,
    onWashBlock?: (x: number, y: number, z: number, state: CanonicalBlockState) => void
  ): void {
    const fluidBlock = fluid === 'water' ? 'minecraft:water' : 'minecraft:lava';
    const dirtySet = fluid === 'water' ? this.dirtyWater : this.dirtyLava;
    const getLvl = fluid === 'water' ? getWaterLevel : getLavaLevel;

    for (let i = 0; i < indices.length; i++) {
      const [x, y, z] = this.grid.coordsFromIndex(indices[i]);
      if (!this.grid.inBounds(x, y, z)) continue;
      const st = this.grid.get(x, y, z);

      if (fluid === 'water') {
        this.updateBubbleColumnsAt(x, y, z, markDirty);
      }

      const curLvl = getLvl(st);
      if (curLvl < 0) continue;

      if (this.tryMixFluid(x, y, z, fluid, markDirty)) continue;

      const isSource = curLvl === 0;
      const isWaterloggedHost = fluid === 'water' && st.name !== 'minecraft:water' && st.name !== 'minecraft:bubble_column';

      // 1. Non-source flowing block: recalculate its supported level from neighbors (or decay if cut off!)
      let effLvl = curLvl;
      if (!isSource && !isWaterloggedHost) {
        let bestNeighbor = 99;
        let horizontalSources = 0;

        for (const d of HORIZONTAL_DIRS) {
          const [dx, , dz] = dirOffset(d);
          const nx = x + dx;
          const nz = z + dz;
          if (!this.grid.inBounds(nx, y, nz)) continue;
          const nSt = this.grid.get(nx, y, nz);
          const nLvl = getLvl(nSt);
          if (nLvl >= 0) {
            if (nLvl === 0) horizontalSources++;
            const normN = nLvl >= 8 ? 0 : nLvl;
            if (normN < bestNeighbor) bestNeighbor = normN;
          }
        }

        const aboveLvl = this.grid.inBounds(x, y + 1, z) ? getLvl(this.grid.get(x, y + 1, z)) : -1;

        // Infinite water source rule (water only): >= 2 horizontal sources + solid or water source below!
        if (
          fluid === 'water' &&
          horizontalSources >= 2 &&
          y > 0 &&
          (isSolidFluidFloor(this.grid.get(x, y - 1, z)) || isWaterSource(this.grid.get(x, y - 1, z)))
        ) {
          this.grid.set(x, y, z, { name: fluidBlock, properties: { level: '0' } });
          markDirty(x, y, z, false, false);
          this.notifyBlockChanged(x, y, z);
          effLvl = 0;
        } else {
          let desiredLvl: number;
          if (aboveLvl >= 0) {
            desiredLvl = 8; // Falling fluid!
          } else if (bestNeighbor <= maxLevel - stepCost) {
            desiredLvl = bestNeighbor + stepCost;
          } else {
            desiredLvl = 99; // Drain / dry up!
          }

          if (desiredLvl > maxLevel && desiredLvl !== 8) {
            // Drain step-by-step (or vanish to air)
            const curNorm = curLvl >= 8 ? 0 : curLvl;
            const nextDrain = curNorm + stepCost;
            if (nextDrain > maxLevel) {
              this.grid.set(x, y, z, { name: 'minecraft:air', properties: {} });
              markDirty(x, y, z, false, fluid === 'lava');
              this.notifyBlockChanged(x, y, z);
              continue;
            } else {
              this.grid.set(x, y, z, { name: fluidBlock, properties: { level: String(nextDrain) } });
              markDirty(x, y, z, false, false);
              dirtySet.add(this.grid.index(x, y, z));
              this.notifyBlockChanged(x, y, z);
              continue;
            }
          } else if (desiredLvl !== curLvl) {
            this.grid.set(x, y, z, { name: fluidBlock, properties: { level: String(desiredLvl) } });
            markDirty(x, y, z, false, false);
            this.notifyBlockChanged(x, y, z);
            effLvl = desiredLvl;
          }
        }
      }

      // 2. Flow DOWN if space below is open!
      if (y > 0) {
        const below = this.grid.get(x, y - 1, z);
        if (canFluidEnter(below)) {
          const bLvl = getLvl(below);
          if (bLvl !== 8 && bLvl !== 0) {
            if (isFluidWashable(below.name)) onWashBlock?.(x, y - 1, z, below);
            this.grid.set(x, y - 1, z, { name: fluidBlock, properties: { level: '8' } });
            markDirty(x, y - 1, z, false, fluid === 'lava');
            dirtySet.add(this.grid.index(x, y - 1, z));
            this.notifyBlockChanged(x, y - 1, z);
          }
          // Falling water doesn't spread sideways unless THIS block is a source (level=0) or sitting on solid
          if (effLvl !== 0 && !isWaterloggedHost) continue;
        }
      }

      // 3. Flow HORIZONTALLY (source/falling spread at level = stepCost; otherwise effLvl + stepCost)
      const nextHorizLvl = effLvl === 0 || effLvl >= 8 ? stepCost : effLvl + stepCost;
      if (nextHorizLvl > maxLevel) continue;

      const spreadDirs = this.findDownhillDirections(x, y, z, slopeSearchDist);
      for (const dir of spreadDirs) {
        // Waterlogged stairs don't flow out their solid back face
        if (isWaterloggedHost && st.name.endsWith('_stairs') && st.properties.facing === dir) {
          continue;
        }
        const [dx, , dz] = dirOffset(dir);
        const nx = x + dx;
        const nz = z + dz;
        if (!this.grid.inBounds(nx, y, nz)) continue;
        const target = this.grid.get(nx, y, nz);

        // Mixing check if water encounters lava or lava encounters water
        if (fluid === 'water' && target.name === 'minecraft:lava') {
          this.tryMixFluid(x, y, z, 'water', markDirty);
          continue;
        }
        if (fluid === 'lava' && isWaterLike(target)) {
          this.tryMixFluid(x, y, z, 'lava', markDirty);
          continue;
        }

        if (!canFluidEnter(target)) continue;
        const targetLvl = getLvl(target);
        if (targetLvl >= 0 && (targetLvl === 0 || targetLvl <= nextHorizLvl)) continue;

        if (isFluidWashable(target.name)) onWashBlock?.(nx, y, nz, target);
        this.grid.set(nx, y, nz, {
          name: fluidBlock,
          properties: { level: String(nextHorizLvl) },
        });
        markDirty(nx, y, nz, false, fluid === 'lava');
        dirtySet.add(this.grid.index(nx, y, nz));
        this.notifyBlockChanged(nx, y, nz);
      }
    }
  }
}
