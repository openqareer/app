import { closeSync, fstatSync, openSync, readSync } from 'node:fs';

/**
 * B843: читатель MMDB, который берёт из файла по смещениям только нужные байты —
 * база в сотню мегабайт не загружается в память веб-процесса.
 */
export interface MmdbMetadata {
  readonly nodeCount: number;
  readonly recordSize: number;
  readonly ipVersion: number;
  readonly databaseType: string;
}

const MARKER = Buffer.concat([Buffer.from([0xab, 0xcd, 0xef]), Buffer.from('MaxMind.com')]);
const METADATA_WINDOWS = [4 * 1024, 128 * 1024];
const SEPARATOR = 16;
const MAX_FIELD_BYTES = 64 * 1024;
const MAX_ENTRIES = 1024;
/** Потолок значений на одно чтение: битые указатели не зациклят разбор. */
const MAX_VALUES = 4096;
/** Потолок байт на одно чтение: чтение синхронное и идёт во время входа. */
const MAX_READ_BYTES = 1024 * 1024;

const enum Type {
  Pointer = 1,
  Text = 2,
  Double = 3,
  Bytes = 4,
  Uint16 = 5,
  Uint32 = 6,
  Map = 7,
  Int32 = 8,
  Uint64 = 9,
  Uint128 = 10,
  Array = 11,
  Boolean = 14,
  Float = 15,
}

const corrupt = () => new Error('mmdb_corrupt');

function readAt(fd: number, position: number, length: number): Buffer {
  const buffer = Buffer.allocUnsafe(length);
  if (readSync(fd, buffer, 0, length, position) !== length) throw corrupt();
  return buffer;
}

const toNumber = (bytes: Buffer): number => bytes.reduce((sum, byte) => sum * 256 + byte, 0);

interface Decoded {
  readonly value: unknown;
  readonly next: number;
}

class Decoder {
  private budget = MAX_VALUES;
  private bytesLeft = MAX_READ_BYTES;

  constructor(
    private readonly fd: number,
    private readonly base: number,
  ) {}

  private bytes(offset: number, length: number): Buffer {
    if (length > MAX_FIELD_BYTES || (this.bytesLeft -= length) < 0) throw corrupt();
    return readAt(this.fd, this.base + offset, length);
  }

  decode(offset: number, depth = 0): Decoded {
    if (depth > 16 || (this.budget -= 1) < 0) throw corrupt();
    const control = this.bytes(offset, 1)[0]!;
    let type = control >> 5;
    let cursor = offset + 1;
    if (type === Type.Pointer) return this.pointer(control, cursor, depth);
    if (type === 0) type = this.bytes(cursor++, 1)[0]! + 7;
    let size = control & 0x1f;
    if (size >= 29) {
      const extra = size - 28;
      size = [29, 285, 65821][extra - 1]! + toNumber(this.bytes(cursor, extra));
      cursor += extra;
    }
    return this.value(type, size, cursor, depth);
  }

  private pointer(control: number, cursor: number, depth: number): Decoded {
    const length = ((control >> 3) & 0x03) + 1;
    const tail = toNumber(this.bytes(cursor, length));
    const high = length === 4 ? 0 : (control & 0x07) * 256 ** length;
    const target = high + tail + [0, 2048, 526336, 0][length - 1]!;
    return { value: this.decode(target, depth + 1).value, next: cursor + length };
  }

  private value(type: number, size: number, cursor: number, depth: number): Decoded {
    if (type === Type.Map) return this.map(size, cursor, depth);
    if (type === Type.Array) return this.array(size, cursor, depth);
    if (type === Type.Boolean) return { value: size !== 0, next: cursor };
    const bytes = this.bytes(cursor, size);
    const next = cursor + size;
    if (type === Type.Text) return { value: bytes.toString('utf8'), next };
    if (type === Type.Uint16 || type === Type.Uint32 || type === Type.Int32) {
      if (size > (type === Type.Uint16 ? 2 : 4)) throw corrupt();
      return { value: toNumber(bytes), next };
    }
    const opaque = [Type.Double, Type.Float, Type.Bytes, Type.Uint64, Type.Uint128] as number[];
    if (opaque.includes(type)) return { value: bytes, next };
    throw corrupt();
  }

