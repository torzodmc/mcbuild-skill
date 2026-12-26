import { BlockState as DeepslateBlockState } from 'deepslate';
import { mat4, vec3 } from 'gl-matrix';
import type { SimEntity, SimParticle } from '../../core/sim/sim-types.ts';
import type { SimMobType } from '../../core/types.ts';
import type { ExtendedResources } from './mcmeta-loader.ts';
import type { VoxelLightingSampler } from './voxel-lighting.ts';

/**
 * Dynamic 3D Entity, Articulated Mob, 45°-Sloped Minecart, Moving Piston,
 * Spinning Dropped Item, 3D Particle, and Native Wireframe Line Renderer (WebGL 2)!
 *
 * Uses the exact same vanilla `atlas.png` (`entity/*`, `item/*`, `block/*` textures already bundled!)
 * so zero external downloads are required and offline `view_<slug>.html` stays 100% self-contained.
 */

const ENTITY2_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec2 aUv;
layout(location = 2) in vec4 aUvLimit;
layout(location = 3) in vec4 aColor;    // RGB tint + A alpha
layout(location = 4) in vec3 aNormal;
layout(location = 5) in vec4 aLight;    // RGB blockLight + A skyLight
layout(location = 6) in vec4 aOverlay;  // RGB hurt/emissive overlay + A blend/emissive flag

uniform mat4 mView;
uniform mat4 mProj;

out vec3 vWorldPos;
out vec2 vUv;
out vec4 vUvLimit;
out vec4 vColor;
out vec3 vNormal;
out vec3 vBlockLight;
out float vSkyLight;
out vec4 vOverlay;

void main() {
  vWorldPos = aPos;
  gl_Position = mProj * mView * vec4(aPos, 1.0);
  vUv = aUv;
  vUvLimit = aUvLimit;
  vColor = aColor;
  vNormal = normalize(aNormal);
  vBlockLight = aLight.rgb;
  vSkyLight = aLight.a;
  vOverlay = aOverlay;
}
`;

const ENTITY2_FS = `#version 300 es
precision highp float;

in vec3 vWorldPos;
in vec2 vUv;
in vec4 vUvLimit;
in vec4 vColor;
in vec3 vNormal;
in vec3 vBlockLight;
in float vSkyLight;
in vec4 vOverlay;

uniform sampler2D uAtlas;
uniform float uPixelSize;
uniform vec3 uCameraPos;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uSunIntensity;
uniform vec3 uAmbientSky;
uniform vec3 uAmbientGround;
uniform float uAmbientIntensity;
uniform float uBlockLightBoost;
uniform vec3 uFogColor;
uniform float uFogStart;
uniform float uFogEnd;
uniform float uFogEnabled;
uniform float uIsFlat;
uniform float uHdrScale;

out vec4 fragColor;

void main() {
  vec4 baseCol = vColor;
  if (vUvLimit.x >= 0.0) {
    vec2 uvMin = vUvLimit.xy + vec2(0.35) * uPixelSize;
    vec2 uvMax = vUvLimit.zw - vec2(0.35) * uPixelSize;
    vec2 uv = clamp(vUv, uvMin, uvMax);
    vec4 tex = texture(uAtlas, uv);
    if (tex.a < 0.1) discard;
    baseCol *= tex;
  }

  vec3 n = normalize(vNormal);
  vec3 outColor;

  if (uIsFlat > 0.5) {
    float l = n.y * 0.2 + abs(n.z) * 0.1 + 0.8;
    outColor = baseCol.rgb * l;
    if (vOverlay.a > 0.01 && vOverlay.a <= 1.0) {
      outColor = mix(outColor, vOverlay.rgb, vOverlay.a);
    }
    fragColor = vec4(outColor, baseCol.a);
    return;
  }

  vec3 albedo = pow(max(baseCol.rgb, vec3(0.0)), vec3(2.1));

  // Emissive particle / fire quad sentinel (overlay.a > 1.5 -> self-lit HDR!)
  if (vOverlay.a > 1.5) {
    outColor = albedo * 1.85;
  } else {
    vec3 sunDir = normalize(uSunDir);
    float ndl = max(dot(n, sunDir), 0.0);
    float skyGate = smoothstep(0.15, 0.72, vSkyLight);
    vec3 direct = uSunColor * uSunIntensity * ndl * skyGate * 0.92;
    float hemi = n.y * 0.5 + 0.5;
    vec3 ambient = mix(uAmbientGround, uAmbientSky, hemi) * uAmbientIntensity * (0.35 + 0.65 * vSkyLight);
    vec3 blockGlow = (vBlockLight * vBlockLight * 0.35 + vBlockLight * 0.78) * uBlockLightBoost;
    vec3 lit = min(ambient + direct + blockGlow, vec3(1.18));
    outColor = albedo * lit;

    if (vOverlay.a > 0.01) {
      vec3 ovLin = pow(max(vOverlay.rgb, vec3(0.0)), vec3(2.1));
      outColor = mix(outColor, ovLin * 1.1, clamp(vOverlay.a, 0.0, 0.85));
    }
  }

  if (uFogEnabled > 0.5 && uFogEnd > uFogStart) {
    float dist = length(uCameraPos - vWorldPos);
    float fogAmt = smoothstep(uFogStart, uFogEnd, dist) * 0.78;
    outColor = mix(outColor, uFogColor, clamp(fogAmt, 0.0, 0.78));
  }

  fragColor = vec4(outColor * uHdrScale, baseCol.a);
}
`;

const LINE2_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec4 aColor;

uniform mat4 mView;
uniform mat4 mProj;

out vec4 vColor;

void main() {
  gl_Position = mProj * mView * vec4(aPos, 1.0);
  vColor = aColor;
}
`;

const LINE2_FS = `#version 300 es
precision highp float;

in vec4 vColor;
out vec4 fragColor;

void main() {
  fragColor = vColor;
}
`;

const WOOL_RGB: Record<string, [number, number, number]> = {
  white: [0.96, 0.96, 0.96],
  orange: [0.95, 0.48, 0.12],
  magenta: [0.78, 0.30, 0.74],
  light_blue: [0.42, 0.70, 0.92],
  yellow: [0.98, 0.84, 0.22],
  lime: [0.50, 0.82, 0.16],
  pink: [0.95, 0.56, 0.68],
  gray: [0.34, 0.37, 0.39],
  light_gray: [0.64, 0.64, 0.62],
  cyan: [0.12, 0.60, 0.64],
  purple: [0.54, 0.22, 0.74],
  blue: [0.22, 0.28, 0.68],
  brown: [0.48, 0.30, 0.18],
  green: [0.36, 0.48, 0.14],
  red: [0.74, 0.18, 0.16],
  black: [0.14, 0.14, 0.16],
};

