// WebGL 2 GLSL ES 3.00 ("Sodium + Iris" Engine) shaders:
// - Interleaved 44-byte packed attributes via fixed layout(location = 0..6)
// - Greedy UV tiling with zero atlas bleed
// - 2-Cascade Hardware PCF Soft Shadows (sampler2DShadow + rotated 9-tap Vogel disk)
// - Procedural Atlas PBR Micro-Bevels + Metallic/Glass Fresnel Specular
// - Half-Res Depth SSAO + Bilateral Edge-Preserving Blur
// - Emissive-Only Soft Bloom + Subtle Radial Sun Shafts + ACES Filmic Tone Mapping

export const SHADOW2_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec2 aUv;
layout(location = 2) in vec4 aUvLimit;
layout(location = 3) in vec4 aColorTile;
layout(location = 4) in vec4 aNormMat;

uniform mat4 mLightVP;

out vec2 vUv;
out vec4 vUvLimit;
out float vTiled;
out float vMaterial;

void main() {
  gl_Position = mLightVP * vec4(aPos, 1.0);
  vUv = aUv;
  vUvLimit = aUvLimit;
  vTiled = aColorTile.a;
  vMaterial = floor(aNormMat.a * 127.0 / 16.0 + 0.5);
}
`;

export const SHADOW2_FS = `#version 300 es
precision highp float;

in vec2 vUv;
in vec4 vUvLimit;
in float vTiled;
in float vMaterial;

uniform sampler2D uAtlas;
uniform float uPixelSize;

void main() {
  // Sunlight passes cleanly through water (2) and glass (4)
  if ((vMaterial > 1.5 && vMaterial < 2.5) || (vMaterial > 3.5 && vMaterial < 4.5)) {
    discard;
  }
  vec2 uvMin = vUvLimit.xy + vec2(0.5) * uPixelSize;
  vec2 uvMax = vUvLimit.zw - vec2(0.5) * uPixelSize;
  vec2 uv = (vTiled > 0.5)
    ? clamp(mix(vUvLimit.xy, vUvLimit.zw, fract(vUv)), uvMin, uvMax)
    : clamp(vUv, uvMin, uvMax);
  if (texture(uAtlas, uv).a < 0.45) discard;
}
`;

export const SKY2_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
uniform mat4 mInvVPNoTrans;
out vec3 vRayDir;

void main() {
  gl_Position = vec4(aQuadPos, 0.9999, 1.0);
  vec4 farPt = mInvVPNoTrans * vec4(aQuadPos, 1.0, 1.0);
  vRayDir = farPt.xyz / max(abs(farPt.w), 0.0001);
}
`;

export const SKY2_FS = `#version 300 es
precision highp float;

in vec3 vRayDir;

uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSkyTop;
uniform vec3 uSkyHorizon;
uniform vec3 uSkyGround;
uniform float uStarStrength;
uniform float uCloudOpacity;
uniform vec3 uCloudTint;
uniform float uTime;
uniform float uHdrScale;

out vec4 fragColor;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise2(p);
    p = p * 2.03 + vec2(17.1, 31.7);
    a *= 0.5;
  }
  return v;
}

float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

void main() {
  vec3 rd = normalize(vRayDir);
  float h = rd.y;

  vec3 col;
  if (h >= 0.0) {
    float t = pow(clamp(h, 0.0, 1.0), 0.52);
    col = mix(uSkyHorizon, uSkyTop, t);
  } else {
    float t = pow(clamp(-h, 0.0, 1.0), 0.36);
    col = mix(uSkyHorizon * 0.72, uSkyGround, t);
  }

  float sunDot = max(dot(rd, normalize(uSunDir)), 0.0);
  float haloWide = pow(sunDot, 5.5) * 0.25;
  float haloTight = pow(sunDot, 42.0) * 0.52;
  float disc = smoothstep(0.9978, 0.9990, sunDot) * 2.15;
  col += uSunColor * (haloWide + haloTight + disc) * smoothstep(-0.08, 0.06, h);

  if (uStarStrength > 0.01 && h > 0.02) {
    vec2 sp = floor((rd.xz / (h + 0.16)) * 124.0);
    float s = hash21(sp);
    if (s > 0.992) {
      float twinkle = 0.65 + 0.35 * sin(uTime * 1.8 + s * 628.0);
      float horizonFade = smoothstep(0.02, 0.28, h);
      col += vec3(0.86, 0.92, 1.0) * ((s - 0.992) / 0.008) * 1.0 * twinkle * uStarStrength * horizonFade;
    }
  }

  if (uCloudOpacity > 0.01 && h > 0.03) {
    vec2 cloudUv = (rd.xz / (h + 0.12)) * 1.35 + vec2(uTime * 0.018, uTime * 0.009);
    float c = fbm(cloudUv);
    float cMask = smoothstep(0.45, 0.77, c);
    float hFade = smoothstep(0.03, 0.22, h);
    float lit = 0.74 + 0.36 * pow(sunDot, 3.0);
    col = mix(col, uCloudTint * lit, cMask * uCloudOpacity * hFade);
  }

  vec3 outCol = col * uHdrScale;
  if (uHdrScale < 0.99) {
    outCol = max(outCol + vec3((ign(gl_FragCoord.xy) - 0.5) / 255.0 * 1.8), vec3(0.0));
  }
  fragColor = vec4(outCol, 1.0);
}
`;

