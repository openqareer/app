import { describe, expect, it } from 'vitest';
import {
  companyLanePerHost,
  pickCompanyLane,
  pickWave,
  type ChannelTier,
  laneOrderMs,
  restsFruitless,
} from './syncWave';

const items = (tier: ChannelTier, n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `t${tier}-${i}`, tier }));

describe('pickWave (B622)', () => {
  it('aggregators get their seats even behind hundreds of company channels', () => {
    const wave = pickWave([...items(1, 300), ...items(3, 5)], 12, (x) => x.tier);
    expect(wave).toHaveLength(12);
    expect(wave.filter((x) => x.tier === 3)).toHaveLength(3);
    expect(wave.filter((x) => x.tier === 1)).toHaveLength(9);
  });

  it('unused seats go to whoever is due, in order', () => {
    const wave = pickWave([...items(1, 2), ...items(3, 20)], 12, (x) => x.tier);
    expect(wave.filter((x) => x.tier === 1)).toHaveLength(2);
    expect(wave.filter((x) => x.tier === 3)).toHaveLength(10);
  });
});

describe('B628 — company lane', () => {
  const item = (id: string, host: string) => ({ id, host });
  it('takes up to the limit with at most perHost sources per host, keeping order', () => {
    const sorted = [
      item('g1', 'gh'),
      item('g2', 'gh'),
      item('g3', 'gh'),
      item('a1', 'acme.io'),
      item('g4', 'gh'),
      item('b1', 'beta.io'),
    ];
    const picked = pickCompanyLane(sorted, 4, 2, (s) => s.host).map((s) => s.id);
    expect(picked).toEqual(['g1', 'g2', 'a1', 'b1']);
  });
  it('returns [] for a zero limit', () => {
    expect(pickCompanyLane([item('x', 'h')], 0, 3, (s) => s.host)).toEqual([]);
  });
});

describe('companyLanePerHost (B628 throughput)', () => {
  it('a public ATS API is limited per service, not like a corporate site', () => {
    expect(companyLanePerHost('boards-api.greenhouse.io')).toBe(16);
    expect(companyLanePerHost('api.lever.co')).toBe(16);
    expect(companyLanePerHost('api.ashbyhq.com')).toBe(16);
    expect(companyLanePerHost('www.example.com')).toBe(3);
  });
  it('pickCompanyLane accepts a per-host limit function', () => {
    const sorted = Array.from({ length: 20 }, (_, i) => ({
      id: `g${i}`,
      host: 'boards-api.greenhouse.io',
    }));
    expect(pickCompanyLane(sorted, 96, companyLanePerHost, (s) => s.host)).toHaveLength(16);
  });
});

describe('B903 — lane throughput', () => {
  it('the lane takes three times the old 96 channels per tick', async () => {
    const { COMPANY_LANE_LIMIT } = await import('./syncWave');
    expect(COMPANY_LANE_LIMIT).toBe(288);
  });

  it('single-host ATS services get a careful 8, not the corporate-site 3 and not the API-service 16', () => {
    for (const host of [
      'recruiting.paylocity.com',
      'join.com',
      'recruitingbypaycor.com',
      'workforcenow.adp.com',
      'careers.hireology.com',
      'recruit.zoho.com',
    ]) {
      expect(companyLanePerHost(host)).toBe(8);
    }
    expect(companyLanePerHost('www.example.com')).toBe(3);
  });

  it('failing channels yield seats to healthy ones but keep a reserved share', async () => {
    const { pickCompanyLaneWithRetries, FAILING_LANE_RESERVE } = await import('./syncWave');
    const healthy = Array.from({ length: 400 }, (_, i) => ({
      id: `h${i}`,
      host: `h${i}.io`,
      bad: false,
    }));
    const failing = Array.from({ length: 100 }, (_, i) => ({
      id: `f${i}`,
      host: `f${i}.io`,
      bad: true,
    }));
    const picked = pickCompanyLaneWithRetries(
      [...failing, ...healthy],
      288,
      3,
      (s) => s.host,
      (s) => s.bad,
    );
    expect(picked).toHaveLength(288);
    expect(picked.filter((s) => s.bad)).toHaveLength(FAILING_LANE_RESERVE);
    expect(picked[0]?.bad).toBe(false);
  });

  it('failing channels take every free seat when healthy ones run out', async () => {
    const { pickCompanyLaneWithRetries } = await import('./syncWave');
    const healthy = Array.from({ length: 10 }, (_, i) => ({
      id: `h${i}`,
      host: `h${i}.io`,
      bad: false,
    }));
    const failing = Array.from({ length: 500 }, (_, i) => ({
      id: `f${i}`,
      host: `f${i}.io`,
      bad: true,
    }));
    const picked = pickCompanyLaneWithRetries(
      [...healthy, ...failing],
      288,
      3,
      (s) => s.host,
      (s) => s.bad,
    );
    expect(picked).toHaveLength(288);
    expect(picked.filter((s) => !s.bad)).toHaveLength(10);
  });
});

