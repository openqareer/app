import { describe, expect, it, vi } from 'vitest';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { AdminSourceRegister, type RegisterHost } from './adminSourceRegister';
import { DEFAULT_REGISTER_QUERY } from './adminSourceRegisterQuery';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';

const COUNT = 50_000;

function source(index: number): VacancySourceConfig {
  const id = `src-${String(index).padStart(6, '0')}`;
  return {
    id,
    name: `Company ${String((index * 7919) % COUNT).padStart(6, '0')}`,
    type: 'career_site',
    enabled: true,
    targetUrl: `https://example.com/${id}`,
    refreshIntervalMinutes: 60,
    itemsFoundTotal: index,
    itemsActiveTotal: index,
  };
}

function fakeHost() {
  const sources = new Map(Array.from({ length: COUNT }, (_, i) => [source(i).id, source(i)]));
  const clock = { now: 1_000_000 };
  const listSources = vi.fn(() => Array.from(sources.values()));
  const loadStamps = vi.fn((after: string, limit: number) =>
    after === '' ? [{ sourceId: 'src-000003', lastStatus: 'error' as const }].slice(0, limit) : [],
  );
  const refresh = vi.fn((ids: readonly string[]) => {
    for (const id of ids) sources.get(id)!.lastStatus = 'error';
  });
  const host: RegisterHost = {
    revision: () => 1,
    listSources,
    getSource: (id) => sources.get(id),
    isPaused: (id) => id === 'src-000007',
    loadStamps,
    refresh,
    now: () => clock.now,
    pause: async () => {},
  };
  return { host, sources, clock, listSources, loadStamps, refresh };
}

describe('AdminSourceRegister', () => {
  it('следующая страница не перебирает и не сортирует весь реестр заново', async () => {
    const { host, listSources } = fakeHost();
    const register = new AdminSourceRegister(host);
    const first = await register.query(DEFAULT_REGISTER_QUERY);
    const collator = vi.spyOn(String.prototype, 'localeCompare');
    const second = await register.query(DEFAULT_REGISTER_QUERY);

    expect(second.matched).toBe(first.matched);
    expect(second.matched).toHaveLength(COUNT);
    expect(listSources).toHaveBeenCalledTimes(1);
    expect(collator).not.toHaveBeenCalled();
    collator.mockRestore();
  });

  it('первая сборка уступает цикл событий', async () => {
    const register = new AdminSourceRegister(fakeHost().host);
    let turns = 0;
    let done = false;
    const tick = () => {
      turns += 1;
      if (!done) setImmediate(tick);
    };
    setImmediate(tick);
    await register.query(DEFAULT_REGISTER_QUERY);
    done = true;
    expect(turns).toBeGreaterThan(5);
  });

  it('поиск, фильтр и порядок работают по всему реестру', async () => {
    const register = new AdminSourceRegister(fakeHost().host);
    const found = await register.query({ ...DEFAULT_REGISTER_QUERY, q: 'SRC-049999' });
    expect(found.matched.map((item) => item.id)).toEqual(['src-049999']);
    expect(found.registryTotal).toBe(COUNT);

    const top = await register.query({
      ...DEFAULT_REGISTER_QUERY,
      sort: 'active',
      direction: 'desc',
    });
    expect(top.matched[0]?.itemsActiveTotal).toBe(COUNT - 1);

    const paused = await register.query({ ...DEFAULT_REGISTER_QUERY, status: 'attention' });
    expect(paused.matched.map((item) => item.id)).toEqual(['src-000007']);
  });

  it('устаревшие состояния дочитывает в фоне и только у изменившихся', async () => {
    const { host, clock, loadStamps, refresh } = fakeHost();
    const register = new AdminSourceRegister(host);
    await register.query(DEFAULT_REGISTER_QUERY);
    expect(loadStamps).not.toHaveBeenCalled();

    clock.now += 11 * 60_000;
    await register.query({ ...DEFAULT_REGISTER_QUERY, status: 'attention' });
    await register.settled();
    expect(refresh).toHaveBeenCalledWith(['src-000003']);

    const failing = await register.query({ ...DEFAULT_REGISTER_QUERY, status: 'attention' });
    expect(failing.matched.map((item) => item.id).sort()).toEqual(['src-000003', 'src-000007']);
  });

  it('обычный список и поиск по названию фоновой проход не запускают', async () => {
    const { host, clock, loadStamps } = fakeHost();
    const register = new AdminSourceRegister(host);
    clock.now += 60 * 60_000;
    await register.query(DEFAULT_REGISTER_QUERY);
    await register.query({ ...DEFAULT_REGISTER_QUERY, q: 'company', direction: 'desc' });
    await register.settled();
    expect(loadStamps).not.toHaveBeenCalled();
  });

  it('проход идёт порциями по 100 и 10 с паузой 25 мс перед каждой', async () => {
    const { host, clock, sources } = fakeHost();
    const ids = [...sources.keys()].slice(0, 100);
    const loadStamps = vi.fn((after: string) =>
      after === '' ? ids.map((sourceId) => ({ sourceId, lastStatus: 'degraded' as const })) : [],
    );
    const refresh = vi.fn();
    const pause = vi.fn(async (_ms: number) => {});
    const register = new AdminSourceRegister({ ...host, loadStamps, refresh, pause });
    clock.now += 11 * 60_000;
    await register.query({ ...DEFAULT_REGISTER_QUERY, sort: 'recent' });
    await register.settled();

    expect(loadStamps).toHaveBeenCalledWith('', 100);
    expect(refresh.mock.calls.map(([chunk]) => chunk.length)).toEqual(Array(10).fill(10));
    expect(pause.mock.calls).toEqual(Array(12).fill([25]));
  });

  it('без запросов дольше двух минут встаёт и продолжает с того же места', async () => {
    const { host, clock } = fakeHost();
    const page = (from: number) =>
      Array.from({ length: 100 }, (_, i) => ({ sourceId: source(from + i).id }));
    const loadStamps = vi.fn((after: string) => (after === '' ? page(0) : []));
    const pause = vi.fn(async () => {
      clock.now += 3 * 60_000;
    });
    const register = new AdminSourceRegister({ ...host, loadStamps, refresh: vi.fn(), pause });
    const failing = { ...DEFAULT_REGISTER_QUERY, status: 'attention' as const };
    clock.now += 11 * 60_000;
    await register.query(failing);
    await register.settled();
    expect(loadStamps).toHaveBeenCalledTimes(1);

    await register.query(failing);
    await register.settled();
    expect(loadStamps).toHaveBeenNthCalledWith(2, source(99).id, 100);
  });

  it('движок отдаёт хозяину реестра ревизию и отметки состояний', () => {
    const engine = new MultiSourceVacancyEngine({ sources: [] });
    const before = engine.registryRevision;
    engine.addOrUpdateSource(source(1));
    expect(engine.registryRevision).toBeGreaterThan(before);
    expect(engine.loadSourceStateStamps('', 10)).toEqual([]);
  });
});