export const VOXEL2_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec2 aUv;
layout(location = 2) in vec4 aUvLimit;
layout(location = 3) in vec4 aColorTile;
layout(location = 4) in vec4 aNormMat;
layout(location = 5) in vec4 aLightSky;
layout(location = 6) in vec4 aAoMisc;

uniform mat4 mView;
uniform mat4 mProj;
uniform mat4 mLightVP0;
uniform mat4 mLightVP1;

out vec3 vWorldPos;
out vec2 vUv;
out vec4 vUvLimit;
out vec3 vTintColor;
out float vTiled;
out vec3 vNormal;
out float vMaterial;
out vec3 vBlockLight;
out float vSkyLight;
out float vAo;
out float vEmissiveBoost;
out float vAnimFrames;
out float vMatFlags;
out vec4 vLightPos0;
out vec4 vLightPos1;

void main() {
  vec4 wp = vec4(aPos, 1.0);
  vWorldPos = aPos;
  gl_Position = mProj * mView * wp;
  vUv = aUv;
  vUvLimit = aUvLimit;
  vTintColor = aColorTile.rgb;
  vTiled = aColorTile.a;
  vNormal = normalize(aNormMat.xyz);
  vMaterial = floor(aNormMat.a * 127.0 / 16.0 + 0.5);
  vBlockLight = aLightSky.rgb;
  vSkyLight = aLightSky.a;
  vAo = aAoMisc.r;
  vEmissiveBoost = aAoMisc.g;
  vAnimFrames = floor(aAoMisc.b * 255.0 + 0.5);
  vMatFlags = floor(aAoMisc.a * 255.0 + 0.5);
  vLightPos0 = mLightVP0 * wp;
  vLightPos1 = mLightVP1 * wp;
}
`;

export const VOXEL2_FS = `#version 300 es
precision highp float;
precision highp sampler2DShadow;

in vec3 vWorldPos;
in vec2 vUv;
in vec4 vUvLimit;
in vec3 vTintColor;
in float vTiled;
in vec3 vNormal;
in float vMaterial;
in vec3 vBlockLight;
in float vSkyLight;
in float vAo;
in float vEmissiveBoost;
in float vAnimFrames;
in float vMatFlags;
in vec4 vLightPos0;
in vec4 vLightPos1;

uniform sampler2D uAtlas;
uniform sampler2DShadow uShadowMap0;
uniform sampler2DShadow uShadowMap1;
uniform float uPixelSize;
uniform float uShadowTexel0;
uniform float uShadowTexel1;
uniform float uShadowsEnabled;
uniform float uShadowStrength;
uniform float uHasCsm0;

