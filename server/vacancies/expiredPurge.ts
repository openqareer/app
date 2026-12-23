/**
 * B878: тяжёлые строки давно снятых вакансий занимают четверть пула. Проход идёт
 * окнами по индексу пула, удаляет короткими транзакциями и помнит место.
 * B891: запись, которую площадка показала после снятия, не удаляется, пока показ свежий и
 * страница не ответила «нет»: снятие под вопросом.
 * `OPENQAREER_EXPIRED_PURGE`: `dry` — только счёт, `on` — удаление; иначе выключен.
 */
import { poolPayload, registerPoolText } from './poolText';
import { createExpiryTrust } from './expiredPurgeTrust';
import type { DatabaseSync } from 'node:sqlite';
import { createPassCursor } from '../maintenance/passCursor';
import { cardRecord, hasHiddenTable } from './expiredPurgeCards';
import type { PurgeStage } from './expiredPurgeFailure';
import {
  directlyReferenced,
  missingReferenceTables,
  peopleReferencedIds,
} from './expiredPurgeReferences';
import { VACANCY_POOL_GONE_TABLE } from './expiredPurgeSchema';
import { FEED_RELISTED_TABLE } from './feedRelisting';
import { dropTextCheckMarks } from './textCheckMarks';

export const EXPIRED_PURGE_AGE_DAYS = 7;
/** Показ площадкой держит снятую запись, только пока он не старше. */
const LISTED_HOLD_DAYS = 3;
/** Примеры пробного прогона: по одному на окно, чтобы были из разных мест пула. */
const EXAMPLES = 20;
const WINDOW_ROWS = 2_000;
const CHUNK_ROWS = 100;
const WRITE_BUDGET_MS = 100;
const DAY_MS = 24 * 60 * 60_000;
/** Карточка снятой вакансии живёт столько после закрытия и после последнего показа площадкой. */
export const CARD_KEEP_DAYS = 180;

export type ExpiredPurgeMode = 'off' | 'dry' | 'on';

export function expiredPurgeMode(value: string | undefined): ExpiredPurgeMode {
  return value === 'on' || value === 'dry' ? value : 'off';
}

export interface ExpiredPurgeTally {
  /** Снятые дольше порога. */
  readonly expired: number;
  /** Из них оставлены: на них ссылается что-то у людей. */
  readonly referenced: number;
  /** Из них оставлены: площадка показывает запись после снятия (B891). */
  readonly listed: number;
  /** Удалены (в пробном режиме — были бы удалены). */
  readonly removed: number;
  /** Текст удаляемых строк: запись вакансии и поисковый текст, без индексов. */
  readonly textBytes: number;
  readonly examples: readonly string[];
}

export interface ExpiredPurgeStep extends ExpiredPurgeTally {
  readonly passFinished: boolean;
  /** Таблиц со ссылками людей нет в базе: в `on` это отказ. */
  readonly missingTables: readonly string[];
}

interface PassState extends ExpiredPurgeTally {
  readonly after: number;
}

const START: PassState = {
  after: 0,
  expired: 0,
  referenced: 0,
  listed: 0,
  removed: 0,
  textBytes: 0,
  examples: [],
};

const isPassState = (value: unknown): value is PassState =>
  typeof value === 'object' &&
  value !== null &&
  Object.entries(START).every(([key, initial]) => {
    const stored = (value as Record<string, unknown>)[key];
    return Array.isArray(initial) ? Array.isArray(stored) : Number.isFinite(stored);
  });

interface IndexRow {
  readonly row: number;
  readonly id: string;
  readonly sourceId: string;
  url: string;
  readonly expired: number;
  readonly searchBytes: number | null;
  readonly firstSeenMs: number | null;
  /** Последнее чтение, в котором запись была. */
  readonly observedMs: number | null;
}

interface Candidate {
  readonly listed: boolean;
  readonly id: string;
  readonly expiredAt: string;
  readonly searchBytes: number | null;
  readonly payload: string;
  readonly firstSeenMs: number | null;
}

/** Без полной картины ссылок людей удалять нельзя. */
export class ExpiredPurgeRefused extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = 'ExpiredPurgeRefused';
  }
}

export interface ExpiredPurge {
  /** Где был проход, когда упал. */
  stage(): PurgeStage;
  /** Одно окно индекса. После `passFinished` следующий вызов начинает сначала. */
  step(): Promise<ExpiredPurgeStep>;
}

