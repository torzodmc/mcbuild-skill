// Pure WebGL 1 GLSL ES 1.00 shaders for MCBuild Studio & standalone offline view_<slug>.html.
// Zero external dependencies, works under file:// and integrated/software GPUs.

export const SHADOW_VS = `
  attribute vec4 vertPos;
  attribute vec2 texCoord;
  attribute vec4 texLimit;
  attribute vec2 aSkyAo;
  attribute float aMaterial;

  uniform mat4 mLightVP;

  varying highp vec2 vTexCoord;
  varying highp vec4 vTexLimit;
  varying highp float vDepth;
  varying highp float vMaterial;

  void main(void) {
    vec4 clipPos = mLightVP * vertPos;
    gl_Position = clipPos;
    vTexCoord = texCoord;
    vTexLimit = texLimit;
    vDepth = clipPos.z * 0.5 + 0.5;
    vMaterial = aMaterial;
  }
`;

export const SHADOW_FS = `
  precision highp float;
  varying highp vec2 vTexCoord;
  varying highp vec4 vTexLimit;
  varying highp float vDepth;
  varying highp float vMaterial;

  uniform sampler2D sampler;
  uniform highp float pixelSize;

  vec4 packDepth(float v) {
    vec3 enc = vec3(1.0, 255.0, 65025.0) * clamp(v, 0.0, 0.999999);
    enc = fract(enc);
    enc -= enc.yzz * vec3(1.0 / 255.0, 1.0 / 255.0, 0.0);
    return vec4(enc, 1.0);
  }

  void main(void) {
    // Let sunlight pass cleanly through water (2.0) and glass (4.0)
    if ((vMaterial > 1.5 && vMaterial < 2.5) || vMaterial > 3.5) {
      discard;
    }
    vec4 texColor = texture2D(sampler, clamp(
      vTexCoord,
      vTexLimit.xy + vec2(0.5, 0.5) * pixelSize,
      vTexLimit.zw - vec2(0.5, 0.5) * pixelSize
    ));
    if (texColor.a < 0.45) discard;
    gl_FragColor = packDepth(vDepth);
  }
`;

export const SKY_VS = `
  attribute vec2 aQuadPos;
  uniform mat4 mInvVPNoTrans;
  varying highp vec3 vRayDir;

  void main(void) {
    gl_Position = vec4(aQuadPos, 0.9999, 1.0);
    vec4 farPt = mInvVPNoTrans * vec4(aQuadPos, 1.0, 1.0);
    vRayDir = farPt.xyz / max(abs(farPt.w), 0.0001);
  }
`;

export const SKY_FS = `
  precision highp float;
  varying highp vec3 vRayDir;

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

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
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

  void main(void) {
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

    // Sun / moon glow + crisp disc
    float sunDot = max(dot(rd, normalize(uSunDir)), 0.0);
    float haloWide = pow(sunDot, 6.0) * 0.28;
    float haloTight = pow(sunDot, 48.0) * 0.55;
    float disc = smoothstep(0.9978, 0.9990, sunDot) * 2.1;
    col += uSunColor * (haloWide + haloTight + disc) * smoothstep(-0.08, 0.06, h);

    // Subtle twinkling stars in night/sunset skies
    if (uStarStrength > 0.01 && h > 0.02) {
      vec2 sp = floor((rd.xz / (h + 0.16)) * 120.0);
      float s = hash21(sp);
      if (s > 0.992) {
        float twinkle = 0.65 + 0.35 * sin(uTime * 1.8 + s * 628.0);
        float horizonFade = smoothstep(0.02, 0.28, h);
        col += vec3(0.85, 0.91, 1.0) * ((s - 0.992) / 0.008) * 0.95 * twinkle * uStarStrength * horizonFade;
      }
    }

    // Stylized drifting FBM cloud layer
    if (uCloudOpacity > 0.01 && h > 0.03) {
      vec2 cloudUv = (rd.xz / (h + 0.12)) * 1.35 + vec2(uTime * 0.018, uTime * 0.009);
      float c = fbm(cloudUv);
      float cMask = smoothstep(0.46, 0.78, c);
      float hFade = smoothstep(0.03, 0.22, h);
      float lit = 0.72 + 0.38 * pow(sunDot, 3.0);
      vec3 cloudCol = uCloudTint * lit;
      col = mix(col, cloudCol, cMask * uCloudOpacity * hFade);
    }

    // Dither inside RGBA8 HDR buffer to completely eliminate dark sky contour banding
    float dither = (ign(gl_FragCoord.xy) - 0.5) / 255.0 * 2.2;
    gl_FragColor = vec4(max(col * uHdrScale + vec3(dither), vec3(0.0)), 1.0);
  }
`;

