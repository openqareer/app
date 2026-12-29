import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { scheduleCatalogSitemapJob, SITEMAP_JOB_INTERVAL_MS } from './catalogSitemapSchedule';
import { REPORT_PAUSE_LIMIT_MS, REPORT_PAUSE_POLL_MS, type ReportPause } from './marketReportPause';

// B916: отчёт о рынке считается около 50 минут; внутри задания карт он не давал им записаться.
const steps = vi.hoisted(() => ({
  google: vi.fn(async () => undefined),
  coverage: vi.fn(async (_deps: { skipKinds?: readonly string[] }) => undefined),
  sitemaps: vi.fn<() => Promise<unknown>>(),
  report:
    vi.fn<
      (database: unknown, now: Date, options: { readonly pause: ReportPause }) => Promise<number>
    >(),
}));
vi.mock('../maintenance/heavyReads/runHeavyRead', () => ({ heavyRead: steps.sitemaps }));
vi.mock('./marketReport', () => ({ refreshMarketReports: steps.report }));
vi.mock('./catalogCardRollout', () => ({
  admitCardRollout: async () => ({}),
  cardRolloutDailyCap: () => 0,
}));
vi.mock('./catalogIndexCoverage', () => ({ checkIndexCoverage: steps.coverage }));
vi.mock('./googleIndexing', () => ({ createGoogleIndexingNotifier: () => steps.google }));

const MINUTE = 60_000;
const WRITTEN = { files: [], urlsJson: [], phasesMs: {} };
const stops: Array<() => void> = [];

beforeEach(() => {
  vi.useFakeTimers();
  steps.sitemaps.mockReset().mockResolvedValue(WRITTEN);
  steps.report.mockReset().mockResolvedValue(1);
  steps.google.mockClear();
  steps.coverage.mockClear();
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
    await vi.advanceTimersByTimeAsync(REPORT_PAUSE_POLL_MS);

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

  /** Отчёт дошёл до следующей порции, когда уже идёт вторая сборка карт. */
  async function reportMeetsSitemaps() {
    let nextPortion: () => void = () => undefined;
    const portion = new Promise<void>((done) => (nextPortion = done));
    const passed = vi.fn();
    steps.report.mockImplementation(async (_database, _now, { pause }) => {
      await portion;
      await pause();
      passed();
      return 1;
    });
    const world = start();
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    let write: (value: unknown) => void = () => undefined;
    steps.sitemaps.mockReturnValue(new Promise((done) => (write = done)));
    await vi.advanceTimersByTimeAsync(SITEMAP_JOB_INTERVAL_MS);
    nextPortion();
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    expect(passed).not.toHaveBeenCalled();
    return { ...world, passed, write: () => write(WRITTEN) };
  }

  it('карта началась посреди отчёта: он ждёт её и заканчивает', async () => {
    const world = await reportMeetsSitemaps();
    world.write();
    await vi.advanceTimersByTimeAsync(REPORT_PAUSE_POLL_MS);
    expect(world.passed).toHaveBeenCalledOnce();
    expect(world.finished()).toEqual(['catalog-sitemaps', 'market-report']);
  });

  it('остановка во время ожидания — не сбой и не завершение', async () => {
    const world = await reportMeetsSitemaps();
    for (const stop of stops.splice(0)) stop();
    await vi.advanceTimersByTimeAsync(0);
    expect(world.said('market-report-stopped')).toBe(true);
    expect(world.log.error).not.toHaveBeenCalled();
    expect(world.finished()).toEqual(['catalog-sitemaps']);
  });

  it('зависшая карта не держит отчёт вечно: он откладывается и освобождает место', async () => {
    const world = await reportMeetsSitemaps();
    await vi.advanceTimersByTimeAsync(REPORT_PAUSE_LIMIT_MS);
    expect(world.log.error).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'sitemaps' }),
      'market-report-postponed',
    );
    expect(world.passed).not.toHaveBeenCalled();
    expect(world.finished()).toEqual(['catalog-sitemaps']);
  });
});

describe('отбор карточек остановлен (B976)', () => {
  it('Google не получает пустой набор (иначе снял бы карточки), охват карточек не сверяется', async () => {
    steps.sitemaps.mockResolvedValue({ ...WRITTEN, cardsHeld: true });
    const world = start();

    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(steps.google).not.toHaveBeenCalled();
    expect(steps.coverage.mock.calls[0]?.[0].skipKinds).toEqual(['jobs']);
    expect(world.said('catalog-sitemaps-written')).toBe(true);
  });

  it('при включённом отборе Google получает набор', async () => {
    start();

    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(steps.google).toHaveBeenCalledOnce();
  });
});