function statements(database: DatabaseSync) {
  registerPoolText(database);
  return {
    window: database.prepare(
      // B901 21.12: размер поискового текста нужен только для итога по снятым; octet_length читает
      // весь текст строки, а у живых он не используется (91 вызов, 18 с за 10 минут на проде).
      `SELECT rowid AS row, id, source_id AS sourceId, url, expired,
              CASE WHEN expired = 1 THEN octet_length(search_text) END AS searchBytes,
              first_seen_ms AS firstSeenMs, observed_ms AS observedMs FROM vacancy_pool_index
        WHERE rowid > ? ORDER BY rowid LIMIT ?`,
    ),
    read: database.prepare(
      `SELECT ${poolPayload()} AS payload, expired_at AS expiredAt FROM vacancy_pool
        WHERE id = ? AND expired_at IS NOT NULL AND expired_at < ?`,
    ),
    keep: database.prepare(
      `INSERT OR REPLACE INTO vacancy_pool_gone (id, expired_at, first_seen_ms, record)
       VALUES (?, ?, ?, ?)`,
    ),
    stillGone: database.prepare(
      `SELECT i.observed_ms AS observedMs FROM vacancy_pool p
         LEFT JOIN vacancy_pool_index i ON i.id = p.id WHERE p.id = ? AND p.expired_at = ?`,
    ),
    saidNo: database.prepare('SELECT 1 FROM vacancy_pool_relist_gone WHERE id = ?'),
    trusted: createExpiryTrust(database),
    drops: [
      'DELETE FROM vacancy_semantic WHERE id = ?',
      'DELETE FROM vacancy_company WHERE vacancy_id = ?',
      'DELETE FROM vacancy_cluster_input WHERE id = ?',
      'DELETE FROM vacancy_match_row WHERE id = ?',
      'DELETE FROM vacancy_pool_relisted WHERE id = ?',
      'DELETE FROM vacancy_pool_index WHERE id = ?',
      'DELETE FROM vacancy_pool WHERE id = ?',
    ]
      .map((sql) => database.prepare(sql))
      // B901: отметки «уже проверено» без вакансии не нужны.
      .concat(dropTextCheckMarks(database)),
  };
}

type Statements = ReturnType<typeof statements>;

interface Listing {
  readonly id: string;
  readonly observedMs: number | null;
  readonly expiredAt: string;
}

/** Показана после снятия, показ свежий, и страница не ответила явным «нет». */
function heldByListing(sql: Statements, listing: Listing, listedAfterMs: number): boolean {
  const { id, observedMs, expiredAt } = listing;
  return (
    observedMs !== null &&
    observedMs > Date.parse(expiredAt) &&
    observedMs > listedAfterMs &&
    sql.saidNo.get(id) === undefined
  );
}

/** Всё ещё снята тем же снятием и показ её не держит. */
function stillRemovable(sql: Statements, item: Candidate, listedAfterMs: number): boolean {
  const row = sql.stillGone.get(item.id, item.expiredAt) as
    { observedMs: number | null } | undefined;
  return (
    row !== undefined &&
    !heldByListing(
      sql,
      { id: item.id, observedMs: row.observedMs, expiredAt: item.expiredAt },
      listedAfterMs,
    )
  );
}

