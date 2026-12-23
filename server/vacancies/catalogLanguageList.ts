/**
 * B918: вакансии списка для языка. Из свежей части каждого города остаются вакансии на языке
 * страницы и английские (без hh.ru и без кириллицы): сначала на языке страницы, потом английские,
 * потом без распознанного языка. Один работодатель не занимает первую страницу. Порядок считается
 * раз в пять минут; хранятся только ключи и то, по чему отбирают фильтры. Фильтры страницы
 * отбирают из этого списка в памяти: значение в адресе не заставляет читать базу заново.
 */
import { workFormatOf, type StoredWorkFormat, type WorkFormat } from '../../shared/workFormat';
import { getCurrencyRates } from '../currency/cbrRates';
import { salaryMonthRub } from '../data/catalogEntryFacets';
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
  /** Сколько из `keys` называют зарплату и сколько — вилку «от — до». */
  readonly withSalary: number;
  readonly withRange: number;
}

interface Listed {
  readonly key: string;
  /** Название работодателя в нижнем регистре. */
  readonly company: string;
  readonly format: StoredWorkFormat;
  readonly salaryRub: number | null;
  readonly salary: 'none' | 'one' | 'range';
}

interface Cached {
  readonly at: number;
  readonly items: readonly Listed[];
  readonly complete: boolean;
}

const TTL_MS = 5 * 60_000;
const MAX_LISTS = 300;
const MAX_REMEMBERED = 100_000;
/** Столько вакансий одного работодателя стоят подряд с самыми свежими. */
const PER_EMPLOYER = 2;

const HH_URL = /^https?:\/\/(?:[^/]*\.)?(?:hh\.(?:ru|kz|uz)|rabota\.by)(?:\/|$)/iu;
const RANGE = /\d\s*—\s*\d/u;
const CYRILLIC = /[\u0400-\u04FF]/u;

const languageByKey = new Map<string, VacancyTextLanguage>();

export function entryLanguage(row: Pick<Row, 'key' | 'title' | 'summary'>): VacancyTextLanguage {
  // Длина текста в ключе: дочитанный позже текст определяется заново.
  const id = `${row.key}:${row.summary.length}`;
  const known = languageByKey.get(id);
  if (known) return known;
  const found = vacancyTextLanguage(row.title, row.summary);
  if (languageByKey.size >= MAX_REMEMBERED) languageByKey.clear();
  languageByKey.set(id, found);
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

function ordered(code: CatalogLanguage, rows: readonly Row[]): Row[] {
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
  return ranked.sort((a, b) => a.rank - b.rank || a.turn - b.turn).map((item) => item.row);
}

function listed(row: Row): Listed {
  const label = row.salaryLabel;
  return {
    key: row.key,
    company: row.company.toLowerCase(),
    format: workFormatOf(row),
    salaryRub: salaryMonthRub(label, getCurrencyRates()),
    salary: !label ? 'none' : RANGE.test(label) ? 'range' : 'one',
  };
}

function read(reader: EntriesReader, request: LanguageListRequest): Omit<Cached, 'at'> | undefined {
  const rows = new Map<string, Row>();
  let complete = true;
  for (const place of request.places) {
    const page = reader({
      limit: request.perPlace,
      place,
      knownTotal: 0,
      ...(request.role ? { role: request.role } : {}),
    });
    if (!page) return undefined;
    if (page.nextCursor) complete = false;
    for (const row of page.items) rows.set(row.key, row);
  }
  return { items: ordered(request.code, [...rows.values()]).map(listed), complete };
}

function filtered(cached: Cached, request: LanguageListRequest): LanguageList {
  const { format, salaryFrom } = request;
  const company = request.company?.trim().toLowerCase();
  const items = cached.items.filter(
    (item) =>
      (!format || item.format === format) &&
      (salaryFrom === undefined || (item.salaryRub ?? -1) >= salaryFrom) &&
      (!company || item.company === company),
  );
  return {
    keys: items.map((item) => item.key),
    complete: cached.complete,
    withSalary: items.filter((item) => item.salary !== 'none').length,
    withRange: items.filter((item) => item.salary === 'range').length,
  };
}

const lists = new WeakMap<object, Map<string, Cached>>();

export function languageList(
  owner: object,
  reader: EntriesReader,
  request: LanguageListRequest,
  now = Date.now(),
): LanguageList | undefined {
  const cache = lists.get(owner) ?? new Map<string, Cached>();
  lists.set(owner, cache);
  const { code, places, role, perPlace } = request;
  const id = JSON.stringify([code, places, role ?? '', perPlace]);
  const known = cache.get(id);
  if (known && now - known.at < TTL_MS) return filtered(known, request);
  const found = read(reader, request);
  if (!found) return undefined;
  if (cache.size >= MAX_LISTS) cache.delete(cache.keys().next().value!);
  const fresh = { at: now, ...found };
  cache.set(id, fresh);
  return filtered(fresh, request);
}
