import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const HH = 'src-hh-search';
/** Часы стоят: тесты поиска не зависят от предела по времени. */
const still = () => 0;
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

    const found = store.loadHhTextCandidates(undefined, 5, still);

    expect(found.ids).toEqual([`${HH}:250`]);
  });

  const long = 'Описание вакансии с достаточно длинным текстом. '.repeat(40);
  const open = (count: number, textOf: (n: number) => string) => {
    const directory = mkdtempSync(join(tmpdir(), 'hh-scan-'));
    directories.push(directory);
    const databasePath = join(directory, 'pool.db');
    const store = new SqliteVacancyPoolStore({ databasePath });
    stores.push(store);
    store.mergeSourceSlice(
      HH,
      Array.from({ length: count }, (_, n) => vacancy(n, textOf(n))),
    );
    return { store, databasePath };
  };

  it('запоминает строки с текстом и возвращает их, когда текст пропал', () => {
    const { store, databasePath } = open(3, () => long);
    expect(store.loadHhTextCandidates(undefined, 5, still).ids).toEqual([]);
    const database = new DatabaseSync(databasePath, { readOnly: true });
    const marks = database
      .prepare("SELECT count(*) AS n FROM vacancy_text_check_mark WHERE scope = 'hh'")
      .get() as { n: number };
    database.close();
    expect(marks.n).toBe(3);

    // Повторное чтение выдачи дочитанный текст не стирает: запись меняем напрямую.
    const writer = new DatabaseSync(databasePath);
    writer
      .prepare('UPDATE vacancy_pool SET payload = ? WHERE id = ?')
      .run(JSON.stringify(vacancy(1, '')), `${HH}:1`);
    writer.prepare('DELETE FROM vacancy_pool_text WHERE id = ?').run(`${HH}:1`);
    writer.close();

    expect(store.loadHhTextCandidates(undefined, 5, still).ids).toEqual([`${HH}:1`]);
  });

  it('вызов ограничен по времени и отдаёт позицию, с которой идти дальше', () => {
    const { store } = open(120, (n) => (n === 110 ? '' : long));
    let ms = 0;
    const clock = () => (ms += 1_000);

    const first = store.loadHhTextCandidates(undefined, 5, clock);
    expect(first.ids).toEqual([]);
    expect(first.cursor).toBeDefined();

    let page = first;
    const found: string[] = [];
    while (page.cursor && found.length === 0) {
      page = store.loadHhTextCandidates(page.cursor, 5, clock);
      found.push(...page.ids);
    }
    expect(found).toEqual([`${HH}:110`]);
  });
});
