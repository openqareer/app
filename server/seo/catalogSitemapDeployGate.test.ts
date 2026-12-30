import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { scheduleCatalogSitemapJob } from './catalogSitemapSchedule';

const gate = vi.hoisted(() => ({ wait: vi.fn(async () => false) }));
const heavy = vi.hoisted(() => ({ read: vi.fn() }));
vi.mock('./sitemapDeployWait', () => ({ waitForSingleSiteProcess: gate.wait }));
vi.mock('../maintenance/heavyReads/runHeavyRead', () => ({ heavyRead: heavy.read }));

afterEach(() => {
  vi.useRealTimers();
});

describe('sitemap build during a release', () => {
  it('asks the gate before the build and does not build when it says no', async () => {
    vi.useFakeTimers();
    const database = new DatabaseSync(':memory:');
    const stop = scheduleCatalogSitemapJob(database, { info: vi.fn(), error: vi.fn() });

    await vi.advanceTimersByTimeAsync(90_000);
    stop();
    database.close();

    expect(gate.wait).toHaveBeenCalledTimes(1);
    expect(heavy.read).not.toHaveBeenCalled();
  });
});
