import { describe, expect, it, vi } from 'vitest';
import type { VacancyPoolStore } from './vacancyPoolStore';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { MemoryVacancyPoolStore } from './memoryVacancyPoolStore';
import { DEFAULT_VACANCY_SOURCES } from './defaultVacancySources';

/**
 * 2026-11-03: the admin showed 41 271 LinkedIn records while the pool held none.
 * The counter was the number persisted by the last successful sync (2026-09-21)
 * and was restored verbatim after the rows had expired.
 */
describe('restored source counters', () => {
  function engineWithState(lastStatus: 'healthy' | 'error', pooledRows: number) {
    const source = DEFAULT_VACANCY_SOURCES.find((s) => s.id === 'src-linkedin-guest')!;
    const pool = new MemoryVacancyPoolStore();
    pool.saveSourceState({
      sourceId: source.id,
      lastSyncAt: '2026-09-21T21:58:19.537Z',
      lastStatus,
      itemsFoundTotal: 41_271,
      itemsActiveTotal: 41_271,
    });
    const original = pool.countSourceSlice.bind(pool);
    pool.countSourceSlice = (id: string) =>
      id === source.id ? { total: pooledRows, active: pooledRows } : original(id);
    const engine = new MultiSourceVacancyEngine({ sources: [{ ...source }], pool });
    return engine.getSources().find((s) => s.id === source.id)!;
  }

  it('failing source: counters come from the live slice, not the stale snapshot', () => {
    const restored = engineWithState('error', 0);
    expect(restored.itemsFoundTotal).toBe(0);
    expect(restored.itemsActiveTotal).toBe(0);
  });

  it('healthy source keeps the persisted snapshot (no extra reads at start)', () => {
    const restored = engineWithState('healthy', 0);
    expect(restored.itemsActiveTotal).toBe(41_271);
  });
});

/**
 * B761 16.12: на старте прода один такой подсчёт по SQLite держал цикл 10–15 с. Хранилище с
 * потоком чтения считает срез в нём, а площадка до ответа помечена «считаем».
 */
describe('restored source counters counted off the loop (B761)', () => {
  const id = 'src-linkedin-guest';

  function rig(slice: () => Promise<{ total: number; active: number }>) {
    const source = DEFAULT_VACANCY_SOURCES.find((s) => s.id === id)!;
    const pool = new MemoryVacancyPoolStore() as MemoryVacancyPoolStore &
      Pick<VacancyPoolStore, 'countSourceSliceAsync'>;
    pool.saveSourceState({
      sourceId: id,
      lastSyncAt: '2026-09-21T21:58:19.537Z',
      lastStatus: 'error',
      itemsFoundTotal: 41_271,
      itemsActiveTotal: 41_271,
    });
    pool.countSourceSlice = () => {
      throw new Error('synchronous count at start');
    };
    pool.countSourceSliceAsync = slice;
    const engine = new MultiSourceVacancyEngine({ sources: [{ ...source }], pool });
    return { engine, source: () => engine.getSource(id)! };
  }

  const settle = () => new Promise((resolve) => setImmediate(resolve));

  it('is marked pending until the count arrives, then shows it', async () => {
    let release: (value: { total: number; active: number }) => void = () => {};
    const t = rig(() => new Promise((resolve) => (release = resolve)));
    expect(t.source().countsPending).toBe(true);
    await settle();
    release({ total: 7, active: 3 });
    await settle();
    expect(t.source()).toMatchObject({ itemsFoundTotal: 7, itemsActiveTotal: 3 });
    expect(t.source().countsPending).toBeUndefined();
  });

  it('a re-read shows the last counted numbers while it counts again', async () => {
    const t = rig(async () => ({ total: 7, active: 3 }));
    await settle();
    t.engine.refreshPersistedSourceState([id]);
    expect(t.source()).toMatchObject({ itemsFoundTotal: 7, itemsActiveTotal: 3 });
    expect(t.source().countsPending).toBeUndefined();
  });

  it('a failed count stays pending and the next re-read tries again', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const slice = vi.fn<() => Promise<{ total: number; active: number }>>();
    slice.mockRejectedValueOnce(new Error('busy')).mockResolvedValue({ total: 7, active: 3 });
    const t = rig(slice);
    await settle();
    expect(t.source().countsPending).toBe(true);
    expect(warn).toHaveBeenCalledTimes(1);
    t.engine.refreshPersistedSourceState([id]);
    await settle();
    expect(t.source()).toMatchObject({ itemsFoundTotal: 7, itemsActiveTotal: 3 });
    warn.mockRestore();
  });
});
