import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { composeVacancyEngine } from '../vacancies/composeVacancyEngine';
import { MaintenanceWorker, type MaintenanceLog } from './maintenanceWorker';
import { timeBudget } from '../../shared/testing/timeBudget';

const silentLog = (): MaintenanceLog => ({
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
});

const stats = (deferred: number) => ({
  selected: 1,
  synced: 1,
  errors: 0,
  timedOut: 0,
  deferred,
  durationMs: 1,
});

describe('MaintenanceWorker: следующий такт не ждёт таймера (B903)', () => {
  const directories: string[] = [];
  afterEach(() => {
    vi.restoreAllMocks();
    for (const directory of directories.splice(0))
      rmSync(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  });

  const compose = () => {
    const directory = mkdtempSync(join(tmpdir(), 'maintenance-worker-'));
    directories.push(directory);
    return composeVacancyEngine({
      databasePath: join(directory, 'db.sqlite'),
      fetchRobots: async () => ({ status: 0, body: null }),
      fetcher: async () => [],
      recluster: { mode: 'off' },
    });
  };

  it('starts the next wave while the previous one left channels waiting', async () => {
    const composed = compose();
    const syncDue = vi.spyOn(composed.engine, 'syncDue').mockResolvedValue([]);
    vi.spyOn(composed.engine, 'getLastTickStats')
      .mockReturnValueOnce(stats(5))
      .mockReturnValue(stats(0));
    const worker = new MaintenanceWorker({ engine: composed.engine, log: silentLog() });
    await worker.restore();
    await worker.runSyncWave();
    await vi.waitFor(() => expect(syncDue).toHaveBeenCalledTimes(2), { timeout: 5_000 });
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    expect(syncDue).toHaveBeenCalledTimes(2);
    await worker.stop();
    composed.close();
  }, timeBudget(60_000));

  it('a stopped worker drops the pending wave', async () => {
    const composed = compose();
    const syncDue = vi.spyOn(composed.engine, 'syncDue').mockResolvedValue([]);
    vi.spyOn(composed.engine, 'getLastTickStats').mockReturnValue(stats(5));
    const worker = new MaintenanceWorker({ engine: composed.engine, log: silentLog() });
    await worker.restore();
    await worker.runSyncWave();
    await worker.stop();
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    expect(syncDue).toHaveBeenCalledTimes(1);
    composed.close();
  }, timeBudget(60_000));
});
