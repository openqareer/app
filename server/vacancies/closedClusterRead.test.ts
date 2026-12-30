import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { clusterVacancies } from './vacancyDeduplicator';
import { MAX_CHECKED_CLUSTER_BYTES } from './clusterOpenRecord';

const directories: string[] = [];
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  for (const store of stores.splice(0)) store.close();
  for (const directory of directories.splice(0))
    rmSync(directory, { recursive: true, force: true });
});

const SOURCE = 'ats-greenhouse-acme';

function vacancy(id: string): UnifiedVacancy {
  return {
    id: `${SOURCE}:${id}`,
    fingerprint: `fp-${id}`,
    title: id === 'open' ? 'Head of Logistics' : 'Head of Marketing',
    company: id === 'open' ? 'Synthetic Company' : 'Other Works',
    location: 'Москва',
    description: 'Synthetic description of the role in the synthetic company.',
    requiredSkills: [],
    url: `https://boards.example.com/${id}`,
    provenance: {
      sourceType: 'ats',
      sourceId: SOURCE,
      externalId: id,
      sourceUrl: `https://boards.example.com/${id}`,
      observedAt: new Date().toISOString(),
    },
    publishedAt: new Date().toISOString(),
    status: 'active',
  } as unknown as UnifiedVacancy;
}

function openStore(databasePath = temporaryDatabasePath()): SqliteVacancyPoolStore {
  const store = new SqliteVacancyPoolStore({ databasePath });
  stores.push(store);
  return store;
}

function temporaryDatabasePath(): string {
  const directory = mkdtempSync(join(tmpdir(), 'closed-cluster-read-'));
  directories.push(directory);
  return join(directory, 'pool.sqlite');
}

function publish(store: SqliteVacancyPoolStore) {
  const rows = [vacancy('open'), vacancy('second')];
  store.replaceSourceSlice(SOURCE, rows);
  const clusters = clusterVacancies(rows);
  store.replaceClusters(clusters);
  const entries = store.loadCatalogEntriesPage({ limit: 10 }).items;
  return { clusters, entries };
}

describe('B941: карточка без открытой записи не показывается', () => {
  it('скрывает из списка, поиска и карточки, когда все записи сняты', () => {
    const store = openStore();
    const { clusters, entries } = publish(store);
    expect(entries).toHaveLength(2);
    const closed = entries.find((entry) => entry.title === 'Head of Marketing')!;

    store.markExpired([`${SOURCE}:second`], new Date().toISOString());

    expect(clusters).toHaveLength(2);
    expect(store.loadCatalogEntriesPage({ limit: 10 }).items.map((item) => item.key)).not.toContain(
      closed.key,
    );
    expect(store.getCatalogEntry(closed.key)).toBeUndefined();
    expect(
      store.loadCatalogEntriesPage({ limit: 10, title: 'marketing' }).items.map((item) => item.key),
    ).not.toContain(closed.key);
    expect(store.isClosedCluster(closed.clusterId)).toBe(true);
    expect(store.loadClustersByCompany('Other Works', 10).map((item) => item.id)).not.toContain(
      closed.clusterId,
    );
    const day = 24 * 60 * 60 * 1000;
    const window = { fromMs: Date.now() - day, toMs: Date.now() + day };
    expect(
      store.queryVacancies({ window, offset: 0, limit: 10 }).items.map((item) => item.id),
    ).toEqual([`${SOURCE}:open`]);
    const open = entries.find((entry) => entry.key !== closed.key)!;
    expect(store.getCatalogEntry(open.key)).toBeDefined();
  });
});

describe('B941: гигантская карточка не разбирается в запросе', () => {
  it('остаётся видимой и не читается, даже когда исходная запись снята', () => {
    const databasePath = temporaryDatabasePath();
    const store = openStore(databasePath);
    const { entries } = publish(store);
    const huge = entries.find((entry) => entry.title === 'Head of Marketing')!;
    store.markExpired([`${SOURCE}:second`], new Date().toISOString());
    const database = new DatabaseSync(databasePath);
    database
      .prepare(
        `UPDATE vacancy_clusters
            SET cluster_json = json_set(cluster_json, '$.padding', printf('%.*c', ?, 'x'))
          WHERE id = ?`,
      )
      .run(MAX_CHECKED_CLUSTER_BYTES, huge.clusterId);
    database.close();
    const parse = vi.spyOn(JSON, 'parse');

    expect(store.isClosedCluster(huge.clusterId)).toBe(false);

    const longest = Math.max(0, ...parse.mock.calls.map(([text]) => text.length));
    parse.mockRestore();
    expect(longest).toBeLessThan(MAX_CHECKED_CLUSTER_BYTES);
    expect(store.getCatalogEntry(huge.key)).toBeDefined();
    expect(store.loadCatalogEntriesPage({ limit: 10 }).items.map((item) => item.key)).toContain(
      huge.key,
    );
  });
});
