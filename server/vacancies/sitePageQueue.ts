import type { DatabaseSync } from 'node:sqlite';
import { runAsStep } from '../maintenance/stallSteps';
import { SELECTION_LIVENESS_TABLE } from './selectionLiveness';

/**
 * B911: очередь обхода страниц сайтов компаний. Отбор по всей базе держал главный поток 11–19 с,
 * поэтому очередь раз в сутки собирается порциями по индексу источников с уступкой цикла, а такт
 * берёт из неё готовое. В ней же ответы по каждой вакансии.
 *
 * Классы: 0 — старше 30 дней и не виденные 30 дней; 1 — без записи в `vacancy_pool`;
 * 2 — осиротевшие в подборках людей; 3 — прочие осиротевшие; 4 — остальные невиденные.
 *
 * Дорожки набора: 0 — ждут второго или третьего «нет»; 1–5 — неспрошенные классов 0–4;
 * 6 — повторы по давности срока. Иначе повторы старших классов не пускали бы младшие.
 */
export const HOUR_MS = 3_600_000;
export const DAY_MS = 24 * HOUR_MS;
/** Снятой вакансии следующий вопрос не нужен. */
export const NEVER_MS = 1e15;
const AGE_MS = 30 * DAY_MS;
/** Неспрошенные стоят раньше спрошенных, между собой — по давности. */
const UNASKED_SHIFT_MS = 1e13;
const BUILD_CHUNK = 100;
export const AWAITING_LANE = 0;
export const REPEAT_LANE = 6;
const LANES = [AWAITING_LANE, 1, 2, 3, 4, 5, REPEAT_LANE] as const;

const TABLE = `
CREATE TABLE IF NOT EXISTS site_page_check (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL,
  host TEXT NOT NULL,
  class INTEGER NOT NULL,
  lane INTEGER NOT NULL,
  due_ms INTEGER NOT NULL,
  asked_ms INTEGER NOT NULL DEFAULT 0,
  verdict TEXT NOT NULL DEFAULT '',
  reason TEXT,
  gone_ms INTEGER,
  noes INTEGER NOT NULL DEFAULT 0,
  held INTEGER NOT NULL DEFAULT 0,
  bare INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE INDEX IF NOT EXISTS site_page_check_due ON site_page_check (lane, due_ms);
CREATE INDEX IF NOT EXISTS site_page_check_circle ON site_page_check (class, verdict);
CREATE INDEX IF NOT EXISTS site_page_check_source ON site_page_check (source_id, asked_ms);
CREATE INDEX IF NOT EXISTS site_page_check_host ON site_page_check (host, verdict, asked_ms);
CREATE TABLE IF NOT EXISTS site_page_queue_state (
  one INTEGER PRIMARY KEY CHECK (one = 1),
  built_ms INTEGER NOT NULL,
  after_source TEXT NOT NULL,
  after_observed INTEGER NOT NULL,
  after_row INTEGER NOT NULL
) STRICT;
`;

const SLICE = `
SELECT rowid AS rowId, id, source_id AS sourceId, url,
       published_ms AS publishedMs, observed_ms AS observedMs,
       EXISTS (SELECT 1 FROM vacancy_pool p WHERE p.id = i.id) AS stored
  FROM vacancy_pool_index i INDEXED BY vacancy_pool_index_source
 WHERE expired = 0 AND (source_id, observed_ms, rowid) > (?, ?, ?)
   AND source_id < 'src-company-site.'
 ORDER BY source_id, observed_ms, rowid
 LIMIT ${BUILD_CHUNK}`;

const ADD = `
INSERT INTO site_page_check (id, source_id, host, class, lane, due_ms)
VALUES (?, ?, ?, ?, ?, ?)
ON CONFLICT (id) DO UPDATE SET class = excluded.class, lane = excluded.lane, due_ms = excluded.due_ms
 WHERE site_page_check.verdict = ''
   AND (site_page_check.class <> excluded.class OR site_page_check.due_ms <> excluded.due_ms)`;

/** Повтор открытой и той, что источник снова видит. */
export const SEEN_AGAIN_MS = 3 * DAY_MS;
/** Столько строк очереди такт просматривает в поиске живых ссылок. */
const SCAN_LIMIT = 5_000;
const TAKE_BATCH = 500;

