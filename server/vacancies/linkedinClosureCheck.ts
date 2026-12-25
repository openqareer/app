import type { DatabaseSync } from 'node:sqlite';
import { logGoneEvidence } from './goneEvidence';
import type { LinkedinLivenessProbe } from './linkedinGuestLiveness';
import { SELECTION_LIVENESS_TABLE } from './selectionLiveness';

/**
 * B911: вакансии страниц компаний LinkedIn общая проверка ссылок не видит (закрытая отвечает 200).
 * Здесь они спрашиваются на простое гостевого бюджета: сначала из подборок людей, затем дольше всех
 * не виденные. Снимает только знак «закрыта» или 404; отказ площадки останавливает проверку.
 */
export const LINKEDIN_CHECKS_PER_DAY = 5_400; // 25 % суток при одном запросе в 4 с
const PER_TICK = 10;
const REFUSED_PAUSE_MS = 30 * 60_000;
const DAY_MS = 24 * 3_600_000;
const OPEN_AGAIN_MS = 7 * DAY_MS;
const NEVER_MS = 1e15;
/** Неспрошенные стоят раньше спрошенных, между собой — по давности. */
const UNASKED_SHIFT_MS = 1e13;
const BUILD_CHUNK = 100;
const LANES = [0, 1, 2] as const; // из подборок, прочие неспрошенные, повторы
const REPEAT_LANE = 2;

const TABLE = `
CREATE TABLE IF NOT EXISTS linkedin_closure_check (
  id TEXT PRIMARY KEY,
  lane INTEGER NOT NULL,
  due_ms INTEGER NOT NULL,
  asked_ms INTEGER NOT NULL DEFAULT 0,
  verdict TEXT NOT NULL DEFAULT ''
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

interface PoolRow {
  readonly rowId: number;
  readonly id: string;
  readonly sourceId: string;
  readonly observedMs: number;
}

export interface LinkedinClosureDeps {
  readonly database: DatabaseSync;
  readonly probe: LinkedinLivenessProbe;
  readonly retire: (link: { id: string; url: string }, nowMs: number) => void;
  readonly stopped?: () => boolean;
  readonly now?: () => number;
  /** Живёт у вызывающего: когда собрана очередь и до какого часа стоим после отказа. */
  readonly state: { builtMs: number; pausedUntil: number };
}

export interface LinkedinClosureReport {
  readonly asked: number;
  readonly open: number;
  readonly gone: number;
  readonly unknown: number;
  readonly refused: boolean;
  readonly askedDay: number;
  readonly left: number;
}

/** 0 выключает проверку; больше четверти суток не берётся. */
export function linkedinChecksPerDay(env: NodeJS.ProcessEnv = process.env): number {
  const value = Number(env.OPENQAREER_LINKEDIN_CHECK_PER_DAY ?? LINKEDIN_CHECKS_PER_DAY);
  return Number.isInteger(value) && value >= 0 ? Math.min(value, LINKEDIN_CHECKS_PER_DAY) : 0;
}

function addSlice(database: DatabaseSync, rows: readonly PoolRow[], selected: Set<string>): void {
  const add = database.prepare(
    `INSERT INTO linkedin_closure_check (id, lane, due_ms) VALUES (?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET lane = excluded.lane, due_ms = excluded.due_ms
      WHERE linkedin_closure_check.verdict = ''`,
  );
  database.exec('BEGIN IMMEDIATE');
  try {
    for (const { id, observedMs } of rows) {
      add.run(id, selected.has(id) ? 0 : 1, observedMs - UNASKED_SHIFT_MS);
    }
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

/** Очередь собирается раз в сутки порциями с уступкой цикла. */
async function buildQueue(deps: LinkedinClosureDeps, nowMs: number): Promise<void> {
  if (nowMs - deps.state.builtMs < DAY_MS) return;
  const { database } = deps;
  const rows = database.prepare('SELECT vacancy_id AS id FROM selection_liveness').all();
  const selected = new Set((rows as { id: string }[]).map((row) => row.id));
  const slice = database.prepare(SLICE);
  let cursor: [string, number, number] = ['src-company-li-', 0, 0];
  while (!deps.stopped?.()) {
    const part = slice.all(...cursor) as unknown as PoolRow[];
    const last = part.at(-1);
    if (!last) {
      deps.state.builtMs = nowMs;
      return;
    }
    addSlice(database, part, selected);
    cursor = [last.sourceId, last.observedMs, last.rowId];
    await new Promise((done) => setImmediate(done));
  }
}

/** Следующая вакансия: не виденная сутки и открытая в базе. */
function next(database: DatabaseSync, nowMs: number): { id: string; url: string } | undefined {
  const due = database.prepare(
    `SELECT id FROM linkedin_closure_check WHERE lane = ? AND due_ms <= ? ORDER BY due_ms LIMIT 1`,
  );
  const pool = database.prepare(
    `SELECT url FROM vacancy_pool_index WHERE id = ? AND expired = 0 AND observed_ms < ?`,
  );
  const later = database.prepare('UPDATE linkedin_closure_check SET due_ms = ? WHERE id = ?');
  for (const lane of LANES) {
    for (let row = due.get(lane, nowMs); row; row = due.get(lane, nowMs)) {
      const { id } = row as { id: string };
      const found = pool.get(id, nowMs - DAY_MS) as { url: string } | undefined;
      if (found) return { id, url: found.url };
      later.run(nowMs + DAY_MS, id);
    }
  }
  return undefined;
}

export async function runLinkedinClosureCheck(
  deps: LinkedinClosureDeps,
  perDay: number = linkedinChecksPerDay(),
): Promise<LinkedinClosureReport | undefined> {
  const now = deps.now ?? Date.now;
  if (perDay <= 0 || now() < deps.state.pausedUntil) return undefined;
  const { database } = deps;
  database.exec(SELECTION_LIVENESS_TABLE);
  database.exec(TABLE);
  await buildQueue(deps, now());
  const count = (sql: string, ...args: number[]) =>
    (database.prepare(sql).get(...args) as { n: number }).n;
  const askedSince = 'SELECT count(*) AS n FROM linkedin_closure_check WHERE asked_ms > ?';
  const mark = database.prepare(
    `UPDATE linkedin_closure_check SET asked_ms = ?, verdict = ?, lane = ?, due_ms = ? WHERE id = ?`,
  );
  const tally = { open: 0, gone: 0, unknown: 0 };
  let refused = false;
  let room = Math.min(PER_TICK, perDay - count(askedSince, now() - DAY_MS));
  while (room > 0 && !refused && !deps.stopped?.()) {
    const link = next(database, now());
    if (!link) break;
    const verdict = await deps.probe(link.url);
    if (verdict === 'refused' || verdict === 'blocked') {
      deps.state.pausedUntil = now() + REFUSED_PAUSE_MS;
      refused = true;
      continue;
    }
    if (verdict === 'gone') {
      deps.retire(link, now());
      logGoneEvidence('dead_card', { ...link, verdict, reason: 'linkedin_closure_check' });
    }
    const wait = verdict === 'gone' ? NEVER_MS : verdict === 'open' ? OPEN_AGAIN_MS : DAY_MS;
    mark.run(now(), verdict, REPEAT_LANE, now() + wait, link.id);
    tally[verdict] += 1;
    room -= 1;
  }
  return {
    asked: tally.open + tally.gone + tally.unknown,
    ...tally,
    refused,
    askedDay: count(askedSince, now() - DAY_MS),
    left: count(`SELECT count(*) AS n FROM linkedin_closure_check WHERE lane < ${REPEAT_LANE}`),
  };
}
