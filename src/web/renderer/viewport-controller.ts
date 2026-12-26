import {
  BlockPos,
  BlockState as DeepslateBlockState,
  type NbtCompound,
  NbtString,
  type StructureProvider,
  StructureRenderer,
  type Resources,
} from 'deepslate';
import { mat4, vec3, vec4 } from 'gl-matrix';
import type { SimEntity, SimParticle } from '../../core/sim/sim-types.ts';
import type { CanonicalBlockState, Vec3, VoxelVolume } from '../../core/types.ts';
import { isFullSolidCube } from '../../core/compiler/auto-state.ts';
import { isAirName } from '../../core/voxel-grid.ts';
import type { MeshBuildProgress } from './fast-chunk-mesher.ts';
import { DEFAULT_SHADER_SETTINGS, type ShaderSettings } from './shader-presets.ts';
import { ShaderSceneRenderer } from './shader-renderer.ts';
import { WebGL2VoxelRenderer } from './webgl2-renderer.ts';

type ActiveVoxelRenderer = WebGL2VoxelRenderer | ShaderSceneRenderer;

export type CameraMode = 'orbit' | 'fly' | 'walk';
export type CameraPreset = 'iso' | 'north' | 'south' | 'east' | 'west' | 'top';

export interface RaycastHit {
  pos: Vec3;
  state: CanonicalBlockState;
  entityId?: string;
  entityKind?: SimEntity['kind'];
}

class SurfaceCulledStructureProvider implements StructureProvider {
  private readonly volume: VoxelVolume;
  private readonly dsPalette: DeepslateBlockState[];
  private readonly minY: number;
  private readonly maxY: number;
  private readonly box: { minX: number; minY: number; minZ: number; maxX: number; maxY: number; maxZ: number } | null;

  constructor(
    volume: VoxelVolume,
    dsPalette: DeepslateBlockState[],
    minY: number,
    maxY: number,
    visibleBox: { from: Vec3; to: Vec3 } | null
  ) {
    this.volume = volume;
    this.dsPalette = dsPalette;
    this.minY = minY;
    this.maxY = maxY;
    this.box = visibleBox
      ? {
          minX: Math.min(visibleBox.from[0], visibleBox.to[0]),
          minY: Math.min(visibleBox.from[1], visibleBox.to[1]),
          minZ: Math.min(visibleBox.from[2], visibleBox.to[2]),
          maxX: Math.max(visibleBox.from[0], visibleBox.to[0]),
          maxY: Math.max(visibleBox.from[1], visibleBox.to[1]),
          maxZ: Math.max(visibleBox.from[2], visibleBox.to[2]),
        }
      : null;
  }

  getSize(): BlockPos {
    const [sx, sy, sz] = this.volume.size;
    return [sx, sy, sz];
  }

  private inVisibleRange(x: number, y: number, z: number): boolean {
    if (y < this.minY || y > this.maxY) return false;
    if (!this.box) return true;
    return (
      x >= this.box.minX &&
      x <= this.box.maxX &&
      y >= this.box.minY &&
      y <= this.box.maxY &&
      z >= this.box.minZ &&
      z <= this.box.maxZ
    );
  }

  getBlock(pos: BlockPos): { pos: BlockPos; state: DeepslateBlockState; nbt?: NbtCompound } | null {
    const [x, y, z] = pos;
    if (!this.volume.inBounds(x, y, z) || !this.inVisibleRange(x, y, z)) return null;
    const pIdx = this.volume.getPaletteIndex(x, y, z);
    if (pIdx === 0) return null;
    const st = this.volume.palette[pIdx];
    if (!st || isAirName(st.name)) return null;
    return { pos, state: this.dsPalette[pIdx] };
  }

  getBlocks(): { pos: BlockPos; state: DeepslateBlockState; nbt?: NbtCompound }[] {
    const opaqueMask = this.volume.palette.map(
      (st) =>
        isFullSolidCube(st) &&
        st.name !== 'minecraft:glass' &&
        st.name !== 'minecraft:tinted_glass' &&
        !st.name.endsWith('_stained_glass') &&
        !st.name.endsWith('_leaves') &&
        st.name !== 'minecraft:ice'
    );

    const isOpaqueActive = (x: number, y: number, z: number): boolean => {
      if (!this.volume.inBounds(x, y, z) || !this.inVisibleRange(x, y, z)) return false;
      return opaqueMask[this.volume.getPaletteIndex(x, y, z)];
    };

    const blocks: { pos: BlockPos; state: DeepslateBlockState; nbt?: NbtCompound }[] = [];
    const collect = (x: number, y: number, z: number, _st: CanonicalBlockState, _idx: number) => {
      if (!this.inVisibleRange(x, y, z)) return;
      const pIdx = this.volume.getPaletteIndex(x, y, z);
      if (pIdx === 0) return;
      if (
        opaqueMask[pIdx] &&
        isOpaqueActive(x + 1, y, z) &&
        isOpaqueActive(x - 1, y, z) &&
        isOpaqueActive(x, y + 1, z) &&
        isOpaqueActive(x, y - 1, z) &&
        isOpaqueActive(x, y, z + 1) &&
        isOpaqueActive(x, y, z - 1)
      ) {
        return;
      }
      const te = this.volume.getTileEntity(x, y, z);
      const nbt = te ? new NbtString(te.id) : undefined;
      void nbt;
      blocks.push({
        pos: BlockPos.create(x, y, z),
        state: this.dsPalette[pIdx],
      });
    };

    const maybeBoxIter = this.volume as VoxelVolume & {
      forEachNonAirInBox?: (
        min: Vec3,
        max: Vec3,
        cb: (x: number, y: number, z: number, st: CanonicalBlockState, idx: number) => void
      ) => void;
    };
    if (this.box && typeof maybeBoxIter.forEachNonAirInBox === 'function') {
      maybeBoxIter.forEachNonAirInBox(
        [this.box.minX, Math.max(this.box.minY, this.minY), this.box.minZ],
        [this.box.maxX, Math.min(this.box.maxY, this.maxY), this.box.maxZ],
        collect
      );
    } else {
      this.volume.forEachNonAir(collect);
    }
    return blocks;
  }
}

export class ViewportController {
  private readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGLRenderingContext | WebGL2RenderingContext;
  private readonly renderer: StructureRenderer;
  private readonly shaderRenderer: ActiveVoxelRenderer | null;
  readonly engineLabel: string;
  private shaderSettings: ShaderSettings = { ...DEFAULT_SHADER_SETTINGS };
  private readonly startMs = performance.now();
  private grid: VoxelVolume | null = null;
  private yRange: [number, number] = [0, 384];
  private visibleBox: { from: Vec3; to: Vec3 } | null = null;
  private showGrid = true;
  private cameraMode: CameraMode = 'orbit';

