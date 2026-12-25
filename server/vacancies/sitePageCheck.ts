import type { DatabaseSync } from 'node:sqlite';
import { mapWithConcurrency } from './boundedConcurrency';
import type { HostPace } from './hostPace';
import { isPublicHttpUrl, judgeLinkOutcome, type LinkProbe } from './linkLivenessProbe';
import { strictClosureProbe } from './pageConfirmedRemoval';
import type { RobotsPolicyLoader } from './robotsPolicyLoader';
import {
  buildSitePageQueue,
  hostOf,
  prepareSitePageQueue,
  sitePageCircle,
  sitePageQueueIsFresh,
  takeDueLinks,
  type QueuedLink,
} from './sitePageQueue';
import { settleAnswers, type Answer, type Settled } from './sitePageSettle';

/**
 * B911: вакансии сайтов компаний снимает только их страница. Здесь такт обхода доходит до всех
 * таких записей, в том числе источников вне реестра, в порядке очереди `sitePageQueue.ts`.
 */
export const SITE_CHECKS_PER_TICK = 300;
const SITE_CHECKS_MAX = 1_000;
/** При запросе в 2 с больше с одного хоста за такт не успеть. */
const PER_HOST_PER_TICK = 450;
const HOSTS_AT_ONCE = 16;
const TICK_BUDGET_MS = 14 * 60_000;
/** Сборка за такт: остальное — вопросам по уже собранному, следующий такт продолжит. */
const BUILD_BUDGET_MS = 4 * 60_000;
/** Ответы пишутся по ходу: перезапуск посреди такта теряет не больше этого. */
const SETTLE_EVERY = 50;
const NAMED_SOURCES = 50;

/** 0 выключает обход; число — сколько ссылок берётся за такт. */
export function siteChecksPerTick(env: NodeJS.ProcessEnv = process.env): number {
  const value = Number(env.OPENQAREER_PAGE_CHECK_PER_TICK ?? SITE_CHECKS_PER_TICK);
  return Number.isInteger(value) && value >= 0 ? Math.min(value, SITE_CHECKS_MAX) : 0;
}

export interface SitePageCheckDeps {
  readonly database: DatabaseSync;
  readonly probe: LinkProbe;
  readonly pace?: HostPace;
  readonly robots?: RobotsPolicyLoader;
  readonly markSeen: (ids: readonly string[], nowMs: number) => void;
  readonly retire: (links: readonly QueuedLink[], nowMs: number) => void;
  readonly stopped?: () => boolean;
  readonly now?: () => number;
}

export interface SitePageCheckReport {
  readonly asked: number;
  readonly open: number;
  readonly openBare: number;
  readonly openMissing: number;
  readonly gone: number;
  readonly goneOnce: number;
  readonly held: number;
  readonly unknown: number;
  readonly heldSources: readonly string[];
  readonly deadSources: readonly string[];
  readonly refusals: number;
  readonly pausedHosts: number;
  readonly circle: ReturnType<typeof sitePageCircle>;
  readonly buildMaxStepMs?: number;
  readonly buildMaxCommitMs?: number;
  readonly buildWritten?: number;
  readonly buildComplete?: boolean;
  readonly readMs: number;
  readonly writeMs: number;
  readonly rssMb: number;
}

/** Очередь такта по хостам: не больше доли одного хоста. */
function byHost(links: readonly QueuedLink[]): QueuedLink[][] {
  const hosts = new Map<string, QueuedLink[]>();
  for (const link of links) {
    const queue = hosts.get(hostOf(link.url)) ?? [];
    if (queue.length < PER_HOST_PER_TICK) hosts.set(hostOf(link.url), [...queue, link]);
  }
  return [...hosts.values()];
}

/** «Не ответила» тоже оставляет след: номер, адрес и ответ. */
function unanswered(link: QueuedLink, answer: number | string | undefined): Answer {
  const { id, url } = link;
  console.info(JSON.stringify({ event: 'vacancy_page_unanswered', id, url, answer }));
  return { link, verdict: 'unknown', reason: String(answer) };
}

/** Ответ о вакансии; `undefined` — хост на паузе, ссылка не спрошена. */
async function ask(deps: SitePageCheckDeps, link: QueuedLink): Promise<Answer | undefined> {
  const { url } = link;
  if (!isPublicHttpUrl(url)) return unanswered(link, 'not_public_url');
  if (deps.pace?.paused(hostOf(url))) return undefined;
  if (deps.robots && (await deps.robots.policyFor(url)).verdict === 'disallowed') {
    return unanswered(link, 'robots');
  }
  try {
    const outcome = await strictClosureProbe(deps.probe)(url);
    if (outcome.error && deps.pace?.paused(hostOf(url))) return undefined;
    const { verdict } = judgeLinkOutcome(outcome, url);
    if (verdict === 'unknown') return unanswered(link, outcome.status ?? outcome.error);
    return { link, verdict, ...(outcome.bare ? { bare: true } : {}) };
  } catch (error) {
    return unanswered(link, error instanceof Error ? error.message : String(error));
  }
}

