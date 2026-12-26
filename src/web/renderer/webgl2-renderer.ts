import type { Resources } from 'deepslate';
import { mat4, vec3, vec4 } from 'gl-matrix';
import type { SimEntity, SimParticle } from '../../core/sim/sim-types.ts';
import type { Vec3, VoxelVolume } from '../../core/types.ts';
import type { MeshBuildProgress, StreamingMeshJob } from './fast-chunk-mesher.ts';
import {
  disposeWebGL2ChunkBucket,
  packChunkKey,
  startWebGL2GreedyMesh,
  unpackChunkKey,
  type GreedyMesherContext,
  type GreedyMeshStats,
  type WebGL2ChunkBucket,
} from './greedy-chunk-mesher.ts';
import type { ExtendedResources } from './mcmeta-loader.ts';
import { WebGL2EntityAndLineRenderer, type EntityDrawUniforms } from './entity-renderer.ts';
import {
  SHADER_PRESETS,
  computeSunDirection,
  type ShaderSettings,
} from './shader-presets.ts';
import { buildVoxelLightingSampler, type VoxelLightingSampler } from './voxel-lighting.ts';
import {
  BLOOM_BRIGHT2_FS,
  BLUR2_FS,
  COMPOSITE2_FS,
  FLAT2_FS,
  FLAT2_VS,
  POST2_VS,
  SHADOW2_FS,
  SHADOW2_VS,
  SKY2_FS,
  SKY2_VS,
  SSAO2_FS,
  SSAO_BLUR2_FS,
  VOXEL2_FS,
  VOXEL2_VS,
} from './webgl2-programs.ts';

interface ShadowTarget2 {
  fbo: WebGLFramebuffer;
  depthTex: WebGLTexture;
  size: number;
}

interface ColorTarget2 {
  fbo: WebGLFramebuffer;
  tex: WebGLTexture;
  width: number;
  height: number;
}

interface SceneTargets2 {
  width: number;
  height: number;
  samples: number;
  isFloatHdr: boolean;
  msaaFbo: WebGLFramebuffer | null;
  msaaColorRb: WebGLRenderbuffer | null;
  msaaDepthRb: WebGLRenderbuffer | null;
  resolveFbo: WebGLFramebuffer;
  colorTex: WebGLTexture;
  depthTex: WebGLTexture;
}

function compileWebGL2Program(
  gl: WebGL2RenderingContext,
  vsSrc: string,
  fsSrc: string,
  label: string
): WebGLProgram | null {
  const compile = (type: number, src: string): WebGLShader | null => {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn(`[MCBuild WebGL2] Shader compile error (${label}):`, gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };
  const vs = compile(gl.VERTEX_SHADER, vsSrc);
  const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn(`[MCBuild WebGL2] Program link error (${label}):`, gl.getProgramInfoLog(prog));
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

function createShadowTarget2(gl: WebGL2RenderingContext, size: number): ShadowTarget2 | null {
  const fbo = gl.createFramebuffer();
  const depthTex = gl.createTexture();
  if (!fbo || !depthTex) return null;

  gl.bindTexture(gl.TEXTURE_2D, depthTex);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.DEPTH_COMPONENT24,
    size,
    size,
    0,
    gl.DEPTH_COMPONENT,
    gl.UNSIGNED_INT,
    null
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);

  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depthTex, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);

  const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, null);
  if (status !== gl.FRAMEBUFFER_COMPLETE) {
    gl.deleteFramebuffer(fbo);
    gl.deleteTexture(depthTex);
    return null;
  }
  return { fbo, depthTex, size };
}

function createColorTarget2(
  gl: WebGL2RenderingContext,
  width: number,
  height: number,
  internalFormat: number,
  format: number,
  type: number
): ColorTarget2 | null {
  const fbo = gl.createFramebuffer();
  const tex = gl.createTexture();
  if (!fbo || !tex) return null;

  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, width, height, 0, format, type, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, null);
  if (status !== gl.FRAMEBUFFER_COMPLETE) {
    gl.deleteFramebuffer(fbo);
    gl.deleteTexture(tex);
    return null;
  }
  return { fbo, tex, width, height };
}

function createSceneTargets2(
  gl: WebGL2RenderingContext,
  width: number,
  height: number,
  useFloatHdr: boolean,
  desiredSamples: number
): SceneTargets2 | null {
  const colorInternal = useFloatHdr ? gl.RGBA16F : gl.RGBA8;
  const colorType = useFloatHdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;

  const resolveFbo = gl.createFramebuffer();
  const colorTex = gl.createTexture();
  const depthTex = gl.createTexture();
  if (!resolveFbo || !colorTex || !depthTex) return null;

  gl.bindTexture(gl.TEXTURE_2D, colorTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, colorInternal, width, height, 0, gl.RGBA, colorType, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  gl.bindTexture(gl.TEXTURE_2D, depthTex);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.DEPTH_COMPONENT24,
    width,
    height,
    0,
    gl.DEPTH_COMPONENT,
    gl.UNSIGNED_INT,
    null
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  gl.bindFramebuffer(gl.FRAMEBUFFER, resolveFbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colorTex, 0);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depthTex, 0);
  const resStatus = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, null);

  if (resStatus !== gl.FRAMEBUFFER_COMPLETE) {
    gl.deleteFramebuffer(resolveFbo);
    gl.deleteTexture(colorTex);
    gl.deleteTexture(depthTex);
    return null;
  }

  let msaaFbo: WebGLFramebuffer | null = null;
  let msaaColorRb: WebGLRenderbuffer | null = null;
  let msaaDepthRb: WebGLRenderbuffer | null = null;
  let samples = 0;

  if (desiredSamples >= 2) {
    msaaFbo = gl.createFramebuffer();
    msaaColorRb = gl.createRenderbuffer();
    msaaDepthRb = gl.createRenderbuffer();
    if (msaaFbo && msaaColorRb && msaaDepthRb) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, msaaColorRb);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, desiredSamples, colorInternal, width, height);
      gl.bindRenderbuffer(gl.RENDERBUFFER, msaaDepthRb);
      gl.renderbufferStorageMultisample(
        gl.RENDERBUFFER,
        desiredSamples,
        gl.DEPTH_COMPONENT24,
        width,
        height
      );
      gl.bindFramebuffer(gl.FRAMEBUFFER, msaaFbo);
      gl.framebufferRenderbuffer(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.RENDERBUFFER,
        msaaColorRb
      );
      gl.framebufferRenderbuffer(
        gl.FRAMEBUFFER,
        gl.DEPTH_ATTACHMENT,
        gl.RENDERBUFFER,
        msaaDepthRb
      );
      const msaaStatus = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindRenderbuffer(gl.RENDERBUFFER, null);
      if (msaaStatus === gl.FRAMEBUFFER_COMPLETE) {
        samples = desiredSamples;
      } else {
        gl.deleteFramebuffer(msaaFbo);
        gl.deleteRenderbuffer(msaaColorRb);
        gl.deleteRenderbuffer(msaaDepthRb);
        msaaFbo = null;
        msaaColorRb = null;
        msaaDepthRb = null;
      }
    }
  }

  return {
    width,
    height,
    samples,
    isFloatHdr: useFloatHdr,
    msaaFbo,
    msaaColorRb,
    msaaDepthRb,
    resolveFbo,
    colorTex,
    depthTex,
  };
}