describe('B903 — предел времени на старт опросов', () => {
  it('after the deadline nothing new starts and the rest is reported as deferred', async () => {
    const { mapUntilDeadline } = await import('./syncWave');
    let clock = 0;
    const started: number[] = [];
    const result = await mapUntilDeadline(
      Array.from({ length: 10 }, (_, i) => i),
      2,
      async (n) => {
        started.push(n);
        clock += 100;
        return n;
      },
      () => clock >= 400,
    );
    expect(started.length).toBeLessThan(10);
    expect(result.done).toHaveLength(started.length);
    expect(result.deferred).toBe(10 - started.length);
  });

  it('runs everything when the deadline never comes', async () => {
    const { mapUntilDeadline } = await import('./syncWave');
    const result = await mapUntilDeadline(
      [1, 2, 3],
      2,
      async (n) => n * 2,
      () => false,
    );
    expect(result).toEqual({ done: [2, 4, 6], deferred: 0 });
  });

  it('the start budget is a named constant of four minutes', async () => {
    const { COMPANY_LANE_START_BUDGET_MS } = await import('./syncWave');
    expect(COMPANY_LANE_START_BUDGET_MS).toBe(240_000);
  });
});

describe('laneOrderMs (B903: доски с открытыми вакансиями впереди пустых)', () => {
  const now = 1_000 * 24 * 60 * 60 * 1_000;
  const daysAgo = (days: number) => now - days * 24 * 60 * 60 * 1_000;

  it('keeps the real age for a board with open vacancies', () => {
    expect(laneOrderMs(daysAgo(2), 5, now)).toBe(daysAgo(2));
  });

  it('an empty board waits three times longer for the same place in the queue', () => {
    expect(laneOrderMs(daysAgo(6), 0, now)).toBe(daysAgo(2));
    expect(laneOrderMs(daysAgo(3), 7, now)).toBeLessThan(laneOrderMs(daysAgo(6), 0, now));
    expect(laneOrderMs(daysAgo(12), 0, now)).toBeLessThan(laneOrderMs(daysAgo(3), 7, now));
  });

  it('a never-read board stays first even without vacancies', () => {
    expect(laneOrderMs(0, 0, now)).toBe(0);
  });
});

describe('B903 — restsFruitless', () => {
  const day = 24 * 60 * 60 * 1_000;
  const now = Date.parse('2026-12-22T12:00:00Z');
  const record = { lastSuccessMs: now - 7 * day, lastSyncedMs: now - day, itemsActive: 0 };

  it('404: без карточек отдыхает неделю, с карточками читается раз в сутки', () => {
    const lastError = 'vacancy_source_unreachable: 404';
    expect(restsFruitless({ ...record, lastError }, now)).toBe(true);
    expect(restsFruitless({ ...record, lastError, itemsActive: 3 }, now)).toBe(false);
    expect(restsFruitless({ ...record, lastError: 'board_closed: 16 consecutive 404' }, now)).toBe(
      true,
    );
  });

  it('ENOTFOUND: отдых только после шести дней без удачного чтения', () => {
    const lastError = 'fetch failed (ENOTFOUND)';
    expect(restsFruitless({ ...record, lastError, itemsActive: 3 }, now)).toBe(true);
    expect(restsFruitless({ ...record, lastError, lastSuccessMs: now - 5 * day }, now)).toBe(false);
  });
});
