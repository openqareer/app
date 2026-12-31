import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import { countSitemapListings } from '../../seo/sitemapListingCounts';
import { checkListings, expectedListings } from '../../seo/sitemapListingsCheck';
import { countCatalogListingsInWindows } from '../catalogListingWindows';
import { refreshDirtyCities } from '../cityPlacesTable';
import { SqliteVacancyPoolStore } from '../sqliteVacancyPoolStore';
import { createClusterFromVacancy } from '../vacancyDeduplicator';
import {
  citySectionsMode,
  fillCityEntries,
  inQuietTime,
  nextPortion,
  scheduleCityEntries,
} from './cityEntriesFill';
import { CITY_ENTRIES_SCHEMA, cityEntriesTableExists, fillCursor } from './cityEntriesTable';

interface Card {
  readonly n: number;
  readonly cities: readonly string[];
  readonly title?: string;
  readonly company?: string;
}

const recordsOf = ({ n, cities, title = 'Аналитик', company = 'Ромашка' }: Card) =>
  cities.map(
    (location, at) =>
      ({
        id: `src-a:${n}-${at}`,
        fingerprint: `f${n}-${at}`,
        title,
        company,
        location,
        description: 'Данные и отчёты',
        requiredSkills: [],
        isRemote: false,
        url: `https://example.test/${n}-${at}`,
        publishedAt: `2026-12-${String(10 + n).padStart(2, '0')}T10:00:00.000Z`,
        status: 'active',
        provenance: {
          sourceType: 'json_api',
          sourceId: 'src-a',
          externalId: `${n}-${at}`,
          sourceUrl: `https://example.test/${n}-${at}`,
          observedAt: '2026-12-29T10:00:00.000Z',
        },
      }) as UnifiedVacancy,
  );

const clusterOf = (card: Card) => {
  const records = recordsOf(card);
  return {
    ...createClusterFromVacancy(records[0]!),
    sources: records.map((record) => record.provenance),
    vacanciesCount: records.length,
  };
};

/** Новее — больший номер. У карточек 2, 4 и 6 Казань не главный город. */
const CARDS: readonly Card[] = [
  { n: 1, cities: ['Казань'] },
  { n: 2, cities: ['Москва', 'Казань'] },
  { n: 3, cities: ['Казань'], title: 'Бухгалтер' },
  { n: 4, cities: ['Москва', 'Казань', 'Самара'], title: 'Бухгалтер', company: 'Лютик' },
  { n: 5, cities: ['Москва'] },
  { n: 6, cities: ['Самара', 'Казань'] },
  { n: 7, cities: ['Казань'], company: 'Лютик' },
];

let directory = '';
let store: SqliteVacancyPoolStore;
let database: DatabaseSync;

const settle = () =>
  refreshDirtyCities(database, { limit: 500, budgetMs: 10_000, now: Date.now() });

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'city-entries-'));
  const databasePath = join(directory, 'pool.db');
  store = new SqliteVacancyPoolStore({ databasePath });
  database = new DatabaseSync(databasePath);
  store.replaceSourceSlice('src-a', CARDS.flatMap(recordsOf));
  store.saveClusters(CARDS.map(clusterOf));
  settle();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
  database.close();
  store.close();
  rmSync(directory, { recursive: true, force: true });
});

function fillAll(): void {
  database.exec(CITY_ENTRIES_SCHEMA);
  while (!fillCityEntries(database, 1).at.done);
  vi.stubEnv('OPENQAREER_CITY_SECTIONS', 'on');
}

const numberOf = (url: string) => Number(/test\/(\d+)-/.exec(url)?.[1]);
const page = (query: Parameters<typeof store.loadCatalogEntriesPage>[0]) =>
  store.loadCatalogEntriesPage(query).items.map((item) => numberOf(item.sourceUrl));
