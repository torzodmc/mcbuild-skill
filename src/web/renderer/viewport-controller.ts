import {
  BlockPos,
  BlockState as DeepslateBlockState,
  NbtCompound,
  NbtString,
  Structure,
  StructureRenderer,
  type Resources,
} from 'deepslate';
import { mat4, vec3, vec4 } from 'gl-matrix';
import type { CanonicalBlockState, Vec3 } from '../../core/types.ts';
import { VoxelGrid, isAirName } from '../../core/voxel-grid.ts';

export type CameraMode = 'orbit' | 'fly';
export type CameraPreset = 'iso' | 'north' | 'south' | 'east' | 'west' | 'top';

export interface RaycastHit {
  pos: Vec3;
  state: CanonicalBlockState;
}

export class ViewportController {
  private readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGLRenderingContext;
  private readonly renderer: StructureRenderer;
  private grid: VoxelGrid | null = null;
  private yRange: [number, number] = [0, 255];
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
  private keysDown = new Set<string>();
  private draggingButton: number | null = null;
  private lastPointer: { x: number; y: number } = { x: 0, y: 0 };
  private dragMoved = false;
  private rafId: number | null = null;
  private lastFrameMs = performance.now();
  private dirtyRender = true;
  private resizeObserver: ResizeObserver;
  private onHoverCallback?: (hit: RaycastHit | null) => void;
  private onSelectCallback?: (hit: RaycastHit | null) => void;

