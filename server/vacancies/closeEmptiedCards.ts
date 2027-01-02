import type { DatabaseSync } from 'node:sqlite';

import { isSqliteBusy } from '../data/sqliteBusyRetry';
import { CATALOG_ARCHIVE_TABLE_SQL } from '../seo/catalogArchive';
import { readDiskCapacity } from './diskCapacity';
import { deadClusterReader } from './catalogTextRecord';
import { createLoopGate } from './loopGate';
import { createWalGate } from './textFillGuard';

/**
 * B911: вакансию признали снятой по ней самой. Сайт только снимает запись и ставит её номер в эту
 * очередь; опустевшую карточку убирает обслуживание, чтобы посетитель не ждал разбора склейки.
 * Карточку с живой копией переносит очередь `catalog_text_record_dirty`.
 */
const CONFIRMED_GONE_TABLE = `CREATE TABLE IF NOT EXISTS vacancy_confirmed_gone (
  vacancy_id TEXT PRIMARY KEY, at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0, next_ms INTEGER NOT NULL DEFAULT 0) STRICT;
CREATE INDEX IF NOT EXISTS vacancy_confirmed_gone_due ON vacancy_confirmed_gone(next_ms);`;

/** Столько неудач подряд, и запись остаётся в таблице, но из очереди выходит. */
export const MAX_ATTEMPTS = 3;
const RETRY_AFTER_MS = 60_000;

/** Вместе с таблицей архива: в неё копируется карточка перед удалением. */
export const CONFIRMED_GONE_TABLES = CONFIRMED_GONE_TABLE + CATALOG_ARCHIVE_TABLE_SQL;

export const CONFIRMED_GONE_INSERT_SQL =
  'INSERT OR IGNORE INTO vacancy_confirmed_gone (vacancy_id, at) VALUES (?, ?)';

/** Карточки, где есть участник с этим номером. */
export const CARDS_OF_SQL = `SELECT cluster_id AS id FROM vacancy_cluster_keys WHERE kind = 'member' AND key = ?1
  UNION SELECT id FROM vacancy_clusters WHERE id = 'cluster-' || ?1`;

/** По ключам, без разбора склейки. */
export const LIVE_MEMBER_SQL = `SELECT 1 FROM vacancy_cluster_keys k JOIN vacancy_pool_index i ON i.id = k.key
  WHERE k.cluster_id = ? AND k.kind = 'member' AND i.expired = 0 AND i.is_active = 1 LIMIT 1`;

const MEMBER_KEYS_SQL = `SELECT count(*) AS n FROM (SELECT 1 FROM vacancy_cluster_keys
  WHERE cluster_id = ? AND kind = 'member' LIMIT ?)`;

/** Больше ключей участников не удаляется одним замком: остаётся прежним проходам. */
export const MAX_CARD_MEMBER_KEYS = 20_000;

const BUSY_PAUSE_MS = 250;
const IDLE_PAUSE_MS = 5_000;

export interface ConfirmedRetire {
  markExpired(ids: readonly string[], atIso: string): number;
  retireConfirmed?(ids: readonly string[], atIso: string): number;
}

export function retireConfirmed(
  pool: ConfirmedRetire,
  ids: readonly string[],
  atIso: string,
): number {
  return pool.retireConfirmed ? pool.retireConfirmed(ids, atIso) : pool.markExpired(ids, atIso);
}

/** Под замком: что стало с карточкой, пока её разбирали. */
export function emptiedCardState(
  database: DatabaseSync,
  clusterId: string,
  seenJson: string,
): CloseCardResult {
  const row = database
    .prepare('SELECT cluster_json AS json FROM vacancy_clusters WHERE id = ?')
    .get(clusterId) as { json: string } | undefined;
  if (!row || database.prepare(LIVE_MEMBER_SQL).get(clusterId) !== undefined) return 'kept';
  return row.json === seenJson ? 'closed' : 'changed';
}

/** `changed` — склейка уже не та, что разбирали: разобрать ещё раз. */
export type CloseCardResult = 'closed' | 'kept' | 'changed';

export interface EmptiedCardWriter {
  /** Одна транзакция: проверить карточку заново, скопировать в архив, удалить. */
  closeEmptiedCard(clusterId: string, seenJson: string): CloseCardResult;
}

export type EmptiedOutcome = 'idle' | 'closed' | 'kept' | 'large' | 'deferred' | 'dropped';

type CardOutcome = CloseCardResult | 'large';

export interface EmptiedCardReport {
  readonly vacancyId: string;
  readonly errorName: string;
  readonly attempts: number;
}

function isBusyOrLocked(error: unknown): boolean {
  return isSqliteBusy(error) || (error as { errcode?: number }).errcode === 6;
}