function extractFrustumPlanes(vp: mat4, out: Float32Array): void {
  out[0] = vp[3] + vp[0];
  out[1] = vp[7] + vp[4];
  out[2] = vp[11] + vp[8];
  out[3] = vp[15] + vp[12];
  out[4] = vp[3] - vp[0];
  out[5] = vp[7] - vp[4];
  out[6] = vp[11] - vp[8];
  out[7] = vp[15] - vp[12];
  out[8] = vp[3] + vp[1];
  out[9] = vp[7] + vp[5];
  out[10] = vp[11] + vp[9];
  out[11] = vp[15] + vp[13];
  out[12] = vp[3] - vp[1];
  out[13] = vp[7] - vp[5];
  out[14] = vp[11] - vp[9];
  out[15] = vp[15] - vp[13];
  out[16] = vp[3] + vp[2];
  out[17] = vp[7] + vp[6];
  out[18] = vp[11] + vp[10];
  out[19] = vp[15] + vp[14];
  out[20] = vp[3] - vp[2];
  out[21] = vp[7] - vp[6];
  out[22] = vp[11] - vp[10];
  out[23] = vp[15] - vp[14];
}

function isBoxInFrustum(planes: Float32Array, b: WebGL2ChunkBucket): boolean {
  for (let i = 0; i < 24; i += 4) {
    const a = planes[i];
    const c = planes[i + 1];
    const d = planes[i + 2];
    const px = a >= 0 ? b.maxX : b.minX;
    const py = c >= 0 ? b.maxY : b.minY;
    const pz = d >= 0 ? b.maxZ : b.minZ;
    if (a * px + c * py + d * pz + planes[i + 3] < 0) return false;
  }
  return true;
}

export class WebGL2VoxelRenderer {
  private readonly gl: WebGL2RenderingContext;
  private readonly resources: Resources;
  private readonly atlasTexture: WebGLTexture | null;
  private readonly dummyShadowTex: WebGLTexture | null;
  private readonly quadVao: WebGLVertexArrayObject | null;
  private readonly quadVbo: WebGLBuffer | null;

  private readonly shadowProg: WebGLProgram | null;
  private readonly skyProg: WebGLProgram | null;
  private readonly voxelProg: WebGLProgram | null;
  private readonly flatProg: WebGLProgram | null;
  private readonly ssaoProg: WebGLProgram | null;
  private readonly ssaoBlurProg: WebGLProgram | null;
  private readonly brightProg: WebGLProgram | null;
  private readonly blurProg: WebGLProgram | null;
  private readonly compositeProg: WebGLProgram | null;

  private readonly supportsFloatHdr: boolean;
  private readonly maxMsaaSamples: number;
  private readonly entityRenderer: WebGL2EntityAndLineRenderer;

  private readonly chunkMap = new Map<
    number,
    { opaque?: WebGL2ChunkBucket; transparent?: WebGL2ChunkBucket }
  >();
  private opaqueBuckets: WebGL2ChunkBucket[] = [];
  private transparentBuckets: WebGL2ChunkBucket[] = [];
  private flatListsDirty = true;
  private mesherCtx: GreedyMesherContext | null = null;
  private activeSampler: VoxelLightingSampler | null = null;
  private currentVolumeSize: Vec3 | null = null;

  private simEntities: ReadonlyArray<SimEntity> = [];
  private simParticles: ReadonlyArray<SimParticle> = [];
  private simFrameAlpha = 1.0;
  private lastCsm1UpdateMs = 0;

  private nativeOverlay: {
    showGrid: boolean;
    highlightPos: Vec3 | null;
    hoverPos: Vec3 | null;
    selectedEntityBox: { min: Vec3; max: Vec3 } | null;
  } = { showGrid: false, highlightPos: null, hoverPos: null, selectedEntityBox: null };

  private activeMeshJob: StreamingMeshJob | null = null;
  private totalQuads = 0;
  private lastStats: GreedyMeshStats = {
    totalQuads: 0,
    greedyMergedFaces: 0,
    individualQuads: 0,
    chunks: 0,
  };

  private shadowCsm0: ShadowTarget2 | null = null;
  private shadowCsm1: ShadowTarget2 | null = null;
  private shadowRes = 0;
  private sceneTargets: SceneTargets2 | null = null;
  private ssaoRtA: ColorTarget2 | null = null;
  private ssaoRtB: ColorTarget2 | null = null;
  private bloomRtA: ColorTarget2 | null = null;
  private bloomRtB: ColorTarget2 | null = null;

  private shadowDirty1 = true;
  private shadowDirty0 = true;
  private lastCsm0Focus: [number, number, number] = [0, 0, 0];
  private lightVP0 = mat4.create();
  private lightVP1 = mat4.create();
  private frustumPlanes = new Float32Array(24);
  private vpScratch = mat4.create();

  private boundsMin: Vec3 = [0, 0, 0];
  private boundsMax: Vec3 = [16, 16, 16];
  private viewportW = 1;
  private viewportH = 1;
  private pixelSize = 0;
  private hasWater = false;

  readonly isAvailable: boolean;
  readonly engineLabel: string;

