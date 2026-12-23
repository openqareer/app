import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

/**
 * B891 22.12: Growthhunters сняли 17.12, а чтение 22.12 показало её снова. Запись в пуле осталась
 * снятой, но сведение открывало по ней новую карточку с датой чтения и ставило наверх списков.
 */
const source: VacancySourceConfig = {
  id: 'alpha',
  name: 'alpha',
  type: 'json_api',
  enabled: true,
  targetUrl: 'https://alpha.example/jobs',
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
};

function vacancy(key: string): UnifiedVacancy {
  const url = `https://alpha.example/jobs/${key}`;
  return {
    id: `alpha:${key}`,
    fingerprint: `alpha:${key}`,
    title: `Backend Engineer ${key}`,
    company: `Firm ${key}Q`,
    description: 'Go, Kubernetes',
    requiredSkills: ['Go'],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId: 'alpha',
      externalId: key,
      sourceUrl: url,
      observedAt: new Date().toISOString(),
    },
    publishedAt: new Date().toISOString(),
    status: 'active',
  };
}

describe('B891: площадка снова показывает снятую вакансию', () => {
  it('карточку по ней чтение не открывает, соседние открывает', async () => {
    const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
    const engine = new MultiSourceVacancyEngine({
      sources: [{ ...source }],
      pool,
      fetcher: async () => [vacancy('a1'), vacancy('a2')],
      recluster: { mode: 'keyed', batchSize: 10 },
    });
    pool.replaceSourceSlice('alpha', [vacancy('a1')]);
    pool.markExpired(['alpha:a1'], '2026-12-17T09:47:36.692Z');

    await engine.syncSource('alpha');

    expect(pool.loadClusters().map((cluster) => cluster.id)).toEqual(['cluster-alpha:a2']);
    pool.close();
  });
});