function cardCloser(database: DatabaseSync, writer: EmptiedCardWriter) {
  const dead = deadClusterReader(database);
  const live = database.prepare(LIVE_MEMBER_SQL);
  const keys = database.prepare(MEMBER_KEYS_SQL);
  const jsonOf = database.prepare('SELECT cluster_json AS json FROM vacancy_clusters WHERE id = ?');
  function close(clusterId: string): CardOutcome {
    if (live.get(clusterId)) return 'kept';
    const size = keys.get(clusterId, MAX_CARD_MEMBER_KEYS + 1) as { n: number };
    if (size.n > MAX_CARD_MEMBER_KEYS) return 'large';
    // Разбор большой склейки идёт до замка; под замком она сверяется по тому же тексту.
    const row = jsonOf.get(clusterId) as { json: string } | undefined;
    if (!row) return 'kept';
    if (!dead(clusterId)) {
      // Читатель молчит и на нечитаемой склейке: такая бросает здесь и идёт на повтор.
      JSON.parse(row.json);
      return 'kept';
    }
    return writer.closeEmptiedCard(clusterId, row.json);
  }
  return close;
}

export function createEmptiedCardCloser(
  database: DatabaseSync,
  writer: EmptiedCardWriter,
  options: { now?: () => number; onFailure?: (report: EmptiedCardReport) => void } = {},
) {
  const now = options.now ?? Date.now;
  const next = database.prepare(
    `SELECT vacancy_id AS id, attempts FROM vacancy_confirmed_gone
      WHERE next_ms <= ? AND attempts < ${MAX_ATTEMPTS} ORDER BY next_ms, rowid LIMIT 1`,
  );
  const done = database.prepare('DELETE FROM vacancy_confirmed_gone WHERE vacancy_id = ?');
  const defer = database.prepare(
    'UPDATE vacancy_confirmed_gone SET attempts = ?, next_ms = ? WHERE vacancy_id = ?',
  );
  const cardsOf = database.prepare(CARDS_OF_SQL);
  const close = cardCloser(database, writer);

  /** Запись не теряется: ждёт повтора, а после третьей неудачи лежит вне очереди. */
  function fail(queued: { id: string; attempts: number }, errorName: string): EmptiedOutcome {
    const attempts = queued.attempts + 1;
    defer.run(attempts, now() + RETRY_AFTER_MS, queued.id);
    options.onFailure?.({ vacancyId: queued.id, errorName, attempts });
    return attempts < MAX_ATTEMPTS ? 'deferred' : 'dropped';
  }

  return {
    step(): EmptiedOutcome {
      const queued = next.get(now()) as { id: string; attempts: number } | undefined;
      if (!queued) return 'idle';
      try {
        const outcomes = (cardsOf.all(queued.id) as { id: string }[]).map(({ id }) => close(id));
        if (outcomes.includes('changed')) return fail(queued, 'card_changed');
        done.run(queued.id);
        if (outcomes.includes('large')) return 'large';
        return outcomes.includes('closed') ? 'closed' : 'kept';
      } catch (error: unknown) {
        if (isBusyOrLocked(error)) throw error;
        return fail(queued, (error as Error).name);
      }
    },
  };
}

/** Счёт за сутки по UTC, строкой в журнале не чаще раза в час. */
export function createEmptiedCardTally(
  log: (counts: Record<string, number>) => void,
  now: () => number = Date.now,
) {
  const DAY_MS = 24 * 60 * 60_000;
  const HOUR_MS = 60 * 60_000;
  const empty = () => ({ closed: 0, kept: 0, deferred: 0, large: 0, dropped: 0 });
  let counts = empty();
  let day = Math.floor(now() / DAY_MS);
  let loggedAt = now();
  return (outcome: EmptiedOutcome): void => {
    const at = now();
    if (Math.floor(at / DAY_MS) !== day) {
      log(counts);
      counts = empty();
      day = Math.floor(at / DAY_MS);
      loggedAt = at;
    }
    if (outcome !== 'idle') counts = { ...counts, [outcome]: counts[outcome] + 1 };
    if (at - loggedAt < HOUR_MS) return;
    log(counts);
    loggedAt = at;
  };
}

export function scheduleEmptiedCardCloser(
  database: DatabaseSync,
  writer: EmptiedCardWriter,
  log: {
    info(context: Record<string, unknown>, message: string): void;
    error(context: Record<string, unknown>, message: string): void;
  },
  env: NodeJS.ProcessEnv = process.env,
): () => void {
  // Выключено — очередь копится и разбирается после включения; сайт снимает как прежде.
  if (env.OPENQAREER_EMPTIED_CARDS === 'off') return () => undefined;
  const closer = createEmptiedCardCloser(database, writer, {
    onFailure: (report) => log.error({ ...report }, 'emptied-card-deferred'),
  });
  const tally = createEmptiedCardTally((counts) => log.info(counts, 'emptied-card-day'));
  const walOpen = createWalGate();
  const loopFree = createLoopGate();
  let timer: NodeJS.Timeout | undefined;
  let stopped = false;
  const later = (delay: number): void => {
    if (!stopped) timer = setTimeout(run, delay).unref();
  };
  function run(): void {
    let delay = IDLE_PAUSE_MS;
    try {
      const wal = readDiskCapacity(database.location() ?? undefined)?.walSizeMb ?? 0;
      if (walOpen(wal) && loopFree()) {
        const outcome = closer.step();
        if (outcome !== 'idle') delay = BUSY_PAUSE_MS;
        tally(outcome);
      }
    } catch (error: unknown) {
      log.error({ errorName: (error as Error).name }, 'emptied-card-failed');
    }
    later(delay);
  }
  later(IDLE_PAUSE_MS);
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}
