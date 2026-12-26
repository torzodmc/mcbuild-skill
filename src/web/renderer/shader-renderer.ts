import { ShaderProgram, type Resources } from 'deepslate';
import { mat4, vec3 } from 'gl-matrix';
import type { Vec3, VoxelVolume } from '../../core/types.ts';
import {
  createSharedQuadIndexBuffer,
  disposeGpuChunkBucket,
  startStreamingChunkMesh,
  type GpuChunkBucket,
  type MeshBuildProgress,
  type StreamingMeshJob,
} from './fast-chunk-mesher.ts';
import {
  BLUR_FS,
  BLOOM_BRIGHT_FS,
  COMPOSITE_FS,
  FLAT_FS,
  FLAT_VS,
  POST_VS,
  SHADOW_FS,
  SHADOW_VS,
  SKY_FS,
  SKY_VS,
  VOXEL_FS,
  VOXEL_VS,
} from './shader-programs.ts';
import {
  SHADER_PRESETS,
  computeSunDirection,
  type ShaderSettings,
} from './shader-presets.ts';
import { buildVoxelLightingSampler } from './voxel-lighting.ts';

interface RenderTarget {
  fbo: WebGLFramebuffer;
  tex: WebGLTexture;
  depthRb?: WebGLRenderbuffer | null;
  width: number;
  height: number;
}

type FrustumPlanes = Float32Array; // 6 planes * 4 floats (a, b, c, d)

function extractFrustumPlanes(vp: mat4, out: FrustumPlanes): void {
  // Gribb-Hartmann frustum extraction from column-major mat4
  // Left
  out[0] = vp[3] + vp[0];
  out[1] = vp[7] + vp[4];
  out[2] = vp[11] + vp[8];
  out[3] = vp[15] + vp[12];
  // Right
  out[4] = vp[3] - vp[0];
  out[5] = vp[7] - vp[4];
  out[6] = vp[11] - vp[8];
  out[7] = vp[15] - vp[12];
  // Bottom
  out[8] = vp[3] + vp[1];
  out[9] = vp[7] + vp[5];
  out[10] = vp[11] + vp[9];
  out[11] = vp[15] + vp[13];
  // Top
  out[12] = vp[3] - vp[1];
  out[13] = vp[7] - vp[5];
  out[14] = vp[11] - vp[9];
  out[15] = vp[15] - vp[13];
  // Near
  out[16] = vp[3] + vp[2];
  out[17] = vp[7] + vp[6];
  out[18] = vp[11] + vp[10];
  out[19] = vp[15] + vp[14];
  // Far
  out[20] = vp[3] - vp[2];
  out[21] = vp[7] - vp[6];
  out[22] = vp[11] - vp[10];
  out[23] = vp[15] - vp[14];
}

function isBoxInFrustum(planes: FrustumPlanes, b: GpuChunkBucket): boolean {
  for (let i = 0; i < 24; i += 4) {
    const a = planes[i];
    const c = planes[i + 1];
    const d = planes[i + 2];
    const px = a >= 0 ? b.maxX : b.minX;
    const py = c >= 0 ? b.maxY : b.minY;
    const pz = d >= 0 ? b.maxZ : b.minZ;
    if (a * px + c * py + d * pz + planes[i + 3] < 0) {
      return false;
    }
  }
  return true;
}

function createProgramSafe(gl: WebGLRenderingContext, vs: string, fs: string): WebGLProgram | null {
  try {
    return new ShaderProgram(gl, vs, fs).getProgram();
  } catch (err) {
    console.warn('[MCBuild Shader] Failed to compile shader program, using fallback:', err);
    return null;
  }
}

function createRenderTarget(
  gl: WebGLRenderingContext,
  width: number,
  height: number,
  options: { nearest?: boolean; withDepth?: boolean } = {}
): RenderTarget | null {
  const fbo = gl.createFramebuffer();
  const tex = gl.createTexture();
  if (!fbo || !tex) return null;

  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const filter = options.nearest ? gl.NEAREST : gl.LINEAR;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

  let depthRb: WebGLRenderbuffer | null = null;
  if (options.withDepth) {
    depthRb = gl.createRenderbuffer();
    if (depthRb) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, depthRb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, width, height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthRb);
    }
  }

  const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, null);
  gl.bindRenderbuffer(gl.RENDERBUFFER, null);

  if (status !== gl.FRAMEBUFFER_COMPLETE) {
    gl.deleteFramebuffer(fbo);
    gl.deleteTexture(tex);
    if (depthRb) gl.deleteRenderbuffer(depthRb);
    return null;
  }

  return { fbo, tex, depthRb, width, height };
}

