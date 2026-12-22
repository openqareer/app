/**
 * B916: задание обслуживания, не завершавшееся дольше двух своих сроков, — строка в журнале и
 * сообщение владельцу, не чаще раза в сутки на задание. Прод 22.12: зарплатные расчёты и карта
 * сайта не завершались по нескольку суток, и это никто не видел.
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

const TITLES: Readonly<Record<string, string>> = {
  'catalog-sitemaps': 'карта сайта',
  'market-report': 'отчёт о рынке',
  'salary-market-snapshots': 'зарплатные страницы',
  'market-salary-estimates': 'оценки зарплат на вакансиях',
  'landing-stats': 'цифры на главной',
  'pool-counts-reconcile': 'сверка счётчиков вакансий',
  'employer-countries': 'страны компаний',
  'salary-prices': 'мировые цены для зарплат',
  'salary-rebuild': 'пересборка зарплатных ориентиров',
  'salary-coverage': 'замер охвата зарплат',
  'open-statistics': 'открытая статистика зарплат',
};

const WATCH_SQL = `CREATE TABLE IF NOT EXISTS maintenance_job_watch (
  job TEXT PRIMARY KEY,
  since_ms INTEGER NOT NULL,
  alerted_ms INTEGER
)`;

interface OverdueJob {
  readonly job: string;
  readonly intervalMs: number;
  readonly finishedMs: number | null;
  readonly sinceMs: number;
}

const moscow = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

const at = (ms: number): string => `${moscow.format(ms).replace(',', '')} МСК`;

function readState(database: DatabaseSync, job: string, nowMs: number) {
  database
    .prepare('INSERT OR IGNORE INTO maintenance_job_watch (job, since_ms) VALUES (?, ?)')
    .run(job, nowMs);
  return database
    .prepare(
      `SELECT w.since_ms AS sinceMs, w.alerted_ms AS alertedMs, r.finished_ms AS finishedMs
         FROM maintenance_job_watch w LEFT JOIN maintenance_job_runs r ON r.job = w.job
        WHERE w.job = ?`,
    )
    .get(job) as { sinceMs: number; alertedMs: number | null; finishedMs: number | null };
}

/** Просроченные вдвое, о которых за сутки ещё не сообщали. */
function overdueJobs(database: DatabaseSync, nowMs: number): OverdueJob[] {
  database.exec(WATCH_SQL);
  return [...scheduledJobs()].flatMap(([job, intervalMs]) => {
    const { sinceMs, alertedMs, finishedMs } = readState(database, job, nowMs);
    const late = nowMs - (finishedMs ?? sinceMs) > 2 * intervalMs;
    const quiet = alertedMs !== null && nowMs - alertedMs < ALERT_EVERY_MS;
    return late && !quiet ? [{ job, intervalMs, finishedMs, sinceMs }] : [];
  });
}

function line({ job, intervalMs, finishedMs, sinceMs }: OverdueJob): string {
  const last = finishedMs === null ? `ни разу с ${at(sinceMs)}` : `последний раз ${at(finishedMs)}`;
  const hours = Math.round(intervalMs / HOUR_MS);
  const due = hours === 24 ? 'раз в сутки' : `раз в ${hours} ч`;
  return `• ${TITLES[job] ?? job}: ${last} (должно ${due})`;
}

export async function checkOverdueJobs(deps: OverdueAlertDeps): Promise<void> {
  const { database, log, notify } = deps;
  const nowMs = (deps.now ?? Date.now)();
  try {
    const late = overdueJobs(database, nowMs);
    if (late.length === 0) return;
    for (const { job, intervalMs, finishedMs, sinceMs } of late) {
      const hoursSince = Math.round((nowMs - (finishedMs ?? sinceMs)) / HOUR_MS);
      const intervalHours = Math.round(intervalMs / HOUR_MS);
      log.error({ job, hoursSince, intervalHours }, 'maintenance-job-overdue');
    }
    const text = [
      'openQareer: задания не завершались дольше двух своих сроков.',
      ...late.map(line),
    ];
    const outcome = await notify(text.join('\n'));
    if (outcome.status === 'failed') {
      log.error({ reason: outcome.reason }, 'maintenance-overdue-notify-failed');
      return;
    }
    const mark = database.prepare('UPDATE maintenance_job_watch SET alerted_ms = ? WHERE job = ?');
    for (const { job } of late) mark.run(nowMs, job);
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