uniform vec3 uCameraPos;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uSunIntensity;
uniform vec3 uAmbientSky;
uniform vec3 uAmbientGround;
uniform float uAmbientIntensity;
uniform vec3 uSkyHorizon;
uniform vec3 uSkyTop;
uniform vec3 uFogColor;
uniform float uFogStart;
uniform float uFogEnd;
uniform float uFogEnabled;
uniform float uBlockLightBoost;
uniform float uEmissiveBoost;
uniform float uWaterEffects;
uniform float uPbrDetail;
uniform vec3 uWaterTint;
uniform float uTime;
uniform float uHdrScale;

out vec4 fragColor;

float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

float sampleCascadePcf(sampler2DShadow smap, vec4 lightPos, float texel, vec3 n, vec3 sunDir) {
  vec3 proj = lightPos.xyz / max(lightPos.w, 0.0001);
  proj = proj * 0.5 + 0.5;
  if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.999) {
    return -1.0; // outside cascade
  }
  float ndl = max(dot(n, sunDir), 0.0);
  float bias = max(0.0018 * (1.0 - ndl), 0.00055);
  float angle = ign(gl_FragCoord.xy) * 6.2831853;
  float ca = cos(angle);
  float sa = sin(angle);
  mat2 rot = mat2(ca, -sa, sa, ca);

  // 9-tap Vogel-disk hardware PCF for silky smooth soft penumbra
  float lit = 0.0;
  float radius = texel * 1.65;
  for (int i = 0; i < 9; i++) {
    float fi = float(i);
    float r = sqrt((fi + 0.5) / 9.0) * radius;
    float theta = fi * 2.39996323;
    vec2 ofs = rot * (vec2(cos(theta), sin(theta)) * r);
    lit += texture(smap, vec3(proj.xy + ofs, proj.z - bias));
  }
  return lit / 9.0;
}

float sampleShadowCsm(vec3 n, vec3 sunDir) {
  if (uShadowsEnabled < 0.5) return 1.0;

  float vis = 1.0;
  float c0 = -1.0;
  if (uHasCsm0 > 0.5) {
    c0 = sampleCascadePcf(uShadowMap0, vLightPos0, uShadowTexel0, n, sunDir);
  }
  float c1 = sampleCascadePcf(uShadowMap1, vLightPos1, uShadowTexel1, n, sunDir);

  if (c0 >= 0.0 && c1 >= 0.0) {
    // Smoothly fade near cascade border into wide cascade
    vec3 p0 = (vLightPos0.xyz / max(vLightPos0.w, 0.0001)) * 0.5 + 0.5;
    float edge = max(abs(p0.x - 0.5), abs(p0.y - 0.5)) * 2.0;
    float blend = smoothstep(0.76, 0.96, edge);
    vis = mix(c0, c1, blend);
  } else if (c0 >= 0.0) {
    vis = c0;
  } else if (c1 >= 0.0) {
    vis = c1;
  }
  return mix(1.0 - uShadowStrength, 1.0, vis);
}

// Procedural PBR micro-bump normal derived via exact screen-space cotangent frame (dFdx/dFdy)!
vec3 computeAtlasMicroNormal(vec3 n, vec2 uv, vec2 uvMin, vec2 uvMax, float strength) {
  if (uPbrDetail < 0.5 || strength <= 0.001) return n;
  vec2 stepU = vec2(uPixelSize, 0.0);
  vec2 stepV = vec2(0.0, uPixelSize);
  vec3 lumaW = vec3(0.299, 0.587, 0.114);
  float hL = dot(texture(uAtlas, clamp(uv - stepU, uvMin, uvMax)).rgb, lumaW);
  float hR = dot(texture(uAtlas, clamp(uv + stepU, uvMin, uvMax)).rgb, lumaW);
  float hD = dot(texture(uAtlas, clamp(uv - stepV, uvMin, uvMax)).rgb, lumaW);
  float hU = dot(texture(uAtlas, clamp(uv + stepV, uvMin, uvMax)).rgb, lumaW);
  float dx = (hL - hR) * strength;
  float dy = (hD - hU) * strength;

  vec3 dp1 = dFdx(vWorldPos);
  vec3 dp2 = dFdy(vWorldPos);
  vec2 duv1 = dFdx(vUv);
  vec2 duv2 = dFdy(vUv);
  vec3 dp2perp = cross(dp2, n);
  vec3 dp1perp = cross(n, dp1);
  vec3 T = dp2perp * duv1.x + dp1perp * duv2.x;
  vec3 B = dp2perp * duv1.y + dp1perp * duv2.y;
  float invMax = inversesqrt(max(dot(T, T), dot(B, B)) + 1e-8);
  return normalize(n + (T * dx + B * dy) * invMax);
}

