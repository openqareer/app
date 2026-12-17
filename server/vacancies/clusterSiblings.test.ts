import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';
import { backfillCityPlaces, refreshDirtyCities } from './cityPlacesTable';
import { withCardPlaceItems } from './clusterPlaces';
import { withoutClosedRows } from './closedRows';
import { filterMatchedVacancies, matchedVacanciesQuerySchema } from './matchedVacancyFilters';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { createClusterFromVacancy } from './vacancyDeduplicator';

const SOURCE = 'src-hh-search';

function record(n: number, location: string, over: Partial<UnifiedVacancy> = {}): UnifiedVacancy {
  const url = `https://hh.ru/vacancy/${n}`;
  return {
    id: `${SOURCE}:${n}`,
    fingerprint: `f${n}`,
    title: 'Директор по данным',
    company: 'Мечел',
    location,
    description: 'Платформа данных',
    requiredSkills: [],
    isRemote: false,
    url,
    publishedAt: new Date().toISOString(),
    status: 'active',
    provenance: {
      sourceType: 'json_api',
      sourceId: SOURCE,
      externalId: String(n),
      sourceUrl: url,
      observedAt: new Date().toISOString(),
    },
    ...over,
  } as UnifiedVacancy;
}

const VIDNOE = record(1, 'Видное');
const BELORETSK = record(2, 'Белорецк');
const ALONE = record(3, 'Казань', { company: 'Другая' });
const ARCHIVED = record(4, 'Челябинск', { status: 'archived' });

function clusterOf(records: readonly UnifiedVacancy[]): VacancyCluster {
  return {
    ...createClusterFromVacancy(records[0]!),
    sources: records.map((item) => item.provenance),
    vacanciesCount: records.length,
  };
}

const closers: Array<() => void> = [];
afterEach(() => {
  for (const close of closers.splice(0)) close();
});

function openStore() {
  const directory = mkdtempSync(join(tmpdir(), 'cluster-siblings-'));
  const databasePath = join(directory, 'pool.db');
  const store = new SqliteVacancyPoolStore({ databasePath });
  const database = new DatabaseSync(databasePath);
  closers.push(() => {
    database.close();
    store.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const records = [VIDNOE, BELORETSK, ALONE, ARCHIVED];
  store.replaceSourceSlice(SOURCE, records);
  // Склейка названа не так, как вакансия из строки (случай Мечела на проде).
  const mixed = clusterOf([VIDNOE, BELORETSK, ARCHIVED]);
  store.saveClusters([
    { ...mixed, canonicalTitle: 'Ведущий специалист по закупкам' },
    clusterOf([ALONE]),
  ]);
  return { store, database };
}

const named = (rows: readonly { id: string }[]) => rows.map((row) => row.id).sort();

describe('B879: готовые города склейки', () => {
  it('изменившуюся склейку помечают триггеры; одиночная строк не получает', async () => {
    const { store, database } = openStore();
    const seeds = [VIDNOE.id, ALONE.id];
    expect(store.clusterSiblings(seeds)).toEqual([]);

    refreshDirtyCities(database, 10);

    expect(named(store.clusterSiblings(seeds))).toEqual([VIDNOE.id, BELORETSK.id]);
    expect(named(await store.clusterSiblingsAsync(seeds))).toEqual([VIDNOE.id, BELORETSK.id]);
    expect(named(store.clusterSiblings([ALONE.id], [ALONE.id]))).toEqual([ALONE.id]);
    expect(database.prepare('SELECT COUNT(*) AS n FROM vacancy_city_places').get()).toEqual({
      n: 1,
    });
  });

  it('старые склейки заполняются порциями, снятая запись пересчитывает свою', () => {
    const { store, database } = openStore();
    database.exec('DELETE FROM vacancy_city_dirty');
    while (!backfillCityPlaces(database, 1));
    expect(named(store.clusterSiblings([VIDNOE.id]))).toEqual([VIDNOE.id, BELORETSK.id]);

    database
      .prepare('UPDATE vacancy_pool_index SET expired = 1 WHERE id = ?')
      .run(BELORETSK.id);
    refreshDirtyCities(database, 10);
    expect(store.clusterSiblings([VIDNOE.id])).toEqual([]);

    // Запись вернулась — город возвращается, хотя в `members` её уже не было.
    database.prepare('UPDATE vacancy_pool_index SET expired = 0 WHERE id = ?').run(BELORETSK.id);
    refreshDirtyCities(database, 10);
    expect(named(store.clusterSiblings([VIDNOE.id]))).toEqual([VIDNOE.id, BELORETSK.id]);

    // Сменился город записи — склейка пересчитана.
    database
      .prepare("UPDATE vacancy_pool SET payload = json_set(payload, '$.location', 'Тверь') WHERE id = ?")
      .run(BELORETSK.id);
    refreshDirtyCities(database, 10);
    expect(store.clusterSiblings([VIDNOE.id]).map((row) => row.location)).toContain('Тверь');
  });

  it('город участника, не прошедшего отбор, есть в подборке, и фильтр по нему находит', async () => {
    const { store, database } = openStore();
    refreshDirtyCities(database, 10);
    vi.spyOn(store, 'queryMatchCandidatesAsync').mockResolvedValue([VIDNOE]);
    const engine = new MultiSourceVacancyEngine({ sources: [], pool: store });

    const matched = await engine.getMatchedVacanciesAsync({ targetRoles: [], confirmedSkills: [], confirmedFacts: [] } as never);

    expect(matched[0]!.cluster.places?.map((place) => place.city)).toEqual(['Видное', 'Белорецк']);
    const found = filterMatchedVacancies(
      matched,
      matchedVacanciesQuerySchema.parse({ place: ['Белорецк'] }),
      [],
    );
    expect(found).toHaveLength(1);
    // Снятую с площадки запись не называют ни фильтр, ни строка.
    const open = withoutClosedRows(matched, new Set([BELORETSK.id]));
    expect(
      filterMatchedVacancies(
        open,
        matchedVacanciesQuerySchema.parse({ place: ['Белорецк'] }),
        [],
      ),
    ).toHaveLength(0);
    // Строка страницы называет тот же набор; снятая с площадки запись уходит.
    expect(withCardPlaceItems(engine, matched)[0]!.cluster.places).toEqual(
      matched[0]!.cluster.places,
    );
    expect(
      withCardPlaceItems(engine, matched, new Set([BELORETSK.id]))[0]!.cluster,
    ).not.toHaveProperty('places');
  });
});
