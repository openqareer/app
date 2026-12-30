import type { DatabaseSync } from 'node:sqlite';
import { logGoneEvidence } from './goneEvidence';
import { hasClosedPageText } from './closedPageText';
import { logRemovalTally } from './removalTally';
import type { LinkProbe, LinkProbeOutcome } from './linkLivenessProbe';
import { pageRemovalEnabled } from './pageConfirmedRemoval';
import {
  AWAITING_LANE,
  DAY_MS,
  HOUR_MS,
  hostOf,
  inTransaction,
  NEVER_MS,
  REPEAT_LANE,
  type QueuedLink,
} from './sitePageQueue';

/**
 * B911: что сделать с ответом страницы. Снимает второй «нет» не раньше часа после первого. Если у
 * источника «закрыты» почти все, его вакансии удерживаются: их снимает третий «нет» не раньше чем
 * через сутки после первого и только когда сам хост эти сутки отвечал. Целиком мёртвый сайт сам
 * не снимается, а называется в отчёте.
 */
const OPEN_AGAIN_MS = 3 * DAY_MS;
const MASS_GONE_MIN = 10;
const MASS_GONE_SHARE = 0.9;

export interface Answer {
  readonly link: QueuedLink;
  readonly verdict: 'open' | 'gone' | 'unknown';
  /** Почему не ответила. */
  readonly reason?: string;
  /** Открыта с кодом 200, а признаков вакансии на странице нет. */
  readonly bare?: boolean;
  /** Ответ «нет» дан переходом: хост и путь. */
  readonly redirect?: string;
}

export interface SettleDeps {
  readonly database: DatabaseSync;
  readonly probe: LinkProbe;
  readonly retire: (links: readonly QueuedLink[], nowMs: number) => void;
}

export interface Settled {
  /** Открытые, у которых нет записи в `vacancy_pool`: список возврата, не «видели». */
  readonly openMissing: readonly string[];
  readonly retired: number;
  readonly held: number;
  readonly heldSources: readonly string[];
  readonly deadSources: readonly string[];
}

interface State {
  readonly goneMs: number | null;
  readonly noes: number;
  readonly held: number;
}

export interface Candidate {
  readonly link: QueuedLink;
  readonly goneMs: number;
  readonly noes: number;
  readonly held: boolean;
  readonly redirect?: string;
}

export interface Recorded {
  readonly candidates: readonly Candidate[];
  readonly openMissing: readonly string[];
}

/** Пишет ответы и возвращает тех, кому уже хватает «нет» для снятия. Можно пачками по ходу такта. */
export function recordAnswers(database: DatabaseSync, answers: readonly Answer[], nowMs: number): Recorded {
  const stored = database.prepare('SELECT 1 FROM vacancy_pool WHERE id = ?');
  let openMissing: string[] = [];
  const before = database.prepare(
    'SELECT gone_ms AS goneMs, noes, held FROM site_page_check WHERE id = ?',
  );
  const open = database.prepare(
    `UPDATE site_page_check SET asked_ms = ?, verdict = ?, reason = NULL, gone_ms = NULL,
       noes = 0, held = 0, bare = ?, lane = ${REPEAT_LANE}, due_ms = ? WHERE id = ?`,
  );
  const unqueue = database.prepare('DELETE FROM site_page_queued WHERE id = ?');
  const unknown = database.prepare(
    `UPDATE site_page_check SET asked_ms = ?, verdict = 'unknown', reason = ?, due_ms = ?,
       lane = CASE WHEN noes > 0 THEN ${AWAITING_LANE} ELSE ${REPEAT_LANE} END WHERE id = ?`,
  );
  const gone = database.prepare(
    `UPDATE site_page_check SET asked_ms = ?, verdict = 'gone_once', reason = NULL, gone_ms = ?,
       noes = noes + 1, lane = ${AWAITING_LANE}, due_ms = ? WHERE id = ?`,
  );
  const candidates = inTransaction(database, () =>
    answers.flatMap(({ link, verdict, reason, bare, redirect }) => {
      if (verdict === 'open') {
        const missing = !stored.get(link.id);
        if (missing) openMissing = [...openMissing, link.id];
        const answer = missing ? 'open_missing' : 'open';
        open.run(nowMs, answer, bare ? 1 : 0, nowMs + OPEN_AGAIN_MS, link.id);
        unqueue.run(link.id);
        return [];
      }
      if (verdict === 'unknown') {
        unknown.run(nowMs, reason ?? null, nowMs + DAY_MS, link.id);
        return [];
      }
      const state = before.get(link.id) as unknown as State;
      const goneMs = state.goneMs ?? nowMs;
      gone.run(nowMs, goneMs, goneMs + HOUR_MS, link.id);
      if (state.noes < 1 || nowMs - goneMs < HOUR_MS) return [];
      return [{ link, goneMs, noes: state.noes + 1, held: state.held === 1, redirect }];
    }),
  );
  return { candidates, openMissing };
}

/** Источники, у которых за сутки «закрыты» почти все ответы: это похоже на сбой сайта. */
function massGone(database: DatabaseSync, sourceId: string, nowMs: number): boolean {
  const { n, gone } = database
    .prepare(
      `SELECT count(*) AS n, coalesce(sum(verdict NOT IN ('open', 'open_missing')), 0) AS gone FROM site_page_check
        WHERE source_id = ? AND asked_ms > ? AND verdict <> 'unknown'`,
    )
    .get(sourceId, nowMs - DAY_MS) as { n: number; gone: number };
  return gone >= MASS_GONE_MIN && gone >= n * MASS_GONE_SHARE;
}

type Host = 'alive' | 'dead' | 'silent';

const bareHost = (host: string): string => host.replace(/^www\./iu, '');

