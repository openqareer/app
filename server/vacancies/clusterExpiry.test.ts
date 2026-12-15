import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';
import { expireClusterSources } from './clusterExpiry';
import { detachVacanciesByKeys } from './keyedClusterer';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { createClusterFromVacancy } from './vacancyDeduplicator';

/**
 * B761: кластер из нескольких площадок уходил в архив при живых источниках — повторный
 * проход по той же снятой записи снова вычитал её из счётчика.
 */
const HH = 'src-hh-search';
const directories: string[] = [];
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  stores.splice(0).forEach((store) => store.close());
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

function openStore(): SqliteVacancyPoolStore {
  const directory = mkdtempSync(join(tmpdir(), 'cluster-expiry-'));
  directories.push(directory);
  const store = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  stores.push(store);
  return store;
}

function vacancy(sourceId: string, externalId: string): UnifiedVacancy {
  const id = `${sourceId}:${externalId}`;
  const url = `https://${sourceId}.example/jobs/${externalId}`;
  const at = '2026-12-10T00:00:00.000Z';
  return {
    id,
    fingerprint: id,
    title: 'Аналитик',
    company: 'Компания',
    description: '',
    requiredSkills: [],
    url,
    provenance: { sourceType: 'json_api', sourceId, externalId, sourceUrl: url, observedAt: at },
    publishedAt: at,
    status: 'active',
  };
}

/** Кластер первой записи, в который влиты остальные площадки. */
function clusterOf(...members: readonly UnifiedVacancy[]): VacancyCluster {
  return {
    ...createClusterFromVacancy(members[0]!),
    sources: members.map((member) => member.provenance),
    vacanciesCount: members.length,
  };
}

function seed(store: SqliteVacancyPoolStore, ...members: readonly UnifiedVacancy[]): string {
  for (const member of members) {
    store.mergeSourceSlice(member.provenance.sourceId, [member]);
  }
  const cluster = clusterOf(...members);
  store.saveClusters([cluster]);
  return cluster.id;
}

const expire = (store: SqliteVacancyPoolStore, ...members: readonly UnifiedVacancy[]) =>
  store.markExpired(
    members.map((member) => member.id),
    new Date().toISOString(),
  );

describe('expireClusterSources: архив только без единого живого источника', () => {
  it('повторная весть о той же снятой записи не трогает живые источники', () => {
    const hh = vacancy(HH, '1');
    const other = vacancy('alpha', 'a1');
    const gone = new Set([hh.id]);

    const first = expireClusterSources(clusterOf(hh, other), gone);
    const second = expireClusterSources(first, gone);

    expect(first.status).toBe('active');
    expect(first.sources).toEqual([other.provenance]);
    expect(second).toBe(first);
  });

  it('заниженный счётчик не архивирует кластер с живым источником', () => {
    const hh = vacancy(HH, '1');
    const other = vacancy('alpha', 'a1');

    const next = expireClusterSources(
      { ...clusterOf(hh, other), vacanciesCount: 1 },
      new Set([hh.id]),
    );

    expect(next.status).toBe('active');
    expect(next.vacanciesCount).toBe(1);
  });

  it('снята единственная запись с id через дефис (DOU) — кластер в архиве', () => {
    const dou = { ...vacancy('dou', '7'), id: 'dou-7' };

    const next = expireClusterSources(createClusterFromVacancy(dou), new Set([dou.id]));

    expect(next.status).toBe('archived');
  });

  it('ссылка карточки переходит со снятой записи на оставшийся источник', () => {
    const hh = vacancy(HH, '1');
    const other = vacancy('alpha', 'a1');

    const next = expireClusterSources(clusterOf(hh, other), new Set([hh.id]));

    expect(next.primaryUrl).toBe(other.url);
  });

  it('сняты все источники — кластер в архиве', () => {
    const hh = vacancy(HH, '1');
    const other = vacancy('alpha', 'a1');

    const next = expireClusterSources(clusterOf(hh, other), new Set([hh.id, other.id]));

    expect(next.status).toBe('archived');
  });
});

describe('archiveExpiredHhClusters с несколькими площадками (B761)', () => {
  it('снята только hh-запись — кластер остаётся в подборке после любого числа обходов', () => {
    const store = openStore();
    const hh = vacancy(HH, '1');
    const other = vacancy('alpha', 'a1');
    const id = seed(store, hh, other);
    expire(store, hh);

    expect(store.archiveExpiredHhClusters(100)).toBe(0);
    expect(store.archiveExpiredHhClusters(100)).toBe(0);
    expect(store.archiveExpiredHhClusters(100)).toBe(0);

    expect(store.getCluster(id)?.status).toBe('active');
    expect(store.getCluster(id)?.sources).toEqual([other.provenance]);
  });

  it('сняты записи всех площадок — кластер в архиве', () => {
    const store = openStore();
    const hh = vacancy(HH, '1');
    const other = vacancy('alpha', 'a1');
    const id = seed(store, hh, other);
    expire(store, hh, other);

    expect(store.archiveExpiredHhClusters(100)).toBe(1);
    expect(store.getCluster(id)?.status).toBe('archived');
  });

  it('кластеры с живыми источниками не останавливают обход на своём окне', () => {
    const store = openStore();
    const [first, second] = [vacancy(HH, '1'), vacancy(HH, '2')];
    seed(store, first, vacancy('alpha', 'a1'));
    seed(store, second, vacancy('alpha', 'a2'));
    const lone = vacancy(HH, '3');
    const loneId = seed(store, lone);
    expire(store, first, second, lone);

    const archived = [1, 1, 1].map((limit) => store.archiveExpiredHhClusters(limit));

    expect(archived).toEqual([0, 0, 1]);
    expect(store.getCluster(loneId)?.status).toBe('archived');
  });
});

describe('detachVacanciesByKeys при заниженном счётчике (B761)', () => {
  it('не удаляет кластер, у которого остался источник', () => {
    const store = openStore();
    const hh = vacancy(HH, '1');
    const other = vacancy('alpha', 'a1');
    const id = seed(store, hh, other);
    store.saveClusters([{ ...clusterOf(hh, other), vacanciesCount: 1 }]);

    const result = detachVacanciesByKeys(store, [{ id: hh.id, url: hh.url }]);

    expect(result).toEqual({ updated: 1, deleted: 0 });
    expect(store.getCluster(id)?.sources).toEqual([other.provenance]);
  });
});
