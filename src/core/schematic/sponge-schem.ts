import type { SchematicMeta, TileEntityData, Vec3 } from '../types.ts';
import type { BlockRegistry } from '../registry/block-registry.ts';
import { formatBlockState } from '../registry/block-registry.ts';
import type { SparseChunkGrid } from '../sparse-grid.ts';
import { VoxelGrid, isAirName } from '../voxel-grid.ts';
import {
  type NbtCompoundTag,
  type NbtTag,
  NbtTagType,
  decodeNbt,
  encodeNbt,
  nbtByte,
  nbtByteArray,
  nbtCompound,
  nbtInt,
  nbtIntArray,
  nbtList,
  nbtShort,
  nbtString,
} from './nbt-codec.ts';

function writeVarInts(values: Uint16Array): Uint8Array {
  let buf = new Uint8Array(Math.max(256, Math.ceil(values.length * 1.25)));
  let pos = 0;
  for (let i = 0; i < values.length; i++) {
    let val = values[i];
    while (true) {
      if (pos + 4 >= buf.length) {
        const next = new Uint8Array(buf.length * 2);
        next.set(buf);
        buf = next;
      }
      if ((val & ~0x7f) === 0) {
        buf[pos++] = val & 0x7f;
        break;
      }
      buf[pos++] = (val & 0x7f) | 0x80;
      val >>>= 7;
    }
  }
  return buf.subarray(0, pos);
}

function readVarInts(bytes: Uint8Array, expectedCount: number): Uint16Array {
  const out = new Uint16Array(expectedCount);
  let i = 0;
  let offset = 0;
  while (i < expectedCount && offset < bytes.length) {
    let value = 0;
    let shift = 0;
    while (offset < bytes.length) {
      const b = bytes[offset++];
      value |= (b & 0x7f) << shift;
      if ((b & 0x80) === 0) break;
      shift += 7;
    }
    out[i++] = value;
  }
  return out;
}

function tileEntityToSpongeNbt(te: TileEntityData): NbtCompoundTag {
  const obj: Record<string, NbtTag> = {
    Id: nbtString(te.id),
    Pos: nbtIntArray([te.pos[0], te.pos[1], te.pos[2]]),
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
      te.items.map((it) =>
        nbtCompound({
          Slot: nbtByte(it.slot),
          id: nbtString(it.id.startsWith('minecraft:') ? it.id : `minecraft:${it.id}`),
          count: nbtInt(it.count),
        })
      )
    );
  }
  return nbtCompound(obj);
}

/**
 * Encodes a VoxelGrid into a Sponge Schematic v2 `.schem` file (WorldEdit / Axiom / FAWE).
 */
export function exportSpongeSchem(grid: VoxelGrid, meta: SchematicMeta): Uint8Array {
  const [sx, sy, sz] = grid.size;
  const paletteObj: Record<string, NbtTag> = {};
  for (let i = 0; i < grid.palette.length; i++) {
    paletteObj[formatBlockState(grid.palette[i])] = nbtInt(i);
  }

  const blockData = writeVarInts(grid.data);
  const blockEntities = Array.from(grid.tileEntities.values()).map(tileEntityToSpongeNbt);

  const root = nbtCompound({
    Version: nbtInt(2),
    DataVersion: nbtInt(meta.mcDataVersion || 4189),
    Width: nbtShort(sx),
    Height: nbtShort(sy),
    Length: nbtShort(sz),
    Offset: nbtIntArray([0, 0, 0]),
    PaletteMax: nbtInt(grid.palette.length),
    Palette: nbtCompound(paletteObj),
    BlockData: nbtByteArray(blockData),
    BlockEntities: nbtList(NbtTagType.Compound, blockEntities),
    Metadata: nbtCompound({
      Name: nbtString(meta.name || 'Build'),
      Author: nbtString(meta.author || 'MCBuild Architect'),
    }),
  });

  return encodeNbt('Schematic', root, true);
}

const MAX_SPONGE_SPARSE_VOLUME = 32_000_000;

/**
 * Exports a SparseChunkGrid cropped tightly to non-air bounds as a Sponge Schematic v2 `.schem`.
 */
export function exportSparseSpongeSchem(world: SparseChunkGrid, meta: SchematicMeta): Uint8Array {
  const bounds = world.getNonAirBounds();
  if (!bounds) {
    return exportSpongeSchem(new VoxelGrid([1, 1, 1]), meta);
  }
  const rx = bounds.max[0] - bounds.min[0] + 1;
  const ry = bounds.max[1] - bounds.min[1] + 1;
  const rz = bounds.max[2] - bounds.min[2] + 1;
  const croppedVolume = rx * ry * rz;
  if (croppedVolume > MAX_SPONGE_SPARSE_VOLUME) {
    throw new Error(
      `Cropped bounding volume (${rx}x${ry}x${rz} = ${croppedVolume} voxels) exceeds Sponge .schem limit (${MAX_SPONGE_SPARSE_VOLUME}). Export as multi-region .litematic instead.`
    );
  }
  const sub = world.extractSubGrid(bounds.min, bounds.max);
  return exportSpongeSchem(sub, meta);
}

/**
 * Imports Sponge Schematic v2 or v3 `.schem` files.
 */
