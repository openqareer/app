import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { OwnerTelegramOutcome } from '../notifications/ownerTelegram';
import { checkOverdueJobs, scheduleOverdueAlert } from './overdueAlert';
import { schedulePersistedJob } from './persistedJobSchedule';

// B916: задание, не завершавшееся дольше двух своих сроков, видно в журнале и в Telegram.
const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;
const START = Date.parse('2026-12-22T09:00:00Z');
const stops: Array<() => void> = [];

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  vi.useRealTimers();
});

const SENT: OwnerTelegramOutcome = { status: 'sent', httpStatus: 200, messageId: 1 };

function world(job = 'catalog-sitemaps', finishedMs?: number) {
  const database = new DatabaseSync(':memory:');
  const log = { error: vi.fn() };
  stops.push(
    schedulePersistedJob(database, log, {
      job,
      firstRunMs: 30 * DAY,
      intervalMs: 6 * HOUR,
      run: () => false,
    }),
  );
  if (finishedMs !== undefined) {
    database.prepare('INSERT INTO maintenance_job_runs VALUES (?, ?)').run(job, finishedMs);
  }
  const notify = vi.fn<(text: string) => Promise<OwnerTelegramOutcome>>(async () => SENT);
  const check = (nowMs: number) => checkOverdueJobs({ database, log, notify, now: () => nowMs });
  return { database, log, notify, check };
}

const journal = (log: { error: ReturnType<typeof vi.fn> }) =>
  log.error.mock.calls.filter(([, message]) => message === 'maintenance-job-overdue');

describe('сигнал о просроченном задании', () => {
  it('просрочка больше чем вдвое — строка в журнале и сообщение с названием и временем', async () => {
    const { log, notify, check } = world('catalog-sitemaps', START - 13 * HOUR);

    await check(START);

    expect(journal(log)).toEqual([
      [{ job: 'catalog-sitemaps', hoursSince: 13, intervalHours: 6 }, 'maintenance-job-overdue'],
    ]);
    expect(notify).toHaveBeenCalledOnce();
    expect(notify.mock.calls[0]![0]).toContain('карта сайта: последний раз 21.12 23:00 МСК');
  });

  it('в пределах двух сроков молчит', async () => {
    const { log, notify, check } = world('catalog-sitemaps', START - 12 * HOUR);

    await check(START);

    expect(journal(log)).toEqual([]);
    expect(notify).not.toHaveBeenCalled();
  });

  it('об одном задании не чаще раза в сутки', async () => {
    const { notify, check } = world('catalog-sitemaps', START - 13 * HOUR);

    await check(START);
    await check(START + 23 * HOUR);
    expect(notify).toHaveBeenCalledOnce();

    await check(START + 24 * HOUR);
    expect(notify).toHaveBeenCalledTimes(2);
  });

  it('ни разу не завершившееся считается от первой проверки', async () => {
    const { notify, check } = world('market-report');

    await check(START);
    await check(START + 12 * HOUR);
    expect(notify).not.toHaveBeenCalled();

    await check(START + 13 * HOUR);
    expect(notify.mock.calls[0]![0]).toContain('отчёт о рынке: ни разу с 22.12 12:00 МСК');
  });

  it('если Telegram не принял, повторяет на следующей проверке', async () => {
    const { notify, check } = world('catalog-sitemaps', START - 13 * HOUR);
    notify.mockResolvedValueOnce({ status: 'failed', reason: 'network' });

    await check(START);
    await check(START + HOUR);
    await check(START + 2 * HOUR);

    expect(notify).toHaveBeenCalledTimes(2);
  });

  it('проверяет сам: через 5 минут после старта и дальше каждый час', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(START));
    const { database, log, notify } = world('catalog-sitemaps', START - 13 * HOUR);
    stops.push(scheduleOverdueAlert({ database, log, notify }));

    await vi.advanceTimersByTimeAsync(5 * 60_000);
    expect(notify).toHaveBeenCalledOnce();

    await vi.advanceTimersByTimeAsync(25 * HOUR);
    expect(notify).toHaveBeenCalledTimes(2);
  });
});
