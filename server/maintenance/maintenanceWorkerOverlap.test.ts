import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { composeVacancyEngine } from '../vacancies/composeVacancyEngine';
import { MaintenanceWorker, type MaintenanceLog } from './maintenanceWorker';
import { timeBudget } from '../../shared/testing/timeBudget';

const offline = async () => ({ status: 0, body: null });

function vacancy(source: VacancySourceConfig, index: number): UnifiedVacancy {
  return {
    id: `${source.id}:${index}`,
    fingerprint: `${source.id}:${index}`,
    title: `Engineer ${index}`,
    company: `Firm ${index}Q`,
    description: 'React, TypeScript '.repeat(20),
    requiredSkills: ['React'],
    url: `${source.targetUrl}/${index}`,
    provenance: {
      sourceType: source.type,
      sourceId: source.id,
      sourceUrl: `${source.targetUrl}/${index}`,
      observedAt: new Date().toISOString(),
    },
    publishedAt: new Date().toISOString(),
    status: 'active',
  };
}

const silentLog = (): MaintenanceLog => ({
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
});

describe('MaintenanceWorker: такты опроса не накладываются (B903)', () => {
  const directories: string[] = [];
  afterEach(() => {
    for (const directory of directories.splice(0))
      rmSync(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  });

  it('a sync wave never overlaps the previous one', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'maintenance-worker-'));
    directories.push(directory);
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const composed = composeVacancyEngine({
      databasePath: join(directory, 'db.sqlite'),
      fetchRobots: offline,
      fetcher: async (source) => {
        await gate;
        return [vacancy(source, 1)];
      },
      recluster: { mode: 'off' },
    });
    const worker = new MaintenanceWorker({ engine: composed.engine, log: silentLog() });
    await worker.restore();
    const first = worker.runSyncWave();
    await expect(worker.runSyncWave()).resolves.toMatchObject({ skipped: 'busy' });
    release();
    await first;
    await expect(worker.runSyncWave()).resolves.not.toMatchObject({ skipped: 'busy' });
    composed.close();
  }, timeBudget(60_000));
});
