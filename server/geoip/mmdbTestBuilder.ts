/** Только для тестов: маленькая настоящая база формата MMDB (дерево IPv6, IPv4 в ::/96). */
export interface MmdbEntry {
  readonly network: string;
  readonly prefix: number;
  readonly data: unknown;
}

export interface MmdbBuildOptions {
  readonly recordSize?: 24 | 28 | 32;
  readonly databaseType?: string;
}

type Node = [Child, Child];
type Child = Node | { readonly offset: number } | null;

const MARKER = Buffer.concat([Buffer.from([0xab, 0xcd, 0xef]), Buffer.from('MaxMind.com')]);

export function addressBytes(address: string): number[] {
  if (!address.includes(':')) return address.split('.').map(Number);
  const [head = '', tail] = address.split('::');
  const groups = (part: string) => (part ? part.split(':').map((g) => parseInt(g, 16)) : []);
  const left = groups(head);
  const right = tail === undefined ? [] : groups(tail);
  const all = [...left, ...Array<number>(8 - left.length - right.length).fill(0), ...right];
  return all.flatMap((group) => [group >> 8, group & 0xff]);
}

function control(type: number, size: number): number[] {
  const extra = size >= 29 ? [size - 29] : [];
  const low = Math.min(size, 29);
  return type > 7 ? [low, type - 7, ...extra] : [(type << 5) | low, ...extra];
}

function uint(type: number, value: number): number[] {
  const bytes: number[] = [];
  for (let rest = value; rest > 0; rest = Math.floor(rest / 256)) bytes.unshift(rest % 256);
  return [...control(type, bytes.length), ...bytes];
}

/** Повторная строка пишется указателем, как в настоящих базах DB-IP. */
function encode(value: unknown, out: number[], seen: Map<string, number>): void {
  if (typeof value === 'string') {
    const known = seen.get(value);
    if (known !== undefined && known < 2048) {
      out.push(0x20 | (known >> 8), known & 0xff);
      return;
    }
    seen.set(value, out.length);
    const bytes = Buffer.from(value);
    out.push(...control(2, bytes.length), ...bytes);
    return;
  }
  if (typeof value === 'number') {
    out.push(...uint(6, value));
    return;
  }
  const entries = Object.entries(value as Record<string, unknown>);
  out.push(...control(7, entries.length));
  for (const [key, item] of entries) {
    encode(key, out, seen);
    encode(item, out, seen);
  }
}

function insert(root: Node, entry: MmdbEntry, offset: number): void {
  const raw = addressBytes(entry.network);
  const isV4 = raw.length === 4;
  const bytes = isV4 ? [...Array<number>(12).fill(0), ...raw] : raw;
  const length = isV4 ? entry.prefix + 96 : entry.prefix;
  let node = root;
  for (let bit = 0; bit < length; bit += 1) {
    const side = (bytes[bit >> 3]! >> (7 - (bit % 8))) & 1;
    if (bit === length - 1) node[side] = { offset };
    else node = (node[side] ??= [null, null]) as Node;
  }
}

function record(size: 24 | 28 | 32, left: number, right: number): number[] {
  const be = (value: number, count: number) =>
    Array.from({ length: count }, (_, i) => Math.floor(value / 256 ** (count - 1 - i)) % 256);
  if (size !== 28) return [...be(left, size / 8), ...be(right, size / 8)];
  const middle = ((Math.floor(left / 2 ** 24) & 0x0f) << 4) | (Math.floor(right / 2 ** 24) & 0x0f);
  return [...be(left % 2 ** 24, 3), middle, ...be(right % 2 ** 24, 3)];
}

function serializeTree(root: Node, size: 24 | 28 | 32): { tree: number[]; nodeCount: number } {
  const nodes: Node[] = [root];
  for (let i = 0; i < nodes.length; i += 1) {
    for (const child of nodes[i]!) if (Array.isArray(child)) nodes.push(child);
  }
  const index = new Map(nodes.map((node, i) => [node, i]));
  const value = (child: Child): number => {
    if (child === null) return nodes.length;
    return Array.isArray(child) ? index.get(child)! : nodes.length + 16 + child.offset;
  };
  const tree = nodes.flatMap((node) => record(size, value(node[0]), value(node[1])));
  return { tree, nodeCount: nodes.length };
}

export function buildMmdb(entries: readonly MmdbEntry[], options: MmdbBuildOptions = {}): Buffer {
  const recordSize = options.recordSize ?? 24;
  const data: number[] = [];
  const seen = new Map<string, number>();
  const root: Node = [null, null];
  for (const entry of entries) {
    const offset = data.length;
    encode(entry.data, data, seen);
    insert(root, entry, offset);
  }
  const { tree, nodeCount } = serializeTree(root, recordSize);
  const metadata: number[] = [];
  encode(
    {
      binary_format_major_version: 2,
      database_type: options.databaseType ?? 'DBIP-City-Lite',
      ip_version: 6,
      node_count: nodeCount,
      record_size: recordSize,
    },
    metadata,
    new Map(),
  );
  return Buffer.concat([
    Buffer.from(tree),
    Buffer.alloc(16),
    Buffer.from(data),
    MARKER,
    Buffer.from(metadata),
  ]);
}

export const cityRecord = (names: Record<string, string>) => ({ city: { names } });
