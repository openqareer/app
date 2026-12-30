/**
 * B1000: сколько открытых карточек в каждом месте и в каждой паре «место + роль», окнами по rowid.
 * Прод 30.12: одна группировка всего каталога держала снимок минутами, и WAL вырос до 1 518 МБ.
 *
 * Строка читается один раз. Верхний rowid берётся в начале: добавленная позже ждёт следующей карты,
 * а изменившаяся между окнами считается такой, какой её застало окно.
 */
import type { DatabaseSync } from 'node:sqlite';
import { streamInWindows, type WindowedReadOptions } from '../data/windowedRead';
import {
  addWindows,
  countingWindows,
  landingWindowOptions,
  NO_WINDOWS,
  type WindowTotals,
} from '../landing/landingWindows';
import { publicCatalogEntrySql } from '../vacancies/catalogTextHidden';
import { MIN_LISTING_SIZE } from '../vacancies/vacancyCatalogFacets';
import type { ListingCount } from './catalogListingHistory';

export interface ListingRow extends ListingCount {
  /** День самой свежей публикации, `YYYY-MM-DD`. */
  readonly freshest: string | null;
}

export interface ListingCounts {
  readonly rows: ListingRow[];
  readonly windows: WindowTotals;
}

export interface ListingCountOptions extends WindowedReadOptions {
  /** Ячеек таблицы групп в начале, степень двойки; тесты начинают с малого. */
  readonly firstSlots?: number;
}

/** 4,2 млн ячеек, 50 МБ: хватает на 3,3 млн групп без роста. */
const FIRST_SLOTS = 2 ** 22;
const MAX_WINDOW_ROWS = 10_000;
const DAY_MS = 86_400_000;

/** `OPENQAREER_SITEMAP_WINDOWS=off` возвращает прежний запрос одним оператором. */
export function sitemapWindowsOn(
  value: string | undefined = process.env.OPENQAREER_SITEMAP_WINDOWS,
): boolean {
  return value !== 'off';
}

/**
 * B895 (prod 20.12): some boards date a posting weeks ahead (23 cards, up to
 * 2027-01-15), and /vacancies told search engines it changes in January. Such a
 * posting still counts, but it dates nothing; with no other date none is given.
 */
const WINDOW_SQL = (): string => `SELECT place_slug AS place, role_slug AS role,
       CASE WHEN published_ms <= ?3 THEN substr(published_at, 1, 10) END AS day
  FROM catalog_entries NOT INDEXED
 WHERE rowid > ?1 AND rowid <= ?2 AND ${publicCatalogEntrySql()} AND place_slug IS NOT NULL`;

interface CardRow {
  readonly place: string;
  readonly role: string | null;
  readonly day: string | null;
}

/** Ноль — даты нет: пустая, неразборчивая или из будущего. */
function dayNumber(day: string | null): number {
  const ms = day ? Date.parse(day) : Number.NaN;
  return ms > 0 ? Math.floor(ms / DAY_MS) : 0;
}

const dayText = (day: number): string | null =>
  day > 0 ? new Date(day * DAY_MS).toISOString().slice(0, 10) : null;

interface Listing {
  readonly place: string;
  readonly role: string | null;
  count: number;
  day: number;
}

/** 53 бита (cyrb53); разделителя в слагах нет, поэтому место без роли с парой не спутать. */
function groupHash(place: string, role: string | null): number {
  const text = role === null ? place : `${place}\n${role}`;
  let high = 0xdeadbeef;
  let low = 0x41c6ce57;
  for (let i = 0; i < text.length; i += 1) {
    const unit = text.charCodeAt(i);
    high = Math.imul(high ^ unit, 2_654_435_761);
    low = Math.imul(low ^ unit, 1_597_334_677);
  }
  high =
    Math.imul(high ^ (high >>> 16), 2_246_822_507) ^ Math.imul(low ^ (low >>> 13), 3_266_489_909);
  low =
    Math.imul(low ^ (low >>> 16), 2_246_822_507) ^ Math.imul(high ^ (high >>> 13), 3_266_489_909);
  // Ноль — пустая ячейка.
  return 4_294_967_296 * (2_097_151 & low) + (high >>> 0) || 1;
}

const DAY_BITS = 16;
const DAY_MASK = 2 ** DAY_BITS - 1;
/** Признак в `state`: у группы уже есть список, остальные биты — его номер. */
const LISTED = 2 ** 31;
const FULL_SHARE = 0.8;

/**
 * Прод 25.12: из 1,65 млн групп около 1,6 млн держат одну-две карточки, и их названия заняли бы сотни
 * мегабайт. Поэтому группа живёт в таблице как хеш, счёт до трёх и день (12 байт), а название хранится
 * только у тех, что доросли до `MIN_LISTING_SIZE`. Совпадение хешей у двух из 2 млн групп — раз на
 * несколько тысяч сборок, и ошибка тогда — счёт одного списка.
 */
class GroupTally {
  private keys: Float64Array;
  /** Меньше трёх карточек: `count << 16 | day`; иначе `LISTED | номер списка`. */
  private state: Uint32Array;
  private used = 0;
  private readonly lists: Listing[] = [];

  constructor(slots: number) {
    this.keys = new Float64Array(slots);
    this.state = new Uint32Array(slots);
  }

