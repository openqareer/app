/**
 * B918: вакансии списка для языка. Из свежей части каждого города остаются вакансии на языке
 * страницы и английские (без hh.ru и без кириллицы): сначала на языке страницы, потом английские,
 * потом без распознанного языка. Один работодатель не занимает первую страницу. Порядок считается
 * раз в пять минут; хранятся только ключи карточек.
 *
 * Список не кончается на просмотренном куске: место остановки каждого города уходит в адрес
 * «Показать ещё» (`from`), и следующий кусок читается оттуда.
 */
import type { WorkFormat } from '../../shared/workFormat';
import type { CatalogLanguage } from './catalogLanguageRegions';
import type {
  CatalogCursor,
  CatalogEntriesPage,
  CatalogEntriesQuery,
} from './vacancyCatalogProjection';
import { vacancyTextLanguage, type VacancyTextLanguage } from './vacancyLanguage';

export type EntriesReader = (query: CatalogEntriesQuery) => CatalogEntriesPage | undefined;
type Row = CatalogEntriesPage['items'][number];

/** Где остановился просмотр каждого города, у которого есть что читать дальше. */
export type PlaceCursors = Readonly<Record<string, CatalogCursor>>;

export interface LanguageListRequest {
  readonly code: CatalogLanguage;
  readonly places: readonly string[];
  readonly role?: string;
  /** Сколько свежих вакансий одного города просматривать. */
  readonly perPlace: number;
  readonly format?: WorkFormat;
  /** Рублей в месяц, как хранит база. */
  readonly salaryFrom?: number;
  readonly company?: string;
  /** Продолжение: читаются только названные здесь города, каждый со своего места. */
  readonly from?: PlaceCursors;
}

export interface LanguageList {
  readonly keys: readonly string[];
  /** Нет — список дочитан до конца. */
  readonly next?: PlaceCursors;
}

const TTL_MS = 5 * 60_000;
const MAX_LISTS = 300;
const MAX_REMEMBERED = 100_000;
/**
 * Фильтр читает базу синхронно. Без общего предела корень языка просматривал по 4 000 строк на
 * каждый из 19 городов: на базе прода до 6,7 с. При 6 000 строк на холодной базе 1,3 с, при
 * 4 000 — около 0,85 с (замеры 23.12).
 */
export const FILTER_SCAN_BUDGET = 4000;
/** Предел одного города — тот же, что у русского списка (`FACET_SCAN_CAP`). */
const FILTER_SCAN_PER_PLACE = 4000;
/** Столько вакансий одного работодателя стоят подряд с самыми свежими. */
const PER_EMPLOYER = 2;

const HH_URL = /^https?:\/\/(?:[^/]*\.)?(?:hh\.(?:ru|kz|uz)|rabota\.by)(?:\/|$)/iu;
const CYRILLIC = /[\u0400-\u04FF]/u;

const languageByKey = new Map<string, VacancyTextLanguage>();

export function entryLanguage(row: Pick<Row, 'key' | 'title' | 'summary'>): VacancyTextLanguage {
  const known = languageByKey.get(row.key);
  if (known) return known;
  const found = vacancyTextLanguage(row.title, row.summary);
  if (languageByKey.size >= MAX_REMEMBERED) languageByKey.clear();
  languageByKey.set(row.key, found);
  return found;
}

/** Вакансия годится странице языка: место в порядке (меньше — выше) или undefined. */
export function languageRank(
  code: CatalogLanguage,
  row: Pick<Row, 'key' | 'title' | 'summary' | 'location' | 'sourceUrl'>,
): number | undefined {
  if (HH_URL.test(row.sourceUrl) || CYRILLIC.test(row.location ?? '')) return undefined;
  const language = entryLanguage(row);
  if (language === code.split('-')[0]) return 0;
  if (language === 'en') return 1;
  return language === 'unknown' ? 2 : undefined;
}

interface Ranked {
  readonly row: Row;
  readonly rank: number;
  readonly turn: number;
}

