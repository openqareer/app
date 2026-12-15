import { describe, expect, it, vi } from 'vitest';
import { MaintenanceWorker } from './maintenanceWorker';

/**
 * B761: размер пула нужен только журналу. Сбой потока чтения не должен отклонять волну,
 * восстановление и переключение паузы по памяти.
 */
const outcome = { sourceId: 'a', status: 'healthy', fetched: 2, kept: 2 };

function setup(poolSizeInWorker: () => Promise<number>) {
  const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  const engine = {
    getSources: () => [{ id: 'a' }],
    clusterKeysReady: true,
    poolSize: 7,
    poolSizeInWorker,
    syncDue: () => Promise.resolve([outcome]),
    restoreAsync: () => Promise.resolve({ restored: 5 }),
  };
  return { log, worker: new MaintenanceWorker({ engine: engine as never, log }) };
}

describe('B761: сбой подсчёта размера пула', () => {
  const failing = () => Promise.reject(new Error('read worker exited'));

  it('волна заканчивается, в журнал идёт null', async () => {
    const { log, worker } = setup(failing);
    await expect(worker.runSyncWave()).resolves.toMatchObject({ synced: 1, kept: 2 });
    expect(log.info).toHaveBeenCalledWith(
      expect.objectContaining({ synced: 1, poolSize: null }),
      'multi-source-sync-completed',
    );
  });

  it('восстановление заканчивается', async () => {
    const { log, worker } = setup(failing);
    await expect(worker.restore()).resolves.toEqual({ restored: 5 });
    expect(log.info).toHaveBeenCalledWith(
      expect.objectContaining({ restored: 5, poolSize: null }),
      'maintenance-restored',
    );
  });
});
