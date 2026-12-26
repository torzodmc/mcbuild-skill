export type ShaderPresetId =
  | 'golden_hour'
  | 'daylight'
  | 'sunset'
  | 'moonlight'
  | 'overcast'
  | 'studio_flat';

export type ShadowQuality = 'off' | 'soft' | 'crisp';

export interface ShaderSettings {
  preset: ShaderPresetId;
  sunAzimuthOffset: number; // degrees (-180..180)
  sunElevationOffset: number; // degrees (-35..35)
  shadowQuality: ShadowQuality;
  bloom: boolean;
  clouds: boolean;
  fog: boolean;
  waterEffects: boolean;
  ssao: boolean;
  pbrDetail: boolean;
  sunShafts: boolean;
}

export interface ShaderPresetConfig {
  id: ShaderPresetId;
  label: string;
  shortLabel: string;
  isFlat: boolean;
  sunAzimuthDeg: number;
  sunElevationDeg: number;
  sunColor: [number, number, number];
  sunIntensity: number;
  skyTop: [number, number, number];
  skyHorizon: [number, number, number];
  skyGround: [number, number, number];
  ambientSky: [number, number, number];
  ambientGround: [number, number, number];
  ambientIntensity: number;
  fogColor: [number, number, number];
  fogDensity: number;
  blockLightBoost: number;
  emissiveBoost: number;
  bloomStrength: number;
  bloomThreshold: number;
  exposure: number;
  saturation: number;
  vignette: number;
  starStrength: number;
  cloudOpacity: number;
  cloudTint: [number, number, number];
  shadowStrength: number;
  waterTint: [number, number, number];
}