  // Orbit camera state
  private target = vec3.fromValues(8, 4, 8);
  private yaw = Math.PI * 0.75; // looking from South-East toward center
  private pitch = 0.52;
  private distance = 32;

  // Fly camera state
  private flyPos = vec3.fromValues(24, 16, 24);
  private flyYaw = Math.PI * 0.75;
  private flyPitch = -0.45;
  private flySpeed = 16;

  private highlightPos: Vec3 | null = null;
  private hoverPos: Vec3 | null = null;
  private simEntities: ReadonlyArray<SimEntity> = [];
  private selectedEntityId: string | null = null;
  private keysDown = new Set<string>();
  private draggingButton: number | null = null;
  private lastPointer: { x: number; y: number } = { x: 0, y: 0 };
  private dragMoved = false;
  private activePointers = new Map<number, { x: number; y: number; pointerType: string }>();
  private pinchPrevDist = 0;
  private pinchPrevMid: { x: number; y: number } | null = null;
  private rafId: number | null = null;
  private lastFrameMs = performance.now();
  private lastIdleDrawMs = 0;
  private lastHoverRaycastMs = 0;
  private dirtyRender = true;
  private pointerLocked = false;
  private resizeObserver: ResizeObserver;
  private onHoverCallback?: (hit: RaycastHit | null) => void;
  private onSelectCallback?: (hit: RaycastHit | null) => void;
  private onPointerLockCallback?: (locked: boolean) => void;
  private onMeshProgressCallback?: (progress: MeshBuildProgress) => void;

  constructor(
    canvas: HTMLCanvasElement,
    resources: Resources,
    callbacks?: {
      onHover?: (hit: RaycastHit | null) => void;
      onSelect?: (hit: RaycastHit | null) => void;
      onPointerLockChange?: (locked: boolean) => void;
      onMeshProgress?: (progress: MeshBuildProgress) => void;
    }
  ) {
    this.canvas = canvas;
    this.canvas.style.touchAction = 'none';
    this.onHoverCallback = callbacks?.onHover;
    this.onSelectCallback = callbacks?.onSelect;
    this.onPointerLockCallback = callbacks?.onPointerLockChange;
    this.onMeshProgressCallback = callbacks?.onMeshProgress;

    const glOpts: WebGLContextAttributes = {
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    };
    const gl2 = canvas.getContext('webgl2', glOpts);
    const gl = gl2 ?? canvas.getContext('webgl', glOpts);
    if (!gl) {
      throw new Error('WebGL context could not be initialized');
    }
    this.gl = gl;
    this.renderer = new StructureRenderer(
      gl,
      {
        getSize: () => [1, 1, 1],
        getBlocks: () => [],
        getBlock: () => null,
      },
      resources,
      {
        chunkSize: 16,
        useInvisibleBlockBuffer: false,
      }
    );
    // Prevent dark mipmap halos around alpha-cutout flowers, grass, sugar_cane, and panes
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);

    let sr: ActiveVoxelRenderer | null = null;
    let label = 'WebGL 1 · Basic';
    if (gl2) {
      try {
        const candidate2 = new WebGL2VoxelRenderer(gl2, resources);
        if (candidate2.isAvailable) {
          sr = candidate2;
          label = candidate2.engineLabel;
        } else {
          candidate2.dispose();
        }
      } catch (err) {
        console.warn('[MCBuild] WebGL2VoxelRenderer unavailable, falling back to WebGL1:', err);
      }
    }
    if (!sr) {
      try {
        const candidate1 = new ShaderSceneRenderer(gl, resources);
        if (candidate1.isAvailable) {
          sr = candidate1;
          label = 'WebGL 1 · Fallback';
        } else {
          candidate1.dispose();
        }
      } catch (err) {
        console.warn('[MCBuild Shader] ShaderSceneRenderer unavailable, falling back to flat mode:', err);
        sr = null;
      }
    }
    this.shaderRenderer = sr;
    this.engineLabel = label;

    this.resizeCanvas();
    this.resizeObserver = new ResizeObserver(() => this.resizeCanvas());
    this.resizeObserver.observe(canvas);