void main() {
  // Exact 16-pixel texel spacing on greedy quads + live vertical sprite-strip GPU animation!
  float frames = max(1.0, vAnimFrames);
  float frameSpan = vUvLimit.w - vUvLimit.y;
  float frameIdx = (frames > 1.5) ? floor(mod(uTime * 10.0, frames)) : 0.0;
  float animOffV = frameIdx * frameSpan;

  vec2 limMin = vec2(vUvLimit.x, vUvLimit.y + animOffV);
  vec2 limMax = vec2(vUvLimit.z, vUvLimit.w + animOffV);
  vec2 uvMin = limMin + vec2(0.5) * uPixelSize;
  vec2 uvMax = limMax - vec2(0.5) * uPixelSize;
  vec2 uv = (vTiled > 0.5)
    ? clamp(mix(limMin, limMax, fract(vUv)), uvMin, uvMax)
    : clamp(vec2(vUv.x, vUv.y + animOffV), uvMin, uvMax);

  vec4 texColor = texture(uAtlas, uv);
  if (texColor.a < 0.05) discard;

  vec3 n = normalize(vNormal);
  vec3 sunDir = normalize(uSunDir);
  vec3 viewDir = normalize(uCameraPos - vWorldPos);
  vec3 albedo = pow(max(texColor.rgb * vTintColor, vec3(0.0)), vec3(2.1));

  bool isEmissive = vMaterial > 0.5 && vMaterial < 1.5;
  bool isWater = vMaterial > 1.5 && vMaterial < 2.5;
  bool isFoliage = vMaterial > 2.5 && vMaterial < 3.5;
  bool isGlass = vMaterial > 3.5 && vMaterial < 4.5;
  bool isMetallic = vMaterial > 4.5;
  int flagsInt = int(vMatFlags + 0.5);
  bool noShade = (flagsInt & 1) != 0;
  bool isRedstoneGlow = (flagsInt & 2) != 0;
  bool isBubbleCol = (flagsInt & 4) != 0;

  float alpha = texColor.a;
  vec3 outColor;

  if (isWater && uWaterEffects > 0.5) {
    vec2 p = vWorldPos.xz;
    float w1 = sin(p.x * 2.1 + uTime * 2.1 + cos(p.y * 1.4 - uTime * 1.4));
    float w2 = cos(p.y * 2.6 - uTime * 1.8 + sin(p.x * 1.7 + uTime * 1.2));
    float w3 = sin((p.x + p.y) * 3.8 + uTime * 2.7) * 0.35;
    vec3 wn = normalize(n + vec3((w1 + w3) * 0.065, 0.0, (w2 - w3) * 0.065));
    float ndl = max(dot(wn, sunDir), 0.0);
    float shadow = sampleShadowCsm(n, sunDir);
    float fresnel = pow(1.0 - max(dot(wn, viewDir), 0.0), 3.4);
    vec3 reflDir = reflect(-viewDir, wn);
    vec3 skyRefl = mix(uSkyHorizon, uSkyTop, pow(clamp(reflDir.y, 0.0, 1.0), 0.55));
    vec3 halfVec = normalize(sunDir + viewDir);
    float spec = pow(max(dot(wn, halfVec), 0.0), 96.0) * 1.45 * shadow;
    vec3 deepWater = mix(albedo * 0.52, uWaterTint, 0.65);
    if (isBubbleCol) {
      float foam = 0.5 + 0.5 * sin(vWorldPos.y * 9.0 - uTime * 8.0 + p.x * 4.0);
      deepWater = mix(deepWater, vec3(0.45, 0.85, 1.0), foam * 0.32);
    }
    vec3 waterBase = deepWater * (
      uAmbientSky * uAmbientIntensity * (0.45 + 0.55 * vSkyLight)
      + uSunColor * uSunIntensity * ndl * shadow * 0.55
      + vBlockLight * uBlockLightBoost
    );
    outColor = mix(waterBase, skyRefl, clamp(fresnel * 0.78 + 0.14, 0.0, 0.88)) + uSunColor * spec;
    alpha = clamp(max(alpha, 0.60 + fresnel * 0.24), 0.0, 0.90);
  } else if (isEmissive) {
    float pulse = 0.96 + 0.04 * sin(uTime * 3.0 + dot(vWorldPos, vec3(1.7, 2.3, 1.1)));
    float emitScale = mix(0.65, uEmissiveBoost, clamp(vEmissiveBoost > 0.01 ? vEmissiveBoost : 1.0, 0.0, 1.0));
    vec3 emitTint = mix(vec3(1.0), max(vBlockLight, vec3(0.45)), 0.35);
    outColor = albedo * emitTint * emitScale * pulse;
  } else {
    float distToCam = length(uCameraPos - vWorldPos);
    float bumpFade = 1.0 - smoothstep(28.0, 75.0, distToCam);
    float bumpStrength = (isFoliage || isGlass || noShade) ? 0.0 : (isMetallic ? 0.38 : 0.52) * bumpFade;
    vec3 microN = computeAtlasMicroNormal(n, uv, uvMin, uvMax, bumpStrength);

    float rawNdl = dot(microN, sunDir);
    float ndl = max(rawNdl, 0.0);
    float wrapNdl = max((rawNdl + 0.15) / 1.15, 0.0);
    float shadow = sampleShadowCsm(n, sunDir);
    float skyGate = smoothstep(0.18, 0.72, vSkyLight);

    vec3 direct = uSunColor * uSunIntensity * (isFoliage ? wrapNdl : ndl) * shadow * skyGate;
    if (isFoliage) {
      float back = pow(max(dot(-viewDir, sunDir), 0.0), 3.0) * 0.36 * shadow * skyGate;
      direct += uSunColor * uSunIntensity * back;
    }

    float hemi = microN.y * 0.5 + 0.5;
    float faceShape = noShade ? 1.0 : (0.92 + abs(n.z) * 0.05 + n.y * 0.06);
    vec3 ambient = mix(uAmbientGround, uAmbientSky, hemi) * uAmbientIntensity * (0.28 + 0.72 * vSkyLight) * faceShape;

    vec3 blockCurve = vBlockLight * vBlockLight * 0.35 + vBlockLight * 0.78;
    vec3 blockGlow = blockCurve * uBlockLightBoost;

    float ao = mix(1.0, vAo, isGlass || noShade ? 0.15 : 0.92);
    vec3 lit = (ambient + direct) * ao + blockGlow * (0.72 + 0.28 * ao);
    lit = lit / (vec3(1.0) + max(lit - vec3(0.92), vec3(0.0)) * 0.65);
    outColor = albedo * min(lit, vec3(1.16));

    // Crisp crimson self-illumination for powered redstone dust, repeaters, comparators, observers, & powered rails!
    if (isRedstoneGlow && vEmissiveBoost > 0.02) {
      float redness = clamp((texColor.r * vTintColor.r) - max(texColor.g * vTintColor.g, texColor.b * vTintColor.b) * 0.75, 0.0, 1.0);
      float mask = noShade ? 1.0 : smoothstep(0.12, 0.45, redness);
      vec3 redEmit = mix(albedo, vec3(1.0, 0.09, 0.05), 0.55) * (0.65 + vEmissiveBoost * 1.45) * mask;
      outColor = max(outColor, redEmit);
    }

    // Tactile PBR specular & sky Fresnel sheen on metallic/polished/glass surfaces
    if (uPbrDetail > 0.5 && (isMetallic || isGlass)) {
      vec3 halfVec = normalize(sunDir + viewDir);
      float shininess = isGlass ? 64.0 : 38.0;
      float specAmt = isGlass ? 0.38 : 0.26;
      float spec = pow(max(dot(microN, halfVec), 0.0), shininess) * specAmt * shadow * skyGate;
      float fresnel = pow(1.0 - max(dot(microN, viewDir), 0.0), 3.5) * (isGlass ? 0.28 : 0.14) * skyGate;
      vec3 specTint = isMetallic ? mix(vec3(1.0), albedo * 1.4, 0.45) : vec3(1.0);
      outColor += uSunColor * specTint * spec + uSkyHorizon * fresnel * 0.65;
    }
  }

  if (uFogEnabled > 0.5 && uFogEnd > uFogStart) {
    float dist = length(uCameraPos - vWorldPos);
    float fogAmt = smoothstep(uFogStart, uFogEnd, dist) * 0.78;
    outColor = mix(outColor, uFogColor, clamp(fogAmt, 0.0, 0.78));
  }

  fragColor = vec4(outColor * uHdrScale, alpha);
}
`;

export const FLAT2_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec2 aUv;
layout(location = 2) in vec4 aUvLimit;
layout(location = 3) in vec4 aColorTile;
layout(location = 4) in vec4 aNormMat;

uniform mat4 mView;
uniform mat4 mProj;

out vec2 vUv;
out vec4 vUvLimit;
out vec3 vTintColor;
out float vTiled;
out float vLighting;

void main() {
  gl_Position = mProj * mView * vec4(aPos, 1.0);
  vUv = aUv;
  vUvLimit = aUvLimit;
  vTintColor = aColorTile.rgb;
  vTiled = aColorTile.a;
  vec3 n = normalize(aNormMat.xyz);
  vLighting = n.y * 0.2 + abs(n.z) * 0.1 + 0.8;
}
`;

