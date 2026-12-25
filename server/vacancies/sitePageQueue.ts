import type { DatabaseSync } from 'node:sqlite';
import { SELECTION_LIVENESS_TABLE } from './selectionLiveness';

/**
 * B911: очередь обхода страниц сайтов компаний. Отбор по всей базе держал главный поток 11–19 с,
 * поэтому очередь раз в сутки собирается порциями по индексу источников с уступкой цикла, а такт
 * берёт из неё готовое. В ней же ответы по каждой вакансии.
 *
 * Классы: 0 — старше 30 дней и не виденные 30 дней; 1 — осиротевшие в подборках людей;
 * 2 — прочие осиротевшие; 3 — остальные невиденные.
 *
 * Дорожки набора: 0 — ждут второго или третьего «нет»; 1–4 — неспрошенные классов 0–3;
 * 5 — повторы по давности срока. Иначе повторы старших классов не пускали бы младшие.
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
export const REPEAT_LANE = 5;
const LANES = [AWAITING_LANE, 1, 2, 3, 4, REPEAT_LANE] as const;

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
`;

const SLICE = `
SELECT rowid AS rowId, id, source_id AS sourceId, url,
       published_ms AS publishedMs, observed_ms AS observedMs
  FROM vacancy_pool_index INDEXED BY vacancy_pool_index_source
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

/** Снятую, а в базе снова открытую вакансию спрашиваем заново. */
const REOPEN = `
UPDATE site_page_check SET verdict = '', reason = NULL, asked_ms = 0, gone_ms = NULL, noes = 0,
       held = 0, bare = 0, lane = class + 1, due_ms = ?
 WHERE id = ? AND verdict = 'gone'`;

interface PoolRow {
  readonly rowId: number;
  readonly id: string;
  readonly sourceId: string;
  readonly url: string;
  readonly publishedMs: number;
  readonly observedMs: number;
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
  if (!orphan) return 3;
  return selected ? 1 : 2;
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

/** Собирает очередь порциями; возвращает самый долгий шаг, на который занят цикл. */
export async function buildSitePageQueue(
  database: DatabaseSync,
  nowMs: number,
  stopped: () => boolean = () => false,
): Promise<{ readonly complete: boolean; readonly maxStepMs: number }> {
  const slice = database.prepare(SLICE);
  const context = buildContext(database, nowMs);
  let cursor: [string, number, number] = ['src-company-site-', 0, 0];
  let maxStepMs = 0;
  while (!stopped()) {
    const from = performance.now();
    const rows = slice.all(...cursor) as unknown as PoolRow[];
    addSlice(context, rows);
    maxStepMs = Math.max(maxStepMs, performance.now() - from);
    const last = rows.at(-1);
    if (!last) return { complete: true, maxStepMs: Math.round(maxStepMs) };
    cursor = [last.sourceId, last.observedMs, last.rowId];
    await new Promise((done) => setImmediate(done));
  }
  return { complete: false, maxStepMs: Math.round(maxStepMs) };
}

/** Строка очереди перечитывается перед запросом: чтение или уборка могли её опередить. */
function stillDue(database: DatabaseSync, ids: readonly string[], nowMs: number): QueuedLink[] {
  const pool = database.prepare(
    `SELECT source_id AS sourceId, url FROM vacancy_pool_index
      WHERE id = ? AND expired = 0 AND observed_ms < ?`,
  );
  const forget = database.prepare(`DELETE FROM site_page_check WHERE id = ? AND verdict = ''`);
  const later = database.prepare('UPDATE site_page_check SET due_ms = ? WHERE id = ?');
  return ids.flatMap((id) => {
    const row = pool.get(id, nowMs - DAY_MS) as { sourceId: string; url: string } | undefined;
    if (row) return [{ id, sourceId: row.sourceId, url: row.url }];
    if (forget.run(id).changes === 0) later.run(nowMs + DAY_MS, id);
    return [];
  });
}

/** Следующие ссылки по порядку дорожек; хосты на паузе пропускаются при наборе. */
export function takeDueLinks(
  database: DatabaseSync,
  nowMs: number,
  limit: number,
  pausedHosts: readonly string[],
): QueuedLink[] {
  const due = database.prepare(
    `SELECT id FROM site_page_check INDEXED BY site_page_check_due
      WHERE lane = ? AND due_ms <= ? AND host NOT IN (SELECT value FROM json_each(?))
      ORDER BY due_ms LIMIT ?`,
  );
  let links: QueuedLink[] = [];
  for (const lane of LANES) {
    if (links.length >= limit) break;
    const ids = due
      .all(lane, nowMs, JSON.stringify(pausedHosts), limit - links.length)
      .map((row) => (row as { id: string }).id);
    links = [...links, ...stillDue(database, ids, nowMs)];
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
