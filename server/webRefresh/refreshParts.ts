/**
 * Прод 10.12 (журнал слотов 3210/3211): остановки цикла событий 1,1–1,7 с каждые 5 минут
 * шли в такт `web:landing-refresh` и `web:sitemap-refresh`, а нарезка #1654 держателя не
 * убрала. Чтения этих двух таймеров идут в своём потоке, а главному потоку отдаются только
 * готовые части — маленькими сообщениями.
 */
import { DatabaseSync } from 'node:sqlite';
import { setTimeout } from 'node:timers/promises';
import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';
import { readLandingFeeds } from '../landing/landingFeedRead';
import { readLandingStats } from '../landing/landingStatsJob';
import type { LandingStats } from '../../shared/landingStats';
import type { MarketDashboardExtras, MarketReport } from '../../shared/marketReport';
import { CatalogSitemapReader } from '../seo/catalogSitemapChanged';
import { readListingHistory } from '../seo/catalogListingHistory';
import { readMarketDashboardExtras, readMarketReports } from '../seo/marketReport';
import type { ListingIndexHistory } from '../seo/catalogIndexing';
import type { SitemapFile } from '../seo/sitemapXml';
import { readSalaryMarketIndex } from '../salaryMarket/salaryMarketSnapshot';
import type { CountryCatalog } from '../../shared/salaryCountryCities';
import { REPORT_MARKETS, type CountryReport, type ReportMarket } from '../../shared/foreignReport';
import { countryReportFrom } from '../salaryMarket/countryReport';
import {
  countryCatalogCodes,
  countryCatalogFrom,
  foreignCatalogCodes,
} from '../salaryMarket/countryCatalog';
import { readUsRoles, type CountryRole } from '../salaryMarket/countryRoles';
import { readPublicSalarySnapshots } from '../salaryMarket/publicSalaryCache';
import type {
  SalaryMarketIndexEntry,
  SalaryMarketSnapshot,
} from '../../shared/salaryMarketSnapshot';
import { readCatalogSources, type CatalogSourceCount } from '../vacancies/catalogSources';

/** Строк в одном сообщении: разбор такого куска в главном потоке — единицы миллисекунд. */
export const PART_ROWS = 2_000;
const FOREIGN_COUNTRY_PAUSE_MS = 5_000;

export type WebRefreshJob =
  'landing' | 'sitemap' | 'salary' | 'countries' | 'foreign-countries' | 'country-reports';

export interface WebRefreshInput {
  readonly path: string;
  readonly job: WebRefreshJob;
  /** Подпись сборки карт сайта, уже лежащей в памяти веба. */
  readonly sitemapSeen: string | null;
  /** B921: пауза между странами редкого расчёта. */
  readonly pauseMs?: number;
}

export type WebRefreshPart =
  | { readonly kind: 'landing'; readonly stats: LandingStats | null }
  | { readonly kind: 'sources'; readonly rows: readonly CatalogSourceCount[] }
  | { readonly kind: 'sitemap-file'; readonly file: SitemapFile }
  | { readonly kind: 'sitemap-seen'; readonly seen: string | null }
  | {
      readonly kind: 'history';
      readonly entries: ReadonlyArray<readonly [string, ListingIndexHistory]>;
    }
  | { readonly kind: 'market-reports'; readonly reports: readonly MarketReport[] }
  | { readonly kind: 'extras'; readonly extras: MarketDashboardExtras | null }
  | { readonly kind: 'salary-index'; readonly index: readonly SalaryMarketIndexEntry[] }
  | {
      readonly kind: 'salary-snapshot';
      readonly role: string;
      readonly snapshot: SalaryMarketSnapshot;
    }
  | { readonly kind: 'salary-us-role'; readonly role: CountryRole }
  | { readonly kind: 'salary-done' }
  | { readonly kind: 'country-catalog'; readonly code: string; readonly catalog: CountryCatalog }
  | {
      readonly kind: 'country-report';
      readonly code: ReportMarket['code'];
      readonly report: CountryReport;
    }
  | { readonly kind: 'country-failed'; readonly code: string; readonly message: string };