export const FLAT2_FS = `#version 300 es
precision highp float;

in vec2 vUv;
in vec4 vUvLimit;
in vec3 vTintColor;
in float vTiled;
in float vLighting;

uniform sampler2D uAtlas;
uniform float uPixelSize;

out vec4 fragColor;

void main() {
  vec2 uvMin = vUvLimit.xy + vec2(0.5) * uPixelSize;
  vec2 uvMax = vUvLimit.zw - vec2(0.5) * uPixelSize;
  vec2 uv = (vTiled > 0.5)
    ? clamp(mix(vUvLimit.xy, vUvLimit.zw, fract(vUv)), uvMin, uvMax)
    : clamp(vUv, uvMin, uvMax);
  vec4 texColor = texture(uAtlas, uv);
  if (texColor.a < 0.01) discard;
  fragColor = vec4(texColor.rgb * vTintColor * vLighting, texColor.a);
}
`;

export const POST2_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
out vec2 vUv;

void main() {
  vUv = aQuadPos * 0.5 + 0.5;
  gl_Position = vec4(aQuadPos, 0.0, 1.0);
}
`;

// Half-res Screen-Space Ambient Occlusion (reconstructs view pos & face normal from hardware depth!)
export const SSAO2_FS = `#version 300 es
precision highp float;

