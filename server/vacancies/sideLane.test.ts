import { describe, expect, it } from 'vitest';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { minutesSinceRead, pickSideLane, sideLaneEnabled } from './sideLane';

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
});
