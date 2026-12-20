/**
 * B878: пережимает описания старых записей пула (`vacancy_pool_text`), освобождая место
 * под новые. Читается такая запись так же, как новая (`poolText`).
 * `OPENQAREER_POOL_REPACK`: `count` — только счёт, `on` — запись; иначе выключено.
 * Короткие транзакции порциями, место и счёт переживают перезапуск.
 */
import type { DatabaseSync } from 'node:sqlite';
import { createPassCursor } from '../maintenance/passCursor';
import { packPayload, poolTextWriter, type PackedPayload } from './poolText';

export type PoolRepackMode = 'off' | 'count' | 'on';

export function poolRepackMode(value: string | undefined): PoolRepackMode {
  return value === 'count' || value === 'on' ? value : 'off';
}

const WINDOW_ROWS = 500;
/** Строк в одной транзакции записи: остальные писатели ждут не дольше порции. */
const CHUNK_ROWS = 50;

export interface PoolRepackTally {
  readonly after: number;
  readonly scanned: number;
  readonly packed: number;
  readonly savedBytes: number;
  /** Что осталось в payload и что легло в пакеты у переписанных записей. */
  readonly payloadBytes: number;
  readonly packBytes: number;
  readonly passFinished: boolean;
}

interface Row {
  readonly row: number;
  readonly payload: string;
}

interface Change extends PackedPayload {
  readonly row: number;
  readonly before: string;
}

const START: PoolRepackTally = {
  after: 0,
  scanned: 0,
  packed: 0,
  savedBytes: 0,
  payloadBytes: 0,
  packBytes: 0,
  passFinished: false,
};

function isTally(value: unknown): value is PoolRepackTally {
  const tally = value as PoolRepackTally | null;
  return (
    typeof tally?.after === 'number' &&
    typeof tally.packed === 'number' &&
    typeof tally.packBytes === 'number'
  );
}

/** Битую запись не трогаем: она читается как есть. */
function packed(row: Row): Change | undefined {
  try {
    const next = packPayload(row.payload);
    return next.textPack ? { ...next, row: row.row, before: row.payload } : undefined;
  } catch {
    return undefined;
  }
}

function savedBy(change: Change): number {
  return (
    Buffer.byteLength(change.before) -
    Buffer.byteLength(change.payload) -
    (change.textPack?.byteLength ?? 0)
  );
}

function createPackWriter(database: DatabaseSync) {
  // Запись успели переписать между чтением и записью — не трогаем.
  const update = database.prepare(
    'UPDATE vacancy_pool SET payload = ? WHERE rowid = ? AND payload = ? RETURNING id',
  );
  const writeText = poolTextWriter(database);
  function write(changes: readonly Change[]): void {
    for (let from = 0; from < changes.length; from += CHUNK_ROWS) {
      database.exec('BEGIN IMMEDIATE');
      try {
        for (const change of changes.slice(from, from + CHUNK_ROWS)) {
          const written = update.get(change.payload, change.row, change.before);
          if (written) writeText(String(written.id), change.textPack);
        }
        database.exec('COMMIT');
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }
    }
  }
  return write;
}

export function createPoolRepack(
  database: DatabaseSync,
  mode: Exclude<PoolRepackMode, 'off'>,
  windowRows: number = WINDOW_ROWS,
) {
  const window = database.prepare(
    `SELECT rowid AS row, payload FROM vacancy_pool
      WHERE rowid > ? AND NOT EXISTS (SELECT 1 FROM vacancy_pool_text t WHERE t.id = vacancy_pool.id)
      ORDER BY rowid LIMIT ?`,
  );
  const write = createPackWriter(database);
  const saved = createPassCursor(database, {
    name: 'pool-repack',
    version: `2-${mode}`,
    accepts: isTally,
  });

  return {
    /** Одно окно пула. Пройдя пул, больше не читает: новые записи сжаты сразу. */
    step(): PoolRepackTally {
      const state = saved.load() ?? START;
      if (state.passFinished) return state;
      const rows = window.all(state.after, windowRows) as unknown as Row[];
      const changes = rows.flatMap((row) => packed(row) ?? []);
      if (mode === 'on') write(changes);
      const next: PoolRepackTally = {
        after: rows.at(-1)?.row ?? state.after,
        scanned: state.scanned + rows.length,
        packed: state.packed + changes.length,
        savedBytes: state.savedBytes + changes.reduce((sum, item) => sum + savedBy(item), 0),
        payloadBytes:
          state.payloadBytes +
          changes.reduce((sum, item) => sum + Buffer.byteLength(item.payload), 0),
        packBytes:
          state.packBytes +
          changes.reduce((sum, item) => sum + (item.textPack?.byteLength ?? 0), 0),
        passFinished: rows.length < windowRows,
      };
      saved.save(next);
      return next;
    },
  };
}