  constructor(gl: WebGL2RenderingContext, resources: Resources) {
    this.gl = gl;
    this.resources = resources;
    this.pixelSize = resources.getPixelSize?.() ?? 0;

    // Probe HDR half-float FBO + linear filtering + hardware MSAA
    const hasFloatBuf = Boolean(gl.getExtension('EXT_color_buffer_float'));
    this.supportsFloatHdr = hasFloatBuf;
    const rawMaxSamples = (gl.getParameter(gl.MAX_SAMPLES) as number) || 0;
    this.maxMsaaSamples = rawMaxSamples >= 4 ? 4 : rawMaxSamples >= 2 ? 2 : 0;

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

    // 1x1 depth-compare texture bound when shadows are off (strict WebGL2 sampler2DShadow compliance)
    const dummyShadowTex = gl.createTexture();
    if (dummyShadowTex) {
      gl.bindTexture(gl.TEXTURE_2D, dummyShadowTex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.DEPTH_COMPONENT24,
        1,
        1,
        0,
        gl.DEPTH_COMPONENT,
        gl.UNSIGNED_INT,
        null
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    }
    this.dummyShadowTex = dummyShadowTex;

    const quadVao = gl.createVertexArray();
    const quadVbo = gl.createBuffer();
    if (quadVao && quadVbo) {
      gl.bindVertexArray(quadVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
        gl.STATIC_DRAW
      );
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
    }
    this.quadVao = quadVao;
    this.quadVbo = quadVbo;

    this.shadowProg = compileWebGL2Program(gl, SHADOW2_VS, SHADOW2_FS, 'shadow2');
    this.skyProg = compileWebGL2Program(gl, SKY2_VS, SKY2_FS, 'sky2');
    this.voxelProg = compileWebGL2Program(gl, VOXEL2_VS, VOXEL2_FS, 'voxel2');
    this.flatProg = compileWebGL2Program(gl, FLAT2_VS, FLAT2_FS, 'flat2');
    this.ssaoProg = compileWebGL2Program(gl, POST2_VS, SSAO2_FS, 'ssao2');
    this.ssaoBlurProg = compileWebGL2Program(gl, POST2_VS, SSAO_BLUR2_FS, 'ssaoBlur2');
    this.brightProg = compileWebGL2Program(gl, POST2_VS, BLOOM_BRIGHT2_FS, 'bright2');
    this.blurProg = compileWebGL2Program(gl, POST2_VS, BLUR2_FS, 'blur2');
    this.compositeProg = compileWebGL2Program(gl, POST2_VS, COMPOSITE2_FS, 'composite2');

    this.isAvailable = Boolean(
      this.atlasTexture &&
        this.quadVao &&
        this.skyProg &&
        this.voxelProg &&
        this.flatProg &&
        this.compositeProg
    );

    this.entityRenderer = new WebGL2EntityAndLineRenderer(
      gl,
      resources as ExtendedResources,
      this.atlasTexture
    );

    const caps = ['WebGL 2', 'Greedy'];
    if (this.maxMsaaSamples >= 2) caps.push(`${this.maxMsaaSamples}x MSAA`);
    if (this.supportsFloatHdr) caps.push('HDR16F');
    caps.push('CSM', 'SSAO');
    this.engineLabel = caps.join(' · ');
  }

  setViewport(width: number, height: number): void {
    this.viewportW = Math.max(1, width);
    this.viewportH = Math.max(1, height);
  }

  getGreedyStats(): GreedyMeshStats {
    return this.lastStats;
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
    this.mesherCtx = null;
    this.currentVolumeSize = [...volume.size];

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
      this.boundsMin = [
        maybeBounds.min[0],
        Math.max(minY, maybeBounds.min[1]),
        maybeBounds.min[2],
      ];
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
    this.activeSampler = sampler;

    this.activeMeshJob = startWebGL2GreedyMesh({
      gl: this.gl,
      volume,
      resources: this.resources,
      sampler,
      minY,
      maxY,
      visibleBox,
      onContextReady: (ctx) => {
        this.mesherCtx = ctx;
      },
      onBucketsBatch: (newBuckets, hasWater, isFinal, stats) => {
        for (let i = 0; i < newBuckets.length; i++) {
          this.insertChunkBucket(newBuckets[i]);
        }
        this.lastStats = stats;
        if (hasWater) this.hasWater = true;
        if (isFinal) {
          this.activeMeshJob = null;
          this.shadowDirty0 = true;
          this.shadowDirty1 = true;
        }
        onChunkReady?.();
      },
      onProgress,
    });
  }

  private insertChunkBucket(b: WebGL2ChunkBucket): void {
    let slot = this.chunkMap.get(b.chunkKey);
    if (!slot) {
      slot = {};
      this.chunkMap.set(b.chunkKey, slot);
    }
    if (b.transparent) {
      if (slot.transparent) {
        this.totalQuads -= slot.transparent.quadCount;
        disposeWebGL2ChunkBucket(this.gl, slot.transparent);
      }
      slot.transparent = b;
    } else {
      if (slot.opaque) {
        this.totalQuads -= slot.opaque.quadCount;
        disposeWebGL2ChunkBucket(this.gl, slot.opaque);
      }
      slot.opaque = b;
    }
    this.totalQuads += b.quadCount;
    this.flatListsDirty = true;
  }

  private syncFlatBucketLists(): void {
    if (!this.flatListsDirty) return;
    this.opaqueBuckets = [];
    this.transparentBuckets = [];
    for (const slot of this.chunkMap.values()) {
      if (slot.opaque) this.opaqueBuckets.push(slot.opaque);
      if (slot.transparent) this.transparentBuckets.push(slot.transparent);
    }
    this.flatListsDirty = false;
  }

  /**
   * Sub-millisecond live simulation voxel update: patches lighting if needed and
   * remeshes ONLY the 1..8 dirty 16x16x16 chunks (+ boundary neighbors)!
   */
  updateDirtyVoxels(
    dirtyVoxels: ReadonlyArray<Vec3>,
    opts?: { geometryChanged?: boolean; lightChanged?: boolean }
  ): void {
    if (!this.mesherCtx || !this.currentVolumeSize || dirtyVoxels.length === 0) return;
    const [sx, sy, sz] = this.currentVolumeSize;
    const maxCx = (sx - 1) >> 4;
    const maxCy = (sy - 1) >> 4;
    const maxCz = (sz - 1) >> 4;

    const dirtyChunks = new Set<number>();
    const addChunk = (cx: number, cy: number, cz: number) => {
      if (cx < 0 || cx > maxCx || cy < 0 || cy > maxCy || cz < 0 || cz > maxCz) return;
      dirtyChunks.add(packChunkKey(cx, cy, cz));
    };

    for (let i = 0; i < dirtyVoxels.length; i++) {
      const [x, y, z] = dirtyVoxels[i];
      const cx = x >> 4;
      const cy = y >> 4;
      const cz = z >> 4;
      addChunk(cx, cy, cz);
      const lx = x & 15;
      const ly = y & 15;
      const lz = z & 15;
      if (lx === 0) addChunk(cx - 1, cy, cz);
      if (lx === 15) addChunk(cx + 1, cy, cz);
      if (ly === 0) addChunk(cx, cy - 1, cz);
      if (ly === 15) addChunk(cx, cy + 1, cz);
      if (lz === 0) addChunk(cx, cy, cz - 1);
      if (lz === 15) addChunk(cx, cy, cz + 1);
    }

    if (opts?.lightChanged && this.activeSampler?.patchVoxels) {
      const litChunks = this.activeSampler.patchVoxels(dirtyVoxels);
      for (const ck of litChunks) dirtyChunks.add(ck);
    }

    for (const ck of dirtyChunks) {
      const [cx, cy, cz] = unpackChunkKey(ck);
      const prev = this.chunkMap.get(ck);
      if (prev) {
        if (prev.opaque) {
          this.totalQuads -= prev.opaque.quadCount;
          disposeWebGL2ChunkBucket(this.gl, prev.opaque);
        }
        if (prev.transparent) {
          this.totalQuads -= prev.transparent.quadCount;
          disposeWebGL2ChunkBucket(this.gl, prev.transparent);
        }
        this.chunkMap.delete(ck);
        this.flatListsDirty = true;
      }
      const rebuilt = this.mesherCtx.remeshSingleChunk(cx, cy, cz);
      for (let i = 0; i < rebuilt.length; i++) {
        this.insertChunkBucket(rebuilt[i]);
      }
    }

    if (this.mesherCtx.foundWater) this.hasWater = true;

    // Smart shadow invalidation: NEVER waste shadow passes on wire power / redstone state changes!
    if (opts?.geometryChanged) {
      this.shadowDirty0 = true;
      const now = performance.now();
      if (now - this.lastCsm1UpdateMs > 240) {
        this.shadowDirty1 = true;
        this.lastCsm1UpdateMs = now;
      }
    }
  }

  setSimulationRenderState(
    entities: ReadonlyArray<SimEntity>,
    particles: ReadonlyArray<SimParticle>,
    frameAlpha: number
  ): void {
    this.simEntities = entities;
    this.simParticles = particles;
    this.simFrameAlpha = frameAlpha;
  }

  setNativeOverlayState(
    showGrid: boolean,
    highlightPos: Vec3 | null,
    hoverPos: Vec3 | null,
    selectedEntityBox: { min: Vec3; max: Vec3 } | null
  ): void {
    this.nativeOverlay = { showGrid, highlightPos, hoverPos, selectedEntityBox };
  }

  markShadowDirty(): void {
    this.shadowDirty0 = true;
    this.shadowDirty1 = true;
  }

  needsContinuousAnimation(settings: ShaderSettings): boolean {
    if (this.simEntities.length > 0 || this.simParticles.length > 0) return true;
    const preset = SHADER_PRESETS[settings.preset];
    if (preset.isFlat) return false;
    return (
      (settings.clouds && preset.cloudOpacity > 0.01) ||
      preset.starStrength > 0.01 ||
      (settings.waterEffects && this.hasWater)
    );
  }

  getIdleAnimationIntervalMs(): number {
    if (this.simEntities.length > 0 || this.simParticles.length > 0) return 16;
    if (this.totalQuads > 180_000) return 120;
    if (this.totalQuads > 60_000) return 65;
    return 33;
  }

  private clearBuckets(): void {
    const gl = this.gl;
    for (const slot of this.chunkMap.values()) {
      if (slot.opaque) disposeWebGL2ChunkBucket(gl, slot.opaque);
      if (slot.transparent) disposeWebGL2ChunkBucket(gl, slot.transparent);
    }
    this.chunkMap.clear();
    this.opaqueBuckets = [];
    this.transparentBuckets = [];
    this.flatListsDirty = false;
    this.totalQuads = 0;
    this.hasWater = false;
  }

  private disposeShadow(t: ShadowTarget2 | null): void {
    if (!t) return;
    this.gl.deleteFramebuffer(t.fbo);
    this.gl.deleteTexture(t.depthTex);
  }

  private disposeColor(t: ColorTarget2 | null): void {
    if (!t) return;
    this.gl.deleteFramebuffer(t.fbo);
    this.gl.deleteTexture(t.tex);
  }

  private disposeSceneTargets(): void {
    const t = this.sceneTargets;
    if (!t) return;
    const gl = this.gl;
    if (t.msaaFbo) gl.deleteFramebuffer(t.msaaFbo);
    if (t.msaaColorRb) gl.deleteRenderbuffer(t.msaaColorRb);
    if (t.msaaDepthRb) gl.deleteRenderbuffer(t.msaaDepthRb);
    gl.deleteFramebuffer(t.resolveFbo);
    gl.deleteTexture(t.colorTex);
    gl.deleteTexture(t.depthTex);
    this.sceneTargets = null;
  }

  private ensureShadowTargets(quality: ShaderSettings['shadowQuality']): void {
    const desired = quality === 'crisp' ? 2048 : quality === 'soft' ? 1024 : 0;
    if (desired === this.shadowRes) return;
    this.disposeShadow(this.shadowCsm0);
    this.disposeShadow(this.shadowCsm1);
    this.shadowCsm0 = null;
    this.shadowCsm1 = null;
    this.shadowRes = desired;
    if (desired > 0 && this.shadowProg) {
      this.shadowCsm1 = createShadowTarget2(this.gl, desired);
      this.shadowCsm0 = createShadowTarget2(this.gl, Math.min(desired, 1536));
      if (!this.shadowCsm1) {
        this.disposeShadow(this.shadowCsm0);
        this.shadowCsm0 = null;
        this.shadowRes = 0;
      }
    }
    this.shadowDirty0 = true;
    this.shadowDirty1 = true;
  }

  private ensurePostTargets(): boolean {
    const gl = this.gl;
    const w = this.viewportW;
    const h = this.viewportH;
    const hw = Math.max(1, Math.floor(w * 0.5));
    const hh = Math.max(1, Math.floor(h * 0.5));

    if (!this.sceneTargets || this.sceneTargets.width !== w || this.sceneTargets.height !== h) {
      this.disposeSceneTargets();
      this.sceneTargets =
        (this.supportsFloatHdr
          ? createSceneTargets2(gl, w, h, true, this.maxMsaaSamples)
          : null) ??
        createSceneTargets2(gl, w, h, false, this.maxMsaaSamples) ??
        createSceneTargets2(gl, w, h, false, 0);
    }
    if (!this.sceneTargets) return false;

    const isFloat = this.sceneTargets.isFloatHdr;
    const cInternal = isFloat ? gl.RGBA16F : gl.RGBA8;
    const cType = isFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;

    if (!this.bloomRtA || this.bloomRtA.width !== hw || this.bloomRtA.height !== hh) {
      this.disposeColor(this.bloomRtA);
      this.disposeColor(this.bloomRtB);
      this.disposeColor(this.ssaoRtA);
      this.disposeColor(this.ssaoRtB);
      this.bloomRtA = createColorTarget2(gl, hw, hh, cInternal, gl.RGBA, cType);
      this.bloomRtB = createColorTarget2(gl, hw, hh, cInternal, gl.RGBA, cType);
      this.ssaoRtA = createColorTarget2(gl, hw, hh, gl.R8, gl.RED, gl.UNSIGNED_BYTE);
      this.ssaoRtB = createColorTarget2(gl, hw, hh, gl.R8, gl.RED, gl.UNSIGNED_BYTE);
    }

    return Boolean(this.bloomRtA && this.bloomRtB);
  }

  private computeLightMatrix(
    out: mat4,
    cx: number,
    cy: number,
    cz: number,
    radius: number,
    sunDir: [number, number, number],
    shadowMapSize = 1024
  ): void {
    const eye = vec3.fromValues(
      cx + sunDir[0] * radius * 2.3,
      cy + sunDir[1] * radius * 2.3,
      cz + sunDir[2] * radius * 2.3
    );
    const up = Math.abs(sunDir[1]) > 0.96 ? vec3.fromValues(0, 0, 1) : vec3.fromValues(0, 1, 0);
    const lv = mat4.lookAt(mat4.create(), eye, [cx, cy, cz], up);
    const lp = mat4.ortho(mat4.create(), -radius, radius, -radius, radius, 0.5, radius * 5.0);
    mat4.multiply(out, lp, lv);

    // Light-space texel snapping eliminates shadow shimmering during Walk/Fly movement!
    const origin = vec4.transformMat4(vec4.create(), [0, 0, 0, 1], out);
    const halfSize = Math.max(1, shadowMapSize) * 0.5;
    const sx = origin[0] * halfSize;
    const sy = origin[1] * halfSize;
    const snapX = (Math.round(sx) - sx) / halfSize;
    const snapY = (Math.round(sy) - sy) / halfSize;
    out[12] += snapX;
    out[13] += snapY;
  }

  private renderShadowCascade(
    target: ShadowTarget2,
    lightVP: mat4,
    cullBox?: { minX: number; minY: number; minZ: number; maxX: number; maxY: number; maxZ: number }
  ): void {
    if (!this.shadowProg || !this.atlasTexture) return;
    const gl = this.gl;

    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    gl.viewport(0, 0, target.size, target.size);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);

    gl.useProgram(this.shadowProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.shadowProg, 'mLightVP'), false, lightVP);
    gl.uniform1f(gl.getUniformLocation(this.shadowProg, 'uPixelSize'), this.pixelSize);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTexture);
    gl.uniform1i(gl.getUniformLocation(this.shadowProg, 'uAtlas'), 0);

    for (let i = 0; i < this.opaqueBuckets.length; i++) {
      const b = this.opaqueBuckets[i];
      if (b.quadCount === 0) continue;
      if (
        cullBox &&
        (b.maxX < cullBox.minX ||
          b.minX > cullBox.maxX ||
          b.maxY < cullBox.minY ||
          b.minY > cullBox.maxY ||
          b.maxZ < cullBox.minZ ||
          b.minZ > cullBox.maxZ)
      ) {
        continue;
      }
      gl.bindVertexArray(b.vao);
      gl.drawElements(gl.TRIANGLES, b.quadCount * 6, gl.UNSIGNED_INT, 0);
    }
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  private renderSky(
    viewMatrix: mat4,
    projMatrix: mat4,
    sunDir: [number, number, number],
    settings: ShaderSettings,
    timeSec: number,
    hdrScale: number
  ): void {
    if (!this.skyProg || !this.quadVao) return;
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

    gl.bindVertexArray(this.quadVao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);

    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
  }

  private renderFlat(
    viewMatrix: mat4,
    projMatrix: mat4,
    cameraPos: [number, number, number],
    timeSec: number,
    drawOverlay?: () => void
  ): void {
    if (!this.flatProg || !this.atlasTexture) return;
    const gl = this.gl;
    this.syncFlatBucketLists();

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.viewportW, this.viewportH);
    gl.clearColor(0.055, 0.075, 0.115, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);

    mat4.multiply(this.vpScratch, projMatrix, viewMatrix);
    extractFrustumPlanes(this.vpScratch, this.frustumPlanes);

    gl.useProgram(this.flatProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.flatProg, 'mView'), false, viewMatrix);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.flatProg, 'mProj'), false, projMatrix);
    gl.uniform1f(gl.getUniformLocation(this.flatProg, 'uPixelSize'), this.pixelSize);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTexture);
    gl.uniform1i(gl.getUniformLocation(this.flatProg, 'uAtlas'), 0);

    for (let i = 0; i < this.opaqueBuckets.length; i++) {
      const b = this.opaqueBuckets[i];
      if (b.quadCount === 0 || !isBoxInFrustum(this.frustumPlanes, b)) continue;
      gl.bindVertexArray(b.vao);
      gl.drawElements(gl.TRIANGLES, b.quadCount * 6, gl.UNSIGNED_INT, 0);
    }
    gl.bindVertexArray(null);

    const flatEntUniforms: EntityDrawUniforms = {
      viewMatrix,
      projMatrix,
      cameraPos,
      sunDir: [0.4, 0.8, 0.3],
      sunColor: [1, 1, 1],
      sunIntensity: 1,
      ambientSky: [1, 1, 1],
      ambientGround: [0.8, 0.8, 0.8],
      ambientIntensity: 1,
      blockLightBoost: 1,
      fogColor: [0, 0, 0],
      fogStart: 1000,
      fogEnd: 2000,
      fogEnabled: false,
      isFlat: true,
      hdrScale: 1,
      timeSec,
    };

    const hasDyn = this.simEntities.length > 0 || this.simParticles.length > 0;
    if (hasDyn) {
      this.entityRenderer.prepareEntities(
        this.simEntities,
        this.simParticles,
        this.activeSampler,
        viewMatrix,
        timeSec,
        this.simFrameAlpha
      );
      this.entityRenderer.drawOpaqueEntities(flatEntUniforms);
    }

    gl.useProgram(this.flatProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTexture);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    const visTrans = this.getSortedVisibleTransparentBuckets(cameraPos);
    for (let i = 0; i < visTrans.length; i++) {
      gl.bindVertexArray(visTrans[i].vao);
      gl.drawElements(gl.TRIANGLES, visTrans[i].quadCount * 6, gl.UNSIGNED_INT, 0);
    }
    gl.bindVertexArray(null);
    gl.depthMask(true);
    gl.enable(gl.CULL_FACE);

    if (hasDyn) {
      this.entityRenderer.drawTransparentParticles(flatEntUniforms);
    }

    this.entityRenderer.drawNativeOverlays(
      viewMatrix,
      projMatrix,
      this.currentVolumeSize,
      this.nativeOverlay.showGrid,
      this.nativeOverlay.highlightPos,
      this.nativeOverlay.hoverPos,
      this.nativeOverlay.selectedEntityBox
    );
    drawOverlay?.();
  }

  private getSortedVisibleTransparentBuckets(cameraPos: [number, number, number]): WebGL2ChunkBucket[] {
    const out: WebGL2ChunkBucket[] = [];
    for (let i = 0; i < this.transparentBuckets.length; i++) {
      const b = this.transparentBuckets[i];
      if (b.quadCount === 0 || !isBoxInFrustum(this.frustumPlanes, b)) continue;
      out.push(b);
    }
    if (out.length > 1) {
      const [cx, cy, cz] = cameraPos;
      out.sort((a, b) => {
        const ax = (a.minX + a.maxX) * 0.5 - cx;
        const ay = (a.minY + a.maxY) * 0.5 - cy;
        const az = (a.minZ + a.maxZ) * 0.5 - cz;
        const bx = (b.minX + b.maxX) * 0.5 - cx;
        const by = (b.minY + b.maxY) * 0.5 - cy;
        const bz = (b.minZ + b.maxZ) * 0.5 - cz;
        return bx * bx + by * by + bz * bz - (ax * ax + ay * ay + az * az);
      });
    }
    return out;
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
    this.syncFlatBucketLists();
    const preset = SHADER_PRESETS[settings.preset];
    if (preset.isFlat) {
      this.renderFlat(viewMatrix, projMatrix, cameraPos, timeSec, drawOverlay);
      return true;
    }

    const gl = this.gl;
    const sunDir = computeSunDirection(
      preset,
      settings.sunAzimuthOffset,
      settings.sunElevationOffset
    );

    // 1. Update 2-Cascade Shadow Maps (Cascade 1 = whole build; Cascade 0 = tight 34-block near cascade!)
    this.ensureShadowTargets(settings.shadowQuality);
    const fullCx = (this.boundsMin[0] + this.boundsMax[0]) * 0.5;
    const fullCy = (this.boundsMin[1] + this.boundsMax[1]) * 0.5;
    const fullCz = (this.boundsMin[2] + this.boundsMax[2]) * 0.5;
    const fullSpan = Math.max(
      16,
      this.boundsMax[0] - this.boundsMin[0],
      this.boundsMax[1] - this.boundsMin[1],
      this.boundsMax[2] - this.boundsMin[2]
    );
    const fullRadius = Math.max(
      6,
      Math.hypot(
        this.boundsMax[0] - this.boundsMin[0],
        this.boundsMax[1] - this.boundsMin[1],
        this.boundsMax[2] - this.boundsMin[2]
      ) * 0.56
    );
    const useNearCascade = Boolean(this.shadowCsm0 && fullRadius > 42);

    if (!this.activeMeshJob && this.shadowCsm1 && this.shadowDirty1) {
      this.computeLightMatrix(this.lightVP1, fullCx, fullCy, fullCz, fullRadius, sunDir, this.shadowCsm1.size);
      this.renderShadowCascade(this.shadowCsm1, this.lightVP1);
      this.shadowDirty1 = false;
    } else if (!this.shadowCsm1 && this.shadowDirty1) {
      this.computeLightMatrix(this.lightVP1, fullCx, fullCy, fullCz, fullRadius, sunDir, 1024);
      this.shadowDirty1 = false;
    }

    if (!this.activeMeshJob && useNearCascade && this.shadowCsm0) {
      const fx = Math.max(this.boundsMin[0], Math.min(this.boundsMax[0], cameraPos[0]));
      const fy = Math.max(this.boundsMin[1], Math.min(this.boundsMax[1], cameraPos[1]));
      const fz = Math.max(this.boundsMin[2], Math.min(this.boundsMax[2], cameraPos[2]));
      const moved = Math.hypot(
        fx - this.lastCsm0Focus[0],
        fy - this.lastCsm0Focus[1],
        fz - this.lastCsm0Focus[2]
      );
      if (this.shadowDirty0 || moved > 7) {
        const nearR = 34;
        this.lastCsm0Focus = [fx, fy, fz];
        this.computeLightMatrix(this.lightVP0, fx, fy, fz, nearR, sunDir, this.shadowCsm0.size);
        this.renderShadowCascade(this.shadowCsm0, this.lightVP0, {
          minX: fx - nearR * 1.4,
          minY: fy - nearR * 1.4,
          minZ: fz - nearR * 1.4,
          maxX: fx + nearR * 1.4,
          maxY: fy + nearR * 1.4,
          maxZ: fz + nearR * 1.4,
        });
        this.shadowDirty0 = false;
      }
    }

    // 2. Bind 4x MSAA HDR FBO (or resolve FBO directly)
    const usePost = this.ensurePostTargets() && Boolean(this.sceneTargets && this.compositeProg);
    const isFloatHdr = Boolean(usePost && this.sceneTargets?.isFloatHdr);
    const hdrScale = usePost ? (isFloatHdr ? 1.0 : 0.4) : 1.0;
    const invHdrScale = 1.0 / hdrScale;

    if (usePost && this.sceneTargets) {
      const renderFbo = this.sceneTargets.msaaFbo ?? this.sceneTargets.resolveFbo;
      gl.bindFramebuffer(gl.FRAMEBUFFER, renderFbo);
      gl.viewport(0, 0, this.sceneTargets.width, this.sceneTargets.height);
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

    // 3. Sky Dome + Sun/Moon + Drifting Clouds
    this.renderSky(viewMatrix, projMatrix, sunDir, settings, timeSec, hdrScale);

    // 4. Frustum-Culled Greedy Shaded Voxels (1 VAO bind per visible chunk!)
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
    gl.uniformMatrix4fv(gl.getUniformLocation(this.voxelProg, 'mLightVP0'), false, this.lightVP0);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.voxelProg, 'mLightVP1'), false, this.lightVP1);
    gl.uniform1f(gl.getUniformLocation(this.voxelProg, 'uPixelSize'), this.pixelSize);
    gl.uniform1f(
      gl.getUniformLocation(this.voxelProg, 'uShadowTexel0'),
      this.shadowCsm0 ? 1 / this.shadowCsm0.size : 0
    );
    gl.uniform1f(
      gl.getUniformLocation(this.voxelProg, 'uShadowTexel1'),
      this.shadowCsm1 ? 1 / this.shadowCsm1.size : 0
    );
    gl.uniform1f(
      gl.getUniformLocation(this.voxelProg, 'uShadowsEnabled'),
      !this.activeMeshJob && this.shadowCsm1 && settings.shadowQuality !== 'off' ? 1 : 0
    );
    gl.uniform1f(gl.getUniformLocation(this.voxelProg, 'uShadowStrength'), preset.shadowStrength);
    gl.uniform1f(gl.getUniformLocation(this.voxelProg, 'uHasCsm0'), useNearCascade ? 1 : 0);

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

    const fogTightness = Math.max(0.35, Math.min(1.6, preset.fogDensity / 0.0042));
    gl.uniform3fv(gl.getUniformLocation(this.voxelProg, 'uFogColor'), preset.fogColor);
    gl.uniform1f(gl.getUniformLocation(this.voxelProg, 'uFogStart'), fullSpan * (2.2 / fogTightness));
    gl.uniform1f(gl.getUniformLocation(this.voxelProg, 'uFogEnd'), fullSpan * (6.2 / fogTightness));
    gl.uniform1f(gl.getUniformLocation(this.voxelProg, 'uFogEnabled'), settings.fog ? 1 : 0);
    gl.uniform1f(gl.getUniformLocation(this.voxelProg, 'uBlockLightBoost'), preset.blockLightBoost);
    gl.uniform1f(gl.getUniformLocation(this.voxelProg, 'uEmissiveBoost'), preset.emissiveBoost);
    gl.uniform1f(
      gl.getUniformLocation(this.voxelProg, 'uWaterEffects'),
      settings.waterEffects ? 1 : 0
    );
    gl.uniform1f(gl.getUniformLocation(this.voxelProg, 'uPbrDetail'), settings.pbrDetail ? 1 : 0);
    gl.uniform3fv(gl.getUniformLocation(this.voxelProg, 'uWaterTint'), preset.waterTint);
    gl.uniform1f(gl.getUniformLocation(this.voxelProg, 'uTime'), timeSec);
    gl.uniform1f(gl.getUniformLocation(this.voxelProg, 'uHdrScale'), hdrScale);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTexture);
    gl.uniform1i(gl.getUniformLocation(this.voxelProg, 'uAtlas'), 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(
      gl.TEXTURE_2D,
      this.shadowCsm0
        ? this.shadowCsm0.depthTex
        : this.shadowCsm1?.depthTex ?? this.dummyShadowTex
    );
    gl.uniform1i(gl.getUniformLocation(this.voxelProg, 'uShadowMap0'), 1);

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(
      gl.TEXTURE_2D,
      this.shadowCsm1 ? this.shadowCsm1.depthTex : this.dummyShadowTex
    );
    gl.uniform1i(gl.getUniformLocation(this.voxelProg, 'uShadowMap1'), 2);

    // 4a. Draw OPAQUE voxels (BLEND disabled, depthMask true)
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    for (let i = 0; i < this.opaqueBuckets.length; i++) {
      const b = this.opaqueBuckets[i];
      if (b.quadCount === 0 || !isBoxInFrustum(this.frustumPlanes, b)) continue;
      gl.bindVertexArray(b.vao);
      gl.drawElements(gl.TRIANGLES, b.quadCount * 6, gl.UNSIGNED_INT, 0);
    }
    gl.bindVertexArray(null);

    // 4b. Draw OPAQUE 3D Entities (mobs, minecarts, moving pistons, dropped items) BEFORE glass & water!
    const hasDyn = this.simEntities.length > 0 || this.simParticles.length > 0;
    const entUniforms: EntityDrawUniforms = {
      viewMatrix,
      projMatrix,
      cameraPos,
      sunDir,
      sunColor: preset.sunColor,
      sunIntensity: preset.sunIntensity,
      ambientSky: preset.ambientSky,
      ambientGround: preset.ambientGround,
      ambientIntensity: preset.ambientIntensity,
      blockLightBoost: preset.blockLightBoost,
      fogColor: preset.fogColor,
      fogStart: fullSpan * (2.2 / fogTightness),
      fogEnd: fullSpan * (6.2 / fogTightness),
      fogEnabled: settings.fog,
      isFlat: false,
      hdrScale,
      timeSec,
    };
    if (hasDyn) {
      this.entityRenderer.prepareEntities(
        this.simEntities,
        this.simParticles,
        this.activeSampler,
        viewMatrix,
        timeSec,
        this.simFrameAlpha
      );
      this.entityRenderer.drawOpaqueEntities(entUniforms);
    }

    // 4c. Draw Back-to-Front Sorted TRANSPARENT voxels (water, stained glass, bubble columns) with depthMask(false)!
    const visTrans = this.getSortedVisibleTransparentBuckets(cameraPos);
    if (visTrans.length > 0) {
      gl.useProgram(this.voxelProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.atlasTexture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(
        gl.TEXTURE_2D,
        this.shadowCsm0
          ? this.shadowCsm0.depthTex
          : this.shadowCsm1?.depthTex ?? this.dummyShadowTex
      );
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(
        gl.TEXTURE_2D,
        this.shadowCsm1 ? this.shadowCsm1.depthTex : this.dummyShadowTex
      );
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.disable(gl.CULL_FACE);
      for (let i = 0; i < visTrans.length; i++) {
        gl.bindVertexArray(visTrans[i].vao);
        gl.drawElements(gl.TRIANGLES, visTrans[i].quadCount * 6, gl.UNSIGNED_INT, 0);
      }
      gl.bindVertexArray(null);
      gl.depthMask(true);
      gl.enable(gl.CULL_FACE);
    }

    // 4d. Draw Transparent 3D Particles (redstone sparkles, bubble rings, fire embers, smoke puffs!)
    if (hasDyn) {
      this.entityRenderer.drawTransparentParticles(entUniforms);
    }

    // 4e. Native depth-matched wireframe grid + selection box
    this.entityRenderer.drawNativeOverlays(
      viewMatrix,
      projMatrix,
      this.currentVolumeSize,
      this.nativeOverlay.showGrid,
      this.nativeOverlay.highlightPos,
      this.nativeOverlay.hoverPos,
      this.nativeOverlay.selectedEntityBox
    );
    gl.activeTexture(gl.TEXTURE0);

    if (drawOverlay) {
      drawOverlay();
    }

    // 5. Resolve 4x MSAA -> Color & Depth Textures, then run SSAO + Emissive Bloom + Sun Shafts + ACES!
    if (usePost && this.sceneTargets && this.bloomRtA && this.bloomRtB && this.quadVao) {
      const st = this.sceneTargets;
      if (st.msaaFbo) {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, st.msaaFbo);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, st.resolveFbo);
        gl.blitFramebuffer(
          0,
          0,
          st.width,
          st.height,
          0,
          0,
          st.width,
          st.height,
          gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT,
          gl.NEAREST
        );
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
      }

      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE);

      // 5a. Half-Res Depth SSAO + Bilateral Edge-Preserving Blur
      const ssaoOn = Boolean(
        settings.ssao && this.ssaoProg && this.ssaoBlurProg && this.ssaoRtA && this.ssaoRtB
      );
      if (ssaoOn && this.ssaoProg && this.ssaoBlurProg && this.ssaoRtA && this.ssaoRtB) {
        const invProj = mat4.invert(mat4.create(), projMatrix) ?? mat4.create();
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.ssaoRtA.fbo);
        gl.viewport(0, 0, this.ssaoRtA.width, this.ssaoRtA.height);
        gl.useProgram(this.ssaoProg);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, st.depthTex);
        gl.uniform1i(gl.getUniformLocation(this.ssaoProg, 'uDepthTex'), 0);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.ssaoProg, 'mInvProj'), false, invProj);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.ssaoProg, 'mProj'), false, projMatrix);
        gl.uniform2f(
          gl.getUniformLocation(this.ssaoProg, 'uTexelSize'),
          1 / this.ssaoRtA.width,
          1 / this.ssaoRtA.height
        );
        gl.bindVertexArray(this.quadVao);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        // Separable bilateral blur (horizontal -> vertical) with linearized depth!
        gl.useProgram(this.ssaoBlurProg);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, st.depthTex);
        gl.uniform1i(gl.getUniformLocation(this.ssaoBlurProg, 'uDepthTex'), 1);
        gl.uniform1i(gl.getUniformLocation(this.ssaoBlurProg, 'uAoTex'), 0);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.ssaoBlurProg, 'mInvProj'), false, invProj);

        gl.bindFramebuffer(gl.FRAMEBUFFER, this.ssaoRtB.fbo);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.ssaoRtA.tex);
        gl.uniform2f(gl.getUniformLocation(this.ssaoBlurProg, 'uDir'), 1 / this.ssaoRtA.width, 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        gl.bindFramebuffer(gl.FRAMEBUFFER, this.ssaoRtA.fbo);
        gl.bindTexture(gl.TEXTURE_2D, this.ssaoRtB.tex);
        gl.uniform2f(gl.getUniformLocation(this.ssaoBlurProg, 'uDir'), 0, 1 / this.ssaoRtA.height);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      // 5b. Half-Res Emissive-Only Soft Bloom
      const bloomOn = Boolean(
        settings.bloom && preset.bloomStrength > 0.005 && this.brightProg && this.blurProg
      );
      if (bloomOn && this.brightProg && this.blurProg) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomRtA.fbo);
        gl.viewport(0, 0, this.bloomRtA.width, this.bloomRtA.height);
        gl.useProgram(this.brightProg);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, st.colorTex);
        gl.uniform1i(gl.getUniformLocation(this.brightProg, 'uScene'), 0);
        gl.uniform1f(gl.getUniformLocation(this.brightProg, 'uThreshold'), preset.bloomThreshold);
        gl.uniform1f(gl.getUniformLocation(this.brightProg, 'uInvHdrScale'), invHdrScale);
        gl.bindVertexArray(this.quadVao);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        gl.useProgram(this.blurProg);
        gl.uniform1i(gl.getUniformLocation(this.blurProg, 'uTex'), 0);
        for (let pass = 0; pass < 2; pass++) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomRtB.fbo);
          gl.bindTexture(gl.TEXTURE_2D, this.bloomRtA.tex);
          gl.uniform2f(gl.getUniformLocation(this.blurProg, 'uDir'), 1 / this.bloomRtA.width, 0);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

          gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomRtA.fbo);
          gl.bindTexture(gl.TEXTURE_2D, this.bloomRtB.tex);
          gl.uniform2f(gl.getUniformLocation(this.blurProg, 'uDir'), 0, 1 / this.bloomRtA.height);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      }

      // 5c. Compute projected sun screen position for subtle volumetric sun shafts
      const viewNoTrans = mat4.clone(viewMatrix);
      viewNoTrans[12] = 0;
      viewNoTrans[13] = 0;
      viewNoTrans[14] = 0;
      const sunView = vec4.transformMat4(vec4.create(), [sunDir[0], sunDir[1], sunDir[2], 0], viewNoTrans);
      const sunClip = vec4.transformMat4(
        vec4.create(),
        [sunView[0], sunView[1], sunView[2], 1],
        projMatrix
      );
      let sunScreenX = 0.5;
      let sunScreenY = 0.5;
      let sunVis = 0.0;
      if (sunView[2] < -0.1 && Math.abs(sunClip[3]) > 1e-4) {
        sunScreenX = (sunClip[0] / sunClip[3]) * 0.5 + 0.5;
        sunScreenY = (sunClip[1] / sunClip[3]) * 0.5 + 0.5;
        const fwdDot = Math.max(0, -sunView[2]);
        sunVis = Math.max(0, Math.min(1, (fwdDot - 0.25) * 1.4)) * (preset.starStrength > 0.5 ? 0.35 : 1.0);
      }

      // 5d. Final Composite (SSAO + Sun Shafts + Bloom + ACES Tone Map + Vignette + Gamma + Dither)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.viewportW, this.viewportH);
      gl.useProgram(this.compositeProg!);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, st.colorTex);
      gl.uniform1i(gl.getUniformLocation(this.compositeProg!, 'uScene'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.bloomRtA.tex);
      gl.uniform1i(gl.getUniformLocation(this.compositeProg!, 'uBloom'), 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.ssaoRtA ? this.ssaoRtA.tex : st.colorTex);
      gl.uniform1i(gl.getUniformLocation(this.compositeProg!, 'uSsao'), 2);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, st.depthTex);
      gl.uniform1i(gl.getUniformLocation(this.compositeProg!, 'uDepthTex'), 3);

      gl.uniform1f(gl.getUniformLocation(this.compositeProg!, 'uInvHdrScale'), invHdrScale);
      gl.uniform1f(gl.getUniformLocation(this.compositeProg!, 'uSsaoEnabled'), ssaoOn ? 1 : 0);
      gl.uniform1f(
        gl.getUniformLocation(this.compositeProg!, 'uBloomStrength'),
        bloomOn ? preset.bloomStrength : 0
      );
      gl.uniform1f(gl.getUniformLocation(this.compositeProg!, 'uExposure'), preset.exposure);
      gl.uniform1f(gl.getUniformLocation(this.compositeProg!, 'uSaturation'), preset.saturation);
      gl.uniform1f(gl.getUniformLocation(this.compositeProg!, 'uVignette'), preset.vignette);
      gl.uniform1f(
        gl.getUniformLocation(this.compositeProg!, 'uSunShaftsEnabled'),
        settings.sunShafts ? 1 : 0
      );
      gl.uniform2f(gl.getUniformLocation(this.compositeProg!, 'uSunScreenPos'), sunScreenX, sunScreenY);
      gl.uniform1f(gl.getUniformLocation(this.compositeProg!, 'uSunVisibility'), sunVis);
      gl.uniform3fv(gl.getUniformLocation(this.compositeProg!, 'uSunColor'), preset.sunColor);

      gl.bindVertexArray(this.quadVao);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindVertexArray(null);

      gl.activeTexture(gl.TEXTURE0);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.CULL_FACE);
    }

    return true;
  }

  dispose(): void {
    const gl = this.gl;
    this.activeMeshJob?.cancel();
    this.activeMeshJob = null;
    this.entityRenderer.dispose();
    this.clearBuckets();
    this.disposeShadow(this.shadowCsm0);
    this.disposeShadow(this.shadowCsm1);
    this.disposeSceneTargets();
    this.disposeColor(this.ssaoRtA);
    this.disposeColor(this.ssaoRtB);
    this.disposeColor(this.bloomRtA);
    this.disposeColor(this.bloomRtB);
    if (this.atlasTexture) gl.deleteTexture(this.atlasTexture);
    if (this.dummyShadowTex) gl.deleteTexture(this.dummyShadowTex);
    if (this.quadVao) gl.deleteVertexArray(this.quadVao);
    if (this.quadVbo) gl.deleteBuffer(this.quadVbo);
    for (const p of [
      this.shadowProg,
      this.skyProg,
      this.voxelProg,
      this.flatProg,
      this.ssaoProg,
      this.ssaoBlurProg,
      this.brightProg,
      this.blurProg,
      this.compositeProg,
    ]) {
      if (p) gl.deleteProgram(p);
    }
  }
}
