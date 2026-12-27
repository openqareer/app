import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { runCatalogFacetsBatch } from './catalogFacetsBackfill';
import { figuresBlock } from './catalogListingFigures';
import type { SectionFacts } from './catalogSectionFacts';
import { parseHhSearchState } from './hhSearchState';
import { createClusterFromVacancy, mergeVacancyIntoCluster } from './vacancyDeduplicator';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

/** B954: формат, названный площадкой, доходит до карточки; доли по малой части не показываются. */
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
    expect(vacancy.statedWorkFormat).toBe(stated);
  });

  it('повторное чтение той же вакансии меняет формат кластера', () => {
    const cluster = createClusterFromVacancy(parsed(['ON_SITE']));
    mergeVacancyIntoCluster(cluster, parsed(['HYBRID']));
    expect(cluster.statedWorkFormat).toBe('hybrid');
  });

  it('пишется в карточку и переживает пересчёт фасетов', () => {
    const directory = mkdtempSync(join(tmpdir(), 'work-format-'));
    directories.push(directory);
    const databasePath = join(directory, 'pool.db');
    const store = new SqliteVacancyPoolStore({ databasePath });
    stores.push(store);
    store.saveClusters([createClusterFromVacancy(parsed(['ON_SITE']))]);

    const db = new DatabaseSync(databasePath);
    const format = () => db.prepare('SELECT work_format AS f FROM catalog_entry_facets').all();
    expect(format()).toEqual([{ f: 'office' }]);
    for (let guard = 0; guard < 5; guard += 1) {
      if (runCatalogFacetsBatch(db, 10, undefined).completed) break;
    }
    expect(format()).toEqual([{ f: 'office' }]);
    db.close();
  });
});

describe('блок «Как работают»', () => {
  const block = (sample: number, open: number): string => {
    const facts: SectionFacts = {
      companies: [{ name: 'Сбер', count: 3 }],
      formats: { remote: sample, hybrid: 0, office: 0, sample },
      median: null,
      open,
      computedOn: '2026-12-27',
    };
    return figuresBlock(
      { figures: facts },
      { placeGen: 'Москвы' } as Parameters<typeof figuresBlock>[1],
      '/vacancies/moscow',
      null,
    );
  };

  it('скрыт, когда формат известен меньше чем у 80 % раздела', () => {
    expect(block(13_887, 88_574)).not.toContain('Как работают');
    expect(block(799, 1000)).not.toContain('Как работают');
  });

  it('показан от 80 %', () => {
    expect(block(800, 1000)).toContain('Как работают');
  });
});
