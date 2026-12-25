import type { DatabaseSync } from 'node:sqlite';

/**
 * B911: очередь проверки закрытия LinkedIn. Дорожки: ждут второго 404, из подборок людей,
 * прочие неспрошенные (по давности), повторы. Виденные меньше суток в очередь не кладутся.
 * Всё порциями с уступкой цикла.
 */
export const DAY_MS = 24 * 3_600_000;
export const NEVER_MS = 1e15;
/** Неспрошенные стоят раньше спрошенных, между собой — по давности. */
const UNASKED_SHIFT_MS = 1e13;
export const AWAITING_LANE = 0;
export const REPEAT_LANE = 3;
const LANES = [AWAITING_LANE, 1, 2, REPEAT_LANE] as const;
const BUILD_CHUNK = 100;
const TAKE_BATCH = 100;
const SCAN_LIMIT = 5_000;

export const LINKEDIN_QUEUE_TABLE = `
CREATE TABLE IF NOT EXISTS linkedin_closure_check (
  id TEXT PRIMARY KEY,
  lane INTEGER NOT NULL,
  due_ms INTEGER NOT NULL,
  asked_ms INTEGER NOT NULL DEFAULT 0,
  verdict TEXT NOT NULL DEFAULT '',
  first_404_ms INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE INDEX IF NOT EXISTS linkedin_closure_check_due ON linkedin_closure_check (lane, due_ms);
CREATE INDEX IF NOT EXISTS linkedin_closure_check_asked ON linkedin_closure_check (asked_ms);
`;

const SLICE = `
SELECT rowid AS rowId, id, source_id AS sourceId, observed_ms AS observedMs
  FROM vacancy_pool_index INDEXED BY vacancy_pool_index_source
 WHERE expired = 0 AND (source_id, observed_ms, rowid) > (?, ?, ?)
   AND source_id < 'src-company-li.'
 ORDER BY source_id, observed_ms, rowid
 LIMIT ${BUILD_CHUNK}`;

/** Снятую кем угодно или пропавшую, а в базе снова открытую вакансию спрашиваем заново. */
const REOPEN = `
UPDATE linkedin_closure_check SET verdict = '', first_404_ms = 0, lane = ?, due_ms = ?
 WHERE id = ? AND due_ms >= ${NEVER_MS}`;

const ADD = `
INSERT INTO linkedin_closure_check (id, lane, due_ms) VALUES (?, ?, ?)
ON CONFLICT (id) DO UPDATE SET lane = excluded.lane, due_ms = excluded.due_ms
 WHERE linkedin_closure_check.verdict = ''`;

interface PoolRow {
  readonly rowId: number;
  readonly id: string;
  readonly sourceId: string;
  readonly observedMs: number;
}

export interface Due {
  readonly id: string;
  readonly url: string;
  readonly sourceId: string;
}

export interface QueueContext {
  readonly database: DatabaseSync;
  readonly enabled: (sourceId: string) => boolean;
  readonly stopped?: () => boolean;
}

function inTransaction(database: DatabaseSync, work: () => void): void {
  database.exec('BEGIN IMMEDIATE');
  try {
    work();
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

const yieldTurn = () => new Promise((done) => setImmediate(done));

function addSlice(
  database: DatabaseSync,
  rows: readonly PoolRow[],
  selected: ReadonlySet<string>,
  nowMs: number,
): void {
  const add = database.prepare(ADD);
  const reopen = database.prepare(REOPEN);
  inTransaction(database, () => {
    for (const { id, observedMs } of rows) {
      const lane = selected.has(id) ? 1 : 2;
      const due = observedMs - UNASKED_SHIFT_MS;
      reopen.run(lane, due, id);
      if (observedMs < nowMs - DAY_MS) add.run(id, lane, due);
    }
  });
}

/** Очередь собирается раз в сутки. */
export async function buildQueue(
  context: QueueContext,
  state: { builtMs: number },
  nowMs: number,
): Promise<void> {
  if (nowMs - state.builtMs < DAY_MS) return;
  const { database } = context;
  const rows = database.prepare('SELECT vacancy_id AS id FROM selection_liveness').all();
  const selected = new Set((rows as { id: string }[]).map((row) => row.id));
  const slice = database.prepare(SLICE);
  let cursor: [string, number, number] = ['src-company-li-', 0, 0];
  while (!context.stopped?.()) {
    const part = slice.all(...cursor) as unknown as PoolRow[];
    const last = part.at(-1);
    if (!last) {
      state.builtMs = nowMs;
      return;
    }
    addSlice(database, part, selected, nowMs);
    cursor = [last.sourceId, last.observedMs, last.rowId];
    await yieldTurn();
  }
}

/** Живые из порции дорожки; остальные отодвигаются, чтобы не стоять в начале. */
function sift(context: QueueContext, ids: readonly string[], nowMs: number): Due[] {
  const { database } = context;
  const pool = database.prepare(
    `SELECT url, source_id AS sourceId, observed_ms AS observedMs
       FROM vacancy_pool_index WHERE id = ? AND expired = 0`,
  );
  const later = database.prepare('UPDATE linkedin_closure_check SET due_ms = ? WHERE id = ?');
  const removed = database.prepare(
    `UPDATE linkedin_closure_check
        SET due_ms = ${NEVER_MS}, verdict = CASE verdict WHEN '' THEN 'removed' ELSE verdict END
      WHERE id = ?`,
  );
  const live: Due[] = [];
  inTransaction(database, () => {
    for (const id of ids) {
      const found = pool.get(id) as (Omit<Due, 'id'> & { observedMs: number }) | undefined;
      if (!found) removed.run(id);
      else if (found.observedMs >= nowMs - DAY_MS || !context.enabled(found.sourceId)) {
        later.run(nowMs + DAY_MS, id);
      } else live.push({ id, url: found.url, sourceId: found.sourceId });
    }
  });
  return live;
}

/** До `room` вакансий на такт; просмотрено не больше `SCAN_LIMIT` строк. */
export async function takeDue(context: QueueContext, room: number, nowMs: number): Promise<Due[]> {
  const due = context.database.prepare(
    `SELECT id FROM linkedin_closure_check WHERE lane = ? AND due_ms <= ?
      ORDER BY due_ms LIMIT ? OFFSET ?`,
  );
  let taken: Due[] = [];
  let scanned = 0;
  for (const lane of LANES) {
    let fromLane = 0;
    while (taken.length < room && scanned < SCAN_LIMIT && !context.stopped?.()) {
      const size = Math.min(TAKE_BATCH, SCAN_LIMIT - scanned);
      const ids = (due.all(lane, nowMs, size, fromLane) as { id: string }[]).map((row) => row.id);
      if (ids.length === 0) break;
      scanned += ids.length;
      const live = sift(context, ids, nowMs).slice(0, room - taken.length);
      taken = [...taken, ...live];
      fromLane += live.length;
      await yieldTurn();
    }
  }
  return taken;
}
