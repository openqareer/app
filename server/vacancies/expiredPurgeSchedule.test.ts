import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../app';
import { config as baseConfig, noSessions } from '../appTestHarness';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { schedulePersistedJob } from '../maintenance/persistedJobSchedule';
import { openSideTablesForPurgeTest } from '../routes/accountPurgeTestHarness';
import { scheduleExpiredPurge } from './expiredPurgeSchedule';
import { openPurgeState } from './expiredPurgeState';
import { readyForPurge } from './expiredPurgeTestHarness';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const directory = mkdtempSync(join(tmpdir(), 'oq-purge-schedule-'));
afterEach(() => vi.useRealTimers());
afterAll(() => rmSync(directory, { recursive: true, force: true }));

/** База с тем же устройством, что на проде: таблицы создаёт само приложение. */
async function prodLikeDatabase(name: string): Promise<string> {
  const databasePath = join(directory, name);
  const config = { ...baseConfig, databasePath };
  const candidateStore = new SqliteCandidateStore({
    databasePath,
    encryptionKey: config.dataEncryptionKey,
  });
  const app = await buildApp({
    config,
    candidateStore,
    authService: noSessions,
    coachProvider: {} as never,
    serveStatic: false,
  });
  await app.ready();
  openSideTablesForPurgeTest(databasePath, config.dataEncryptionKey, candidateStore);
  new SqliteVacancyPoolStore({ databasePath }).close();
  const database = new DatabaseSync(databasePath);
  readyForPurge(database);
  database.close();
  await app.close();
  candidateStore.close();
  return databasePath;
}

function watch(
  databasePath: string,
  mode: 'dry' | 'on' = 'dry',
  perDay = 0,
  total = 0,
  before: string | undefined = mode === 'on' ? '2026-12-25' : undefined,
) {
  const database = new DatabaseSync(databasePath);
  database.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 0;');
  const info = vi.fn();
  const error = vi.fn();
  vi.useFakeTimers();
  const stop = scheduleExpiredPurge(database, mode, { info, error }, { perDay, total, before });
  return { database, info, error, stop };
}