export const SHADER_PRESETS: Record<ShaderPresetId, ShaderPresetConfig> = {
  golden_hour: {
    id: 'golden_hour',
    label: 'Golden Hour',
    shortLabel: 'Golden',
    isFlat: false,
    sunAzimuthDeg: 38,
    sunElevationDeg: 26,
    sunColor: [1.0, 0.84, 0.64],
    sunIntensity: 1.06,
    skyTop: [0.14, 0.29, 0.62],
    skyHorizon: [0.96, 0.64, 0.36],
    skyGround: [0.10, 0.13, 0.20],
    ambientSky: [0.54, 0.66, 0.90],
    ambientGround: [0.36, 0.28, 0.22],
    ambientIntensity: 0.42,
    fogColor: [0.89, 0.69, 0.51],
    fogDensity: 0.0042,
    blockLightBoost: 1.18,
    emissiveBoost: 1.95,
    bloomStrength: 0.16,
    bloomThreshold: 1.28,
    exposure: 1.0,
    saturation: 1.08,
    vignette: 0.16,
    starStrength: 0.0,
    cloudOpacity: 0.58,
    cloudTint: [1.0, 0.89, 0.76],
    shadowStrength: 0.62,
    waterTint: [0.12, 0.42, 0.52],
  },
  daylight: {
    id: 'daylight',
    label: 'Daylight',
    shortLabel: 'Day',
    isFlat: false,
    sunAzimuthDeg: 32,
    sunElevationDeg: 52,
    sunColor: [1.0, 0.96, 0.90],
    sunIntensity: 0.98,
    skyTop: [0.18, 0.46, 0.86],
    skyHorizon: [0.68, 0.84, 0.98],
    skyGround: [0.22, 0.28, 0.30],
    ambientSky: [0.64, 0.78, 0.98],
    ambientGround: [0.36, 0.36, 0.30],
    ambientIntensity: 0.48,
    fogColor: [0.69, 0.84, 0.96],
    fogDensity: 0.0032,
    blockLightBoost: 0.80,
    emissiveBoost: 1.65,
    bloomStrength: 0.10,
    bloomThreshold: 1.32,
    exposure: 0.98,
    saturation: 1.05,
    vignette: 0.12,
    starStrength: 0.0,
    cloudOpacity: 0.62,
    cloudTint: [0.98, 0.99, 1.0],
    shadowStrength: 0.54,
    waterTint: [0.14, 0.48, 0.66],
  },
  sunset: {
    id: 'sunset',
    label: 'Sunset Glow',
    shortLabel: 'Sunset',
    isFlat: false,
    sunAzimuthDeg: 58,
    sunElevationDeg: 14,
    sunColor: [1.0, 0.56, 0.34],
    sunIntensity: 1.12,
    skyTop: [0.12, 0.15, 0.38],
    skyHorizon: [0.96, 0.43, 0.28],
    skyGround: [0.12, 0.09, 0.13],
    ambientSky: [0.54, 0.46, 0.74],
    ambientGround: [0.32, 0.18, 0.16],
    ambientIntensity: 0.38,
    fogColor: [0.80, 0.41, 0.31],
    fogDensity: 0.0052,
    blockLightBoost: 1.45,
    emissiveBoost: 2.15,
    bloomStrength: 0.22,
    bloomThreshold: 1.24,
    exposure: 1.04,
    saturation: 1.10,
    vignette: 0.22,
    starStrength: 0.28,
    cloudOpacity: 0.64,
    cloudTint: [1.0, 0.62, 0.46],
    shadowStrength: 0.70,
    waterTint: [0.14, 0.26, 0.40],
  },
  moonlight: {
    id: 'moonlight',
    label: 'Moonlight',
    shortLabel: 'Night',
    isFlat: false,
    sunAzimuthDeg: -35,
    sunElevationDeg: 40,
    sunColor: [0.52, 0.68, 1.0],
    sunIntensity: 0.66,
    skyTop: [0.015, 0.032, 0.095],
    skyHorizon: [0.06, 0.105, 0.21],
    skyGround: [0.015, 0.025, 0.055],
    ambientSky: [0.17, 0.25, 0.44],
    ambientGround: [0.07, 0.08, 0.12],
    ambientIntensity: 0.30,
    fogColor: [0.07, 0.11, 0.20],
    fogDensity: 0.0058,
    blockLightBoost: 1.85,
    emissiveBoost: 2.35,
    bloomStrength: 0.30,
    bloomThreshold: 1.08,
    exposure: 1.14,
    saturation: 1.04,
    vignette: 0.24,
    starStrength: 1.0,
    cloudOpacity: 0.30,
    cloudTint: [0.30, 0.38, 0.55],
    shadowStrength: 0.66,
    waterTint: [0.05, 0.14, 0.26],
  },
  overcast: {
    id: 'overcast',
    label: 'Overcast Mist',
    shortLabel: 'Mist',
    isFlat: false,
    sunAzimuthDeg: 20,
    sunElevationDeg: 58,
    sunColor: [0.85, 0.89, 0.94],
    sunIntensity: 0.62,
    skyTop: [0.36, 0.42, 0.49],
    skyHorizon: [0.68, 0.73, 0.77],
    skyGround: [0.22, 0.25, 0.27],
    ambientSky: [0.66, 0.71, 0.76],
    ambientGround: [0.32, 0.34, 0.34],
    ambientIntensity: 0.68,
    fogColor: [0.64, 0.69, 0.74],
    fogDensity: 0.0072,
    blockLightBoost: 1.15,
    emissiveBoost: 1.75,
    bloomStrength: 0.12,
    bloomThreshold: 1.28,
    exposure: 0.98,
    saturation: 0.90,
    vignette: 0.14,
    starStrength: 0.0,
    cloudOpacity: 0.84,
    cloudTint: [0.80, 0.84, 0.88],
    shadowStrength: 0.26,
    waterTint: [0.18, 0.32, 0.38],
  },
  studio_flat: {
    id: 'studio_flat',
    label: 'Studio Flat',
    shortLabel: 'Flat',
    isFlat: true,
    sunAzimuthDeg: 35,
    sunElevationDeg: 50,
    sunColor: [1, 1, 1],
    sunIntensity: 0,
    skyTop: [0.055, 0.075, 0.115],
    skyHorizon: [0.055, 0.075, 0.115],
    skyGround: [0.055, 0.075, 0.115],
    ambientSky: [1, 1, 1],
    ambientGround: [1, 1, 1],
    ambientIntensity: 1,
    fogColor: [0.055, 0.075, 0.115],
    fogDensity: 0,
    blockLightBoost: 0,
    emissiveBoost: 0,
    bloomStrength: 0,
    bloomThreshold: 2,
    exposure: 1,
    saturation: 1,
    vignette: 0,
    starStrength: 0,
    cloudOpacity: 0,
    cloudTint: [1, 1, 1],
    shadowStrength: 0,
    waterTint: [0.2, 0.4, 0.7],
  },
};