function disposeRenderTarget(gl: WebGLRenderingContext, rt: RenderTarget | null): void {
  if (!rt) return;
  gl.deleteFramebuffer(rt.fbo);
  gl.deleteTexture(rt.tex);
  if (rt.depthRb) gl.deleteRenderbuffer(rt.depthRb);
}

export class ShaderSceneRenderer {
  private readonly gl: WebGLRenderingContext;
  private readonly resources: Resources;
  private readonly atlasTexture: WebGLTexture | null;
  private readonly quadBuffer: WebGLBuffer | null;
  private readonly sharedIndexBuffer: WebGLBuffer;

  private readonly shadowProg: WebGLProgram | null;
  private readonly skyProg: WebGLProgram | null;
  private readonly voxelProg: WebGLProgram | null;
  private readonly flatProg: WebGLProgram | null;
  private readonly brightProg: WebGLProgram | null;
  private readonly blurProg: WebGLProgram | null;
  private readonly compositeProg: WebGLProgram | null;

  private opaqueBuckets: GpuChunkBucket[] = [];
  private transparentBuckets: GpuChunkBucket[] = [];
  private activeMeshJob: StreamingMeshJob | null = null;
  private totalQuads = 0;

  private shadowRt: RenderTarget | null = null;
  private shadowRes = 0;
  private sceneRt: RenderTarget | null = null;
  private bloomRtA: RenderTarget | null = null;
  private bloomRtB: RenderTarget | null = null;

  private shadowDirty = true;
  private lightVP = mat4.create();
  private frustumPlanes = new Float32Array(24);
  private vpScratch = mat4.create();
  private boundsMin: Vec3 = [0, 0, 0];
  private boundsMax: Vec3 = [16, 16, 16];
  private viewportW = 1;
  private viewportH = 1;
  private pixelSize = 0;
  private hasWater = false;

  readonly isAvailable: boolean;

  constructor(gl: WebGLRenderingContext, resources: Resources) {
    this.gl = gl;
    this.resources = resources;
    this.pixelSize = resources.getPixelSize?.() ?? 0;
    this.sharedIndexBuffer = createSharedQuadIndexBuffer(gl);

    const atlasTex = gl.createTexture();
    if (atlasTex) {
      gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        resources.getTextureAtlas()
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    this.atlasTexture = atlasTex;

    const qb = gl.createBuffer();
    if (qb) {
      gl.bindBuffer(gl.ARRAY_BUFFER, qb);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
        gl.STATIC_DRAW
      );
    }
    this.quadBuffer = qb;

    this.shadowProg = createProgramSafe(gl, SHADOW_VS, SHADOW_FS);
    this.skyProg = createProgramSafe(gl, SKY_VS, SKY_FS);
    this.voxelProg = createProgramSafe(gl, VOXEL_VS, VOXEL_FS);
    this.flatProg = createProgramSafe(gl, FLAT_VS, FLAT_FS);
    this.brightProg = createProgramSafe(gl, POST_VS, BLOOM_BRIGHT_FS);
    this.blurProg = createProgramSafe(gl, POST_VS, BLUR_FS);
    this.compositeProg = createProgramSafe(gl, POST_VS, COMPOSITE_FS);

    this.isAvailable = Boolean(
      this.atlasTexture && this.quadBuffer && this.skyProg && this.voxelProg && this.flatProg
    );
  }

  setViewport(width: number, height: number): void {
    this.viewportW = Math.max(1, width);
    this.viewportH = Math.max(1, height);
  }