export function importSpongeSchem(
  bytes: Uint8Array,
  registry: BlockRegistry
): { grid: VoxelGrid; meta: SchematicMeta } {
  const { root } = decodeNbt(bytes);
  const v = root.value;
  // Sponge v3 wraps root inside "Schematic" if unnamed, or root itself is Schematic
  const sv =
    v.Schematic?.type === NbtTagType.Compound ? v.Schematic.value : v;

  const version = sv.Version?.type === NbtTagType.Int ? sv.Version.value : 2;
  const mcDataVersion = sv.DataVersion?.type === NbtTagType.Int ? sv.DataVersion.value : 4189;
  const width = sv.Width?.type === NbtTagType.Short ? sv.Width.value : 1;
  const height = sv.Height?.type === NbtTagType.Short ? sv.Height.value : 1;
  const length = sv.Length?.type === NbtTagType.Short ? sv.Length.value : 1;

  const metaComp = sv.Metadata?.type === NbtTagType.Compound ? sv.Metadata.value : {};
  const meta: SchematicMeta = {
    name: metaComp.Name?.type === NbtTagType.String ? metaComp.Name.value : 'Imported .schem',
    author: metaComp.Author?.type === NbtTagType.String ? metaComp.Author.value : 'Unknown',
    description: '',
    mcDataVersion,
  };

  let paletteComp: Record<string, NbtTag> | undefined;
  let dataBytes: Uint8Array | undefined;
  let blockEntitiesList: NbtTag[] = [];

  if (version >= 3 && sv.Blocks?.type === NbtTagType.Compound) {
    const bv = sv.Blocks.value;
    if (bv.Palette?.type === NbtTagType.Compound) paletteComp = bv.Palette.value;
    if (bv.Data?.type === NbtTagType.ByteArray) {
      dataBytes =
        bv.Data.value instanceof Uint8Array ? bv.Data.value : new Uint8Array(bv.Data.value);
    }
    if (bv.BlockEntities?.type === NbtTagType.List) blockEntitiesList = bv.BlockEntities.value;
  } else {
    const pTag = sv.Palette ?? sv.BlockPalette;
    if (pTag?.type === NbtTagType.Compound) paletteComp = pTag.value;
    if (sv.BlockData?.type === NbtTagType.ByteArray) {
      dataBytes =
        sv.BlockData.value instanceof Uint8Array
          ? sv.BlockData.value
          : new Uint8Array(sv.BlockData.value);
    }
    if (sv.BlockEntities?.type === NbtTagType.List) blockEntitiesList = sv.BlockEntities.value;
  }

  if (!paletteComp || !dataBytes) {
    throw new Error('Invalid .schem file: missing Palette or BlockData');
  }

  const indexToState = new Map<number, ReturnType<BlockRegistry['parseBlockState']>>();
  for (const [stateStr, idxTag] of Object.entries(paletteComp)) {
    if (idxTag.type !== NbtTagType.Int) continue;
    try {
      indexToState.set(idxTag.value, registry.parseBlockState(stateStr));
    } catch {
      indexToState.set(idxTag.value, { name: stateStr.split('[')[0], properties: {} });
    }
  }

  const grid = new VoxelGrid([width, height, length]);
  const indices = readVarInts(dataBytes, width * height * length);
  let idx = 0;
  for (let y = 0; y < height; y++) {
    for (let z = 0; z < length; z++) {
      for (let x = 0; x < width; x++) {
        const pIdx = indices[idx++];
        const st = indexToState.get(pIdx);
        if (st && !isAirName(st.name)) {
          grid.set(x, y, z, st);
        }
      }
    }
  }

  for (const be of blockEntitiesList) {
    if (be.type !== NbtTagType.Compound) continue;
    const bv = be.value;
    if (bv.Pos?.type !== NbtTagType.IntArray || bv.Pos.value.length < 3) continue;
    const pos: Vec3 = [bv.Pos.value[0], bv.Pos.value[1], bv.Pos.value[2]];
    const id =
      bv.Id?.type === NbtTagType.String
        ? bv.Id.value
        : bv.id?.type === NbtTagType.String
          ? bv.id.value
          : grid.getName(pos[0], pos[1], pos[2]);

    const te: TileEntityData = { id, pos };
    if (bv.front_text?.type === NbtTagType.Compound) {
      const msgs = bv.front_text.value.messages;
      if (msgs?.type === NbtTagType.List) {
        te.signLines = msgs.value.map((m) => {
          if (m.type !== NbtTagType.String) return '';
          try {
            const p = JSON.parse(m.value);
            return typeof p === 'string' ? p : p?.text ?? '';
          } catch {
            return m.value;
          }
        });
      }
    }
    if (bv.Items?.type === NbtTagType.List) {
      te.items = [];
      for (const it of bv.Items.value) {
        if (it.type !== NbtTagType.Compound) continue;
        const iv = it.value;
        const slot = iv.Slot?.type === NbtTagType.Byte ? iv.Slot.value : 0;
        const itemId = iv.id?.type === NbtTagType.String ? iv.id.value : '';
        const count =
          iv.count?.type === NbtTagType.Int
            ? iv.count.value
            : iv.Count?.type === NbtTagType.Byte
              ? iv.Count.value
              : 1;
        if (itemId) te.items.push({ slot, id: itemId, count });
      }
    }
    grid.setTileEntity(pos, { id: te.id, signLines: te.signLines, items: te.items });
  }

  return { grid, meta };
}
