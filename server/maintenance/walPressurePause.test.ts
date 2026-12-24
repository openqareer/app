import { afterEach, describe, expect, it, vi } from 'vitest';
import { MaintenanceWorker } from './maintenanceWorker';
import { createWalPressure, resetWalPressureForTest, untilWalReset } from './walPressure';

const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
const wal = () => createWalPressure({ limitMb: 2_048, log });
afterEach(() => {
  resetWalPressureForTest();
  vi.useRealTimers();
});

function workerWith(intervals = {}) {
  const engine = {
    poolSize: 1,
    clusterKeysReady: true,
    syncDue: vi.fn(async () => []),
    refreshCatalogTotals: vi.fn(async () => ({ clusters: 1 })),
    runCatalogMaintenanceStep: vi.fn(() => ({ processed: 0, pending: 0 })),
    runDescriptionSkillsStep: vi.fn(() => ({ inspected: 0, updated: 0, passFinished: true })),
    getRequestedSourceSyncs: vi.fn(() => []),
  };
  const worker = new MaintenanceWorker({ engine: engine as never, log, intervals });
  return { engine, worker };
}

describe('пауза обслуживания по WAL (B878)', () => {
  it('волна опросов и пересчёт итогов ждут сброса, затем идут как прежде', async () => {
    const { engine, worker } = workerWith();
    const pressure = wal();
    pressure.note(3_000);
    expect(await worker.runSyncWave()).toMatchObject({ skipped: 'wal' });
    worker.refreshCatalogTotals();
    expect(engine.syncDue).not.toHaveBeenCalled();
    expect(engine.refreshCatalogTotals).not.toHaveBeenCalled();
    pressure.note(100);
    worker.refreshCatalogTotals();
    expect(engine.refreshCatalogTotals).toHaveBeenCalledTimes(1);
    await worker.runSyncWave();
    expect(engine.syncDue).toHaveBeenCalledTimes(1);
  });

  it('пишущие шаги по таймеру стоят, ручное обновление источника человеком — нет', async () => {
    vi.useFakeTimers();
    const { engine, worker } = workerWith({
      catalogMs: 100,
      descriptionSkillsMs: 100,
      manualSyncMs: 100,
    });
    const pressure = wal();
    pressure.note(3_000);
    worker.start();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(engine.runCatalogMaintenanceStep).not.toHaveBeenCalled();
    expect(engine.runDescriptionSkillsStep).not.toHaveBeenCalled();
    expect(engine.getRequestedSourceSyncs.mock.calls.length).toBeGreaterThan(5);
    pressure.note(0);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(engine.runCatalogMaintenanceStep).toHaveBeenCalled();
    expect(engine.runDescriptionSkillsStep).toHaveBeenCalled();
    await worker.stop(10);
  });

  it('приём из буфера ждёт: прочитанное остаётся в буфере и пишется после сброса', () => {
    const target = {
      stopping: false,
      clusterKeysReady: true,
      prepareBuffered: vi.fn(),
      noteParked: vi.fn(),
    };
    const gated = untilWalReset(target);
    const pressure = wal();
    expect(gated.clusterKeysReady).toBe(true);
    pressure.note(3_000);
    expect(gated.clusterKeysReady).toBe(false);
    expect(gated.stopping).toBe(false);
    pressure.note(0);
    expect(gated.clusterKeysReady).toBe(true);
    target.clusterKeysReady = false;
    expect(gated.clusterKeysReady).toBe(false);
  });
});