interface Asked {
  readonly answers: readonly Answer[];
  readonly settled: Settled;
  readonly writeMs: number;
}

/** Записывает пачку ответов: снятия, удержания и «видели». */
async function settleBatch(deps: SitePageCheckDeps, batch: readonly Answer[]): Promise<Settled> {
  const now = deps.now ?? Date.now;
  const settled = await settleAnswers(deps, batch, now());
  const missing = new Set(settled.openMissing);
  // Без записи «видели» не ставится: индекс не освежается, вакансия ждёт возврата.
  const opened = batch
    .filter(({ verdict, link }) => verdict === 'open' && !missing.has(link.id))
    .map(({ link }) => link.id);
  if (opened.length > 0) deps.markSeen(opened, now());
  return settled;
}

const together = (parts: readonly Settled[]): Settled => ({
  openMissing: parts.flatMap((part) => part.openMissing),
  retired: parts.reduce((sum, part) => sum + part.retired, 0),
  held: parts.reduce((sum, part) => sum + part.held, 0),
  heldSources: [...new Set(parts.flatMap((part) => part.heldSources))],
  deadSources: [...new Set(parts.flatMap((part) => part.deadSources))],
});

async function askAll(
  deps: SitePageCheckDeps,
  queues: readonly QueuedLink[][],
  deadline: number,
): Promise<Asked> {
  const now = deps.now ?? Date.now;
  let answers: readonly Answer[] = [];
  let pending: readonly Answer[] = [];
  let parts: readonly Settled[] = [];
  let writeMs = 0;
  let writing = Promise.resolve();
  const flush = (): void => {
    const batch = pending;
    pending = [];
    writing = writing.then(async () => {
      const from = performance.now();
      parts = [...parts, await settleBatch(deps, batch)];
      writeMs += performance.now() - from;
    });
    // Ошибку отдаёт `await writing` в конце такта.
    writing.catch(() => {});
  };
  await mapWithConcurrency(queues, HOSTS_AT_ONCE, async (queue) => {
    for (const link of queue) {
      if (deps.stopped?.() || now() >= deadline) break;
      const answer = await ask(deps, link);
      if (!answer) break;
      answers = [...answers, answer];
      pending = [...pending, answer];
      if (pending.length >= SETTLE_EVERY) flush();
    }
  });
  flush();
  await writing;
  return { answers, settled: together(parts), writeMs };
}

/** Очередь собирается раз в сутки, порциями по тактам; место и время сборки лежат в базе. */
async function refreshQueue(deps: SitePageCheckDeps, nowMs: number) {
  if (sitePageQueueIsFresh(deps.database, nowMs)) return {};
  const now = deps.now ?? Date.now;
  const until = now() + BUILD_BUDGET_MS;
  const built = await buildSitePageQueue(
    deps.database,
    nowMs,
    () => Boolean(deps.stopped?.()) || now() >= until,
  );
  return {
    buildMaxStepMs: built.maxStepMs,
    buildMaxCommitMs: built.maxCommitMs,
    buildWritten: built.written,
    buildComplete: built.complete,
  };
}

function count(answers: readonly Answer[], settled: Settled) {
  const open = answers.filter(({ verdict }) => verdict === 'open');
  const gone = answers.filter(({ verdict }) => verdict === 'gone').length;
  return {
    asked: answers.length,
    open: open.length - settled.openMissing.length,
    openMissing: settled.openMissing.length,
    openBare: open.filter(({ bare }) => bare).length,
    gone: settled.retired,
    goneOnce: gone - settled.retired - settled.held,
    held: settled.held,
    unknown: answers.length - open.length - gone,
    heldSources: settled.heldSources.slice(0, NAMED_SOURCES),
    deadSources: settled.deadSources.slice(0, NAMED_SOURCES),
  };
}

export async function runSitePageCheck(
  deps: SitePageCheckDeps,
  limit: number = siteChecksPerTick(),
): Promise<SitePageCheckReport | undefined> {
  if (limit <= 0) return undefined;
  const now = deps.now ?? Date.now;
  const nowMs = now();
  prepareSitePageQueue(deps.database);
  const build = await refreshQueue(deps, nowMs);
  const readFrom = performance.now();
  const due = await takeDueLinks(deps.database, nowMs, limit, deps.pace?.pausedHosts() ?? []);
  const readMs = performance.now() - readFrom;
  const refusedBefore = deps.pace?.refusals ?? 0;
  // Срок на вопросы — после сборки; в такте со сборкой он короче на её долю.
  const budget = 'buildWritten' in build ? TICK_BUDGET_MS - BUILD_BUDGET_MS : TICK_BUDGET_MS;
  const { answers, settled, writeMs } = await askAll(deps, byHost(due), now() + budget);
  return {
    ...count(answers, settled),
    refusals: (deps.pace?.refusals ?? 0) - refusedBefore,
    pausedHosts: deps.pace?.pausedHosts().length ?? 0,
    circle: sitePageCircle(deps.database),
    ...build,
    readMs: Math.round(readMs),
    writeMs: Math.round(writeMs),
    rssMb: Math.round(process.memoryUsage().rss / 1_048_576),
  };
}
