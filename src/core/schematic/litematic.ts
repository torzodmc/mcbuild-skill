import type {
  CanonicalBlockState,
  ResolvedPlacement,
  SchematicMeta,
  TileEntityData,
  Vec3,
} from '../types.ts';
import type { BlockRegistry } from '../registry/block-registry.ts';
import type { SparseChunkGrid } from '../sparse-grid.ts';
import { AIR_STATE, VoxelGrid, isAirName } from '../voxel-grid.ts';
import {
  type NbtCompoundTag,
  type NbtTag,
  NbtTagType,
  decodeNbt,
  encodeNbt,
  nbtByte,
  nbtCompound,
  nbtInt,
  nbtList,
  nbtLong,
  nbtLongArray,
  nbtString,
} from './nbt-codec.ts';

function tileEntityToNbt(te: TileEntityData): NbtCompoundTag {
  const obj: Record<string, NbtTag> = {
    x: nbtInt(te.pos[0]),
    y: nbtInt(te.pos[1]),
    z: nbtInt(te.pos[2]),
    id: nbtString(te.id),
  };

  if (te.signLines) {
    const msgs = te.signLines.slice(0, 4).map((l) => nbtString(JSON.stringify({ text: l })));
    while (msgs.length < 4) msgs.push(nbtString('""'));
    obj.front_text = nbtCompound({
      has_glowing_text: nbtByte(0),
      color: nbtString('black'),
      messages: nbtList(NbtTagType.String, msgs),
    });
  }

  if (te.items && te.items.length > 0) {
    obj.Items = nbtList(
      NbtTagType.Compound,
      te.items.map((it) => {
        const itemFields: Record<string, NbtTag> = {
          Slot: nbtByte(it.slot),
          id: nbtString(it.id.startsWith('minecraft:') ? it.id : `minecraft:${it.id}`),
          count: nbtInt(it.count),
        };
        if (it.customName) {
          itemFields.components = nbtCompound({
            'minecraft:custom_name': nbtString(JSON.stringify(it.customName)),
          });
        }
        return nbtCompound(itemFields);
      })
    );
  }

  if (te.disabledSlots && te.disabledSlots.length > 0) {
    obj.disabled_slots = nbtList(
      NbtTagType.Int,
      te.disabledSlots.map((s) => nbtInt(s))
    );
  }

  if (te.spawnerMob) {
    const mobId = te.spawnerMob.startsWith('minecraft:') ? te.spawnerMob : `minecraft:${te.spawnerMob}`;
    obj.SpawnData = nbtCompound({
      entity: nbtCompound({ id: nbtString(mobId) }),
    });
  }

  return nbtCompound(obj);
}

function nbtToTileEntity(
  tag: NbtCompoundTag,
  gridBlockName: string
): TileEntityData | null {
  const v = tag.value;
  if (v.x?.type !== NbtTagType.Int || v.y?.type !== NbtTagType.Int || v.z?.type !== NbtTagType.Int) {
    return null;
  }
  const pos: Vec3 = [v.x.value, v.y.value, v.z.value];
  const id = v.id?.type === NbtTagType.String ? v.id.value : gridBlockName;

  const te: TileEntityData = { id, pos };

  if (v.front_text?.type === NbtTagType.Compound) {
    const msgs = v.front_text.value.messages;
    if (msgs?.type === NbtTagType.List) {
      te.signLines = msgs.value.map((m) => {
        if (m.type !== NbtTagType.String) return '';
        try {
          const parsed = JSON.parse(m.value);
          return typeof parsed === 'string' ? parsed : parsed?.text ?? '';
        } catch {
          return m.value;
        }
      });
    }
  }

  if (v.Items?.type === NbtTagType.List) {
    te.items = [];
    for (const itemTag of v.Items.value) {
      if (itemTag.type !== NbtTagType.Compound) continue;
      const iv = itemTag.value;
      const slot = iv.Slot?.type === NbtTagType.Byte ? iv.Slot.value : 0;
      const itemId = iv.id?.type === NbtTagType.String ? iv.id.value : '';
      const count =
        iv.count?.type === NbtTagType.Int
          ? iv.count.value
          : iv.Count?.type === NbtTagType.Byte
            ? iv.Count.value
            : 1;
      let customName: string | undefined;
      if (iv.components?.type === NbtTagType.Compound) {
        const cn = iv.components.value['minecraft:custom_name'];
        if (cn?.type === NbtTagType.String) {
          try {
            const parsed = JSON.parse(cn.value);
            customName = typeof parsed === 'string' ? parsed : parsed?.text ?? cn.value;
          } catch {
            customName = cn.value;
          }
        }
      }
      if (itemId) te.items.push({ slot, id: itemId, count, ...(customName ? { customName } : {}) });
    }
  }

  if (v.disabled_slots?.type === NbtTagType.List) {
    te.disabledSlots = v.disabled_slots.value
      .filter((t) => t.type === NbtTagType.Int)
      .map((t) => (t as { type: NbtTagType.Int; value: number }).value);
  }

  if (v.SpawnData?.type === NbtTagType.Compound) {
    const ent = v.SpawnData.value.entity;
    if (ent?.type === NbtTagType.Compound && ent.value.id?.type === NbtTagType.String) {
      te.spawnerMob = ent.value.id.value.replace(/^minecraft:/, '');
    }
  }

  return te;
}