    this.bindEvents();
    this.startLoop();
  }

  private resizeCanvas(): void {
    const isMegaBuild = Boolean(this.grid && this.grid.volume > 1_000_000);
    const maxDpr = isMegaBuild ? 1.35 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const width = Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
    const height = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    this.renderer.setViewport(0, 0, width, height);
    this.shaderRenderer?.setViewport(width, height);
    this.dirtyRender = true;
  }

  setGrid(grid: VoxelVolume, yRange?: [number, number], autoFrame = false): void {
    this.grid = grid;
    this.resizeCanvas();
    if (yRange) {
      this.yRange = yRange;
    } else {
      this.yRange = [0, Math.max(0, grid.size[1] - 1)];
    }
    this.rebuildStructure();
    if (autoFrame) {
      this.snapCamera('iso');
    }
  }

  setVisibleBox(box: { from: Vec3; to: Vec3 } | null): void {
    this.visibleBox = box;
    this.rebuildStructure();
  }

  focusBox(from: Vec3, to: Vec3, enterWalk = false): void {
    if (!this.grid) return;
    const minX = Math.min(from[0], to[0]);
    const minY = Math.min(from[1], to[1]);
    const minZ = Math.min(from[2], to[2]);
    const maxX = Math.max(from[0], to[0]);
    const maxY = Math.max(from[1], to[1]);
    const maxZ = Math.max(from[2], to[2]);
    const cx = (minX + maxX + 1) * 0.5;
    const cz = (minZ + maxZ + 1) * 0.5;

    if (enterWalk) {
      // Search inside [from..to] for lowest door first, else spawn near south/front opening
      let spawnDoor: { x: number; y: number; z: number; facing: string } | null = null;
      for (let y = minY; y <= maxY && !spawnDoor; y++) {
        for (let z = minZ; z <= maxZ && !spawnDoor; z++) {
          for (let x = minX; x <= maxX && !spawnDoor; x++) {
            const st = this.grid.get(x, y, z);
            if (st.name.endsWith('_door') && st.properties.half === 'lower') {
              spawnDoor = { x, y, z, facing: st.properties.facing ?? 'south' };
            }
          }
        }
      }
      this.cameraMode = 'walk';
      if (spawnDoor) {
        const fx = spawnDoor.facing === 'east' ? 1 : spawnDoor.facing === 'west' ? -1 : 0;
        const fz = spawnDoor.facing === 'south' ? 1 : spawnDoor.facing === 'north' ? -1 : 0;
        const px = spawnDoor.x + 0.5 + fx * 2.5;
        const pz = spawnDoor.z + 0.5 + fz * 2.5;
        const feetY = Math.max(spawnDoor.y, this.findGroundTopAt(px, spawnDoor.y + 1.5, pz));
        vec3.set(this.flyPos, px, feetY + 1.62, pz);
        this.flyYaw = Math.atan2(-fx, -fz);
        this.flyPitch = 0.04;
      } else {
        const pz = maxZ + 2.5;
        const feetY = Math.max(minY, this.findGroundTopAt(cx, minY + 4, pz));
        vec3.set(this.flyPos, cx, feetY + 1.62, pz);
        this.flyYaw = Math.PI;
        this.flyPitch = 0.04;
      }
      this.walkVelY = 0;
      this.walkGrounded = true;
      this.dirtyRender = true;
      return;
    }

    vec3.set(this.target, cx, minY + (maxY - minY) * 0.42, cz);
    const span = Math.max(maxX - minX + 1, maxY - minY + 1, maxZ - minZ + 1, 8);
    this.distance = span * 1.45;
    if (this.cameraMode === 'fly') {
      const eye = this.getOrbitEye();
      vec3.copy(this.flyPos, eye);
      const dir = vec3.sub(vec3.create(), this.target, eye);
      vec3.normalize(dir, dir);
      this.flyPitch = Math.asin(Math.max(-0.99, Math.min(0.99, dir[1])));
      this.flyYaw = Math.atan2(dir[0], dir[2]);
    }
    this.dirtyRender = true;
  }

  setYRange(minY: number, maxY: number): void {
    if (this.yRange[0] === minY && this.yRange[1] === maxY) return;
    this.yRange = [minY, maxY];
    this.rebuildStructure();
  }

  setShowGrid(show: boolean): void {
    this.showGrid = show;
    this.dirtyRender = true;
  }

  setShaderSettings(settings: ShaderSettings): void {
    const sunChanged =
      settings.preset !== this.shaderSettings.preset ||
      settings.sunAzimuthOffset !== this.shaderSettings.sunAzimuthOffset ||
      settings.sunElevationOffset !== this.shaderSettings.sunElevationOffset ||
      settings.shadowQuality !== this.shaderSettings.shadowQuality;
    this.shaderSettings = { ...settings };
    if (sunChanged) {
      this.shaderRenderer?.markShadowDirty();
    }
    this.dirtyRender = true;
  }

  captureScreenshotPng(): string {
    this.renderFrame();
    return this.canvas.toDataURL('image/png');
  }

  setHighlightPos(pos: Vec3 | null): void {
    this.highlightPos = pos;
    if (pos && this.cameraMode === 'orbit') {
      vec3.set(this.target, pos[0] + 0.5, pos[1] + 0.5, pos[2] + 0.5);
      this.distance = Math.min(this.distance, 18);
    }
    this.dirtyRender = true;
  }

  setSelectedEntityId(entityId: string | null): void {
    this.selectedEntityId = entityId;
    this.dirtyRender = true;
  }

  updateDirtyVoxels(
    dirtyVoxels: ReadonlyArray<Vec3>,
    opts?: { geometryChanged?: boolean; lightChanged?: boolean }
  ): void {
    if (this.shaderRenderer instanceof WebGL2VoxelRenderer) {
      this.shaderRenderer.updateDirtyVoxels(dirtyVoxels, opts);
      this.dirtyRender = true;
    } else if (dirtyVoxels.length > 0) {
      this.rebuildStructure();
    }
  }

  setSimulationRenderState(
    entities: ReadonlyArray<SimEntity>,
    particles: ReadonlyArray<SimParticle>,
    frameAlpha: number
  ): void {
    this.simEntities = entities;
    if (this.shaderRenderer instanceof WebGL2VoxelRenderer) {
      this.shaderRenderer.setSimulationRenderState(entities, particles, frameAlpha);
    }
    this.dirtyRender = true;
  }

  private walkVelY = 0;
  private walkGrounded = false;

  setCameraMode(mode: CameraMode): void {
    if (this.cameraMode === mode) return;
    if (mode === 'orbit') {
      this.exitPointerLock();
    }
    if (mode === 'walk') {
      this.respawnWalk();
    } else if (mode === 'fly') {
      if (this.cameraMode === 'orbit') {
        const eye = this.getOrbitEye();
        vec3.copy(this.flyPos, eye);
        const dir = vec3.sub(vec3.create(), this.target, eye);
        vec3.normalize(dir, dir);
        this.flyPitch = Math.asin(Math.max(-0.99, Math.min(0.99, dir[1])));
        this.flyYaw = Math.atan2(dir[0], dir[2]);
      }
    } else {
      const forward = this.getFlyForward();
      vec3.scaleAndAdd(this.target, this.flyPos, forward, Math.min(this.distance, 14));
      this.yaw = Math.atan2(-forward[0], -forward[2]);
      this.pitch = Math.max(-1.45, Math.min(1.45, -Math.asin(Math.max(-0.99, Math.min(0.99, forward[1])))));
    }
    this.cameraMode = mode;
    this.dirtyRender = true;
  }

  requestPointerLock(): void {
    if (this.cameraMode === 'orbit') return;
    try {
      const req = this.canvas.requestPointerLock?.();
      if (req && typeof (req as unknown as Promise<void>).catch === 'function') {
        (req as unknown as Promise<void>).catch(() => {
          // Ignore browsers rejecting pointer lock outside direct gesture
        });
      }
    } catch {
      // Ignore sandboxed iframe pointer lock restrictions
    }
  }

  exitPointerLock(): void {
    try {
      if (document.pointerLockElement === this.canvas) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore
    }
  }

  private isWalkPassable(st: { name: string; properties: Record<string, string> }): boolean {
    const n = st.name;
    if (isAirName(n)) return true;
    if (n.endsWith('_door') || n.endsWith('_fence_gate')) return true;
    if (n.endsWith('_trapdoor') && st.properties.open === 'true') return true;
    return (
      n === 'minecraft:torch' ||
      n === 'minecraft:wall_torch' ||
      n === 'minecraft:soul_torch' ||
      n === 'minecraft:soul_wall_torch' ||
      n === 'minecraft:redstone_torch' ||
      n === 'minecraft:redstone_wall_torch' ||
      n === 'minecraft:ladder' ||
      n === 'minecraft:vine' ||
      n === 'minecraft:redstone_wire' ||
      n === 'minecraft:lever' ||
      n === 'minecraft:flower_pot' ||
      n === 'minecraft:tripwire' ||
      n.endsWith('_sign') ||
      n.endsWith('_wall_sign') ||
      n.endsWith('_hanging_sign') ||
      n.endsWith('_banner') ||
      n.endsWith('_wall_banner') ||
      n.endsWith('_carpet') ||
      n.endsWith('_button') ||
      n.endsWith('_pressure_plate') ||
      n.endsWith('rail')
    );
  }

  private getCollisionTopOffset(st: { name: string; properties: Record<string, string> }): number {
    const n = st.name;
    if (n.endsWith('_slab')) {
      return st.properties.type === 'top' || st.properties.type === 'double' ? 1.0 : 0.5;
    }
    if (n.endsWith('_stairs')) {
      return st.properties.half === 'top' ? 1.0 : 0.75;
    }
    if (n.endsWith('_fence') || n.endsWith('_wall')) {
      return 1.5;
    }
    return 1.0;
  }

  private hasWalkClearance(px: number, feetY: number, pz: number): boolean {
    if (!this.grid) return true;
    if (feetY < 0) return false;
    const [sx, sy, sz] = this.grid.size;
    const hw = 0.26;
    const minBx = Math.floor(px - hw);
    const maxBx = Math.floor(px + hw);
    const minBz = Math.floor(pz - hw);
    const maxBz = Math.floor(pz + hw);
    const minBy = Math.max(0, Math.floor(feetY + 0.08));
    const maxBy = Math.min(sy - 1, Math.floor(feetY + 1.76));

    for (let by = minBy; by <= maxBy; by++) {
      for (let bz = minBz; bz <= maxBz; bz++) {
        for (let bx = minBx; bx <= maxBx; bx++) {
          if (bx < 0 || bx >= sx || bz < 0 || bz >= sz) continue;
          const st = this.grid.get(bx, by, bz);
          if (this.isWalkPassable(st)) continue;
          const topY = by + this.getCollisionTopOffset(st);
          if (topY > feetY + 0.08 && by < feetY + 1.76) {
            return false;
          }
        }
      }
    }
    return true;
  }

  private findGroundTopAt(px: number, maxTopY: number, pz: number): number {
    if (!this.grid) return 0;
    const [sx, sy, sz] = this.grid.size;
    const hw = 0.26;
    const minBx = Math.floor(px - hw);
    const maxBx = Math.floor(px + hw);
    const minBz = Math.floor(pz - hw);
    const maxBz = Math.floor(pz + hw);
    let best = 0;

    const topScan = Math.min(sy - 1, Math.floor(maxTopY));
    for (let by = topScan; by >= 0; by--) {
      for (let bz = minBz; bz <= maxBz; bz++) {
        for (let bx = minBx; bx <= maxBx; bx++) {
          if (bx < 0 || bx >= sx || bz < 0 || bz >= sz) {
            if (by === 0 && best < 1.0 && maxTopY >= 0.95) best = Math.max(best, 1.0);
            continue;
          }
          const st = this.grid.get(bx, by, bz);
          if (this.isWalkPassable(st)) continue;
          const topY = by + this.getCollisionTopOffset(st);
          if (topY <= maxTopY + 0.05 && topY > best) {
            best = topY;
          }
        }
      }
      if (best > by) break;
    }
    return best;
  }

  respawnWalk(): void {
    if (!this.grid) return;
    const [sx, , sz] = this.grid.size;
    let spawnDoor: { x: number; y: number; z: number; facing: string } | null = null;
    const hasLowerDoor = this.grid.palette.some(
      (st) => st.name.endsWith('_door') && st.properties.half === 'lower'
    );
    if (hasLowerDoor) {
      this.grid.forEachNonAir((x, y, z, st) => {
        if (!spawnDoor && st.name.endsWith('_door') && st.properties.half === 'lower') {
          spawnDoor = { x, y, z, facing: st.properties.facing ?? 'south' };
        }
      });
    }

    const foundDoor = spawnDoor as { x: number; y: number; z: number; facing: string } | null;
    if (foundDoor) {
      const f = foundDoor.facing;
      const fx = f === 'east' ? 1 : f === 'west' ? -1 : 0;
      const fz = f === 'south' ? 1 : f === 'north' ? -1 : 0;
      const px = foundDoor.x + 0.5 + fx * 2.5;
      const pz = foundDoor.z + 0.5 + fz * 2.5;
      const feetY = Math.max(foundDoor.y, this.findGroundTopAt(px, foundDoor.y + 1.5, pz));
      vec3.set(this.flyPos, px, feetY + 1.62, pz);
      this.flyYaw = Math.atan2(-fx, -fz);
      this.flyPitch = 0.04;
    } else {
      const px = sx * 0.5;
      const pz = sz + 2.5;
      const feetY = this.findGroundTopAt(px, 4, pz);
      vec3.set(this.flyPos, px, feetY + 1.62, pz);
      this.flyYaw = Math.PI;
      this.flyPitch = 0.05;
    }
    this.walkVelY = 0;
    this.walkGrounded = true;
    this.dirtyRender = true;
  }

  snapCamera(preset: CameraPreset): void {
    if (!this.grid) return;
    const maybeBounds = (
      this.grid as VoxelVolume & { getNonAirBounds?: () => { min: Vec3; max: Vec3 } | null }
    ).getNonAirBounds?.();
    const min = maybeBounds ? maybeBounds.min : ([0, 0, 0] as Vec3);
    const max = maybeBounds
      ? maybeBounds.max
      : ([this.grid.size[0] - 1, this.grid.size[1] - 1, this.grid.size[2] - 1] as Vec3);
    const spanX = Math.max(1, max[0] - min[0] + 1);
    const spanY = Math.max(1, max[1] - min[1] + 1);
    const spanZ = Math.max(1, max[2] - min[2] + 1);
    vec3.set(this.target, (min[0] + max[0] + 1) * 0.5, min[1] + spanY * 0.42, (min[2] + max[2] + 1) * 0.5);
    const radius = Math.max(spanX, spanY, spanZ, 6);
    this.distance = radius * 1.45;

    switch (preset) {
      case 'iso':
        this.yaw = Math.PI * 0.22;
        this.pitch = 0.5;
        break;
      case 'south':
        this.yaw = 0;
        this.pitch = 0.25;
        break;
      case 'north':
        this.yaw = Math.PI;
        this.pitch = 0.25;
        break;
      case 'east':
        this.yaw = Math.PI / 2;
        this.pitch = 0.25;
        break;
      case 'west':
        this.yaw = -Math.PI / 2;
        this.pitch = 0.25;
        break;
      case 'top':
        this.yaw = 0;
        this.pitch = 1.48;
        break;
    }

    if (this.cameraMode === 'fly') {
      const eye = this.getOrbitEye();
      vec3.copy(this.flyPos, eye);
      const dir = vec3.sub(vec3.create(), this.target, eye);
      vec3.normalize(dir, dir);
      this.flyPitch = Math.asin(Math.max(-0.99, Math.min(0.99, dir[1])));
      this.flyYaw = Math.atan2(dir[0], dir[2]);
    }
    this.dirtyRender = true;
  }

  private rebuildStructure(): void {
    if (!this.grid) return;
    const sy = this.grid.size[1];
    const minY = Math.max(0, this.yRange[0]);
    const maxY = Math.min(sy - 1, this.yRange[1]);

    if (this.shaderRenderer) {
      // Single-pass fast streaming mesher handles BOTH shaders AND Studio Flat (zero double meshing!)
      const gridSize: BlockPos = [this.grid.size[0], this.grid.size[1], this.grid.size[2]];
      this.renderer.setStructure({
        getSize: () => gridSize,
        getBlocks: () => [],
        getBlock: () => null,
      });
      this.shaderRenderer.setVolume(
        this.grid,
        minY,
        maxY,
        this.visibleBox,
        () => {
          this.dirtyRender = true;
        },
        (progress) => {
          this.onMeshProgressCallback?.(progress);
        }
      );
      this.dirtyRender = true;
      return;
    }

    const dsPalette: DeepslateBlockState[] = this.grid.palette.map(
      (st) => new DeepslateBlockState(st.name, st.properties)
    );
    const provider = new SurfaceCulledStructureProvider(
      this.grid,
      dsPalette,
      minY,
      maxY,
      this.visibleBox
    );
    this.renderer.setStructure(provider);
    this.dirtyRender = true;
  }

  private getOrbitEye(): vec3 {
    const cosP = Math.cos(this.pitch);
    const x = this.target[0] + this.distance * cosP * Math.sin(this.yaw);
    const y = this.target[1] + this.distance * Math.sin(this.pitch);
    const z = this.target[2] + this.distance * cosP * Math.cos(this.yaw);
    return vec3.fromValues(x, y, z);
  }

  private getFlyForward(): vec3 {
    const cosP = Math.cos(this.flyPitch);
    return vec3.fromValues(
      cosP * Math.sin(this.flyYaw),
      Math.sin(this.flyPitch),
      cosP * Math.cos(this.flyYaw)
    );
  }

  private getViewMatrix(): mat4 {
    const view = mat4.create();
    if (this.cameraMode === 'orbit') {
      const eye = this.getOrbitEye();
      mat4.lookAt(view, eye, this.target, [0, 1, 0]);
    } else {
      const forward = this.getFlyForward();
      const center = vec3.add(vec3.create(), this.flyPos, forward);
      mat4.lookAt(view, this.flyPos, center, [0, 1, 0]);
    }
    return view;
  }

  private getProjMatrix(): mat4 {
    const aspect = Math.max(0.01, this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight));
    const maxDim = this.grid ? Math.max(...this.grid.size, 32) : 100;
    const farPlane = Math.max(700, maxDim * 3.8);
    const proj = mat4.create();
    mat4.perspective(proj, (70 * Math.PI) / 180, aspect, 0.1, farPlane);
    return proj;
  }

  /**
   * Unified 3D Raycast: tests live simulation entities (mobs, minecarts, items) AND
   * Amanatides-Woo 3D Voxel DDA against the active Y-sliced VoxelGrid, returning whichever is closer!
   */
  raycastBlock(clientX: number, clientY: number): RaycastHit | null {
    if (!this.grid) return null;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = 1 - ((clientY - rect.top) / rect.height) * 2;

    const vp = mat4.multiply(mat4.create(), this.getProjMatrix(), this.getViewMatrix());
    const invVp = mat4.invert(mat4.create(), vp);
    if (!invVp) return null;

    const nearWorld = vec4.transformMat4(vec4.create(), [ndcX, ndcY, -1, 1], invVp);
    const farWorld = vec4.transformMat4(vec4.create(), [ndcX, ndcY, 1, 1], invVp);
    if (Math.abs(nearWorld[3]) < 1e-6 || Math.abs(farWorld[3]) < 1e-6) return null;

    const ro = vec3.fromValues(
      nearWorld[0] / nearWorld[3],
      nearWorld[1] / nearWorld[3],
      nearWorld[2] / nearWorld[3]
    );
    const far = vec3.fromValues(
      farWorld[0] / farWorld[3],
      farWorld[1] / farWorld[3],
      farWorld[2] / farWorld[3]
    );
    const rd = vec3.normalize(vec3.create(), vec3.sub(vec3.create(), far, ro));

    // 1. Test live simulation entities via ray-AABB slab intersection
    let bestEntityT = Infinity;
    let bestEntity: SimEntity | null = null;
    for (let i = 0; i < this.simEntities.length; i++) {
      const e = this.simEntities[i];
      if (e.removed || e.kind === 'moving_piston') continue;
      const hw = e.mob ? e.mob.width * 0.55 : e.kind === 'minecart' ? 0.55 : 0.25;
      const h = e.mob ? e.mob.height : e.kind === 'minecart' ? 0.72 : 0.45;
      const bMin = [e.x - hw, e.y, e.z - hw];
      const bMax = [e.x + hw, e.y + h, e.z + hw];
      let t0 = 0;
      let t1 = bestEntityT;
      let hit = true;
      for (let a = 0; a < 3; a++) {
        if (Math.abs(rd[a]) < 1e-8) {
          if (ro[a] < bMin[a] || ro[a] > bMax[a]) {
            hit = false;
            break;
          }
        } else {
          const inv = 1 / rd[a];
          let n0 = (bMin[a] - ro[a]) * inv;
          let n1 = (bMax[a] - ro[a]) * inv;
          if (n0 > n1) [n0, n1] = [n1, n0];
          t0 = Math.max(t0, n0);
          t1 = Math.min(t1, n1);
          if (t0 > t1) {
            hit = false;
            break;
          }
        }
      }
      if (hit && t0 < bestEntityT) {
        bestEntityT = t0;
        bestEntity = e;
      }
    }

    // 2. Intersect ray with voxel grid AABB [0..sx, minY..maxY+1, 0..sz]
    const [sx, sy, sz] = this.grid.size;
    const minY = Math.max(0, this.yRange[0]);
    const maxY = Math.min(sy - 1, this.yRange[1]);

    let tMin = 0;
    let tMax = Math.max(450, Math.max(sx, sy, sz) * 3.2);
    const boxMin = [0, minY, 0];
    const boxMax = [sx, maxY + 1, sz];

    let hitsGrid = true;
    for (let axis = 0; axis < 3; axis++) {
      if (Math.abs(rd[axis]) < 1e-8) {
        if (ro[axis] < boxMin[axis] || ro[axis] > boxMax[axis]) {
          hitsGrid = false;
          break;
        }
      } else {
        const inv = 1 / rd[axis];
        let t1 = (boxMin[axis] - ro[axis]) * inv;
        let t2 = (boxMax[axis] - ro[axis]) * inv;
        if (t1 > t2) [t1, t2] = [t2, t1];
        tMin = Math.max(tMin, t1);
        tMax = Math.min(tMax, t2);
        if (tMin > tMax) {
          hitsGrid = false;
          break;
        }
      }
    }

    let bestBlockT = Infinity;
    let blockHit: RaycastHit | null = null;
    if (hitsGrid) {
      const startT = Math.max(0, tMin - 0.001);
      const startPos = vec3.scaleAndAdd(vec3.create(), ro, rd, startT);
      let vx = Math.floor(startPos[0]);
      let vy = Math.floor(startPos[1]);
      let vz = Math.floor(startPos[2]);

      const stepX = rd[0] >= 0 ? 1 : -1;
      const stepY = rd[1] >= 0 ? 1 : -1;
      const stepZ = rd[2] >= 0 ? 1 : -1;

      const tDeltaX = Math.abs(rd[0]) < 1e-8 ? Infinity : Math.abs(1 / rd[0]);
      const tDeltaY = Math.abs(rd[1]) < 1e-8 ? Infinity : Math.abs(1 / rd[1]);
      const tDeltaZ = Math.abs(rd[2]) < 1e-8 ? Infinity : Math.abs(1 / rd[2]);

      let tMaxX =
        rd[0] >= 0 ? (vx + 1 - startPos[0]) * tDeltaX : (startPos[0] - vx) * tDeltaX;
      let tMaxY =
        rd[1] >= 0 ? (vy + 1 - startPos[1]) * tDeltaY : (startPos[1] - vy) * tDeltaY;
      let tMaxZ =
        rd[2] >= 0 ? (vz + 1 - startPos[2]) * tDeltaZ : (startPos[2] - vz) * tDeltaZ;

      let curT = startT;
      const maxSteps = sx + sy + sz + 32;
      for (let i = 0; i < maxSteps; i++) {
        if (
          vx >= 0 &&
          vx < sx &&
          vy >= minY &&
          vy <= maxY &&
          vz >= 0 &&
          vz < sz
        ) {
          const st = this.grid.get(vx, vy, vz);
          if (!isAirName(st.name)) {
            bestBlockT = curT;
            blockHit = { pos: [vx, vy, vz], state: st };
            break;
          }
        }

        if (tMaxX < tMaxY && tMaxX < tMaxZ) {
          curT = startT + tMaxX;
          if (curT > tMax + 1) break;
          vx += stepX;
          tMaxX += tDeltaX;
        } else if (tMaxY < tMaxZ) {
          curT = startT + tMaxY;
          if (curT > tMax + 1) break;
          vy += stepY;
          tMaxY += tDeltaY;
        } else {
          curT = startT + tMaxZ;
          if (curT > tMax + 1) break;
          vz += stepZ;
          tMaxZ += tDeltaZ;
        }
      }
    }

    if (bestEntity && bestEntityT <= bestBlockT + 0.15) {
      const bx = Math.floor(bestEntity.x);
      const by = Math.floor(bestEntity.y);
      const bz = Math.floor(bestEntity.z);
      return {
        pos: [bx, by, bz],
        state: this.grid.inBounds(bx, by, bz)
          ? this.grid.get(bx, by, bz)
          : { name: 'minecraft:air', properties: {} },
        entityId: bestEntity.id,
        entityKind: bestEntity.kind,
      };
    }

    return blockHit;
  }

  /** Virtual directional/action control input for Mobile View arrow buttons. */
  setVirtualKey(code: string, pressed: boolean): void {
    if (pressed) {
      this.keysDown.add(code);
      this.dirtyRender = true;
    } else {
      this.keysDown.delete(code);
    }
  }

  releaseAllVirtualKeys(): void {
    this.keysDown.clear();
  }

  zoomOrbit(factor: number): void {
    const maxDim = this.grid ? Math.max(...this.grid.size, 32) : 64;
    this.distance = Math.max(2, Math.min(Math.max(260, maxDim * 2.8), this.distance * factor));
    this.dirtyRender = true;
  }

  setFlySpeedMultiplier(multiplier: number): void {
    const maxDim = this.grid ? Math.max(...this.grid.size, 32) : 64;
    const base = Math.max(12, Math.min(28, maxDim * 0.25));
    this.flySpeed = Math.max(4, Math.min(80, base * multiplier));
  }

  private onPointerDown = (e: PointerEvent) => {
    const isTouch = e.pointerType === 'touch';
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, pointerType: e.pointerType });

    if (this.activePointers.size >= 2) {
      // Multi-touch pinch-zoom & 2-finger pan
      const pts = Array.from(this.activePointers.values());
      this.pinchPrevDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      this.pinchPrevMid = { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 };
      this.dragMoved = true;
      this.draggingButton = null;
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure
      }
      return;
    }

    if (this.cameraMode !== 'orbit' && !isTouch) {
      if (e.button === 0 && !this.pointerLocked) {
        this.requestPointerLock();
      }
      if (this.pointerLocked) {
        // Click while pointer-locked inspects center crosshair block
        const rect = this.canvas.getBoundingClientRect();
        const hit = this.raycastBlock(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5);
        this.highlightPos = hit ? hit.pos : null;
        this.onSelectCallback?.(hit);
        this.dirtyRender = true;
        return;
      }
    }
    this.draggingButton = isTouch ? 0 : e.button;
    this.lastPointer = { x: e.clientX, y: e.clientY };
    this.dragMoved = false;
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    const tracked = this.activePointers.get(e.pointerId);
    if (tracked) {
      tracked.x = e.clientX;
      tracked.y = e.clientY;
    }

    // Two-finger pinch-zoom & pan on touchscreens
    if (this.activePointers.size >= 2) {
      const pts = Array.from(this.activePointers.values());
      const curDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const curMid = { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 };
      if (this.pinchPrevDist > 10 && curDist > 10 && this.cameraMode === 'orbit') {
        const zoomFactor = this.pinchPrevDist / curDist;
        const maxDim = this.grid ? Math.max(...this.grid.size, 32) : 64;
        this.distance = Math.max(
          2,
          Math.min(Math.max(260, maxDim * 2.8), this.distance * zoomFactor)
        );
      }
      if (this.pinchPrevMid && this.cameraMode === 'orbit') {
        const mdx = curMid.x - this.pinchPrevMid.x;
        const mdy = curMid.y - this.pinchPrevMid.y;
        const scale = Math.max(0.015, this.distance * 0.0022);
        const right = vec3.fromValues(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        const view = this.getViewMatrix();
        const up = vec3.fromValues(view[1], view[5], view[9]);
        vec3.scaleAndAdd(this.target, this.target, right, -mdx * scale);
        vec3.scaleAndAdd(this.target, this.target, up, mdy * scale);
      }
      this.pinchPrevDist = curDist;
      this.pinchPrevMid = curMid;
      this.dragMoved = true;
      this.dirtyRender = true;
      return;
    }

    // Seamless Minecraft-style free mouse-look in Walk / Fly when pointer-locked (zero click-and-drag!)
    if (this.pointerLocked && this.cameraMode !== 'orbit') {
      const mdx = Math.max(-120, Math.min(120, e.movementX || 0));
      const mdy = Math.max(-120, Math.min(120, e.movementY || 0));
      if (mdx !== 0 || mdy !== 0) {
        this.flyYaw -= mdx * 0.0026;
        this.flyPitch = Math.max(-1.48, Math.min(1.48, this.flyPitch - mdy * 0.0026));
        this.dirtyRender = true;
      }
      return;
    }

    const dx = e.clientX - this.lastPointer.x;
    const dy = e.clientY - this.lastPointer.y;
    this.lastPointer = { x: e.clientX, y: e.clientY };

    if (this.draggingButton !== null) {
      const threshold = e.pointerType === 'touch' ? 6 : 2;
      if (Math.abs(dx) + Math.abs(dy) > threshold) this.dragMoved = true;

      if (this.cameraMode === 'orbit') {
        if (this.draggingButton === 0 && !e.shiftKey) {
          const sens = e.pointerType === 'touch' ? 0.0095 : 0.008;
          this.yaw -= dx * sens;
          this.pitch = Math.max(-1.48, Math.min(1.48, this.pitch + dy * sens));
        } else {
          // Pan along camera right/up vectors
          const scale = Math.max(0.015, this.distance * 0.0018);
          const right = vec3.fromValues(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
          const view = this.getViewMatrix();
          const up = vec3.fromValues(view[1], view[5], view[9]);
          vec3.scaleAndAdd(this.target, this.target, right, -dx * scale);
          vec3.scaleAndAdd(this.target, this.target, up, dy * scale);
        }
      } else {
        const sens = e.pointerType === 'touch' ? 0.0065 : 0.005;
        this.flyYaw -= dx * sens;
        this.flyPitch = Math.max(-1.48, Math.min(1.48, this.flyPitch - dy * sens));
      }
      this.dirtyRender = true;
      return;
    }

    if (e.pointerType === 'touch') return;

    // Throttled hover raycast (mouse only; prevents 120Hz DDA overhead on massive 256^3 builds!)
    const nowMs = performance.now();
    if (nowMs - this.lastHoverRaycastMs < 50) return;
    this.lastHoverRaycastMs = nowMs;
    const hit = this.raycastBlock(e.clientX, e.clientY);
    const nextHover = hit ? hit.pos : null;
    const changed =
      (nextHover === null) !== (this.hoverPos === null) ||
      (nextHover &&
        this.hoverPos &&
        (nextHover[0] !== this.hoverPos[0] ||
          nextHover[1] !== this.hoverPos[1] ||
          nextHover[2] !== this.hoverPos[2]));
    if (changed) {
      this.hoverPos = nextHover;
      this.dirtyRender = true;
    }
    this.onHoverCallback?.(hit);
  };

  private onPointerLockChange = () => {
    const locked = document.pointerLockElement === this.canvas;
    this.pointerLocked = locked;
    if (!locked) {
      this.draggingButton = null;
    }
    this.onPointerLockCallback?.(locked);
  };

  private onPointerUp = (e: PointerEvent) => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) {
      this.pinchPrevDist = 0;
      this.pinchPrevMid = null;
    }
    if (this.activePointers.size === 1) {
      const rem = Array.from(this.activePointers.values())[0];
      this.lastPointer = { x: rem.x, y: rem.y };
      this.draggingButton = 0;
    } else {
      if (this.draggingButton === 0 && !this.dragMoved) {
        const hit = this.raycastBlock(e.clientX, e.clientY);
        this.highlightPos = hit ? hit.pos : null;
        this.onSelectCallback?.(hit);
        this.dirtyRender = true;
      }
      this.draggingButton = null;
    }
    try {
      if (this.canvas.hasPointerCapture(e.pointerId)) {
        this.canvas.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const maxDim = this.grid ? Math.max(...this.grid.size, 32) : 64;
    if (this.cameraMode === 'orbit') {
      const factor = e.deltaY > 0 ? 1.12 : 0.89;
      this.distance = Math.max(2, Math.min(Math.max(260, maxDim * 2.8), this.distance * factor));
    } else {
      this.flySpeed = Math.max(3, Math.min(Math.max(60, maxDim * 0.45), this.flySpeed * (e.deltaY > 0 ? 0.88 : 1.14)));
    }
    this.dirtyRender = true;
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.code === 'Space' && this.cameraMode !== 'orbit') {
      e.preventDefault();
    }
    this.keysDown.add(e.code);
    if (e.code === 'KeyR') {
      if (this.cameraMode === 'walk') {
        this.respawnWalk();
      } else {
        this.snapCamera('iso');
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysDown.delete(e.code);
  };

  private bindEvents(): void {
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  private startLoop(): void {
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - this.lastFrameMs) / 1000);
      this.lastFrameMs = now;

      if (this.cameraMode === 'orbit' && this.keysDown.size > 0) {
        const rotSpeed = 1.65 * dt;
        const zoomSpeed = 1.2 * dt;
        let moved = false;
        if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) {
          this.yaw += rotSpeed;
          moved = true;
        }
        if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) {
          this.yaw -= rotSpeed;
          moved = true;
        }
        if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) {
          this.pitch = Math.min(1.45, this.pitch + rotSpeed * 0.8);
          moved = true;
        }
        if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) {
          this.pitch = Math.max(-1.45, this.pitch - rotSpeed * 0.8);
          moved = true;
        }
        if (this.keysDown.has('Space')) {
          this.zoomOrbit(1 - zoomSpeed * 0.6);
          moved = true;
        }
        if (this.keysDown.has('ShiftLeft')) {
          this.zoomOrbit(1 + zoomSpeed * 0.6);
          moved = true;
        }
        if (moved) this.dirtyRender = true;
      } else if (this.cameraMode === 'fly' && this.keysDown.size > 0) {
        const fwd = this.getFlyForward();
        const flatFwd = vec3.normalize(vec3.create(), [fwd[0], 0, fwd[2]]);
        const right = vec3.normalize(
          vec3.create(),
          vec3.cross(vec3.create(), flatFwd, [0, 1, 0])
        );
        const speed = this.flySpeed * dt;
        let moved = false;

        if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) {
          vec3.scaleAndAdd(this.flyPos, this.flyPos, fwd, speed);
          moved = true;
        }
        if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) {
          vec3.scaleAndAdd(this.flyPos, this.flyPos, fwd, -speed);
          moved = true;
        }
        if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) {
          vec3.scaleAndAdd(this.flyPos, this.flyPos, right, speed);
          moved = true;
        }
        if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) {
          vec3.scaleAndAdd(this.flyPos, this.flyPos, right, -speed);
          moved = true;
        }
        if (this.keysDown.has('Space') || this.keysDown.has('KeyE')) {
          this.flyPos[1] += speed;
          moved = true;
        }
        if (this.keysDown.has('ShiftLeft') || this.keysDown.has('KeyQ')) {
          this.flyPos[1] -= speed;
          moved = true;
        }
        if (moved) this.dirtyRender = true;
      } else if (this.cameraMode === 'walk') {
        const fwd = this.getFlyForward();
        const flatFwd = vec3.normalize(vec3.create(), [fwd[0], 0, fwd[2]]);
        const right = vec3.normalize(
          vec3.create(),
          vec3.cross(vec3.create(), flatFwd, [0, 1, 0])
        );

        let moveX = 0;
        let moveZ = 0;
        if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) {
          moveX += flatFwd[0];
          moveZ += flatFwd[2];
        }
        if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) {
          moveX -= flatFwd[0];
          moveZ -= flatFwd[2];
        }
        if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) {
          moveX += right[0];
          moveZ += right[2];
        }
        if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) {
          moveX -= right[0];
          moveZ -= right[2];
        }

        const moveLen = Math.hypot(moveX, moveZ);
        let curFeetY = this.flyPos[1] - 1.62;
        let moved = false;
        if (moveLen > 1e-4) {
          const sprint = this.keysDown.has('ShiftLeft') || this.keysDown.has('ShiftRight');
          const speed = (sprint ? 7.2 : 4.4) * dt;
          const stepX = (moveX / moveLen) * speed;
          const stepZ = (moveZ / moveLen) * speed;

          // X axis movement with <=1.0 block smooth step-up
          const candX = this.flyPos[0] + stepX;
          if (this.hasWalkClearance(candX, curFeetY, this.flyPos[2])) {
            this.flyPos[0] = candX;
            moved = true;
          } else {
            for (const stepUp of [0.52, 1.02]) {
              const upTop = this.findGroundTopAt(candX, curFeetY + stepUp, this.flyPos[2]);
              if (upTop > curFeetY && upTop <= curFeetY + 1.02 && this.hasWalkClearance(candX, upTop, this.flyPos[2])) {
                this.flyPos[0] = candX;
                curFeetY = upTop;
                this.walkVelY = 0;
                this.walkGrounded = true;
                moved = true;
                break;
              }
            }
          }

          // Z axis movement with <=1.0 block smooth step-up
          const candZ = this.flyPos[2] + stepZ;
          if (this.hasWalkClearance(this.flyPos[0], curFeetY, candZ)) {
            this.flyPos[2] = candZ;
            moved = true;
          } else {
            for (const stepUp of [0.52, 1.02]) {
              const upTop = this.findGroundTopAt(this.flyPos[0], curFeetY + stepUp, candZ);
              if (upTop > curFeetY && upTop <= curFeetY + 1.02 && this.hasWalkClearance(this.flyPos[0], upTop, candZ)) {
                this.flyPos[2] = candZ;
                curFeetY = upTop;
                this.walkVelY = 0;
                this.walkGrounded = true;
                moved = true;
                break;
              }
            }
          }
        }

        if (this.keysDown.has('Space') && this.walkGrounded) {
          this.walkVelY = 7.6;
          this.walkGrounded = false;
          moved = true;
        }

        // Apply gravity & ground clamping
        this.walkVelY = Math.max(-24, this.walkVelY - 22 * dt);
        const targetFeetY = curFeetY + this.walkVelY * dt;
        const groundY = this.findGroundTopAt(this.flyPos[0], curFeetY + 0.25, this.flyPos[2]);
        if (this.walkVelY <= 0 && targetFeetY <= groundY && this.hasWalkClearance(this.flyPos[0], groundY, this.flyPos[2])) {
          if (Math.abs(groundY - curFeetY) > 1e-4) moved = true;
          curFeetY = groundY;
          this.walkVelY = 0;
          this.walkGrounded = true;
        } else if (this.walkVelY > 0 && !this.hasWalkClearance(this.flyPos[0], targetFeetY, this.flyPos[2])) {
          this.walkVelY = 0;
        } else {
          curFeetY = Math.max(0, targetFeetY);
          this.walkGrounded = false;
          moved = true;
        }
        this.flyPos[1] = curFeetY + 1.62;
        if (moved || !this.walkGrounded) this.dirtyRender = true;
      }

      const animateScene =
        !document.hidden &&
        Boolean(this.shaderRenderer?.needsContinuousAnimation(this.shaderSettings));
      const idleInterval = this.shaderRenderer?.getIdleAnimationIntervalMs() ?? 50;
      const shouldIdleTick = animateScene && now - this.lastIdleDrawMs >= idleInterval;

      if (this.dirtyRender || shouldIdleTick) {
        this.renderFrame();
        this.dirtyRender = false;
        this.lastIdleDrawMs = now;
      }

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private renderFrame(): void {
    const gl = this.gl;
    const view = this.getViewMatrix();
    const outlineTarget = this.highlightPos ?? this.hoverPos;

    if (this.shaderRenderer) {
      const eyeVec = this.cameraMode === 'orbit' ? this.getOrbitEye() : this.flyPos;
      const timeSec = (performance.now() - this.startMs) * 0.001;

      if (this.shaderRenderer instanceof WebGL2VoxelRenderer) {
        let selBox: { min: Vec3; max: Vec3 } | null = null;
        if (this.selectedEntityId) {
          const ent = this.simEntities.find((e) => e.id === this.selectedEntityId && !e.removed);
          if (ent) {
            const hw = ent.mob ? ent.mob.width * 0.55 : ent.kind === 'minecart' ? 0.56 : 0.24;
            const h = ent.mob ? ent.mob.height : ent.kind === 'minecart' ? 0.7 : 0.42;
            selBox = {
              min: [ent.x - hw, ent.y, ent.z - hw],
              max: [ent.x + hw, ent.y + h, ent.z + hw],
            };
          }
        }
        this.shaderRenderer.setNativeOverlayState(
          this.showGrid,
          this.highlightPos,
          this.hoverPos,
          selBox
        );
        const used2 = this.shaderRenderer.renderFrame(
          view,
          this.getProjMatrix(),
          [eyeVec[0], eyeVec[1], eyeVec[2]],
          this.shaderSettings,
          timeSec
        );
        if (used2) return;
      } else {
        const drawOverlay = () => {
          if (this.showGrid) this.renderer.drawGrid(view);
          if (outlineTarget) this.renderer.drawOutline(view, outlineTarget);
        };
        const usedShader = this.shaderRenderer.renderFrame(
          view,
          this.getProjMatrix(),
          [eyeVec[0], eyeVec[1], eyeVec[2]],
          this.shaderSettings,
          timeSec,
          drawOverlay
        );
        if (usedShader) return;
      }
    }

    gl.clearColor(0.055, 0.075, 0.115, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.renderer.drawStructure(view);
    if (this.showGrid) this.renderer.drawGrid(view);
    if (outlineTarget) this.renderer.drawOutline(view, outlineTarget);
  }

  dispose(): void {
    this.exitPointerLock();
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.shaderRenderer?.dispose();
    this.resizeObserver.disconnect();
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
  }
}
