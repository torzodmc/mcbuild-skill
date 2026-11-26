import type {
  CanonicalBlockState,
  SchematicMeta,
  TileEntityData,
  Vec3,
} from '../types.ts';
import type { BlockRegistry } from '../registry/block-registry.ts';
import { VoxelGrid, isAirName } from '../voxel-grid.ts';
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
  nbtString,
} from './nbt-codec.ts';

function buildTileEntityNbt(te: TileEntityData): NbtCompoundTag {
  const obj: Record<string, NbtTag> = {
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
 * Encodes a VoxelGrid into a Vanilla Minecraft Structure Block `.nbt` file.
 */
export function exportVanillaStructure(grid: VoxelGrid, meta: SchematicMeta): Uint8Array {
  const [sx, sy, sz] = grid.size;
  const paletteNbt: NbtCompoundTag[] = grid.palette.map((state) => {
    const keys = Object.keys(state.properties).sort();
    if (keys.length === 0) return nbtCompound({ Name: nbtString(state.name) });
    const propsObj: Record<string, NbtTag> = {};
    for (const k of keys) propsObj[k] = nbtString(state.properties[k]);
    return nbtCompound({
      Name: nbtString(state.name),
      Properties: nbtCompound(propsObj),
    });
  });

  const blocksNbt: NbtCompoundTag[] = [];
  grid.forEachNonAir((x, y, z, _state, idx) => {
    const pIdx = grid.data[idx];
    const entry: Record<string, NbtTag> = {
      pos: nbtList(NbtTagType.Int, [nbtInt(x), nbtInt(y), nbtInt(z)]),
      state: nbtInt(pIdx),
    };
    const te = grid.tileEntities.get(idx);
    if (te) {
      entry.nbt = buildTileEntityNbt(te);
    }
    blocksNbt.push(nbtCompound(entry));
  });

  const root = nbtCompound({
    DataVersion: nbtInt(meta.mcDataVersion || 4189),
    author: nbtString(meta.author || 'MCBuild Architect'),
    size: nbtList(NbtTagType.Int, [nbtInt(sx), nbtInt(sy), nbtInt(sz)]),
    palette: nbtList(NbtTagType.Compound, paletteNbt),
    blocks: nbtList(NbtTagType.Compound, blocksNbt),
    entities: nbtList(NbtTagType.Compound, []),
  });

  return encodeNbt('', root, true);
}

export function importVanillaStructure(
  bytes: Uint8Array,
  registry: BlockRegistry
): { grid: VoxelGrid; meta: SchematicMeta } {
  const { root } = decodeNbt(bytes);
  const v = root.value;
  const mcDataVersion = v.DataVersion?.type === NbtTagType.Int ? v.DataVersion.value : 4189;
  const author = v.author?.type === NbtTagType.String ? v.author.value : 'Unknown';

  const sizeArr =
    v.size?.type === NbtTagType.List
      ? v.size.value.map((t) => (t.type === NbtTagType.Int ? t.value : 1))
      : [1, 1, 1];
  const size: Vec3 = [sizeArr[0] || 1, sizeArr[1] || 1, sizeArr[2] || 1];

  const palette: CanonicalBlockState[] = [];
  if (v.palette?.type === NbtTagType.List) {
    for (const entry of v.palette.value) {
      if (entry.type !== NbtTagType.Compound) continue;
      const name =
        entry.value.Name?.type === NbtTagType.String
          ? entry.value.Name.value
          : 'minecraft:air';
      const props: Record<string, string> = {};
      if (entry.value.Properties?.type === NbtTagType.Compound) {
        for (const [pk, pv] of Object.entries(entry.value.Properties.value)) {
          if (pv.type === NbtTagType.String) props[pk] = pv.value;
        }
      }
      palette.push(
        registry.hasBlock(name) ? registry.resolveState(name, props) : { name, properties: props }
      );
    }
  }

  const grid = new VoxelGrid(size);
  if (v.blocks?.type === NbtTagType.List) {
    for (const blk of v.blocks.value) {
      if (blk.type !== NbtTagType.Compound) continue;
      const bv = blk.value;
      const posList = bv.pos?.type === NbtTagType.List ? bv.pos.value : [];
      if (posList.length < 3) continue;
      const x = posList[0].type === NbtTagType.Int ? posList[0].value : 0;
      const y = posList[1].type === NbtTagType.Int ? posList[1].value : 0;
      const z = posList[2].type === NbtTagType.Int ? posList[2].value : 0;
      const stateIdx = bv.state?.type === NbtTagType.Int ? bv.state.value : 0;
      const state = palette[stateIdx];
      if (!state || isAirName(state.name)) continue;

      grid.set(x, y, z, state);
      if (bv.nbt?.type === NbtTagType.Compound) {
        const nv = bv.nbt.value;
        const id = nv.id?.type === NbtTagType.String ? nv.id.value : state.name;
        const te: Omit<TileEntityData, 'pos'> = { id };
        if (nv.front_text?.type === NbtTagType.Compound) {
          const msgs = nv.front_text.value.messages;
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
        if (nv.Items?.type === NbtTagType.List) {
          te.items = [];
          for (const it of nv.Items.value) {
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
        grid.setTileEntity([x, y, z], te);
      }
    }
  }

  return {
    grid,
    meta: {
      name: 'Imported Vanilla Structure',
      author,
      description: '',
      mcDataVersion,
    },
  };
}