export function packLitematicLongs(
  voxelIndices: Uint16Array,
  bitsPerEntry: number
): BigInt64Array {
  const totalVoxels = voxelIndices.length;
  const numLongs = Math.ceil((totalVoxels * bitsPerEntry) / 64);
  const unsigned = new BigUint64Array(numLongs);
  const bpe = BigInt(bitsPerEntry);
  const mask = (1n << bpe) - 1n;

  for (let i = 0; i < totalVoxels; i++) {
    const val = BigInt(voxelIndices[i]) & mask;
    if (val === 0n) continue;
    const bitOffset = i * bitsPerEntry;
    const wordIdx = Math.floor(bitOffset / 64);
    const bitInWord = bitOffset % 64;

    unsigned[wordIdx] |= (val << BigInt(bitInWord)) & 0xffffffffffffffffn;
    if (bitInWord + bitsPerEntry > 64) {
      unsigned[wordIdx + 1] |= val >> BigInt(64 - bitInWord);
    }
  }

  const signed = new BigInt64Array(numLongs);
  for (let i = 0; i < numLongs; i++) {
    signed[i] = BigInt.asIntN(64, unsigned[i]);
  }
  return signed;
}

export function unpackLitematicLongs(
  words: BigInt64Array | bigint[],
  totalVoxels: number,
  bitsPerEntry: number
): Uint16Array {
  const out = new Uint16Array(totalVoxels);
  const bpe = BigInt(bitsPerEntry);
  const mask = (1n << bpe) - 1n;

  for (let i = 0; i < totalVoxels; i++) {
    const bitOffset = i * bitsPerEntry;
    const wordIdx = Math.floor(bitOffset / 64);
    const bitInWord = bitOffset % 64;
    const w0 = BigInt.asUintN(64, words[wordIdx] ?? 0n);

    let val: bigint;
    if (bitInWord + bitsPerEntry <= 64) {
      val = (w0 >> BigInt(bitInWord)) & mask;
    } else {
      const lowBits = 64 - bitInWord;
      const w1 = BigInt.asUintN(64, words[wordIdx + 1] ?? 0n);
      const lowPart = w0 >> BigInt(bitInWord);
      const highPart = w1 << BigInt(lowBits);
      val = (lowPart | highPart) & mask;
    }
    out[i] = Number(val);
  }
  return out;
}

function stateToPaletteNbt(state: CanonicalBlockState): NbtCompoundTag {
  const keys = Object.keys(state.properties).sort();
  if (keys.length === 0) {
    return nbtCompound({ Name: nbtString(state.name) });
  }
  const propsObj: Record<string, NbtTag> = {};
  for (const k of keys) {
    propsObj[k] = nbtString(state.properties[k]);
  }
  return nbtCompound({
    Name: nbtString(state.name),
    Properties: nbtCompound(propsObj),
  });
}

/**
 * Encodes a VoxelGrid into a Gzipped Litematica v6 `.litematic` schematic buffer.
 */