in vec2 vUv;
uniform sampler2D uDepthTex;
uniform mat4 mInvProj;
uniform mat4 mProj;
uniform vec2 uTexelSize;

out vec4 fragColor;

float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

vec3 viewPosFromDepth(vec2 uv, float depth) {
  vec4 ndc = vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  vec4 vp = mInvProj * ndc;
  return vp.xyz / max(abs(vp.w), 0.0001);
}

void main() {
  float d = texture(uDepthTex, vUv).r;
  if (d >= 0.9995) {
    fragColor = vec4(1.0);
    return;
  }

  vec3 pos = viewPosFromDepth(vUv, d);
  // Dual-sided finite-difference normal eliminates dark silhouette halos against sky!
  float dR = texture(uDepthTex, vUv + vec2(uTexelSize.x, 0.0)).r;
  float dL = texture(uDepthTex, vUv - vec2(uTexelSize.x, 0.0)).r;
  float dU = texture(uDepthTex, vUv + vec2(0.0, uTexelSize.y)).r;
  float dD = texture(uDepthTex, vUv - vec2(0.0, uTexelSize.y)).r;
  vec3 posR = viewPosFromDepth(vUv + vec2(uTexelSize.x, 0.0), dR);
  vec3 posL = viewPosFromDepth(vUv - vec2(uTexelSize.x, 0.0), dL);
  vec3 posU = viewPosFromDepth(vUv + vec2(0.0, uTexelSize.y), dU);
  vec3 posD = viewPosFromDepth(vUv - vec2(0.0, uTexelSize.y), dD);
  vec3 dX = abs(posR.z - pos.z) < abs(pos.z - posL.z) ? (posR - pos) : (pos - posL);
  vec3 dY = abs(posU.z - pos.z) < abs(pos.z - posD.z) ? (posU - pos) : (pos - posD);
  vec3 normal = normalize(cross(dX, dY));

  // Scale radius mildly with distance so both cozy interiors and large halls get crisp contact shadows
  float radius = clamp(-pos.z * 0.045, 0.35, 1.35);
  float angle = ign(gl_FragCoord.xy) * 6.2831853;
  float ca = cos(angle);
  float sa = sin(angle);
  mat2 rot = mat2(ca, -sa, sa, ca);

  vec3 up = abs(normal.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 T = normalize(cross(up, normal));
  vec3 B = cross(normal, T);

  float occ = 0.0;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float r = sqrt((fi + 0.5) / 8.0);
    float theta = fi * 2.39996323;
    vec2 disk = rot * (vec2(cos(theta), sin(theta)) * r);
    float zLift = sqrt(max(0.08, 1.0 - dot(disk, disk)));
    vec3 dir = T * disk.x + B * disk.y + normal * zLift;
    vec3 samplePos = pos + dir * radius * (0.28 + 0.72 * r);

    vec4 clip = mProj * vec4(samplePos, 1.0);
    vec2 suv = (clip.xy / max(abs(clip.w), 0.0001)) * 0.5 + 0.5;
    if (suv.x < 0.001 || suv.x > 0.999 || suv.y < 0.001 || suv.y > 0.999) continue;

    float sd = texture(uDepthTex, suv).r;
    if (sd >= 0.9995) continue;
    vec3 realPos = viewPosFromDepth(suv, sd);

    float dz = realPos.z - samplePos.z;
    float rangeCheck = smoothstep(0.0, 1.0, radius / max(abs(pos.z - realPos.z), 0.001));
    if (dz > 0.035 && dz < radius * 1.4) {
      occ += rangeCheck;
    }
  }

  float ao = 1.0 - (occ / 8.0) * 0.52;
  fragColor = vec4(clamp(ao, 0.45, 1.0), 0.0, 0.0, 1.0);
}
`;

export const SSAO_BLUR2_FS = `#version 300 es
precision highp float;

