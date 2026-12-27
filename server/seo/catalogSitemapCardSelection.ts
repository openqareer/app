/**
 * B976: какие карточки вакансий предлагаются поисковикам. Сначала полезные русскоязычным
 * (`catalogCardAudience`), потом свежесть; ни источник, ни страна не занимают набор.
 *
 * SQLite сортирует только номера строк во временном файле, дальше строки читаются по одной,
 * пока набор не заполнится, — в памяти лежит лишь сам набор.
 */
import { readdirSync, readlinkSync, statSync } from 'node:fs';
import type { DatabaseSync, StatementSync } from 'node:sqlite';
import { PRIVATE_EMPLOYER } from '../../shared/privateEmployer';
import { publicCatalogEntrySql } from '../vacancies/catalogTextHidden';
import { textRecordIdOf } from '../vacancies/catalogTextRecord';
import { poolPayload, registerPoolText } from '../vacancies/poolText';
import { hasPostingLocation } from '../vacancies/vacancyCatalogPage';
import { cardCountry, cardTier } from './catalogCardAudience';
import { INDEXED_CARD_SUMMARY_MIN, SITEMAP_CARD_SEEN_WITHIN_DAYS } from './catalogIndexing';
import { CATALOG_RU_SUMMARY_VERSION } from './catalogRuSummary';
import { hasSearchRestrictedSource } from './searchRestrictedSources';
import type { SitemapUrl } from './sitemapXml';

/** Доли от предела набора: ни один источник и ни одна страна их не превышают. */
export const CARD_SOURCE_SHARE = 0.2;
export const CARD_COUNTRY_SHARE = 0.25;

const DAY_MS = 86_400_000;
/** Длина, на которой режется выжимка склейки (`vacancyDeduplicator`): такая — не весь текст. */
const CLUSTER_SUMMARY_CUT = 300;
const TOP_IN_REPORT = 8;
const TIER_FUNCTION = 'oq_card_tier';
const registered = new WeakSet<DatabaseSync>();

export interface CardSelectionReport {
  readonly total: number;
  readonly examined: number;
  readonly ms: number;
  readonly sortMs: number;
  /** Временный файл сортировки; null там, где его не измерить (не Linux). */
  readonly tempBytes: number | null;
  readonly byTier: Readonly<Record<number, number>>;
  readonly topSources: string;
  readonly topCountries: string;
}

export interface CardSelection {
  readonly cards: SitemapUrl[];
  readonly report: CardSelectionReport;
}

interface CardRow {
  readonly cluster_id: string;
  readonly path: string;
  readonly title: string;
  readonly location: string | null;
  readonly is_remote: number;
  readonly summary: string;
  readonly published_at: string;
  readonly published_ms: number;
}

/** Удалённые файлы SQLite (`etilqs_…`) видны только через дескрипторы процесса. */
function tempFileBytes(): number | null {
  try {
    return readdirSync('/proc/self/fd').reduce((bytes, fd) => {
      const path = `/proc/self/fd/${fd}`;
      try {
        return readlinkSync(path).includes('etilqs_') ? bytes + statSync(path).size : bytes;
      } catch {
        return bytes; // дескриптор закрылся между списком и чтением
      }
    }, 0);
  } catch {
    return null;
  }
}

function registerCardTier(database: DatabaseSync): void {
  if (registered.has(database)) return;
  database.function(TIER_FUNCTION, { deterministic: true }, (title, summary, location, remote) =>
    cardTier({
      title: title as string,
      summary: summary as string,
      location: location as string | null,
      isRemote: remote === 1,
    }),
  );
  registered.add(database);
}

/** Правило качества то же, что на странице (`isIndexableCard`), в порядке предложения поисковикам. */
function orderedCards(database: DatabaseSync): StatementSync {
  registerCardTier(database);
  return database.prepare(
    `SELECT rowid AS id, ${TIER_FUNCTION}(title, summary, location, is_remote) AS tier
       FROM catalog_entries
      WHERE ${publicCatalogEntrySql()}
        AND last_seen_ms >= ? AND path <> ''
        AND (EXISTS (SELECT 1 FROM catalog_card_rollout r
                      WHERE r.cluster_id = catalog_entries.cluster_id)
             OR length(trim(summary)) >= ?
             OR EXISTS (SELECT 1 FROM catalog_ru_summaries s
                         WHERE s.cluster_id = catalog_entries.cluster_id
                           AND s.status = 'ready' AND s.version = ?))
        AND trim(company) NOT IN ('', ?) AND role_slug IS NOT NULL
      ORDER BY tier,
               EXISTS (SELECT 1 FROM catalog_ru_summaries s2
                        WHERE s2.cluster_id = catalog_entries.cluster_id
                          AND s2.status = 'ready' AND s2.version = ?) DESC,
               published_ms DESC, id`,
  );
}

function cardReaders(database: DatabaseSync) {
  registerPoolText(database);
  const row = database.prepare(
    `SELECT cluster_id, path, title, location, is_remote, summary, published_at, published_ms
       FROM catalog_entries WHERE rowid = ?`,
  );
  const cluster = database.prepare('SELECT cluster_json FROM vacancy_clusters WHERE id = ?');
  return { row, cluster, poolTextLength: poolTextReader(database) };
}

