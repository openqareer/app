import type { DatabaseSync } from 'node:sqlite';
import { HEAVY_LIMIT_MS, isHeavyLaneOn, runInHeavyLane, type HeavyKind } from './heavyLane';

const TABLE_SQL = `CREATE TABLE IF NOT EXISTS maintenance_job_runs (
  job TEXT PRIMARY KEY,
  finished_ms INTEGER NOT NULL
)`;

/**
 * B916: сколько тяжёлое задание занимало место и не закончилось. Выкатки чаще срока, поэтому
 * таймер в процессе зависшее не ловит: время копится в базе отметками и обнуляется удачей.
 */
const HELD_TABLE_SQL = `CREATE TABLE IF NOT EXISTS maintenance_job_held (
  job TEXT PRIMARY KEY,
  held_ms INTEGER NOT NULL
)`;
const HELD_BEAT_MS = 60_000;

export interface PersistedJobLog {
  info?(details: Record<string, unknown>, message: string): void;
  error(details: Record<string, unknown>, message: string): void;
}

export interface PersistedJobOptions {
  readonly job: string;
  /** Пауза после старта, даже если срок прошёл: старт и так нагружает процесс. */
  readonly firstRunMs: number;
  readonly intervalMs: number;
  /**
   * B761: шаг идёт раз в сутки в это время UTC (минуты от полуночи), а не по `intervalMs`
   * от старта. Перезапуск в течение `DAILY_CATCH_UP_MS` после пропущенного слота догоняет
   * проход, позже — ждёт следующего слота.
   */
  readonly dailyAtUtcMinute?: number;
  /** B803: сколько после слота догонять прерванный проход; по умолчанию час. */
  readonly dailyCatchUpMs?: number;
  /** B916: тяжёлое задание ждёт своей очереди (`heavyLane`). */
  readonly heavy?: HeavyKind;
  /** Истина: шаг удался, срок считается от этого запуска. */
  readonly run: () => boolean | Promise<boolean>;
}

const DAY_MS = 24 * 60 * 60_000;
const DAILY_CATCH_UP_MS = 60 * 60_000;

const scheduled = new Map<string, number>();

/** Задания, поставленные в этом процессе, и их сроки: по ним проверяется просрочка. */
export function scheduledJobs(): ReadonlyMap<string, number> {
  return scheduled;
}

const running = new Set<string>();

/** Тяжёлые задания, которые идут сейчас: и те, что пережили свой срок в очереди. */
export function runningHeavyJobs(): ReadonlySet<string> {
  return running;
}

/** Последний слот дня не позже `nowMs`. */
function slotAtOrBefore(nowMs: number, atUtcMinute: number): number {
  const slot = Math.floor(nowMs / DAY_MS) * DAY_MS + atUtcMinute * 60_000;
  return slot <= nowMs ? slot : slot - DAY_MS;
}

function dailyFirstDelayMs(
  finished: number | undefined,
  nowMs: number,
  firstRunMs: number,
  atUtcMinute: number,
  catchUpMs: number,
): number {
  const slot = slotAtOrBefore(nowMs, atUtcMinute);
  const missed = finished === undefined || finished < slot;
  if (missed && nowMs - slot < catchUpMs) return firstRunMs;
  return slot + DAY_MS - nowMs;
}

function lastFinishedMs(database: DatabaseSync, job: string): number | undefined {
  database.exec(TABLE_SQL);
  const row = database
    .prepare('SELECT finished_ms FROM maintenance_job_runs WHERE job = ?')
    .get(job) as { finished_ms: number } | undefined;
  return row?.finished_ms;
}

function recordFinished(database: DatabaseSync, job: string, finishedMs: number): void {
  database
    .prepare(
      `INSERT INTO maintenance_job_runs (job, finished_ms) VALUES (?, ?)
       ON CONFLICT(job) DO UPDATE SET finished_ms = excluded.finished_ms`,
    )
    .run(job, finishedMs);
}

function reportFailure(log: PersistedJobLog, job: string, error: unknown): void {
  log.error(
    { job, errorName: error instanceof Error ? error.name : 'UnknownError' },
    'maintenance-job-state-failed',
  );
}

function heldMs(database: DatabaseSync, job: string): number {
  database.exec(HELD_TABLE_SQL);
  const row = database
    .prepare('SELECT held_ms FROM maintenance_job_held WHERE job = ?')
    .get(job) as { held_ms: number } | undefined;
  return row?.held_ms ?? 0;
}

