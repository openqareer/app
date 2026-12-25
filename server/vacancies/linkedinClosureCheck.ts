import type { DatabaseSync } from 'node:sqlite';
import { logGoneEvidence } from './goneEvidence';
import type { LinkedinGoneEvidence, LinkedinLivenessProbe } from './linkedinGuestLiveness';
import {
  AWAITING_LANE,
  buildQueue,
  DAY_MS,
  LINKEDIN_QUEUE_TABLE,
  NEVER_MS,
  REPEAT_LANE,
  takeDue,
  type Due,
} from './linkedinClosureQueue';
import { SELECTION_LIVENESS_TABLE, type LivenessVerdict } from './selectionLiveness';

/**
 * B911: вакансии страниц компаний LinkedIn общая проверка ссылок не видит (закрытая отвечает 200).
 * Здесь спрашиваются выпавшие из списка компании, и только когда бюджет спокоен: за час не было 429
 * и интервал не выше базового вдвое. Снимает знак «закрыта» или два ответа 404
 * с промежутком не меньше суток; отказ площадки останавливает проверку.
 */
export const LINKEDIN_CHECKS_PER_DAY = 200;
const PER_TICK = 10;
const REFUSED_PAUSE_MS = 30 * 60_000;
const OPEN_AGAIN_MS = 7 * DAY_MS;

export interface LinkedinClosureDeps {
  readonly database: DatabaseSync;
  readonly probe: LinkedinLivenessProbe;
  /** Общая защита страниц (B878): «открыта» запоминается, «снята» без живого источника не берётся. */
  readonly weigh: (sourceId: string, id: string, verdict: LivenessVerdict) => LivenessVerdict;
  readonly enabled: (sourceId: string) => boolean;
  readonly readAt: (sourceId: string) => number;
  readonly calm: () => boolean;
  readonly retire: (link: { id: string; url: string }, nowMs: number) => void;
  readonly markSeen: (ids: readonly string[], nowMs: number) => void;
  readonly stopped?: () => boolean;
  readonly now?: () => number;
  /** Живёт у вызывающего: когда собрана очередь и до какого часа стоим после отказа. */
  readonly state: { builtMs: number; pausedUntil: number };
}

export interface LinkedinClosureReport {
  readonly asked: number;
  readonly open: number;
  /** Открытые без записи в `vacancy_pool`: список возврата, индекс не освежается. */
  readonly openMissing: number;
  readonly gone: number;
  /** Первый 404: ждут второго. */
  readonly goneOnce: number;
  readonly unknown: number;
  readonly refused: boolean;
  readonly askedDay: number;
  readonly left: number;
}

/** 0 выключает проверку; поднять выше предела по умолчанию нельзя. */
export function linkedinChecksPerDay(env: NodeJS.ProcessEnv = process.env): number {
  const value = Number(env.OPENQAREER_LINKEDIN_CHECK_PER_DAY ?? LINKEDIN_CHECKS_PER_DAY);
  return Number.isInteger(value) && value >= 0 ? Math.min(value, LINKEDIN_CHECKS_PER_DAY) : 0;
}

type Outcome = 'open' | 'open_missing' | 'gone' | 'gone_once' | 'unknown';

const NEXT: Record<Outcome, { lane: number; waitMs: number }> = {
  open: { lane: REPEAT_LANE, waitMs: OPEN_AGAIN_MS },
  open_missing: { lane: REPEAT_LANE, waitMs: OPEN_AGAIN_MS },
  gone: { lane: REPEAT_LANE, waitMs: NEVER_MS },
  gone_once: { lane: AWAITING_LANE, waitMs: DAY_MS },
  unknown: { lane: REPEAT_LANE, waitMs: DAY_MS },
};

/** 404 LinkedIn может отдавать и при ограничении: нужен второй не раньше чем через сутки. */
function confirmed404(database: DatabaseSync, id: string, nowMs: number): boolean {
  const row = database
    .prepare('SELECT first_404_ms AS firstMs FROM linkedin_closure_check WHERE id = ?')
    .get(id) as { firstMs: number };
  if (row.firstMs > 0) return nowMs - row.firstMs >= DAY_MS;
  database
    .prepare('UPDATE linkedin_closure_check SET first_404_ms = ? WHERE id = ?')
    .run(nowMs, id);
  return false;
}

