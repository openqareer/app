import { afterEach, describe, expect, it, vi } from 'vitest';

const targetReads: string[] = [];
vi.mock('./vacancyFitContext', () => ({
  createVacancyFitContextReader: () => (target: { vacancyId: string }) => ({
    vacancyId: target.vacancyId,
  }),
  readVacancyFitTarget: (_deps: unknown, id: string) => {
    targetReads.push(id);
    return { vacancyId: id };
  },
}));
vi.mock('../domain/vacancyFitProfileStamp', () => ({
  vacancyFitProfileStamp: (snapshot: { stamp: string }) => snapshot.stamp,
}));

const { withVacancyFitOrder, withShownPageFitViews, FOREGROUND_LANDED_READ_LIMIT } =
  await import('./matchedVacancyFit');
import type { MatchedVacancyItem } from '../vacancies/multiSourceVacancyEngine';
import type { RouteDeps } from './deps';

const FIT = { by: 'fit', dir: 'desc' } as const;

const turns = async (count = 3) => {
  for (let i = 0; i < count; i++) await new Promise((resolve) => setImmediate(resolve));
};

function item(id: string): MatchedVacancyItem {
  return {
    cluster: { id, firstObservedAt: '2026-10-01' },
    explanation: { clusterId: id },
  } as unknown as MatchedVacancyItem;
}

function ready(percent: number) {
  return {
    state: 'ready',
    requirements: [],
    result: {
      status: 'assessed',
      dataState: 'confirmed',
      coveragePercent: percent,
      coverage: { matched: 0, total: 12, unknown: 0 },
      requiredCoverage: { percent: null },
      assessments: [],
    },
  };
}

interface Scenario {
  readonly scored: Record<string, number>;
  readonly stamp?: string;
  readonly view?: (input: { vacancyId: string }) => unknown;
}

function deps({ scored, stamp = 'stamp', view }: Scenario): RouteDeps {
  return {
    candidateStore: { getSnapshot: () => ({ stamp }), getCandidateWorkspace: () => undefined },
    vacancyMechanics: {
      cachedVacancyIds: () => new Set(Object.keys(scored)),
      view:
        view ??
        ((input: { vacancyId: string }) =>
          scored[input.vacancyId] === undefined
            ? { state: 'not_requested', requirements: [] }
            : ready(scored[input.vacancyId]!)),
      enqueue: vi.fn(),
    },
  } as unknown as RouteDeps;
}

const names = (count: number, prefix = 'r') => Array.from({ length: count }, (_, i) => `${prefix}${i}`);
const ids = (items: readonly MatchedVacancyItem[]) => items.map((entry) => entry.cluster.id);

afterEach(() => {
  vi.useRealTimers();
  targetReads.length = 0;
});