  add(place: string, role: string | null, day: number): void {
    if (this.used >= this.keys.length * FULL_SHARE) this.grow();
    const slot = this.slotOf(groupHash(place, role));
    const state = this.state[slot]!;
    if (state >= LISTED) {
      const list = this.lists[state - LISTED]!;
      list.count += 1;
      list.day = Math.max(list.day, day);
      return;
    }
    const count = (state >>> DAY_BITS) + 1;
    const latest = Math.max(state & DAY_MASK, day);
    if (count < MIN_LISTING_SIZE) {
      this.state[slot] = (count << DAY_BITS) | latest;
      return;
    }
    this.state[slot] = LISTED + this.lists.length;
    this.lists.push({ place, role, count, day: latest });
  }

  rows(): ListingRow[] {
    return this.lists.map(({ place, role, count, day }) => ({
      place,
      ...(role === null ? {} : { role }),
      count,
      freshest: dayText(day),
    }));
  }

  /** Ячейка группы; новая группа занимает первую свободную. */
  private slotOf(hash: number): number {
    const mask = this.keys.length - 1;
    let slot = hash % this.keys.length;
    while (this.keys[slot] !== 0 && this.keys[slot] !== hash) slot = (slot + 1) & mask;
    if (this.keys[slot] === 0) {
      this.keys[slot] = hash;
      this.used += 1;
    }
    return slot;
  }

  private grow(): void {
    const { keys, state } = this;
    this.keys = new Float64Array(keys.length * 2);
    this.state = new Uint32Array(keys.length * 2);
    this.used = 0;
    for (const [from, hash] of keys.entries())
      if (hash !== 0) this.state[this.slotOf(hash)] = state[from]!;
  }
}

/** Суррогаты UTF-16 идут после всех знаков BMP, как в байтах UTF-8. */
const utf8Rank = (unit: number): number => {
  if (unit < 0xd800) return unit;
  return unit < 0xe000 ? unit + 0x2000 : unit - 0x800;
};

/** Порядок SQLite (BINARY) без буферов: на сотнях тысяч списков они занимали десятки мегабайт. */
function compareText(a: string, b: string): number {
  const shared = Math.min(a.length, b.length);
  for (let i = 0; i < shared; i += 1) {
    const order = utf8Rank(a.charCodeAt(i)) - utf8Rank(b.charCodeAt(i));
    if (order !== 0) return order;
  }
  return a.length - b.length;
}

/** Как в прежнем запросе; место раньше своих ролей, потому что NULL в SQLite идёт первым. */
const byCount = (a: ListingRow, b: ListingRow): number =>
  b.count - a.count || compareText(a.place, b.place) || compareText(a.role ?? '', b.role ?? '');

function countInWindows(
  database: DatabaseSync,
  now: Date,
  { firstSlots = FIRST_SLOTS, ...options }: ListingCountOptions,
): ListingCounts {
  const tally = new GroupTally(firstSlots);
  let windows = NO_WINDOWS;
  // Настройки окон общие с главной, выключатель свой.
  const base = landingWindowOptions(database, { maxRows: MAX_WINDOW_ROWS, ...options }, 'on') ?? {};
  streamInWindows<CardRow>(
    database,
    { table: 'catalog_entries', sql: WINDOW_SQL(), params: [now.getTime()] },
    ({ place, role, day }) => {
      const number = dayNumber(day);
      tally.add(place, null, number);
      if (role !== null) tally.add(place, role, number);
    },
    countingWindows(base, (window) => (windows = addWindows(windows, window))),
  );
  return { rows: tally.rows().sort(byCount), windows };
}

const WHOLE_SQL = (): string => {
  const freshest = 'max(CASE WHEN published_ms <= ? THEN published_at END) AS freshest';
  return `SELECT place_slug, NULL AS role_slug, count(*) AS count, ${freshest}
       FROM catalog_entries
      WHERE ${publicCatalogEntrySql()} AND place_slug IS NOT NULL
      GROUP BY place_slug
     HAVING count(*) >= ?
      UNION ALL
     SELECT place_slug, role_slug, count(*) AS count, ${freshest}
       FROM catalog_entries
      WHERE ${publicCatalogEntrySql()}
        AND place_slug IS NOT NULL AND role_slug IS NOT NULL
      GROUP BY place_slug, role_slug
     HAVING count(*) >= ?
      ORDER BY count DESC, place_slug ASC, role_slug ASC`;
};

function countAtOnce(database: DatabaseSync, now: Date): ListingCounts {
  const rows = database
    .prepare(WHOLE_SQL())
    .all(now.getTime(), MIN_LISTING_SIZE, now.getTime(), MIN_LISTING_SIZE) as Array<{
    place_slug: string;
    role_slug: string | null;
    count: number;
    freshest: string | null;
  }>;
  return {
    rows: rows.map((row) => ({
      place: row.place_slug,
      ...(row.role_slug ? { role: row.role_slug } : {}),
      count: row.count,
      freshest: row.freshest?.slice(0, 10) || null,
    })),
    windows: NO_WINDOWS,
  };
}

export function countSitemapListings(
  database: DatabaseSync,
  now: Date,
  options: ListingCountOptions = {},
  windowsOn: boolean = sitemapWindowsOn(),
): ListingCounts {
  return windowsOn ? countInWindows(database, now, options) : countAtOnce(database, now);
}
