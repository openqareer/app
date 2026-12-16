import { describe, expect, it, vi } from 'vitest';
import { MaintenanceWorker } from './maintenanceWorker';

describe('maintenance memory line', () => {
  it('counts the pool for the memory line off the event loop (B649-4: up to 2.9 s per report)', async () => {
    const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const engine = {
      get poolSize(): number {
        throw new Error('sync count on the loop');
      },
      poolSizeInWorker: () => Promise.resolve(1_151_297),
    };
    const worker = new MaintenanceWorker({ engine: engine as never, log });
    await worker.reportMemory();
    expect(log.info).toHaveBeenCalledWith(
      expect.objectContaining({ poolSize: 1_151_297 }),
      'maintenance-memory',
    );
  });

  it('puts collection sizes next to the heap, so the growing one shows between polls (B761)', async () => {
    const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const engine = {
      poolSize: 3,
      memoryStats: () => ({ sources: 220_000, robotsOrigins: 41_000, robotsChars: 9_000_000 }),
    };
    const worker = new MaintenanceWorker({ engine: engine as never, log });
    await worker.reportMemory();
    expect(log.info).toHaveBeenCalledWith(
      expect.objectContaining({
        collections: expect.objectContaining({
          sources: 220_000,
          robotsOrigins: 41_000,
          inFlight: 0,
        }),
      }),
      'maintenance-memory',
    );
  });

  it('names where the running syncs wait and which heap space grows (B761)', async () => {
    const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const engine = {
      poolSize: 3,
      runningSummary: () => ({
        byStage: { queue_ats: 350 },
        byProvider: {},
        byAge: {},
        queued: {},
      }),
    };
    const worker = new MaintenanceWorker({ engine: engine as never, log });
    await worker.reportMemory();
    expect(log.info).toHaveBeenCalledWith(
      expect.objectContaining({
        running: expect.objectContaining({ byStage: { queue_ats: 350 } }),
        largeObjectSpaceMb: expect.any(Number),
        arrayBuffersMb: expect.any(Number),
      }),
      'maintenance-memory',
    );
  });
});