export function chunksOf<T>(items: readonly T[], size: number = PART_ROWS): T[][] {
  const chunks: T[][] = [];
  for (let at = 0; at < items.length; at += size) chunks.push(items.slice(at, at + size));
  return chunks;
}

async function* landingParts(database: DatabaseSync): AsyncGenerator<WebRefreshPart> {
  const stats = readLandingStats(database);
  // B891: сохранённый снимок пересчитывается раз в 3 часа, а отметки «нет текста» — постоянно.
  const feeds = stats ? readLandingFeeds(database, new Date()) : undefined;
  yield { kind: 'landing', stats: stats && feeds?.feed.length ? { ...stats, ...feeds } : stats };
  for (const rows of chunksOf(await readCatalogSources(database))) yield { kind: 'sources', rows };
}

async function* sitemapParts(
  database: DatabaseSync,
  seen: string | null,
): AsyncGenerator<WebRefreshPart> {
  const reader = new CatalogSitemapReader(seen);
  const files = await reader.readIfChanged(database);
  for (const file of files ?? []) yield { kind: 'sitemap-file', file };
  yield { kind: 'sitemap-seen', seen: reader.signature };
  const history = await readListingHistory(database);
  for (const entries of chunksOf([...history])) yield { kind: 'history', entries };
  yield { kind: 'market-reports', reports: readMarketReports(database) };
  yield { kind: 'extras', extras: await readMarketDashboardExtras(database) };
}

function* salaryParts(database: DatabaseSync): Generator<WebRefreshPart> {
  yield { kind: 'salary-index', index: readSalaryMarketIndex(database) };
  for (const [role, snapshot] of readPublicSalarySnapshots(database))
    yield { kind: 'salary-snapshot', role, snapshot };
  for (const role of readUsRoles(database)) yield { kind: 'salary-us-role', role };
  yield { kind: 'salary-done' };
}

function* countryParts(database: DatabaseSync): Generator<WebRefreshPart> {
  for (const code of countryCatalogCodes()) {
    const catalog = countryCatalogFrom(database, code);
    if (catalog) yield { kind: 'country-catalog', code, catalog };
  }
}

/** B921: GB, ES, FR по очереди с паузой, чтобы не держать диск одним куском. */
async function* foreignCountryParts(
  database: DatabaseSync,
  pauseMs: number,
): AsyncGenerator<WebRefreshPart> {
  for (const [index, code] of foreignCatalogCodes().entries()) {
    if (index > 0) await setTimeout(pauseMs);
    try {
      const catalog = countryCatalogFrom(database, code);
      if (catalog) yield { kind: 'country-catalog', code, catalog };
    } catch (error: unknown) {
      // У этой страны остаются прежние цифры, остальные считаются.
      const message = error instanceof Error ? error.message : String(error);
      yield { kind: 'country-failed', code, message };
    }
  }
}

/** B921: отчёты стран по очереди с паузой; внутри страны чтение идёт короткими порциями. */
async function* countryReportParts(
  database: DatabaseSync,
  pauseMs: number,
): AsyncGenerator<WebRefreshPart> {
  for (const [index, market] of REPORT_MARKETS.entries()) {
    if (index > 0) await setTimeout(pauseMs);
    try {
      const report = await countryReportFrom(database, market);
      yield { kind: 'country-report', code: market.code, report };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      yield { kind: 'country-failed', code: market.code, message };
    }
  }
}

/** Читает на своём соединении readOnly и отдаёт части по одной; соединение закрывается в конце. */
export async function* readWebRefresh(input: WebRefreshInput): AsyncGenerator<WebRefreshPart> {
  const database = new DatabaseSync(input.path, { readOnly: true });
  try {
    applySqliteBusyTimeout(database);
    if (input.job === 'landing') yield* landingParts(database);
    else if (input.job === 'salary') yield* salaryParts(database);
    else if (input.job === 'countries') yield* countryParts(database);
    else if (input.job === 'foreign-countries')
      yield* foreignCountryParts(database, input.pauseMs ?? FOREIGN_COUNTRY_PAUSE_MS);
    else if (input.job === 'country-reports')
      yield* countryReportParts(database, input.pauseMs ?? FOREIGN_COUNTRY_PAUSE_MS);
    else yield* sitemapParts(database, input.sitemapSeen);
  } finally {
    database.close();
  }
}
