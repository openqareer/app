import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../app';
import { config as baseConfig, noSessions } from '../appTestHarness';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { openSideTablesForPurgeTest } from '../routes/accountPurgeTestHarness';
import { scheduleExpiredPurge } from './expiredPurgeSchedule';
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
  await app.close();
  candidateStore.close();
  return databasePath;
}

function watch(databasePath: string) {
  const database = new DatabaseSync(databasePath);
  database.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 0;');
  const info = vi.fn();
  const error = vi.fn();
  vi.useFakeTimers();
  scheduleExpiredPurge(database, 'dry', { info, error });
  return { info, error };
}

describe('расписание чистки (B878)', () => {
  it('на базе как на проде пробный проход доходит до итога без сбоев', async () => {
    const { info, error } = watch(await prodLikeDatabase('clean.sqlite'));
    await vi.advanceTimersByTimeAsync(11 * 60_000);
    expect(error.mock.calls).toEqual([]);
    expect(info).toHaveBeenCalledWith(
      expect.objectContaining({ mode: 'dry', missingTables: [] }),
      'expired-purge-pass',
    );
  });

  it('первый шаг — через две минуты: выкатки перезапускают обслуживание часто', async () => {
    const { info } = watch(await prodLikeDatabase('early.sqlite'));
    await vi.advanceTimersByTimeAsync(3 * 60_000);
    expect(info).toHaveBeenCalledWith(expect.anything(), 'expired-purge-pass');
  });

  it('занятую базу пишет кодом и шагом и пробует снова через минуту', async () => {
    const databasePath = await prodLikeDatabase('busy.sqlite');
    const { info, error } = watch(databasePath);
    const writer = new DatabaseSync(databasePath);
    writer.exec('BEGIN IMMEDIATE');
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    expect(error).toHaveBeenCalledWith(
      expect.objectContaining({ sqliteCode: 5, stage: 'cursor-save', reason: undefined }),
      'expired-purge-failed',
    );
    writer.exec('ROLLBACK');
    writer.close();
    await vi.advanceTimersByTimeAsync(61_000);
    expect(info).toHaveBeenCalledWith(expect.anything(), 'expired-purge-pass');
  });
});