in vec2 vUv;
uniform sampler2D uAoTex;
uniform sampler2D uDepthTex;
uniform mat4 mInvProj;
uniform vec2 uDir;

out vec4 fragColor;

float linearZ(vec2 uv, float depth) {
  vec4 p = mInvProj * vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  return abs(p.z / max(abs(p.w), 0.0001));
}

void main() {
  float centerD = texture(uDepthTex, vUv).r;
  if (centerD >= 0.9995) {
    fragColor = vec4(1.0);
    return;
  }
  float centerZ = linearZ(vUv, centerD);
  float sum = texture(uAoTex, vUv).r * 0.30;
  float wSum = 0.30;
  for (int i = -2; i <= 2; i++) {
    if (i == 0) continue;
    vec2 uv = vUv + uDir * float(i);
    float d = texture(uDepthTex, uv).r;
    if (d >= 0.9995) continue;
    float z = linearZ(uv, d);
    float w = exp(-abs(z - centerZ) * 2.4) * (abs(i) == 1 ? 0.22 : 0.13);
    sum += texture(uAoTex, uv).r * w;
    wSum += w;
  }
  fragColor = vec4(sum / max(wSum, 0.001), 0.0, 0.0, 1.0);
}
`;

export const BLOOM_BRIGHT2_FS = `#version 300 es
precision highp float;