describe('B702: a reader of the list does not wait for the percents that landed behind it', () => {
  it('reads at most a page of landed rows itself and the rest behind, so the order catches up on the next read', async () => {
    const pool = names(FOREGROUND_LANDED_READ_LIMIT * 3).map(item);
    const scored: Record<string, number> = { r0: 1 };
    const fit = (stamp = 'catch-up') => withVacancyFitOrder(deps({ scored, stamp }), 'catch-up', FIT);
    await fit().prepare(pool);
    for (const [index, id] of names(pool.length).entries()) scored[id] = index + 1;
    targetReads.length = 0;

    const read = await fit().prepare(pool);

    expect(read).toBe(FOREGROUND_LANDED_READ_LIMIT);
    expect(targetReads).toHaveLength(FOREGROUND_LANDED_READ_LIMIT);
    await turns(pool.length);
    expect(targetReads).toHaveLength(pool.length - 1);
    const next = fit();
    expect(await next.prepare(pool)).toBe(0);
    expect(ids(next(pool))[0]).toBe(`r${pool.length - 1}`);
  });

  it('a failed read behind goes to the log, and the next read starts the catch-up again', async () => {
    const pool = names(FOREGROUND_LANDED_READ_LIMIT * 2).map(item);
    const scored: Record<string, number> = { r0: 1 };
    const warn = vi.fn();
    const log = { warn } as never;
    let broken = true;
    const scenario = () =>
      deps({
        scored,
        stamp: 'behind-fails',
        view: (input) => {
          if (broken && Number(input.vacancyId.slice(1)) > FOREGROUND_LANDED_READ_LIMIT) {
            throw new Error('database is locked');
          }
          return ready(scored[input.vacancyId] ?? 1);
        },
      });
    await withVacancyFitOrder(scenario(), 'behind-fails', FIT, log).prepare(pool);
    for (const id of names(pool.length)) scored[id] = 5;

    await withVacancyFitOrder(scenario(), 'behind-fails', FIT, log).prepare(pool);
    await turns(pool.length);

    expect(warn).toHaveBeenCalledWith(
      expect.objectContaining({ errorName: 'Error', rows: expect.any(Number) }),
      'fit-views-behind-failed',
    );
    broken = false;
    warn.mockClear();
    await withVacancyFitOrder(scenario(), 'behind-fails', FIT, log).prepare(pool);
    await turns(pool.length);
    expect(warn).not.toHaveBeenCalled();
  });

  it('while a refresh of the key rereads every row, the tail is not read a second time beside it', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const pool = names(FOREGROUND_LANDED_READ_LIMIT * 3).map(item);
    const scored: Record<string, number> = { r0: 1 };
    const fit = () => withVacancyFitOrder(deps({ scored, stamp: 'twice' }), 'twice', FIT);
    await fit().prepare(pool);
    for (const id of names(pool.length)) scored[id] = 7;
    vi.setSystemTime(Date.now() + 2 * 60_000);
    targetReads.length = 0;

    await fit().prepare(pool);
    vi.useRealTimers();
    await turns(pool.length * 2);

    // A page read by the reader, then the refresh over every scored row; the tail is inside it.
    expect(targetReads).toHaveLength(FOREGROUND_LANDED_READ_LIMIT + pool.length);
  });

  it('a refresh that fails is written to the log, not swallowed', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const pool = names(8).map(item);
    const scored: Record<string, number> = { r0: 1 };
    const warn = vi.fn();
    let reads = 0;
    const scenario = () =>
      deps({
        scored,
        stamp: 'refresh-fails',
        view: (input) => {
          // The reader's own read of r5 passes; the refresh reads it again and fails.
          if (input.vacancyId === 'r5' && (reads += 1) >= 2) throw new Error('database is locked');
          return ready(scored[input.vacancyId] ?? 1);
        },
      });
    await withVacancyFitOrder(scenario(), 'refresh-fails', FIT, { warn } as never).prepare(pool);
    for (const id of names(8)) scored[id] = 3;
    vi.setSystemTime(Date.now() + 2 * 60_000);
    reads = 0;

    await withVacancyFitOrder(scenario(), 'refresh-fails', FIT, { warn } as never).prepare(pool);
    vi.useRealTimers();
    await turns(20);

    expect(warn).toHaveBeenCalledWith(
      expect.objectContaining({ errorName: 'Error' }),
      'fit-views-behind-failed',
    );
  });

  it('does not wait for a prepare that is already running when it has views to order by', async () => {
    const pool = names(40).map(item);
    const scored: Record<string, number> = { r0: 1 };
    await withVacancyFitOrder(deps({ scored }), 'running', FIT).prepare(pool);
    for (const id of names(40)) scored[id] = 50;
    let slow = true;
    const slowView = (input: { vacancyId: string }) => {
      if (slow) {
        const until = performance.now() + 5;
        while (performance.now() < until);
      }
      return ready(scored[input.vacancyId] ?? 0);
    };
    // The build behind the old list reads every landed row (a background use has no limit).
    const behind = withVacancyFitOrder(deps({ scored, view: slowView }), 'running', FIT, undefined, 'background');
    let behindDone = false;
    const building = behind.prepare(pool).then(() => {
      behindDone = true;
    });

    const reader = withVacancyFitOrder(deps({ scored }), 'running', FIT);
    await reader.prepare(pool);

    expect(behindDone).toBe(false);
    slow = false;
    await building;
  });

  it('a read with no views at all still waits for the read that is running', async () => {
    const pool = names(6).map(item);
    const scored = Object.fromEntries(names(6).map((id, index) => [id, index + 1]));
    const first = withVacancyFitOrder(deps({ scored, stamp: 'cold' }), 'cold', FIT);
    const second = withVacancyFitOrder(deps({ scored, stamp: 'cold' }), 'cold', FIT);

    const [, joined] = await Promise.all([first.prepare(pool), second.prepare(pool)]);

    expect(joined).toBe(6);
    expect(ids(second(pool))[0]).toBe('r5');
  });

  it('a new profile never takes the percents of the old one while it waits for its own', async () => {
    const pool = names(4).map(item);
    const oldScores = { r0: 90, r1: 10, r2: 20, r3: 30 };
    const newScores = { r0: 5, r1: 95, r2: 40, r3: 60 };
    await withVacancyFitOrder(deps({ scored: oldScores, stamp: 'old' }), 'profile', FIT).prepare(pool);
    targetReads.length = 0;
    const next = withVacancyFitOrder(deps({ scored: newScores, stamp: 'new' }), 'profile', FIT);

    await next.prepare(pool);

    expect(targetReads).toHaveLength(4);
    expect(ids(next(pool))).toEqual(['r1', 'r3', 'r2', 'r0']);
  });
});

describe('B702: the shown page keeps a ready percent past the order window', () => {
  it('rows that were ready when the window closed are not read one by one', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-16T03:00:00Z'));
    const pool = names(20).map(item);
    const scored = Object.fromEntries(names(20).map((id) => [id, 70]));
    const base = deps({ scored, stamp: 'page' });
    await withVacancyFitOrder(base, 'page', FIT).prepare(pool);
    vi.setSystemTime(new Date('2026-12-16T03:02:00Z'));
    targetReads.length = 0;

    const shown = await withShownPageFitViews(base, 'page', pool);

    expect(targetReads).toEqual([]);
    expect(shown.every((row) => row.explanation.fitView?.state === 'ready')).toBe(true);
  });

  it('a window left long ago is not trusted: the rows are read', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-16T03:00:00Z'));
    const pool = names(5).map(item);
    const scored = Object.fromEntries(names(5).map((id) => [id, 70]));
    const base = deps({ scored, stamp: 'page-old' });
    await withVacancyFitOrder(base, 'page-old', FIT).prepare(pool);
    vi.setSystemTime(new Date('2026-12-16T03:30:00Z'));
    targetReads.length = 0;

    await withShownPageFitViews(base, 'page-old', pool);

    expect(targetReads).toHaveLength(5);
  });
});
