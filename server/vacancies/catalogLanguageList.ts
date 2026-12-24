/**
 * B918: вакансии списка для языка. Из свежей части каждого города остаются вакансии на языке
 * страницы и английские (без hh.ru и без кириллицы): сначала на языке страницы, потом английские,
 * потом без распознанного языка. Один работодатель не занимает первую страницу. Порядок считается
 * раз в пять минут; хранятся только ключи и то, по чему отбирают фильтры. Фильтры страницы
 * отбирают из этого списка в памяти: значение в адресе не заставляет читать базу заново.
 *
 * Список не кончается на просмотренном куске: место остановки каждого города уходит в адрес
 * «Показать ещё» (`from`), и следующий кусок читается оттуда. Поэтому фильтр без совпадений в
 * свежем куске не значит «вакансий нет».
 */
import { workFormatOf, type StoredWorkFormat, type WorkFormat } from '../../shared/workFormat';
import { getCurrencyRates } from '../currency/cbrRates';
import { salaryMonthRub } from '../data/catalogEntryFacets';
import type { CatalogLanguage } from './catalogLanguageRegions';
import { titleSearchKey } from './catalogTitleSearch';
import { asLastWord } from './vacancyCatalogProjection';
import type {
  CatalogCursor,
  CatalogEntriesPage,
  CatalogEntriesQuery,
} from './vacancyCatalogProjection';
import { CATALOG_PAGE_SIZE } from './vacancyCatalogPage';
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
  /** Название вакансии: все города читаются одним запросом, отбирает база. Так же с компанией. */
  readonly title?: string;
  /** Продолжение: читаются только названные здесь города, каждый со своего места. */
  readonly from?: PlaceCursors;
}

export interface LanguageList {
  readonly keys: readonly string[];
  /** Нет — список дочитан до конца. */
  readonly next?: PlaceCursors;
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
  readonly next?: PlaceCursors;
}

const TTL_MS = 5 * 60_000;
/** Недочитанный в срок список по названию — не ответ на пять минут: кэш диска успеет прогреться. */
const UNFINISHED_TTL_MS = 15_000;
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

/** Площадки hh по названию источника: у снятой вакансии в архиве нет адреса. */
const HH_SOURCE_NAME = /^(?:hh\.|headhunter|rabota\.by)/iu;

interface ArchivedText {
  readonly entryKey: string;
  readonly title: string;
  readonly summary: string;
  readonly location?: string;
  readonly sourceName?: string;
}

/** То же правило, что у открытой вакансии, для снятой. */
export function archivedRank(code: CatalogLanguage, card: ArchivedText): number | undefined {
  if (HH_SOURCE_NAME.test(card.sourceName ?? '')) return undefined;
  const { entryKey: key, title, summary, location } = card;
  return languageRank(code, {
    key,
    title,
    summary,
    sourceUrl: '',
    ...(location ? { location } : {}),
  });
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
  const next: Record<string, CatalogCursor> = {};
  const { from } = request;
  const places = from ? request.places.filter((place) => from[place]) : request.places;
  for (const place of places) {
    const page = reader({
      limit: request.perPlace,
      place,
      knownTotal: 0,
      ...(request.role ? { role: request.role } : {}),
      ...(from ? { after: from[place]! } : {}),
    });
    if (!page) return undefined;
    if (page.nextCursor) next[place] = page.nextCursor;
    for (const row of page.items) rows.set(row.key, row);
  }
  return {
    items: ordered(request.code, [...rows.values()]).map(listed),
    ...(Object.keys(next).length > 0 ? { next } : {}),
  };
}

/** Поиск по названию и компании идёт по всем городам по дате, поэтому место остановки у него одно. */
const TITLE_CURSOR = '*';

/** Фильтры страницы проверяет база: иначе первые найденные по названию могли бы отсеяться все. */
const titleFilters = ({ company, format, salaryFrom }: LanguageListRequest) => ({
  ...(company ? { company } : {}),
  ...(format ? { format } : {}),
  ...(salaryFrom !== undefined ? { salaryFrom } : {}),
});

function readFiltered(
  reader: EntriesReader,
  request: LanguageListRequest,
): Omit<Cached, 'at'> | undefined {
  const { code, places, role, title, from } = request;
  const after = from?.[TITLE_CURSOR];
  // Найденных берётся ровно на страницу: работодатели перемешиваются внутри неё, а следующая
  // читается с места в списке по дате. Поэтому скорость чтения порядок карточек не меняет.
  const page = reader({
    limit: CATALOG_PAGE_SIZE,
    places,
    knownTotal: 0,
    ...(title ? { title } : {}),
    ...(role ? { role } : {}),
    ...titleFilters(request),
    ...(after ? { after } : {}),
  });
  if (!page) return undefined;
  return {
    items: ordered(code, page.items).map(listed),
    ...(page.nextCursor ? { next: { [TITLE_CURSOR]: page.nextCursor } } : {}),
  };
}

/** Параметр адреса «Показать ещё»: список троек «город, время, ключ». */
export function encodeFrom(cursors: PlaceCursors): string {
  const items = Object.entries(cursors).map(([place, c]) => [
    place,
    c.publishedMs,
    c.key,
    ...(c.lastWord ? [c.lastWord] : []),
  ]);
  return Buffer.from(JSON.stringify(items), 'utf8').toString('base64url');
}

const MAX_FROM_LENGTH = 4000;

function cursorEntry(item: unknown): [string, CatalogCursor] | undefined {
  if (!Array.isArray(item) || item.length < 3 || item.length > 4) return undefined;
  const [place, publishedMs, key, mode] = item as unknown[];
  if (typeof place !== 'string' || place.length > 64) return undefined;
  if (typeof publishedMs !== 'number' || !Number.isSafeInteger(publishedMs) || publishedMs < 0) {
    return undefined;
  }
  if (typeof key !== 'string' || key.length === 0 || key.length > 128) return undefined;
  const lastWord = asLastWord(mode);
  return [place, { publishedMs, key, ...(lastWord ? { lastWord } : {}) }];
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
    ...(cached.next ? { next: cached.next } : {}),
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
  const { code, places, role, perPlace, from, title, company } = request;
  // Названию и компании свежего куска мало: ищет база, и остальные фильтры уходят вместе с ними,
  // поэтому они тоже часть ключа.
  const asked = Boolean(title || company);
  const searched = asked ? [title ? titleSearchKey(title) : '', titleFilters(request)] : [];
  const id = JSON.stringify([code, places, role ?? '', perPlace, from ?? null, ...searched]);
  const known = cache.get(id);
  const unfinished = asked && known?.next && known.items.length < CATALOG_PAGE_SIZE;
  const ttl = unfinished ? UNFINISHED_TTL_MS : TTL_MS;
  if (known && now - known.at < ttl) return filtered(known, request);
  const found = asked ? readFiltered(reader, request) : read(reader, request);
  if (!found) return undefined;
  if (cache.size >= MAX_LISTS) cache.delete(cache.keys().next().value!);
  const fresh = { at: now, ...found };
  cache.set(id, fresh);
  return filtered(fresh, request);
}
