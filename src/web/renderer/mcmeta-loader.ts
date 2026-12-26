import {
  BlockDefinition,
  BlockModel,
  Identifier,
  TextureAtlas,
  upperPowerOfTwo,
  type Resources,
  type UV,
} from 'deepslate';
import { inflate } from 'pako';
import { BlockRegistry } from '../../core/registry/block-registry.ts';
import type { RawBlocksJson } from '../../core/types.ts';
import { getBlockFlagsForRender } from './tint-colors.ts';

export interface AtlasMetaInfo {
  readonly texSize: number;
  readonly rects: Readonly<Record<string, [number, number, number, number]>>;
  readonly animFrameCounts: ReadonlyMap<string, number>;
}

export interface ExtendedResources extends Resources {
  readonly atlasMeta?: AtlasMetaInfo;
}

export interface DeepslateResourcesBundle {
  resources: ExtendedResources;
  registry: BlockRegistry;
}

interface OfflineMcBuildAssets {
  atlasPngBase64: string;
  mcmetaGzipBase64: string;
}

let cachedPromise: Promise<DeepslateResourcesBundle> | null = null;

function decodeBase64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(new Error(`Failed to load ${src}: ${String(e)}`));
    img.src = src;
  });
}

export function loadDeepslateResources(): Promise<DeepslateResourcesBundle> {
  if (cachedPromise) return cachedPromise;

  cachedPromise = (async () => {
    const offlineAssets = (
      window as unknown as { __MCBUILD_OFFLINE_ASSETS__?: OfflineMcBuildAssets }
    ).__MCBUILD_OFFLINE_ASSETS__;

    let blocksJson: RawBlocksJson;
    let blockDefsJson: Record<string, unknown>;
    let modelsJson: Record<string, unknown>;
    let atlasJson: Record<string, [number, number, number, number]>;
    let atlasImg: HTMLImageElement;

    if (offlineAssets) {
      const jsonText = inflate(decodeBase64ToBytes(offlineAssets.mcmetaGzipBase64), {
        to: 'string',
      });
      const packed = JSON.parse(jsonText) as {
        blocks: RawBlocksJson;
        blockDefinitions: Record<string, unknown>;
        models: Record<string, unknown>;
        atlas: Record<string, [number, number, number, number]>;
      };
      blocksJson = packed.blocks;
      blockDefsJson = packed.blockDefinitions;
      modelsJson = packed.models;
      atlasJson = packed.atlas;
      atlasImg = await loadImage(`data:image/png;base64,${offlineAssets.atlasPngBase64}`);
    } else {
      [blocksJson, blockDefsJson, modelsJson, atlasJson, atlasImg] = await Promise.all([
        fetch('/mcmeta/blocks.json').then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status} loading /mcmeta/blocks.json`);
          return r.json() as Promise<RawBlocksJson>;
        }),
        fetch('/mcmeta/block_definitions.json').then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status} loading /mcmeta/block_definitions.json`);
          return r.json() as Promise<Record<string, unknown>>;
        }),
        fetch('/mcmeta/models.json').then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status} loading /mcmeta/models.json`);
          return r.json() as Promise<Record<string, unknown>>;
        }),
        fetch('/mcmeta/atlas.json').then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status} loading /mcmeta/atlas.json`);
          return r.json() as Promise<Record<string, [number, number, number, number]>>;
        }),
        loadImage('/mcmeta/atlas.png'),
      ]);
    }

    // TextureAtlas requires power-of-two square or power-of-two dims (2048x1520 -> 2048x2048)
    const texSize = upperPowerOfTwo(Math.max(atlasImg.width, atlasImg.height));
    const offscreen = document.createElement('canvas');
    offscreen.width = texSize;
    offscreen.height = texSize;
    const ctx = offscreen.getContext('2d');
    if (!ctx) {
      throw new Error('Could not create 2D canvas context for texture atlas');
    }
    ctx.clearRect(0, 0, texSize, texSize);
    ctx.drawImage(atlasImg, 0, 0);
    const atlasImageData = ctx.getImageData(0, 0, texSize, texSize);

    const uvMap: Record<string, UV> = {};
    const animFrameCounts = new Map<string, number>();
    for (const [key, rect] of Object.entries(atlasJson)) {
      const [rx, ry, rw, rh] = rect;
      // Animated block textures (water_still, lava_flow, fire_0, etc.) stack frames vertically: clamp to frame 0 and record frame count!
      let frameH = rh;
      if (key.startsWith('block/') && rw > 0 && rh > rw && rh % rw === 0) {
        frameH = rw;
        const frames = Math.min(64, Math.floor(rh / rw));
        if (frames > 1) {
          animFrameCounts.set(key, frames);
          animFrameCounts.set(`minecraft:${key}`, frames);
        }
      } else if (key.startsWith('block/') && rh > rw) {
        frameH = rw;
      }
      const uv: UV = [
        rx / texSize,
        ry / texSize,
        (rx + rw) / texSize,
        (ry + frameH) / texSize,
      ];
      uvMap[`minecraft:${key}`] = uv;
      uvMap[key] = uv;
    }

    // Fix missing vanilla banner alias requested by deepslate SpecialRenderer (`entity/banner/banner_base` -> `entity/banner_base`)
    if (uvMap['entity/banner_base'] && !uvMap['entity/banner/banner_base']) {
      uvMap['entity/banner/banner_base'] = uvMap['entity/banner_base'];
      uvMap['minecraft:entity/banner/banner_base'] = uvMap['entity/banner_base'];
    }

    const atlasMeta: AtlasMetaInfo = {
      texSize,
      rects: atlasJson,
      animFrameCounts,
    };

    const textureAtlas = new TextureAtlas(atlasImageData, uvMap);

    const blockDefinitions = new Map<string, BlockDefinition>();
    for (const [k, defJson] of Object.entries(blockDefsJson)) {
      blockDefinitions.set(`minecraft:${k}`, BlockDefinition.fromJson(defJson));
    }

    const blockModels = new Map<string, BlockModel>();
    for (const [k, modJson] of Object.entries(modelsJson)) {
      blockModels.set(`minecraft:${k}`, BlockModel.fromJson(modJson));
    }

    const modelProvider = {
      getBlockModel(id: Identifier): BlockModel | null {
        return blockModels.get(id.toString()) ?? null;
      },
    };

    for (const model of blockModels.values()) {
      model.flatten(modelProvider);
    }

    // Derive exact full-cube blocks directly from 1.21.4 block model geometry so NO flower,
    // plant, pot, carpet, or custom shape can ever mistakenly cull the solid face beneath it.
    const fullCubeModelSet = new Set<string>();
    const rawModels = modelsJson as Record<
      string,
      { parent?: string; elements?: Array<{ from?: number[]; to?: number[]; faces?: Record<string, unknown> }> }
    >;
    const resolveRawElements = (
      modelId: string,
      seen = new Set<string>()
    ): Array<{ from?: number[]; to?: number[]; faces?: Record<string, unknown> }> | null => {
      const k = modelId.replace(/^minecraft:/, '');
      if (seen.has(k)) return null;
      seen.add(k);
      const m = rawModels[k];
      if (!m) return null;
      if (Array.isArray(m.elements)) return m.elements;
      if (m.parent) return resolveRawElements(m.parent, seen);
      return null;
    };
    const isFullCubeModelId = (modelId: string): boolean => {
      const els = resolveRawElements(modelId);
      if (!els || els.length === 0) return false;
      for (const el of els) {
        if (
          el.from &&
          el.to &&
          el.from[0] <= 0 &&
          el.from[1] <= 0 &&
          el.from[2] <= 0 &&
          el.to[0] >= 16 &&
          el.to[1] >= 16 &&
          el.to[2] >= 16 &&
          el.faces?.up &&
          el.faces?.down &&
          el.faces?.north &&
          el.faces?.south &&
          el.faces?.east &&
          el.faces?.west
        ) {
          return true;
        }
      }
      return false;
    };
    for (const [blockName, rawDef] of Object.entries(blockDefsJson)) {
      const def = rawDef as { variants?: Record<string, { model?: string } | Array<{ model?: string }>> };
      if (!def?.variants) continue;
      const vals = Object.values(def.variants);
      if (vals.length === 0) continue;
      let allFull = true;
      for (const v of vals) {
        const first = Array.isArray(v) ? v[0] : v;
        if (!first?.model || !isFullCubeModelId(first.model)) {
          allFull = false;
          break;
        }
      }
      if (allFull) fullCubeModelSet.add(blockName);
    }

    const registry = new BlockRegistry(blocksJson);

    const resources: ExtendedResources = {
      atlasMeta,
      getBlockDefinition(id: Identifier): BlockDefinition | null {
        return blockDefinitions.get(id.toString()) ?? null;
      },
      getBlockModel(id: Identifier): BlockModel | null {
        return blockModels.get(id.toString()) ?? null;
      },
      getTextureAtlas(): ImageData {
        return textureAtlas.getTextureAtlas();
      },
      getTextureUV(texture: Identifier): UV {
        return textureAtlas.getTextureUV(texture);
      },
      getPixelSize(): number {
        return textureAtlas.getPixelSize();
      },
      getBlockFlags(id: Identifier) {
        return getBlockFlagsForRender(id, fullCubeModelSet);
      },
      getBlockProperties(id: Identifier): Record<string, string[]> | null {
        const key = id.path;
        return key in blocksJson ? blocksJson[key][0] : null;
      },
      getDefaultBlockProperties(id: Identifier): Record<string, string> | null {
        const key = id.path;
        return key in blocksJson ? blocksJson[key][1] : null;
      },
    };

    return { resources, registry };
  })();

  return cachedPromise;
}