const stored = () =>
  database
    .prepare(
      `SELECT c.city, e.source_url AS url, c.shown FROM catalog_city_entries c
         JOIN catalog_entries e ON e.entry_key = c.entry ORDER BY url, city`,
    )
    .all()
    .map((row) => `${numberOf(String(row.url))} ${String(row.city)} ${String(row.shown)}`);

describe('B978: карточка в разделе каждого своего города', () => {
  it('без ключа раздел прежний, даже когда таблица заполнена', () => {
    expect(page({ limit: 50, place: 'kazan' })).toEqual([7, 3, 1]);
    fillAll();
    vi.stubEnv('OPENQAREER_CITY_SECTIONS', 'fill');
    expect(page({ limit: 50, place: 'kazan' })).toEqual([7, 3, 1]);
  });

  it('с ключом, но до конца заполнения раздел прежний', () => {
    database.exec(CITY_ENTRIES_SCHEMA);
    fillCityEntries(database, 1);
    vi.stubEnv('OPENQAREER_CITY_SECTIONS', 'on');
    expect(page({ limit: 50, place: 'kazan' })).toEqual([7, 3, 1]);
  });

  it('раздел показывает и карточки, где город не главный, по дате и по одному разу', () => {
    fillAll();
    expect(page({ limit: 50, place: 'kazan' })).toEqual([7, 6, 4, 3, 2, 1]);
    expect(page({ limit: 50, place: 'moscow' })).toEqual([5, 4, 2]);
    expect(store.loadCatalogEntriesPage({ limit: 50, place: 'kazan' }).total).toBe(6);
  });

  it('карточка в разделе называет город раздела, а не главный', () => {
    fillAll();
    const { items } = store.loadCatalogEntriesPage({ limit: 50, place: 'kazan' });
    expect(new Set(items.map((item) => item.location))).toEqual(new Set(['Казань']));
    expect(new Set(items.map((item) => item.placeSlug))).toEqual(new Set(['kazan']));
  });

  it('общий список и общее число не меняются', () => {
    const before = store.loadCatalogEntriesPage({ limit: 50 });
    fillAll();
    const after = store.loadCatalogEntriesPage({ limit: 50 });
    expect(after.items).toEqual(before.items);
    expect(after.total).toBe(7);
  });

  it('«Показать ещё» проходит раздел без пропусков и повторов', () => {
    fillAll();
    const seen: number[] = [];
    let after: Parameters<typeof store.loadCatalogEntriesPage>[0]['after'];
    do {
      const next = store.loadCatalogEntriesPage({
        limit: 2,
        place: 'kazan',
        ...(after ? { after } : {}),
      });
      seen.push(...next.items.map((item) => numberOf(item.sourceUrl)));
      after = next.nextCursor;
    } while (after);
    expect(seen).toEqual([7, 6, 4, 3, 2, 1]);
  });

  it('роль, компания, формат и поиск по названию видят те же карточки', () => {
    fillAll();
    const role = database
      .prepare("SELECT role_slug AS slug FROM catalog_entries WHERE title = 'Бухгалтер' LIMIT 1")
      .get() as { slug: string };
    expect(page({ limit: 50, place: 'kazan', role: role.slug })).toEqual([4, 3]);
    expect(page({ limit: 50, place: 'kazan', company: 'Лютик' })).toEqual([7, 4]);
    expect(page({ limit: 50, place: 'kazan', title: 'бухгалтер' })).toEqual([4, 3]);
    expect(page({ limit: 50, places: ['kazan', 'moscow'], title: 'бухгалтер' })).toEqual([4, 3]);
    const all = page({ limit: 50, place: 'kazan' });
    const { format } = database
      .prepare('SELECT DISTINCT work_format AS format FROM catalog_entry_facets')
      .get() as { format: string | null };
    if (format) {
      const query = { limit: 50, place: 'kazan', format } as Parameters<typeof page>[0];
      expect(page(query)).toEqual(all);
    }
  });

  it('число в списке разделов равно числу карточек раздела', async () => {
    fillAll();
    const read = async <T>(sql: string, params: readonly SQLInputValue[]) =>
      database.prepare(sql).all(...params) as unknown as T[];
    const { listings, total } = await countCatalogListingsInWindows(read, 1, true);
    expect(total).toBe(7);
    expect(listings.length).toBeGreaterThan(0);
    for (const { place_slug: place, role_slug: role, count } of listings) {
      expect(page({ limit: 50, place, ...(role ? { role } : {}) })).toHaveLength(count);
    }
    expect(listings.find((row) => row.place_slug === 'kazan' && !row.role_slug)?.count).toBe(6);
    // B1000: рядом — число по главному городу, то же, что без разделов городов.
    const { listings: main } = await countCatalogListingsInWindows(read, 1, false);
    const mainOf = new Map(main.map((row) => [`${row.place_slug}|${row.role_slug}`, row.count]));
    expect(main.every((row) => row.main_count === undefined)).toBe(true);
    expect(listings.map((row) => row.main_count)).toEqual(
      listings.map((row) => mainOf.get(`${row.place_slug}|${row.role_slug}`)),
    );
    expect(listings.some((row) => row.count > row.main_count!)).toBe(true);
  });

  it('B1000: карта сайта сверяется с каталогом по главному городу и сходится точно', async () => {
    const more = Array.from({ length: 10 }, (_, i) => ({ n: 8 + i, cities: ['Москва', 'Казань'] }));
    store.replaceSourceSlice('src-a', [...CARDS, ...more].flatMap(recordsOf));
    store.saveClusters(more.map(clusterOf));
    settle();
    fillAll();
    const now = new Date();
    await store.recomputeCatalogTotalsInSlices(now.toISOString());
    const kazan = store.loadCatalogListings().find((row) => row.path === '/vacancies/kazan');
    // Без сверки по главному городу Казань прошла бы порог списка, а в карте её нет.
    expect(kazan).toMatchObject({ count: 16, mainCount: 3 });
    const { rows } = countSitemapListings(database, now);
    const check = checkListings(expectedListings(database, now), rows);
    expect(check).toEqual({ built: expect.any(Number), against: 'catalog', expected: check.built });
    expect(check.built).toBeGreaterThan(0);
  });

  it('скрытая карточка без текста не показана и не посчитана', async () => {
    vi.stubEnv('OPENQAREER_HIDE_NO_TEXT', 'on');
    fillAll();
    database.exec(`INSERT INTO catalog_text_hidden (cluster_id)
      SELECT cluster_id FROM catalog_entries WHERE source_url LIKE '%/6-%' OR source_url LIKE '%/4-%'`);
    expect(page({ limit: 50, place: 'kazan' })).toEqual([7, 3, 2, 1]);
    const read = async <T>(sql: string, params: readonly SQLInputValue[]) =>
      database.prepare(sql).all(...params) as unknown as T[];
    const { listings } = await countCatalogListingsInWindows(read, 1, true);
    expect(listings.find((row) => row.place_slug === 'kazan' && !row.role_slug)?.count).toBe(4);
  });

  it('приём ведёт строки сам: новая карточка, снятая, сменившая дату', () => {
    fillAll();
    const added: Card = { n: 8, cities: ['Самара', 'Казань'] };
    store.replaceSourceSlice('src-a', [...CARDS, added].flatMap(recordsOf));
    store.saveClusters([clusterOf(added)]);
    settle();
    expect(page({ limit: 50, place: 'kazan' })).toEqual([8, 7, 6, 4, 3, 2, 1]);
    database.exec("UPDATE catalog_entries SET published_ms = 1 WHERE source_url LIKE '%/6-%'");
    expect(page({ limit: 50, place: 'kazan' })).toEqual([8, 7, 4, 3, 2, 1, 6]);
    database.exec("UPDATE catalog_entries SET status = 'archived' WHERE source_url LIKE '%/4-%'");
    expect(page({ limit: 50, place: 'kazan' })).toEqual([8, 7, 3, 2, 1, 6]);
    database.exec("DELETE FROM catalog_entries WHERE source_url LIKE '%/2-%'");
    expect(page({ limit: 50, place: 'kazan' })).toEqual([8, 7, 3, 1, 6]);
  });

  it('сменился главный город: карточка остаётся в обоих разделах', () => {
    fillAll();
    database.exec("UPDATE catalog_entries SET place_slug = 'kazan' WHERE source_url LIKE '%/2-%'");
    expect(page({ limit: 50, place: 'kazan' })).toEqual([7, 6, 4, 3, 2, 1]);
    expect(page({ limit: 50, place: 'moscow' })).toEqual([5, 4, 2]);
  });

  it('город снятой записи уходит из раздела', () => {
    fillAll();
    database.exec("UPDATE vacancy_pool_index SET is_active = 0 WHERE id = 'src-a:4-1'");
    settle();
    expect(page({ limit: 50, place: 'kazan' })).toEqual([7, 6, 3, 2, 1]);
  });

  it('раздел читается по ключу, без обхода каталога и сортировки', () => {
    fillAll();
    const plan = database
      .prepare(
        `EXPLAIN QUERY PLAN SELECT catalog_entries.title FROM catalog_city_entries c
          CROSS JOIN catalog_entries ON catalog_entries.entry_key = c.entry
          WHERE c.city = ? AND c.shown = 1 AND c.ms <= ? AND (c.ms < ? OR c.entry > ?)
          ORDER BY c.ms DESC, c.entry ASC LIMIT 25`,
      )
      .all('kazan', 1, 1, 'a')
      .map((row) => String(row.detail))
      .join('\n');
    expect(plan).toContain('SEARCH c USING PRIMARY KEY (city=? AND ms<?)');
    expect(plan).not.toContain('SCAN');
    expect(plan).not.toContain('TEMP B-TREE');
  });
});

