import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { withWorkdayText } from './workdayDescriptions';

const directories: string[] = [];
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  vi.restoreAllMocks();
  stores.splice(0).forEach((store) => store.close());
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

function open(): SqliteVacancyPoolStore {
  const directory = mkdtempSync(join(tmpdir(), 'vacancy-pool-need-'));
  directories.push(directory);
  const store = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  stores.push(store);
  return store;
}

const SOURCE = 'ats-workday-sonyglobal';

function vacancy(n: number): UnifiedVacancy {
  const url = `https://sonyglobal.wd1.myworkdayjobs.com/SonyGlobalCareers/job/London/Role_JR-${n}`;
  return {
    id: `${SOURCE}:JR-${n}`,
    fingerprint: `${SOURCE}:JR-${n}`,
    title: `Role ${n}`,
    company: 'Sony',
    description: '',
    requiredSkills: [],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId: SOURCE,
      sourceUrl: url,
      observedAt: new Date().toISOString(),
    },
    publishedAt: new Date().toISOString(),
    status: 'active',
  };
}

const withText = (n: number) => withWorkdayText(vacancy(n), 'Loaded text about Python.');
const databaseOf = (store: SqliteVacancyPoolStore) =>
  (store as unknown as { database: DatabaseSync }).database;
const load = async (store: SqliteVacancyPoolStore, limit = 50, exclude: string[] = []) =>
  (await store.loadVacanciesWithoutFullText(SOURCE, limit, exclude)).map((v) => v.id);

describe('B891: очередь «текст нужен» ведёт запись вакансии', () => {
  it('обход не читает текст готовых строк', async () => {
    const store = open();
    store.mergeSourceSlice(SOURCE, [1, 2, 3, 4, 5, 6].map(withText));
    store.mergeSourceSlice(SOURCE, [vacancy(7)]);
    while (!store.fillTextNeedSlice().done); // разовый проход по старым строкам — не обход
    const database = databaseOf(store);
    const prepare = database.prepare.bind(database);
    const reads: string[] = [];
    vi.spyOn(database, 'prepare').mockImplementation((sql: string) => {
      if (sql.includes('$.fullDescription')) reads.push(sql);
      return prepare(sql);
    });

    expect(await load(store)).toEqual([vacancy(7).id]);
    expect(reads).toEqual([]);
  });

  it('строка, у которой текст пропал или пришёл пустым, снова в очереди', async () => {
    const store = open();
    store.mergeSourceSlice(SOURCE, [withText(1), withText(2)]);
    expect(await load(store)).toEqual([]);

    // Текст пропал из строки (порча, ручная правка), список площадки пишет запись заново.
    databaseOf(store)
      .prepare(
        "UPDATE vacancy_pool SET payload = json_remove(payload, '$.fullDescription') WHERE id = ?",
      )
      .run(vacancy(1).id);
    store.mergeSourceSlice(SOURCE, [vacancy(1)]);
    expect(await load(store)).toEqual([vacancy(1).id]);

    store.mergeSourceSlice(SOURCE, [withText(1)]);
    expect(await load(store)).toEqual([]);
  });

  it('закрытая вакансия не в очереди, открытая заново возвращается; порядок — новые первыми', async () => {
    const store = open();
    store.mergeSourceSlice(SOURCE, [1, 2, 3].map(vacancy));
    store.markExpired([vacancy(2).id], new Date().toISOString());
    expect(await load(store)).toEqual([vacancy(3).id, vacancy(1).id]);
    expect(await load(store, 1)).toEqual([vacancy(3).id]);
    expect(await load(store, 5, [vacancy(3).id])).toEqual([vacancy(1).id]);

    store.reinstateExpired([vacancy(2).id]);
    expect((await load(store)).sort()).toEqual([1, 2, 3].map((n) => vacancy(n).id).sort());
  });

  it('очередь устаревшей записи чинится на обходе: текст уже есть — строка уходит', async () => {
    const store = open();
    store.mergeSourceSlice(SOURCE, [vacancy(1), vacancy(2)]);
    const database = databaseOf(store);
    database
      .prepare(
        `UPDATE vacancy_pool SET payload = json_set(payload, '$.fullDescription', 'Готовый текст вакансии')
          WHERE id = ?`,
      )
      .run(vacancy(1).id);

    expect(await load(store)).toEqual([vacancy(2).id]);
    expect(
      database
        .prepare('SELECT count(*) AS n FROM vacancy_text_need WHERE id = ?')
        .get(vacancy(1).id),
    ).toEqual({ n: 0 });
  });
});

