import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';
import { registerPoolText } from './poolText';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const HH = 'src-hh-search';
const directories: string[] = [];
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  vi.restoreAllMocks();
  stores.splice(0).forEach((store) => store.close());
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

function open(): { store: SqliteVacancyPoolStore; path: string } {
  const directory = mkdtempSync(join(tmpdir(), 'hh-keyset-'));
  directories.push(directory);
  const path = join(directory, 'pool.db');
  const store = new SqliteVacancyPoolStore({ databasePath: path });
  stores.push(store);
  return { store, path };
}

function hh(n: number, at: string): UnifiedVacancy {
  const id = `${HH}:${n}`;
  const url = `https://hh.ru/vacancy/${n}`;
  return {
    id,
    fingerprint: id,
    title: `Аналитик ${n}`,
    company: 'Компания',
    location: 'Москва',
    description: '',
    requiredSkills: [],
    url,
    provenance: { sourceType: 'hh_search', sourceId: HH, sourceUrl: url, observedAt: at },
    publishedAt: at,
    status: 'active',
  };
}

function clusterOf(vacancy: UnifiedVacancy): VacancyCluster {
  return {
    id: `cluster-${vacancy.id}`,
    canonicalTitle: 'Senior Data Analyst',
    canonicalCompany: vacancy.company,
    canonicalLocation: 'Moscow',
    isRemote: false,
    descriptionSummary: '',
    skills: [],
    primaryUrl: vacancy.url,
    sources: [vacancy.provenance],
    firstObservedAt: vacancy.publishedAt,
    lastSeenAt: vacancy.publishedAt,
    status: 'active',
    vacanciesCount: 1,
  };
}

/** Планы запросов обхода, которые обход сам и подготовил. */
function walkPlans(store: SqliteVacancyPoolStore, path: string, cursor: string): string[] {
  const prepare = vi.spyOn(DatabaseSync.prototype, 'prepare');
  store.loadHhTextCandidates(cursor, 10);
  const statements = prepare.mock.calls.map(([sql]) => sql).filter((sql) => sql.includes('need'));
  prepare.mockRestore();
  const reader = new DatabaseSync(path, { readOnly: true });
  registerPoolText(reader);
  try {
    return statements.map((sql) =>
      reader
        .prepare(`EXPLAIN QUERY PLAN ${sql}`)
        .all(1, 1, 'a', 10)
        .map((row) => String(row.detail))
        .join('\n'),
    );
  } finally {
    reader.close();
  }
}

describe('B761: курсор обхода текстов hh прыгает по индексу, а не читает всё с начала', () => {
  it('обе фазы ограничивают индекс датой курсора', () => {
    const { store, path } = open();
    const plans = walkPlans(store, path, 'catalog|1|a');

    expect(plans.length).toBeGreaterThanOrEqual(2);
    expect(plans[0]).toContain('published_ms<?');
    expect(plans.at(-1)).toContain('published_ms<?');
  });

  it('записи с одной датой не теряются и не повторяются на границе порции', () => {
    const { store } = open();
    const at = new Date(Date.now() - 86_400_000).toISOString();
    const vacancies = [1, 2, 3, 4, 5].map((n) => hh(n, at));
    store.mergeSourceSlice(HH, vacancies);
    store.saveClusters(vacancies.slice(0, 3).map(clusterOf));

    const seen: string[] = [];
    let cursor: string | undefined = 'catalog|9999999999999|';
    for (let turn = 0; turn < 10 && cursor !== undefined; turn += 1) {
      const page = store.loadHhTextCandidates(cursor, 2);
      seen.push(...page.ids);
      cursor = page.cursor;
    }

    expect([...seen].sort()).toEqual(vacancies.map((item) => item.id));
  });
});
