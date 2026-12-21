import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const HH = 'src-hh-search';
const directories: string[] = [];
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  stores.splice(0).forEach((store) => store.close());
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

function vacancy(n: number, text: string): UnifiedVacancy {
  const id = `${HH}:${n}`;
  const url = `https://hh.ru/vacancy/${n}`;
  const at = new Date(Date.UTC(2026, 11, 1) - n * 60_000).toISOString();
  return {
    id,
    fingerprint: id,
    title: `Аналитик ${n}`,
    company: 'Компания',
    location: 'Москва',
    description: text,
    fullDescription: text,
    requiredSkills: [],
    url,
    provenance: { sourceType: 'hh_search', sourceId: HH, sourceUrl: url, observedAt: at },
    publishedAt: at,
    status: 'active',
  };
}

describe('обход hh-записей без текста (B901)', () => {
  it('находит нужные строки среди строк с текстом и не распаковывает текст по числу заголовков', () => {
    const directory = mkdtempSync(join(tmpdir(), 'hh-scan-'));
    directories.push(directory);
    const store = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
    stores.push(store);
    const long = 'Описание вакансии с достаточно длинным текстом. '.repeat(40);
    const vacancies = Array.from({ length: 300 }, (_, n) => vacancy(n, n === 250 ? '' : long));
    store.mergeSourceSlice(HH, vacancies);

    const found = store.loadHhTextCandidates(undefined, 5);

    expect(found.ids).toEqual([`${HH}:250`]);
  });
});