export const VOXEL_VS = `
  attribute vec4 vertPos;
  attribute vec2 texCoord;
  attribute vec4 texLimit;
  attribute vec3 vertColor;
  attribute vec3 normal;
  attribute vec3 aBlockLight;
  attribute vec2 aSkyAo;
  attribute float aMaterial;

  uniform mat4 mView;
  uniform mat4 mProj;
  uniform mat4 mLightVP;

  varying highp vec3 vWorldPos;
  varying highp vec2 vTexCoord;
  varying highp vec4 vTexLimit;
  varying highp vec3 vTintColor;
  varying highp vec3 vNormal;
  varying highp vec3 vBlockLight;
  varying highp float vSkyLight;
  varying highp float vAo;
  varying highp float vMaterial;
  varying highp vec4 vLightPos;

  void main(void) {
    vec4 wp = vertPos;
    vWorldPos = wp.xyz;
    gl_Position = mProj * mView * wp;
    vTexCoord = texCoord;
    vTexLimit = texLimit;
    vTintColor = vertColor;
    vNormal = normal;
    vBlockLight = aBlockLight;
    vSkyLight = aSkyAo.x;
    vAo = aSkyAo.y;
    vMaterial = aMaterial;
    vLightPos = mLightVP * wp;
  }
`;

export const VOXEL_FS = `
  precision highp float;

  varying highp vec3 vWorldPos;
  varying highp vec2 vTexCoord;
  varying highp vec4 vTexLimit;
  varying highp vec3 vTintColor;
  varying highp vec3 vNormal;
  varying highp vec3 vBlockLight;
  varying highp float vSkyLight;
  varying highp float vAo;
  varying highp float vMaterial;
  varying highp vec4 vLightPos;

  uniform sampler2D sampler;
  uniform sampler2D uShadowMap;
  uniform highp float pixelSize;
  uniform highp float uShadowTexel;
  uniform float uShadowsEnabled;
  uniform float uShadowStrength;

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
  uniform vec3 uWaterTint;
  uniform float uTime;
  uniform float uHdrScale;

  float unpackDepth(vec4 rgba) {
    return dot(rgba.rgb, vec3(1.0, 1.0 / 255.0, 1.0 / 65025.0));
  }

  float sampleShadowPcf(vec3 n, vec3 sunDir) {
    if (uShadowsEnabled < 0.5) return 1.0;
    vec3 proj = vLightPos.xyz / max(vLightPos.w, 0.0001);
    proj = proj * 0.5 + 0.5;
    if (proj.x < 0.002 || proj.x > 0.998 || proj.y < 0.002 || proj.y > 0.998 || proj.z > 0.999) {
      return 1.0;
    }
    float ndl = max(dot(n, sunDir), 0.0);
    float bias = max(0.0022 * (1.0 - ndl), 0.0009);
    float lit = 0.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 uv = proj.xy + vec2(float(x), float(y)) * uShadowTexel;
        float closest = unpackDepth(texture2D(uShadowMap, uv));
        lit += (proj.z - bias <= closest) ? 1.0 : 0.0;
      }
    }
    return mix(1.0 - uShadowStrength, 1.0, lit / 9.0);
  }

  void main(void) {
    vec2 uv = clamp(
      vTexCoord,
      vTexLimit.xy + vec2(0.5, 0.5) * pixelSize,
      vTexLimit.zw - vec2(0.5, 0.5) * pixelSize
    );
    vec4 texColor = texture2D(sampler, uv);
    if (texColor.a < 0.05) discard;

    vec3 n = normalize(vNormal);
    vec3 sunDir = normalize(uSunDir);
    vec3 viewDir = normalize(uCameraPos - vWorldPos);
    vec3 albedo = texColor.rgb * vTintColor;
    // Linearize albedo from sRGB so lighting math stays natural & punchy
    albedo = pow(max(albedo, vec3(0.0)), vec3(2.1));

    bool isEmissive = vMaterial > 0.5 && vMaterial < 1.5;
    bool isWater = vMaterial > 1.5 && vMaterial < 2.5;
    bool isFoliage = vMaterial > 2.5 && vMaterial < 3.5;
    bool isGlass = vMaterial > 3.5;

    float alpha = texColor.a;

    // Animated water surface normal + sky Fresnel reflection
    vec3 outColor;
    if (isWater && uWaterEffects > 0.5) {
      vec2 p = vWorldPos.xz;
      float w1 = sin(p.x * 2.1 + uTime * 2.2 + cos(p.y * 1.4 - uTime * 1.5));
      float w2 = cos(p.y * 2.7 - uTime * 1.9 + sin(p.x * 1.8 + uTime * 1.3));
      vec3 wn = normalize(n + vec3(w1 * 0.08, 0.0, w2 * 0.08));
      float ndl = max(dot(wn, sunDir), 0.0);
      float shadow = sampleShadowPcf(n, sunDir);
      float fresnel = pow(1.0 - max(dot(wn, viewDir), 0.0), 3.2);
      vec3 reflDir = reflect(-viewDir, wn);
      vec3 skyRefl = mix(uSkyHorizon, uSkyTop, pow(clamp(reflDir.y, 0.0, 1.0), 0.6));
      vec3 halfVec = normalize(sunDir + viewDir);
      float spec = pow(max(dot(wn, halfVec), 0.0), 72.0) * 1.35 * shadow;
      vec3 deepWater = mix(albedo * 0.55, uWaterTint, 0.62);
      vec3 waterBase = deepWater * (uAmbientSky * uAmbientIntensity * (0.45 + 0.55 * vSkyLight) + uSunColor * uSunIntensity * ndl * shadow * 0.55 + vBlockLight * uBlockLightBoost);
      outColor = mix(waterBase, skyRefl, clamp(fresnel * 0.72 + 0.12, 0.0, 0.85)) + uSunColor * spec;
      alpha = clamp(max(alpha, 0.62 + fresnel * 0.25), 0.0, 0.94);
    } else if (isEmissive) {
      // Glowing lanterns, torches, lava, sea lanterns, froglights feed the bloom pass
      float pulse = 0.96 + 0.04 * sin(uTime * 3.1 + dot(vWorldPos, vec3(1.7, 2.3, 1.1)));
      vec3 emitTint = mix(vec3(1.0), max(vBlockLight, vec3(0.45)), 0.35);
      outColor = albedo * emitTint * uEmissiveBoost * pulse;
    } else {
      float rawNdl = dot(n, sunDir);
      // Slight wrap diffuse for soft natural voxel readability
      float ndl = max(rawNdl, 0.0);
      float wrapNdl = max((rawNdl + 0.15) / 1.15, 0.0);
      float shadow = sampleShadowPcf(n, sunDir);

      // Gate direct sunlight by sky exposure so sealed dark interiors stay cozy & shadowed
      float skyGate = smoothstep(0.18, 0.72, vSkyLight);
      vec3 direct = uSunColor * uSunIntensity * (isFoliage ? wrapNdl : ndl) * shadow * skyGate;

      // Subtle foliage sun backlighting (subsurface approximation)
      if (isFoliage) {
        float back = pow(max(dot(-viewDir, sunDir), 0.0), 3.0) * 0.38 * shadow * skyGate;
        direct += uSunColor * uSunIntensity * back;
      }

      // Cool sky / warm ground hemisphere bounce + subtle directional voxel shaping
      float hemi = n.y * 0.5 + 0.5;
      float faceShape = 0.92 + abs(n.z) * 0.05 + n.y * 0.06;
      vec3 ambient = mix(uAmbientGround, uAmbientSky, hemi) * uAmbientIntensity * (0.28 + 0.72 * vSkyLight) * faceShape;

      // Colored local block light (lanterns, torches, soul fire, froglights, lava)
      vec3 blockCurve = vBlockLight * vBlockLight * 0.35 + vBlockLight * 0.78;
      vec3 blockGlow = blockCurve * uBlockLightBoost;

      float ao = mix(1.0, vAo, isGlass ? 0.25 : 0.92);
      // Softly compress non-emissive peak irradiance so bright white blocks (calcite/quartz/snow)
      // stay crisp and clean without ever triggering emissive bloom glow!
      vec3 lit = (ambient + direct) * ao + blockGlow * (0.72 + 0.28 * ao);
      lit = lit / (vec3(1.0) + max(lit - vec3(0.92), vec3(0.0)) * 0.65);
      outColor = albedo * min(lit, vec3(1.16));

      if (isGlass) {
        vec3 halfVec = normalize(sunDir + viewDir);
        float spec = pow(max(dot(n, halfVec), 0.0), 48.0) * 0.42 * skyGate;
        float fresnel = pow(1.0 - max(dot(n, viewDir), 0.0), 3.0) * 0.28;
        outColor += uSunColor * spec + uSkyHorizon * fresnel;
      }
    }

    // Scale-aware horizon fog so both 20-block cottages and 500-block castles stay crisp
    if (uFogEnabled > 0.5 && uFogEnd > uFogStart) {
      float dist = length(uCameraPos - vWorldPos);
      float fogAmt = smoothstep(uFogStart, uFogEnd, dist) * 0.78;
      outColor = mix(outColor, uFogColor, clamp(fogAmt, 0.0, 0.78));
    }

    gl_FragColor = vec4(outColor * uHdrScale, alpha);
  }
`;

