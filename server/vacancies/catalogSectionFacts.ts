/**
 * B889: данные раздела для блоков «Кто больше нанимает» и «Как работают» под списком.
 *
 * Считает фоновое задание списков одним проходом по каталогу (окнами по rowid, как зарплатные
 * вилки); запрос страницы читает одну строку по первичному ключу. Раздел — тот же `place` или
 * `place|role`, что у списка; считаются только опубликованные списки (`catalog_listings`), поэтому
 * память ограничена их числом.
 * - `median`: медиана середины вилок «от — до» в рублях за месяц; меньше 30 вилок — медианы нет.
 *   На общей странице (ключ `''`) только по российским городам.
 * - `companies`: до трёх работодателей по числу открытых вакансий раздела; частные лица и
 *   вакансии без названного работодателя не входят.
 * - `formats`: сколько вакансий удалённо, гибрид, офис среди вакансий с указанным форматом;
 *   `sample` — их число, вакансии без формата в долях не участвуют; меньше 30 или меньше
 *   `MIN_FORMAT_COVERAGE` от открытых вакансий раздела — столбца нет.
 */
import type { DatabaseSync } from 'node:sqlite';
import { EMPLOYER_NOT_NAMED, employerLabel } from '../../shared/employerLabel';
import { namedEmployerOrNone } from '../../shared/privateEmployer';
import { readInWindows, type WindowedReadOptions } from '../data/windowedRead';
import { RUSSIAN_CITY_DISTRICT } from '../../shared/locationGazetteer';
import { latinCityName } from '../../shared/placeNames';
import { publicCatalogEntrySql } from './catalogTextHidden';
import { salaryStatsKey } from './catalogSalaryStatsStore';

