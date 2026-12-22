/**
 * B916: задание обслуживания, не завершавшееся дольше двух своих сроков, — строка в журнале сразу и
 * сообщение владельцу с 09:00 до 22:00 МСК (ночью его будят только из-за падения сайта), то и другое
 * не чаще раза в сутки на задание. Прод 22.12: зарплатные расчёты и карта сайта не завершались по
 * нескольку суток, и это никто не видел.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { OwnerTelegramOutcome } from '../notifications/ownerTelegram';
import { scheduledJobs } from './persistedJobSchedule';

export interface OverdueAlertDeps {
  readonly database: DatabaseSync;
  readonly log: { error(details: Record<string, unknown>, message: string): void };
  readonly notify: (text: string) => Promise<OwnerTelegramOutcome>;
  readonly now?: () => number;
}

const HOUR_MS = 60 * 60_000;
const ALERT_EVERY_MS = 24 * HOUR_MS;
const CHECK_EVERY_MS = HOUR_MS;
const FIRST_CHECK_MS = 5 * 60_000;
/** Москва без перевода часов. */
const MOSCOW_OFFSET_MS = 3 * HOUR_MS;
const OWNER_FROM_HOUR = 9;
const OWNER_UNTIL_HOUR = 22;

const TITLES: Readonly<Record<string, string>> = {
  'catalog-sitemaps': 'карта сайта',
  'market-report': 'отчёт о рынке',
  'salary-market-snapshots': 'зарплатные страницы',
  'market-salary-estimates': 'оценки зарплат на вакансиях',
  'landing-stats': 'цифры на главной',
  'pool-counts-reconcile': 'счётчики вакансий',
  'employer-countries': 'страны компаний',
  'salary-prices': 'цены по странам для расчёта зарплат',
  'salary-rebuild': 'зарплатные ориентиры',
  'salary-coverage': 'доля вакансий с зарплатой',
  'open-statistics': 'открытая статистика зарплат',
};

const WATCH_SQL = `CREATE TABLE IF NOT EXISTS maintenance_job_watch (
  job TEXT PRIMARY KEY,
  since_ms INTEGER NOT NULL,
  logged_ms INTEGER,
  alerted_ms INTEGER
)`;

interface LateJob {
  readonly job: string;
  readonly intervalMs: number;
  readonly finishedMs: number | null;
  readonly sinceMs: number;
  readonly loggedMs: number | null;
  readonly alertedMs: number | null;
}

const moscow = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

const at = (ms: number): string => moscow.format(ms).replace(',', ' в');

const ownerAwake = (nowMs: number): boolean => {
  const hour = new Date(nowMs + MOSCOW_OFFSET_MS).getUTCHours();
  return hour >= OWNER_FROM_HOUR && hour < OWNER_UNTIL_HOUR;
};

const toldToday = (toldMs: number | null, nowMs: number): boolean =>
  toldMs !== null && nowMs - toldMs < ALERT_EVERY_MS;

/** Просроченные вдвое прямо сейчас: догнавшее за ночь утром в сообщение не попадает. */
function lateJobs(database: DatabaseSync, nowMs: number): LateJob[] {
  database.exec(WATCH_SQL);
  const watch = database.prepare(
    'INSERT OR IGNORE INTO maintenance_job_watch (job, since_ms) VALUES (?, ?)',
  );
  const state = database.prepare(
    `SELECT w.since_ms AS sinceMs, w.logged_ms AS loggedMs, w.alerted_ms AS alertedMs,
            r.finished_ms AS finishedMs
       FROM maintenance_job_watch w LEFT JOIN maintenance_job_runs r ON r.job = w.job
      WHERE w.job = ?`,
  );
  return [...scheduledJobs()].flatMap(([job, intervalMs]) => {
    watch.run(job, nowMs);
    const row = state.get(job) as unknown as Omit<LateJob, 'job' | 'intervalMs'>;
    const late = nowMs - (row.finishedMs ?? row.sinceMs) > 2 * intervalMs;
    return late ? [{ ...row, job, intervalMs }] : [];
  });
}

function mark(
  database: DatabaseSync,
  column: 'logged_ms' | 'alerted_ms',
  jobs: readonly LateJob[],
  nowMs: number,
): void {
  const update = database.prepare(`UPDATE maintenance_job_watch SET ${column} = ? WHERE job = ?`);
  for (const { job } of jobs) update.run(nowMs, job);
}

function journal(log: OverdueAlertDeps['log'], jobs: readonly LateJob[], nowMs: number): void {
  for (const { job, intervalMs, finishedMs, sinceMs } of jobs) {
    const hoursSince = Math.round((nowMs - (finishedMs ?? sinceMs)) / HOUR_MS);
    const intervalHours = Math.round(intervalMs / HOUR_MS);
    log.error({ job, hoursSince, intervalHours }, 'maintenance-job-overdue');
  }
}

/** Владельцу — без служебных слов: что давно не обновлялось и что с этим сделать. */
function ownerMessage(jobs: readonly LateJob[]): string {
  const lines = jobs.map(({ job, finishedMs }) => {
    const last = finishedMs === null ? 'ещё ни разу' : `последний раз ${at(finishedMs)}`;
    return `• ${TITLES[job] ?? `прочие данные (${job})`}: ${last}`;
  });
  return [
    'OpenQareer: давно не обновлялись данные. Сайт работает.',
    ...lines,
    'Перешлите это сообщение Claude.',
  ].join('\n');
}

export async function checkOverdueJobs(deps: OverdueAlertDeps): Promise<void> {
  const { database, log, notify } = deps;
  const nowMs = (deps.now ?? Date.now)();
  try {
    const late = lateJobs(database, nowMs);
    const unlogged = late.filter((job) => !toldToday(job.loggedMs, nowMs));
    journal(log, unlogged, nowMs);
    mark(database, 'logged_ms', unlogged, nowMs);
    const unsent = late.filter((job) => !toldToday(job.alertedMs, nowMs));
    if (unsent.length === 0 || !ownerAwake(nowMs)) return;
    const outcome = await notify(ownerMessage(unsent));
    if (outcome.status === 'failed') {
      log.error({ reason: outcome.reason }, 'maintenance-overdue-notify-failed');
      return;
    }
    mark(database, 'alerted_ms', unsent, nowMs);
  } catch (error: unknown) {
    const errorName = error instanceof Error ? error.name : 'UnknownError';
    log.error({ errorName }, 'maintenance-overdue-check-failed');
  }
}

export function scheduleOverdueAlert(deps: OverdueAlertDeps): () => void {
  const run = () => void checkOverdueJobs(deps);
  const first = setTimeout(run, FIRST_CHECK_MS);
  const every = setInterval(run, CHECK_EVERY_MS);
  first.unref();
  every.unref();
  return () => {
    clearTimeout(first);
    clearInterval(every);
  };
}