in vec2 vUv;
uniform sampler2D uScene;
uniform float uThreshold;
uniform float uInvHdrScale;

out vec4 fragColor;

void main() {
  vec3 c = texture(uScene, vUv).rgb * uInvHdrScale;
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float soft = smoothstep(uThreshold, uThreshold + 0.45, lum);
  fragColor = vec4(c * soft / uInvHdrScale, 1.0);
}
`;

export const BLUR2_FS = `#version 300 es
precision highp float;

in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uDir;

out vec4 fragColor;

void main() {
  vec3 sum = texture(uTex, vUv).rgb * 0.227027;
  sum += texture(uTex, vUv + uDir * 1.3846).rgb * 0.316216;
  sum += texture(uTex, vUv - uDir * 1.3846).rgb * 0.316216;
  sum += texture(uTex, vUv + uDir * 3.2307).rgb * 0.070270;
  sum += texture(uTex, vUv - uDir * 3.2307).rgb * 0.070270;
  fragColor = vec4(sum, 1.0);
}
`;

export const COMPOSITE2_FS = `#version 300 es
precision highp float;

in vec2 vUv;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform sampler2D uSsao;
uniform sampler2D uDepthTex;
uniform float uInvHdrScale;
uniform float uSsaoEnabled;
uniform float uBloomStrength;
uniform float uExposure;
uniform float uSaturation;
uniform float uVignette;
uniform float uSunShaftsEnabled;
uniform vec2 uSunScreenPos;
uniform float uSunVisibility;
uniform vec3 uSunColor;

out vec4 fragColor;

float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

vec3 acesToneMap(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
  vec3 sceneHdr = texture(uScene, vUv).rgb * uInvHdrScale;
  float depth = texture(uDepthTex, vUv).r;

  // Apply half-res SSAO only to non-sky geometry & gently protect bright emissive lights
  if (uSsaoEnabled > 0.5 && depth < 0.9995) {
    float ao = texture(uSsao, vUv).r;
    float lum = dot(sceneHdr, vec3(0.2126, 0.7152, 0.0722));
    float emitProtect = smoothstep(1.15, 1.85, lum);
    sceneHdr *= mix(ao, 1.0, emitProtect);
  }

  // Subtle screen-space radial volumetric sun shafts streaming past silhouettes/arches
  vec3 shaftCol = vec3(0.0);
  if (uSunShaftsEnabled > 0.5 && uSunVisibility > 0.01) {
    vec2 delta = (vUv - uSunScreenPos) * (1.0 / 16.0) * 0.72;
    vec2 suv = vUv - delta * ign(gl_FragCoord.xy);
    float decay = 1.0;
    float accum = 0.0;
    for (int i = 0; i < 16; i++) {
      suv -= delta;
      if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) break;
      float sd = texture(uDepthTex, suv).r;
      accum += (sd >= 0.999 ? 1.0 : 0.0) * decay;
      decay *= 0.90;
    }
    float distFade = exp(-length((vUv - uSunScreenPos) * vec2(1.4, 1.0)) * 2.1);
    shaftCol = uSunColor * (accum / 16.0) * distFade * uSunVisibility * 0.22;
  }

  vec3 bloomHdr = texture(uBloom, vUv).rgb * uInvHdrScale * uBloomStrength;
  vec3 hdr = (sceneHdr + bloomHdr + shaftCol) * uExposure;
  vec3 col = acesToneMap(hdr);

  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(luma), col, uSaturation);

  vec2 centered = vUv - 0.5;
  float vig = 1.0 - dot(centered, centered) * uVignette * 2.1;
  col *= clamp(vig, 0.68, 1.0);

  col = pow(max(col, vec3(0.0)), vec3(1.0 / 2.2));
  col += vec3((ign(gl_FragCoord.xy) - 0.5) / 255.0);
  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
