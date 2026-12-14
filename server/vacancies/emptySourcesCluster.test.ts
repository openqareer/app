import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { expireClusterSources } from './clusterExpiry';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { createClusterFromVacancy } from './vacancyDeduplicator';

/**
 * B752: на проде догон (B763) падал с TypeError на кластере, у которого не осталось
 * ни одного источника, и окно записей пропускалось до следующего прохода.
 */
function vacancy(key: string, title = `Backend Engineer ${key}`): UnifiedVacancy {
  const url = `https://alpha.example/jobs/${key}`;
  return {
    id: `alpha:${key}`,
    fingerprint: `alpha:${key}`,
    title,
    company: 'Firm Q',
    description: 'Go, Kubernetes',
    requiredSkills: ['Go'],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId: 'alpha',
      externalId: key,
      sourceUrl: url,
      observedAt: '2026-12-10T00:00:00.000Z',
    },
    publishedAt: '2026-12-10T00:00:00.000Z',
    status: 'active',
  };
}

describe('B752: кластер без источников', () => {
  // Так они лежат на проде: архивные, со счётчиком 1 и пустым списком.
  it('догон сводит запись в такой кластер, не падает и возвращает его в показ', async () => {
    const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
    const engine = new MultiSourceVacancyEngine({
      sources: [],
      pool,
      fetcher: async () => [],
      recluster: { mode: 'keyed', batchSize: 2 },
    });
    const record = vacancy('a1');
    pool.replaceSourceSlice('alpha', [record]);
    const emptied = {
      ...createClusterFromVacancy(record),
      sources: [],
      status: 'archived' as const,
    };
    pool.saveClusters([emptied]);

    await expect(engine.runUnclusteredCatchUpStep()).resolves.toMatchObject({ clustered: 1 });

    const kept = pool.getCluster(emptied.id)!;
    expect(kept.sources).toEqual([record.provenance]);
    expect(kept.vacanciesCount).toBe(1);
    expect(kept.status).toBe('active');
    expect(kept.primaryUrl).toBe(record.url);
    pool.close();
  });

  it('уход последнего источника архивирует кластер, а не оставляет его пустым', () => {
    const record = vacancy('a1');
    const inflated = { ...createClusterFromVacancy(record), vacanciesCount: 3 };

    const next = expireClusterSources(inflated, new Set([record.id]));

    expect(next.status).toBe('archived');
    expect(next.sources).toEqual([record.provenance]);
  });
});