  setVolume(
    volume: VoxelVolume,
    minY: number,
    maxY: number,
    visibleBox: { from: Vec3; to: Vec3 } | null,
    onChunkReady?: () => void,
    onProgress?: (p: MeshBuildProgress) => void
  ): void {
    this.activeMeshJob?.cancel();
    this.activeMeshJob = null;
    this.clearBuckets();

    // Update tight visible AABB for crisp shadow map frustum & scale-aware fog
    const maybeBounds = (
      volume as VoxelVolume & { getNonAirBounds?: () => { min: Vec3; max: Vec3 } | null }
    ).getNonAirBounds?.();
    if (visibleBox) {
      this.boundsMin = [
        Math.min(visibleBox.from[0], visibleBox.to[0]),
        Math.max(minY, Math.min(visibleBox.from[1], visibleBox.to[1])),
        Math.min(visibleBox.from[2], visibleBox.to[2]),
      ];
      this.boundsMax = [
        Math.max(visibleBox.from[0], visibleBox.to[0]) + 1,
        Math.min(maxY, Math.max(visibleBox.from[1], visibleBox.to[1])) + 1,
        Math.max(visibleBox.from[2], visibleBox.to[2]) + 1,
      ];
    } else if (maybeBounds) {
      this.boundsMin = [maybeBounds.min[0], Math.max(minY, maybeBounds.min[1]), maybeBounds.min[2]];
      this.boundsMax = [
        maybeBounds.max[0] + 1,
        Math.min(maxY, maybeBounds.max[1]) + 1,
        maybeBounds.max[2] + 1,
      ];
    } else {
      this.boundsMin = [0, minY, 0];
      this.boundsMax = [volume.size[0], maxY + 1, volume.size[2]];
    }

    onProgress?.({
      phase: 'lighting',
      percent: 10,
      processedChunks: 0,
      totalChunks: 0,
      visibleBlocks: 0,
    });

    const sampler = buildVoxelLightingSampler(volume, { minY, maxY, visibleBox });

    this.activeMeshJob = startStreamingChunkMesh({
      gl: this.gl,
      volume,
      resources: this.resources,
      sampler,
      minY,
      maxY,
      visibleBox,
      onBucketsBatch: (newBuckets, hasWater, isFinal) => {
        for (let i = 0; i < newBuckets.length; i++) {
          const b = newBuckets[i];
          this.totalQuads += b.quadCount;
          if (b.transparent) {
            this.transparentBuckets.push(b);
          } else {
            this.opaqueBuckets.push(b);
          }
        }
        if (hasWater) this.hasWater = true;
        if (isFinal) {
          this.activeMeshJob = null;
          this.shadowDirty = true;
        }
        onChunkReady?.();
      },
      onProgress,
    });
  }

  markShadowDirty(): void {
    this.shadowDirty = true;
  }

  needsContinuousAnimation(settings: ShaderSettings): boolean {
    const preset = SHADER_PRESETS[settings.preset];
    if (preset.isFlat) return false;
    return (
      (settings.clouds && preset.cloudOpacity > 0.01) ||
      preset.starStrength > 0.01 ||
      (settings.waterEffects && this.hasWater)
    );
  }

  /**
   * Smart idle redraw interval: keeps interactive camera at 60 FPS while preventing
   * giant 300K-1M+ block castles from saturating CPU/GPU when user isn't moving.
   */
  getIdleAnimationIntervalMs(): number {
    if (this.totalQuads > 220_000) return 140;
    if (this.totalQuads > 80_000) return 80;
    return 36;
  }

  private clearBuckets(): void {
    const gl = this.gl;
    for (let i = 0; i < this.opaqueBuckets.length; i++) {
      disposeGpuChunkBucket(gl, this.opaqueBuckets[i]);
    }
    for (let i = 0; i < this.transparentBuckets.length; i++) {
      disposeGpuChunkBucket(gl, this.transparentBuckets[i]);
    }
    this.opaqueBuckets = [];
    this.transparentBuckets = [];
    this.totalQuads = 0;
    this.hasWater = false;
  }

