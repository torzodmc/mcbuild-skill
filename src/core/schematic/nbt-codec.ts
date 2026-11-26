import pako from 'pako';

export const enum NbtTagType {
  End = 0,
  Byte = 1,
  Short = 2,
  Int = 3,
  Long = 4,
  Float = 5,
  Double = 6,
  ByteArray = 7,
  String = 8,
  List = 9,
  Compound = 10,
  IntArray = 11,
  LongArray = 12,
}

export type NbtTag =
  | { type: NbtTagType.Byte; value: number }
  | { type: NbtTagType.Short; value: number }
  | { type: NbtTagType.Int; value: number }
  | { type: NbtTagType.Long; value: bigint }
  | { type: NbtTagType.Float; value: number }
  | { type: NbtTagType.Double; value: number }
  | { type: NbtTagType.ByteArray; value: Int8Array | Uint8Array }
  | { type: NbtTagType.String; value: string }
  | { type: NbtTagType.List; elemType: NbtTagType; value: NbtTag[] }
  | NbtCompoundTag
  | { type: NbtTagType.IntArray; value: Int32Array | number[] }
  | { type: NbtTagType.LongArray; value: BigInt64Array | bigint[] };

export interface NbtCompoundTag {
  type: NbtTagType.Compound;
  value: Record<string, NbtTag>;
}

export const nbtByte = (value: number): NbtTag => ({ type: NbtTagType.Byte, value: value | 0 });
export const nbtShort = (value: number): NbtTag => ({ type: NbtTagType.Short, value: value | 0 });
export const nbtInt = (value: number): NbtTag => ({ type: NbtTagType.Int, value: value | 0 });
export const nbtLong = (value: bigint | number): NbtTag => ({
  type: NbtTagType.Long,
  value: typeof value === 'bigint' ? BigInt.asIntN(64, value) : BigInt.asIntN(64, BigInt(Math.trunc(value))),
});
export const nbtFloat = (value: number): NbtTag => ({ type: NbtTagType.Float, value });
export const nbtDouble = (value: number): NbtTag => ({ type: NbtTagType.Double, value });
export const nbtByteArray = (value: Int8Array | Uint8Array): NbtTag => ({
  type: NbtTagType.ByteArray,
  value,
});
export const nbtString = (value: string): NbtTag => ({ type: NbtTagType.String, value });
export const nbtList = (elemType: NbtTagType, value: NbtTag[]): NbtTag => ({
  type: NbtTagType.List,
  elemType,
  value,
});
export const nbtCompound = (value: Record<string, NbtTag>): NbtCompoundTag => ({
  type: NbtTagType.Compound,
  value,
});
export const nbtIntArray = (value: Int32Array | number[]): NbtTag => ({
  type: NbtTagType.IntArray,
  value,
});
export const nbtLongArray = (value: BigInt64Array | bigint[]): NbtTag => ({
  type: NbtTagType.LongArray,
  value,
});

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8');

class BinaryWriter {
  private buf: Uint8Array;
  private view: DataView;
  private offset = 0;

  constructor(initialCapacity = 4096) {
    this.buf = new Uint8Array(initialCapacity);
    this.view = new DataView(this.buf.buffer);
  }

  private ensure(extra: number): void {
    const needed = this.offset + extra;
    if (needed <= this.buf.length) return;
    let nextLen = this.buf.length * 2;
    while (nextLen < needed) nextLen *= 2;
    const next = new Uint8Array(nextLen);
    next.set(this.buf);
    this.buf = next;
    this.view = new DataView(this.buf.buffer);
  }

  writeUint8(v: number): void {
    this.ensure(1);
    this.buf[this.offset++] = v & 0xff;
  }

  writeInt8(v: number): void {
    this.ensure(1);
    this.view.setInt8(this.offset++, v);
  }

  writeInt16(v: number): void {
    this.ensure(2);
    this.view.setInt16(this.offset, v, false);
    this.offset += 2;
  }

  writeUint16(v: number): void {
    this.ensure(2);
    this.view.setUint16(this.offset, v, false);
    this.offset += 2;
  }

  writeInt32(v: number): void {
    this.ensure(4);
    this.view.setInt32(this.offset, v, false);
    this.offset += 4;
  }

  writeInt64(v: bigint): void {
    this.ensure(8);
    this.view.setBigInt64(this.offset, BigInt.asIntN(64, v), false);
    this.offset += 8;
  }

  writeFloat32(v: number): void {
    this.ensure(4);
    this.view.setFloat32(this.offset, v, false);
    this.offset += 4;
  }

  writeFloat64(v: number): void {
    this.ensure(8);
    this.view.setFloat64(this.offset, v, false);
    this.offset += 8;
  }

  writeBytes(bytes: Uint8Array): void {
    this.ensure(bytes.length);
    this.buf.set(bytes, this.offset);
    this.offset += bytes.length;
  }

  writeString(str: string): void {
    const encoded = textEncoder.encode(str);
    this.writeUint16(encoded.length);
    this.writeBytes(encoded);
  }

  toUint8Array(): Uint8Array {
    return this.buf.slice(0, this.offset);
  }
}

class BinaryReader {
  private readonly view: DataView;
  private readonly bytes: Uint8Array;
  private offset = 0;

  constructor(bytes: Uint8Array) {
    this.bytes = bytes;
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }

  readUint8(): number {
    return this.bytes[this.offset++];
  }

  readInt8(): number {
    const v = this.view.getInt8(this.offset);
    this.offset += 1;
    return v;
  }

  readInt16(): number {
    const v = this.view.getInt16(this.offset, false);
    this.offset += 2;
    return v;
  }

