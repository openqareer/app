/**
 * B976: обход каталога за кандидатами в набор поисковикам. Порция строк по `rowid` — один
 * короткий запрос без общей транзакции: долгое чтение не даёт контрольной точке пройти, и журнал
 * записи растёт (прод 28.12: 14 минут чтения — с 0,2 до 1,4 ГБ). Сортировка — здесь, не в SQLite:
 * на кандидата два числа, без временного файла.
 */
import type { DatabaseSync, StatementSync } from 'node:sqlite';
import { PRIVATE_EMPLOYER } from '../../shared/privateEmployer';
import { publicCatalogEntrySql } from '../vacancies/catalogTextHidden';
import { notMovedCard } from '../vacancies/closedCards';
import { CARD_TIER, cardTier } from './catalogCardAudience';
import { INDEXED_CARD_SUMMARY_MIN, SITEMAP_CARD_SEEN_WITHIN_DAYS } from './catalogIndexing';
import { CATALOG_RU_SUMMARY_VERSION } from './catalogRuSummary';

const DAY_MS = 86_400_000;
const START_ROWS = 1_000;
const MIN_ROWS = 500;
const MAX_ROWS = 10_000;
/**
 * Размер порции подстраивается под это время всей синхронной части (запрос и разбор ступеней):
 * запас вчетверо до 1 с на самую долгую (прод 28.12: при цели 500 мс выходило до 1,9 с).
 */
const TARGET_SYNC_MS = 250;
/** Быстрый разреженный участок не должен разом удвоить порцию перед плотным. */
const MAX_GROWTH = 1.25;

const READY_SUMMARY_SQL = `EXISTS (SELECT 1 FROM catalog_ru_summaries s
    WHERE s.cluster_id = catalog_entries.cluster_id AND s.status = 'ready' AND s.version = ?)`;

/** Правило качества то же, что на странице (`isIndexableCard`). */
function eligibleSql(): string {
  return `${publicCatalogEntrySql()}
    AND last_seen_ms >= ? AND path <> '' AND ${notMovedCard('catalog_entries.cluster_id')}
    AND (EXISTS (SELECT 1 FROM catalog_card_rollout r
                  WHERE r.cluster_id = catalog_entries.cluster_id)
         OR length(trim(summary)) >= ?
         OR ${READY_SUMMARY_SQL})
    AND trim(company) NOT IN ('', ?) AND role_slug IS NOT NULL`;
}

function eligibleParams(now: Date): Array<string | number> {
  return [
    now.getTime() - SITEMAP_CARD_SEEN_WITHIN_DAYS * DAY_MS,
    INDEXED_CARD_SUMMARY_MIN,
    CATALOG_RU_SUMMARY_VERSION,
    PRIVATE_EMPLOYER,
  ];
}

export interface CardRow {
  readonly cluster_id: string;
  readonly path: string;
  readonly title: string;
  readonly location: string | null;
  readonly is_remote: number;
  readonly summary: string;
  readonly published_at: string;
  readonly published_ms: number;
}

/** Повторная проверка при допуске: между порциями карточка могла закрыться или измениться. */
export function eligibleCardReader(
  database: DatabaseSync,
  now: Date,
): (rowid: number) => CardRow | undefined {
  const statement = database.prepare(
    `SELECT cluster_id, path, title, location, is_remote, summary, published_at, published_ms
       FROM catalog_entries WHERE rowid = ? AND ${eligibleSql()}`,
  );
  const params = eligibleParams(now);
  return (rowid) => statement.get(rowid, ...params) as CardRow | undefined;
}

interface Bucket {
  readonly ids: number[];
  readonly published: number[];
}

export interface Candidate {
  readonly id: number;
  readonly tier: number;
}

/** Корзины по ступени и наличию сводки; внутри — по дате, при равенстве по номеру строки. */
export class CardCandidates {
  private readonly buckets: Bucket[] = Array.from({ length: (CARD_TIER.other + 1) * 2 }, () => ({
    ids: [],
    published: [],
  }));
  size = 0;

