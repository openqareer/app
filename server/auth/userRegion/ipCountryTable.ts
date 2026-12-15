/**
 * B861: страна по IP из локальной таблицы диапазонов (DB-IP Lite Country, CC BY 4.0, https://db-ip.com).
 * Чистый разбор и поиск: ни сети, ни диска. IP нигде не сохраняется и не пишется в журнал.
 * IPv6 сравнивается по старшим 64 битам: диапазоны мельче /64 в таких таблицах не бывают.
 */
export class IpCountryFormatError extends Error {
  constructor(message: string) {
    super(message);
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

export type ParsedIp = { readonly v: 4; readonly n: number } | { readonly v: 6; readonly hi: bigint };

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
  const hi = groups.slice(0, 4).reduce((acc, group) => (acc << 16n) | BigInt(group), 0n);
  return { v: 6, hi };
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
  if (ip.hi === 0n) return true; // :: и ::1
  return (top16 & 0xfe00) === 0xfc00 || (top16 & 0xffc0) === 0xfe80 || (top16 & 0xff00) === 0xff00;
}

function splitCsvLine(line: string): string[] {
  return line.split(',').map((cell) => cell.trim().replace(/^"|"$/gu, ''));
}

function searchRange(starts: ArrayLike<number | bigint>, ends: ArrayLike<number | bigint>, value: number | bigint): number {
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

interface RawRange<T> {
  start: T;
  end: T;
  country: number;
}

interface ParsedRanges {
  readonly countries: string[];
  readonly v4: Array<RawRange<number>>;
  readonly v6: Array<RawRange<bigint>>;
  readonly bad: number;
  readonly lines: number;
  readonly ruRanges: number;
}

function readRanges(csv: string): ParsedRanges {
  const countries: string[] = [];
  const countryIndex = new Map<string, number>();
  const v4: Array<RawRange<number>> = [];
  const v6: Array<RawRange<bigint>> = [];
  let bad = 0;
  let lines = 0;
  let ruRanges = 0;
  for (const rawLine of csv.split(/\r?\n/u)) {
    if (!rawLine.trim()) continue;
    const [from, to, country] = splitCsvLine(rawLine);
    if (/^[A-Za-z_ ]+$/u.test(from ?? '') && lines === 0) continue; // строка заголовка
    lines += 1;
    const start = from ? parseIpAddress(from) : null;
    const end = to ? parseIpAddress(to) : null;
    if (!start || !end || start.v !== end.v || !country || !/^[A-Za-z]{2}$/u.test(country)) {
      bad += 1;
      continue;
    }
    const code = country.toUpperCase();
    let index = countryIndex.get(code);
    if (index === undefined) {
      index = countries.length;
      countries.push(code);
      countryIndex.set(code, index);
    }
    if (code === 'RU') ruRanges += 1;
    if (start.v === 4 && end.v === 4) v4.push({ start: start.n, end: end.n, country: index });
    else if (start.v === 6 && end.v === 6) v6.push({ start: start.hi, end: end.hi, country: index });
  }
  return { countries, v4, v6, bad, lines, ruRanges };
}

export function buildIpCountryTable(csv: string, options: IpCountryTableOptions): IpCountryTable {
  const { countries, v4, v6, bad, lines, ruRanges } = readRanges(csv);
  const good = v4.length + v6.length;
  if (lines === 0 || bad / lines > (options.maxBadShare ?? MAX_BAD_LINE_SHARE)) {
    throw new IpCountryFormatError('country table is not a range list');
  }
  if (good < options.minRecords) throw new IpCountryFormatError(`too few records: ${good}`);
  if (ruRanges < options.minRuRanges) throw new IpCountryFormatError('too few RU ranges');
  v4.sort((a, b) => a.start - b.start);
  v6.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
  const starts4 = Uint32Array.from(v4, (item) => item.start);
  const ends4 = Uint32Array.from(v4, (item) => item.end);
  const codes4 = Uint16Array.from(v4, (item) => item.country);
  const starts6 = BigUint64Array.from(v6, (item) => item.start);
  const ends6 = BigUint64Array.from(v6, (item) => item.end);
  const codes6 = Uint16Array.from(v6, (item) => item.country);
  return {
    records: good,
    lookup(ip) {
      const parsed = parseIpAddress(ip);
      if (!parsed || isLocal(parsed)) return null;
      if (parsed.v === 4) {
        const at = searchRange(starts4, ends4, parsed.n);
        return at < 0 ? null : (countries[codes4[at]!] ?? null);
      }
      const at = searchRange(starts6, ends6, parsed.hi);
      return at < 0 ? null : (countries[codes6[at]!] ?? null);
    },
  };
}
