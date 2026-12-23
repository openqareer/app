import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { languageList } from './catalogLanguageList';
import { TITLE_KEY_CAP, readTitleCatalogRows } from './catalogTitleSearch';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { FACET_SCAN_CAP } from './vacancyCatalogProjection';

const directories: string[] = [];
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  vi.unstubAllEnvs();
  stores.splice(0).forEach((store) => store.close());
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

/** Новее — больший индекс: список идёт от новых к старым. */
const cluster = (index: number, title: string, city = 'Paris'): VacancyCluster => ({
  id: `cluster-${index}`,
  canonicalTitle: title,
  canonicalCompany: `Acme ${index}`,
  canonicalLocation: city,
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

const TITLES: readonly (readonly [string, string?])[] = [
  ['Comptable (H/F)'],
  ['Développeur Web', 'Lyon'],
  ...Array.from({ length: 10 }, () => ['Product Manager'] as const),
];

function open(titles: readonly (readonly [string, string?])[] = TITLES) {
  const directory = mkdtempSync(join(tmpdir(), 'catalog-title-'));
  directories.push(directory);
  const databasePath = join(directory, 'pool.db');
  const store = new SqliteVacancyPoolStore({ databasePath });
  stores.push(store);
  store.saveClusters(titles.map(([title, city], index) => cluster(index, title, city)));
  const engine = new MultiSourceVacancyEngine({ sources: [], pool: store });
  const page = (query: Parameters<typeof engine.getPublicCatalogEntriesPage>[0]) =>
    engine.getPublicCatalogEntriesPage({ scanCap: 4, ...query });
  return { databasePath, page };
}

const ids = (page: { items: readonly { clusterId: string }[] } | undefined) =>
  (page?.items ?? []).map((item) => item.clusterId);

describe('поиск списка каталога по названию вакансии', () => {
  it('находит редкое название далеко за окном просмотра', () => {
    const { page } = open();
    const found = page({ limit: 5, title: ' comptable ' });
    expect(ids(found)).toEqual(['cluster-0']);
    expect(found?.nextCursor).toBeUndefined();
  });

  it('требует все слова названия и учитывает город', () => {
    const { page } = open();
    expect(ids(page({ limit: 5, title: 'développeur web', place: 'lyon' }))).toEqual(['cluster-1']);
    expect(ids(page({ limit: 5, title: 'développeur web', place: 'paris' }))).toEqual([]);
    expect(ids(page({ limit: 5, title: 'développeur java' }))).toEqual([]);
  });

  it('без совпадений пустой список без «Показать ещё»', () => {
    const { page } = open();
    const none = page({ limit: 5, title: 'glassblower' });
    expect(ids(none)).toEqual([]);
    expect(none?.nextCursor).toBeUndefined();
  });

  it('строка без единого слова ничего не находит', () => {
    const { page } = open();
    expect(ids(page({ limit: 5, title: '!!' }))).toEqual([]);
  });

  it('скрытую карточку без текста не находит', () => {
    vi.stubEnv('OPENQAREER_HIDE_NO_TEXT', 'on');
    const { databasePath, page } = open();
    const db = new DatabaseSync(databasePath);
    db.exec("INSERT INTO catalog_text_hidden VALUES ('cluster-0')");
    db.close();
    expect(ids(page({ limit: 5, title: 'comptable' }))).toEqual([]);
  });

  it('страница языка делит окно просмотра между городами', () => {
    const caps = (title?: string) => {
      const seen: (number | undefined)[] = [];
      const places = ['paris', 'lyon', 'lille', 'nantes'];
      languageList({}, (query) => (seen.push(query.scanCap), { items: [], total: 0 }), {
        code: 'fr',
        places,
        perPlace: 5,
        ...(title ? { title } : {}),
      });
      return seen;
    };
    expect(caps('manager')).toEqual(Array(4).fill(FACET_SCAN_CAP / 4));
    expect(caps()).toEqual(Array(4).fill(undefined));
  });

  it('листает совпадения по порядку', () => {
    const { page } = open();
    const first = page({ limit: 6, title: 'product manager' });
    const second = page({ limit: 6, title: 'product manager', after: first?.nextCursor });
    expect([...ids(first), ...ids(second)]).toEqual(
      Array.from({ length: 10 }, (_, index) => `cluster-${11 - index}`),
    );
    expect(second?.nextCursor).toBeUndefined();
  });

  it('слишком частые слова читает просмотром свежих вакансий, а не по ключам', () => {
    const { databasePath, page } = open();
    const db = new DatabaseSync(databasePath);
    db.exec('BEGIN');
    const insert = db.prepare(
      "INSERT INTO vacancy_cluster_keys (kind, key, cluster_id) VALUES ('title_token', ?, ?)",
    );
    for (let index = 0; index <= TITLE_KEY_CAP; index += 1) insert.run('manager', `other-${index}`);
    db.exec('COMMIT');
    expect(readTitleCatalogRows(db, 'manager', {})).toBeNull();
    db.close();
    const found = page({ limit: 3, title: 'manager' });
    expect(ids(found)).toEqual(['cluster-11', 'cluster-10', 'cluster-9']);
    expect(found?.nextCursor).toBeDefined();
  });
});
