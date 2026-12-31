import type { DatabaseSync } from 'node:sqlite';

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
  vacancy_id TEXT PRIMARY KEY, at TEXT NOT NULL) STRICT;`;

/** Вместе с таблицей архива: в неё копируется карточка перед удалением. */
export const CONFIRMED_GONE_TABLES = CONFIRMED_GONE_TABLE + CATALOG_ARCHIVE_TABLE_SQL;

export const CONFIRMED_GONE_INSERT_SQL =
  'INSERT OR IGNORE INTO vacancy_confirmed_gone (vacancy_id, at) VALUES (?, ?)';

/** Карточки, где есть участник с этим номером. */
const CARDS_OF_SQL = `SELECT cluster_id AS id FROM vacancy_cluster_keys WHERE kind = 'member' AND key = ?1
  UNION SELECT id FROM vacancy_clusters WHERE id = 'cluster-' || ?1`;

/** По ключам, без разбора склейки. */
const LIVE_MEMBER_SQL = `SELECT 1 FROM vacancy_cluster_keys k JOIN vacancy_pool_index i ON i.id = k.key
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

/** Под замком: склейка та же, что разбирали, и живых участников так и нет. */
export function stillEmptied(database: DatabaseSync, clusterId: string, json: string): boolean {
  return (
    database
      .prepare('SELECT 1 FROM vacancy_clusters WHERE id = ? AND cluster_json = ?')
      .get(clusterId, json) !== undefined &&
    database.prepare(LIVE_MEMBER_SQL).get(clusterId) === undefined
  );
}

export interface EmptiedCardWriter {
  /** Одна транзакция: проверить `stillEmptied`, скопировать в архив, удалить. */
  closeEmptiedCard(clusterId: string, seenJson: string): boolean;
}

export type EmptiedOutcome = 'idle' | 'closed' | 'kept' | 'large';

export function createEmptiedCardCloser(database: DatabaseSync, writer: EmptiedCardWriter) {
  const dead = deadClusterReader(database);
  const next = database.prepare(
    'SELECT vacancy_id AS id FROM vacancy_confirmed_gone ORDER BY rowid LIMIT 1',
  );
  const done = database.prepare('DELETE FROM vacancy_confirmed_gone WHERE vacancy_id = ?');
  const cardsOf = database.prepare(CARDS_OF_SQL);
  const live = database.prepare(LIVE_MEMBER_SQL);
  const keys = database.prepare(MEMBER_KEYS_SQL);
  const jsonOf = database.prepare('SELECT cluster_json AS json FROM vacancy_clusters WHERE id = ?');

  function close(clusterId: string): EmptiedOutcome {
    if (live.get(clusterId)) return 'kept';
    const size = keys.get(clusterId, MAX_CARD_MEMBER_KEYS + 1) as { n: number };
    if (size.n > MAX_CARD_MEMBER_KEYS) return 'large';
    // Разбор большой склейки идёт до замка; под замком она сверяется по тому же тексту.
    const row = jsonOf.get(clusterId) as { json: string } | undefined;
    if (!row || !dead(clusterId)) return 'kept';
    return writer.closeEmptiedCard(clusterId, row.json) ? 'closed' : 'kept';
  }

  return {
    step(): EmptiedOutcome {
      const queued = next.get() as { id: string } | undefined;
      if (!queued) return 'idle';
      const outcomes = (cardsOf.all(queued.id) as { id: string }[]).map(({ id }) => close(id));
      done.run(queued.id);
      if (outcomes.includes('large')) return 'large';
      return outcomes.includes('closed') ? 'closed' : 'kept';
    },
  };
}

export function scheduleEmptiedCardCloser(
  database: DatabaseSync,
  writer: EmptiedCardWriter,
  log: {
    info(context: Record<string, unknown>, message: string): void;
    error(context: Record<string, unknown>, message: string): void;
  },
): () => void {
  const closer = createEmptiedCardCloser(database, writer);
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
        if (outcome === 'closed' || outcome === 'large') log.info({ outcome }, 'emptied-card');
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