export function exportLitematic(grid: VoxelGrid, meta: SchematicMeta): Uint8Array {
  const [sx, sy, sz] = grid.size;
  const now = BigInt(meta.timeCreated ?? Date.now());
  const modified = BigInt(meta.timeModified ?? Date.now());
  const regionName = meta.regionName || meta.name || 'Main';

  const bitsPerEntry = Math.max(2, Math.ceil(Math.log2(Math.max(2, grid.palette.length))));
  const packedLongs = packLitematicLongs(grid.data, bitsPerEntry);

  const paletteNbt = grid.palette.map(stateToPaletteNbt);
  const tileEntitiesNbt = Array.from(grid.tileEntities.values()).map(tileEntityToNbt);

  const regionTag = nbtCompound({
    Position: nbtCompound({ x: nbtInt(0), y: nbtInt(0), z: nbtInt(0) }),
    Size: nbtCompound({ x: nbtInt(sx), y: nbtInt(sy), z: nbtInt(sz) }),
    BlockStatePalette: nbtList(NbtTagType.Compound, paletteNbt),
    BlockStates: nbtLongArray(packedLongs),
    Entities: nbtList(NbtTagType.Compound, []),
    PendingBlockTicks: nbtList(NbtTagType.Compound, []),
    PendingFluidTicks: nbtList(NbtTagType.Compound, []),
    TileEntities: nbtList(NbtTagType.Compound, tileEntitiesNbt),
  });

  const root = nbtCompound({
    Version: nbtInt(6),
    SubVersion: nbtInt(1),
    MinecraftDataVersion: nbtInt(meta.mcDataVersion || 4189),
    Metadata: nbtCompound({
      Author: nbtString(meta.author || 'MCBuild Architect'),
      Description: nbtString(meta.description || ''),
      EnclosingSize: nbtCompound({ x: nbtInt(sx), y: nbtInt(sy), z: nbtInt(sz) }),
      Name: nbtString(meta.name || 'Build'),
      RegionCount: nbtInt(1),
      TimeCreated: nbtLong(now),
      TimeModified: nbtLong(modified),
      TotalBlocks: nbtInt(grid.countNonAir()),
      TotalVolume: nbtInt(grid.volume),
    }),
    Regions: nbtCompound({
      [regionName]: regionTag,
    }),
  });

  return encodeNbt('', root, true);
}

/**
 * Encodes a stitched SparseChunkGrid into a native multi-region Litematica `.litematic` file.
 * Each placed module wing/bay becomes its own tightly-bounded named Litematica region,
 * and remaining site/terrain blocks are grouped by 64x64 sectors — storing zero empty courtyard air.
 */
