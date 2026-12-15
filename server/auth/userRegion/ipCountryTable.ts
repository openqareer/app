/**
 * B861: страна по IP из локальной таблицы диапазонов (DB-IP Lite Country, CC BY 4.0, https://db-ip.com).
 * Чистый разбор и поиск: ни сети, ни диска. IP нигде не сохраняется и не пишется в журнал.
 * IPv6 хранится и сравнивается по полным 128 битам (две колонки по 64 бита): в живом файле DB-IP есть
 * диапазоны с границей внутри /64, и в них разные страны.
 */
export type IpCountryFailure = 'not-gzip' | 'not-range-list' | 'too-few-records' | 'too-few-ru-ranges' | 'out-of-order';

export interface IpCountryStats {
  readonly rows: number;
  readonly records: number;
  readonly ruRanges: number;
  readonly badLines: number;
}

/** Отказ в файле: причина и счётчики строк, без содержимого файла. */
export class IpCountryFormatError extends Error {
  constructor(
    readonly reason: IpCountryFailure,
    readonly stats: IpCountryStats = { rows: 0, records: 0, ruRanges: 0, badLines: 0 },
  ) {
    super(reason);
    this.name = 'IpCountryFormatError';
  }
}

export interface IpCountryTable {
  /** Код страны «RU» или null: адрес не разобран, частный или в таблице его нет. */
  lookup(ip: string): string | null;
  readonly records: number;
}

export interface IpCountryTableOptions {
  /** Меньше записей — файл считается битым. */
  readonly minRecords: number;
  /** Меньше диапазонов РФ — файл считается битым (признак был бы бессмысленным). */
  readonly minRuRanges: number;
  /** Доля битых строк, выше которой файл отвергается; по умолчанию 1 %. */
  readonly maxBadShare?: number;
}

export type ParsedIp = { readonly v: 4; readonly n: number } | { readonly v: 6; readonly hi: bigint; readonly lo: bigint };

const MAX_BAD_LINE_SHARE = 0.01;

function parseV4(text: string): number | null {
  const parts = text.split('.');
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/u.test(part)) return null;
    const octet = Number(part);
    if (octet > 255) return null;
    value = value * 256 + octet;
  }
  return value;
}

function parseV6Groups(text: string): number[] | null {
  const halves = text.split('::');
  if (halves.length > 2) return null;
  const read = (part: string): number[] | null => {
    if (part === '') return [];
    const groups: number[] = [];
    for (const group of part.split(':')) {
      if (!/^[0-9a-f]{1,4}$/iu.test(group)) return null;
      groups.push(parseInt(group, 16));
    }
    return groups;
  };
  const head = read(halves[0] ?? '');
  const tail = halves.length === 2 ? read(halves[1] ?? '') : [];
  if (!head || !tail) return null;
  if (halves.length === 1) return head.length === 8 ? head : null;
  const missing = 8 - head.length - tail.length;
  return missing < 1 ? null : [...head, ...Array<number>(missing).fill(0), ...tail];
}

/** Разбор адреса; null — не адрес. IPv4 внутри IPv6 (::ffff:a.b.c.d) читается как IPv4. */
export function parseIpAddress(raw: string): ParsedIp | null {
  const text = raw.trim();
  if (!text) return null;
  if (!text.includes(':')) {
    const n = parseV4(text);
    return n === null ? null : { v: 4, n };
  }
  const lastColon = text.lastIndexOf(':');
  const tailV4 = text.includes('.') ? parseV4(text.slice(lastColon + 1)) : null;
  if (text.includes('.')) {
    if (tailV4 === null) return null;
    const head = parseV6Groups(`${text.slice(0, lastColon + 1)}0:0`);
    if (!head) return null;
    const mapped = head.slice(0, 5).every((group) => group === 0) && head[5] === 0xffff;
    return mapped ? { v: 4, n: tailV4 } : null;
  }
  const groups = parseV6Groups(text);
  if (!groups) return null;
  const word = (from: number) => groups.slice(from, from + 4).reduce((acc, group) => (acc << 16n) | BigInt(group), 0n);
  return { v: 6, hi: word(0), lo: word(4) };
}

const PRIVATE_V4: ReadonlyArray<readonly [number, number]> = [
  [0x00000000, 0x00ffffff], // 0.0.0.0/8
  [0x0a000000, 0x0affffff], // 10/8
  [0x64400000, 0x647fffff], // 100.64/10
  [0x7f000000, 0x7fffffff], // 127/8
  [0xa9fe0000, 0xa9feffff], // 169.254/16
  [0xac100000, 0xac1fffff], // 172.16/12
  [0xc0a80000, 0xc0a8ffff], // 192.168/16
  [0xe0000000, 0xffffffff], // multicast и резерв
];

