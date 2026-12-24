import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { setTranslatorSource } from '../../shared/i18n/t';
import { inLanguage, languageTranslator, requestLanguage } from '../i18n/requestLanguage';
import { languageList, type LanguageListRequest } from './catalogLanguageList';
import { jobsTable } from './catalogListingJobs';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const directories: string[] = [];
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  stores.splice(0).forEach((store) => store.close());
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

/** Новее — больший индекс. */
const cluster = (index: number, company: string, location = 'Berlin'): VacancyCluster => ({
  id: `cluster-${index}`,
  canonicalTitle: `Software Engineer ${index}`,
  canonicalCompany: company,
  canonicalLocation: location,
  isRemote: false,
  descriptionSummary:
    'We are looking for a developer to join the team and build the product with us.',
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

/** Google только в самой старой карточке Берлина и в Москве: окно свежих до неё не достаёт. */
const CLUSTERS = [
  cluster(0, 'Google'),
  cluster(1, 'Google', 'Москва'),
  ...Array.from({ length: 10 }, (_, at) => cluster(at + 2, 'Tech Corp')),
];

function search(filter: Partial<LanguageListRequest>) {
  const directory = mkdtempSync(join(tmpdir(), 'catalog-language-company-'));
  directories.push(directory);
  const store = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  stores.push(store);
  store.saveClusters(CLUSTERS);
  const engine = new MultiSourceVacancyEngine({ sources: [], pool: store });
  return languageList(engine, (query) => engine.getPublicCatalogEntriesPage(query), {
    code: 'en',
    places: ['berlin', 'london'],
    perPlace: 4,
    ...filter,
  });
}

describe('B928: компания без должности на списке языка', () => {
  it('находит редкую компанию за окном свежих и только в городах языка', () => {
    const found = search({ company: 'google' });
    expect(found?.keys).toHaveLength(1);
    expect(found?.next).toBeUndefined();
  });

  it('компании нет: пусто и без продолжения', () => {
    const found = search({ company: 'Nobody Inc' });
    expect(found?.keys).toEqual([]);
    expect(found?.next).toBeUndefined();
  });

  it('остальные фильтры действуют вместе с компанией', () => {
    expect(search({ company: 'google', format: 'remote' })?.keys).toEqual([]);
  });
});

describe('B928: что скрипту списка дочитывать самому', () => {
  beforeAll(() => setTranslatorSource(() => languageTranslator(requestLanguage())));

  const table = (language: 'en' | 'ru', href: string) =>
    inLanguage(language, () => jobsTable([], href));

  it('пустой кусок под фильтром на другом языке дочитывается', () => {
    for (const filter of ['salary=5000', 'format=remote', 'company=google']) {
      const html = table('en', `/vacancies?${filter}&from=x`);
      expect(html).toContain('data-fill-empty');
      expect(html).toContain('data-t-none=');
      expect(html).toContain('data-t-empty=');
    }
  });

  it('без фильтра и на русском всё по-прежнему', () => {
    expect(table('en', '/vacancies?from=x')).not.toContain('data-fill-empty');
    expect(table('ru', '/vacancies?company=google&from=x')).not.toContain('data-fill-empty');
  });
});