  constructor(
    canvas: HTMLCanvasElement,
    resources: Resources,
    callbacks?: {
      onHover?: (hit: RaycastHit | null) => void;
      onSelect?: (hit: RaycastHit | null) => void;
    }
  ) {
    this.canvas = canvas;
    this.onHoverCallback = callbacks?.onHover;
    this.onSelectCallback = callbacks?.onSelect;

    const gl = canvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: true });
    if (!gl) {
      throw new Error('WebGL context could not be initialized');
    }
    this.gl = gl;
    this.renderer = new StructureRenderer(gl, new Structure([1, 1, 1]), resources, {
      chunkSize: 16,
      useInvisibleBlockBuffer: false,
    });
    // Prevent dark mipmap halos around alpha-cutout flowers, grass, sugar_cane, and panes
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);

    this.resizeCanvas();
    this.resizeObserver = new ResizeObserver(() => this.resizeCanvas());
    this.resizeObserver.observe(canvas);

    this.bindEvents();
    this.startLoop();
  }

  private resizeCanvas(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
    const height = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    this.renderer.setViewport(0, 0, width, height);
    this.dirtyRender = true;
  }

  setGrid(grid: VoxelGrid, yRange?: [number, number], autoFrame = false): void {
    this.grid = grid;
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

  setYRange(minY: number, maxY: number): void {
    if (this.yRange[0] === minY && this.yRange[1] === maxY) return;
    this.yRange = [minY, maxY];
    this.rebuildStructure();
  }

  setShowGrid(show: boolean): void {
    this.showGrid = show;
    this.dirtyRender = true;
  }

  setHighlightPos(pos: Vec3 | null): void {
    this.highlightPos = pos;
    if (pos && this.cameraMode === 'orbit') {
      vec3.set(this.target, pos[0] + 0.5, pos[1] + 0.5, pos[2] + 0.5);
      this.distance = Math.min(this.distance, 18);
    }
    this.dirtyRender = true;
  }

  setCameraMode(mode: CameraMode): void {
    if (this.cameraMode === mode) return;
    if (mode === 'fly') {
      const eye = this.getOrbitEye();
      vec3.copy(this.flyPos, eye);
      const dir = vec3.sub(vec3.create(), this.target, eye);
      vec3.normalize(dir, dir);
      this.flyPitch = Math.asin(Math.max(-0.99, Math.min(0.99, dir[1])));
      this.flyYaw = Math.atan2(dir[0], dir[2]);
    } else {
      const forward = this.getFlyForward();
      vec3.scaleAndAdd(this.target, this.flyPos, forward, Math.min(this.distance, 14));
      this.yaw = Math.atan2(-forward[0], -forward[2]);
      this.pitch = Math.max(-1.45, Math.min(1.45, -Math.asin(Math.max(-0.99, Math.min(0.99, forward[1])))));
    }
    this.cameraMode = mode;
    this.dirtyRender = true;
  }

  snapCamera(preset: CameraPreset): void {
    if (!this.grid) return;
    const [sx, sy, sz] = this.grid.size;
    vec3.set(this.target, sx / 2, sy * 0.42, sz / 2);
    const radius = Math.max(sx, sy, sz, 6);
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
    const [sx, sy, sz] = this.grid.size;
    const minY = Math.max(0, this.yRange[0]);
    const maxY = Math.min(sy - 1, this.yRange[1]);

    // Pre-convert palette entries once per rebuild
    const dsPalette: DeepslateBlockState[] = this.grid.palette.map(
      (st) => new DeepslateBlockState(st.name, st.properties)
    );
    const dsBlocks: { pos: BlockPos; state: number; nbt?: NbtCompound }[] = [];

    for (let y = minY; y <= maxY; y++) {
      for (let z = 0; z < sz; z++) {
        for (let x = 0; x < sx; x++) {
          const idx = this.grid.index(x, y, z);
          const pIdx = this.grid.data[idx];
          if (pIdx === 0) continue;
          const st = this.grid.palette[pIdx];
          if (!st || isAirName(st.name)) continue;

          let nbt: NbtCompound | undefined;
          const te = this.grid.tileEntities.get(idx);
          if (te) {
            nbt = NbtCompound.create().set('id', new NbtString(te.id));
          }
          dsBlocks.push({
            pos: BlockPos.create(x, y, z),
            state: pIdx,
            nbt,
          });
        }
      }
    }

    const structure = new Structure([sx, sy, sz], dsPalette, dsBlocks);
    this.renderer.setStructure(structure);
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
    const proj = mat4.create();
    mat4.perspective(proj, (70 * Math.PI) / 180, aspect, 0.1, 500.0);
    return proj;
  }

  /**
   * Amanatides-Woo 3D Voxel DDA Raycast against active Y-sliced VoxelGrid.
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

    // Intersect ray with grid AABB [0..sx, minY..maxY+1, 0..sz]
    const [sx, sy, sz] = this.grid.size;
    const minY = Math.max(0, this.yRange[0]);
    const maxY = Math.min(sy - 1, this.yRange[1]);

    let tMin = 0;
    let tMax = 450;
    const boxMin = [0, minY, 0];
    const boxMax = [sx, maxY + 1, sz];

    for (let axis = 0; axis < 3; axis++) {
      if (Math.abs(rd[axis]) < 1e-8) {
        if (ro[axis] < boxMin[axis] || ro[axis] > boxMax[axis]) return null;
      } else {
        const inv = 1 / rd[axis];
        let t1 = (boxMin[axis] - ro[axis]) * inv;
        let t2 = (boxMax[axis] - ro[axis]) * inv;
        if (t1 > t2) [t1, t2] = [t2, t1];
        tMin = Math.max(tMin, t1);
        tMax = Math.min(tMax, t2);
        if (tMin > tMax) return null;
      }
    }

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

    const maxSteps = sx + sy + sz + 16;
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
          return { pos: [vx, vy, vz], state: st };
        }
      }

      if (tMaxX < tMaxY && tMaxX < tMaxZ) {
        if (startT + tMaxX > tMax + 1) break;
        vx += stepX;
        tMaxX += tDeltaX;
      } else if (tMaxY < tMaxZ) {
        if (startT + tMaxY > tMax + 1) break;
        vy += stepY;
        tMaxY += tDeltaY;
      } else {
        if (startT + tMaxZ > tMax + 1) break;
        vz += stepZ;
        tMaxZ += tDeltaZ;
      }
    }

    return null;
  }

  private onPointerDown = (e: PointerEvent) => {
    this.draggingButton = e.button;
    this.lastPointer = { x: e.clientX, y: e.clientY };
    this.dragMoved = false;
    this.canvas.setPointerCapture(e.pointerId);
  };

  private onPointerMove = (e: PointerEvent) => {
    const dx = e.clientX - this.lastPointer.x;
    const dy = e.clientY - this.lastPointer.y;
    this.lastPointer = { x: e.clientX, y: e.clientY };

    if (this.draggingButton !== null) {
      if (Math.abs(dx) + Math.abs(dy) > 2) this.dragMoved = true;

      if (this.cameraMode === 'orbit') {
        if (this.draggingButton === 0 && !e.shiftKey) {
          this.yaw -= dx * 0.008;
          this.pitch = Math.max(-1.48, Math.min(1.48, this.pitch + dy * 0.008));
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
        this.flyYaw -= dx * 0.006;
        this.flyPitch = Math.max(-1.48, Math.min(1.48, this.flyPitch - dy * 0.006));
      }
      this.dirtyRender = true;
      return;
    }

    // Hover raycast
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

  private onPointerUp = (e: PointerEvent) => {
    if (this.draggingButton === 0 && !this.dragMoved) {
      const hit = this.raycastBlock(e.clientX, e.clientY);
      this.highlightPos = hit ? hit.pos : null;
      this.onSelectCallback?.(hit);
      this.dirtyRender = true;
    }
    this.draggingButton = null;
    if (this.canvas.hasPointerCapture(e.pointerId)) {
      this.canvas.releasePointerCapture(e.pointerId);
    }
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    if (this.cameraMode === 'orbit') {
      const factor = e.deltaY > 0 ? 1.12 : 0.89;
      this.distance = Math.max(2, Math.min(260, this.distance * factor));
    } else {
      this.flySpeed = Math.max(3, Math.min(60, this.flySpeed * (e.deltaY > 0 ? 0.88 : 1.14)));
    }
    this.dirtyRender = true;
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    this.keysDown.add(e.code);
    if (e.code === 'KeyR') {
      this.snapCamera('iso');
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysDown.delete(e.code);
  };

  private bindEvents(): void {
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  private startLoop(): void {
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - this.lastFrameMs) / 1000);
      this.lastFrameMs = now;

      if (this.cameraMode === 'fly' && this.keysDown.size > 0) {
        const fwd = this.getFlyForward();
        const flatFwd = vec3.normalize(vec3.create(), [fwd[0], 0, fwd[2]]);
        const right = vec3.normalize(
          vec3.create(),
          vec3.cross(vec3.create(), flatFwd, [0, 1, 0])
        );
        const speed = this.flySpeed * dt;
        let moved = false;

        if (this.keysDown.has('KeyW')) {
          vec3.scaleAndAdd(this.flyPos, this.flyPos, fwd, speed);
          moved = true;
        }
        if (this.keysDown.has('KeyS')) {
          vec3.scaleAndAdd(this.flyPos, this.flyPos, fwd, -speed);
          moved = true;
        }
        if (this.keysDown.has('KeyD')) {
          vec3.scaleAndAdd(this.flyPos, this.flyPos, right, speed);
          moved = true;
        }
        if (this.keysDown.has('KeyA')) {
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
      }

      if (this.dirtyRender) {
        this.renderFrame();
        this.dirtyRender = false;
      }

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private renderFrame(): void {
    const gl = this.gl;
    gl.clearColor(0.055, 0.075, 0.115, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const view = this.getViewMatrix();
    if (this.showGrid) {
      this.renderer.drawGrid(view);
    }
    this.renderer.drawStructure(view);

    const outlineTarget = this.highlightPos ?? this.hoverPos;
    if (outlineTarget) {
      this.renderer.drawOutline(view, outlineTarget);
    }
  }

  dispose(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
  }
}
