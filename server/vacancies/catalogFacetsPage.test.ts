import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { runCatalogFacetsBatch } from './catalogFacetsBackfill';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const directories: string[] = [];
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  stores.splice(0).forEach((store) => store.close());
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

interface Spec {
  readonly company?: string;
  readonly remote?: boolean;
  readonly summary?: string;
  readonly from?: number;
  readonly to?: number;
  readonly currency?: string;
  readonly period?: 'month' | 'year';
}

/** Новее — больший индекс: список идёт от новых к старым. */
const cluster = (index: number, spec: Spec): VacancyCluster => ({
  id: `cluster-${index}`,
  canonicalTitle: 'Бухгалтер',
  canonicalCompany: spec.company ?? 'Tech Corp',
  canonicalLocation: 'Москва',
  isRemote: spec.remote ?? false,
  descriptionSummary: spec.summary ?? 'Описание',
  skills: [],
  primaryUrl: `https://example.test/${index}`,
  ...(spec.from !== undefined
    ? {
        salary: {
          from: spec.from,
          ...(spec.to !== undefined ? { to: spec.to } : {}),
          currency: spec.currency ?? 'RUR',
          period: spec.period ?? 'month',
        },
      }
    : {}),
  sources: [
    {
      sourceType: 'json_api',
      sourceId: 'src1',
      sourceUrl: `https://example.test/${index}`,
      observedAt: '2026-09-01T10:00:00.000Z',
    },
  ],
  firstObservedAt: `2026-09-${String(10 + index).padStart(2, '0')}T10:00:00.000Z`,
  lastSeenAt: '2026-09-28T10:00:00.000Z',
  status: 'active',
  vacanciesCount: 1,
});

function open(specs: readonly Spec[]) {
  const directory = mkdtempSync(join(tmpdir(), 'catalog-facets-'));
  directories.push(directory);
  const store = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  stores.push(store);
  store.saveClusters(specs.map((spec, index) => cluster(index, spec)));
  return { store, engine: new MultiSourceVacancyEngine({ sources: [], pool: store }) };
}

const titles = (items: readonly { clusterId: string }[]) => items.map((item) => item.clusterId);

describe('страница каталога с фильтром формата и зарплаты (B889)', () => {
  const specs: Spec[] = [
    { remote: true, from: 90_000, to: 90_000 },
    { summary: 'Гибридный формат работы', from: 200_000, to: 250_000 },
    { remote: true },
    { summary: 'Гибрид: два дня в офисе' },
    { from: 300_000, to: 300_000 },
  ];

  it('формат: удалённо — по флагу, гибрид — по тексту, остальные не попадают', () => {
    const { engine } = open(specs);
    const remote = engine.getPublicCatalogEntriesPage({ limit: 10, format: 'remote' });
    expect(titles(remote?.items ?? [])).toEqual(['cluster-2', 'cluster-0']);
    const hybrid = engine.getPublicCatalogEntriesPage({ limit: 10, format: 'hybrid' });
    expect(titles(hybrid?.items ?? [])).toEqual(['cluster-3', 'cluster-1']);
    expect(engine.getPublicCatalogEntriesPage({ limit: 10, format: 'office' })?.items).toEqual([]);
  });

  it('компания: точное название без учёта регистра и пробелов по краям, вместе с форматом', () => {
    const { engine } = open([
      { company: 'Сбер', remote: true },
      { company: 'Яндекс', remote: true },
      { company: 'Сбер' },
    ]);
    const sber = engine.getPublicCatalogEntriesPage({ limit: 10, company: ' сбер ' });
    expect(titles(sber?.items ?? [])).toEqual(['cluster-2', 'cluster-0']);
    const both = engine.getPublicCatalogEntriesPage({
      limit: 10,
      company: 'Сбер',
      format: 'remote',
    });
    expect(titles(both?.items ?? [])).toEqual(['cluster-0']);
    expect(engine.getPublicCatalogEntriesPage({ limit: 10, company: 'Нет такой' })?.items).toEqual(
      [],
    );
  });

  it('зарплата от: вакансия без зарплаты не показывается', () => {
    const { engine } = open(specs);
    const page = engine.getPublicCatalogEntriesPage({ limit: 10, salaryFrom: 100_000 });
    expect(titles(page?.items ?? [])).toEqual(['cluster-4', 'cluster-1']);
  });

  it('формат и зарплата вместе, в разделе места', () => {
    const { engine } = open(specs);
    const page = engine.getPublicCatalogEntriesPage({
      limit: 10,
      place: 'moscow',
      format: 'hybrid',
      salaryFrom: 220_000,
    });
    expect(titles(page?.items ?? [])).toEqual(['cluster-1']);
  });

  it('потолок просмотра: страница короче, курсор ведёт дальше и доходит до конца', () => {
    const many: Spec[] = Array.from({ length: 12 }, (_, index) => ({
      remote: index === 0,
    }));
    const { engine } = open(many);
    const first = engine.getPublicCatalogEntriesPage({
      limit: 5,
      format: 'remote',
      scanCap: 4,
    });
    expect(first?.items).toEqual([]);
    expect(first?.nextCursor).toBeDefined();
    let cursor = first?.nextCursor;
    const found: string[] = [];
    for (let guard = 0; cursor && guard < 10; guard += 1) {
      const page = engine.getPublicCatalogEntriesPage({
        limit: 5,
        format: 'remote',
        scanCap: 4,
        after: cursor,
      });
      found.push(...titles(page?.items ?? []));
      cursor = page?.nextCursor;
    }
    expect(found).toEqual(['cluster-0']);
  });

  it('запрос идёт по индексу списка и ключу фасетов, без обхода таблицы', () => {
    const { store } = open(specs);
    const db = new DatabaseSync(store['databasePath' as keyof typeof store] as string, {
      readOnly: true,
    });
    const plan = db
      .prepare(
        `EXPLAIN QUERY PLAN SELECT e.entry_key, e.published_ms, f.work_format, f.salary_month_rub FROM catalog_entries e
           LEFT JOIN catalog_entry_facets f ON f.cluster_id = e.cluster_id
          WHERE e.status = 'active' AND e.path <> '' AND e.place_slug = ?
          ORDER BY e.published_ms DESC, e.entry_key ASC`,
      )
      .all('moscow')
      .map((row) => (row as { detail: string }).detail)
      .join(' | ');
    expect(plan).toMatch(/catalog_entries_place/u);
    expect(plan).toMatch(/SEARCH f USING (?:PRIMARY KEY|INDEX)/u);
    expect(plan).not.toMatch(/SCAN|TEMP B-TREE/u);
    db.close();
  });
});

describe('заполнение таблицы фасетов для прежних строк (B889)', () => {
  it('пачками, с курсором, и повторный проход ничего не пишет', () => {
    const { store } = open([{ remote: true, from: 100_000 }, { summary: 'гибрид' }, {}]);
    const path = (store as unknown as { databasePath: string }).databasePath;
    const db = new DatabaseSync(path);
    db.exec('DELETE FROM catalog_entry_facets');
    const rates = { date: '2026-12-18', rubPerUnit: { USD: 80 } };
    let written = 0;
    for (let guard = 0; guard < 10; guard += 1) {
      const result = runCatalogFacetsBatch(db, 2, rates);
      written += result.written;
      if (result.completed) break;
    }
    expect(written).toBe(3);
    expect(db.prepare('SELECT count(*) AS n FROM catalog_entry_facets').get()).toEqual({ n: 3 });
    const again = runCatalogFacetsBatch(db, 2, rates);
    expect(again).toMatchObject({ written: 0, completed: true });
    db.close();
  });
});
