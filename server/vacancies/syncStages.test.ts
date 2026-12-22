import { describe, expect, it, vi } from 'vitest';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import {
  inStage,
  newSyncRecord,
  providerOfSource,
  runTracked,
  summarizeRunning,
  type SyncRecord,
} from './syncStages';

const record = (patch: Partial<SyncRecord> = {}): SyncRecord => ({
  ...newSyncRecord('ats_lever'),
  startedAtMs: 0,
  ...patch,
});

describe('sync stages', () => {
  it('marks the wait and restores the previous stage even after a failure', async () => {
    const tracked = record();
    let during = '';

    await runTracked(tracked, async () => {
      await inStage('queue_ats', async () => {
        during = tracked.stage;
      });
      await inStage('network', () => Promise.reject(new Error('x'))).catch(() => {});
    });

    expect(during).toBe('queue_ats');
    expect(tracked.stage).toBe('other');
  });

  it('runs outside a sync without a record', async () => {
    await expect(inStage('pause', async () => 7)).resolves.toBe(7);
  });

  it('counts running syncs by stage, provider, age and queue', () => {
    const summary = summarizeRunning(
      [
        record({ stage: 'queue_ats' }),
        record({ stage: 'network', provider: 'company_site', startedAtMs: 3_500_000 }),
      ],
      3_600_000,
    );

    expect(summary.byStage).toEqual({ queue_ats: 1, network: 1 });
    expect(summary.byAge).toEqual({ over60m: 1, under2m: 1 });
    expect(summary.queued).toEqual({ 'queue_ats:ats_lever': 1 });
  });

  it('names the provider without the company', () => {
    expect(providerOfSource('ats-greenhouse-acme', 'career_site')).toBe('ats_greenhouse');
    expect(providerOfSource('src-company-li-acme', 'career_site')).toBe('company_li');
    expect(providerOfSource('src-fh-icims-acme', 'json_api')).toBe('fh_icims');
    expect(providerOfSource('src-rss-x', 'rss')).toBe('rss');
  });
});

describe('engine running summary', () => {
  it('shows a hanging sync with its provider and forgets it once it ends', async () => {
    let finish: (items: []) => void = () => {};
    const engine = new MultiSourceVacancyEngine({
      sources: [
        {
          id: 'ats-lever-acme',
          name: 'Acme',
          type: 'career_site',
          enabled: true,
          targetUrl: 'https://jobs.lever.co/acme',
          refreshIntervalMinutes: 60,
          itemsFoundTotal: 0,
          itemsActiveTotal: 0,
        },
      ],
      fetcher: () => inStage('queue_ats', () => new Promise<[]>((resolve) => (finish = resolve))),
    });

    const sync = engine.syncSource('ats-lever-acme');
    await vi.waitFor(() =>
      expect(engine.runningSummary().queued).toEqual({ 'queue_ats:ats_lever': 1 }),
    );
    finish([]);
    await sync;

    expect(engine.runningSummary().byStage).toEqual({});
  });
});