function ordered(code: CatalogLanguage, rows: readonly Row[]): string[] {
  const newest = [...rows].sort(
    (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt) || a.key.localeCompare(b.key),
  );
  const seen = new Map<string, number>();
  const ranked: Ranked[] = [];
  for (const row of newest) {
    const rank = languageRank(code, row);
    if (rank === undefined) continue;
    const employer = `${rank}|${row.company.toLowerCase()}`;
    const count = seen.get(employer) ?? 0;
    seen.set(employer, count + 1);
    ranked.push({ row, rank, turn: Math.floor(count / PER_EMPLOYER) });
  }
  // Сортировка устойчивая: внутри круга остаётся порядок по дате.
  return ranked.sort((a, b) => a.rank - b.rank || a.turn - b.turn).map((item) => item.row.key);
}

function read(reader: EntriesReader, request: LanguageListRequest): LanguageList | undefined {
  const rows = new Map<string, Row>();
  const next: Record<string, CatalogCursor> = {};
  const { from } = request;
  const places = from ? request.places.filter((place) => from[place]) : request.places;
  const filtered =
    request.format !== undefined || request.salaryFrom !== undefined || Boolean(request.company);
  const scanCap = Math.min(FILTER_SCAN_PER_PLACE, Math.floor(FILTER_SCAN_BUDGET / places.length));
  for (const place of places) {
    const page = reader({
      limit: request.perPlace,
      place,
      knownTotal: 0,
      ...(filtered ? { scanCap } : {}),
      ...(from ? { after: from[place]! } : {}),
      ...(request.role ? { role: request.role } : {}),
      ...(request.format ? { format: request.format } : {}),
      ...(request.salaryFrom !== undefined ? { salaryFrom: request.salaryFrom } : {}),
      ...(request.company ? { company: request.company } : {}),
    });
    if (!page) return undefined;
    if (page.nextCursor) next[place] = page.nextCursor;
    for (const row of page.items) rows.set(row.key, row);
  }
  return {
    keys: ordered(request.code, [...rows.values()]),
    ...(Object.keys(next).length > 0 ? { next } : {}),
  };
}

/** Параметр адреса «Показать ещё»: список троек «город, время, ключ». */
export function encodeFrom(cursors: PlaceCursors): string {
  const items = Object.entries(cursors).map(([place, c]) => [place, c.publishedMs, c.key]);
  return Buffer.from(JSON.stringify(items), 'utf8').toString('base64url');
}

const MAX_FROM_LENGTH = 4000;

function cursorEntry(item: unknown): [string, CatalogCursor] | undefined {
  if (!Array.isArray(item) || item.length !== 3) return undefined;
  const [place, publishedMs, key] = item as unknown[];
  if (typeof place !== 'string' || place.length > 64) return undefined;
  if (typeof publishedMs !== 'number' || !Number.isSafeInteger(publishedMs) || publishedMs < 0) {
    return undefined;
  }
  if (typeof key !== 'string' || key.length === 0 || key.length > 128) return undefined;
  return [place, { publishedMs, key }];
}

/** Чужой или испорченный параметр — это первая страница, а не ошибка. */
export function decodeFrom(raw: unknown): PlaceCursors | undefined {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > MAX_FROM_LENGTH) return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'));
  } catch {
    return undefined;
  }
  if (!Array.isArray(parsed) || parsed.length === 0) return undefined;
  const entries = parsed.map(cursorEntry);
  if (entries.some((entry) => !entry)) return undefined;
  return Object.fromEntries(entries as [string, CatalogCursor][]);
}

const lists = new WeakMap<object, Map<string, { at: number; list: LanguageList }>>();

export function languageList(
  owner: object,
  reader: EntriesReader,
  request: LanguageListRequest,
  now = Date.now(),
): LanguageList | undefined {
  const cache = lists.get(owner) ?? new Map<string, { at: number; list: LanguageList }>();
  lists.set(owner, cache);
  const id = JSON.stringify(request);
  const known = cache.get(id);
  if (known && now - known.at < TTL_MS) return known.list;
  const list = read(reader, request);
  if (!list) return undefined;
  if (cache.size >= MAX_LISTS) cache.delete(cache.keys().next().value!);
  cache.set(id, { at: now, list });
  return list;
}