/** Главная отвечает 200 или переводит на тот же домен: тот же, `www` или поддомен. */
function homeAnswers(home: string, outcome: LinkProbeOutcome): boolean {
  if (outcome.status === 200) return true;
  if (!outcome.location || !URL.canParse(outcome.location, home)) return false;
  const own = bareHost(new URL(home).host);
  const target = bareHost(new URL(outcome.location, home).host);
  return target === own || target.endsWith(`.${own}`);
}

/** Жив ли хост: открытая вакансия на нём за сутки, иначе ответ главной или доски. */
async function askHost(deps: SettleDeps, url: string, nowMs: number): Promise<Host> {
  const open = deps.database
    .prepare(
      `SELECT 1 FROM site_page_check
        WHERE host = ? AND verdict IN ('open', 'open_missing') AND asked_ms > ? LIMIT 1`,
    )
    .get(hostOf(url), nowMs - DAY_MS);
  if (open) return 'alive';
  const home = new URL('/', url).href;
  const root = await deps.probe(home);
  if (homeAnswers(home, root)) return 'alive';
  const [board] = new URL(url).pathname.split('/').filter(Boolean);
  if (board && (await deps.probe(new URL(`/${board}`, url).href)).status === 200) return 'alive';
  const gone = root.status === 404 || root.status === 410;
  return gone || /ENOTFOUND|getaddrinfo/iu.test(root.error ?? '') ? 'dead' : 'silent';
}

interface Decision {
  readonly link: QueuedLink;
  readonly verdict: 'gone' | 'held' | 'confirmed';
  readonly dueMs: number;
  readonly reason?: 'site_dead';
}

function decision(candidate: Candidate, held: boolean, host: Host | undefined, nowMs: number) {
  const { link, goneMs } = candidate;
  if (held) {
    // Первые сутки — к их концу, дальше раз в сутки.
    const dueMs = nowMs - goneMs < DAY_MS ? goneMs + DAY_MS : nowMs + DAY_MS;
    const reason = host === 'dead' ? ({ reason: 'site_dead' } as const) : {};
    return { link, verdict: 'held', dueMs, ...reason } as const;
  }
  if (!pageRemovalEnabled()) {
    return { link, verdict: 'confirmed', dueMs: nowMs + DAY_MS } as const;
  }
  return { link, verdict: 'gone', dueMs: NEVER_MS } as const;
}

async function decide(
  deps: SettleDeps,
  candidates: readonly Candidate[],
  nowMs: number,
): Promise<Decision[]> {
  const hosts = new Map<string, Host>();
  const mass = new Map<string, boolean>();
  let decisions: Decision[] = [];
  for (const candidate of candidates) {
    const { link, goneMs, noes } = candidate;
    const source = mass.get(link.sourceId) ?? massGone(deps.database, link.sourceId, nowMs);
    mass.set(link.sourceId, source);
    let held = candidate.held || source;
    let host: Host | undefined;
    if (candidate.held && noes >= 3 && nowMs - goneMs >= DAY_MS) {
      host = hosts.get(hostOf(link.url)) ?? (await askHost(deps, link.url, nowMs));
      hosts.set(hostOf(link.url), host);
      held = host !== 'alive';
    }
    decisions = [...decisions, decision(candidate, held, host, nowMs)];
  }
  return decisions;
}

const sourcesOf = (list: readonly Decision[]): string[] => [
  ...new Set(list.map(({ link }) => link.sourceId)),
];

/** B985: сайты компаний на площадках с надписью «закрыто»: снятые и удержанные после «нет». */
function tallyClosedText(decisions: readonly Decision[]): void {
  const onPlatforms = decisions.filter(({ link }) => hasClosedPageText(link.url));
  const removed = onPlatforms.filter(({ verdict }) => verdict === 'gone').length;
  const kept = onPlatforms.length - removed;
  logRemovalTally({ path: 'closed_text', via: 'site_page', removed, kept });
}

/**
 * Решает судьбу кандидатов — один раз, когда записаны все ответы такта: «закрыты почти все»
 * считается по источнику целиком, по части ответов сбой сайта не виден. Прерванный до этого такт
 * ничего не снимает: вакансию спросят снова.
 */
export async function settleCandidates(
  deps: SettleDeps,
  candidates: readonly Candidate[],
  nowMs: number,
): Promise<Omit<Settled, 'openMissing'>> {
  const decisions = await decide(deps, candidates, nowMs);
  const retired = decisions.filter(({ verdict }) => verdict === 'gone').map(({ link }) => link);
  if (retired.length > 0) deps.retire(retired, nowMs);
  tallyClosedText(decisions);
  const mark = deps.database.prepare(
    'UPDATE site_page_check SET verdict = ?, held = ?, due_ms = ?, reason = ? WHERE id = ?',
  );
  // Дорожку «ждут подтверждения» им уже поставил `record`.
  inTransaction(deps.database, () => {
    for (const { link, verdict, dueMs, reason } of decisions) {
      mark.run(verdict, verdict === 'held' ? 1 : 0, dueMs, reason ?? null, link.id);
    }
  });
  const redirects = new Map(candidates.map(({ link, redirect }) => [link.id, redirect]));
  for (const { id, url } of retired) {
    const redirect = redirects.get(id);
    const evidence = { id, url, verdict: 'gone', reason: 'site_page_check', redirect };
    logGoneEvidence('link_probe', evidence);
  }
  const held = decisions.filter(({ verdict }) => verdict === 'held');
  return {
    retired: retired.length,
    held: held.length,
    heldSources: sourcesOf(held),
    deadSources: sourcesOf(held.filter(({ reason }) => reason === 'site_dead')),
  };
}
