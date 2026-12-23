import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync, type StatementSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { clusterKeys, clusterVacancies } from './vacancyDeduplicator';

/**
 * B702 (прод 16.12): кластер на 62 тысячи записей (23 МБ, 123 тысячи ключей) держал блокировку
 * записи по 1,4 с, из них сама запись ~0,2 с: остальное — JSON, ключи и их разность под `BEGIN`.
 */

const cleanups: Array<() => void> = [];
afterEach(() => cleanups.splice(0).forEach((cleanup) => cleanup()));

function hh(id: string): UnifiedVacancy {
  const url = `https://hh.ru/vacancy/${id}`;
  return {
    id: `src-hh-search:${id}`,
    fingerprint: `src-hh-search:${id}`,
    title: 'Повар',
    company: 'Альфа',
    location: 'Москва',
    description: '',
    requiredSkills: [],
    url,
    provenance: {
      sourceType: 'hh',
      sourceId: 'src-hh-search',
      externalId: id,
      sourceUrl: url,
      observedAt: '2026-11-01T04:49:34.596Z',
    },
    publishedAt: '2026-11-01T04:49:34.596Z',
    status: 'active',
  };
}

function setup() {
  const directory = mkdtempSync(join(tmpdir(), 'cluster-write-'));
  const databasePath = join(directory, 'pool.db');
  const store = new SqliteVacancyPoolStore({ databasePath, writeBudgetMs: 60_000 });
  const database = (store as unknown as { database: DatabaseSync }).database;
  const other = new DatabaseSync(databasePath);
  cleanups.push(() => {
    other.close();
    store.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const [cluster] = clusterVacancies([hh('1'), hh('2')]);
  return { store, database, other, cluster: cluster! };
}

/** Видит каждое чтение по кластеру: было ли оно под блокировкой записи. */
function watchReads(database: DatabaseSync, pattern: RegExp, after: () => void = () => undefined) {
  const inTransaction: boolean[] = [];
  const prepare = database.prepare.bind(database);
  database.prepare = ((sql: string) => {
    const statement = prepare(sql);
    if (!pattern.test(sql)) return statement;
    for (const method of ['all', 'get'] as const) {
      const original = statement[method].bind(statement) as (...params: unknown[]) => unknown;
      statement[method] = ((...params: Parameters<StatementSync['all']>) => {
        inTransaction.push(database.isTransaction);
        const result = original(...params);
        after();
        return result;
      }) as never;
    }
    return statement;
  }) as DatabaseSync['prepare'];
  return inTransaction;
}

const keyLines = (keys: ReadonlyArray<{ kind: string; key: string }>) =>
  keys.map(({ kind, key }) => `${kind} ${key}`).sort();

const storedKeys = (database: DatabaseSync, clusterId: string) =>
  keyLines(
    database
      .prepare('SELECT kind, key FROM vacancy_cluster_keys WHERE cluster_id = ?')
      .all(clusterId) as Array<{ kind: string; key: string }>,
  );

const wantedKeys = (cluster: VacancyCluster) => [...new Set(keyLines(clusterKeys(cluster)))];

describe('запись кластера: в транзакции только операторы записи (B702)', () => {
  it('ключи и прежняя строка читаются, а JSON собирается до блокировки', () => {
    const { store, database, cluster } = setup();
    store.saveClusters([cluster]);
    const keyReads = watchReads(database, /SELECT kind, key FROM vacancy_cluster_keys/u);
    const rowReads = watchReads(database, /instr\(cluster_json/u);
    const serialized: boolean[] = [];
    const watched = {
      ...cluster,
      toJSON() {
        serialized.push(database.isTransaction);
        return cluster;
      },
    };

    store.saveClusters([watched]);

    expect(keyReads).toEqual([false]);
    expect(rowReads).toEqual([false]);
    expect(serialized).toEqual([false]);
  });

  it('чужая запись между чтением и блокировкой: ключи перечитываются внутри', () => {
    const { store, database, other, cluster } = setup();
    store.saveClusters([cluster]);
    const before = storedKeys(other, cluster.id);
    let written = false;
    const reads = watchReads(database, /SELECT kind, key FROM vacancy_cluster_keys/u, () => {
      if (written) return;
      written = true;
      other.prepare('DELETE FROM vacancy_cluster_keys WHERE cluster_id = ?').run(cluster.id);
      other
        .prepare('INSERT INTO vacancy_cluster_keys (kind, key, cluster_id) VALUES (?, ?, ?)')
        .run('url', 'чужой-ключ', cluster.id);
    });

    store.saveClusters([cluster]);

    expect(reads).toEqual([false, true]);
    expect(storedKeys(other, cluster.id)).toEqual(before);
  });

  it('один кластер дважды в партии: ключи как у последней записи', () => {
    const { store, other, cluster } = setup();
    const [shrunk] = clusterVacancies([hh('1')]);
    const last = { ...shrunk!, id: cluster.id };

    store.saveClusters([cluster, last]);

    expect(storedKeys(other, cluster.id)).toEqual(wantedKeys(last));
  });
});
