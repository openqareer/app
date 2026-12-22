/**
 * B918: вакансии списка для языка. Из свежей части каждого города остаются вакансии на языке
 * страницы и английские (без hh.ru и без кириллицы): сначала на языке страницы, потом английские,
 * потом без распознанного языка. Один работодатель не занимает первую страницу. Порядок считается
 * раз в пять минут; хранятся только ключи карточек.
 */
import type { WorkFormat } from '../../shared/workFormat';
import type { CatalogLanguage } from './catalogLanguageRegions';
import type { CatalogEntriesPage, CatalogEntriesQuery } from './vacancyCatalogProjection';
import { vacancyTextLanguage, type VacancyTextLanguage } from './vacancyLanguage';

export type EntriesReader = (query: CatalogEntriesQuery) => CatalogEntriesPage | undefined;
type Row = CatalogEntriesPage['items'][number];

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
}

export interface LanguageList {
  readonly keys: readonly string[];
  /** Просмотрены все вакансии списка: число ключей — точное. */
  readonly complete: boolean;
}

const TTL_MS = 5 * 60_000;
const MAX_LISTS = 300;
const MAX_REMEMBERED = 100_000;
/**
 * Фильтр читает базу синхронно. Без общего предела корень языка просматривал по 4 000 строк на
 * каждый из 19 городов: на базе прода до 6,7 с (23.12). 6 000 строк — меньше секунды.
 */
export const FILTER_SCAN_BUDGET = 6000;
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
  let complete = true;
  const filtered =
    request.format !== undefined || request.salaryFrom !== undefined || Boolean(request.company);
  const scanCap = Math.min(
    FILTER_SCAN_PER_PLACE,
    Math.floor(FILTER_SCAN_BUDGET / request.places.length),
  );
  for (const place of request.places) {
    const page = reader({
      limit: request.perPlace,
      place,
      knownTotal: 0,
      ...(filtered ? { scanCap } : {}),
      ...(request.role ? { role: request.role } : {}),
      ...(request.format ? { format: request.format } : {}),
      ...(request.salaryFrom !== undefined ? { salaryFrom: request.salaryFrom } : {}),
      ...(request.company ? { company: request.company } : {}),
    });
    if (!page) return undefined;
    if (page.nextCursor) complete = false;
    for (const row of page.items) rows.set(row.key, row);
  }
  return { keys: ordered(request.code, [...rows.values()]), complete };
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
