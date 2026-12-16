/**
 * B878: тяжёлые строки давно снятых вакансий занимают четверть пула. Проход идёт
 * окнами по индексу пула, удаляет короткими транзакциями и помнит место.
 * `OPENQAREER_EXPIRED_PURGE`: `dry` — только счёт, `on` — удаление; иначе выключен.
 */
import type { DatabaseSync } from 'node:sqlite';
import { createPassCursor } from '../maintenance/passCursor';
import { peopleReferencedIds } from './expiredPurgeReferences';
import { VACANCY_POOL_GONE_TABLE } from './expiredPurgeSchema';

export const EXPIRED_PURGE_AGE_DAYS = 30;
const WINDOW_ROWS = 2_000;
const CHUNK_ROWS = 100;
const WRITE_BUDGET_MS = 100;
const DAY_MS = 24 * 60 * 60_000;
/** Поля, ради которых строка и вычищается: в карточке снятой вакансии их нет. */
const LONG_TEXT_FIELDS = ['description', 'fullDescription', 'responsibilities', 'qualifications'];

export type ExpiredPurgeMode = 'off' | 'dry' | 'on';

export function expiredPurgeMode(value: string | undefined): ExpiredPurgeMode {
  return value === 'on' || value === 'dry' ? value : 'off';
}

export interface ExpiredPurgeTally {
  /** Снятые дольше порога. */
  readonly expired: number;
  /** Из них оставлены: на них ссылается что-то у людей. */
  readonly referenced: number;
  /** Удалены (в пробном режиме — были бы удалены). */
  readonly removed: number;
  readonly payloadBytes: number;
}

export interface ExpiredPurgeStep extends ExpiredPurgeTally {
  readonly passFinished: boolean;
}

interface PassState extends ExpiredPurgeTally {
  readonly after: number;
}

const START: PassState = { after: 0, expired: 0, referenced: 0, removed: 0, payloadBytes: 0 };

const isPassState = (value: unknown): value is PassState =>
  typeof value === 'object' &&
  value !== null &&
  Object.keys(START).every((key) => Number.isFinite((value as Record<string, unknown>)[key]));

interface IndexRow {
  readonly row: number;
  readonly id: string;
  readonly expired: number;
  readonly firstSeenMs: number | null;
}

interface Candidate {
  readonly id: string;
  readonly expiredAt: string;
  readonly firstSeenMs: number | null;
  readonly payload: string;
}

function cardRecord(payload: string): string {
  const record = JSON.parse(payload) as Record<string, unknown>;
  return JSON.stringify(
    Object.fromEntries(Object.entries(record).filter(([key]) => !LONG_TEXT_FIELDS.includes(key))),
  );
}

export interface ExpiredPurge {
  /** Одно окно индекса. После `passFinished` следующий вызов начинает сначала. */
  step(): Promise<ExpiredPurgeStep>;
}

function statements(database: DatabaseSync) {
  return {
    window: database.prepare(
      `SELECT rowid AS row, id, expired, first_seen_ms AS firstSeenMs FROM vacancy_pool_index
        WHERE rowid > ? ORDER BY rowid LIMIT ?`,
    ),
    read: database.prepare(
      `SELECT payload, expired_at AS expiredAt FROM vacancy_pool
        WHERE id = ? AND expired_at IS NOT NULL AND expired_at < ?`,
    ),
    keep: database.prepare(
      `INSERT OR REPLACE INTO vacancy_pool_gone (id, expired_at, first_seen_ms, record)
       VALUES (?, ?, ?, ?)`,
    ),
    stillGone: database.prepare('SELECT 1 FROM vacancy_pool WHERE id = ? AND expired_at = ?'),
    drops: [
      'DELETE FROM vacancy_semantic WHERE id = ?',
      'DELETE FROM vacancy_company WHERE vacancy_id = ?',
      'DELETE FROM vacancy_cluster_input WHERE id = ?',
      'DELETE FROM vacancy_pool_index WHERE id = ?',
      'DELETE FROM vacancy_pool WHERE id = ?',
    ].map((sql) => database.prepare(sql)),
  };
}

type Statements = ReturnType<typeof statements>;

/** Одна короткая транзакция; возвращает, сколько кандидатов разобрала. */
function removeChunk(
  database: DatabaseSync,
  sql: Statements,
  candidates: readonly Candidate[],
): number {
  database.exec('BEGIN IMMEDIATE');
  const lockedAt = performance.now();
  let done = 0;
  try {
    for (const item of candidates.slice(0, CHUNK_ROWS)) {
      done += 1;
      // Между чтением и записью вакансия могла вернуться.
      if (sql.stillGone.get(item.id, item.expiredAt) !== undefined) {
        sql.keep.run(item.id, item.expiredAt, item.firstSeenMs, cardRecord(item.payload));
        for (const drop of sql.drops) drop.run(item.id);
      }
      if (performance.now() - lockedAt >= WRITE_BUDGET_MS) break;
    }
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
  return done;
}

function expiredIn(sql: Statements, rows: readonly IndexRow[], cutoff: string): Candidate[] {
  return rows
    .filter((row) => row.expired === 1)
    .flatMap((row) => {
      const found = sql.read.get(row.id, cutoff) as
        { payload: string; expiredAt: string } | undefined;
      return found ? [{ ...found, id: row.id, firstSeenMs: row.firstSeenMs }] : [];
    });
}

function addTally(
  state: PassState,
  old: readonly Candidate[],
  removable: readonly Candidate[],
): ExpiredPurgeTally {
  return {
    expired: state.expired + old.length,
    referenced: state.referenced + old.length - removable.length,
    removed: state.removed + removable.length,
    payloadBytes:
      state.payloadBytes +
      removable.reduce((sum, item) => sum + Buffer.byteLength(item.payload), 0),
  };
}

export function createExpiredPurge(
  database: DatabaseSync,
  options: {
    readonly mode: Exclude<ExpiredPurgeMode, 'off'>;
    readonly now?: () => number;
    readonly windowRows?: number;
  },
): ExpiredPurge {
  const { mode, now = Date.now, windowRows = WINDOW_ROWS } = options;
  database.exec(VACANCY_POOL_GONE_TABLE);
  const cursor = createPassCursor(database, {
    name: `expired-purge-${mode}`,
    version: '1',
    accepts: isPassState,
  });
  const sql = statements(database);

  return {
    async step() {
      const state = cursor.load() ?? START;
      const rows = sql.window.all(state.after, windowRows) as unknown as IndexRow[];
      const cutoff = new Date(now() - EXPIRED_PURGE_AGE_DAYS * DAY_MS).toISOString();
      const old = expiredIn(sql, rows, cutoff);
      const referenced = old.length > 0 ? peopleReferencedIds(database) : new Set<string>();
      let pending = old.filter((item) => !referenced.has(item.id));
      const tally = addTally(state, old, pending);
      while (mode === 'on' && pending.length > 0) {
        pending = pending.slice(removeChunk(database, sql, pending));
        await new Promise((resolve) => setImmediate(resolve));
      }
      const passFinished = rows.length < windowRows;
      cursor.save(passFinished ? START : { ...tally, after: rows.at(-1)!.row });
      return { ...tally, passFinished };
    },
  };
}
