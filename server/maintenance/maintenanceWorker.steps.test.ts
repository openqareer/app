import { describe, expect, it, vi } from 'vitest';
import {
  DESCRIPTION_SKILLS_STEP_CHUNK,
  MaintenanceWorker,
  type MaintenanceLog,
} from './maintenanceWorker';

function silentLog(): MaintenanceLog & { entries: Array<{ level: string; msg: string }> } {
  const entries: Array<{ level: string; msg: string }> = [];
  const push = (level: string) => (_: unknown, msg: string) => {
    entries.push({ level, msg });
  };
  return { entries, info: push('info'), warn: push('warn'), error: push('error') };
}

describe('MaintenanceWorker title model step (B267 S4)', () => {
  const engineStub = {} as unknown as ConstructorParameters<typeof MaintenanceWorker>[0]['engine'];

  it('writes the bounded model report and daily-cap event', async () => {
    const entries: Array<{ context: Record<string, unknown>; msg: string }> = [];
    const log: MaintenanceLog = {
      info: (context, msg) => entries.push({ context, msg }),
      warn: (context, msg) => entries.push({ context, msg }),
      error: (context, msg) => entries.push({ context, msg }),
    };
    const worker = new MaintenanceWorker({
      engine: engineStub,
      log,
      titleModel: {
        run: async () => ({
          batches: 1,
          parsed: 12,
          refused: 1,
          frozen: 0,
          callsToday: 2000,
          dailyCapReached: true,
          ms: 15,
        }),
      },
    });

    await worker.runTitleModelStep();

    expect(entries.map((entry) => entry.msg)).toEqual([
      'title-model-daily-cap-reached',
      'title-model-step',
    ]);
    expect(entries[1]?.context).toMatchObject({ batches: 1, parsed: 12, callsToday: 2000 });
  });

  it('does not run a model step when it was not configured', async () => {
    const log = silentLog();
    const worker = new MaintenanceWorker({ engine: engineStub, log });

    await worker.runTitleModelStep();

    expect(log.entries).toEqual([]);
  });
});

describe('MaintenanceWorker description skills step (B307)', () => {
  it('вызывает runDescriptionSkillsStep и логирует результат при наличии обновлений', () => {
    const log = silentLog();
    const mockStep = vi.fn().mockReturnValue({ inspected: 5, updated: 2, passFinished: false });
    const engine = {
      runDescriptionSkillsStep: mockStep,
    } as unknown as ConstructorParameters<typeof MaintenanceWorker>[0]['engine'];

    const worker = new MaintenanceWorker({ engine, log });
    const result = worker.runDescriptionSkillsStep();

    expect(mockStep).toHaveBeenCalledWith(DESCRIPTION_SKILLS_STEP_CHUNK);
    expect(result).toEqual({ inspected: 5, updated: 2, passFinished: false });
    expect(log.entries).toEqual([{ level: 'info', msg: 'vacancy-description-skills-tick' }]);
  });

  it('не логирует пустой такт без обновлений', () => {
    const log = silentLog();
    const mockStep = vi.fn().mockReturnValue({ inspected: 5, updated: 0, passFinished: false });
    const engine = {
      runDescriptionSkillsStep: mockStep,
    } as unknown as ConstructorParameters<typeof MaintenanceWorker>[0]['engine'];

    const worker = new MaintenanceWorker({ engine, log });
    const result = worker.runDescriptionSkillsStep();

    expect(mockStep).toHaveBeenCalledWith(DESCRIPTION_SKILLS_STEP_CHUNK);
    expect(result).toEqual({ inspected: 5, updated: 0, passFinished: false });
    expect(log.entries).toEqual([]);
  });
});

describe('MaintenanceWorker Workday description step (B535)', () => {
  function workerWith(step: ReturnType<typeof vi.fn>) {
    const log = silentLog();
    const engine = {
      runWorkdayDescriptionStep: step,
    } as unknown as ConstructorParameters<typeof MaintenanceWorker>[0]['engine'];
    return { log, worker: new MaintenanceWorker({ engine, log }) };
  }

  it('logs a tick that asked the sources for text', async () => {
    const report = { requested: 4, loaded: 3, gone: 1, failed: 0 };
    const { log, worker } = workerWith(vi.fn().mockResolvedValue(report));
    expect(await worker.runWorkdayDescriptionStep()).toEqual(report);
    expect(log.entries).toEqual([{ level: 'info', msg: 'vacancy-workday-description-tick' }]);
  });

  it('stays quiet on an empty tick and logs a failure without throwing', async () => {
    const empty = workerWith(
      vi.fn().mockResolvedValue({ requested: 0, loaded: 0, gone: 0, failed: 0 }),
    );
    await empty.worker.runWorkdayDescriptionStep();
    expect(empty.log.entries).toEqual([]);

    const broken = workerWith(vi.fn().mockRejectedValue(new Error('db')));
    expect(await broken.worker.runWorkdayDescriptionStep()).toBeUndefined();
    expect(broken.log.entries).toEqual([
      { level: 'error', msg: 'vacancy-workday-description-failed' },
    ]);
  });
});