function isLocal(ip: ParsedIp): boolean {
  if (ip.v === 4) return PRIVATE_V4.some(([from, to]) => ip.n >= from && ip.n <= to);
  const top16 = Number(ip.hi >> 48n);
  if (ip.hi === 0n && ip.lo <= 1n) return true; // :: и ::1
  return (top16 & 0xfe00) === 0xfc00 || (top16 & 0xffc0) === 0xfe80 || (top16 & 0xff00) === 0xff00;
}

function splitCsvLine(line: string): string[] {
  return line.split(',').map((cell) => cell.trim().replace(/^"|"$/gu, ''));
}

function searchRange<T extends number | bigint>(
  starts: ArrayLike<T>,
  ends: ArrayLike<T>,
  value: T,
): number {
  let low = 0;
  let high = starts.length - 1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    if (value < starts[middle]!) high = middle - 1;
    else if (value > ends[middle]!) low = middle + 1;
    else return middle;
  }
  return -1;
}

/** Сравнение 128-битных значений, заданных парами (старшие, младшие 64 бита). */
function compare128(hiA: bigint, loA: bigint, hiB: bigint, loB: bigint): number {
  if (hiA !== hiB) return hiA < hiB ? -1 : 1;
  if (loA !== loB) return loA < loB ? -1 : 1;
  return 0;
}

interface Columns6 {
  readonly startsHi: BigUint64Array;
  readonly startsLo: BigUint64Array;
  readonly endsHi: BigUint64Array;
  readonly endsLo: BigUint64Array;
}

function searchRange6(columns: Columns6, hi: bigint, lo: bigint): number {
  let low = 0;
  let high = columns.startsHi.length - 1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    if (compare128(hi, lo, columns.startsHi[middle]!, columns.startsLo[middle]!) < 0) high = middle - 1;
    else if (compare128(hi, lo, columns.endsHi[middle]!, columns.endsLo[middle]!) > 0) low = middle + 1;
    else return middle;
  }
  return -1;
}

class NumColumn<T extends Uint16Array | Uint32Array> {
  data: T;
  length = 0;
  constructor(private readonly make: (size: number) => T) {
    this.data = make(1024);
  }
  push(value: number): void {
    if (this.length === this.data.length) {
      const grown = this.make(this.length * 2);
      grown.set(this.data);
      this.data = grown;
    }
    this.data[this.length++] = value;
  }
  view(): T {
    return this.data.subarray(0, this.length) as T;
  }
}

class BigColumn {
  data = new BigUint64Array(1024);
  length = 0;
  push(value: bigint): void {
    if (this.length === this.data.length) {
      const grown = new BigUint64Array(this.length * 2);
      grown.set(this.data);
      this.data = grown;
    }
    this.data[this.length++] = value;
  }
  view(): BigUint64Array {
    return this.data.subarray(0, this.length);
  }
}

const CHUNK_BYTES = 32 * 1024;

/** Уступка циклу событий между порциями разбора. */
export type YieldToLoop = () => Promise<void>;
const defaultYield: YieldToLoop = () => new Promise((resolve) => setImmediate(resolve));

class RangeReader {
  readonly countries: string[] = [];
  private readonly countryIndex = new Map<string, number>();
  readonly starts4 = new NumColumn((n) => new Uint32Array(n));
  readonly ends4 = new NumColumn((n) => new Uint32Array(n));
  readonly codes4 = new NumColumn((n) => new Uint16Array(n));
  readonly starts6Hi = new BigColumn();
  readonly starts6Lo = new BigColumn();
  readonly ends6Hi = new BigColumn();
  readonly ends6Lo = new BigColumn();
  readonly codes6 = new NumColumn((n) => new Uint16Array(n));
  rows = 0;
  bad = 0;
  ruRanges = 0;
  private lastEnd4 = -1;
  private lastEnd6Hi = -1n;
  private lastEnd6Lo = 0n;

  get records(): number {
    return this.starts4.length + this.starts6Hi.length;
  }

  stats(): IpCountryStats {
    return { rows: this.rows, records: this.records, ruRanges: this.ruRanges, badLines: this.bad };
  }