/** Снятую или пропавшую, а в базе снова открытую вакансию спрашиваем заново. */
const REOPEN = `
UPDATE site_page_check SET verdict = '', reason = NULL, asked_ms = 0, gone_ms = NULL, noes = 0,
       held = 0, bare = 0, lane = class + 1, due_ms = ?
 WHERE id = ? AND due_ms >= ${NEVER_MS}`;

interface PoolRow {
  readonly rowId: number;
  readonly id: string;
  readonly sourceId: string;
  readonly url: string;
  readonly publishedMs: number;
  readonly observedMs: number;
  readonly stored: number;
}

export interface QueuedLink {
  readonly id: string;
  readonly sourceId: string;
  readonly url: string;
}

export const hostOf = (url: string): string => (URL.canParse(url) ? new URL(url).host : '');

export function prepareSitePageQueue(database: DatabaseSync): void {
  database.exec(SELECTION_LIVENESS_TABLE);
  database.exec(TABLE);
}

export function inTransaction<T>(database: DatabaseSync, write: () => T): T {
  database.exec('BEGIN IMMEDIATE');
  try {
    const result = write();
    database.exec('COMMIT');
    return result;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

function classOf(row: PoolRow, nowMs: number, orphan: boolean, selected: boolean): number {
  if (row.publishedMs < nowMs - AGE_MS && row.observedMs < nowMs - AGE_MS) return 0;
  if (row.stored === 0) return 1;
  if (!orphan) return 4;
  return selected ? 2 : 3;
}

interface BuildContext {
  readonly database: DatabaseSync;
  readonly nowMs: number;
  readonly orphan: (sourceId: string) => boolean;
  readonly selected: ReadonlySet<string>;
}

function addSlice(context: BuildContext, rows: readonly PoolRow[]): void {
  const { database, nowMs, orphan, selected } = context;
  const add = database.prepare(ADD);
  const reopen = database.prepare(REOPEN);
  inTransaction(database, () => {
    for (const row of rows) {
      const due = row.observedMs - UNASKED_SHIFT_MS;
      reopen.run(due, row.id);
      if (row.observedMs >= nowMs - DAY_MS) continue;
      const rank = classOf(row, nowMs, orphan(row.sourceId), selected.has(row.id));
      add.run(row.id, row.sourceId, hostOf(row.url), rank, rank + 1, due);
    }
  });
}

function buildContext(database: DatabaseSync, nowMs: number): BuildContext {
  const state = database.prepare('SELECT 1 FROM vacancy_source_state WHERE source_id = ?');
  const orphans = new Map<string, boolean>();
  const orphan = (sourceId: string): boolean => {
    const known = orphans.get(sourceId) ?? !state.get(sourceId);
    orphans.set(sourceId, known);
    return known;
  };
  const rows = database.prepare('SELECT vacancy_id AS id FROM selection_liveness').all();
  const selected = new Set((rows as { id: string }[]).map((row) => row.id));
  return { database, nowMs, orphan, selected };
}

type Cursor = [string, number, number];
const START: Cursor = ['src-company-site-', 0, 0];

interface QueueState {
  readonly builtMs: number;
  /** Место недостроенной сборки; пусто — сборка закончена. */
  readonly cursor?: Cursor;
}

function readState(database: DatabaseSync): QueueState {
  const row = database
    .prepare('SELECT built_ms, after_source, after_observed, after_row FROM site_page_queue_state')
    .get() as
    | { built_ms: number; after_source: string; after_observed: number; after_row: number }
    | undefined;
  if (!row) return { builtMs: 0 };
  return {
    builtMs: row.built_ms,
    ...(row.after_source
      ? { cursor: [row.after_source, row.after_observed, row.after_row] as Cursor }
      : {}),
  };
}

function writeState(database: DatabaseSync, builtMs: number, cursor?: Cursor): void {
  database
    .prepare('INSERT OR REPLACE INTO site_page_queue_state VALUES (1, ?, ?, ?, ?)')
    .run(builtMs, ...(cursor ?? (['', 0, 0] as Cursor)));
}

/** Пора собирать: сборка не закончена или прошли сутки. Перезапуск службы поводом не служит. */
export function sitePageBuildDue(database: DatabaseSync, nowMs: number): boolean {
  const state = readState(database);
  return state.cursor !== undefined || nowMs - state.builtMs >= DAY_MS;
}

/**
 * Собирает очередь порциями с места, записанного в базе; возвращает самый долгий шаг, на который
 * занят цикл. Хотя бы одна порция проходит за каждый вызов.
 */
export async function buildSitePageQueue(
  database: DatabaseSync,
  nowMs: number,
  stopped: () => boolean = () => false,
): Promise<{ readonly complete: boolean; readonly maxStepMs: number }> {
  const slice = database.prepare(SLICE);
  const context = buildContext(database, nowMs);
  const state = readState(database);
  let cursor = state.cursor ?? START;
  let maxStepMs = 0;
  do {
    const from = performance.now();
    const done = runAsStep('sitePageQueueBuild', () => {
      const rows = slice.all(...cursor) as unknown as PoolRow[];
      addSlice(context, rows);
      const last = rows.at(-1);
      if (last) cursor = [last.sourceId, last.observedMs, last.rowId];
      writeState(database, last ? state.builtMs : nowMs, last ? cursor : undefined);
      return !last;
    });
    maxStepMs = Math.max(maxStepMs, performance.now() - from);
    if (done) return { complete: true, maxStepMs: Math.round(maxStepMs) };
    await new Promise((resume) => setImmediate(resume));
  } while (!stopped());
  return { complete: false, maxStepMs: Math.round(maxStepMs) };
}

/**
 * Строка очереди перечитывается перед запросом: чтение или уборка могли её опередить. Снятая или
 * пропавшая остаётся в очереди без срока, виденная снова уходит на срок повтора.
 */
function stillDue(database: DatabaseSync, ids: readonly string[], nowMs: number): QueuedLink[] {
  const pool = database.prepare(
    `SELECT source_id AS sourceId, url, expired, observed_ms AS observedMs
       FROM vacancy_pool_index WHERE id = ?`,
  );
  const removed = database.prepare(
    `UPDATE site_page_check SET due_ms = ${NEVER_MS},
       verdict = CASE verdict WHEN '' THEN 'removed' ELSE verdict END WHERE id = ?`,
  );
  const later = database.prepare('UPDATE site_page_check SET due_ms = ? WHERE id = ?');
  return inTransaction(database, () =>
    ids.flatMap((id) => {
      const row = pool.get(id) as
        { sourceId: string; url: string; expired: number; observedMs: number } | undefined;
      if (!row || row.expired === 1) removed.run(id);
      else if (row.observedMs >= nowMs - DAY_MS) later.run(nowMs + SEEN_AGAIN_MS, id);
      else return [{ id, sourceId: row.sourceId, url: row.url }];
      return [];
    }),
  );
}

/**
 * Следующие ссылки по порядку дорожек; хосты на паузе пропускаются при наборе. Отсеянные строки
 * уходят из начала дорожки, поэтому она читается дальше, пока не наберутся живые.
 */
export async function takeDueLinks(
  database: DatabaseSync,
  nowMs: number,
  limit: number,
  pausedHosts: readonly string[],
): Promise<QueuedLink[]> {
  const due = database.prepare(
    `SELECT id FROM site_page_check INDEXED BY site_page_check_due
      WHERE lane = ? AND due_ms <= ? AND host NOT IN (SELECT value FROM json_each(?))
      ORDER BY due_ms LIMIT ? OFFSET ?`,
  );
  const paused = JSON.stringify(pausedHosts);
  let links: QueuedLink[] = [];
  let scanned = 0;
  for (const lane of LANES) {
    let taken = 0;
    while (links.length < limit && scanned < SCAN_LIMIT) {
      const want = Math.min(TAKE_BATCH, limit - links.length);
      // Взятые из этой дорожки стоят в её начале: их пропускает OFFSET.
      const rows = due.all(lane, nowMs, paused, want, taken) as { id: string }[];
      if (rows.length === 0) break;
      const ids = rows.map((row) => row.id);
      const live = stillDue(database, ids, nowMs);
      links = [...links, ...live];
      taken += live.length;
      scanned += rows.length;
      await new Promise((done) => setImmediate(done));
    }
  }
  return links;
}

/** Остаток круга по классам: `left` — ещё не спрошены. */
export function sitePageCircle(
  database: DatabaseSync,
): readonly { class: number; verdict: string; n: number }[] {
  return database
    .prepare(
      `SELECT class, CASE verdict WHEN '' THEN 'left' ELSE verdict END AS verdict, count(*) AS n
         FROM site_page_check INDEXED BY site_page_check_circle GROUP BY 1, 2`,
    )
    .all() as unknown as { class: number; verdict: string; n: number }[];
}
