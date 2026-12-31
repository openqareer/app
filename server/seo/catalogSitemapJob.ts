/**
 * Builds the sitemap child files in the maintenance process (SEO review, 20.10).
 *
 * The listings pass reads every active catalog row, so it never runs on the web
 * server's event loop. The result is a few
 * rows in `catalog_sitemaps`; the web server reads them every few minutes and
 * serves files from memory, like `landing_stats` (B535).
 */
import type { DatabaseSync } from 'node:sqlite';
import { timeReads, type LongestRead } from '../data/timedReads';
import { inWriteTransaction } from '../data/writePortions';
import { VACANCY_CLUSTERS_TABLE } from '../data/sqliteSchema';
import { salaryMarketSitemapUrls } from './salaryMarketSitemap';
import { marketReportPages } from './marketReport';
import { countryCatalogFrom } from '../salaryMarket/countryCatalog';
import { listingPath } from '../../shared/vacancyCatalogRoutes';
import { listingQualifies } from './catalogIndexing';
import { recordListingHistory } from './catalogListingHistory';
import { CATALOG_CARD_ROLLOUT_TABLE_SQL } from './catalogCardRollout';
import { CLOSED_CARDS_TABLES } from '../data/closedCardsSchema';
import { CATALOG_RU_SUMMARIES_TABLE_SQL } from './catalogRuSummaryStore';
import { selectSitemapCards, type CardSelectionReport } from './catalogSitemapCardSelection';
import type { WindowTotals } from '../landing/landingWindows';
import { countSitemapListings, type ListingRow } from './sitemapListingCounts';
import { buildSitemapFiles, type SitemapFile, type SitemapUrl } from './sitemapXml';

