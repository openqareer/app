/** B878: порция за порцией с паузой под ограничителями уплотнения; место и отдых помнит база. */
import type { DatabaseSync } from 'node:sqlite';
import { runningHeavyJobs } from '../maintenance/persistedJobSchedule';
import { runAsStep } from '../maintenance/stallSteps';
import { createExpiredPurge, type ExpiredPurge, type ExpiredPurgeMode } from './expiredPurge';
import { isBusy, purgeFailure } from './expiredPurgeFailure';
import { compactGuards } from './poolCompactSchedule';

const BETWEEN_STEPS_MS = 1_000;
const WAIT_MS = 30_000;
const AFTER_BUSY_MS = 5_000;
const AFTER_FAILURE_MS = 60 * 60_000;
/** Старт обслуживания занят своими проходами; ждать дольше нельзя — выкатки перезапускают его часто. */
const FIRST_STEP_MS = 2 * 60_000;
/** Новый общий предел приходит только с перезапуском. */
const AFTER_TOTAL_MS = 24 * 60 * 60_000;
const REPORT_EVERY_STEPS = 500;
/** Расчёт главной, карта сайта и отчёт рынка: читают диск минутами и держат WAL. */
export const YIELD_TO = ['landing-stats', 'catalog-sitemaps', 'market-report'] as const;

interface PurgeLog {
  info(context: Record<string, unknown>, message: string): void;
  error(context: Record<string, unknown>, message: string): void;
}

export interface ExpiredPurgeScheduleOptions {
  readonly perDay: number;
  readonly total: number;
  /** `ГГГГ-ММ-ДД`: удаляются только снятые до неё; без неё `on` отказывает. */
  readonly before?: string;
  readonly acceptedUnlinked?: number;
  readonly peopleElsewhere?: boolean;
  /** Почему уступить сайту или остальному обслуживанию. */
  readonly load?: () => string | undefined;
}

/** Одна порция; возвращает паузу до следующей. */
function createRun(
  purge: ExpiredPurge,
  waiting: () => string | undefined,
  log: PurgeLog,
  context: Readonly<{
    mode: string;
    perDay: number;
    total: number;
    before?: string;
    peopleElsewhere: boolean;
  }>,
): () => number {
  let waitedFor: string | undefined;
  let steps = 0;
  let maxStepMs = 0;
  let spentSaid = false;
  return () => {
    if (purge.totalSpent()) {
      if (!spentSaid) log.info({ ...context }, 'expired-purge-total-reached');
      spentSaid = true;
      return AFTER_TOTAL_MS;
    }
    const restMs = purge.restMs();
    if (restMs > 0) return restMs;
    const reason = waiting();
    if (reason && reason !== waitedFor) log.info({ ...context, reason }, 'expired-purge-waiting');
    waitedFor = reason;
    if (reason) return WAIT_MS;
    const startedAt = performance.now();
    const { passFinished, examples, missingTables, breakdown, ...tally } = purge.step();
    maxStepMs = Math.max(maxStepMs, Math.round(performance.now() - startedAt));
    steps += 1;
    if (passFinished) {
      if (missingTables.length > 0 || context.peopleElsewhere)
        log.error({ ...context, missingTables }, 'expired-purge-references-incomplete');
      log.info({ ...context, ...tally, maxStepMs, examples, missingTables }, 'expired-purge-pass');
      // Отдельной строкой: вместе с примерами могла бы не поместиться в предел journald.
      const { mode, before } = context;
      log.info({ mode, before, removed: tally.removed, ...breakdown }, 'expired-purge-breakdown');
    } else if (steps % REPORT_EVERY_STEPS === 0) {
      log.info({ ...context, ...tally, maxStepMs }, 'expired-purge-progress');
    }
    return BETWEEN_STEPS_MS;
  };
}

/** Возвращает остановку: после SIGTERM порция не начинается. */
export function scheduleExpiredPurge(
  database: DatabaseSync,
  mode: ExpiredPurgeMode,
  log: PurgeLog,
  { load, peopleElsewhere = false, ...limits }: ExpiredPurgeScheduleOptions,
): () => void {
  const { perDay, total, before } = limits;
  if (mode === 'off') return () => undefined;
  if (mode === 'on' && (perDay === 0 || total === 0)) {
    log.info({ mode, perDay, total }, 'expired-purge-stopped');
    return () => undefined;
  }
  const guards = compactGuards(database, { load });
  const waiting = () => YIELD_TO.find((job) => runningHeavyJobs().has(job)) ?? guards();
  let purge: ExpiredPurge | undefined;
  let next: (() => number) | undefined;
  let timer: NodeJS.Timeout;
  const run = (): void => {
    let delay: number;
    try {
      purge ??= createExpiredPurge(database, { ...limits, mode, peopleElsewhere });
      next ??= createRun(purge, waiting, log, { mode, perDay, total, before, peopleElsewhere });
      delay = next();
    } catch (error: unknown) {
      const { name, message } = error as Error;
      const failure = purgeFailure(error, purge?.stage() ?? 'cursor-read');
      const busy = isBusy(failure);
      const reason = name === 'ExpiredPurgeRefused' ? message : undefined;
      if (busy) log.info({ ...failure }, 'expired-purge-busy');
      else log.error({ ...failure, reason }, 'expired-purge-failed');
      delay = busy ? AFTER_BUSY_MS : AFTER_FAILURE_MS;
    }
    plan(delay);
  };
  const plan = (ms: number): void => {
    timer = setTimeout(() => runAsStep('expiredPurge', run), ms);
    timer.unref();
  };
  plan(FIRST_STEP_MS);
  return () => clearTimeout(timer);
}
