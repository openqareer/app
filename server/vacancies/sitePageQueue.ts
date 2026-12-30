import type { DatabaseSync } from 'node:sqlite';
import { walPressureHigh } from '../maintenance/walPressure';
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
 *
 * `site_page_queued` — присланные сюда выборкой, сверкой подборок и дочитыванием: у них уже есть
 * «нет», поэтому их спрашивают и тогда, когда список всё ещё показывает вакансию.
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
CREATE TABLE IF NOT EXISTS site_page_queued (id TEXT PRIMARY KEY) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS site_page_build (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  built_ms INTEGER NOT NULL DEFAULT 0,
  started_ms INTEGER NOT NULL DEFAULT 0,
  source_id TEXT,
  observed_ms INTEGER NOT NULL DEFAULT 0,
  row_id INTEGER NOT NULL DEFAULT 0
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
   AND (site_page_check.class <> excluded.class OR site_page_check.due_ms <> excluded.due_ms)
   AND NOT EXISTS (SELECT 1 FROM site_page_queued q WHERE q.id = site_page_check.id)`;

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
  readonly startedMs: number;
  readonly orphan: (sourceId: string) => boolean;
  readonly selected: ReadonlySet<string>;
}

type Cursor = readonly [sourceId: string, observedMs: number, rowId: number];

const BUILD_START: Cursor = ['src-company-site-', 0, 0];
/** Порции без изменений отмечают место не каждый раз: повтор двадцати из них дешевле записи. */
const SAVE_EVERY = 20;
/** Пауза после записи: иначе чужой писатель не успевает взять замок между порциями. */
const AFTER_WRITE_MS = 100;

interface BuildState {
  readonly builtMs: number;
  readonly startedMs: number;
  readonly cursor: Cursor | null;
}

function buildState(database: DatabaseSync): BuildState {
  const row = database
    .prepare('SELECT built_ms, started_ms, source_id, observed_ms, row_id FROM site_page_build')
    .get() as
    | {
        built_ms: number;
        started_ms: number;
        source_id: string | null;
        observed_ms: number;
        row_id: number;
      }
    | undefined;
  return {
    builtMs: row?.built_ms ?? 0,
    startedMs: row?.started_ms ?? 0,
    cursor: row?.source_id ? [row.source_id, row.observed_ms, row.row_id] : null,
  };
}

function saveBuild(database: DatabaseSync, state: BuildState): void {
  const [sourceId, observedMs, rowId] = state.cursor ?? [null, 0, 0];
  database
    .prepare(
      `INSERT OR REPLACE INTO site_page_build (id, built_ms, started_ms, source_id, observed_ms, row_id)
       VALUES (1, ?, ?, ?, ?, ?)`,
    )
    .run(state.builtMs, state.startedMs, sourceId, observedMs, rowId);
}

/** Собрана меньше суток назад: в том числе до перезапуска службы. */
export function sitePageQueueIsFresh(database: DatabaseSync, nowMs: number): boolean {
  return nowMs - buildState(database).builtMs < DAY_MS;
}

interface Change {
  readonly row: PoolRow;
  readonly due: number;
  readonly reopen: boolean;
  /** Класс новой или неспрошенной строки; `null` — вставлять и менять нечего. */
  readonly rank: number | null;
}

/** Только строки, которые такт действительно меняет: прочие не пишутся. */
function changesOf(context: BuildContext, rows: readonly PoolRow[]): Change[] {
  const { database, nowMs, orphan, selected } = context;
  const known = new Map(
    (
      database
        .prepare(
          `SELECT id, class, due_ms AS due, verdict FROM site_page_check
            WHERE id IN (SELECT value FROM json_each(?))`,
        )
        .all(JSON.stringify(rows.map((row) => row.id))) as unknown as {
        id: string;
        class: number;
        due: number;
        verdict: string;
      }[]
    ).map((row) => [row.id, row]),
  );
  return rows.flatMap((row) => {
    const due = row.observedMs - UNASKED_SHIFT_MS;
    const have = known.get(row.id);
    const reopen = have !== undefined && have.due >= NEVER_MS;
    const unseen = row.observedMs < nowMs - DAY_MS;
    const rank = unseen ? classOf(row, nowMs, orphan(row.sourceId), selected.has(row.id)) : null;
    const stale =
      rank !== null &&
      (!have || reopen || (have.verdict === '' && (have.class !== rank || have.due !== due)));
    return reopen || stale ? [{ row, due, reopen, rank: stale ? rank : null }] : [];
  });
}

/** Пишет изменения порции и место, на котором встал обход; возвращает число записанных строк. */
function writeSlice(
  database: DatabaseSync,
  changes: readonly Change[],
  state: BuildState,
): number {
  const add = database.prepare(ADD);
  const reopen = database.prepare(REOPEN);
  return inTransaction(database, () => {
    let written = 0;
    for (const { row, due, rank, ...change } of changes) {
      if (change.reopen) written += Number(reopen.run(due, row.id).changes);
      if (rank === null) continue;
      written += Number(
        add.run(row.id, row.sourceId, hostOf(row.url), rank, rank + 1, due).changes,
      );
    }
    saveBuild(database, state);
    return written;
  });
}

function buildContext(database: DatabaseSync, nowMs: number, state: BuildState): BuildContext {
  const known = database.prepare('SELECT 1 FROM vacancy_source_state WHERE source_id = ?');
  const orphans = new Map<string, boolean>();
  const orphan = (sourceId: string): boolean => {
    const found = orphans.get(sourceId) ?? !known.get(sourceId);
    orphans.set(sourceId, found);
    return found;
  };
  const rows = database.prepare('SELECT vacancy_id AS id FROM selection_liveness').all();
  const selected = new Set((rows as { id: string }[]).map((row) => row.id));
  // Прерванная в эти сутки сборка продолжается с места, старая начинается заново.
  const resumed = state.cursor !== null && nowMs - state.startedMs < DAY_MS;
  return { database, nowMs, orphan, selected, startedMs: resumed ? state.startedMs : nowMs };
}

export interface SitePageBuild {
  readonly complete: boolean;
  /** Самый долгий шаг, на который занят цикл, и самая долгая запись из них. */
  readonly maxStepMs: number;
  readonly maxCommitMs: number;
  readonly written: number;
}

/** Собирает очередь порциями и помнит место в базе. */
export async function buildSitePageQueue(
  database: DatabaseSync,
  nowMs: number,
  stopped: () => boolean = () => false,
): Promise<SitePageBuild> {
  const slice = database.prepare(SLICE);
  const before = buildState(database);
  const context = buildContext(database, nowMs, before);
  let cursor = context.startedMs === nowMs ? BUILD_START : (before.cursor ?? BUILD_START);
  const at = (): BuildState => ({
    builtMs: before.builtMs,
    startedMs: context.startedMs,
    cursor,
  });
  const totals = { maxStepMs: 0, maxCommitMs: 0, written: 0 };
  const report = (complete: boolean): SitePageBuild => ({
    complete,
    maxStepMs: Math.round(totals.maxStepMs),
    maxCommitMs: Math.round(totals.maxCommitMs),
    written: totals.written,
  });
  // При большом WAL сборка встаёт: место записано, следующий такт продолжит.
  for (let step = 1; !stopped() && !walPressureHigh(); step += 1) {
    const from = performance.now();
    const rows = slice.all(...cursor) as unknown as PoolRow[];
    const last = rows.at(-1);
    if (!last) {
      saveBuild(database, { builtMs: nowMs, startedMs: context.startedMs, cursor: null });
      return report(true);
    }
    cursor = [last.sourceId, last.observedMs, last.rowId];
    const changes = changesOf(context, rows);
    if (changes.length > 0 || step % SAVE_EVERY === 0) {
      const writeFrom = performance.now();
      totals.written += writeSlice(database, changes, at());
      totals.maxCommitMs = Math.max(totals.maxCommitMs, performance.now() - writeFrom);
    }
    totals.maxStepMs = Math.max(totals.maxStepMs, performance.now() - from);
    await new Promise((done) => {
      if (changes.length > 0) setTimeout(done, AFTER_WRITE_MS);
      else setImmediate(done);
    });
  }
  saveBuild(database, at());
  return report(false);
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
  const queued = database.prepare('SELECT 1 FROM site_page_queued WHERE id = ?');
  return inTransaction(database, () =>
    ids.flatMap((id) => {
      const row = pool.get(id) as
        { sourceId: string; url: string; expired: number; observedMs: number } | undefined;
      if (!row || row.expired === 1) removed.run(id);
      else if (row.observedMs >= nowMs - DAY_MS && !queued.get(id))
        later.run(nowMs + SEEN_AGAIN_MS, id);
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

/** Ответ 403 и обрыв обхода свой суточный срок держат; уже ждущая второго «нет» идёт своим. */
const QUEUE = `
INSERT INTO site_page_check (id, source_id, host, class, lane, due_ms)
VALUES (?, ?, ?, 4, ${AWAITING_LANE}, ?)
ON CONFLICT (id) DO UPDATE SET verdict = '', reason = NULL, gone_ms = NULL, noes = 0, held = 0,
       bare = 0, lane = excluded.lane,
       due_ms = CASE site_page_check.lane WHEN excluded.lane
                THEN min(site_page_check.due_ms, excluded.due_ms) ELSE excluded.due_ms END
 WHERE (site_page_check.noes = 0 AND site_page_check.verdict <> 'unknown')
    OR site_page_check.due_ms >= ${NEVER_MS}`;

/**
 * «Нет» не от обхода сайта компании не снимает вакансию: она встаёт к обходу первой очередью,
 * и снимают его два ответа.
 */
export function queueSitePageCheck(database: DatabaseSync, id: string, nowMs: number): void {
  prepareSitePageQueue(database);
  const row = database
    .prepare(
      `SELECT source_id AS sourceId, url FROM vacancy_pool_index WHERE id = ? AND expired = 0`,
    )
    .get(id) as { sourceId: string; url: string } | undefined;
  if (!row) return;
  inTransaction(database, () => {
    database.prepare(QUEUE).run(id, row.sourceId, hostOf(row.url), nowMs);
    database.prepare('INSERT OR IGNORE INTO site_page_queued (id) VALUES (?)').run(id);
  });
}