const MOB_TEXTURE_MAP: Record<SimMobType, { key: string; w: number; h: number; fallbackRgb: [number, number, number] }> = {
  zombie: { key: 'entity/zombie/zombie', w: 64, h: 64, fallbackRgb: [0.36, 0.62, 0.34] },
  skeleton: { key: 'entity/skeleton/skeleton', w: 64, h: 32, fallbackRgb: [0.85, 0.85, 0.82] },
  creeper: { key: 'entity/creeper/creeper', w: 64, h: 32, fallbackRgb: [0.28, 0.74, 0.28] },
  spider: { key: 'entity/spider/spider', w: 64, h: 32, fallbackRgb: [0.24, 0.20, 0.22] },
  witch: { key: 'entity/witch', w: 64, h: 128, fallbackRgb: [0.34, 0.22, 0.42] },
  enderman: { key: 'entity/enderman/enderman', w: 64, h: 32, fallbackRgb: [0.12, 0.10, 0.16] },
  iron_golem: { key: 'entity/iron_golem/iron_golem', w: 128, h: 128, fallbackRgb: [0.84, 0.82, 0.78] },
  villager: { key: 'entity/villager/villager', w: 64, h: 64, fallbackRgb: [0.68, 0.46, 0.32] },
  chicken: { key: 'entity/chicken', w: 64, h: 32, fallbackRgb: [0.95, 0.95, 0.94] },
  cow: { key: 'entity/cow/cow', w: 64, h: 32, fallbackRgb: [0.42, 0.30, 0.22] },
  sheep: { key: 'entity/sheep/sheep', w: 64, h: 32, fallbackRgb: [0.90, 0.80, 0.72] },
  pig: { key: 'entity/pig/pig', w: 64, h: 32, fallbackRgb: [0.95, 0.64, 0.68] },
  slime: { key: 'entity/slime/slime', w: 64, h: 32, fallbackRgb: [0.44, 0.84, 0.38] },
  zombified_piglin: { key: 'entity/piglin/zombified_piglin', w: 64, h: 64, fallbackRgb: [0.82, 0.56, 0.56] },
  blaze: { key: 'entity/blaze', w: 64, h: 32, fallbackRgb: [0.96, 0.72, 0.18] },
  wither_skeleton: { key: 'entity/skeleton/wither_skeleton', w: 64, h: 32, fallbackRgb: [0.22, 0.22, 0.24] },
  guardian: { key: 'entity/guardian', w: 64, h: 64, fallbackRgb: [0.42, 0.68, 0.64] },
  drowned: { key: 'entity/zombie/drowned', w: 64, h: 64, fallbackRgb: [0.34, 0.66, 0.62] },
  cat: { key: 'entity/cat/tabby', w: 64, h: 32, fallbackRgb: [0.76, 0.58, 0.40] },
  snow_golem: { key: 'entity/snow_golem', w: 64, h: 64, fallbackRgb: [0.95, 0.97, 1.0] },
  endermite: { key: 'entity/endermite', w: 64, h: 32, fallbackRgb: [0.32, 0.18, 0.42] },
};