  private ensureShadowTarget(quality: ShaderSettings['shadowQuality']): void {
    const desired = quality === 'crisp' ? 2048 : quality === 'soft' ? 1024 : 0;
    if (desired === this.shadowRes) return;
    disposeRenderTarget(this.gl, this.shadowRt);
    this.shadowRt = null;
    this.shadowRes = desired;
    if (desired > 0 && this.shadowProg) {
      this.shadowRt = createRenderTarget(this.gl, desired, desired, {
        nearest: true,
        withDepth: true,
      });
      if (!this.shadowRt) {
        this.shadowRes = 0;
      }
    }
    this.shadowDirty = true;
  }

  private ensurePostTargets(): boolean {
    if (!this.brightProg || !this.blurProg || !this.compositeProg) return false;
    const w = this.viewportW;
    const h = this.viewportH;
    const bw = Math.max(1, Math.floor(w * 0.5));
    const bh = Math.max(1, Math.floor(h * 0.5));

    if (!this.sceneRt || this.sceneRt.width !== w || this.sceneRt.height !== h) {
      disposeRenderTarget(this.gl, this.sceneRt);
      this.sceneRt = createRenderTarget(this.gl, w, h, { nearest: false, withDepth: true });
    }
    if (!this.bloomRtA || this.bloomRtA.width !== bw || this.bloomRtA.height !== bh) {
      disposeRenderTarget(this.gl, this.bloomRtA);
      disposeRenderTarget(this.gl, this.bloomRtB);
      this.bloomRtA = createRenderTarget(this.gl, bw, bh, { nearest: false });
      this.bloomRtB = createRenderTarget(this.gl, bw, bh, { nearest: false });
    }
    return Boolean(this.sceneRt && this.bloomRtA && this.bloomRtB);
  }

  private updateLightVP(sunDir: [number, number, number]): void {
    const cx = (this.boundsMin[0] + this.boundsMax[0]) * 0.5;
    const cy = (this.boundsMin[1] + this.boundsMax[1]) * 0.5;
    const cz = (this.boundsMin[2] + this.boundsMax[2]) * 0.5;
    const dx = this.boundsMax[0] - this.boundsMin[0];
    const dy = this.boundsMax[1] - this.boundsMin[1];
    const dz = this.boundsMax[2] - this.boundsMin[2];
    const radius = Math.max(6, Math.hypot(dx, dy, dz) * 0.56);

    const eye = vec3.fromValues(
      cx + sunDir[0] * radius * 2.2,
      cy + sunDir[1] * radius * 2.2,
      cz + sunDir[2] * radius * 2.2
    );
    const up = Math.abs(sunDir[1]) > 0.96 ? vec3.fromValues(0, 0, 1) : vec3.fromValues(0, 1, 0);
    const lv = mat4.lookAt(mat4.create(), eye, [cx, cy, cz], up);
    const lp = mat4.ortho(mat4.create(), -radius, radius, -radius, radius, 0.5, radius * 4.8);
    mat4.multiply(this.lightVP, lp, lv);
  }