describe('B978: заполнение', () => {
  it('порциями с места остановки даёт то же, что и одним проходом', () => {
    database.exec(CITY_ENTRIES_SCHEMA);
    const first = fillCityEntries(database, 2);
    expect(first.at).toMatchObject({ cards: 2, done: false });
    while (!fillCityEntries(database, 2).at.done);
    expect(stored()).toEqual([
      '2 kazan 1',
      '2 moscow 0',
      '4 kazan 1',
      '4 moscow 0',
      '4 samara 1',
      '6 kazan 1',
      '6 samara 0',
    ]);
  });

  it('исчерпав время, порция сохраняет место на последней записанной карточке', () => {
    database.exec(CITY_ENTRIES_SCHEMA);
    expect(fillCityEntries(database, 100, { lockMs: 0 }).at.cards).toBe(1);
    expect(fillCityEntries(database, 100, { lockMs: 0 }).at.cards).toBe(2);
  });

  it('чтение до замка тоже встаёт по времени, и проход от этого не кончается', () => {
    database.exec(CITY_ENTRIES_SCHEMA);
    expect(fillCityEntries(database, 100, { readMs: 0 })).toMatchObject({
      written: 1,
      at: { cards: 1, done: false },
    });
  });

  it('следующая порция — вдвое больше записанного, от 25 до 1000', () => {
    expect([1, 100, 900].map(nextPortion)).toEqual([25, 200, 1_000]);
  });

  it('под замком заполнение не читает города карточек', () => {
    database.exec(CITY_ENTRIES_SCHEMA);
    const prepare = vi.spyOn(database, 'prepare');
    const exec = vi.spyOn(database, 'exec');
    fillCityEntries(database, 100);
    const locked = exec.mock.calls.findIndex(([sql]) => sql === 'BEGIN IMMEDIATE');
    const lockedAt = exec.mock.invocationCallOrder[locked]!;
    const reads = prepare.mock.calls.flatMap(([sql], at) =>
      sql.startsWith('SELECT') && /vacancy_city_places|catalog_/u.test(sql)
        ? [prepare.mock.invocationCallOrder[at]!]
        : [],
    );
    expect(reads.length).toBeGreaterThan(0);
    expect(reads.every((order) => order < lockedAt)).toBe(true);
  });

  it('ключ', () => {
    expect(citySectionsMode(undefined)).toEqual({ kind: 'off' });
    expect(citySectionsMode('fill:0')).toEqual({ kind: 'off' });
    expect(citySectionsMode('fill:50000')).toEqual({ kind: 'fill', cards: 50_000 });
    expect(citySectionsMode('on')).toEqual({ kind: 'on' });
    expect(citySectionsMode('stop')).toEqual({ kind: 'stop' });
    expect(citySectionsMode('drop')).toEqual({ kind: 'drop' });
  });

  it('ночью стоит: копия и ночные работы по Москве', () => {
    const at = (time: string) => inQuietTime(Date.parse(`2026-12-31T${time}:00+03:00`));
    expect(['02:30', '03:30', '05:44'].map(at)).toEqual([true, true, true]);
    expect(['02:10', '03:00', '05:45', '12:00'].map(at)).toEqual([false, false, false, false]);
  });

  const disk = (freeMb: () => number, walSizeMb = 0) => ({
    readDisk: () => ({
      dbSizeMb: 1,
      walSizeMb,
      diskFreeMb: freeMb(),
      diskFreePct: 50,
      diskLow: false,
    }),
    readFreelist: () => 0,
  });

  function watch(mode: string, options: ReturnType<typeof disk>) {
    vi.useFakeTimers({ now: Date.parse('2026-12-31T12:00:00+03:00') });
    const log = { info: vi.fn(), error: vi.fn() };
    const stop = scheduleCityEntries(database, citySectionsMode(mode), log, options);
    return { log, stop };
  }

  it('без ключа не создаёт даже таблицы', () => {
    const { stop } = watch(
      'off',
      disk(() => 99_999),
    );
    vi.advanceTimersByTime(60 * 60_000);
    stop();
    const table = "SELECT 1 FROM sqlite_master WHERE name = 'catalog_city_entries'";
    expect(database.prepare(table).get()).toBeUndefined();
  });

  it('проба встаёт на заданном числе карточек и называет место', () => {
    const { log, stop } = watch(
      'fill:2',
      disk(() => 20 * 1024),
    );
    vi.advanceTimersByTime(60 * 60_000);
    stop();
    expect(log.error).not.toHaveBeenCalled();
    expect(log.info).toHaveBeenCalledTimes(1);
    expect(log.info).toHaveBeenCalledWith(
      expect.objectContaining({ cards: 2, done: false, mb: expect.any(Number) }),
      'city-entries-stopped',
    );
  });

  it('ждёт места 13,5 ГБ и сброса WAL', () => {
    let freeMb = 13.2 * 1024;
    const { log, stop } = watch(
      'fill',
      disk(() => freeMb),
    );
    vi.advanceTimersByTime(20 * 60_000);
    expect(log.info).not.toHaveBeenCalled();
    freeMb = 14 * 1024;
    vi.advanceTimersByTime(20 * 60_000);
    stop();
    expect(log.info).toHaveBeenCalledWith(
      expect.objectContaining({ done: true, cards: 3 }),
      'city-entries-stopped',
    );
    expect(log.info.mock.calls.at(-1)?.[0]).not.toHaveProperty('mb');
  });

  it('stop: таблицу больше никто не ведёт, строки остаются, раздел прежний', () => {
    fillAll();
    const before = stored();
    const { log, stop } = watch(
      'stop',
      disk(() => 1, 900),
    );
    vi.advanceTimersByTime(60_000);
    stop();
    expect(log.info).toHaveBeenCalledExactlyOnceWith({}, 'city-entries-halted');
    expect(stored()).toEqual(before);
    const late = { n: 8, cities: ['Москва', 'Казань'] };
    store.replaceSourceSlice('src-a', [...CARDS, late].flatMap(recordsOf));
    store.saveClusters([...CARDS, late].map(clusterOf));
    settle();
    expect(stored()).toEqual(before);
    expect(page({ limit: 50, place: 'kazan' })).toEqual([7, 3, 1]);
  });

  it('после stop заполнение убирает устаревшее и собирает таблицу заново', () => {
    fillAll();
    const before = stored();
    watch(
      'stop',
      disk(() => 1),
    );
    vi.advanceTimersByTime(60_000);
    database.exec('UPDATE catalog_city_entries SET ms = 1, shown = 0');
    database.exec("INSERT INTO catalog_city_entries VALUES ('kazan', 5, 'gone', NULL, 1)");
    fillAll();
    expect(stored()).toEqual(before);
    expect(database.prepare("SELECT 1 FROM catalog_city_entries WHERE entry = 'gone'").get()).toBe(
      undefined,
    );
    expect(page({ limit: 50, place: 'kazan' })).toEqual([7, 6, 4, 3, 2, 1]);
  });

  it('drop меняет только свою таблицу: остальная база та же до строки', () => {
    const contents = () => {
      const tables = database
        .prepare(
          `SELECT name FROM sqlite_master WHERE type = 'table' AND sql NOT LIKE 'CREATE VIRTUAL%'
              AND name NOT IN ('catalog_city_entries', 'maintenance_cursors') ORDER BY name`,
        )
        .all()
        .map((row) => String(row.name));
      return tables.map((name) => [name, database.prepare(`SELECT * FROM "${name}"`).all()]);
    };
    const schema = () =>
      database.prepare('SELECT type, name, sql FROM sqlite_master ORDER BY type, name').all();
    const cursors = () =>
      database.prepare("SELECT * FROM maintenance_cursors WHERE name <> 'city-entries-fill'").all();
    fillCursor(database);
    const before = { contents: contents(), schema: schema(), cursors: cursors() };
    const sizes = new Map(before.contents.map(([name, rows]) => [name, rows!.length]));
    expect(sizes.get('catalog_entries')).toBe(7);
    expect(sizes.get('vacancy_pool_index')).toBe(11);
    fillAll();
    const { log, stop } = watch(
      'drop',
      disk(() => 1),
    );
    vi.advanceTimersByTime(20 * 60_000);
    stop();
    expect(log.info).toHaveBeenLastCalledWith({ removed: 7 }, 'city-entries-dropped');
    expect({ contents: contents(), schema: schema(), cursors: cursors() }).toEqual(before);
  });

  it('drop: запись встаёт сразу, таблица уходит позже, а новое заполнение верное', () => {
    fillAll();
    const before = stored();
    const { log, stop } = watch(
      'drop',
      disk(() => 1),
    );
    vi.advanceTimersByTime(60_000);
    expect(log.info).toHaveBeenCalledExactlyOnceWith({}, 'city-entries-halted');
    expect(cityEntriesTableExists(database)).toBe(true);
    vi.advanceTimersByTime(10 * 60_000);
    stop();
    expect(log.error).not.toHaveBeenCalled();
    expect(log.info).toHaveBeenLastCalledWith({ removed: 7 }, 'city-entries-dropped');
    expect(cityEntriesTableExists(database)).toBe(false);
    expect(page({ limit: 50, place: 'kazan' })).toEqual([7, 3, 1]);

    database.exec("UPDATE catalog_entries SET published_ms = 1 WHERE source_url LIKE '%/6-%'");
    settle();
    fillAll();
    expect(stored()).toEqual(before);
    expect(page({ limit: 50, place: 'kazan' })).toEqual([7, 4, 3, 2, 1, 6]);
  });

  it('при WAL больше 512 МБ стоит', () => {
    const { log, stop } = watch(
      'fill',
      disk(() => 20 * 1024, 600),
    );
    vi.advanceTimersByTime(60 * 60_000);
    stop();
    expect(log.info).not.toHaveBeenCalled();
  });
});