function compileProgram(gl: WebGL2RenderingContext, vsSrc: string, fsSrc: string): WebGLProgram | null {
  const mk = (t: number, s: string) => {
    const sh = gl.createShader(t);
    if (!sh) return null;
    gl.shaderSource(sh, s);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('[EntityRenderer] Shader error:', gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };
  const vs = mk(gl.VERTEX_SHADER, vsSrc);
  const fs = mk(gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const p = gl.createProgram();
  if (!p) return null;
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    gl.deleteProgram(p);
    return null;
  }
  return p;
}

// Exact 24 floats per vertex = 96 bytes:
// 0..2 pos(3), 3..4 uv(2), 5..8 uvLimit(4), 9..12 color(4), 13..15 normal(3), 16..19 light(4), 20..23 overlay(4)
const STRIDE_FLOATS = 24;
const STRIDE_BYTES = STRIDE_FLOATS * 4;

class QuadStream {
  quadCount = 0;
  private capQuads = 1024;
  data = new Float32Array(1024 * 4 * STRIDE_FLOATS);

  reset(): void {
    this.quadCount = 0;
  }

  ensure(extra: number): void {
    const need = this.quadCount + extra;
    if (need <= this.capQuads) return;
    while (this.capQuads < need) this.capQuads *= 2;
    const next = new Float32Array(this.capQuads * 4 * STRIDE_FLOATS);
    next.set(this.data.subarray(0, this.quadCount * 4 * STRIDE_FLOATS));
    this.data = next;
  }

  pushQuad(
    pts: Array<[number, number, number]>,
    uvs: Array<[number, number]>,
    uvLim: [number, number, number, number],
    col: [number, number, number, number],
    norm: [number, number, number],
    light: [number, number, number, number],
    overlay: [number, number, number, number]
  ): void {
    this.ensure(1);
    let o = this.quadCount * 4 * STRIDE_FLOATS;
    this.quadCount++;
    for (let i = 0; i < 4; i++) {
      this.data[o++] = pts[i][0];
      this.data[o++] = pts[i][1];
      this.data[o++] = pts[i][2];
      this.data[o++] = uvs[i][0];
      this.data[o++] = uvs[i][1];
      this.data[o++] = uvLim[0];
      this.data[o++] = uvLim[1];
      this.data[o++] = uvLim[2];
      this.data[o++] = uvLim[3];
      this.data[o++] = col[0];
      this.data[o++] = col[1];
      this.data[o++] = col[2];
      this.data[o++] = col[3];
      this.data[o++] = norm[0];
      this.data[o++] = norm[1];
      this.data[o++] = norm[2];
      this.data[o++] = light[0];
      this.data[o++] = light[1];
      this.data[o++] = light[2];
      this.data[o++] = light[3];
      this.data[o++] = overlay[0];
      this.data[o++] = overlay[1];
      this.data[o++] = overlay[2];
      this.data[o++] = overlay[3];
    }
  }
}

export interface EntityDrawUniforms {
  viewMatrix: mat4;
  projMatrix: mat4;
  cameraPos: [number, number, number];
  sunDir: [number, number, number];
  sunColor: [number, number, number];
  sunIntensity: number;
  ambientSky: [number, number, number];
  ambientGround: [number, number, number];
  ambientIntensity: number;
  blockLightBoost: number;
  fogColor: [number, number, number];
  fogStart: number;
  fogEnd: number;
  fogEnabled: boolean;
  isFlat: boolean;
  hdrScale: number;
  timeSec: number;
}

export class WebGL2EntityAndLineRenderer {
  private readonly gl: WebGL2RenderingContext;
  private readonly resources: ExtendedResources;
  private readonly atlasTexture: WebGLTexture | null;
  private readonly pixelSize: number;

  private readonly entityProg: WebGLProgram | null;
  private readonly lineProg: WebGLProgram | null;

  private readonly vao: WebGLVertexArrayObject | null;
  private readonly vbo: WebGLBuffer | null;
  private readonly ibo: WebGLBuffer | null;
  private iboCapQuads = 0;

  private readonly lineVao: WebGLVertexArrayObject | null;
  private readonly lineVbo: WebGLBuffer | null;

  private readonly opaqueStream = new QuadStream();
  private readonly particleStream = new QuadStream();
  private readonly lineVerts: number[] = [];

  private readonly blockModelCache = new Map<string, Float32Array | null>();

  constructor(gl: WebGL2RenderingContext, resources: ExtendedResources, atlasTexture: WebGLTexture | null) {
    this.gl = gl;
    this.resources = resources;
    this.atlasTexture = atlasTexture;
    this.pixelSize = resources.getPixelSize?.() ?? 0;

    this.entityProg = compileProgram(gl, ENTITY2_VS, ENTITY2_FS);
    this.lineProg = compileProgram(gl, LINE2_VS, LINE2_FS);

    this.vao = gl.createVertexArray();
    this.vbo = gl.createBuffer();
    this.ibo = gl.createBuffer();
    if (this.vao && this.vbo && this.ibo) {
      gl.bindVertexArray(this.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, STRIDE_BYTES, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, STRIDE_BYTES, 12);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, STRIDE_BYTES, 20);
      gl.enableVertexAttribArray(3);
      gl.vertexAttribPointer(3, 4, gl.FLOAT, false, STRIDE_BYTES, 36);
      gl.enableVertexAttribArray(4);
      gl.vertexAttribPointer(4, 3, gl.FLOAT, false, STRIDE_BYTES, 52);
      gl.enableVertexAttribArray(5);
      gl.vertexAttribPointer(5, 4, gl.FLOAT, false, STRIDE_BYTES, 64);
      gl.enableVertexAttribArray(6);
      gl.vertexAttribPointer(6, 4, gl.FLOAT, false, STRIDE_BYTES, 80);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
      gl.bindVertexArray(null);
      this.ensureIboCapacity(2048);
    }

    this.lineVao = gl.createVertexArray();
    this.lineVbo = gl.createBuffer();
    if (this.lineVao && this.lineVbo) {
      gl.bindVertexArray(this.lineVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.lineVbo);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
      gl.bindVertexArray(null);
    }
  }

  private ensureIboCapacity(quads: number): void {
    if (quads <= this.iboCapQuads || !this.ibo) return;
    let next = Math.max(1024, this.iboCapQuads);
    while (next < quads) next *= 2;
    this.iboCapQuads = next;
    const indices = new Uint32Array(next * 6);
    for (let i = 0; i < next; i++) {
      const v = i * 4;
      const o = i * 6;
      indices[o] = v;
      indices[o + 1] = v + 1;
      indices[o + 2] = v + 2;
      indices[o + 3] = v;
      indices[o + 4] = v + 2;
      indices[o + 5] = v + 3;
    }
    this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, this.ibo);
    this.gl.bufferData(this.gl.ELEMENT_ARRAY_BUFFER, indices, this.gl.STATIC_DRAW);
    this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, null);
  }

  /**
   * Emits a transformed Minecraft cuboid box with exact vanilla entity UV layout
   * (`u, v, w, h, d` in texture pixels on the entity sprite rect)!
   */
  private emitPartBox(
    stream: QuadStream,
    transform: mat4,
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    texKey: string | null,
    uvOrigin: [number, number, number, number, number] | null, // [uPx, vPx, wPx, hPx, dPx]
    col: [number, number, number, number],
    light: [number, number, number, number],
    overlay: [number, number, number, number]
  ): void {
    const meta = this.resources.atlasMeta;
    const rect = texKey && meta ? meta.rects[texKey] : undefined;
    const ts = meta?.texSize ?? 2048;

    const getFaceUv = (
      px: number,
      py: number,
      pw: number,
      ph: number
    ): { uvs: Array<[number, number]>; lim: [number, number, number, number] } => {
      if (!rect) {
        return {
          uvs: [[0, 0], [0, 0], [0, 0], [0, 0]],
          lim: [-1, 0, 0, 0], // untextured solid color sentinel
        };
      }
      const u0 = (rect[0] + px) / ts;
      const v0 = (rect[1] + py) / ts;
      const u1 = (rect[0] + px + pw) / ts;
      const v1 = (rect[1] + py + ph) / ts;
      return {
        uvs: [
          [u0, v0],
          [u0, v1],
          [u1, v1],
          [u1, v0],
        ],
        lim: [Math.min(u0, u1), Math.min(v0, v1), Math.max(u0, u1), Math.max(v0, v1)],
      };
    };

    // Standard Minecraft Box UV unfolding:
    // top: (u+d, v, w, d), bottom: (u+d+w, v, w, d)
    // right(-X): (u, v+d, d, h), front(+Z): (u+d, v+d, w, h), left(+X): (u+d+w, v+d, d, h), back(-Z): (u+d+w+d, v+d, w, h)
    const u = uvOrigin?.[0] ?? 0;
    const v = uvOrigin?.[1] ?? 0;
    const w = uvOrigin?.[2] ?? 8;
    const h = uvOrigin?.[3] ?? 8;
    const d = uvOrigin?.[4] ?? 8;

    const faceSpecs: Array<{
      pts: Array<[number, number, number]>;
      n: [number, number, number];
      uv: ReturnType<typeof getFaceUv>;
    }> = [
      // +Y top
      {
        pts: [[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]],
        n: [0, 1, 0],
        uv: getFaceUv(u + d, v, w, d),
      },
      // -Y bottom
      {
        pts: [[x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1]],
        n: [0, -1, 0],
        uv: getFaceUv(u + d + w, v, w, d),
      },
      // -X right
      {
        pts: [[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]],
        n: [-1, 0, 0],
        uv: getFaceUv(u, v + d, d, h),
      },
      // +X left
      {
        pts: [[x1, y1, z1], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0]],
        n: [1, 0, 0],
        uv: getFaceUv(u + d + w, v + d, d, h),
      },
      // -Z back
      {
        pts: [[x1, y1, z0], [x1, y0, z0], [x0, y0, z0], [x0, y1, z0]],
        n: [0, 0, -1],
        uv: getFaceUv(u + d + w + d, v + d, w, h),
      },
      // +Z front (facing +Z in local entity space!)
      {
        pts: [[x0, y1, z1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1]],
        n: [0, 0, 1],
        uv: getFaceUv(u + d, v + d, w, h),
      },
    ];

    const tmpP = vec3.create();
    const tmpN = vec3.create();
    const outPts: Array<[number, number, number]> = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];

    for (let fi = 0; fi < 6; fi++) {
      const f = faceSpecs[fi];
      for (let vi = 0; vi < 4; vi++) {
        vec3.transformMat4(tmpP, f.pts[vi], transform);
        outPts[vi] = [tmpP[0], tmpP[1], tmpP[2]];
      }
      // Rotate normal using upper-left 3x3 of transform
      tmpN[0] = transform[0] * f.n[0] + transform[4] * f.n[1] + transform[8] * f.n[2];
      tmpN[1] = transform[1] * f.n[0] + transform[5] * f.n[1] + transform[9] * f.n[2];
      tmpN[2] = transform[2] * f.n[0] + transform[6] * f.n[1] + transform[10] * f.n[2];
      vec3.normalize(tmpN, tmpN);

      stream.pushQuad(
        outPts,
        f.uv.uvs,
        f.uv.lim,
        col,
        [tmpN[0], tmpN[1], tmpN[2]],
        light,
        overlay
      );
    }
  }

  /**
   * Emits a cached deepslate block model scaled & transformed inside an entity (moving piston, minecart cargo, dropped block!).
   */
  private emitBlockModelTransformed(
    stream: QuadStream,
    blockName: string,
    props: Record<string, string>,
    transform: mat4,
    light: [number, number, number, number],
    overlay: [number, number, number, number]
  ): boolean {
    const key = `${blockName}|${JSON.stringify(props)}`;
    let cached = this.blockModelCache.get(key);
    if (cached === undefined) {
      try {
        const ds = new DeepslateBlockState(blockName, props);
        const id = ds.getName();
        const def = this.resources.getBlockDefinition(id);
        const defProps = this.resources.getDefaultBlockProperties(id) ?? {};
        const merged = { ...defProps, ...props };
        const zeroCull = { up: false, down: false, west: false, east: false, north: false, south: false };
        const mesh = def ? def.getMesh(id, merged, this.resources, this.resources, zeroCull) : null;
        if (!mesh || mesh.quads.length === 0) {
          cached = null;
        } else {
          const out = new Float32Array(mesh.quads.length * 4 * 15);
          let o = 0;
          for (const q of mesh.quads) {
            const n = q.normal().components();
            const verts = q.vertices();
            for (let vi = 0; vi < 4; vi++) {
              const v = verts[vi];
              const p = v.pos.components();
              const c = v.color ?? [1, 1, 1];
              const t = v.texture ?? [0, 0];
              const l = v.textureLimit ?? [0, 0, 1, 1];
              out[o++] = p[0];
              out[o++] = p[1];
              out[o++] = p[2];
              out[o++] = c[0];
              out[o++] = c[1];
              out[o++] = c[2];
              out[o++] = t[0];
              out[o++] = t[1];
              out[o++] = l[0];
              out[o++] = l[1];
              out[o++] = l[2];
              out[o++] = l[3];
              out[o++] = n[0];
              out[o++] = n[1];
              out[o++] = n[2];
            }
          }
          cached = out;
        }
      } catch {
        cached = null;
      }
      this.blockModelCache.set(key, cached);
    }

    if (!cached || cached.length === 0) return false;
    const qCount = cached.length / 60;
    const tmpP = vec3.create();
    const tmpN = vec3.create();
    let o = 0;
    for (let qi = 0; qi < qCount; qi++) {
      const pts: Array<[number, number, number]> = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
      const uvs: Array<[number, number]> = [[0, 0], [0, 0], [0, 0], [0, 0]];
      const r = cached[o + 3];
      const g = cached[o + 4];
      const b = cached[o + 5];
      const lim: [number, number, number, number] = [cached[o + 8], cached[o + 9], cached[o + 10], cached[o + 11]];
      const nx = cached[o + 12];
      const ny = cached[o + 13];
      const nz = cached[o + 14];
      for (let vi = 0; vi < 4; vi++) {
        vec3.transformMat4(tmpP, [cached[o], cached[o + 1], cached[o + 2]], transform);
        pts[vi] = [tmpP[0], tmpP[1], tmpP[2]];
        uvs[vi] = [cached[o + 6], cached[o + 7]];
        o += 15;
      }
      tmpN[0] = transform[0] * nx + transform[4] * ny + transform[8] * nz;
      tmpN[1] = transform[1] * nx + transform[5] * ny + transform[9] * nz;
      tmpN[2] = transform[2] * nx + transform[6] * ny + transform[10] * nz;
      vec3.normalize(tmpN, tmpN);

      stream.pushQuad(pts, uvs, lim, [r, g, b, 1], [tmpN[0], tmpN[1], tmpN[2]], light, overlay);
    }
    return true;
  }

  /**
   * Builds dynamic GPU buffers for all live simulation entities & particles at exact sub-tick `alpha` (0..1)!
   */
  prepareEntities(
    entities: ReadonlyArray<SimEntity>,
    particles: ReadonlyArray<SimParticle>,
    sampler: VoxelLightingSampler | null,
    viewMatrix: mat4,
    timeSec: number,
    frameAlpha: number
  ): void {
    this.opaqueStream.reset();
    this.particleStream.reset();

    const alpha = Math.max(0, Math.min(1, frameAlpha));
    const lerpAngle = (a: number, b: number, t: number): number => {
      let diff = b - a;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      return a + diff * t;
    };

    const sampleLight = (x: number, y: number, z: number): [number, number, number, number] => {
      if (!sampler) return [0, 0, 0, 1];
      const [br, bg, bb] = sampler.sampleBlockLight(x, y + 0.5, z);
      const sky = Math.max(sampler.sampleSkyLight(x, y + 0.5, z), sampler.sampleSkyLight(x, y + 1.2, z));
      return [br, bg, bb, sky];
    };

    // Camera right/up basis for billboard particles & fire quads
    const camRight: [number, number, number] = [viewMatrix[0], viewMatrix[4], viewMatrix[8]];
    const camUp: [number, number, number] = [viewMatrix[1], viewMatrix[5], viewMatrix[9]];

    const rootM = mat4.create();
    const partM = mat4.create();

    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (e.removed) continue;

      const ex = e.prevX + (e.x - e.prevX) * alpha;
      const ey = e.prevY + (e.y - e.prevY) * alpha;
      const ez = e.prevZ + (e.z - e.prevZ) * alpha;
      const yaw = lerpAngle(e.prevYaw, e.yaw, alpha);
      const light = sampleLight(ex, ey, ez);

      // 1. MOVING PISTON BLOCK (smooth 60fps 2-tick block slide!)
      if (e.kind === 'moving_piston' && e.movingPiston) {
        const mp = e.movingPiston;
        const p = mp.prevProgress + (mp.progress - mp.prevProgress) * alpha;
        const px = mp.fromPos[0] + (mp.toPos[0] - mp.fromPos[0]) * p;
        const py = mp.fromPos[1] + (mp.toPos[1] - mp.fromPos[1]) * p;
        const pz = mp.fromPos[2] + (mp.toPos[2] - mp.fromPos[2]) * p;
        mat4.fromTranslation(rootM, [px, py, pz]);
        this.emitBlockModelTransformed(
          this.opaqueStream,
          mp.movedState.name,
          mp.movedState.properties,
          rootM,
          light,
          [0, 0, 0, 0]
        );
        continue;
      }

      // 2. MINECARTS (Hollow metallic shell + cargo block + 45° ascending rail pitch!)
      if (e.kind === 'minecart' && e.minecart) {
        const mc = e.minecart;
        mat4.identity(rootM);
        mat4.translate(rootM, rootM, [ex, ey + 0.04, ez]);
        mat4.rotateY(rootM, rootM, yaw);
        // Pitch nose UP (+PI/4) or DOWN (-PI/4) flush along 45-degree sloped rails!
        if (Math.abs(mc.railPitch) > 0.01) {
          mat4.rotateX(rootM, rootM, -mc.railPitch);
        }

        const cCol: [number, number, number, number] = [0.95, 0.96, 1.0, 1.0];
        const ov: [number, number, number, number] = [0, 0, 0, 0];
        const tex = 'entity/minecart';
        const hw = 0.44;
        const hl = 0.56;
        const wallH = 0.46;
        const t = 0.08;

        // Floor + 4 walls (hollow interior so passengers & hopper/chest cargo sit cleanly inside!)
        this.emitPartBox(this.opaqueStream, rootM, -hw, 0, -hl, hw, t, hl, tex, [0, 10, 16, 2, 20], cCol, light, ov);
        this.emitPartBox(this.opaqueStream, rootM, -hw, t, -hl, -hw + t, wallH, hl, tex, [0, 0, 2, 8, 20], cCol, light, ov);
        this.emitPartBox(this.opaqueStream, rootM, hw - t, t, -hl, hw, wallH, hl, tex, [0, 0, 2, 8, 20], cCol, light, ov);
        this.emitPartBox(this.opaqueStream, rootM, -hw + t, t, -hl, hw - t, wallH, -hl + t, tex, [0, 0, 16, 8, 2], cCol, light, ov);
        this.emitPartBox(this.opaqueStream, rootM, -hw + t, t, hl - t, hw - t, wallH, hl, tex, [0, 0, 16, 8, 2], cCol, light, ov);

        // Interior cargo block for hopper / chest / TNT minecart!
        if (mc.variant === 'hopper_minecart') {
          mat4.copy(partM, rootM);
          mat4.translate(partM, partM, [-0.36, 0.12, -0.36]);
          mat4.scale(partM, partM, [0.72, 0.72, 0.72]);
          this.emitBlockModelTransformed(this.opaqueStream, 'minecraft:hopper', { facing: 'down' }, partM, light, ov);
        } else if (mc.variant === 'chest_minecart') {
          this.emitPartBox(
            this.opaqueStream,
            rootM,
            -0.32,
            0.12,
            -0.32,
            0.32,
            0.72,
            0.32,
            'entity/chest/normal',
            [0, 19, 14, 14, 14],
            [1, 1, 1, 1],
            light,
            ov
          );
        } else if (mc.variant === 'tnt_minecart') {
          mat4.copy(partM, rootM);
          mat4.translate(partM, partM, [-0.34, 0.12, -0.34]);
          mat4.scale(partM, partM, [0.68, 0.68, 0.68]);
          this.emitBlockModelTransformed(this.opaqueStream, 'minecraft:tnt', {}, partM, light, ov);
        }
        continue;
      }

      // 3. DROPPED ITEM ENTITIES (Spinning + bobbing 3D mini block or crisp textured item sprite!)
      if (e.kind === 'item' && e.item) {
        const it = e.item;
        const bob = 0.15 + 0.07 * Math.sin(timeSec * 3.1 + it.bobPhase);
        const spin = timeSec * 1.85 + it.bobPhase;
        const shortId = it.itemId.replace(/^minecraft:/, '');
        const itemTexKey = `item/${shortId}`;
        const meta = this.resources.atlasMeta;
        const hasItemTex = Boolean(meta?.rects[itemTexKey]);

        mat4.identity(rootM);
        mat4.translate(rootM, rootM, [ex, ey + bob, ez]);
        mat4.rotateY(rootM, rootM, spin);

        // Try block model first if no dedicated 2D item icon (e.g. cobblestone, wool, cactus, planks)
        let rendered = false;
        if (!hasItemTex) {
          mat4.copy(partM, rootM);
          mat4.scale(partM, partM, [0.28, 0.28, 0.28]);
          mat4.translate(partM, partM, [-0.5, -0.5, -0.5]);
          rendered = this.emitBlockModelTransformed(
            this.opaqueStream,
            it.itemId,
            {},
            partM,
            light,
            [0, 0, 0, 0]
          );
        }

        if (!rendered && hasItemTex && meta) {
          const rect = meta.rects[itemTexKey];
          const ts = meta.texSize;
          const u0 = rect[0] / ts;
          const v0 = rect[1] / ts;
          const u1 = (rect[0] + rect[2]) / ts;
          const v1 = (rect[1] + rect[3]) / ts;
          const lim: [number, number, number, number] = [u0, v0, u1, v1];
          const s = 0.21;
          const thick = 0.02;
          const tmpP = vec3.create();
          const xf = (x: number, y: number, z: number): [number, number, number] => {
            vec3.transformMat4(tmpP, [x, y, z], rootM);
            return [tmpP[0], tmpP[1], tmpP[2]];
          };
          const sn = Math.sin(spin);
          const cs = Math.cos(spin);
          // Front + Back faces for clean 360-degree spinning 3D item visibility
          this.opaqueStream.pushQuad(
            [xf(-s, s, thick), xf(-s, -s, thick), xf(s, -s, thick), xf(s, s, thick)],
            [[u0, v0], [u0, v1], [u1, v1], [u1, v0]],
            lim,
            [1, 1, 1, 1],
            [sn, 0.15, cs],
            light,
            [0, 0, 0, 0]
          );
          this.opaqueStream.pushQuad(
            [xf(s, s, -thick), xf(s, -s, -thick), xf(-s, -s, -thick), xf(-s, s, -thick)],
            [[u0, v0], [u0, v1], [u1, v1], [u1, v0]],
            lim,
            [1, 1, 1, 1],
            [-sn, 0.15, -cs],
            light,
            [0, 0, 0, 0]
          );
          rendered = true;
        }

        if (!rendered) {
          // Vivid fallback mini-cube
          this.emitPartBox(
            this.opaqueStream,
            rootM,
            -0.14,
            -0.14,
            -0.14,
            0.14,
            0.14,
            0.14,
            null,
            null,
            [0.95, 0.82, 0.25, 1],
            light,
            [0, 0, 0, 0]
          );
        }
        continue;
      }

      // 4. PRIMED TNT (flashing white pulse!)
      if (e.kind === 'tnt') {
        const flash = ((e.tntFuse ?? 0) >> 2) % 2 === 0;
        mat4.fromTranslation(rootM, [ex - 0.5, ey, ez - 0.5]);
        this.emitBlockModelTransformed(
          this.opaqueStream,
          'minecraft:tnt',
          {},
          rootM,
          light,
          flash ? [1, 1, 1, 0.7] : [0, 0, 0, 0]
        );
        continue;
      }

      // 5. ARTICULATED 3D VOXEL MOBS (all 21 species!)
      if (e.kind === 'mob' && e.mob) {
        this.emitArticulatedMob(e, ex, ey, ez, yaw, light, timeSec, camRight, camUp);
      }
    }

    // 6. 3D BILLBOARD PARTICLES (redstone sparkles, bubble columns, fire embers, death smoke puffs!)
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const life = 1 - p.age / Math.max(1, p.maxAge);
      const half = p.size * (p.kind === 'smoke' ? 0.6 + (1 - life) * 0.9 : 0.5 + 0.5 * life);
      const rx = camRight[0] * half;
      const ry = camRight[1] * half;
      const rz = camRight[2] * half;
      const ux = camUp[0] * half;
      const uy = camUp[1] * half;
      const uz = camUp[2] * half;

      const isGlow = p.kind === 'redstone' || p.kind === 'flame' || p.kind === 'sparkle';
      this.particleStream.pushQuad(
        [
          [p.x - rx + ux, p.y - ry + uy, p.z - rz + uz],
          [p.x - rx - ux, p.y - ry - uy, p.z - rz - uz],
          [p.x + rx - ux, p.y + ry - uy, p.z + rz - uz],
          [p.x + rx + ux, p.y + ry + uy, p.z + rz + uz],
        ],
        [[0, 0], [0, 0], [0, 0], [0, 0]],
        [-1, 0, 0, 0],
        [p.r, p.g, p.b, Math.max(0.08, Math.min(0.92, life * 0.85))],
        [0, 1, 0],
        [0, 0, 0, 1],
        isGlow ? [1, 1, 1, 2.0] : [0, 0, 0, 0]
      );
    }
  }

  private emitArticulatedMob(
    e: SimEntity,
    ex: number,
    ey: number,
    ez: number,
    yaw: number,
    light: [number, number, number, number],
    timeSec: number,
    camRight: [number, number, number],
    camUp: [number, number, number]
  ): void {
    const m = e.mob!;
    const meta = this.resources.atlasMeta;
    const texSpec = MOB_TEXTURE_MAP[m.mobType];
    const hasTex = Boolean(meta?.rects[texSpec.key]);
    const texKey = hasTex ? texSpec.key : null;
    const baseCol: [number, number, number, number] = hasTex
      ? [1, 1, 1, 1]
      : [texSpec.fallbackRgb[0], texSpec.fallbackRgb[1], texSpec.fallbackRgb[2], 1];

    // Crimson Minecraft hurt flash when damaged or dying!
    const hurtFlash = m.hurtTicks > 0 || m.deathTicks > 0;
    const overlay: [number, number, number, number] = hurtFlash ? [1.0, 0.12, 0.12, 0.58] : [0, 0, 0, 0];

    const rootM = mat4.create();
    const partM = mat4.create();
    mat4.identity(rootM);
    mat4.translate(rootM, rootM, [ex, ey, ez]);
    mat4.rotateY(rootM, rootM, yaw);

    // 90-degree sideways fall during death animation!
    if (m.deathTicks > 0) {
      const fall = Math.min(1, m.deathTicks / 10);
      mat4.rotateZ(rootM, rootM, fall * Math.PI * 0.5);
    }

    const scale = m.baby ? 0.52 : 1.0;
    if (scale !== 1.0) mat4.scale(rootM, rootM, [scale, scale, scale]);

    const swing = Math.sin(m.walkPhase) * Math.min(0.65, m.walkSpeed * 5.2);
    const sitting = Boolean(m.ridingEntityId || m.sitting);
    const px = 1 / 16;

    const emitLimb = (
      pivX: number,
      pivY: number,
      pivZ: number,
      rotX: number,
      x0: number,
      y0: number,
      z0: number,
      x1: number,
      y1: number,
      z1: number,
      uv: [number, number, number, number, number],
      col = baseCol,
      customTex = texKey
    ) => {
      mat4.copy(partM, rootM);
      mat4.translate(partM, partM, [pivX, pivY, pivZ]);
      if (Math.abs(rotX) > 1e-4) mat4.rotateX(partM, partM, rotX);
      this.emitPartBox(this.opaqueStream, partM, x0, y0, z0, x1, y1, z1, customTex, uv, col, light, overlay);
    };

    if (m.mobType === 'iron_golem') {
      // Massive Iron Golem (2.7 blocks tall!)
      const legAng = sitting ? -1.1 : swing;
      // Legs (6x16x5 px)
      emitLimb(-4 * px, 16 * px, 0, legAng, -3 * px, -16 * px, -2.5 * px, 3 * px, 0, 2.5 * px, [37, 0, 6, 16, 5]);
      emitLimb(4 * px, 16 * px, 0, -legAng, -3 * px, -16 * px, -2.5 * px, 3 * px, 0, 2.5 * px, [60, 0, 6, 16, 5]);
      // Waist (9x5x6 px) + Broad Torso (18x12x11 px)
      emitLimb(0, 16 * px, 0, 0, -4.5 * px, 0, -3 * px, 4.5 * px, 5 * px, 3 * px, [0, 70, 9, 5, 6]);
      emitLimb(0, 21 * px, 0, 0, -9 * px, 0, -5.5 * px, 9 * px, 12 * px, 5.5 * px, [0, 40, 18, 12, 11]);
      // Huge hanging arms (4x30x6 px)
      emitLimb(-11 * px, 31 * px, 0, -legAng * 0.7, -2 * px, -27 * px, -3 * px, 2 * px, 2 * px, 3 * px, [60, 21, 4, 30, 6]);
      emitLimb(11 * px, 31 * px, 0, legAng * 0.7, -2 * px, -27 * px, -3 * px, 2 * px, 2 * px, 3 * px, [60, 58, 4, 30, 6]);
      // Head (8x10x8 px) + nose
      emitLimb(0, 33 * px, 1 * px, 0, -4 * px, 0, -4 * px, 4 * px, 10 * px, 4 * px, [0, 0, 8, 10, 8]);
      emitLimb(0, 34 * px, 5 * px, 0, -1 * px, -1 * px, -1 * px, 1 * px, 3 * px, 1 * px, [24, 0, 2, 4, 2]);
    } else if (m.mobType === 'creeper') {
      // Creeper (1.7 blocks tall, 4 short legs!)
      emitLimb(-2 * px, 6 * px, 2 * px, swing, -2 * px, -6 * px, -2 * px, 2 * px, 0, 2 * px, [0, 16, 4, 6, 4]);
      emitLimb(2 * px, 6 * px, 2 * px, -swing, -2 * px, -6 * px, -2 * px, 2 * px, 0, 2 * px, [0, 16, 4, 6, 4]);
      emitLimb(-2 * px, 6 * px, -2 * px, -swing, -2 * px, -6 * px, -2 * px, 2 * px, 0, 2 * px, [0, 16, 4, 6, 4]);
      emitLimb(2 * px, 6 * px, -2 * px, swing, -2 * px, -6 * px, -2 * px, 2 * px, 0, 2 * px, [0, 16, 4, 6, 4]);
      emitLimb(0, 6 * px, 0, 0, -4 * px, 0, -2 * px, 4 * px, 12 * px, 2 * px, [16, 16, 8, 12, 4]);
      emitLimb(0, 18 * px, 0, 0, -4 * px, 0, -4 * px, 4 * px, 8 * px, 4 * px, [0, 0, 8, 8, 8]);
    } else if (m.mobType === 'sheep' || m.mobType === 'cow' || m.mobType === 'pig' || m.mobType === 'cat') {
      // Quadrupeds (with dyed wool jacket on unsheared sheep!)
      const isCat = m.mobType === 'cat';
      const bodyLen = isCat ? 14 * px : 16 * px;
      const bodyW = isCat ? 5 * px : 10 * px;
      const bodyH = isCat ? 5 * px : 8 * px;
      const legH = isCat ? 6 * px : 10 * px;
      const legW = isCat ? 2 * px : 3.5 * px;
      const bodyY = legH;

      // 4 legs
      emitLimb(-bodyW * 0.35, bodyY, bodyLen * 0.32, swing, -legW * 0.5, -legH, -legW * 0.5, legW * 0.5, 0, legW * 0.5, [0, 16, 4, 12, 4]);
      emitLimb(bodyW * 0.35, bodyY, bodyLen * 0.32, -swing, -legW * 0.5, -legH, -legW * 0.5, legW * 0.5, 0, legW * 0.5, [0, 16, 4, 12, 4]);
      emitLimb(-bodyW * 0.35, bodyY, -bodyLen * 0.32, -swing, -legW * 0.5, -legH, -legW * 0.5, legW * 0.5, 0, legW * 0.5, [0, 16, 4, 12, 4]);
      emitLimb(bodyW * 0.35, bodyY, -bodyLen * 0.32, swing, -legW * 0.5, -legH, -legW * 0.5, legW * 0.5, 0, legW * 0.5, [0, 16, 4, 12, 4]);
      // Body
      emitLimb(0, bodyY, 0, 0, -bodyW * 0.5, 0, -bodyLen * 0.5, bodyW * 0.5, bodyH, bodyLen * 0.5, [28, 8, 8, 16, 6]);
      // Fluffy colored wool outer coat on unsheared sheep!
      if (m.mobType === 'sheep' && !m.sheared) {
        const wRgb = WOOL_RGB[m.woolColor ?? 'white'] ?? WOOL_RGB.white;
        const furKey = meta?.rects['entity/sheep/sheep_fur'] ? 'entity/sheep/sheep_fur' : null;
        emitLimb(
          0,
          bodyY - 0.04,
          0,
          0,
          -bodyW * 0.58,
          0,
          -bodyLen * 0.54,
          bodyW * 0.58,
          bodyH + 0.09,
          bodyLen * 0.54,
          [28, 8, 8, 16, 6],
          [wRgb[0], wRgb[1], wRgb[2], 1],
          furKey
        );
      }
      // Head
      const headS = isCat ? 4.5 * px : 7 * px;
      emitLimb(0, bodyY + bodyH * 0.4, bodyLen * 0.5 + headS * 0.35, 0, -headS * 0.5, -headS * 0.35, -headS * 0.4, headS * 0.5, headS * 0.65, headS * 0.55, [0, 0, 6, 6, 8]);
    } else if (m.mobType === 'chicken') {
      const flap = e.onGround ? 0 : Math.sin(timeSec * 24) * 0.7;
      emitLimb(-1.5 * px, 5 * px, 0, swing, -0.5 * px, -5 * px, -1 * px, 0.5 * px, 0, 1 * px, [26, 0, 3, 5, 3]);
      emitLimb(1.5 * px, 5 * px, 0, -swing, -0.5 * px, -5 * px, -1 * px, 0.5 * px, 0, 1 * px, [26, 0, 3, 5, 3]);
      emitLimb(0, 5 * px, 0, 0, -3 * px, 0, -4 * px, 3 * px, 5 * px, 4 * px, [0, 9, 6, 8, 6]);
      emitLimb(0, 8 * px, 3.5 * px, 0, -2 * px, 0, -1.5 * px, 2 * px, 5 * px, 1.5 * px, [0, 0, 4, 6, 3]);
      emitLimb(0, 9 * px, 5.5 * px, 0, -1 * px, 0, -1 * px, 1 * px, 1.5 * px, 1 * px, [14, 0, 2, 2, 2], [0.95, 0.72, 0.2, 1], null);
      emitLimb(-3.5 * px, 8 * px, 0, flap, -0.5 * px, -3 * px, -3 * px, 0.5 * px, 0, 3 * px, [24, 13, 1, 4, 6]);
      emitLimb(3.5 * px, 8 * px, 0, flap, -0.5 * px, -3 * px, -3 * px, 0.5 * px, 0, 3 * px, [24, 13, 1, 4, 6]);
    } else if (m.mobType === 'spider') {
      emitLimb(0, 6 * px, 4 * px, 0, -4 * px, -3 * px, -4 * px, 4 * px, 4 * px, 4 * px, [32, 4, 8, 8, 8]);
      emitLimb(0, 6 * px, -1 * px, 0, -3 * px, -2.5 * px, -3 * px, 3 * px, 3 * px, 3 * px, [0, 0, 6, 6, 6]);
      emitLimb(0, 6.5 * px, -7 * px, 0, -5 * px, -3.5 * px, -5 * px, 5 * px, 4.5 * px, 5 * px, [0, 12, 10, 8, 12]);
      for (let side of [-1, 1]) {
        for (let k = 0; k < 4; k++) {
          const zOff = (k - 1.5) * 2.5 * px;
          emitLimb(side * 3 * px, 6 * px, zOff, 0, side > 0 ? 0 : -11 * px, -6 * px, -1 * px, side > 0 ? 11 * px : 0, 0, 1 * px, [18, 0, 16, 2, 2]);
        }
      }
    } else if (m.mobType === 'slime') {
      const sz = (m.slimeSize ?? 2) * 0.26;
      const squash = e.onGround ? 1.0 : 1.12;
      this.emitPartBox(this.opaqueStream, rootM, -sz, 0, -sz, sz, sz * 2 * squash, sz, texKey, [0, 0, 8, 8, 8], [0.55, 0.92, 0.45, 0.9], light, overlay);
    } else if (m.mobType === 'endermite') {
      emitLimb(0, 0, 0, 0, -2.5 * px, 0, -4 * px, 2.5 * px, 4 * px, 4 * px, [0, 5, 6, 4, 5]);
    } else if (m.mobType === 'blaze') {
      emitLimb(0, 18 * px, 0, 0, -4 * px, 0, -4 * px, 4 * px, 8 * px, 4 * px, [0, 0, 8, 8, 8]);
      for (let r = 0; r < 6; r++) {
        const ang = timeSec * 2.2 + (r * Math.PI * 2) / 6;
        emitLimb(Math.cos(ang) * 0.45, 6 * px + (r % 2) * 6 * px, Math.sin(ang) * 0.45, 0, -1 * px, 0, -1 * px, 1 * px, 8 * px, 1 * px, [0, 16, 2, 8, 2], [1, 0.85, 0.25, 1], null);
      }
    } else {
      // Classic Biped Rig (Zombie, Skeleton, Villager, Witch, Enderman, Piglin, Wither Skeleton, Drowned, Snow Golem!)
      const isTall = m.mobType === 'enderman' || m.mobType === 'wither_skeleton';
      const legH = isTall ? 18 * px : 12 * px;
      const bodyH = 12 * px;
      const legW = m.mobType === 'skeleton' || m.mobType === 'enderman' ? 2.4 * px : 4 * px;
      const armW = legW;
      const legRot = sitting ? -1.25 : swing;
      const isZombieArm = m.mobType === 'zombie' || m.mobType === 'drowned' || m.mobType === 'zombified_piglin';
      const armRotL = isZombieArm ? -1.45 : -swing;
      const armRotR = isZombieArm ? -1.45 : swing;

      // Legs
      emitLimb(-2 * px, legH, 0, legRot, -legW * 0.5, -legH, -legW * 0.5, legW * 0.5, 0, legW * 0.5, [0, 16, 4, 12, 4]);
      emitLimb(2 * px, legH, 0, sitting ? -1.25 : -legRot, -legW * 0.5, -legH, -legW * 0.5, legW * 0.5, 0, legW * 0.5, [0, 16, 4, 12, 4]);
      // Torso
      emitLimb(0, legH, 0, 0, -4 * px, 0, -2 * px, 4 * px, bodyH, 2 * px, [16, 16, 8, 12, 4]);
      // Arms
      emitLimb(-4 * px - armW * 0.5, legH + bodyH - 2 * px, 0, armRotL, -armW * 0.5, -10 * px, -armW * 0.5, armW * 0.5, 2 * px, armW * 0.5, [40, 16, 4, 12, 4]);
      emitLimb(4 * px + armW * 0.5, legH + bodyH - 2 * px, 0, armRotR, -armW * 0.5, -10 * px, -armW * 0.5, armW * 0.5, 2 * px, armW * 0.5, [40, 16, 4, 12, 4]);
      // Head (villager/witch have tall 10px head + nose!)
      const headH = m.mobType === 'villager' || m.mobType === 'witch' ? 10 * px : 8 * px;
      emitLimb(0, legH + bodyH, 0, 0, -4 * px, 0, -4 * px, 4 * px, headH, 4 * px, [0, 0, 8, 8, 8]);
      if (m.mobType === 'villager' || m.mobType === 'witch') {
        emitLimb(0, legH + bodyH + 1 * px, 4.5 * px, 0, -1 * px, -1.5 * px, -0.5 * px, 1 * px, 2 * px, 1.5 * px, [24, 0, 2, 4, 2]);
      }
    }

    // Animated burning flame overlay on burning mobs (lava blade / fire!)
    if (m.fireTicks > 0) {
      const fireRect = meta?.rects['block/fire_0'];
      const ts = meta?.texSize ?? 2048;
      const frameIdx = Math.floor(timeSec * 16) % 32;
      let fUvs: Array<[number, number]> = [[0, 0], [0, 1], [1, 1], [1, 0]];
      let fLim: [number, number, number, number] = [-1, 0, 0, 0];
      if (fireRect) {
        const fw = fireRect[2];
        const u0 = fireRect[0] / ts;
        const v0 = (fireRect[1] + frameIdx * fw) / ts;
        const u1 = (fireRect[0] + fw) / ts;
        const v1 = (fireRect[1] + (frameIdx + 1) * fw) / ts;
        fUvs = [[u0, v0], [u0, v1], [u1, v1], [u1, v0]];
        fLim = [u0, v0, u1, v1];
      }
      const hw = m.width * 0.58;
      const hh = m.height * 0.55;
      const cy = ey + hh;
      this.particleStream.pushQuad(
        [
          [ex - camRight[0] * hw + camUp[0] * hh, cy - camRight[1] * hw + camUp[1] * hh, ez - camRight[2] * hw + camUp[2] * hh],
          [ex - camRight[0] * hw - camUp[0] * hh, cy - camRight[1] * hw - camUp[1] * hh, ez - camRight[2] * hw - camUp[2] * hh],
          [ex + camRight[0] * hw - camUp[0] * hh, cy + camRight[1] * hw - camUp[1] * hh, ez + camRight[2] * hw - camUp[2] * hh],
          [ex + camRight[0] * hw + camUp[0] * hh, cy + camRight[1] * hw + camUp[1] * hh, ez + camRight[2] * hw + camUp[2] * hh],
        ],
        fUvs,
        fLim,
        [1, 0.92, 0.8, 0.92],
        [0, 1, 0],
        [1, 0.7, 0.3, 1],
        [1, 1, 1, 2.0]
      );
    }
  }

  private drawStream(stream: QuadStream, u: EntityDrawUniforms, depthMask: boolean, blend: boolean): void {
    if (stream.quadCount === 0 || !this.entityProg || !this.vao || !this.vbo || !this.ibo || !this.atlasTexture) {
      return;
    }
    const gl = this.gl;
    this.ensureIboCapacity(stream.quadCount);

    gl.useProgram(this.entityProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.entityProg, 'mView'), false, u.viewMatrix);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.entityProg, 'mProj'), false, u.projMatrix);
    gl.uniform1f(gl.getUniformLocation(this.entityProg, 'uPixelSize'), this.pixelSize);
    gl.uniform3fv(gl.getUniformLocation(this.entityProg, 'uCameraPos'), u.cameraPos);
    gl.uniform3fv(gl.getUniformLocation(this.entityProg, 'uSunDir'), u.sunDir);
    gl.uniform3fv(gl.getUniformLocation(this.entityProg, 'uSunColor'), u.sunColor);
    gl.uniform1f(gl.getUniformLocation(this.entityProg, 'uSunIntensity'), u.sunIntensity);
    gl.uniform3fv(gl.getUniformLocation(this.entityProg, 'uAmbientSky'), u.ambientSky);
    gl.uniform3fv(gl.getUniformLocation(this.entityProg, 'uAmbientGround'), u.ambientGround);
    gl.uniform1f(gl.getUniformLocation(this.entityProg, 'uAmbientIntensity'), u.ambientIntensity);
    gl.uniform1f(gl.getUniformLocation(this.entityProg, 'uBlockLightBoost'), u.blockLightBoost);
    gl.uniform3fv(gl.getUniformLocation(this.entityProg, 'uFogColor'), u.fogColor);
    gl.uniform1f(gl.getUniformLocation(this.entityProg, 'uFogStart'), u.fogStart);
    gl.uniform1f(gl.getUniformLocation(this.entityProg, 'uFogEnd'), u.fogEnd);
    gl.uniform1f(gl.getUniformLocation(this.entityProg, 'uFogEnabled'), u.fogEnabled ? 1 : 0);
    gl.uniform1f(gl.getUniformLocation(this.entityProg, 'uIsFlat'), u.isFlat ? 1 : 0);
    gl.uniform1f(gl.getUniformLocation(this.entityProg, 'uHdrScale'), u.hdrScale);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTexture);
    gl.uniform1i(gl.getUniformLocation(this.entityProg, 'uAtlas'), 0);

    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(depthMask);
    if (blend) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.CULL_FACE);
    } else {
      gl.disable(gl.BLEND);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
    }

    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      stream.data.subarray(0, stream.quadCount * 4 * STRIDE_FLOATS),
      gl.STREAM_DRAW
    );
    gl.drawElements(gl.TRIANGLES, stream.quadCount * 6, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(null);
    gl.depthMask(true);
    gl.enable(gl.CULL_FACE);
  }

  drawOpaqueEntities(u: EntityDrawUniforms): void {
    this.drawStream(this.opaqueStream, u, true, false);
  }

  drawTransparentParticles(u: EntityDrawUniforms): void {
    this.drawStream(this.particleStream, u, false, true);
  }

  /**
   * Draws native depth-matched wireframe bounding grid, selected block highlight box,
   * and selected entity AABB (zero depth-far mismatch with `projMatrix`!).
   */
  drawNativeOverlays(
    viewMatrix: mat4,
    projMatrix: mat4,
    gridSize: [number, number, number] | null,
    showGrid: boolean,
    highlightPos: [number, number, number] | null,
    hoverPos: [number, number, number] | null,
    selectedEntityBox: { min: [number, number, number]; max: [number, number, number] } | null
  ): void {
    if (!this.lineProg || !this.lineVao || !this.lineVbo) return;
    this.lineVerts.length = 0;

    const pushLine = (
      x0: number,
      y0: number,
      z0: number,
      x1: number,
      y1: number,
      z1: number,
      r: number,
      g: number,
      b: number,
      a: number
    ) => {
      this.lineVerts.push(x0, y0, z0, r, g, b, a, x1, y1, z1, r, g, b, a);
    };

    const pushBox = (
      x0: number,
      y0: number,
      z0: number,
      x1: number,
      y1: number,
      z1: number,
      r: number,
      g: number,
      b: number,
      a: number
    ) => {
      pushLine(x0, y0, z0, x1, y0, z0, r, g, b, a);
      pushLine(x1, y0, z0, x1, y0, z1, r, g, b, a);
      pushLine(x1, y0, z1, x0, y0, z1, r, g, b, a);
      pushLine(x0, y0, z1, x0, y0, z0, r, g, b, a);
      pushLine(x0, y1, z0, x1, y1, z0, r, g, b, a);
      pushLine(x1, y1, z0, x1, y1, z1, r, g, b, a);
      pushLine(x1, y1, z1, x0, y1, z1, r, g, b, a);
      pushLine(x0, y1, z1, x0, y1, z0, r, g, b, a);
      pushLine(x0, y0, z0, x0, y1, z0, r, g, b, a);
      pushLine(x1, y0, z0, x1, y1, z0, r, g, b, a);
      pushLine(x1, y0, z1, x1, y1, z1, r, g, b, a);
      pushLine(x0, y0, z1, x0, y1, z1, r, g, b, a);
    };

    if (showGrid && gridSize) {
      const [sx, sy, sz] = gridSize;
      pushBox(0, 0, 0, sx, sy, sz, 0.45, 0.55, 0.68, 0.45);
      const step = Math.max(1, Math.ceil(Math.max(sx, sz) / 48));
      for (let x = 0; x <= sx; x += step) {
        pushLine(x, 0.01, 0, x, 0.01, sz, 0.38, 0.48, 0.62, 0.25);
      }
      for (let z = 0; z <= sz; z += step) {
        pushLine(0, 0.01, z, sx, 0.01, z, 0.38, 0.48, 0.62, 0.25);
      }
    }

    if (hoverPos) {
      const e = 0.012;
      pushBox(
        hoverPos[0] - e,
        hoverPos[1] - e,
        hoverPos[2] - e,
        hoverPos[0] + 1 + e,
        hoverPos[1] + 1 + e,
        hoverPos[2] + 1 + e,
        1.0,
        1.0,
        1.0,
        0.55
      );
    }

    if (highlightPos) {
      const e = 0.02;
      pushBox(
        highlightPos[0] - e,
        highlightPos[1] - e,
        highlightPos[2] - e,
        highlightPos[0] + 1 + e,
        highlightPos[1] + 1 + e,
        highlightPos[2] + 1 + e,
        0.2,
        0.95,
        0.55,
        0.95
      );
    }

    if (selectedEntityBox) {
      pushBox(
        selectedEntityBox.min[0],
        selectedEntityBox.min[1],
        selectedEntityBox.min[2],
        selectedEntityBox.max[0],
        selectedEntityBox.max[1],
        selectedEntityBox.max[2],
        1.0,
        0.82,
        0.25,
        0.95
      );
    }

    if (this.lineVerts.length === 0) return;

    const gl = this.gl;
    gl.useProgram(this.lineProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.lineProg, 'mView'), false, viewMatrix);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.lineProg, 'mProj'), false, projMatrix);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    gl.bindVertexArray(this.lineVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lineVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.lineVerts), gl.STREAM_DRAW);
    gl.drawArrays(gl.LINES, 0, this.lineVerts.length / 7);
    gl.bindVertexArray(null);
    gl.depthMask(true);
  }

  dispose(): void {
    const gl = this.gl;
    if (this.vao) gl.deleteVertexArray(this.vao);
    if (this.vbo) gl.deleteBuffer(this.vbo);
    if (this.ibo) gl.deleteBuffer(this.ibo);
    if (this.lineVao) gl.deleteVertexArray(this.lineVao);
    if (this.lineVbo) gl.deleteBuffer(this.lineVbo);
    if (this.entityProg) gl.deleteProgram(this.entityProg);
    if (this.lineProg) gl.deleteProgram(this.lineProg);
  }
}