export const SHADER_PRESET_ORDER: ShaderPresetId[] = [
  'golden_hour',
  'daylight',
  'sunset',
  'moonlight',
  'overcast',
  'studio_flat',
];

export const DEFAULT_SHADER_SETTINGS: ShaderSettings = {
  preset: 'golden_hour',
  sunAzimuthOffset: 0,
  sunElevationOffset: 0,
  shadowQuality: 'soft',
  bloom: true,
  clouds: true,
  fog: true,
  waterEffects: true,
  ssao: true,
  pbrDetail: true,
  sunShafts: true,
};

const STORAGE_KEY = 'mcbuild.shaderSettings.v1';

export function loadSavedShaderSettings(): ShaderSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SHADER_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<ShaderSettings>;
    const preset: ShaderPresetId =
      parsed.preset && parsed.preset in SHADER_PRESETS
        ? parsed.preset
        : DEFAULT_SHADER_SETTINGS.preset;
    const shadowQuality: ShadowQuality =
      parsed.shadowQuality === 'off' ||
      parsed.shadowQuality === 'soft' ||
      parsed.shadowQuality === 'crisp'
        ? parsed.shadowQuality
        : DEFAULT_SHADER_SETTINGS.shadowQuality;
    return {
      preset,
      sunAzimuthOffset:
        typeof parsed.sunAzimuthOffset === 'number'
          ? Math.max(-180, Math.min(180, parsed.sunAzimuthOffset))
          : 0,
      sunElevationOffset:
        typeof parsed.sunElevationOffset === 'number'
          ? Math.max(-35, Math.min(35, parsed.sunElevationOffset))
          : 0,
      shadowQuality,
      bloom: typeof parsed.bloom === 'boolean' ? parsed.bloom : true,
      clouds: typeof parsed.clouds === 'boolean' ? parsed.clouds : true,
      fog: typeof parsed.fog === 'boolean' ? parsed.fog : true,
      waterEffects: typeof parsed.waterEffects === 'boolean' ? parsed.waterEffects : true,
      ssao: typeof parsed.ssao === 'boolean' ? parsed.ssao : true,
      pbrDetail: typeof parsed.pbrDetail === 'boolean' ? parsed.pbrDetail : true,
      sunShafts: typeof parsed.sunShafts === 'boolean' ? parsed.sunShafts : true,
    };
  } catch {
    return { ...DEFAULT_SHADER_SETTINGS };
  }
}

export function saveShaderSettings(settings: ShaderSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors under strict file:// policies
  }
}

export function computeSunDirection(
  preset: ShaderPresetConfig,
  azimuthOffsetDeg: number,
  elevationOffsetDeg: number
): [number, number, number] {
  const az = ((preset.sunAzimuthDeg + azimuthOffsetDeg) * Math.PI) / 180;
  const elDeg = Math.max(8, Math.min(82, preset.sunElevationDeg + elevationOffsetDeg));
  const el = (elDeg * Math.PI) / 180;
  const cosE = Math.cos(el);
  return [cosE * Math.sin(az), Math.sin(el), cosE * Math.cos(az)];
}