export const POST_VS = `
  attribute vec2 aQuadPos;
  varying highp vec2 vUv;
  void main(void) {
    vUv = aQuadPos * 0.5 + 0.5;
    gl_Position = vec4(aQuadPos, 0.0, 1.0);
  }
`;

export const BLOOM_BRIGHT_FS = `
  precision highp float;
  varying highp vec2 vUv;
  uniform sampler2D uScene;
  uniform float uThreshold;

  void main(void) {
    vec3 c = texture2D(uScene, vUv).rgb * 2.5;
    float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
    float soft = smoothstep(uThreshold, uThreshold + 0.45, lum);
    gl_FragColor = vec4(min(c * soft * 0.4, vec3(1.0)), 1.0);
  }
`;

export const BLUR_FS = `
  precision highp float;
  varying highp vec2 vUv;
  uniform sampler2D uTex;
  uniform vec2 uDir;

  void main(void) {
    vec3 sum = texture2D(uTex, vUv).rgb * 0.227027;
    sum += texture2D(uTex, vUv + uDir * 1.3846).rgb * 0.316216;
    sum += texture2D(uTex, vUv - uDir * 1.3846).rgb * 0.316216;
    sum += texture2D(uTex, vUv + uDir * 3.2307).rgb * 0.070270;
    sum += texture2D(uTex, vUv - uDir * 3.2307).rgb * 0.070270;
    gl_FragColor = vec4(sum, 1.0);
  }
`;

