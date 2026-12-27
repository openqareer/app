import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { scheduleCatalogSitemapJob } from './catalogSitemapSchedule';

// B977: карточки придерживаются только перед IndexNow; Google получает набор целиком.
const sent = vi.hoisted(() => ({
  indexNow: vi.fn<(database: unknown, urls: unknown) => Promise<void>>(),
  google: vi.fn<(database: unknown, urls: unknown) => Promise<void>>(),
}));
const URLS = [{ path: '/vacancies' }, { path: '/vacancies/job/a', lastmod: '2026-12-25' }];
vi.mock('./indexNow', () => ({ createIndexNowNotifier: () => sent.indexNow }));
vi.mock('./googleIndexing', () => ({
  createGoogleIndexingNotifier: () => sent.google,
  googleIndexingKey: () => undefined,
}));
vi.mock('../maintenance/heavyReads/runHeavyRead', () => ({
  heavyRead: async () => ({ files: [], urlsJson: [JSON.stringify(URLS)], phasesMs: {} }),
}));
vi.mock('./marketReport', () => ({ refreshMarketReports: async () => 0 }));
vi.mock('./catalogCardRollout', () => ({
  admitCardRollout: async () => ({}),
  cardRolloutDailyCap: () => 0,
}));
vi.mock('./catalogIndexCoverage', () => ({ checkIndexCoverage: async () => undefined }));

let stop: () => void = () => undefined;

beforeEach(() => {
  vi.useFakeTimers();
  sent.indexNow.mockReset().mockResolvedValue(undefined);
  sent.google.mockReset().mockResolvedValue(undefined);
});
afterEach(() => {
  stop();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

async function build() {
  const log = { info: vi.fn(), error: vi.fn() };
  stop = scheduleCatalogSitemapJob(new DatabaseSync(':memory:'), log);
  await vi.advanceTimersByTimeAsync(10 * 60_000);
  return log;
}

describe('сборка карт и карточки в IndexNow (B977)', () => {
  it('без настройки IndexNow получает набор без карточек, Google — весь', async () => {
    vi.stubEnv('OPENQAREER_INDEXNOW_CARDS', '');

    const log = await build();

    expect(sent.indexNow).toHaveBeenCalledWith(expect.anything(), [URLS[0]]);
    expect(sent.google).toHaveBeenCalledWith(expect.anything(), URLS);
    expect(log.info).toHaveBeenCalledWith({ heldCards: 1 }, 'indexnow-cards-held');
  });

  it('при on IndexNow получает весь набор', async () => {
    vi.stubEnv('OPENQAREER_INDEXNOW_CARDS', 'on');

    await build();

    expect(sent.indexNow).toHaveBeenCalledWith(expect.anything(), URLS);
  });
});
