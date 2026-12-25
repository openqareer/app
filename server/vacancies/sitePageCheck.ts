import type { DatabaseSync } from 'node:sqlite';
import { mapWithConcurrency } from './boundedConcurrency';
import { logGoneEvidence } from './goneEvidence';
import type { HostPace } from './hostPace';
import { isPublicHttpUrl, judgeLinkOutcome, type LinkProbe } from './linkLivenessProbe';
import { pageRemovalEnabled, strictClosureProbe } from './pageConfirmedRemoval';
import type { RobotsPolicyLoader } from './robotsPolicyLoader';
import { SELECTION_LIVENESS_TABLE } from './selectionLiveness';
import type { VacancyLink } from './vacancyPoolStore';

/**
 * B911: вакансии сайтов компаний снимает только их страница. Здесь обход доходит до всех таких
 * записей, в том числе источников вне реестра, и идёт в порядке правила: старше 30 дней и давно
 * невиденные, затем осиротевшие старше 30 дней, затем видимые людям, затем остальные.
 */
export const SITE_CHECKS_PER_TICK = 300;
const SITE_CHECKS_MAX = 1_000;
const PER_HOST_PER_TICK = 150;
const HOSTS_AT_ONCE = 16;
const TICK_BUDGET_MS = 14 * 60_000;
const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const AGE_MS = 30 * DAY_MS;
const OPEN_AGAIN_MS = 3 * DAY_MS;
/** Снятие по источнику останавливается, когда «закрыты» почти все его ответы за сутки. */
const MASS_GONE_MIN = 10;
const MASS_GONE_SHARE = 0.9;

const TABLE = `
CREATE TABLE IF NOT EXISTS site_page_check (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL,
  asked_ms INTEGER NOT NULL,
  verdict TEXT NOT NULL,
  gone_ms INTEGER
) STRICT;
CREATE INDEX IF NOT EXISTS site_page_check_source ON site_page_check (source_id, asked_ms);
`;

/** 0 выключает обход; число — сколько ссылок берётся за такт. */
export function siteChecksPerTick(env: NodeJS.ProcessEnv = process.env): number {
  const value = Number(env.OPENQAREER_PAGE_CHECK_PER_TICK ?? SITE_CHECKS_PER_TICK);
  return Number.isInteger(value) && value >= 0 ? Math.min(value, SITE_CHECKS_MAX) : 0;
}

const RANKED = `
WITH site AS (
  SELECT i.id, i.source_id, i.url, i.observed_ms, c.verdict, c.asked_ms,
         CASE
           WHEN i.published_ms < :old AND i.observed_ms < :old THEN 0
           WHEN i.published_ms < :old AND NOT EXISTS
             (SELECT 1 FROM vacancy_source_state s WHERE s.source_id = i.source_id) THEN 1
           WHEN EXISTS (SELECT 1 FROM selection_liveness v WHERE v.vacancy_id = i.id) THEN 2
           ELSE 3
         END AS class
    FROM vacancy_pool_index i INDEXED BY vacancy_pool_index_source
    LEFT JOIN site_page_check c ON c.id = i.id
   WHERE i.expired = 0 AND i.source_id >= 'src-company-site-' AND i.source_id < 'src-company-site.'
     AND i.observed_ms < :unseen
)`;

const DUE = `${RANKED}
SELECT id, source_id AS sourceId, url FROM site
 WHERE verdict IS NULL
    OR asked_ms <= :now - CASE verdict
         WHEN 'open' THEN ${OPEN_AGAIN_MS} WHEN 'gone_once' THEN ${HOUR_MS} ELSE ${DAY_MS} END
 ORDER BY class, verdict IS NOT NULL, observed_ms
 LIMIT :limit`;

const LEFT = `${RANKED}
SELECT class, coalesce(verdict, 'left') AS verdict, count(*) AS n FROM site GROUP BY 1, 2`;

interface Candidate extends VacancyLink {
  readonly sourceId: string;
}

type Verdict = 'open' | 'gone' | 'unknown';

export interface SitePageCheckDeps {
  readonly database: DatabaseSync;
  readonly probe: LinkProbe;
  readonly pace?: HostPace;
  readonly robots?: RobotsPolicyLoader;
  readonly markSeen: (ids: readonly string[], nowMs: number) => void;
  readonly retire: (links: readonly VacancyLink[], nowMs: number) => void;
  readonly stopped?: () => boolean;
  readonly now?: () => number;
}

export interface SitePageCheckReport {
  readonly asked: number;
  readonly open: number;
  readonly gone: number;
  readonly goneOnce: number;
  readonly unknown: number;
  readonly heldSources: readonly string[];
  readonly refusals: number;
  readonly pausedHosts: number;
  /** По классам правила: `left` — ещё не спрошены. */
  readonly circle: readonly { class: number; verdict: string; n: number }[];
  readonly readMs: number;
  readonly writeMs: number;
  readonly rssMb: number;
}

const hostOf = (url: string): string => (URL.canParse(url) ? new URL(url).host : '');

/** Очередь такта по хостам: не больше доли одного хоста и не больше числа за такт. */
function byHost(candidates: readonly Candidate[], limit: number): Candidate[][] {
  const hosts = new Map<string, Candidate[]>();
  let taken = 0;
  for (const link of candidates) {
    if (taken >= limit) break;
    const host = hostOf(link.url);
    const queue = hosts.get(host) ?? [];
    if (!isPublicHttpUrl(link.url) || queue.length >= PER_HOST_PER_TICK) continue;
    hosts.set(host, [...queue, link]);
    taken += 1;
  }
  return [...hosts.values()];
}

