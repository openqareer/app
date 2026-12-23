import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { computeFreshLanding, writeFreshLanding } from './landingFreshRefresh';
import { computeLandingStats } from './landingStatsJob';
import { landingStatsRowIsCurrent } from './landingStatsRow';
import { scheduleLandingStatsJob } from './landingStatsSchedule';

vi.mock('./landingStatsJob', () => ({
  computeLandingStats: vi.fn(() => ({ activeCount: 1, vacancies: [] })),
  writeLandingStats: vi.fn(),
  readLandingStats: vi.fn(),
}));
vi.mock('./landingStatsRow', () => ({ landingStatsRowIsCurrent: vi.fn(() => true) }));
vi.mock('../vacancies/catalogSources', () => ({
  computeCatalogSources: vi.fn(() => []),
  readPoolCounts: vi.fn(() => ({ active: 0, remote: 0, bySource: new Map() })),
  catalogSourcesOf: vi.fn(() => []),
  writeCatalogSources: vi.fn(),
  readCatalogSources: vi.fn(),
  setCatalogSources: vi.fn(),
}));
vi.mock('../vacancies/catalogSalaryStatsStore', () => ({
  computeCatalogSalaryStats: vi.fn(() => []),
  writeCatalogSalaryStats: vi.fn(),
}));
vi.mock('../vacancies/catalogChipStore', () => ({
  computeCatalogChips: vi.fn(() => []),
  writeCatalogChips: vi.fn(() => ({ rows: 0 })),
}));

vi.mock('./landingFreshRefresh', () => ({
  computeFreshLanding: vi.fn(() => ({ newToday: 1, feed: [], feedIntl: [] })),
  writeFreshLanding: vi.fn(() => true),
}));

const MINUTE = 60_000;
const silentLog = () => ({ info: vi.fn(), error: vi.fn() });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-05T20:00:00Z'));
  vi.mocked(computeLandingStats).mockClear();
  vi.mocked(computeFreshLanding).mockClear();
  vi.mocked(writeFreshLanding).mockClear();
});
afterEach(() => vi.useRealTimers());

describe('счёт лендинга и фишек по сохранённому сроку', () => {
  it('перезапуск до срока счёт не повторяет, а в срок он идёт', async () => {
    const database = new DatabaseSync(':memory:');
    const stopFirst = scheduleLandingStatsJob(database, silentLog());
    await vi.advanceTimersByTimeAsync(MINUTE);
    expect(computeLandingStats).toHaveBeenCalledOnce();
    stopFirst();

    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    const stopSecond = scheduleLandingStatsJob(database, silentLog());
    await vi.advanceTimersByTimeAsync(170 * MINUTE - 1);
    expect(computeLandingStats).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(1);
    expect(computeLandingStats).toHaveBeenCalledTimes(2);
    stopSecond();
  });

  it('B890: строка прежнего формата — счёт идёт после старта, а не по трёхчасовому сроку', async () => {
    const database = new DatabaseSync(':memory:');
    const stopFirst = scheduleLandingStatsJob(database, silentLog());
    await vi.advanceTimersByTimeAsync(MINUTE);
    stopFirst();
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    vi.mocked(computeLandingStats).mockClear();
    vi.mocked(landingStatsRowIsCurrent).mockReturnValueOnce(false);
    const stopSecond = scheduleLandingStatsJob(database, silentLog());
    await vi.advanceTimersByTimeAsync(MINUTE);
    expect(computeLandingStats).toHaveBeenCalledOnce();
    stopSecond();
  });

  it('сбой счёта пишется в журнал, и новый старт повторяет его', async () => {
    vi.mocked(computeLandingStats).mockImplementationOnce(() => {
      throw new Error('heavy read stopped: WAL 1179 MB over 1024 MB');
    });
    const database = new DatabaseSync(':memory:');
    const log = silentLog();
    const stopFirst = scheduleLandingStatsJob(database, log);
    await vi.advanceTimersByTimeAsync(MINUTE);
    stopFirst();
    expect(log.error).toHaveBeenCalledOnce();
    expect(log.error).toHaveBeenCalledWith(
      expect.objectContaining({
        errorName: 'Error',
        errorMessage: 'heavy read stopped: WAL 1179 MB over 1024 MB',
      }),
      'landing-stats-failed',
    );

    const stopSecond = scheduleLandingStatsJob(database, silentLog());
    await vi.advanceTimersByTimeAsync(MINUTE);
    expect(computeLandingStats).toHaveBeenCalledTimes(2);
    stopSecond();
  });

  it('B927: the 24-hour count is refreshed every half hour, whatever the full reading does', async () => {
    vi.mocked(computeLandingStats).mockImplementationOnce(() => {
      throw new Error('stopped');
    });
    const database = new DatabaseSync(':memory:');
    const stop = scheduleLandingStatsJob(database, silentLog());
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    expect(writeFreshLanding).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(30 * MINUTE);
    expect(writeFreshLanding).toHaveBeenCalledTimes(2);
    stop();
    await vi.advanceTimersByTimeAsync(60 * MINUTE);
    expect(writeFreshLanding).toHaveBeenCalledTimes(2);
  });
});