describe('B891: заполнение очереди для старых строк идёт кусками', () => {
  function legacy(store: SqliteVacancyPoolStore): void {
    // Строки записаны до очереди: её таблица пуста, курсор не начат.
    databaseOf(store).exec(
      'DELETE FROM vacancy_text_need; DROP TABLE IF EXISTS maintenance_cursors',
    );
  }

  it('до прохода старые строки не видны, после него — все до одной', async () => {
    const store = open();
    store.mergeSourceSlice(SOURCE, [withText(1), vacancy(2), withText(3), vacancy(4)]);
    legacy(store);

    let clock = 0;
    const slices: number[] = [];
    let state = store.fillTextNeedSlice(() => (clock += 1), 1, 1);
    slices.push(state.checked);
    while (!state.done) {
      state = store.fillTextNeedSlice(() => (clock += 1), 1, 1);
      slices.push(state.checked);
    }
    expect(slices.length).toBeGreaterThan(1);
    expect(slices.reduce((a, b) => a + b, 0)).toBe(4);
    expect((await load(store)).sort()).toEqual([vacancy(2).id, vacancy(4).id].sort());
    expect(store.fillTextNeedSlice().checked).toBe(0);
  });

  it('источник без чтеца текста в очередь не попадает ни записью, ни заполнением', async () => {
    const store = open();
    const other = 'src-someboard';
    const plain = {
      ...vacancy(1),
      id: `${other}:1`,
      provenance: { ...vacancy(1).provenance, sourceId: other },
    };
    store.mergeSourceSlice(other, [plain]);
    store.mergeSourceSlice(SOURCE, [vacancy(2)]);
    legacy(store);
    while (!store.fillTextNeedSlice().done);
    const queued = databaseOf(store).prepare('SELECT id FROM vacancy_text_need').all();
    expect(queued.map((row) => row.id)).toEqual([vacancy(2).id]);
  });

  it('закрытые вакансии проход в очередь не берёт', async () => {
    const store = open();
    store.mergeSourceSlice(SOURCE, [1, 2, 3].map(vacancy));
    store.markExpired([vacancy(2).id], new Date().toISOString());
    legacy(store);
    while (!store.fillTextNeedSlice().done);
    const queued = databaseOf(store).prepare('SELECT id FROM vacancy_text_need').all();
    expect(queued.map((row) => row.id).sort()).toEqual([vacancy(1).id, vacancy(3).id].sort());
  });

  it('заполнение идёт от свежих к старым, обход отдаёт самую свежую, в том числе после новой записи', async () => {
    const store = open();
    const dated = (n: number, iso: string): UnifiedVacancy => {
      const base = vacancy(n);
      return {
        ...base,
        publishedAt: iso,
        provenance: { ...base.provenance, observedAt: iso },
      };
    };
    // Вставлены от самой свежей к самой старой: порядок вставки обратный дате.
    store.mergeSourceSlice(SOURCE, [
      dated(1, '2026-12-01T00:00:00Z'),
      dated(2, '2025-01-01T00:00:00Z'),
      dated(3, '2020-01-01T00:00:00Z'),
    ]);
    legacy(store);
    let turns = 0;
    let slice = store.fillTextNeedSlice(undefined, 0, 1);
    while (!slice.done && turns < 50) {
      turns += 1;
      slice = store.fillTextNeedSlice(undefined, 0, 1);
    }
    store.mergeSourceSlice(SOURCE, [dated(4, '2026-06-01T00:00:00Z')]);

    expect(await load(store)).toEqual([1, 4, 2, 3].map((n) => vacancy(n).id));
  });

  it('проход не теряет строку, записанную посреди прохода', async () => {
    const store = open();
    store.mergeSourceSlice(SOURCE, [vacancy(1), vacancy(2)]);
    legacy(store);
    store.fillTextNeedSlice(undefined, 1, 1);
    store.mergeSourceSlice(SOURCE, [vacancy(3), withText(1)]);
    while (!store.fillTextNeedSlice().done);
    expect((await load(store)).sort()).toEqual([vacancy(2).id, vacancy(3).id].sort());
  });
});

describe('B891: курсор запросов очереди ограничивает индекс по published_ms', () => {
  it('план обоих запросов — SEARCH с границей published_ms, а не SCAN', async () => {
    const store = open();
    store.mergeSourceSlice(SOURCE, [vacancy(1), vacancy(2)]);
    const database = databaseOf(store);
    const prepare = database.prepare.bind(database);
    const seen: string[] = [];
    vi.spyOn(database, 'prepare').mockImplementation((sql: string) => {
      if (/published_ms <= \?\d/u.test(sql)) seen.push(sql);
      return prepare(sql);
    });
    databaseOf(store).exec(
      'DELETE FROM vacancy_text_need; DROP TABLE IF EXISTS maintenance_cursors',
    );
    store.fillTextNeedSlice();
    await load(store);
    vi.restoreAllMocks();

    expect(seen).toHaveLength(2);
    for (const sql of seen) {
      const params = sql.includes('vacancy_text_need')
        ? [SOURCE, Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, 5]
        : [Number.MAX_SAFE_INTEGER, '\uffff', 5];
      const plan = (
        database.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...params) as { detail: string }[]
      )
        .map((row) => row.detail)
        .join(' | ');
      expect(plan).toMatch(/SEARCH/u);
      expect(plan).toMatch(/published_ms</u);
    }
  });

  it('B886: называет площадки с записями в очереди и отвечает про одну', async () => {
    const store = open();
    expect([...(await store.sourcesNeedingText())]).toEqual([]);
    expect(store.hasTextNeed(SOURCE)).toBe(false);
    store.mergeSourceSlice(SOURCE, [vacancy(1), vacancy(2)]);
    expect([...(await store.sourcesNeedingText())]).toEqual([SOURCE]);
    expect(store.hasTextNeed(SOURCE)).toBe(true);
    store.mergeSourceSlice(
      SOURCE,
      [1, 2].map((n) => withWorkdayText(vacancy(n), 'Full text')),
    );
    expect([...(await store.sourcesNeedingText())]).toEqual([]);
  });
});
