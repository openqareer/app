/**
 * Прод 24.11: с 13.11 (B649-3) карты сайта считались на соединении readOnly, а расчёт пишет
 * историю списков — каждая сборка падала «attempt to write a readonly database». Поток читает
 * своим соединением и пишет своим писателем, короткими транзакциями с зазором; наружу — сводка
 * и адреса строкой JSON на файл (структура из сотен тысяч объектов держала бы цикл событий).
 */
import type { DatabaseSync } from 'node:sqlite';
import { pauseClusterWrite } from '../vacancies/clusterWritePause';
import { snapshotDue, snapshotSitemapCards } from './catalogArchive';
import {
  computeListingPages,
  computeSitemapFiles,
  computeSitemapListings,
  readCatalogSitemaps,
  prepareSitemapTables,
  writeCatalogSitemaps,
} from './catalogSitemapJob';
import type { CardSelectionReport } from './catalogSitemapCardSelection';
import { sitemapCardsEnabled } from './sitemapCardsSwitch';
import {
  clearListings,
  saveListings,
  saveListingTotal,
  savedListings,
} from './catalogSitemapSteps';
import type { LongestRead } from '../data/timedReads';
import type { WindowTotals } from '../landing/landingWindows';
import type { ListingRow } from './sitemapListingCounts';
import { checkListings, type ListingsCheck } from './sitemapListingsCheck';
import { nextTurn } from '../data/chunkedRows';
import { safeMessage } from './safeMessage';
import { file as sitemapFile, type SitemapFile, type SitemapUrl } from './sitemapXml';
import { keepUnlessShrunk, yandexListUrls, YANDEX_LISTS_SITEMAP } from './yandexListsSitemap';
import { YANDEX_SHOWN_LISTS } from './yandexShownLists';
import { priorityPublishedFiles } from './sitemapPriority';

export type ArchiveReport =
  { readonly copied: number; readonly ms: number } | { readonly reason: string };

export interface YandexRejected {
  readonly built: number;
  readonly previous: number;
}

/** B1000: чем занят первый шаг; нет, если списки взяты из отметки. */
export interface ListingsReport {
  readonly check: ListingsCheck;
  readonly windows: WindowTotals;
  readonly countMs: number;
  /** Сколько запись набора держала замок. */
  readonly writeMs: number;
  readonly salaryRead?: LongestRead;
}

export interface SitemapBuildSummary {
  readonly files: ReadonlyArray<{ readonly name: string; readonly urlCount: number }>;
  readonly urlsJson: readonly string[];
  /** Null: the day's copy is already made. */
  readonly archive: ArchiveReport | null;
  /** B976: состав набора карточек и время отбора. */
  readonly cardSelection?: CardSelectionReport;
  /** B976: отбор выключен ключом; набора карточек в этой сборке нет, прежний не трогать. */
  readonly cardsHeld?: boolean;
  /** B912: the Yandex file came out empty or halved, so the previous one stayed. */
  readonly yandexRejected?: YandexRejected;
  readonly listingsReport?: ListingsReport;
  /** Прод 10.12: где уходит время и чтение запуска (мс по фазам). */
  readonly phasesMs: {
    readonly listings: number;
    readonly cards: number;
    readonly archive: number;
  };
}

/** 11.11: today's sitemap cards are copied for their archive pages; never stops the files. */
function archiveCards(
  database: DatabaseSync,
  urls: readonly SitemapUrl[],
  now: Date,
): ArchiveReport | null {
  try {
    if (!snapshotDue(database, now)) return null;
    const started = Date.now();
    const paths = urls.map((url) => url.path);
    const copied = snapshotSitemapCards(database, paths, now, pauseClusterWrite);
    return { copied, ms: Date.now() - started };
  } catch (error: unknown) {
    return { reason: safeMessage(error instanceof Error ? error.message : String(error)) };
  }
}