export function exportMultiRegionLitematic(
  world: SparseChunkGrid,
  placements: ResolvedPlacement[],
  meta: SchematicMeta
): Uint8Array {
  const [wsx, wsy, wsz] = world.size;
  const bounds = world.getNonAirBounds();
  if (!bounds) {
    return exportLitematic(new VoxelGrid([1, 1, 1]), meta);
  }

  // Index placements by 16x16x16 chunk key for O(1) ownership lookup (preserving z-order priority)
  const chunkPlacements = new Map<number, number[]>();
  const addChunkPlacement = (cx: number, cy: number, cz: number, pOrder: number) => {
    const key = (cy << 12) | (cz << 6) | cx;
    const list = chunkPlacements.get(key);
    if (list) list.push(pOrder);
    else chunkPlacements.set(key, [pOrder]);
  };

  for (let i = 0; i < placements.length; i++) {
    const pl = placements[i];
    const cx0 = Math.max(0, pl.from[0] >> 4);
    const cy0 = Math.max(0, pl.from[1] >> 4);
    const cz0 = Math.max(0, pl.from[2] >> 4);
    const cx1 = Math.min((wsx - 1) >> 4, pl.to[0] >> 4);
    const cy1 = Math.min((wsy - 1) >> 4, pl.to[1] >> 4);
    const cz1 = Math.min((wsz - 1) >> 4, pl.to[2] >> 4);
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        for (let cx = cx0; cx <= cx1; cx++) {
          addChunkPlacement(cx, cy, cz, i);
        }
      }
    }
  }

  interface RegionBucket {
    name: string;
    minX: number;
    minY: number;
    minZ: number;
    maxX: number;
    maxY: number;
    maxZ: number;
    voxels: Array<{ wx: number; wy: number; wz: number; pIdx: number }>;
    tileEntities: TileEntityData[];
  }

  const buckets = new Map<string, RegionBucket>();
  const sectorSize = 64;

  const findRegionName = (wx: number, wy: number, wz: number): string => {
    const cKey = ((wy >> 4) << 12) | ((wz >> 4) << 6) | (wx >> 4);
    const candidates = chunkPlacements.get(cKey);
    if (candidates) {
      for (let k = candidates.length - 1; k >= 0; k--) {
        const pl = placements[candidates[k]];
        if (
          wx >= pl.from[0] &&
          wx <= pl.to[0] &&
          wy >= pl.from[1] &&
          wy <= pl.to[1] &&
          wz >= pl.from[2] &&
          wz <= pl.to[2]
        ) {
          return pl.id;
        }
      }
    }
    return `Site_${Math.floor(wx / sectorSize)}_${Math.floor(wz / sectorSize)}`;
  };

  world.forEachNonAir((wx, wy, wz, _state, wIdx) => {
    const rName = findRegionName(wx, wy, wz);
    const pIdx = world.getPaletteIndex(wx, wy, wz);
    let bucket = buckets.get(rName);
    if (!bucket) {
      bucket = {
        name: rName,
        minX: wx,
        minY: wy,
        minZ: wz,
        maxX: wx,
        maxY: wy,
        maxZ: wz,
        voxels: [],
        tileEntities: [],
      };
      buckets.set(rName, bucket);
    } else {
      if (wx < bucket.minX) bucket.minX = wx;
      if (wy < bucket.minY) bucket.minY = wy;
      if (wz < bucket.minZ) bucket.minZ = wz;
      if (wx > bucket.maxX) bucket.maxX = wx;
      if (wy > bucket.maxY) bucket.maxY = wy;
      if (wz > bucket.maxZ) bucket.maxZ = wz;
    }
    bucket.voxels.push({ wx, wy, wz, pIdx });

    const te = world.tileEntities.get(wIdx);
    if (te) bucket.tileEntities.push(te);
  });

  const encOriginX = bounds.min[0];
  const encOriginY = bounds.min[1];
  const encOriginZ = bounds.min[2];
  const encSizeX = Math.max(1, bounds.max[0] - encOriginX + 1);
  const encSizeY = Math.max(1, bounds.max[1] - encOriginY + 1);
  const encSizeZ = Math.max(1, bounds.max[2] - encOriginZ + 1);

  const regionsObj: Record<string, NbtTag> = {};
  let totalVolume = 0;

  for (const bucket of buckets.values()) {
    const rx = bucket.maxX - bucket.minX + 1;
    const ry = bucket.maxY - bucket.minY + 1;
    const rz = bucket.maxZ - bucket.minZ + 1;
    const regVol = rx * ry * rz;
    totalVolume += regVol;

    // Build compact local palette containing only blockstates actually inside this region
    const localPalette: CanonicalBlockState[] = [AIR_STATE];
    const worldToLocalPalette = new Map<number, number>([[0, 0]]);
    const data = new Uint16Array(regVol);

    for (const v of bucket.voxels) {
      let localP = worldToLocalPalette.get(v.pIdx);
      if (localP === undefined) {
        localP = localPalette.length;
        localPalette.push(world.palette[v.pIdx]);
        worldToLocalPalette.set(v.pIdx, localP);
      }
      const lx = v.wx - bucket.minX;
      const ly = v.wy - bucket.minY;
      const lz = v.wz - bucket.minZ;
      data[lx + lz * rx + ly * rx * rz] = localP;
    }

    const bitsPerEntry = Math.max(2, Math.ceil(Math.log2(Math.max(2, localPalette.length))));
    const packedLongs = packLitematicLongs(data, bitsPerEntry);
    const paletteNbt = localPalette.map(stateToPaletteNbt);
    const tileEntitiesNbt = bucket.tileEntities.map((te) =>
      tileEntityToNbt({
        ...te,
        pos: [te.pos[0] - bucket.minX, te.pos[1] - bucket.minY, te.pos[2] - bucket.minZ],
      })
    );

    regionsObj[bucket.name] = nbtCompound({
      Position: nbtCompound({
        x: nbtInt(bucket.minX - encOriginX),
        y: nbtInt(bucket.minY - encOriginY),
        z: nbtInt(bucket.minZ - encOriginZ),
      }),
      Size: nbtCompound({ x: nbtInt(rx), y: nbtInt(ry), z: nbtInt(rz) }),
      BlockStatePalette: nbtList(NbtTagType.Compound, paletteNbt),
      BlockStates: nbtLongArray(packedLongs),
      Entities: nbtList(NbtTagType.Compound, []),
      PendingBlockTicks: nbtList(NbtTagType.Compound, []),
      PendingFluidTicks: nbtList(NbtTagType.Compound, []),
      TileEntities: nbtList(NbtTagType.Compound, tileEntitiesNbt),
    });
  }

  const now = BigInt(meta.timeCreated ?? Date.now());
  const modified = BigInt(meta.timeModified ?? Date.now());
  const regionNames = Object.keys(regionsObj);

  const root = nbtCompound({
    Version: nbtInt(6),
    SubVersion: nbtInt(1),
    MinecraftDataVersion: nbtInt(meta.mcDataVersion || 4189),
    Metadata: nbtCompound({
      Author: nbtString(meta.author || 'MCBuild Architect'),
      Description: nbtString(meta.description || ''),
      EnclosingSize: nbtCompound({ x: nbtInt(encSizeX), y: nbtInt(encSizeY), z: nbtInt(encSizeZ) }),
      Name: nbtString(meta.name || 'Assembly'),
      RegionCount: nbtInt(regionNames.length),
      TimeCreated: nbtLong(now),
      TimeModified: nbtLong(modified),
      TotalBlocks: nbtInt(world.countNonAir()),
      TotalVolume: nbtInt(totalVolume),
    }),
    Regions: nbtCompound(regionsObj),
  });

  return encodeNbt('', root, true);
}