  private codeIndex(code: string): number {
    let index = this.countryIndex.get(code);
    if (index === undefined) {
      index = this.countries.length;
      this.countries.push(code);
      this.countryIndex.set(code, index);
    }
    return index;
  }

  private outOfOrder(): never {
    throw new IpCountryFormatError('out-of-order', this.stats());
  }

  line(rawLine: string): void {
    if (!rawLine.trim()) return;
    const [from, to, country] = splitCsvLine(rawLine);
    if (this.rows === 0 && /^[A-Za-z_ ]+$/u.test(from ?? '')) return; // строка заголовка
    this.rows += 1;
    const start = from ? parseIpAddress(from) : null;
    const end = to ? parseIpAddress(to) : null;
    if (!start || !end || start.v !== end.v || !country || !/^[A-Za-z]{2}$/u.test(country)) {
      this.bad += 1;
      return;
    }
    const code = country.toUpperCase();
    if (start.v === 4 && end.v === 4) {
      if (end.n < start.n) return void (this.bad += 1);
      if (start.n <= this.lastEnd4) this.outOfOrder();
      this.lastEnd4 = end.n;
      this.starts4.push(start.n);
      this.ends4.push(end.n);
      this.codes4.push(this.codeIndex(code));
    } else if (start.v === 6 && end.v === 6) {
      if (compare128(end.hi, end.lo, start.hi, start.lo) < 0) return void (this.bad += 1);
      if (compare128(start.hi, start.lo, this.lastEnd6Hi, this.lastEnd6Lo) <= 0) this.outOfOrder();
      this.lastEnd6Hi = end.hi;
      this.lastEnd6Lo = end.lo;
      this.starts6Hi.push(start.hi);
      this.starts6Lo.push(start.lo);
      this.ends6Hi.push(end.hi);
      this.ends6Lo.push(end.lo);
      this.codes6.push(this.codeIndex(code));
    }
    if (code === 'RU') this.ruRanges += 1;
  }
}

async function readAll(source: Buffer, yieldToLoop: YieldToLoop): Promise<RangeReader> {
  const reader = new RangeReader();
  let position = 0;
  while (position < source.length) {
    let end = Math.min(position + CHUNK_BYTES, source.length);
    if (end < source.length) {
      const newline = source.indexOf(10, end);
      end = newline < 0 ? source.length : newline + 1;
    }
    for (const line of source.toString('latin1', position, end).split('\n')) reader.line(line.replace(/\r$/u, ''));
    position = end;
    await yieldToLoop();
  }
  return reader;
}

/**
 * Разбор порциями с уступкой циклу событий (сайт не замирает). Диапазоны в файле идут по возрастанию
 * и не пересекаются (так выдаёт DB-IP); иначе файл считается битым, сортировки нет.
 */
export async function buildIpCountryTable(
  source: Buffer | string,
  options: IpCountryTableOptions,
  yieldToLoop: YieldToLoop = defaultYield,
): Promise<IpCountryTable> {
  const reader = await readAll(typeof source === 'string' ? Buffer.from(source) : source, yieldToLoop);
  const stats = reader.stats();
  if (reader.rows === 0 || reader.bad / reader.rows > (options.maxBadShare ?? MAX_BAD_LINE_SHARE)) {
    throw new IpCountryFormatError('not-range-list', stats);
  }
  if (reader.records < options.minRecords) throw new IpCountryFormatError('too-few-records', stats);
  if (reader.ruRanges < options.minRuRanges) throw new IpCountryFormatError('too-few-ru-ranges', stats);
  const { countries } = reader;
  const starts4 = reader.starts4.view();
  const ends4 = reader.ends4.view();
  const codes4 = reader.codes4.view();
  const columns6: Columns6 = {
    startsHi: reader.starts6Hi.view(),
    startsLo: reader.starts6Lo.view(),
    endsHi: reader.ends6Hi.view(),
    endsLo: reader.ends6Lo.view(),
  };
  const codes6 = reader.codes6.view();
  return {
    records: reader.records,
    lookup(ip) {
      const parsed = parseIpAddress(ip);
      if (!parsed || isLocal(parsed)) return null;
      if (parsed.v === 4) {
        const at = searchRange(starts4, ends4, parsed.n);
        return at < 0 ? null : (countries[codes4[at]!] ?? null);
      }
      const at = searchRange6(columns6, parsed.hi, parsed.lo);
      return at < 0 ? null : (countries[codes6[at]!] ?? null);
    },
  };
}