export const CATALOG_SITEMAPS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS catalog_sitemaps (
  name TEXT PRIMARY KEY,
  position INTEGER NOT NULL,
  xml TEXT NOT NULL,
  url_count INTEGER NOT NULL,
  lastmod TEXT,
  updated_at TEXT NOT NULL
) STRICT`;

/**
 * B776: одна строка о сборке файлов. Веб-процесс сверяет её, а не строки catalog_sitemaps:
 * их столбцы лежат после 17 МБ xml, и подпись по ним шла 0,5 с цикла событий (прод 23.11).
 */
export const CATALOG_SITEMAPS_BUILD_TABLE_SQL = `CREATE TABLE IF NOT EXISTS catalog_sitemaps_build (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  signature TEXT NOT NULL
) STRICT`;

function buildSignature(files: readonly SitemapFile[], now: Date): string {
  const at = now.toISOString();
  return files.map((file) => `${file.name}:${file.urlCount}:${file.lastmod ?? ''}:${at}`).join('|');
}

/**
 * 02.12 (owner): the sitemap held 233 519 cards while Google knew ~950 pages and
 * Googlebot met ~50 cards a day, and 0 of 20 sampled cards were known to it. The
 * file now offers a portion, chosen by `catalogSitemapCardSelection` (B976). A card
 * outside it keeps its page and its links; it is just not asked for. Widen the portion only after the share of the listed cards that Google
 * indexes is measured. `OPENQAREER_SITEMAP_CARD_PORTION` overrides, 0 lists none.
 */
export const SITEMAP_CARD_PORTION_DEFAULT = 5_000;

export function sitemapCardPortion(raw: string | undefined): number {
  return raw !== undefined && /^\d+$/u.test(raw) ? Number(raw) : SITEMAP_CARD_PORTION_DEFAULT;
}

/**
 * B912: every list with its vacancy count, for the Yandex file; no second catalog walk.
 * B1000: до записи истории и карты; брошенная ошибка оставляет прежние.
 */
export type OnListingCounts = (counts: readonly ListingRow[], windows: WindowTotals) => void;

/**
 * Indexable listings (`isIndexableListing`, the same rule as the page's robots
 * meta, with the hysteresis history) and the date of their freshest vacancy: a
 * listing changes when a vacancy is added, and `last_seen_at` moves for every
 * row on every crawl, so it says nothing. Records the history first.
 */
function listings(
  database: DatabaseSync,
  now: Date,
  writer: DatabaseSync,
  pause: () => void,
  onCounts: OnListingCounts,
): SitemapUrl[] {
  const { rows: counts, windows } = countSitemapListings(database, now);
  onCounts(counts, windows);
  recordListingHistory(writer, counts, now, pause);
  // 11.11: only listings at their threshold; a thin list is not offered to search.
  return counts.flatMap((row) => {
    if (!listingQualifies(row.count, row.role !== undefined)) return [];
    const path = listingPath(row.place, row.role);
    return path ? [{ path, ...(row.freshest ? { lastmod: row.freshest } : {}) }] : [];
  });
}

/**
 * Also records which listings exist and qualify (`catalog_listing_history`): that and the
 * tables other jobs create on their first tick go through `writer`, because in the worker
 * `database` is read-only.
 */
export async function computeCatalogSitemaps(
  database: DatabaseSync,
  now: Date,
  writer: DatabaseSync = database,
  pause: () => void = () => undefined,
  cardPortion: number = sitemapCardPortion(process.env.OPENQAREER_SITEMAP_CARD_PORTION),
): Promise<SitemapFile[]> {
  prepareSitemapTables(writer);
  const listingUrls = computeSitemapListings(database, now, writer, pause);
  return computeSitemapFiles(database, now, listingUrls, cardPortion);
}

/** Таблицы, которые другие задания создают на своём первом такте. */
export function prepareSitemapTables(writer: DatabaseSync): void {
  writer.exec(CATALOG_RU_SUMMARIES_TABLE_SQL);
  writer.exec(CATALOG_CARD_ROLLOUT_TABLE_SQL);
  writer.exec(VACANCY_CLUSTERS_TABLE);
  // B996: заводит хранилище пула; без таблицы отбор карточек не прочитал бы «перемещённые».
  writer.exec(CLOSED_CARDS_TABLES);
}

/** B916, первый шаг: списки городов и ролей и зарплатные страницы — то, что уходит в /sitemap.xml. */
export function computeSitemapListings(
  database: DatabaseSync,
  now: Date,
  writer: DatabaseSync,
  pause: () => void = () => undefined,
  onCounts: OnListingCounts = () => undefined,
  /** B1000: самое долгое чтение страниц зарплат отдельно от окон списков. */
  onSalaryRead: (longest: LongestRead | undefined) => void = () => undefined,
): SitemapUrl[] {
  const listingUrls = listings(database, now, writer, pause, onCounts);
  const salary = timeReads(database);
  const salaryUrls = salaryMarketSitemapUrls(salary.database, (code) =>
    countryCatalogFrom(salary.database, code),
  );
  onSalaryRead(salary.longest());
  return [...listingUrls, ...salaryUrls];
}

/** Полный набор: с карточками вакансий для Indexing API, архива и IndexNow. */
export async function computeSitemapFiles(
  database: DatabaseSync,
  now: Date,
  listingUrls: readonly SitemapUrl[],
  cardPortion: number = sitemapCardPortion(process.env.OPENQAREER_SITEMAP_CARD_PORTION),
  onCards: (report: CardSelectionReport) => void = () => undefined,
): Promise<SitemapFile[]> {
  const { cards, report } = await selectSitemapCards(database, now, cardPortion);
  onCards(report);
  return buildSitemapFiles({
    listings: listingUrls,
    jobs: cards,
    extraPages: marketReportPages(database),
  });
}

/** Страницы и списки без карточек: ровно то, что публикуется. */
export function computeListingPages(
  database: DatabaseSync,
  listingUrls: readonly SitemapUrl[],
): SitemapFile[] {
  return buildSitemapFiles({
    listings: listingUrls,
    jobs: [],
    extraPages: marketReportPages(database),
  });
}

/**
 * Весь набор одной транзакцией. Прод 30.12: в нём 4 файла и около 820 адресов (карточек вакансий с
 * 07.12 нет), и замок короткий. Файлы по одному оставляли после обрыва смесь двух сборок, а сайт,
 * запущенный после него, отдавал её.
 * Возвращает, сколько мс держался замок записи, без ожидания своей очереди.
 */
export function writeCatalogSitemaps(
  database: DatabaseSync,
  files: readonly SitemapFile[],
  now: Date,
): number {
  const at = now.toISOString();
  const names = JSON.stringify(files.map((file) => file.name));
  const signature = buildSignature(files, now);
  let locked = 0;
  inWriteTransaction(database, () => {
    locked = performance.now();
    database.exec(CATALOG_SITEMAPS_TABLE_SQL);
    // Created with its row: an empty build table would leave a restarted web server without files.
    database.exec(CATALOG_SITEMAPS_BUILD_TABLE_SQL);
    const upsert = database.prepare(
      `INSERT INTO catalog_sitemaps (name, position, xml, url_count, lastmod, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (name) DO UPDATE SET position = excluded.position, xml = excluded.xml,
         url_count = excluded.url_count, lastmod = excluded.lastmod, updated_at = excluded.updated_at`,
    );
    for (const [position, file] of files.entries()) {
      upsert.run(file.name, position, file.xml, file.urlCount, file.lastmod ?? null, at);
    }
    database
      .prepare('DELETE FROM catalog_sitemaps WHERE name NOT IN (SELECT value FROM json_each(?))')
      .run(names);
    database
      .prepare('INSERT OR REPLACE INTO catalog_sitemaps_build (id, signature) VALUES (1, ?)')
      .run(signature);
  });
  return Math.round(performance.now() - locked);
}

/** Null when the maintenance process has not written the files yet. */
export function readCatalogSitemaps(database: DatabaseSync): SitemapFile[] | null {
  const exists = database
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'catalog_sitemaps'")
    .get();
  if (!exists) return null;
  const rows = database
    .prepare('SELECT name, xml, url_count, lastmod FROM catalog_sitemaps ORDER BY position')
    .all() as Array<{ name: string; xml: string; url_count: number; lastmod: string | null }>;
  if (rows.length === 0) return null;
  return rows.map((row) => ({
    name: row.name,
    xml: row.xml,
    urlCount: row.url_count,
    ...(row.lastmod ? { lastmod: row.lastmod } : {}),
  }));
}