/** Ответ о вакансии; `undefined` — хост на паузе, ссылка не спрошена. */
async function ask(deps: SitePageCheckDeps, url: string): Promise<Verdict | undefined> {
  if (deps.pace?.paused(hostOf(url))) return undefined;
  if (deps.robots && (await deps.robots.policyFor(url)).verdict === 'disallowed') return 'unknown';
  try {
    const outcome = await strictClosureProbe(deps.probe)(url);
    if (outcome.error && deps.pace?.paused(hostOf(url))) return undefined;
    return judgeLinkOutcome(outcome, url).verdict;
  } catch {
    return 'unknown';
  }
}

interface Answer {
  readonly link: Candidate;
  readonly verdict: Verdict;
}

async function askAll(
  deps: SitePageCheckDeps,
  queues: readonly Candidate[][],
  deadline: number,
): Promise<Answer[]> {
  const now = deps.now ?? Date.now;
  const perHost = await mapWithConcurrency(queues, HOSTS_AT_ONCE, async (queue) => {
    const answers: Answer[] = [];
    for (const link of queue) {
      if (deps.stopped?.() || now() >= deadline) break;
      const verdict = await ask(deps, link.url);
      if (verdict === undefined) break;
      answers.push({ link, verdict });
    }
    return answers;
  });
  return perHost.flat();
}

/** Источники, у которых за сутки «закрыты» почти все ответы: это похоже на сбой сайта. */
function massGone(database: DatabaseSync, sourceIds: readonly string[], nowMs: number): string[] {
  const count = database.prepare(
    `SELECT count(*) AS n, coalesce(sum(verdict <> 'open'), 0) AS gone FROM site_page_check
      WHERE source_id = ? AND asked_ms > ? AND verdict <> 'unknown'`,
  );
  return sourceIds.filter((sourceId) => {
    const { n, gone } = count.get(sourceId, nowMs - DAY_MS) as { n: number; gone: number };
    return gone >= MASS_GONE_MIN && gone >= n * MASS_GONE_SHARE;
  });
}

/** Пишет ответы такта. Снимается только второй «нет» не раньше часа после первого. */
function settle(deps: SitePageCheckDeps, answers: readonly Answer[], nowMs: number) {
  const { database } = deps;
  const before = database.prepare('SELECT gone_ms AS goneMs FROM site_page_check WHERE id = ?');
  const save = database.prepare(
    `INSERT INTO site_page_check (id, source_id, asked_ms, verdict, gone_ms) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET asked_ms = excluded.asked_ms, verdict = excluded.verdict,
       gone_ms = CASE excluded.verdict WHEN 'unknown' THEN site_page_check.gone_ms
                 ELSE excluded.gone_ms END`,
  );
  const confirmed: Candidate[] = [];
  database.exec('BEGIN IMMEDIATE');
  try {
    for (const { link, verdict } of answers) {
      const first = (before.get(link.id) as { goneMs: number | null } | undefined)?.goneMs;
      const stored = verdict === 'gone' ? 'gone_once' : verdict;
      const goneMs = verdict === 'gone' ? (first ?? nowMs) : null;
      save.run(link.id, link.sourceId, nowMs, stored, goneMs);
      if (verdict === 'gone' && first != null && nowMs - first >= HOUR_MS) confirmed.push(link);
    }
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
  const held = new Set(
    massGone(database, [...new Set(confirmed.map((link) => link.sourceId))], nowMs),
  );
  const removal = pageRemovalEnabled();
  const retired = confirmed.filter((link) => removal && !held.has(link.sourceId));
  if (retired.length > 0) {
    deps.retire(retired, nowMs);
    const mark = database.prepare(`UPDATE site_page_check SET verdict = 'gone' WHERE id = ?`);
    for (const { id, url } of retired) {
      mark.run(id);
      logGoneEvidence('link_probe', { id, url, verdict: 'gone', reason: 'site_page_check' });
    }
  }
  return { retired: retired.length, held: [...held] };
}

export async function runSitePageCheck(
  deps: SitePageCheckDeps,
  limit: number = siteChecksPerTick(),
): Promise<SitePageCheckReport | undefined> {
  if (limit <= 0) return undefined;
  const now = deps.now ?? Date.now;
  const nowMs = now();
  const { database } = deps;
  database.exec(SELECTION_LIVENESS_TABLE);
  database.exec(TABLE);
  const params = { old: nowMs - AGE_MS, unseen: nowMs - DAY_MS };
  const readFrom = performance.now();
  const due = database
    .prepare(DUE)
    .all({ ...params, now: nowMs, limit: limit * 10 }) as unknown as Candidate[];
  const readMs = performance.now() - readFrom;
  const refusedBefore = deps.pace?.refusals ?? 0;
  const answers = await askAll(deps, byHost(due, limit), nowMs + TICK_BUDGET_MS);
  const writeFrom = performance.now();
  const opened = answers.filter(({ verdict }) => verdict === 'open').map(({ link }) => link.id);
  const { retired, held } = settle(deps, answers, now());
  if (opened.length > 0) deps.markSeen(opened, now());
  const writeMs = performance.now() - writeFrom;
  const gone = answers.filter(({ verdict }) => verdict === 'gone').length;
  return {
    asked: answers.length,
    open: opened.length,
    gone: retired,
    goneOnce: gone - retired,
    unknown: answers.length - opened.length - gone,
    heldSources: held,
    refusals: (deps.pace?.refusals ?? 0) - refusedBefore,
    pausedHosts: deps.pace?.pausedHosts().length ?? 0,
    circle: database.prepare(LEFT).all(params) as unknown as SitePageCheckReport['circle'],
    readMs: Math.round(readMs),
    writeMs: Math.round(writeMs),
    rssMb: Math.round(process.memoryUsage().rss / 1_048_576),
  };
}
