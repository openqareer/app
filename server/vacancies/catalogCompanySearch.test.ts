import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { COMPANY_KEY_CAP, readCompanyCatalogRows } from './catalogCompanySearch';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const directories: string[] = [];
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  stores.splice(0).forEach((store) => store.close());
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

/** Новее — больший индекс: список идёт от новых к старым. */
const cluster = (index: number, company: string): VacancyCluster => ({
  id: `cluster-${index}`,
  canonicalTitle: `Бухгалтер ${index}`,
  canonicalCompany: company,
  canonicalLocation: 'Москва',
  isRemote: false,
  descriptionSummary: 'Описание',
  skills: [],
  primaryUrl: `https://example.test/${index}`,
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

/** Старейшая карточка — Google, поверх неё чужие: окно просмотра до неё не достаёт. */
const RARE = ['Google', ...Array.from({ length: 11 }, () => 'Tech Corp')];

function open(companies: readonly string[]) {
  const directory = mkdtempSync(join(tmpdir(), 'catalog-company-'));
  directories.push(directory);
  const databasePath = join(directory, 'pool.db');
  const store = new SqliteVacancyPoolStore({ databasePath });
  stores.push(store);
  store.saveClusters(companies.map((company, index) => cluster(index, company)));
  const engine = new MultiSourceVacancyEngine({ sources: [], pool: store });
  const page = (query: Parameters<typeof engine.getPublicCatalogEntriesPage>[0]) =>
    engine.getPublicCatalogEntriesPage({ scanCap: 4, ...query });
  return { databasePath, page };
}

const ids = (page: { items: readonly { clusterId: string }[] } | undefined) =>
  (page?.items ?? []).map((item) => item.clusterId);

describe('фильтр каталога по редкой компании', () => {
  it('находит карточку далеко за окном просмотра с первой страницы', () => {
    const { page } = open(RARE);
    const found = page({ limit: 5, company: ' google ' });
    expect(ids(found)).toEqual(['cluster-0']);
    expect(found?.nextCursor).toBeUndefined();
  });

  it('без совпадений пустой список и никакого «Показать ещё»', () => {
    const { page } = open(RARE);
    const none = page({ limit: 5, company: 'Нет такой' });
    expect(ids(none)).toEqual([]);
    expect(none?.nextCursor).toBeUndefined();
  });

  it('листает все карточки компании по порядку, чужие с общим словом не берёт', () => {
    const { page } = open([
      'Bank of America',
      'Bank of Africa',
      'Bank of America',
      'Tech Corp',
      'Bank of America',
    ]);
    const first = page({ limit: 2, company: 'Bank of America' });
    expect(ids(first)).toEqual(['cluster-4', 'cluster-2']);
    const second = page({ limit: 2, company: 'Bank of America', after: first?.nextCursor });
    expect(ids(second)).toEqual(['cluster-0']);
    expect(second?.nextCursor).toBeUndefined();
  });

  it('учитывает место и формат', () => {
    const { page } = open(RARE);
    expect(ids(page({ limit: 5, company: 'Google', place: 'moscow' }))).toEqual(['cluster-0']);
    expect(ids(page({ limit: 5, company: 'Google', place: 'spb' }))).toEqual([]);
    const remote = page({ limit: 5, company: 'Google', format: 'remote' });
    expect(ids(remote)).toEqual([]);
    expect(remote?.nextCursor).toBeUndefined();
  });

  it('свежую карточку без ключей компании всё равно показывает', () => {
    const { databasePath, page } = open([...RARE.slice(1), 'Google']);
    const db = new DatabaseSync(databasePath);
    db.exec("DELETE FROM vacancy_cluster_keys WHERE kind = 'company_token'");
    db.close();
    expect(ids(page({ limit: 5, company: 'Google' }))).toEqual(['cluster-11']);
  });

  it('не берётся за название из одних слишком частых слов', () => {
    const { databasePath } = open(['Group']);
    const db = new DatabaseSync(databasePath);
    db.exec('BEGIN');
    const insert = db.prepare(
      "INSERT INTO vacancy_cluster_keys (kind, key, cluster_id) VALUES ('company_token', 'group', ?)",
    );
    for (let index = 0; index <= COMPANY_KEY_CAP; index += 1) insert.run(`other-${index}`);
    db.exec('COMMIT');
    expect(readCompanyCatalogRows(db, 'group', ['1'], [])).toBeNull();
    db.close();
  });
});
