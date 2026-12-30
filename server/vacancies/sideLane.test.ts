import { afterEach, describe, expect, it, vi } from 'vitest';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { minutesSinceRead, pickSideLane, sideLaneEnabled, splitLanes } from './sideLane';

const NOW = Date.parse('2026-12-24T12:00:00.000Z');
const source = (id: string, minutesAgo: number, refresh = 60) =>
  ({
    id,
    refreshIntervalMinutes: refresh,
    lastSyncAt: new Date(NOW - minutesAgo * 60_000).toISOString(),
  }) as VacancySourceConfig;

describe('боковая полоса площадок', () => {
  const ready = [
    source('src-fh-jobtech', 70),
    source('src-fh-eures', 50, 15),
    source('src-himalayas-api', 100),
    source('ats-greenhouse-acme', 900),
  ];

  it('берёт две самые просроченные и чужие не трогает', () => {
    expect(pickSideLane(ready, []).map(({ id }) => id)).toEqual([
      'src-himalayas-api',
      'src-fh-eures',
    ]);
  });

  it('идущее чтение занимает место', () => {
    expect(pickSideLane(ready, ['src-fh-jobtech', 'ats-x']).map(({ id }) => id)).toEqual([
      'src-himalayas-api',
    ]);
    expect(pickSideLane(ready, ['src-trudvsem', 'src-fh-jobtech'])).toEqual([]);
  });

  it('многочасовое чтение MyCareersFuture занимает своё место, а не общее', () => {
    expect(pickSideLane(ready, ['src-fh-mycareersfuture']).map(({ id }) => id)).toEqual([
      'src-himalayas-api',
      'src-fh-eures',
    ]);
    const mcf = source('src-fh-mycareersfuture', 500);
    const busy = ['src-trudvsem', 'src-fh-jobtech'];
    expect(pickSideLane([...ready, mcf], busy)).toEqual([mcf]);
    expect(pickSideLane([mcf], ['src-fh-mycareersfuture'])).toEqual([]);
  });

  it('выключатель и минуты с прошлого чтения', () => {
    expect(sideLaneEnabled({})).toBe(true);
    expect(sideLaneEnabled({ OPENQAREER_PLATFORM_LANE: 'off' })).toBe(false);
    expect(minutesSinceRead(source('src-fh-eures', 25), NOW)).toBe(25);
    expect(minutesSinceRead({ id: 'src-fh-eures' } as VacancySourceConfig, NOW)).toBeNull();
  });
});

describe('OPENQAREER_PLATFORM_LANE=off', () => {
  afterEach(() => void vi.unstubAllEnvs());
  const mcf = source('src-fh-mycareersfuture', 500);
  const others = [
    source('src-trudvsem', 500),
    source('src-fh-jobtech', 500),
    source('src-fh-eures', 500),
    source('src-himalayas-api', 500),
  ];
  const ids = (list: readonly VacancySourceConfig[]) => list.map(({ id }) => id);

  it('своё место остаётся только у MyCareersFuture, остальные идут в общую волну', () => {
    const lanes = splitLanes([...others, mcf], [], false);
    expect(ids(lanes.side)).toEqual([mcf.id]);
    expect(ids(lanes.queued)).toEqual(ids(others));
  });

  it('пока чтение идёт, второе не начинается', () => {
    const lanes = splitLanes([mcf], [mcf.id], false);
    expect(lanes.side).toEqual([]);
    expect(lanes.queued).toEqual([]);
  });

  it('без порций боковая полоса пустая, MyCareersFuture в общей волне', () => {
    vi.stubEnv('OPENQAREER_MCF_PARTS', 'off');
    const lanes = splitLanes([...others, mcf], [], false);
    expect(lanes.side).toEqual([]);
    expect(ids(lanes.queued)).toEqual(ids([...others, mcf]));
  });
});

describe('полоса в такте', () => {
  const config = (id: string): VacancySourceConfig => ({
    id,
    name: id,
    type: 'json_api',
    enabled: true,
    targetUrl: `https://${id}.example.com/jobs`,
    refreshIntervalMinutes: 60,
    itemsFoundTotal: 0,
    itemsActiveTotal: 0,
  });

  it('такт не ждёт долгое чтение, место запоминается после записи', async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const committed: string[] = [];
    const engine = new MultiSourceVacancyEngine({
      sources: [config('src-fh-jobtech'), config('ats-greenhouse-acme')],
      fetcher: async (source) => {
        if (source.id !== 'src-fh-jobtech') return [];
        await gate;
        return { vacancies: [], partial: true, commit: () => committed.push(source.id) };
      },
    });

    const outcomes = await engine.syncDue();
    expect(outcomes.map((o) => o.sourceId)).toEqual(['ats-greenhouse-acme']);
    expect(committed).toEqual([]);

    release();
    const side = await engine.sideReads();
    expect(side).toMatchObject([
      { sourceId: 'src-fh-jobtech', status: 'healthy', sinceMinutes: null },
    ]);
    expect(committed).toEqual(['src-fh-jobtech']);
  });

  it('чтения такта видны сразу после вызова: обслуживание забирает их, не дожидаясь выбора', async () => {
    const engine = new MultiSourceVacancyEngine({
      sources: [config('src-fh-jobtech')],
      fetcher: async () => [],
    });

    const wave = engine.syncDue();
    const side = engine.sideReads();

    expect((await side).map((o) => o.sourceId)).toEqual(['src-fh-jobtech']);
    expect(await wave).toEqual([]);
  });
});