function settleOpen(database: DatabaseSync, id: string): Outcome {
  database.prepare('UPDATE linkedin_closure_check SET first_404_ms = 0 WHERE id = ?').run(id);
  const stored = database.prepare('SELECT 1 FROM vacancy_pool WHERE id = ?').get(id);
  return stored ? 'open' : 'open_missing';
}

/** Спрашивает одну страницу; `undefined` — площадка отказала, проверка встаёт на паузу. */
async function ask(deps: LinkedinClosureDeps, link: Due, now: () => number) {
  let evidence: LinkedinGoneEvidence | undefined;
  const answer = await deps.probe(link.url, (found) => {
    evidence = found;
  });
  if (answer === 'refused' || answer === 'blocked') {
    deps.state.pausedUntil = now() + REFUSED_PAUSE_MS;
    return undefined;
  }
  const verdict = deps.weigh(link.sourceId, link.id, answer);
  if (answer === 'open') return settleOpen(deps.database, link.id);
  if (answer !== 'gone') return 'unknown';
  if (evidence !== 'closed_marker' && !confirmed404(deps.database, link.id, now())) {
    return 'gone_once';
  }
  if (verdict !== 'gone') return 'unknown';
  deps.retire(link, now());
  const reason = `linkedin_closure_check:${evidence}`;
  logGoneEvidence('dead_card', { ...link, verdict, reason });
  return 'gone';
}

async function askAll(deps: LinkedinClosureDeps, links: readonly Due[], now: () => number) {
  const mark = deps.database.prepare(
    `UPDATE linkedin_closure_check SET asked_ms = ?, verdict = ?, lane = ?, due_ms = ? WHERE id = ?`,
  );
  const tally = { open: 0, open_missing: 0, gone: 0, gone_once: 0, unknown: 0 };
  let opened: readonly string[] = [];
  for (const link of links) {
    if (deps.stopped?.()) break;
    const outcome = await ask(deps, link, now);
    if (!outcome) return { tally, opened, refused: true };
    const next = NEXT[outcome];
    mark.run(now(), outcome, next.lane, now() + next.waitMs, link.id);
    tally[outcome] += 1;
    if (outcome === 'open') opened = [...opened, link.id];
  }
  return { tally, opened, refused: false };
}

export async function runLinkedinClosureCheck(
  deps: LinkedinClosureDeps,
  perDay: number = linkedinChecksPerDay(),
): Promise<LinkedinClosureReport | undefined> {
  const now = deps.now ?? Date.now;
  if (perDay <= 0 || now() < deps.state.pausedUntil || !deps.calm()) return undefined;
  const { database } = deps;
  database.exec(SELECTION_LIVENESS_TABLE);
  database.exec(LINKEDIN_QUEUE_TABLE);
  await buildQueue(deps, deps.state, now());
  const count = (sql: string, ...args: number[]) =>
    (database.prepare(sql).get(...args) as { n: number }).n;
  const askedSince = 'SELECT count(*) AS n FROM linkedin_closure_check WHERE asked_ms > ?';
  const room = Math.min(PER_TICK, perDay - count(askedSince, now() - DAY_MS));
  const links = room > 0 ? await takeDue(deps, room, now()) : [];
  const { tally, opened, refused } = await askAll(deps, links, now);
  if (opened.length > 0) deps.markSeen(opened, now());
  return {
    asked: Object.values(tally).reduce((sum, value) => sum + value, 0),
    open: tally.open,
    openMissing: tally.open_missing,
    gone: tally.gone,
    goneOnce: tally.gone_once,
    unknown: tally.unknown,
    refused,
    askedDay: count(askedSince, now() - DAY_MS),
    left: count(`SELECT count(*) AS n FROM linkedin_closure_check WHERE lane < ${REPEAT_LANE}`),
  };
}