describe('расписание чистки (B878)', () => {
  it('на базе как на проде пробный проход доходит до итога без сбоев', async () => {
    const { info, error } = watch(await prodLikeDatabase('clean.sqlite'));
    await vi.advanceTimersByTimeAsync(11 * 60_000);
    expect(error.mock.calls).toEqual([]);
    expect(info).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'dry',
        missingTables: [],
        unlinkedApplications: 0,
        expired: 0,
        distrusted: 0,
        listed: 0,
        unchecked: 0,
        referenced: 0,
        large: 0,
        changed: 0,
        removed: 0,
        bytes: 0,
        examples: [],
        maxStepMs: expect.any(Number),
      }),
      'expired-purge-pass',
    );
  });

  it('первый шаг — через две минуты: выкатки перезапускают обслуживание часто', async () => {
    const { info } = watch(await prodLikeDatabase('early.sqlite'));
    await vi.advanceTimersByTimeAsync(3 * 60_000);
    expect(info).toHaveBeenCalledWith(expect.anything(), 'expired-purge-pass');
  });

  it('занятую базу пишет кодом и шагом и пробует снова через секунды', async () => {
    const databasePath = await prodLikeDatabase('busy.sqlite');
    const { info, error } = watch(databasePath);
    const writer = new DatabaseSync(databasePath);
    writer.exec('BEGIN IMMEDIATE');
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    expect(error).not.toHaveBeenCalled();
    expect(info).toHaveBeenCalledWith(
      expect.objectContaining({ sqliteCode: 5 }),
      'expired-purge-busy',
    );
    writer.exec('ROLLBACK');
    writer.close();
    await vi.advanceTimersByTimeAsync(6_000);
    expect(info).toHaveBeenCalledWith(expect.anything(), 'expired-purge-pass');
  });

  const passes = (info: ReturnType<typeof vi.fn>) =>
    info.mock.calls.filter(([, message]) => message === 'expired-purge-pass').length;

  it('после перезапуска законченный проход ждёт свои сутки', async () => {
    const databasePath = await prodLikeDatabase('rest.sqlite');
    const first = watch(databasePath);
    await vi.advanceTimersByTimeAsync(3 * 60_000);
    expect(passes(first.info)).toBe(1);
    first.stop();

    const second = watch(databasePath);
    await vi.advanceTimersByTimeAsync(23 * 60 * 60_000);
    expect(passes(second.info)).toBe(0);
    await vi.advanceTimersByTimeAsync(60 * 60_000);
    expect(passes(second.info)).toBe(1);
  });

  it.each(['landing-stats', 'catalog-sitemaps', 'market-report'])(
    'не работает, пока идёт %s',
    async (job) => {
      const { database, info } = watch(await prodLikeDatabase(`${job}.sqlite`));
      let finish = (_done: boolean): void => undefined;
      const stopJob = schedulePersistedJob(
        database,
        { error: vi.fn() },
        {
          job,
          heavy: 'long',
          firstRunMs: 60_000,
          intervalMs: 24 * 60 * 60_000,
          run: () => new Promise<boolean>((resolve) => (finish = resolve)),
        },
      );
      await vi.advanceTimersByTimeAsync(20 * 60_000);
      expect(info).toHaveBeenCalledWith(
        expect.objectContaining({ reason: job }),
        'expired-purge-waiting',
      );
      expect(passes(info)).toBe(0);
      finish(true);
      await vi.advanceTimersByTimeAsync(60_000);
      expect(passes(info)).toBe(1);
      stopJob();
    },
  );

  it('уступает сайту и приёму: ограничитель уплотнения спрашивается перед каждой порцией', async () => {
    const database = new DatabaseSync(await prodLikeDatabase('load.sqlite'));
    database.exec('PRAGMA journal_mode = WAL');
    const info = vi.fn();
    let reason: string | undefined = 'intake';
    vi.useFakeTimers();
    scheduleExpiredPurge(
      database,
      'dry',
      { info, error: vi.fn() },
      { perDay: 0, total: 0, load: () => reason },
    );
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    expect(passes(info)).toBe(0);
    reason = undefined;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(passes(info)).toBe(1);
  });

  it.each([
    [0, 9_600],
    [9_600, 0],
  ])('режим on с пределами %i в сутки и %i всего ничего не запускает', async (perDay, total) => {
    const { info } = watch(await prodLikeDatabase(`zero-${perDay}.sqlite`), 'on', perDay, total);
    await vi.advanceTimersByTimeAsync(60 * 60_000);
    expect(info.mock.calls).toEqual([[{ mode: 'on', perDay, total }, 'expired-purge-stopped']]);
  });

  it.each([' ', '25.12.2026'])('режим on с датой %j не удаляет и пишет отказ', async (before) => {
    const name = before.trim() ? 'bad-date' : 'no-date';
    const { info, error } = watch(await prodLikeDatabase(`${name}.sqlite`), 'on', 5, 5, before);
    await vi.advanceTimersByTimeAsync(3 * 60_000);
    expect(passes(info)).toBe(0);
    expect(error).toHaveBeenCalledWith(
      expect.objectContaining({ reason: expect.stringContaining('cut-off date') }),
      'expired-purge-failed',
    );
  });

  it('итог прохода называет дату, дни снятия и площадки отдельной строкой', async () => {
    const { info } = watch(await prodLikeDatabase('days.sqlite'), 'dry', 0, 0, '2026-12-25');
    await vi.advanceTimersByTimeAsync(3 * 60_000);
    expect(info).toHaveBeenCalledWith(
      { mode: 'dry', before: '2026-12-25', removed: 0, byDay: {}, byPlatform: {} },
      'expired-purge-breakdown',
    );
  });

  it('исчерпав общий предел, останавливается и пишет об этом один раз', async () => {
    const databasePath = await prodLikeDatabase('spent.sqlite');
    const database = new DatabaseSync(databasePath);
    openPurgeState(database, 'on').saveRemoved(Date.now(), 5);
    database.close();
    const { info, error } = watch(databasePath, 'on', 100, 5);
    await vi.advanceTimersByTimeAsync(3 * 24 * 60 * 60_000);
    expect(error).not.toHaveBeenCalled();
    expect(info.mock.calls).toEqual([
      [expect.objectContaining({ mode: 'on', total: 5 }), 'expired-purge-total-reached'],
    ]);
  });
});