/** Проход под отметками: раз в минуту прибавляет время, удачный конец его стирает. */
async function countingHeld(
  database: DatabaseSync,
  log: PersistedJobLog,
  { job, run }: PersistedJobOptions,
): Promise<boolean> {
  // Счёт времени — подсказка очереди: занятая база не должна отменить сам проход.
  const write = (sql: string, ...values: (string | number)[]) => {
    try {
      database.prepare(sql).run(...values);
    } catch (error: unknown) {
      reportFailure(log, job, error);
    }
  };
  const beat = setInterval(
    () =>
      write(
        `INSERT INTO maintenance_job_held (job, held_ms) VALUES (?, ?)
         ON CONFLICT(job) DO UPDATE SET held_ms = held_ms + excluded.held_ms`,
        job,
        HELD_BEAT_MS,
      ),
    HELD_BEAT_MS,
  );
  beat.unref();
  try {
    const succeeded = await run();
    if (succeeded) write('DELETE FROM maintenance_job_held WHERE job = ?', job);
    return succeeded;
  } finally {
    clearInterval(beat);
  }
}

/** Сам запуск: пока он идёт, задание видно в `runningHeavyJobs`. */
async function tracked(job: string, run: () => boolean | Promise<boolean>): Promise<boolean> {
  running.add(job);
  try {
    return await run();
  } finally {
    running.delete(job);
  }
}

/** Запуск через общую очередь; пока задание ждёт или идёт, второй раз оно не встаёт. */
function inTurn(
  database: DatabaseSync,
  log: PersistedJobLog,
  options: PersistedJobOptions,
): { start: () => boolean | Promise<boolean>; cancel: () => void } {
  const { job, intervalMs, heavy, run } = options;
  let pending = false;
  let cancelled = false;
  const overdue = (): number => {
    const finished = lastFinishedMs(database, job);
    return finished === undefined ? Number.MAX_SAFE_INTEGER : (Date.now() - finished) / intervalMs;
  };
  const start = (): boolean | Promise<boolean> => {
    if (!heavy) return run();
    if (!isHeavyLaneOn()) return tracked(job, run);
    if (pending) return false;
    const turns = overdue();
    const held = heldMs(database, job);
    const limitMs = HEAVY_LIMIT_MS[heavy];
    if (held >= limitMs) log.error({ job, heldMs: held, limitMs }, 'heavy-job-over-limit');
    pending = true;
    const queuedAt = Date.now();
    const task = async () => {
      if (cancelled) return false;
      log.info?.({ job, waitedMs: Date.now() - queuedAt }, 'heavy-job-started');
      return tracked(job, () => countingHeld(database, log, options));
    };
    const timedOut = (ms: number) => log.error({ job, limitMs: ms }, 'heavy-job-timeout');
    return runInHeavyLane(heavy, turns, task, timedOut, held).finally(() => {
      pending = false;
    });
  };
  return { start, cancel: () => void (cancelled = true) };
}

/**
 * Тяжёлый шаг обслуживания со сроком в базе, а не в таймере процесса. Прод
 * 05.11: зарплатные шаги держат очередь событий 300 с одним куском, а шли через
 * минуты после каждого старта: 59 раз за 26 часов при интервале 6 часов.
 */
export function schedulePersistedJob(
  database: DatabaseSync,
  log: PersistedJobLog,
  options: PersistedJobOptions,
): () => void {
  const { job, firstRunMs, intervalMs, dailyAtUtcMinute } = options;
  const turn = inTurn(database, log, options);
  const { dailyCatchUpMs: catchUpMs = DAILY_CATCH_UP_MS } = options;
  const reportStateFailure = (error: unknown) => reportFailure(log, job, error);

  const firstDelayMs = (): number => {
    try {
      const finished = lastFinishedMs(database, job);
      if (dailyAtUtcMinute !== undefined) {
        return dailyFirstDelayMs(finished, Date.now(), firstRunMs, dailyAtUtcMinute, catchUpMs);
      }
      if (finished === undefined) return firstRunMs;
      return Math.max(firstRunMs, finished + intervalMs - Date.now());
    } catch (error: unknown) {
      reportStateFailure(error);
      return firstRunMs;
    }
  };

  let timer: ReturnType<typeof setTimeout>;
  const plan = (delayMs: number) => {
    timer = setTimeout(tick, delayMs);
    timer.unref();
  };
  const finish = (succeeded: boolean) => {
    if (succeeded) recordFinished(database, job, Date.now());
  };
  const nextDelayMs = (): number => {
    if (dailyAtUtcMinute === undefined) return intervalMs;
    const now = Date.now();
    return slotAtOrBefore(now, dailyAtUtcMinute) + DAY_MS - now;
  };
  const tick = () => {
    plan(nextDelayMs());
    try {
      const outcome = turn.start();
      if (typeof outcome === 'boolean') finish(outcome);
      else void outcome.then(finish).catch(reportStateFailure);
    } catch (error: unknown) {
      reportStateFailure(error);
    }
  };

  scheduled.set(job, intervalMs);
  plan(firstDelayMs());
  return () => (scheduled.delete(job), clearTimeout(timer), turn.cancel());
}
