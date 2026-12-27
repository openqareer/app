import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildMultiSourceFetcher } from './multiSourceFetcher';
import type { VacancySourceConfig } from './types';

const refuse = async (): Promise<never> => {
  throw new Error('not used');
};

const board: VacancySourceConfig = {
  id: 'ats-jobappnetwork-19424',
  name: 'JobAppNetwork',
  type: 'json_api',
  targetUrl: 'https://apply.jobappnetwork.com/clients/19424',
  isEnabled: true,
  rateLimitPerMinute: 6,
  intervalMinutes: 60,
  lastStatus: 'idle',
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
  createdAt: '2026-12-27T00:00:00.000Z',
};

const row = (id: number) => ({
  _source: { jobId: id, positionType: 'Cook', title: `Cook ${id}`, address: { city: 'Austin' } },
});

describe('JobAppNetwork: страницы списка', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('просит постоянный порядок по jobId, иначе соседние страницы повторяют вакансии', async () => {
    const bodies: Array<{ from: number; sort?: unknown }> = [];
    vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as { from: number; sort?: unknown };
      bodies.push(body);
      const hits = body.from === 0 ? Array.from({ length: 100 }, (_, i) => row(i)) : [row(100)];
      return new Response(JSON.stringify({ hits: { total: 101, hits } }), { status: 200 });
    });
    const fetcher = buildMultiSourceFetcher(refuse, refuse, undefined, {
      sleep: async () => {},
      now: () => 0,
    });

    const reading = await fetcher(board);

    expect(bodies.map(({ from }) => from)).toEqual([0, 100]);
    for (const body of bodies) expect(body.sort).toEqual([{ jobId: 'asc' }]);
    expect(Array.isArray(reading)).toBe(true);
    expect(reading).toHaveLength(101);
  });
});
