import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { readWorkerStats } from '../data/readInWorker';
import { SYNC_SLICE_LIMIT, SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { freshnessWindow } from './vacancyPoolQuery';

/**
 * B761 (вторая правка): счёт среза площадки и размер пула читались в цикле событий и
 * держали его по 10–17 с (прод 15.12, 13:46 и 14:14). Теперь они идут в потоке чтения;
 * число должно совпасть с полным пересчётом на любом шаге жизни среза.
 */
const directories: string[] = [];
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  stores.splice(0).forEach((store) => store.close());
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

function openStore(): SqliteVacancyPoolStore {
  const directory = mkdtempSync(join(tmpdir(), 'slice-count-'));
  directories.push(directory);
  const store = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  stores.push(store);
  return store;
}

function card(id: string, sourceId: string): UnifiedVacancy {
  const publishedAt = new Date().toISOString();
  return {
    id,
    fingerprint: `fp-${id}`,
    title: 'Role',
    company: 'Company',
    description: '',
    requiredSkills: [],
    url: `https://example.test/${id}`,
    provenance: {
      sourceType: 'json_api',
      sourceId,
      sourceUrl: `https://example.test/${id}`,
      observedAt: publishedAt,
    },
    publishedAt,
    status: 'active',
  };
}

async function expectSame(
  store: SqliteVacancyPoolStore,
  sourceIds: readonly string[],
): Promise<void> {
  for (const id of sourceIds) {
    expect(await store.countSourceSliceAsync(id)).toEqual(store.countSourceSlice(id));
  }
  expect(await store.countVacanciesInWorker(freshnessWindow())).toBe(
    store.countVacancies(freshnessWindow()),
  );
}

describe('B761: счёт среза в потоке чтения совпадает с полным пересчётом', () => {
  it('добавление, закрытие и смена площадки', async () => {
    const store = openStore();
    await expectSame(store, ['a', 'b']);

    store.replaceSourceSlice('a', [card('a1', 'a'), card('a2', 'a'), card('a3', 'a')]);
    store.replaceSourceSlice('b', [card('b1', 'b')]);
    await expectSame(store, ['a', 'b']);
    expect(await store.countSourceSliceAsync('a')).toEqual({ total: 3, active: 3 });

    store.markExpired(['a2'], new Date().toISOString());
    await expectSame(store, ['a', 'b']);
    expect((await store.countSourceSliceAsync('a')).total).toBe(2);

    // «Смена площадки»: прежнее объявление теперь отдаёт другая площадка.
    store.replaceSourceSlice('b', [card('a1', 'b'), card('b1', 'b')]);
    await expectSame(store, ['a', 'b']);
  });

  it('площадка без записей даёт нули', async () => {
    const store = openStore();
    expect(await store.countSourceSliceAsync('none')).toEqual({ total: 0, active: 0 });
  });
});

describe('B761: малый срез считается сразу, большой — в потоке', () => {
  const many = (sourceId: string, count: number, prefix = sourceId): UnifiedVacancy[] =>
    Array.from({ length: count }, (_, i) => card(`${prefix}${i}`, sourceId));

  it('срез до предела не заводит поток, больший предела заводит', async () => {
    const store = openStore();
    store.replaceSourceSlice('small', many('small', SYNC_SLICE_LIMIT));
    store.replaceSourceSlice('large', many('large', SYNC_SLICE_LIMIT + 1));
    const before = readWorkerStats().started;
    expect(await store.countSourceSliceAsync('small')).toEqual({
      total: SYNC_SLICE_LIMIT,
      active: SYNC_SLICE_LIMIT,
    });
    expect(readWorkerStats().started).toBe(before);
    expect(await store.countSourceSliceAsync('large')).toEqual({
      total: SYNC_SLICE_LIMIT + 1,
      active: SYNC_SLICE_LIMIT + 1,
    });
    expect(readWorkerStats().started).toBe(before + 1);
  });

  it('большая площадка: добавление, закрытие и смена площадки совпадают с полным пересчётом', async () => {
    const store = openStore();
    store.replaceSourceSlice('big', many('big', 60));
    store.replaceSourceSlice('other', many('other', 3));
    await expectSame(store, ['big', 'other']);
    store.markExpired(['big0', 'big1', 'big2'], new Date().toISOString());
    await expectSame(store, ['big', 'other']);
    expect((await store.countSourceSliceAsync('big')).total).toBe(57);
    store.replaceSourceSlice('other', [...many('other', 3), card('big10', 'other')]);
    await expectSame(store, ['big', 'other']);
  });
});

describe('B761: движок не читает срез в цикле событий', () => {
  it('приём улова и размер пула идут через поток, синхронный счёт не вызывается', async () => {
    const store = openStore();
    const calls: string[] = [];
    store.countSourceSlice = () => {
      calls.push('countSourceSlice');
      return { total: -1, active: -1 };
    };
    const countVacancies = store.countVacancies.bind(store);
    store.countVacancies = (window) => {
      calls.push('countVacancies');
      return countVacancies(window);
    };
    const engine = new MultiSourceVacancyEngine({
      sources: [
        {
          id: 'src-test',
          name: 'Test',
          type: 'json_api',
          url: 'https://example.test/feed',
          enabled: true,
          pollIntervalMinutes: 60,
        },
      ] as never,
      pool: store,
    });
    calls.length = 0;
    const kept = await (
      engine as unknown as {
        acceptReading(
          source: unknown,
          fetched: readonly UnifiedVacancy[],
          nowMs: number,
        ): Promise<{ kept: number }>;
      }
    ).acceptReading(
      engine.getSources()[0],
      [card('t1', 'src-test'), card('t2', 'src-test')],
      Date.now(),
    );
    expect(kept.kept).toBe(2);
    expect(engine.getSources()[0]!.itemsFoundTotal).toBe(2);
    expect(await engine.poolSizeInWorker()).toBe(2);
    expect(calls).toEqual([]);
  });
});