/** Таблицы пула заводит его хранилище; пока их нет, полного текста нет ни у одной карточки. */
function poolTextReader(database: DatabaseSync): StatementSync | null {
  const pool = database
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'vacancy_pool'")
    .get();
  if (!pool) return null;
  return database.prepare(
    `SELECT length(coalesce(
        nullif(trim(json_extract(${poolPayload('p')}, '$.fullDescription')), ''),
        nullif(trim(json_extract(${poolPayload('p')}, '$.description')), ''), '')) AS length
       FROM vacancy_pool p WHERE p.id = ?`,
  );
}

type Readers = ReturnType<typeof cardReaders>;

interface Cluster {
  readonly sources?: ReadonlyArray<{ readonly sourceId: string }>;
  readonly textRecordId?: string;
}

/** Без склейки источники неизвестны, и карточку поисковикам не отдают. */
function readCluster(readers: Readers, id: string): Cluster | null {
  const found = readers.cluster.get(id) as { cluster_json: string } | undefined;
  return found ? (JSON.parse(found.cluster_json) as Cluster) : null;
}

/** `JobPosting` строится только из целого текста (`canMarkPosting`). */
function hasWholeText(readers: Readers, card: CardRow, cluster: Cluster): boolean {
  const summary = card.summary.trim();
  if (summary.length >= INDEXED_CARD_SUMMARY_MIN && card.summary.length < CLUSTER_SUMMARY_CUT)
    return true;
  const recordId = textRecordIdOf({ id: card.cluster_id, textRecordId: cluster.textRecordId });
  const found = readers.poolTextLength?.get(recordId) as { length: number } | undefined;
  return (found?.length ?? 0) >= INDEXED_CARD_SUMMARY_MIN;
}

function toUrl(card: CardRow, now: Date): SitemapUrl {
  return {
    path: card.path,
    ...(card.published_ms <= now.getTime() ? { lastmod: card.published_at.slice(0, 10) } : {}),
  };
}

class Quota {
  private readonly taken = new Map<string, number>();
  private readonly limit: number;

  constructor(portion: number, share: number) {
    this.limit = Math.max(1, Math.floor(portion * share));
  }

  full(key: string): boolean {
    return (this.taken.get(key) ?? 0) >= this.limit;
  }

  take(key: string): void {
    this.taken.set(key, (this.taken.get(key) ?? 0) + 1);
  }

  top(): string {
    return [...this.taken]
      .sort((a, b) => b[1] - a[1])
      .slice(0, TOP_IN_REPORT)
      .map(([key, count]) => `${key}:${count}`)
      .join(',');
  }
}

/** Источник и страна карточки, если её можно предложить и доли ещё не выбраны. */
function admit(
  readers: Readers,
  card: CardRow,
  quotas: { readonly sources: Quota; readonly countries: Quota },
): { readonly source: string; readonly country: string } | null {
  const country = cardCountry(card.location);
  if (quotas.countries.full(country)) return null;
  const entry = { title: card.title, ...(card.location ? { location: card.location } : {}) };
  if (!hasPostingLocation(entry, card.is_remote === 1)) return null;
  const cluster = readCluster(readers, card.cluster_id);
  const source = cluster?.sources?.[0]?.sourceId;
  if (!cluster?.sources || !source || hasSearchRestrictedSource(cluster.sources)) return null;
  if (quotas.sources.full(source) || !hasWholeText(readers, card, cluster)) return null;
  return { source, country };
}

export function selectSitemapCards(
  database: DatabaseSync,
  now: Date,
  portion: number,
): CardSelection {
  const started = Date.now();
  const sources = new Quota(portion, CARD_SOURCE_SHARE);
  const countries = new Quota(portion, CARD_COUNTRY_SHARE);
  const cards: SitemapUrl[] = [];
  const byTier: Record<number, number> = {};
  let examined = 0;
  let sortMs = 0;
  let tempBytes: number | null = null;
  const report = (): CardSelectionReport => ({
    total: cards.length,
    examined,
    ms: Date.now() - started,
    sortMs,
    tempBytes,
    byTier,
    topSources: sources.top(),
    topCountries: countries.top(),
  });
  if (portion <= 0) return { cards, report: report() };

  const readers = cardReaders(database);
  const ordered = orderedCards(database).iterate(
    now.getTime() - SITEMAP_CARD_SEEN_WITHIN_DAYS * DAY_MS,
    INDEXED_CARD_SUMMARY_MIN,
    CATALOG_RU_SUMMARY_VERSION,
    PRIVATE_EMPLOYER,
    CATALOG_RU_SUMMARY_VERSION,
  ) as IterableIterator<{ id: number; tier: number }>;
  for (const { id, tier } of ordered) {
    if (examined === 0) {
      sortMs = Date.now() - started;
      tempBytes = tempFileBytes();
    }
    examined += 1;
    const card = readers.row.get(id) as unknown as CardRow;
    const admitted = admit(readers, card, { sources, countries });
    if (!admitted) continue;
    sources.take(admitted.source);
    countries.take(admitted.country);
    byTier[tier] = (byTier[tier] ?? 0) + 1;
    cards.push(toUrl(card, now));
    if (cards.length >= portion) break;
  }
  return { cards, report: report() };
}