export const COMPOSITE_FS = `
  precision highp float;
  varying highp vec2 vUv;
  uniform sampler2D uScene;
  uniform sampler2D uBloom;
  uniform float uBloomStrength;
  uniform float uExposure;
  uniform float uSaturation;
  uniform float uVignette;

  vec3 acesToneMap(vec3 x) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  float ign(vec2 p) {
    return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
  }

  void main(void) {
    vec3 hdr = texture2D(uScene, vUv).rgb * 2.5 + texture2D(uBloom, vUv).rgb * 2.5 * uBloomStrength;
    hdr *= uExposure;
    vec3 col = acesToneMap(hdr);

    float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = mix(vec3(luma), col, uSaturation);

    // Subtle filmic vignette
    vec2 centered = vUv - 0.5;
    float vig = 1.0 - dot(centered, centered) * uVignette * 2.1;
    col *= clamp(vig, 0.65, 1.0);

    // Gamma encode linear -> sRGB with gentle anti-banding dither
    col = pow(max(col, vec3(0.0)), vec3(1.0 / 2.2));
    col += vec3((ign(gl_FragCoord.xy) - 0.5) / 255.0);
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

export const FLAT_VS = `
  attribute vec4 vertPos;
  attribute vec2 texCoord;
  attribute vec4 texLimit;
  attribute vec3 vertColor;
  attribute vec3 normal;

  uniform mat4 mView;
  uniform mat4 mProj;

  varying highp vec2 vTexCoord;
  varying highp vec4 vTexLimit;
  varying highp vec3 vTintColor;
  varying highp float vLighting;

  void main(void) {
    gl_Position = mProj * mView * vertPos;
    vTexCoord = texCoord;
    vTexLimit = texLimit;
    vTintColor = vertColor;
    vLighting = normal.y * 0.2 + abs(normal.z) * 0.1 + 0.8;
  }
`;

export const FLAT_FS = `
  precision highp float;
  varying highp vec2 vTexCoord;
  varying highp vec4 vTexLimit;
  varying highp vec3 vTintColor;
  varying highp float vLighting;

  uniform sampler2D sampler;
  uniform highp float pixelSize;

  void main(void) {
    vec4 texColor = texture2D(sampler, clamp(
      vTexCoord,
      vTexLimit.xy + vec2(0.5, 0.5) * pixelSize,
      vTexLimit.zw - vec2(0.5, 0.5) * pixelSize
    ));
    if (texColor.a < 0.01) discard;
    gl_FragColor = vec4(texColor.rgb * vTintColor * vLighting, texColor.a);
  }
`;