/** Одна короткая транзакция; возвращает, сколько кандидатов разобрала. */
function removeChunk(
  database: DatabaseSync,
  sql: Statements,
  candidates: readonly Candidate[],
  listedAfterMs: number,
): number {
  database.exec('BEGIN IMMEDIATE');
  const lockedAt = performance.now();
  let done = 0;
  try {
    const chunk = candidates.slice(0, CHUNK_ROWS);
    // Пока шло чтение, человек мог сослаться на вакансию.
    const taken = directlyReferenced(
      database,
      chunk.map((item) => item.id),
    );
    for (const item of chunk) {
      done += 1;
      // Между чтением и записью вакансия могла вернуться.
      if (!taken.has(item.id) && stillRemovable(sql, item, listedAfterMs)) {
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

function expiredIn(
  sql: Statements,
  rows: readonly IndexRow[],
  cutoff: string,
  listedAfterMs: number,
): Candidate[] {
  return rows
    .filter((row) => row.expired === 1)
    .flatMap((row) => {
      const found = sql.read.get(row.id, cutoff) as
        { payload: string; expiredAt: string } | undefined;
      if (!found || !sql.trusted(row.id, row.sourceId, found.expiredAt, row.url)) return [];
      const { searchBytes, firstSeenMs, observedMs } = row;
      const listed = heldByListing(
        sql,
        { id: row.id, observedMs, expiredAt: found.expiredAt },
        listedAfterMs,
      );
      return [{ ...found, id: row.id, searchBytes, firstSeenMs, listed }];
    });
}

function addTally(
  state: PassState,
  old: readonly Candidate[],
  removable: readonly Candidate[],
): ExpiredPurgeTally {
  const listed = old.filter((item) => item.listed).length;
  return {
    expired: state.expired + old.length,
    referenced: state.referenced + old.length - listed - removable.length,
    listed: state.listed + listed,
    removed: state.removed + removable.length,
    textBytes:
      state.textBytes +
      removable.reduce(
        (sum, item) => sum + Buffer.byteLength(item.payload) + (item.searchBytes ?? 0),
        0,
      ),
    examples: [
      ...state.examples,
      ...removable.slice(0, 1).map((item) => `${item.id} снята ${item.expiredAt}`),
    ].slice(0, EXAMPLES),
  };
}

function refuseBlindRemoval(
  peopleElsewhere: boolean | undefined,
  missingTables: readonly string[],
): void {
  if (peopleElsewhere) throw new ExpiredPurgeRefused('people data is not in SQLite');
  if (missingTables.length > 0)
    throw new ExpiredPurgeRefused(`reference tables are missing: ${missingTables.join(', ')}`);
}

/** Кто снят достаточно давно и какой показ площадкой ещё держит. */
function passBounds(nowMs: number) {
  return {
    cutoff: new Date(nowMs - EXPIRED_PURGE_AGE_DAYS * DAY_MS).toISOString(),
    listedAfterMs: nowMs - LISTED_HOLD_DAYS * DAY_MS,
  };
}

/** Карточки старше срока, на которые никто не ссылается. */
function dropOldCards(database: DatabaseSync, now: number): void {
  const cutoffMs = now - CARD_KEEP_DAYS * DAY_MS;
  // Карточка скрытой не стареет: по ней приём отказывает, пока компанию не показали снова.
  const shown = hasHiddenTable(database)
    ? 'AND id NOT IN (SELECT vacancy_id FROM vacancy_hidden)'
    : '';
  const old = database
    .prepare(
      `SELECT id FROM vacancy_pool_gone
        WHERE expired_at < ? AND coalesce(listed_ms, 0) < ? ${shown}`,
    )
    .all(new Date(cutoffMs).toISOString(), cutoffMs) as { id: string }[];
  if (old.length === 0) return;
  const referenced = peopleReferencedIds(database);
  const drop = database.prepare(
    'DELETE FROM vacancy_pool_gone WHERE id IN (SELECT value FROM json_each(?))',
  );
  const ids = old.map((row) => row.id).filter((id) => !referenced.has(id));
  for (let offset = 0; offset < ids.length; offset += CHUNK_ROWS)
    drop.run(JSON.stringify(ids.slice(offset, offset + CHUNK_ROWS)));
}

export function createExpiredPurge(
  database: DatabaseSync,
  options: {
    readonly mode: Exclude<ExpiredPurgeMode, 'off'>;
    readonly now?: () => number;
    readonly windowRows?: number;
    /** B859: данные людей уже не в этой базе — ссылок здесь не увидеть. */
    readonly peopleElsewhere?: boolean;
    /** Только для тестов: между отбором и удалением. */
    readonly beforeRemove?: () => void;
  },
): ExpiredPurge {
  const { mode, now = Date.now, windowRows = WINDOW_ROWS } = options;
  database.exec(VACANCY_POOL_GONE_TABLE + FEED_RELISTED_TABLE);
  const cursor = createPassCursor(database, {
    name: `expired-purge-${mode}`,
    // 3: показ держит три дня и только без «нет» страницы; скрытие компании не ссылка людей.
    version: '3',
    accepts: isPassState,
  });
  const sql = statements(database);

  let stage: PurgeStage = 'references';
  return {
    stage: () => stage,
    async step() {
      stage = 'references';
      const missingTables = missingReferenceTables(database);
      if (mode === 'on') refuseBlindRemoval(options.peopleElsewhere, missingTables);
      stage = 'cursor-read';
      const state = cursor.load() ?? START;
      stage = 'read';
      const rows = sql.window.all(state.after, windowRows) as unknown as IndexRow[];
      const { cutoff, listedAfterMs } = passBounds(now());
      const old = expiredIn(sql, rows, cutoff, listedAfterMs);
      stage = 'people';
      const referenced = old.length > 0 ? peopleReferencedIds(database) : new Set<string>();
      let pending = old.filter((item) => !item.listed && !referenced.has(item.id));
      const tally = addTally(state, old, pending);
      options.beforeRemove?.();
      stage = 'remove';
      while (mode === 'on' && pending.length > 0) {
        pending = pending.slice(removeChunk(database, sql, pending, listedAfterMs));
        await new Promise((resolve) => setImmediate(resolve));
      }
      const passFinished = rows.length < windowRows;
      stage = 'cursor-save';
      cursor.save(passFinished ? START : { ...tally, after: rows.at(-1)!.row });
      stage = 'cards';
      if (passFinished && mode === 'on') dropOldCards(database, now());
      return { ...tally, missingTables, passFinished };
    },
  };
}