  private bindAttr(loc: number, size: number, buf: WebGLBuffer): void {
    if (loc < 0) return;
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, buf);
    this.gl.vertexAttribPointer(loc, size, this.gl.FLOAT, false, 0, 0);
    this.gl.enableVertexAttribArray(loc);
  }

  private renderShadowPass(sunDir: [number, number, number]): void {
    if (!this.shadowProg || !this.shadowRt || !this.atlasTexture) return;
    const gl = this.gl;
    this.updateLightVP(sunDir);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowRt.fbo);
    gl.viewport(0, 0, this.shadowRt.width, this.shadowRt.height);
    gl.clearColor(1, 1, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.enable(gl.CULL_FACE);

    gl.useProgram(this.shadowProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.shadowProg, 'mLightVP'), false, this.lightVP);
    gl.uniform1f(gl.getUniformLocation(this.shadowProg, 'pixelSize'), this.pixelSize);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTexture);
    gl.uniform1i(gl.getUniformLocation(this.shadowProg, 'sampler'), 0);

    const locPos = gl.getAttribLocation(this.shadowProg, 'vertPos');
    const locUv = gl.getAttribLocation(this.shadowProg, 'texCoord');
    const locLim = gl.getAttribLocation(this.shadowProg, 'texLimit');
    const locSky = gl.getAttribLocation(this.shadowProg, 'aSkyAo');
    const locMat = gl.getAttribLocation(this.shadowProg, 'aMaterial');

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.sharedIndexBuffer);
    // Only opaque buckets cast solid/leaf cutout shadows (sunlight passes cleanly through glass/water!)
    for (let i = 0; i < this.opaqueBuckets.length; i++) {
      const b = this.opaqueBuckets[i];
      if (b.quadCount === 0) continue;
      this.bindAttr(locPos, 3, b.posBuffer);
      this.bindAttr(locUv, 2, b.uvBuffer);
      this.bindAttr(locLim, 4, b.uvLimitBuffer);
      this.bindAttr(locSky, 2, b.skyAoBuffer);
      this.bindAttr(locMat, 1, b.materialBuffer);
      gl.drawElements(gl.TRIANGLES, b.quadCount * 6, gl.UNSIGNED_SHORT, 0);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.shadowDirty = false;
  }

  private renderSky(
    viewMatrix: mat4,
    projMatrix: mat4,
    sunDir: [number, number, number],
    settings: ShaderSettings,
    timeSec: number,
    hdrScale: number
  ): void {
    if (!this.skyProg || !this.quadBuffer) return;
    const gl = this.gl;
    const preset = SHADER_PRESETS[settings.preset];

    const viewNoTrans = mat4.clone(viewMatrix);
    viewNoTrans[12] = 0;
    viewNoTrans[13] = 0;
    viewNoTrans[14] = 0;
    const vp = mat4.multiply(mat4.create(), projMatrix, viewNoTrans);
    const invVp = mat4.invert(mat4.create(), vp) ?? mat4.create();

    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);

    gl.useProgram(this.skyProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.skyProg, 'mInvVPNoTrans'), false, invVp);
    gl.uniform3fv(gl.getUniformLocation(this.skyProg, 'uSunDir'), sunDir);
    gl.uniform3fv(gl.getUniformLocation(this.skyProg, 'uSunColor'), preset.sunColor);
    gl.uniform3fv(gl.getUniformLocation(this.skyProg, 'uSkyTop'), preset.skyTop);
    gl.uniform3fv(gl.getUniformLocation(this.skyProg, 'uSkyHorizon'), preset.skyHorizon);
    gl.uniform3fv(gl.getUniformLocation(this.skyProg, 'uSkyGround'), preset.skyGround);
    gl.uniform1f(gl.getUniformLocation(this.skyProg, 'uStarStrength'), preset.starStrength);
    gl.uniform1f(
      gl.getUniformLocation(this.skyProg, 'uCloudOpacity'),
      settings.clouds ? preset.cloudOpacity : 0
    );
    gl.uniform3fv(gl.getUniformLocation(this.skyProg, 'uCloudTint'), preset.cloudTint);
    gl.uniform1f(gl.getUniformLocation(this.skyProg, 'uTime'), timeSec);
    gl.uniform1f(gl.getUniformLocation(this.skyProg, 'uHdrScale'), hdrScale);

    const loc = gl.getAttribLocation(this.skyProg, 'aQuadPos');
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(loc);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
  }

  private renderFlat(viewMatrix: mat4, projMatrix: mat4, drawOverlay?: () => void): void {
    if (!this.flatProg || !this.atlasTexture) return;
    const gl = this.gl;

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.viewportW, this.viewportH);
    gl.clearColor(0.055, 0.075, 0.115, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);

    mat4.multiply(this.vpScratch, projMatrix, viewMatrix);
    extractFrustumPlanes(this.vpScratch, this.frustumPlanes);

    gl.useProgram(this.flatProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.flatProg, 'mView'), false, viewMatrix);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.flatProg, 'mProj'), false, projMatrix);
    gl.uniform1f(gl.getUniformLocation(this.flatProg, 'pixelSize'), this.pixelSize);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTexture);
    gl.uniform1i(gl.getUniformLocation(this.flatProg, 'sampler'), 0);

    const locPos = gl.getAttribLocation(this.flatProg, 'vertPos');
    const locUv = gl.getAttribLocation(this.flatProg, 'texCoord');
    const locLim = gl.getAttribLocation(this.flatProg, 'texLimit');
    const locCol = gl.getAttribLocation(this.flatProg, 'vertColor');
    const locNrm = gl.getAttribLocation(this.flatProg, 'normal');

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.sharedIndexBuffer);
    const drawList = (list: GpuChunkBucket[]) => {
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        if (b.quadCount === 0 || !isBoxInFrustum(this.frustumPlanes, b)) continue;
        this.bindAttr(locPos, 3, b.posBuffer);
        this.bindAttr(locUv, 2, b.uvBuffer);
        this.bindAttr(locLim, 4, b.uvLimitBuffer);
        this.bindAttr(locCol, 3, b.colorBuffer);
        this.bindAttr(locNrm, 3, b.normalBuffer);
        gl.drawElements(gl.TRIANGLES, b.quadCount * 6, gl.UNSIGNED_SHORT, 0);
      }
    };
    drawList(this.opaqueBuckets);
    drawList(this.transparentBuckets);

    drawOverlay?.();
  }

  renderFrame(
    viewMatrix: mat4,
    projMatrix: mat4,
    cameraPos: [number, number, number],
    settings: ShaderSettings,
    timeSec: number,
    drawOverlay?: () => void
  ): boolean {
    if (!this.isAvailable || !this.voxelProg || !this.atlasTexture) return false;
    const preset = SHADER_PRESETS[settings.preset];
    if (preset.isFlat) {
      this.renderFlat(viewMatrix, projMatrix, drawOverlay);
      return true;
    }

    const gl = this.gl;
    const sunDir = computeSunDirection(
      preset,
      settings.sunAzimuthOffset,
      settings.sunElevationOffset
    );

    this.ensureShadowTarget(settings.shadowQuality);
    if (this.shadowRt && this.shadowDirty) {
      this.renderShadowPass(sunDir);
    } else if (!this.shadowRt && this.shadowDirty) {
      this.updateLightVP(sunDir);
      this.shadowDirty = false;
    }

    const usePost = this.ensurePostTargets();
    const hdrScale = usePost ? 0.4 : 1.0;
    if (usePost && this.sceneRt) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneRt.fbo);
      gl.viewport(0, 0, this.sceneRt.width, this.sceneRt.height);
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.viewportW, this.viewportH);
    }

    gl.clearColor(
      preset.skyHorizon[0] * hdrScale,
      preset.skyHorizon[1] * hdrScale,
      preset.skyHorizon[2] * hdrScale,
      1.0
    );
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // 1. Sky dome + sun/moon + clouds
    this.renderSky(viewMatrix, projMatrix, sunDir, settings, timeSec, hdrScale);

    // 2. Frustum-culled shaded voxel geometry
    mat4.multiply(this.vpScratch, projMatrix, viewMatrix);
    extractFrustumPlanes(this.vpScratch, this.frustumPlanes);

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);

    gl.useProgram(this.voxelProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.voxelProg, 'mView'), false, viewMatrix);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.voxelProg, 'mProj'), false, projMatrix);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.voxelProg, 'mLightVP'), false, this.lightVP);
    gl.uniform1f(gl.getUniformLocation(this.voxelProg, 'pixelSize'), this.pixelSize);
    gl.uniform1f(
      gl.getUniformLocation(this.voxelProg, 'uShadowTexel'),
      this.shadowRt ? 1 / this.shadowRt.width : 0
    );
    gl.uniform1f(
      gl.getUniformLocation(this.voxelProg, 'uShadowsEnabled'),
      this.shadowRt && settings.shadowQuality !== 'off' ? 1 : 0
    );
    gl.uniform1f(gl.getUniformLocation(this.voxelProg, 'uShadowStrength'), preset.shadowStrength);
    gl.uniform3fv(gl.getUniformLocation(this.voxelProg, 'uCameraPos'), cameraPos);
    gl.uniform3fv(gl.getUniformLocation(this.voxelProg, 'uSunDir'), sunDir);
    gl.uniform3fv(gl.getUniformLocation(this.voxelProg, 'uSunColor'), preset.sunColor);
    gl.uniform1f(gl.getUniformLocation(this.voxelProg, 'uSunIntensity'), preset.sunIntensity);
    gl.uniform3fv(gl.getUniformLocation(this.voxelProg, 'uAmbientSky'), preset.ambientSky);
    gl.uniform3fv(gl.getUniformLocation(this.voxelProg, 'uAmbientGround'), preset.ambientGround);
    gl.uniform1f(
      gl.getUniformLocation(this.voxelProg, 'uAmbientIntensity'),
      preset.ambientIntensity
    );
    gl.uniform3fv(gl.getUniformLocation(this.voxelProg, 'uSkyHorizon'), preset.skyHorizon);
    gl.uniform3fv(gl.getUniformLocation(this.voxelProg, 'uSkyTop'), preset.skyTop);
    const span = Math.max(
      16,
      this.boundsMax[0] - this.boundsMin[0],
      this.boundsMax[1] - this.boundsMin[1],
      this.boundsMax[2] - this.boundsMin[2]
    );
    const fogTightness = Math.max(0.35, Math.min(1.6, preset.fogDensity / 0.0042));
    const fogStart = span * (2.2 / fogTightness);
    const fogEnd = span * (6.2 / fogTightness);
    gl.uniform3fv(gl.getUniformLocation(this.voxelProg, 'uFogColor'), preset.fogColor);
    gl.uniform1f(gl.getUniformLocation(this.voxelProg, 'uFogStart'), fogStart);
    gl.uniform1f(gl.getUniformLocation(this.voxelProg, 'uFogEnd'), fogEnd);
    gl.uniform1f(gl.getUniformLocation(this.voxelProg, 'uFogEnabled'), settings.fog ? 1 : 0);
    gl.uniform1f(
      gl.getUniformLocation(this.voxelProg, 'uBlockLightBoost'),
      preset.blockLightBoost
    );
    gl.uniform1f(gl.getUniformLocation(this.voxelProg, 'uEmissiveBoost'), preset.emissiveBoost);
    gl.uniform1f(
      gl.getUniformLocation(this.voxelProg, 'uWaterEffects'),
      settings.waterEffects ? 1 : 0
    );
    gl.uniform3fv(gl.getUniformLocation(this.voxelProg, 'uWaterTint'), preset.waterTint);
    gl.uniform1f(gl.getUniformLocation(this.voxelProg, 'uTime'), timeSec);
    gl.uniform1f(gl.getUniformLocation(this.voxelProg, 'uHdrScale'), hdrScale);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTexture);
    gl.uniform1i(gl.getUniformLocation(this.voxelProg, 'sampler'), 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.shadowRt ? this.shadowRt.tex : this.atlasTexture);
    gl.uniform1i(gl.getUniformLocation(this.voxelProg, 'uShadowMap'), 1);

    const locPos = gl.getAttribLocation(this.voxelProg, 'vertPos');
    const locUv = gl.getAttribLocation(this.voxelProg, 'texCoord');
    const locLim = gl.getAttribLocation(this.voxelProg, 'texLimit');
    const locCol = gl.getAttribLocation(this.voxelProg, 'vertColor');
    const locNrm = gl.getAttribLocation(this.voxelProg, 'normal');
    const locBl = gl.getAttribLocation(this.voxelProg, 'aBlockLight');
    const locSky = gl.getAttribLocation(this.voxelProg, 'aSkyAo');
    const locMat = gl.getAttribLocation(this.voxelProg, 'aMaterial');

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.sharedIndexBuffer);
    const drawVoxelList = (list: GpuChunkBucket[]) => {
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        if (b.quadCount === 0 || !isBoxInFrustum(this.frustumPlanes, b)) continue;
        this.bindAttr(locPos, 3, b.posBuffer);
        this.bindAttr(locUv, 2, b.uvBuffer);
        this.bindAttr(locLim, 4, b.uvLimitBuffer);
        this.bindAttr(locCol, 3, b.colorBuffer);
        this.bindAttr(locNrm, 3, b.normalBuffer);
        this.bindAttr(locBl, 3, b.blockLightBuffer);
        this.bindAttr(locSky, 2, b.skyAoBuffer);
        this.bindAttr(locMat, 1, b.materialBuffer);
        gl.drawElements(gl.TRIANGLES, b.quadCount * 6, gl.UNSIGNED_SHORT, 0);
      }
    };
    drawVoxelList(this.opaqueBuckets);
    drawVoxelList(this.transparentBuckets);

    gl.activeTexture(gl.TEXTURE0);

    if (drawOverlay) {
      drawOverlay();
    }

    // 3. Post-process Bloom + ACES Filmic Tone Mapping + Grade + Vignette
    if (
      usePost &&
      this.sceneRt &&
      this.bloomRtA &&
      this.bloomRtB &&
      this.brightProg &&
      this.blurProg &&
      this.compositeProg &&
      this.quadBuffer
    ) {
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE);

      const bloomOn = settings.bloom && preset.bloomStrength > 0.005;
      if (bloomOn) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomRtA.fbo);
        gl.viewport(0, 0, this.bloomRtA.width, this.bloomRtA.height);
        gl.useProgram(this.brightProg);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.sceneRt.tex);
        gl.uniform1i(gl.getUniformLocation(this.brightProg, 'uScene'), 0);
        gl.uniform1f(gl.getUniformLocation(this.brightProg, 'uThreshold'), preset.bloomThreshold);
        this.drawFullscreenQuad(this.brightProg);

        gl.useProgram(this.blurProg);
        gl.uniform1i(gl.getUniformLocation(this.blurProg, 'uTex'), 0);
        for (let pass = 0; pass < 2; pass++) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomRtB.fbo);
          gl.bindTexture(gl.TEXTURE_2D, this.bloomRtA.tex);
          gl.uniform2f(gl.getUniformLocation(this.blurProg, 'uDir'), 1 / this.bloomRtA.width, 0);
          this.drawFullscreenQuad(this.blurProg);

          gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomRtA.fbo);
          gl.bindTexture(gl.TEXTURE_2D, this.bloomRtB.tex);
          gl.uniform2f(gl.getUniformLocation(this.blurProg, 'uDir'), 0, 1 / this.bloomRtA.height);
          this.drawFullscreenQuad(this.blurProg);
        }
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.viewportW, this.viewportH);
      gl.useProgram(this.compositeProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.sceneRt.tex);
      gl.uniform1i(gl.getUniformLocation(this.compositeProg, 'uScene'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.bloomRtA.tex);
      gl.uniform1i(gl.getUniformLocation(this.compositeProg, 'uBloom'), 1);
      gl.uniform1f(
        gl.getUniformLocation(this.compositeProg, 'uBloomStrength'),
        bloomOn ? preset.bloomStrength : 0
      );
      gl.uniform1f(gl.getUniformLocation(this.compositeProg, 'uExposure'), preset.exposure);
      gl.uniform1f(gl.getUniformLocation(this.compositeProg, 'uSaturation'), preset.saturation);
      gl.uniform1f(gl.getUniformLocation(this.compositeProg, 'uVignette'), preset.vignette);
      this.drawFullscreenQuad(this.compositeProg);

      gl.activeTexture(gl.TEXTURE0);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.CULL_FACE);
    }

    return true;
  }

  private drawFullscreenQuad(prog: WebGLProgram): void {
    const gl = this.gl;
    const loc = gl.getAttribLocation(prog, 'aQuadPos');
    if (loc < 0 || !this.quadBuffer) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(loc);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  dispose(): void {
    const gl = this.gl;
    this.activeMeshJob?.cancel();
    this.activeMeshJob = null;
    this.clearBuckets();
    disposeRenderTarget(gl, this.shadowRt);
    disposeRenderTarget(gl, this.sceneRt);
    disposeRenderTarget(gl, this.bloomRtA);
    disposeRenderTarget(gl, this.bloomRtB);
    gl.deleteBuffer(this.sharedIndexBuffer);
    if (this.atlasTexture) gl.deleteTexture(this.atlasTexture);
    if (this.quadBuffer) gl.deleteBuffer(this.quadBuffer);
    for (const p of [
      this.shadowProg,
      this.skyProg,
      this.voxelProg,
      this.flatProg,
      this.brightProg,
      this.blurProg,
      this.compositeProg,
    ]) {
      if (p) gl.deleteProgram(p);
    }
  }
}