  private map(size: number, cursor: number, depth: number): Decoded {
    if (size > MAX_ENTRIES) throw corrupt();
    const entries: Array<[string, unknown]> = [];
    let next = cursor;
    for (let i = 0; i < size; i += 1) {
      const key = this.decode(next, depth + 1);
      const item = this.decode(key.next, depth + 1);
      entries.push([String(key.value), item.value]);
      next = item.next;
    }
    return { value: Object.fromEntries(entries), next };
  }

  private array(size: number, cursor: number, depth: number): Decoded {
    if (size > MAX_ENTRIES) throw corrupt();
    const items: unknown[] = [];
    let next = cursor;
    for (let i = 0; i < size; i += 1) {
      const item = this.decode(next, depth + 1);
      items.push(item.value);
      next = item.next;
    }
    return { value: items, next };
  }
}

function findMetadataStart(fd: number, fileSize: number): number {
  for (const window of METADATA_WINDOWS) {
    const length = Math.min(window, fileSize);
    const index = readAt(fd, fileSize - length, length).lastIndexOf(MARKER);
    if (index >= 0) return fileSize - length + index + MARKER.length;
  }
  throw corrupt();
}

function readMetadata(fd: number): MmdbMetadata {
  const { size } = fstatSync(fd);
  const raw = new Decoder(fd, findMetadataStart(fd, size)).decode(0).value as Record<
    string,
    unknown
  >;
  const metadata = {
    nodeCount: Number(raw.node_count),
    recordSize: Number(raw.record_size),
    ipVersion: Number(raw.ip_version),
    databaseType: String(raw.database_type),
  };
  const valid =
    metadata.nodeCount > 0 &&
    [24, 28, 32].includes(metadata.recordSize) &&
    [4, 6].includes(metadata.ipVersion) &&
    (metadata.nodeCount * metadata.recordSize) / 4 + SEPARATOR < size;
  if (!valid) throw corrupt();
  return metadata;
}

function readRecord(fd: number, metadata: MmdbMetadata, node: number, side: number): number {
  const width = metadata.recordSize / 4;
  const bytes = readAt(fd, node * width, width);
  if (metadata.recordSize !== 28) {
    const half = width / 2;
    return toNumber(bytes.subarray(side * half, (side + 1) * half));
  }
  const high = side === 0 ? bytes[3]! >> 4 : bytes[3]! & 0x0f;
  const from = side === 0 ? 0 : 4;
  return high * 2 ** 24 + toNumber(bytes.subarray(from, from + 3));
}

/** Лист дерева для адреса (4 или 16 байт) либо `null`. */
function findRecord(fd: number, metadata: MmdbMetadata, address: Uint8Array): number | null {
  if (address.length === 16 && metadata.ipVersion === 4) return null;
  // IPv4 в дереве IPv6 лежит под ::/96.
  const bytes =
    address.length === 4 && metadata.ipVersion === 6
      ? Uint8Array.from([...new Uint8Array(12), ...address])
      : address;
  let node = 0;
  for (let bit = 0; bit < bytes.length * 8 && node < metadata.nodeCount; bit += 1) {
    node = readRecord(fd, metadata, node, (bytes[bit >> 3]! >> (7 - (bit % 8))) & 1);
  }
  return node > metadata.nodeCount ? node : null;
}

function withFile<T>(path: string, read: (fd: number) => T): T {
  const fd = openSync(path, 'r');
  try {
    return read(fd);
  } finally {
    closeSync(fd);
  }
}

export function readMmdbMetadata(path: string): MmdbMetadata {
  return withFile(path, readMetadata);
}

/** Запись базы для адреса; бросает на отсутствующем и битом файле. */
export function readMmdbRecord(path: string, address: Uint8Array): unknown {
  return withFile(path, (fd) => {
    const metadata = readMetadata(fd);
    const record = findRecord(fd, metadata, address);
    if (record === null) return null;
    const dataStart = (metadata.nodeCount * metadata.recordSize) / 4 + SEPARATOR;
    return new Decoder(fd, dataStart).decode(record - metadata.nodeCount - SEPARATOR).value;
  });
}
