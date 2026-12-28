import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';
import { runCatalogFacetsBatch } from './catalogFacetsBackfill';
import { formatCell } from './catalogListingJobs';
import { trim } from './matchedVacancyPage';
import { parseHhSearchState } from './hhSearchState';
import { toCatalogEntry } from './vacancyCatalogPage';
import { createClusterFromVacancy, mergeVacancyIntoCluster } from './vacancyDeduplicator';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

/** B954: формат, названный площадкой, доходит до карточки и уходит вместе с записью. */
const directories: string[] = [];
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  stores.splice(0).forEach((store) => store.close());
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

const parsed = (elements: readonly string[]): UnifiedVacancy => {
  const state = {
    vacancySearchResult: {
      totalResults: 1,
      vacancies: [
        {
          vacancyId: 1,
          name: 'Бухгалтер',
          area: { name: 'Москва' },
          company: { id: 1, name: 'Ромашка' },
          links: { desktop: 'https://hh.ru/vacancy/1' },
          workFormats: [{ workFormatsElement: elements }],
        },
      ],
    },
  };
  const json = JSON.stringify(state).replaceAll('"', '&quot;');
  return parseHhSearchState(`<template id="HH-Lux-InitialState">${json}</template>`, {
    observedAt: '2026-12-20T10:00:00.000Z',
  }).vacancies[0]!;
};

const at = (id: string, elements: readonly string[] | undefined): UnifiedVacancy => {
  const base = parsed(elements ?? []);
  return {
    ...base,
    id,
    fingerprint: id,
    url: `https://hh.ru/vacancy/${id}`,
    provenance: {
      ...base.provenance,
      externalId: id,
      sourceUrl: `https://hh.ru/vacancy/${id}`,
    },
  };
};

const formatOf = (cluster: VacancyCluster) => toCatalogEntry(cluster)?.statedWorkFormat;

describe('формат, названный hh.ru', () => {
  it.each([
    [['ON_SITE'], false, 'office'],
    [['HYBRID'], false, 'hybrid'],
    [['ON_SITE', 'HYBRID'], false, 'hybrid'],
    [['ON_SITE', 'REMOTE'], true, undefined],
    [['FIELD_WORK'], false, undefined],
  ])('%j → удалённо %s, формат %s', (elements, remote, stated) => {
    const vacancy = parsed(elements);
    expect(vacancy.isRemote).toBe(remote);
    expect(vacancy.provenance.statedWorkFormat).toBe(stated);
  });

  it('поле исчезло при повторном чтении — формата у карточки нет', () => {
    const cluster = createClusterFromVacancy(at('1', ['ON_SITE']));
    expect(formatOf(cluster)).toBe('office');
    mergeVacancyIntoCluster(cluster, at('1', undefined));
    expect(formatOf(cluster)).toBeUndefined();
  });

  it('две записи спорят — формат не указан', () => {
    const cluster = createClusterFromVacancy(at('1', ['ON_SITE']));
    mergeVacancyIntoCluster(cluster, at('2', ['HYBRID']));
    expect(formatOf(cluster)).toBeUndefined();
  });

  it('запись без формата согласию не мешает', () => {
    const cluster = createClusterFromVacancy(at('1', undefined));
    mergeVacancyIntoCluster(cluster, at('2', ['HYBRID']));
    expect(formatOf(cluster)).toBe('hybrid');
  });

  it('запись ушла из склейки — её формат уходит с ней', () => {
    const cluster = createClusterFromVacancy(at('1', ['ON_SITE']));
    mergeVacancyIntoCluster(cluster, at('2', ['HYBRID']));
    expect(formatOf({ ...cluster, sources: cluster.sources.slice(1) })).toBe('hybrid');
  });

  it('пересчёт фасетов не возвращает и не стирает записанный формат', () => {
    const directory = mkdtempSync(join(tmpdir(), 'work-format-'));
    directories.push(directory);
    const databasePath = join(directory, 'pool.db');
    const store = new SqliteVacancyPoolStore({ databasePath });
    stores.push(store);
    const cluster = createClusterFromVacancy(at('1', ['ON_SITE']));
    store.saveClusters([cluster]);

    const db = new DatabaseSync(databasePath);
    const format = () => db.prepare('SELECT work_format AS f FROM catalog_entry_facets').all();
    const recount = () => {
      db.exec('DROP TABLE IF EXISTS catalog_facets_backfill_state');
      for (let guard = 0; guard < 5; guard += 1) {
        if (runCatalogFacetsBatch(db, 10, undefined).completed) break;
      }
    };
    recount();
    expect(format()).toEqual([{ f: 'office' }]);

    mergeVacancyIntoCluster(cluster, at('1', undefined));
    store.saveClusters([cluster]);
    recount();
    expect(format()).toEqual([{ f: 'unknown' }]);
    db.close();
  });
});

/** B954: на проде строки списка приходят из базы, а не из кластера. */
describe('B954: колонка «Формат работы» по строке из настоящего хранилища', () => {
  const written = (clusters: VacancyCluster[]) => {
    const directory = mkdtempSync(join(tmpdir(), 'work-format-'));
    directories.push(directory);
    const databasePath = join(directory, 'pool.db');
    const store = new SqliteVacancyPoolStore({ databasePath });
    stores.push(store);
    store.saveClusters(clusters);
    return { store, databasePath };
  };
  const cells = (store: SqliteVacancyPoolStore, format?: 'office' | 'hybrid') =>
    store
      .loadCatalogEntriesPage({ limit: 24, ...(format ? { format } : {}) })
      .items.map(formatCell);

  it.each([
    ['ON_SITE', 'office', 'На месте'],
    ['HYBRID', 'hybrid', 'Гибрид'],
  ] as const)('%s виден в списке, в отборе и у одной карточки', (element, format, shown) => {
    const { store } = written([createClusterFromVacancy(at('1', [element]))]);
    expect(cells(store)).toEqual([`<span>${shown}</span>`]);
    expect(cells(store, format)).toEqual([`<span>${shown}</span>`]);
    const [entry] = store.loadCatalogEntriesPage({ limit: 1 }).items;
    expect(formatCell(store.getCatalogEntry(entry!.key)!)).toBe(`<span>${shown}</span>`);
  });

  it('склейка из базы доходит до строки подбора кабинета', () => {
    const cluster = createClusterFromVacancy(at('1', ['ON_SITE']));
    const { store } = written([cluster]);
    const stored = store.getCluster(cluster.id)!;
    const row = trim({
      cluster: stored,
      explanation: { matchingPoints: [], missingPoints: [] },
    } as never);
    expect(row.cluster.workFormat).toBe('office');
  });

  it('записи спорят — «Не указан»', () => {
    const cluster = createClusterFromVacancy(at('1', ['ON_SITE']));
    mergeVacancyIntoCluster(cluster, at('2', ['HYBRID']));
    const { store } = written([cluster]);
    expect(cells(store)).toEqual([expect.stringContaining('Не указан')]);
  });

  it('таблицы фасетов нет — список читается как раньше', () => {
    const { store, databasePath } = written([createClusterFromVacancy(at('1', ['ON_SITE']))]);
    const db = new DatabaseSync(databasePath);
    db.exec('DROP TABLE catalog_entry_facets');
    db.close();
    expect(cells(store)).toEqual([expect.stringContaining('Не указан')]);
  });
});