export const SECTION_FACTS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS catalog_section_facts (
  list_key TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  computed_at TEXT NOT NULL
) STRICT`;

export const TOP_COMPANIES = 3;
/** Меньше стольких вакансий с вилкой или с указанным форматом — медианы и долей нет. */
export const MIN_SECTION_SAMPLE = 30;
/**
 * B954: доли форматов показываются, когда формат известен не меньше чем у такой части раздела.
 * Удалённость площадки называют почти всегда, остальное — редко, поэтому по малой части выходит
 * «Удалённо 99 %». При 0,8 любая показанная доля отличается от доли по всему разделу не больше
 * чем на 20 пунктов, каким бы ни был формат у остальных.
 */
export const MIN_FORMAT_COVERAGE = 0.8;

/** Ключ общей страницы каталога. */
export const ROOT_KEY = '';

export interface SectionCompany {
  readonly name: string;
  readonly count: number;
}

export interface SectionFormats {
  readonly remote: number;
  readonly hybrid: number;
  readonly office: number;
  /** Вакансии раздела с указанным форматом; доли считаются от него. */
  readonly sample: number;
}

export interface SectionMedian {
  /** Медиана середины вилки, рублей в месяц, с округлением до тысяч. */
  readonly rubPerMonth: number;
  /** Вакансии с вилкой, по которым посчитана. */
  readonly sample: number;
  /** У половины вакансий середина вилки между этими числами (квартили), с округлением до тысяч. */
  readonly lower: number;
  readonly upper: number;
}

export interface SectionFacts {
  readonly companies: readonly SectionCompany[];
  readonly formats: SectionFormats | null;
  readonly median: SectionMedian | null;
  /** Открытые вакансии раздела: от них считаются доли работодателей. */
  readonly open: number;
  /** День расчёта, YYYY-MM-DD. */
  readonly computedOn: string;
}

interface Counter {
  open: number;
  readonly companies: Map<string, number>;
  remote: number;
  hybrid: number;
  office: number;
  readonly mids: number[];
}

const newCounter = (): Counter => ({
  open: 0,
  companies: new Map(),
  remote: 0,
  hybrid: 0,
  office: 0,
  mids: [],
});

/** Ключи опубликованных списков: места и пары «место, роль». */
function listedKeys(database: DatabaseSync): ReadonlySet<string> {
  const row = database.prepare('SELECT listings_json FROM catalog_listings WHERE id = 1').get() as
    { listings_json: string } | undefined;
  if (!row) return new Set();
  try {
    const parsed: unknown = JSON.parse(row.listings_json);
    if (!Array.isArray(parsed)) return new Set();
    return new Set([
      ROOT_KEY,
      ...parsed.flatMap((item) => {
        const listing = item as { place?: unknown; role?: unknown };
        return typeof listing.place === 'string'
          ? [
              salaryStatsKey({
                place: listing.place,
                ...(typeof listing.role === 'string' ? { role: listing.role } : {}),
              }),
            ]
          : [];
      }),
    ]);
  } catch {
    return new Set();
  }
}

function tableExists(database: DatabaseSync, name: string): boolean {
  return Boolean(
    database.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name),
  );
}

interface Row {
  readonly place_slug: string;
  readonly role_slug: string | null;
  readonly company: string;
  readonly work_format: string | null;
  readonly mid: number | null;
}

function addRow(counter: Counter, row: Row, withMedian: boolean): void {
  counter.open += 1;
  if (withMedian && row.mid !== null) counter.mids.push(row.mid);
  const named = namedEmployerOrNone(row.company);
  const name = named === undefined ? undefined : employerLabel(named);
  if (name && name !== EMPLOYER_NOT_NAMED) {
    counter.companies.set(name, (counter.companies.get(name) ?? 0) + 1);
  }
  if (row.work_format === 'remote') counter.remote += 1;
  else if (row.work_format === 'hybrid') counter.hybrid += 1;
  else if (row.work_format === 'office') counter.office += 1;
}

/** Медиана с округлением до тысяч; меньше `MIN_SECTION_SAMPLE` вилок — `null`. */
function medianOf(mids: readonly number[]): SectionMedian | null {
  if (mids.length < MIN_SECTION_SAMPLE) return null;
  const sorted = [...mids].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  const value = sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
  const quartile = (share: number): number =>
    Math.round(sorted[Math.floor((sorted.length - 1) * share)]! / 1000) * 1000;
  return {
    rubPerMonth: Math.round(value / 1000) * 1000,
    sample: sorted.length,
    lower: quartile(0.25),
    upper: quartile(0.75),
  };
}

let russianPlaces: ReadonlySet<string> | undefined;

/** Раздел — российский город: по справочнику российских городов. */
export function isRussianPlace(slug: string): boolean {
  if (!russianPlaces) {
    russianPlaces = new Set(
      Object.keys(RUSSIAN_CITY_DISTRICT).flatMap((city) => latinCityName(city) ?? []),
    );
  }
  return russianPlaces.has(slug);
}

function factsOf(counter: Counter, computedOn: string): SectionFacts {
  const companies = [...counter.companies]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, TOP_COMPANIES)
    .map(([name, count]) => ({ name, count }));
  const { remote, hybrid, office } = counter;
  return {
    companies,
    formats:
      remote + hybrid + office >= MIN_SECTION_SAMPLE
        ? { remote, hybrid, office, sample: remote + hybrid + office }
        : null,
    median: medianOf(counter.mids),
    open: counter.open,
    computedOn,
  };
}

/** Maintenance process only: one windowed pass of the catalog joined to its facets by key. */
export function computeCatalogSectionFacts(
  database: DatabaseSync,
  now: Date,
  options: WindowedReadOptions = {},
): Map<string, SectionFacts> {
  const result = new Map<string, SectionFacts>();
  if (!tableExists(database, 'catalog_entries') || !tableExists(database, 'catalog_listings')) {
    return result;
  }
  const keys = listedKeys(database);
  if (keys.size === 0) return result;
  const facets = tableExists(database, 'catalog_entry_facets');
  const formatSql = facets
    ? '(SELECT f.work_format FROM catalog_entry_facets f WHERE f.cluster_id = catalog_entries.cluster_id)'
    : 'NULL';
  const midSql = facets
    ? '(SELECT f.salary_mid_rub FROM catalog_entry_facets f WHERE f.cluster_id = catalog_entries.cluster_id)'
    : 'NULL';
  const counters = new Map<string, Counter>();
  readInWindows<Row>(
    database,
    {
      table: 'catalog_entries',
      sql: `SELECT place_slug, role_slug, company, ${formatSql} AS work_format, ${midSql} AS mid
              FROM catalog_entries NOT INDEXED
             WHERE rowid > ? AND rowid <= ?
               AND ${publicCatalogEntrySql()} AND place_slug IS NOT NULL`,
    },
    (rows) => {
      for (const row of rows) {
        const russian = isRussianPlace(row.place_slug);
        for (const key of [
          ROOT_KEY,
          row.place_slug,
          ...(row.role_slug ? [`${row.place_slug}|${row.role_slug}`] : []),
        ]) {
          if (!keys.has(key)) continue;
          const counter = counters.get(key) ?? newCounter();
          counters.set(key, counter);
          // Общая страница: медиана только по вакансиям России.
          addRow(counter, row, key !== ROOT_KEY || russian);
        }
      }
    },
    options,
  );
  const computedOn = now.toISOString().slice(0, 10);
  for (const [key, counter] of counters) result.set(key, factsOf(counter, computedOn));
  return result;
}

/** Web request path: a primary-key read of one section; undefined until maintenance writes. */
export function readCatalogSectionFacts(
  database: DatabaseSync,
  query: { place: string; role?: string },
): SectionFacts | undefined {
  if (!tableExists(database, 'catalog_section_facts')) return undefined;
  const row = database
    .prepare('SELECT payload FROM catalog_section_facts WHERE list_key = ?')
    .get(salaryStatsKey(query)) as { payload: string } | undefined;
  if (!row) return undefined;
  try {
    return JSON.parse(row.payload) as SectionFacts;
  } catch {
    return undefined;
  }
}