function getInt(tag: NbtTag | undefined, fallback = 0): number {
  return tag?.type === NbtTagType.Int ? tag.value : fallback;
}

function getString(tag: NbtTag | undefined, fallback = ''): string {
  return tag?.type === NbtTagType.String ? tag.value : fallback;
}

/**
 * Decodes a `.litematic` file (supporting multi-region and negative region Size offsets)
 * into a unified normalized VoxelGrid [0..sx-1, 0..sy-1, 0..sz-1].
 */
export function importLitematic(
  bytes: Uint8Array,
  registry: BlockRegistry
): { grid: VoxelGrid; meta: SchematicMeta } {
  const { root } = decodeNbt(bytes);
  const v = root.value;
  const mcDataVersion = getInt(v.MinecraftDataVersion, 4189);
  const metaComp = v.Metadata?.type === NbtTagType.Compound ? v.Metadata.value : {};
  const meta: SchematicMeta = {
    name: getString(metaComp.Name, 'Imported Litematic'),
    author: getString(metaComp.Author, 'Unknown'),
    description: getString(metaComp.Description, ''),
    mcDataVersion,
  };

  const regionsTag = v.Regions;
  if (regionsTag?.type !== NbtTagType.Compound) {
    throw new Error('Invalid .litematic file: missing Regions compound');
  }

  interface ParsedRegion {
    minPos: Vec3;
    absSize: Vec3;
    palette: CanonicalBlockState[];
    indices: Uint16Array;
    tileEntities: NbtCompoundTag[];
  }

  const parsedRegions: ParsedRegion[] = [];
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (const [, rTag] of Object.entries(regionsTag.value)) {
    if (rTag.type !== NbtTagType.Compound) continue;
    const rv = rTag.value;
    const posComp = rv.Position?.type === NbtTagType.Compound ? rv.Position.value : {};
    const sizeComp = rv.Size?.type === NbtTagType.Compound ? rv.Size.value : {};
    const px = getInt(posComp.x, 0);
    const py = getInt(posComp.y, 0);
    const pz = getInt(posComp.z, 0);
    const rawSx = getInt(sizeComp.x, 1);
    const rawSy = getInt(sizeComp.y, 1);
    const rawSz = getInt(sizeComp.z, 1);

    const absSx = Math.abs(rawSx);
    const absSy = Math.abs(rawSy);
    const absSz = Math.abs(rawSz);
    const rx0 = rawSx >= 0 ? px : px + rawSx + 1;
    const ry0 = rawSy >= 0 ? py : py + rawSy + 1;
    const rz0 = rawSz >= 0 ? pz : pz + rawSz + 1;

    minX = Math.min(minX, rx0);
    minY = Math.min(minY, ry0);
    minZ = Math.min(minZ, rz0);
    maxX = Math.max(maxX, rx0 + absSx);
    maxY = Math.max(maxY, ry0 + absSy);
    maxZ = Math.max(maxZ, rz0 + absSz);

    const palList = rv.BlockStatePalette;
    if (palList?.type !== NbtTagType.List) {
      throw new Error('Invalid .litematic region: missing BlockStatePalette');
    }
    const palette: CanonicalBlockState[] = palList.value.map((entry) => {
      if (entry.type !== NbtTagType.Compound) return registry.parseBlockState('minecraft:air');
      const name = getString(entry.value.Name, 'minecraft:air');
      const props: Record<string, string> = {};
      if (entry.value.Properties?.type === NbtTagType.Compound) {
        for (const [pk, pv] of Object.entries(entry.value.Properties.value)) {
          if (pv.type === NbtTagType.String) props[pk] = pv.value;
        }
      }
      return registry.hasBlock(name)
        ? registry.resolveState(name, props)
        : { name, properties: props };
    });

    const bitsPerEntry = Math.max(2, Math.ceil(Math.log2(Math.max(2, palette.length))));
    const blockStatesTag = rv.BlockStates;
    const totalVoxels = absSx * absSy * absSz;
    const words =
      blockStatesTag?.type === NbtTagType.LongArray
        ? blockStatesTag.value
        : new BigInt64Array(0);
    const indices = unpackLitematicLongs(words, totalVoxels, bitsPerEntry);

    const tileEntities =
      rv.TileEntities?.type === NbtTagType.List
        ? rv.TileEntities.value.filter(
            (t): t is NbtCompoundTag => t.type === NbtTagType.Compound
          )
        : [];

    parsedRegions.push({
      minPos: [rx0, ry0, rz0],
      absSize: [absSx, absSy, absSz],
      palette,
      indices,
      tileEntities,
    });
  }

  if (parsedRegions.length === 0) {
    return { grid: new VoxelGrid([1, 1, 1]), meta };
  }

  const totalSize: Vec3 = [
    Math.max(1, maxX - minX),
    Math.max(1, maxY - minY),
    Math.max(1, maxZ - minZ),
  ];
  const grid = new VoxelGrid(totalSize);

  for (const reg of parsedRegions) {
    const [absSx, absSy, absSz] = reg.absSize;
    const ox = reg.minPos[0] - minX;
    const oy = reg.minPos[1] - minY;
    const oz = reg.minPos[2] - minZ;

    let i = 0;
    for (let y = 0; y < absSy; y++) {
      for (let z = 0; z < absSz; z++) {
        for (let x = 0; x < absSx; x++) {
          const pIdx = reg.indices[i++];
          const state = reg.palette[pIdx];
          if (state && !isAirName(state.name)) {
            grid.set(ox + x, oy + y, oz + z, state);
          }
        }
      }
    }

    for (const teTag of reg.tileEntities) {
      const te = nbtToTileEntity(teTag, 'minecraft:chest');
      if (te) {
        // Tile entity coords inside Litematica region are local or relative to region origin
        const wx = te.pos[0] >= 0 && te.pos[0] < absSx ? ox + te.pos[0] : te.pos[0] - minX;
        const wy = te.pos[1] >= 0 && te.pos[1] < absSy ? oy + te.pos[1] : te.pos[1] - minY;
        const wz = te.pos[2] >= 0 && te.pos[2] < absSz ? oz + te.pos[2] : te.pos[2] - minZ;
        if (grid.inBounds(wx, wy, wz)) {
          grid.setTileEntity([wx, wy, wz], {
            id: te.id,
            signLines: te.signLines,
            items: te.items,
          });
        }
      }
    }
  }

  return { grid, meta };
}