/** B912: the Yandex file, or the previous one when this build came out empty or halved. */
function yandexListsFile(
  writer: DatabaseSync,
  counts: readonly ListingRow[],
  published: readonly SitemapFile[],
): { readonly file: SitemapFile; readonly rejected?: YandexRejected } {
  const main = new Set(published.flatMap((item) => item.urls ?? []).map((url) => url.path));
  const urls = yandexListUrls(counts, YANDEX_SHOWN_LISTS.lastShown, main);
  const previous = readCatalogSitemaps(writer)?.find((item) => item.name === YANDEX_LISTS_SITEMAP);
  const built = sitemapFile(YANDEX_LISTS_SITEMAP, urls);
  const file = keepUnlessShrunk(built, previous);
  return file === built
    ? { file }
    : { file, rejected: { built: built.urlCount, previous: file.urlCount } };
}

/** Шаг 1: списки посчитаны, опубликованы и отмечены; после перезапуска берутся из отметки. */
function publishListings(
  reader: DatabaseSync,
  writer: DatabaseSync,
  now: Date,
): {
  readonly listings: SitemapUrl[];
  readonly report?: ListingsReport;
  readonly yandexRejected?: YandexRejected;
} {
  const saved = savedListings(writer, now.getTime());
  if (saved) return { listings: saved };
  const started = Date.now();
  let counted: Pick<ListingsReport, 'check' | 'windows' | 'countMs'> | undefined;
  let counts: readonly ListingRow[] = [];
  let salaryRead: LongestRead | undefined;
  const listings = computeSitemapListings(
    reader,
    now,
    writer,
    pauseClusterWrite,
    (rows, windows) => {
      const countMs = Date.now() - started;
      counts = rows;
      counted = { check: checkListings(writer, rows, now), windows, countMs };
    },
    (longest) => (salaryRead = longest),
  );
  const pages = computeListingPages(reader, listings);
  // В /sitemap.xml уходит только приоритетный набор.
  const published = priorityPublishedFiles(pages);
  const yandex = yandexListsFile(writer, counts, published);
  const writeStarted = Date.now();
  writeCatalogSitemaps(writer, [...published, yandex.file], now);
  const writeMs = Date.now() - writeStarted;
  if (counted) saveListingTotal(writer, counted.check.built, now.getTime());
  saveListings(writer, listings, now.getTime());
  return {
    listings,
    ...(counted ? { report: { ...counted, writeMs, ...(salaryRead ? { salaryRead } : {}) } } : {}),
    ...(yandex.rejected ? { yandexRejected: yandex.rejected } : {}),
  };
}

export async function computeAndWriteSitemaps(
  reader: DatabaseSync,
  writer: DatabaseSync,
  now: Date,
  closeReader: () => void = () => undefined,
): Promise<SitemapBuildSummary> {
  const t0 = Date.now();
  prepareSitemapTables(writer);
  const { listings, report, yandexRejected } = publishListings(reader, writer, now);
  const t1 = Date.now();
  // Полный набор нужен Indexing API, архиву и IndexNow.
  let cardSelection: CardSelectionReport | undefined;
  const cardsHeld = !sitemapCardsEnabled();
  const files = cardsHeld
    ? computeListingPages(reader, listings)
    : await computeSitemapFiles(reader, now, listings, undefined, (report) => {
        cardSelection = report;
      });
  closeReader();
  const t2 = Date.now();
  const urls = files.flatMap((file) => file.urls ?? []);
  const archive = cardsHeld ? null : archiveCards(writer, urls, now);
  clearListings(writer);
  return {
    files: files.map(({ name, urlCount }) => ({ name, urlCount })),
    urlsJson: files.map((file) => JSON.stringify(file.urls ?? [])),
    archive,
    ...(cardSelection ? { cardSelection } : {}),
    ...(cardsHeld ? { cardsHeld } : {}),
    ...(yandexRejected ? { yandexRejected } : {}),
    ...(report ? { listingsReport: report } : {}),
    phasesMs: { listings: t1 - t0, cards: t2 - t1, archive: Date.now() - t2 },
  };
}

/** Главный поток: файл (до 10 тысяч адресов) — свой такт. */
export async function decodeSitemapUrls(urlsJson: readonly string[]): Promise<SitemapUrl[]> {
  const parts: SitemapUrl[][] = [];
  for (const json of urlsJson) {
    parts.push(JSON.parse(json) as SitemapUrl[]);
    await nextTurn();
  }
  return parts.flat();
}
