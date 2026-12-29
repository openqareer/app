/**
 * B976: какие карточки вакансий предлагаются поисковикам. Сначала полезные русскоязычным
 * (`catalogCardAudience`), потом свежесть; ни источник, ни страна не занимают набор.
 *
 * Кандидаты собираются порциями (`catalogSitemapCardScan`), дальше по очереди проверяются
 * короткими запросами, пока набор не заполнится; между порциями поток отдаёт цикл событий.
 */
import type { DatabaseSync, StatementSync } from 'node:sqlite';
import { createClosedClusterCheck } from '../vacancies/clusterOpenRecord';
import { textRecordIdOf } from '../vacancies/catalogTextRecord';
import { poolPayload, registerPoolText } from '../vacancies/poolText';
import { hasPostingLocation } from '../vacancies/vacancyCatalogPage';
import { cardCountry, UNKNOWN_COUNTRY } from './catalogCardAudience';
import { INDEXED_CARD_SUMMARY_MIN } from './catalogIndexing';
import {
  eligibleCardReader,
  scanCardCandidates,
  type CardRow,
  type ScanChunk,
} from './catalogSitemapCardScan';
import { hasSearchRestrictedSource } from './searchRestrictedSources';
import type { SitemapUrl } from './sitemapXml';

/** Доли от предела набора: ни один источник и ни одна страна их не превышают. */
export const CARD_SOURCE_SHARE = 0.2;
export const CARD_COUNTRY_SHARE = 0.25;

/** Длина, на которой режется выжимка склейки (`vacancyDeduplicator`): такая — не весь текст. */
const CLUSTER_SUMMARY_CUT = 300;
const TOP_IN_REPORT = 8;
const PAUSE_MS = 50;
/** Столько проверок кандидатов подряд — и пауза. */
const ADMIT_PORTION = 200;

export interface CardSelectionReport {
  readonly total: number;
  readonly examined: number;
  readonly candidates: number;
  readonly ms: number;
  readonly scanMs: number;
  readonly chunks: number;
  readonly maxChunkMs: number;
  readonly byTier: Readonly<Record<number, number>>;
  readonly topSources: string;
  readonly topCountries: string;
}

export interface CardSelection {
  readonly cards: SitemapUrl[];
  readonly report: CardSelectionReport;
}

export interface CardSelectionOptions {
  readonly chunkRows?: number;
  readonly pause?: () => Promise<void>;
  readonly onChunk?: (chunk: ScanChunk) => void;
}

const sleep = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, PAUSE_MS));

function cardReaders(database: DatabaseSync) {
  registerPoolText(database);
  const cluster = database.prepare('SELECT cluster_json FROM vacancy_clusters WHERE id = ?');
  return {
    cluster,
    poolTextLength: poolTextReader(database),
    closed: createClosedClusterCheck(database),
  };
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
  // B991: офисной карточке без страны разметку `JobPosting` не строят.
  if (card.is_remote !== 1 && country === UNKNOWN_COUNTRY) return null;
  if (quotas.countries.full(country)) return null;
  const entry = { title: card.title, ...(card.location ? { location: card.location } : {}) };
  if (!hasPostingLocation(entry, card.is_remote === 1)) return null;
  const cluster = readCluster(readers, card.cluster_id);
  const source = cluster?.sources?.[0]?.sourceId;
  if (!cluster?.sources || !source || hasSearchRestrictedSource(cluster.sources)) return null;
  if (quotas.sources.full(source) || !hasWholeText(readers, card, cluster)) return null;
  // B941: последней — проверка дороже прочих и нужна только тем, кто иначе вошёл бы в набор.
  if (readers.closed(card.cluster_id)) return null;
  return { source, country };
}

interface Admitted {
  readonly cards: SitemapUrl[];
  readonly examined: number;
  readonly byTier: Record<number, number>;
}

interface Quotas {
  readonly sources: Quota;
  readonly countries: Quota;
}

async function fill(
  database: DatabaseSync,
  now: Date,
  portion: number,
  candidates: Iterable<{ readonly id: number; readonly tier: number }>,
  quotas: Quotas,
  pause: () => Promise<void>,
): Promise<Admitted> {
  const readers = cardReaders(database);
  const read = eligibleCardReader(database, now);
  const cards: SitemapUrl[] = [];
  const byTier: Record<number, number> = {};
  const paths = new Set<string>();
  let examined = 0;
  for (const { id, tier } of candidates) {
    examined += 1;
    if (examined % ADMIT_PORTION === 0) await pause();
    const card = read(id);
    // Карточку, переписанную во время обхода, порции могли увидеть дважды.
    if (!card || paths.has(card.path)) continue;
    const admitted = admit(readers, card, quotas);
    if (!admitted) continue;
    quotas.sources.take(admitted.source);
    quotas.countries.take(admitted.country);
    byTier[tier] = (byTier[tier] ?? 0) + 1;
    paths.add(card.path);
    cards.push(toUrl(card, now));
    if (cards.length >= portion) break;
  }
  return { cards, examined, byTier };
}

export async function selectSitemapCards(
  database: DatabaseSync,
  now: Date,
  portion: number,
  { chunkRows, pause = sleep, onChunk }: CardSelectionOptions = {},
): Promise<CardSelection> {
  const started = Date.now();
  const quotas = {
    sources: new Quota(portion, CARD_SOURCE_SHARE),
    countries: new Quota(portion, CARD_COUNTRY_SHARE),
  };
  let chunks = 0;
  let maxChunkMs = 0;
  let scanMs = 0;
  let found = 0;
  let admitted: Admitted = { cards: [], examined: 0, byTier: {} };
  if (portion > 0) {
    const candidates = await scanCardCandidates(database, now, {
      ...(chunkRows ? { chunkRows } : {}),
      pause,
      onChunk: (chunk) => {
        chunks += 1;
        maxChunkMs = Math.max(maxChunkMs, chunk.syncMs);
        onChunk?.(chunk);
      },
    });
    scanMs = Date.now() - started;
    found = candidates.size;
    admitted = await fill(database, now, portion, candidates.ordered(), quotas, pause);
  }
  const report = {
    total: admitted.cards.length,
    examined: admitted.examined,
    candidates: found,
    ms: Date.now() - started,
    scanMs,
    chunks,
    maxChunkMs,
    byTier: admitted.byTier,
    topSources: quotas.sources.top(),
    topCountries: quotas.countries.top(),
  };
  return { cards: admitted.cards, report };
}