  readUint16(): number {
    const v = this.view.getUint16(this.offset, false);
    this.offset += 2;
    return v;
  }

  readInt32(): number {
    const v = this.view.getInt32(this.offset, false);
    this.offset += 4;
    return v;
  }

  readInt64(): bigint {
    const v = this.view.getBigInt64(this.offset, false);
    this.offset += 8;
    return v;
  }

  readFloat32(): number {
    const v = this.view.getFloat32(this.offset, false);
    this.offset += 4;
    return v;
  }

  readFloat64(): number {
    const v = this.view.getFloat64(this.offset, false);
    this.offset += 8;
    return v;
  }

  readBytes(len: number): Uint8Array {
    const slice = this.bytes.subarray(this.offset, this.offset + len);
    this.offset += len;
    return slice;
  }

  readString(): string {
    const len = this.readUint16();
    return textDecoder.decode(this.readBytes(len));
  }
}

function writePayload(w: BinaryWriter, tag: NbtTag): void {
  switch (tag.type) {
    case NbtTagType.Byte:
      w.writeInt8(tag.value);
      break;
    case NbtTagType.Short:
      w.writeInt16(tag.value);
      break;
    case NbtTagType.Int:
      w.writeInt32(tag.value);
      break;
    case NbtTagType.Long:
      w.writeInt64(tag.value);
      break;
    case NbtTagType.Float:
      w.writeFloat32(tag.value);
      break;
    case NbtTagType.Double:
      w.writeFloat64(tag.value);
      break;
    case NbtTagType.ByteArray: {
      const arr =
        tag.value instanceof Uint8Array
          ? tag.value
          : new Uint8Array(tag.value.buffer, tag.value.byteOffset, tag.value.byteLength);
      w.writeInt32(arr.length);
      w.writeBytes(arr);
      break;
    }
    case NbtTagType.String:
      w.writeString(tag.value);
      break;
    case NbtTagType.List:
      w.writeUint8(tag.elemType);
      w.writeInt32(tag.value.length);
      for (const item of tag.value) {
        writePayload(w, item);
      }
      break;
    case NbtTagType.Compound:
      for (const [k, v] of Object.entries(tag.value)) {
        w.writeUint8(v.type);
        w.writeString(k);
        writePayload(w, v);
      }
      w.writeUint8(NbtTagType.End);
      break;
    case NbtTagType.IntArray:
      w.writeInt32(tag.value.length);
      for (let i = 0; i < tag.value.length; i++) {
        w.writeInt32(tag.value[i]);
      }
      break;
    case NbtTagType.LongArray:
      w.writeInt32(tag.value.length);
      for (let i = 0; i < tag.value.length; i++) {
        w.writeInt64(tag.value[i]);
      }
      break;
  }
}

function readPayload(r: BinaryReader, tagType: NbtTagType): NbtTag {
  switch (tagType) {
    case NbtTagType.Byte:
      return nbtByte(r.readInt8());
    case NbtTagType.Short:
      return nbtShort(r.readInt16());
    case NbtTagType.Int:
      return nbtInt(r.readInt32());
    case NbtTagType.Long:
      return nbtLong(r.readInt64());
    case NbtTagType.Float:
      return nbtFloat(r.readFloat32());
    case NbtTagType.Double:
      return nbtDouble(r.readFloat64());
    case NbtTagType.ByteArray: {
      const len = r.readInt32();
      return nbtByteArray(new Uint8Array(r.readBytes(len)));
    }
    case NbtTagType.String:
      return nbtString(r.readString());
    case NbtTagType.List: {
      const elemType = r.readUint8() as NbtTagType;
      const len = r.readInt32();
      const items: NbtTag[] = [];
      for (let i = 0; i < len; i++) {
        items.push(readPayload(r, elemType));
      }
      return nbtList(elemType, items);
    }
    case NbtTagType.Compound: {
      const obj: Record<string, NbtTag> = {};
      while (true) {
        const nextType = r.readUint8() as NbtTagType;
        if (nextType === NbtTagType.End) break;
        const name = r.readString();
        obj[name] = readPayload(r, nextType);
      }
      return nbtCompound(obj);
    }
    case NbtTagType.IntArray: {
      const len = r.readInt32();
      const arr = new Int32Array(len);
      for (let i = 0; i < len; i++) arr[i] = r.readInt32();
      return nbtIntArray(arr);
    }
    case NbtTagType.LongArray: {
      const len = r.readInt32();
      const arr = new BigInt64Array(len);
      for (let i = 0; i < len; i++) arr[i] = r.readInt64();
      return nbtLongArray(arr);
    }
    default:
      throw new Error(`Unsupported NBT tag type: ${tagType}`);
  }
}

export function encodeNbt(
  rootName: string,
  root: NbtCompoundTag,
  compressed = true
): Uint8Array {
  const writer = new BinaryWriter();
  writer.writeUint8(NbtTagType.Compound);
  writer.writeString(rootName);
  writePayload(writer, root);
  const raw = writer.toUint8Array();
  return compressed ? pako.gzip(raw) : raw;
}

export function decodeNbt(bytes: Uint8Array): { name: string; root: NbtCompoundTag } {
  const isGzip = bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
  const raw = isGzip ? pako.ungzip(bytes) : bytes;
  const reader = new BinaryReader(raw);
  const rootType = reader.readUint8();
  if (rootType !== NbtTagType.Compound) {
    throw new Error(`Expected root TAG_Compound (10), got ${rootType}`);
  }
  const name = reader.readString();
  const root = readPayload(reader, NbtTagType.Compound) as NbtCompoundTag;
  return { name, root };
}
