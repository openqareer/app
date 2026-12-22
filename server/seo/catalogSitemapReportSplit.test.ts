import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { scheduleCatalogSitemapJob } from './catalogSitemapSchedule';

// B916: отчёт о рынке считается около 50 минут; внутри задания карт он не давал им записаться.
const steps = vi.hoisted(() => ({
  sitemaps: vi.fn<() => Promise<unknown>>(),
  report: vi.fn<() => Promise<number>>(),
}));
vi.mock('../maintenance/heavyReads/runHeavyRead', () => ({ heavyRead: steps.sitemaps }));
vi.mock('./marketReport', () => ({ refreshMarketReports: steps.report }));
vi.mock('./catalogCardRollout', () => ({
  admitCardRollout: async () => ({}),
  cardRolloutDailyCap: () => 0,
}));
vi.mock('./catalogIndexCoverage', () => ({ checkIndexCoverage: async () => undefined }));

const MINUTE = 60_000;
const WRITTEN = { files: [], urlsJson: [], phasesMs: {} };
const stops: Array<() => void> = [];

beforeEach(() => {
  vi.useFakeTimers();
  steps.sitemaps.mockReset().mockResolvedValue(WRITTEN);
  steps.report.mockReset().mockResolvedValue(1);
});
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  vi.useRealTimers();
});

function start() {
  const database = new DatabaseSync(':memory:');
  const log = { info: vi.fn(), error: vi.fn() };
  stops.push(scheduleCatalogSitemapJob(database, log));
  const finished = () =>
    (
      database.prepare('SELECT job FROM maintenance_job_runs ORDER BY job').all() as {
        job: string;
      }[]
    ).map((row) => row.job);
  const said = (message: string) => log.info.mock.calls.some((call) => call[1] === message);
  return { database, log, finished, said };
}

describe('отчёт о рынке отдельно от карт сайта', () => {
  it('карты записаны, хотя отчёт ещё не закончился', async () => {
    steps.report.mockReturnValue(new Promise(() => undefined));
    const world = start();

    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(steps.report).toHaveBeenCalledOnce();
    expect(world.said('catalog-sitemaps-written')).toBe(true);
    expect(world.finished()).toEqual(['catalog-sitemaps']);
  });

  it('отчёт начинается только после карт, а не вместе с ними', async () => {
    let write: (value: unknown) => void = () => undefined;
    steps.sitemaps.mockReturnValue(new Promise((done) => (write = done)));
    const world = start();
    await vi.advanceTimersByTimeAsync(20 * MINUTE);
    expect(steps.report).not.toHaveBeenCalled();

    write(WRITTEN);
    await vi.advanceTimersByTimeAsync(0);

    expect(steps.report).toHaveBeenCalledOnce();
    expect(world.finished()).toEqual(['catalog-sitemaps', 'market-report']);
  });

  it('сбой отчёта карты не трогает и завершением не считается', async () => {
    steps.report.mockRejectedValue(new Error('disk'));
    const world = start();

    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(world.log.error).toHaveBeenCalledWith(
      expect.objectContaining({ errorName: 'Error' }),
      'market-report-failed',
    );
    expect(world.finished()).toEqual(['catalog-sitemaps']);
  });
});
