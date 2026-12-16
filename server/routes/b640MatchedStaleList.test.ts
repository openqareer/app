import { afterEach, describe, expect, it, vi } from 'vitest';
import { createB640Harness, poolItem, type PoolRow } from '../testHelpers/b640VacancyHarness';

const URL_LIST = '/api/v1/candidate/b640/matched-vacancies';
const closers: Array<() => Promise<void>> = [];
afterEach(async () => {
  vi.useRealTimers();
  for (const close of closers.splice(0)) await close();
});

const ROWS: PoolRow[] = [
  { id: 'cluster-1', title: 'Инженер данных', company: 'Альфа' },
  { id: 'cluster-2', title: 'Инженер данных', company: 'Бета' },
  { id: 'cluster-3', title: 'Инженер данных', company: 'Гамма' },
];

async function setup() {
  const logLines: string[] = [];
  const closed = new Set<string>();
  let rows = ROWS;
  const harness = await createB640Harness({
    pool: () => rows.map(poolItem),
    logLines,
    engine: { closedSelectionAsync: async () => new Set(closed) },
  });
  closers.push(harness.close);
  const served = () =>
    logLines
      .map((line) => JSON.parse(line) as Record<string, unknown>)
      .filter((line) => line.msg === 'b640-matched-timing')
      .map((line) => line.served);
  const ids = async () => {
    const response = await harness.get(URL_LIST, 'flagged.test');
    const body = response.json() as { data: Array<{ cluster: { id: string } }>; meta: { total: number } };
    return { ids: body.data.map((row) => row.cluster.id), total: body.meta.total };
  };
  const backgroundTurns = async () => {
    for (let turn = 0; turn < 40; turn += 1) await new Promise((resolve) => setImmediate(resolve));
  };
  return { harness, closed, served, ids, backgroundTurns, setRows: (next: PoolRow[]) => (rows = next) };
}

const pastWindow = () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.now() + 90_000);
};

describe('B702: the old list answers, but only for what the candidate has not decided since', () => {
  it('a vacancy taken off its site after the list was built is not shown from the old list, and the total matches the rows', async () => {
    const { ids, closed, served, backgroundTurns } = await setup();
    expect((await ids()).ids).toContain('cluster-2');
    closed.add('2');
    pastWindow();

    const stale = await ids();

    expect(served().at(-1)).toBe('stale');
    expect(stale.ids).not.toContain('cluster-2');
    expect(stale.ids).toHaveLength(2);
    expect(stale.total).toBe(2);
    await backgroundTurns();
  });

  it('a vacancy the candidate hides is gone on the next read: that read waits for its own list', async () => {
    const { harness, ids, served } = await setup();
    expect((await ids()).ids).toContain('cluster-2');
    harness.candidates.createVacancySkip(harness.candidateIds['flagged.test'], {
      clusterId: 'cluster-2',
      reasonId: 'company',
      origin: 'vacancy_card',
    });

    const next = await ids();

    expect(served().at(-1)).toBe('built');
    expect(next.ids).not.toContain('cluster-2');
    expect(next.total).toBe(2);
  });

  it('past the window the old list answers once, the rebuild lands, and the next read is served from the new list', async () => {
    const { ids, served, backgroundTurns } = await setup();
    await ids();
    pastWindow();

    await ids();
    await backgroundTurns();
    await ids();

    expect(served().slice(-2)).toEqual(['stale', 'fresh']);
  });

  it('parallel reads past the window start one rebuild, not one each', async () => {
    const { harness, ids, backgroundTurns, setRows } = await setup();
    await ids();
    setRows([...ROWS, { id: 'cluster-4', title: 'Инженер данных', company: 'Дельта' }]);
    pastWindow();
    const readsBefore = harness.poolReads();

    await Promise.all([ids(), ids(), ids()]);
    await backgroundTurns();

    // One snapshot read for the rebuild, none per reader: the readers answer from the old list.
    expect(harness.poolReads() - readsBefore).toBeLessThanOrEqual(1);
  });
});