  /** Строки приходят по возрастанию `id`; устойчивая сортировка сохраняет это при равных датах. */
  add(id: number, tier: number, ready: boolean, publishedMs: number): void {
    const bucket = this.buckets[tier * 2 + (ready ? 0 : 1)]!;
    bucket.ids.push(id);
    bucket.published.push(publishedMs);
    this.size += 1;
  }

  /** Сортирует корзину, только когда до неё дошла очередь. */
  *ordered(): Generator<Candidate> {
    for (const [index, { ids, published }] of this.buckets.entries()) {
      const order = new Uint32Array(ids.length);
      for (let i = 0; i < order.length; i += 1) order[i] = i;
      order.sort((a, b) => published[b]! - published[a]!);
      for (const i of order) yield { id: ids[i]!, tier: index >> 1 };
    }
  }
}

export interface ScanChunk {
  readonly rows: number;
  readonly candidates: number;
  /** Сколько порция держала цикл событий: запросы и разбор ступеней. */
  readonly syncMs: number;
}

export interface ScanOptions {
  /** Постоянный размер порции; без него он подстраивается под время порции. */
  readonly chunkRows?: number;
  readonly pause: () => Promise<void>;
  readonly onChunk: (chunk: ScanChunk) => void;
}

interface ScanRow {
  readonly id: number;
  readonly title: string;
  readonly summary: string;
  readonly location: string | null;
  readonly is_remote: number;
  readonly published_ms: number;
  readonly ready: number;
}

/** `NOT INDEXED`: порция идёт по `rowid`, а не по индексу статуса через весь каталог. */
export function chunkStatements(database: DatabaseSync): {
  readonly last: StatementSync;
  readonly bound: StatementSync;
  readonly rows: StatementSync;
} {
  return {
    last: database.prepare('SELECT max(rowid) AS id FROM catalog_entries'),
    bound: database.prepare(
      `SELECT max(id) AS id, count(*) AS n FROM
         (SELECT rowid AS id FROM catalog_entries NOT INDEXED
           WHERE rowid > ? ORDER BY rowid LIMIT ?)`,
    ),
    rows: database.prepare(
      `SELECT rowid AS id, title, summary, location, is_remote, published_ms,
              ${READY_SUMMARY_SQL} AS ready
         FROM catalog_entries NOT INDEXED
        WHERE rowid > ? AND rowid <= ? AND ${eligibleSql()}
        ORDER BY rowid`,
    ),
  };
}

export function nextSize(size: number, syncMs: number): number {
  const fitted = Math.round((size * TARGET_SYNC_MS) / Math.max(syncMs, 1));
  return Math.min(MAX_ROWS, Math.max(MIN_ROWS, Math.min(fitted, Math.round(size * MAX_GROWTH))));
}

function addRows(candidates: CardCandidates, rows: readonly ScanRow[]): void {
  for (const row of rows) {
    const tier = cardTier({
      title: row.title,
      summary: row.summary,
      location: row.location,
      isRemote: row.is_remote === 1,
    });
    candidates.add(row.id, tier, row.ready === 1, row.published_ms);
  }
}

export async function scanCardCandidates(
  database: DatabaseSync,
  now: Date,
  { chunkRows, pause, onChunk }: ScanOptions,
): Promise<CardCandidates> {
  const statements = chunkStatements(database);
  const params = eligibleParams(now);
  const candidates = new CardCandidates();
  // Строки, добавленные во время обхода, ждут следующей сборки.
  const end = (statements.last.get() as { id: number | null }).id ?? 0;
  let after = 0;
  let size = chunkRows ?? START_ROWS;
  while (after < end) {
    const started = Date.now();
    const bound = statements.bound.get(after, size) as { id: number | null; n: number };
    if (bound.id === null) break;
    const upTo = Math.min(bound.id, end);
    const rows = statements.rows.all(
      CATALOG_RU_SUMMARY_VERSION,
      after,
      upTo,
      ...params,
    ) as unknown as ScanRow[];
    addRows(candidates, rows);
    const syncMs = Date.now() - started;
    onChunk({ rows: bound.n, candidates: rows.length, syncMs });
    after = upTo;
    size = chunkRows ?? nextSize(size, syncMs);
    await pause();
  }
  return candidates;
}
