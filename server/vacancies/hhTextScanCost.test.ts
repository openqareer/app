import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { unpackPayload } from './poolText';
import { MARK_RULE_VERSION } from './textCheckMarks';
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
    const reader = new DatabaseSync(databasePath, { readOnly: true });
    const sigs = reader.prepare('SELECT sig FROM vacancy_text_check_mark').all() as Array<{
      sig: string;
    }>;
    reader.close();
    expect(sigs.every((row) => row.sig.startsWith(`${MARK_RULE_VERSION.hh}:`))).toBe(true);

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

  it('распаковывает текст строки один раз за проход', () => {
    const { store } = open(20, () => long);
    const { database } = store as unknown as { database: DatabaseSync };
    let calls = 0;
    database.function('oq_pool_payload', { varargs: false }, (payload, pack) => {
      calls += 1;
      return unpackPayload(payload as string, pack as Uint8Array);
    });

    store.loadHhTextCandidates(undefined, 5, still);

    expect(calls).toBe(20);
  });

  it('страница роли берёт текст раз на строку и пишет отметки одной транзакцией', () => {
    const { store } = open(3, () => long);
    const { database } = store as unknown as { database: DatabaseSync };
    const role = database.prepare(
      `INSERT OR REPLACE INTO vacancy_semantic (id, function_code, level_rank, title_key, published_ms)
       VALUES (?, 'eng', 3, 'k', 1)`,
    );
    for (let n = 0; n < 3; n += 1) role.run(`${HH}:${n}`);
    store.recordHhTextRoleTarget('candidate', ['eng'], null);
    let calls = 0;
    database.function('oq_pool_payload', { varargs: false }, (payload, pack) => {
      calls += 1;
      return unpackPayload(payload as string, pack as Uint8Array);
    });
    let transactions = 0;
    const exec = database.exec.bind(database);
    database.exec = (sql: string) => {
      if (/^BEGIN/u.test(sql)) transactions += 1;
      exec(sql);
    };

    expect(store.loadHhRoleTextCandidates(undefined, 5).ids).toEqual([]);
    expect([calls, transactions]).toEqual([3, 1]);

    // Второй круг по тем же строкам: тексты не открываются, писать нечего.
    expect(store.loadHhRoleTextCandidates(undefined, 5).ids).toEqual([]);
    expect([calls, transactions]).toEqual([3, 1]);
  });

  it('в фазе каталога тоже берёт текст один раз на строку', () => {
    const { store } = open(20, () => long);
    const { database } = store as unknown as { database: DatabaseSync };
    const insert = database.prepare(
      `INSERT INTO catalog_entries (cluster_id, entry_key, path, title, company, is_remote, summary, skills_json, source_url,
         published_at, last_seen_at, source_count, status, published_ms, last_seen_ms)
       VALUES (?, ?, ?, 'T', 'Co', 0, 's', '[]', 'u', 'x', 'x', 1, 'active', ?, 1)`,
    );
    for (let n = 0; n < 20; n += 1)
      insert.run(`cluster-${HH}:${n}`, `k${n}`, `/vacancies/job/${n}`, 1_000 - n);
    let calls = 0;
    database.function('oq_pool_payload', { varargs: false }, (payload, pack) => {
      calls += 1;
      return unpackPayload(payload as string, pack as Uint8Array);
    });

    store.loadHhTextCandidates(undefined, 5, still);

    expect(calls).toBe(20);
  });

  const catalogWith = (database: DatabaseSync, ids: ReadonlyArray<readonly [string, number]>) => {
    const insert = database.prepare(
      `INSERT INTO catalog_entries (cluster_id, entry_key, path, title, company, is_remote, summary, skills_json, source_url,
         published_at, last_seen_at, source_count, status, published_ms, last_seen_ms)
       VALUES (?, ?, ?, 'T', 'Co', 0, 's', '[]', 'u', 'x', 'x', 1, 'active', ?, 1)`,
    );
    ids.forEach(([id, ms], n) => insert.run(`cluster-${id}`, `k${n}`, `/vacancies/job/${n}`, ms));
  };

  it('за вызов проходит ограниченный кусок каталога, когда карточек hh в нём нет', () => {
    const { store } = open(1, () => '');
    const { database } = store as unknown as { database: DatabaseSync };
    const others = Array.from({ length: 1_500 }, (_, n) => [`ats:${n}`, 9_000 - n] as const);
    catalogWith(database, [...others, [`${HH}:0`, 1_000]]);
    let ms = 0;
    const clock = () => (ms += 1_000);

    let page = store.loadHhTextCandidates(undefined, 5, clock);
    expect(page.ids).toEqual([]);
    expect(page.cursor).toMatch(/^catalog\|/u);

    let calls = 1;
    while (page.cursor && page.ids.length === 0) {
      page = store.loadHhTextCandidates(page.cursor, 5, clock);
      calls += 1;
    }
    expect(page.ids).toEqual([`${HH}:0`]);
    expect(calls).toBeGreaterThan(2);
  });

  it('не пропускает карточки hh, которых в одном куске больше страницы', () => {
    const { store } = open(130, () => '');
    const { database } = store as unknown as { database: DatabaseSync };
    catalogWith(
      database,
      Array.from({ length: 130 }, (_, n) => [`${HH}:${n}`, 9_000 - n] as const),
    );

    const found: string[] = [];
    let page = store.loadHhTextCandidates(undefined, 100, still);
    found.push(...page.ids);
    while (page.cursor?.startsWith('catalog|')) {
      page = store.loadHhTextCandidates(page.cursor, 100, still);
      found.push(...page.ids);
    }

    expect(found).toEqual(Array.from({ length: 130 }, (_, n) => `${HH}:${n}`));
  });

  it('операторы отметок готовятся один раз', () => {
    const { store } = open(3, () => long);
    store.loadHhTextCandidates(undefined, 5, still);
    const { database } = store as unknown as { database: DatabaseSync };
    let prepared = 0;
    const prepare = database.prepare.bind(database);
    database.prepare = (sql: string) => {
      if (sql.includes('vacancy_text_check_mark')) prepared += 1;
      return prepare(sql);
    };
    store.loadHhTextCandidates(undefined, 5, still);
    store.loadHhTextCandidates(undefined, 5, still);
    expect(prepared).toBe(0);
  });

  it('пока первый проход не кончился, вызов читает 200 мс, после него 100', () => {
    const { store } = open(400, () => long);
    const pagesBeforeStop = () => {
      let ms = 0;
      let reads = 0;
      const page = store.loadHhTextCandidates(undefined, 5, () => {
        reads += 1;
        return (ms += 60);
      });
      return { reads, cursor: page.cursor };
    };
    const first = pagesBeforeStop();
    expect(first.cursor).toBeDefined();
    // Проход до конца: дальше действует обычный предел.
    let page = store.loadHhTextCandidates(undefined, 5, still);
    while (page.cursor) page = store.loadHhTextCandidates(page.cursor, 5, still);
    expect(pagesBeforeStop().reads).toBeLessThan(first.reads);
  });
});