describe('MaintenanceWorker hh catalog text step (B535)', () => {
  it('logs a tick with requests and survives a failing step', async () => {
    const log = silentLog();
    const report = { requested: 3, loaded: 2, retired: 1, failed: 0 };
    const engine = {
      runHhCatalogTextStep: vi
        .fn()
        .mockResolvedValueOnce(report)
        .mockRejectedValueOnce(new Error('db')),
    } as unknown as ConstructorParameters<typeof MaintenanceWorker>[0]['engine'];
    const worker = new MaintenanceWorker({ engine, log });
    expect(await worker.runHhCatalogTextStep()).toEqual(report);
    expect(await worker.runHhCatalogTextStep()).toBeUndefined();
    expect(log.entries).toEqual([
      { level: 'info', msg: 'vacancy-hh-catalog-text-tick' },
      { level: 'error', msg: 'vacancy-hh-catalog-text-failed' },
    ]);
  });
});

describe('MaintenanceWorker catalog totals (B485)', () => {
  it('после волны пересчитывает итоги каталога не чаще раза в 15 минут', async () => {
    let now = Date.parse('2026-10-07T06:12:00.000Z');
    const refresh = vi.fn().mockReturnValue({ clusters: 10 });
    const engine = {
      clusterKeysReady: true,
      poolSize: 0,
      syncDue: vi.fn().mockResolvedValue([]),
      refreshCatalogTotals: refresh,
    } as unknown as ConstructorParameters<typeof MaintenanceWorker>[0]['engine'];
    const worker = new MaintenanceWorker({ engine, log: silentLog(), now: () => now });
    await worker.runSyncWave();
    now += 60_000;
    await worker.runSyncWave();
    now += 15 * 60_000;
    await worker.runSyncWave();
    expect(refresh).toHaveBeenCalledTimes(2);
    expect(refresh).toHaveBeenNthCalledWith(1, '2026-10-07T06:12:00.000Z');
  });

  it('итоги каталога пишутся без ожидания волны и попадают в журнал (B510)', () => {
    const now = Date.parse('2026-10-22T00:10:00.000Z');
    const log = silentLog();
    const refresh = vi.fn().mockReturnValue({ clusters: 710_000 });
    const engine = { refreshCatalogTotals: refresh } as unknown as ConstructorParameters<
      typeof MaintenanceWorker
    >[0]['engine'];
    const worker = new MaintenanceWorker({ engine, log, now: () => now });
    worker.refreshCatalogTotals();
    worker.refreshCatalogTotals();
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(log.entries).toEqual([{ level: 'info', msg: 'vacancy-catalog-totals-written' }]);
  });

  it('ждёт итоги, посчитанные порциями, и не запускает второй расчёт поверх', async () => {
    let now = Date.parse('2026-11-09T10:00:00.000Z');
    const log = silentLog();
    let finish: (value: { clusters: number }) => void = () => {};
    const refresh = vi.fn().mockReturnValue(
      new Promise<{ clusters: number }>((done) => {
        finish = done;
      }),
    );
    const engine = { refreshCatalogTotals: refresh } as unknown as ConstructorParameters<
      typeof MaintenanceWorker
    >[0]['engine'];
    const worker = new MaintenanceWorker({ engine, log, now: () => now });
    worker.refreshCatalogTotals();
    now += 20 * 60_000;
    worker.refreshCatalogTotals();
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(log.entries).toEqual([]);
    finish({ clusters: 7 });
    await new Promise((done) => setTimeout(done, 0));
    expect(log.entries).toEqual([{ level: 'info', msg: 'vacancy-catalog-totals-written' }]);
  });

  it('старт со свежими итогами в базе их не пересчитывает, а срок идёт от расчёта', () => {
    let now = Date.parse('2026-11-05T20:10:00.000Z');
    const refresh = vi.fn().mockReturnValue({ clusters: 10 });
    const engine = {
      refreshCatalogTotals: refresh,
      getCatalogTotals: () => ({ computedAt: '2026-11-05T20:00:00.000Z' }),
    } as unknown as ConstructorParameters<typeof MaintenanceWorker>[0]['engine'];
    const worker = new MaintenanceWorker({ engine, log: silentLog(), now: () => now });
    worker.refreshCatalogTotals();
    expect(refresh).not.toHaveBeenCalled();
    now = Date.parse('2026-11-05T20:15:00.000Z');
    worker.refreshCatalogTotals();
    expect(refresh).toHaveBeenCalledOnce();
  });

  it.each([
    ['просроченные', { computedAt: '2026-11-05T19:00:00.000Z' }],
    ['с испорченным временем', { computedAt: 'не дата' }],
    ['отсутствующие', undefined],
  ])('%s итоги в базе пересчитываются сразу', (_name, stored) => {
    const now = Date.parse('2026-11-05T20:10:00.000Z');
    const refresh = vi.fn().mockReturnValue({ clusters: 10 });
    const engine = {
      refreshCatalogTotals: refresh,
      getCatalogTotals: () => stored,
    } as unknown as ConstructorParameters<typeof MaintenanceWorker>[0]['engine'];
    new MaintenanceWorker({ engine, log: silentLog(), now: () => now }).refreshCatalogTotals();
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('сбой пересчёта итогов пишется в журнал и не роняет волну', async () => {
    const log = silentLog();
    const engine = {
      clusterKeysReady: true,
      poolSize: 0,
      syncDue: vi.fn().mockResolvedValue([]),
      refreshCatalogTotals: () => {
        throw new Error('locked');
      },
    } as unknown as ConstructorParameters<typeof MaintenanceWorker>[0]['engine'];
    const worker = new MaintenanceWorker({ engine, log });
    await expect(worker.runSyncWave()).resolves.toMatchObject({ synced: 0 });
    expect(log.entries).toContainEqual({ level: 'warn', msg: 'vacancy-catalog-totals-failed' });
  });
});
