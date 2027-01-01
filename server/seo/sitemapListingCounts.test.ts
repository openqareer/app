import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SqliteVacancyPoolStore } from '../vacancies/sqliteVacancyPoolStore';
import { countSitemapListings, sitemapWindowsOn, type ListingRow } from './sitemapListingCounts';

// B1000, часть 2: одна группировка каталога держала снимок минутами, и WAL рос до 1,5 ГБ.
const NOW = new Date('2026-12-30T12:00:00.000Z');
const DAY = 86_400_000;
const opened: DatabaseSync[] = [];
const dirs: string[] = [];

afterEach(() => {
  vi.unstubAllEnvs();
  for (const database of opened.splice(0)) database.close();
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const PLACES = ['berlin', 'Berlin', 'москва', '😀-city', 'ﬀ-town', null];
const ROLES = ['accountant', 'бухгалтер', '😀-boss', 'ﬀ-boss', null];
const pick = <T>(items: readonly T[], seed: number): T => items[seed % items.length] as T;

function connect(path: string): DatabaseSync {
  const database = new DatabaseSync(path);
  opened.push(database);
  database.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 0;');
  return database;
}

interface Card {
  readonly place: string | null;
  readonly role: string | null;
  readonly status?: string;
  readonly path?: string;
  readonly at?: Date;
}

function put(database: DatabaseSync, id: string, card: Card): void {
  const at = card.at ?? NOW;
  database
    .prepare(
      `INSERT INTO catalog_entries (cluster_id, entry_key, path, title, company, is_remote, summary,
         skills_json, source_url, published_at, last_seen_at, source_count, status, place_slug,
         place_label, role_slug, role_label, published_ms, last_seen_ms)
       VALUES (?, ?, ?, 'T', 'C', 0, '', '[]', '', ?, '', 1, ?, ?, ?, ?, ?, ?, 0)`,
    )
    .run(
      ...[id, id, card.path ?? `/v/${id}`, at.toISOString(), card.status ?? 'active'],
      ...[card.place, card.place, card.role, card.role, at.getTime()],
    );
}

function emptyBase() {
  const dir = mkdtempSync(join(tmpdir(), 'oq-sitemap-windows-'));
  dirs.push(dir);
  const path = join(dir, 'db.sqlite');
  new SqliteVacancyPoolStore({ databasePath: path });
  return { database: connect(path), path };
}

/** Закрытые, без адреса, места или роли, скрытые «без текста», из будущего; дыра в rowid. */
function mixedBase(cards = 400) {
  const base = emptyBase();
  const hide = base.database.prepare('INSERT INTO catalog_text_hidden (cluster_id) VALUES (?)');
  for (let i = 0; i < cards; i += 1) {
    const mixed = (i * 7919) % 1009;
    put(base.database, `c${i}`, {
      place: pick(PLACES, mixed),
      role: pick(ROLES, (mixed * 31) % 97),
      status: mixed % 9 === 0 ? 'archived' : 'active',
      path: mixed % 13 === 0 ? '' : `/v/${i}`,
      at: new Date(NOW.getTime() - ((mixed % 40) - 6) * DAY),
    });
    if (mixed % 17 === 0) hide.run(`c${i}`);
  }
  base.database.exec('DELETE FROM catalog_entries WHERE rowid BETWEEN 40 AND 90');
  return base;
}

const key = (row: ListingRow) => `${row.place}|${row.role ?? ''}`;
const countOf = (rows: readonly ListingRow[], place: string, role = '') =>
  rows.find((row) => key(row) === `${place}|${role}`)?.count;
const window = (rows: number, pause: () => void = () => undefined) => ({
  firstRows: rows,
  maxRows: rows,
  pause,
});

describe('списки карты сайта окнами (B1000)', () => {
  it.each([
    ['off', 1],
    ['off', 7],
    ['off', 1_000],
    ['on', 7],
    ['on', 1_000],
  ])('те же строки и порядок, что одним запросом: скрытые %s, порция %i', (mode, rows) => {
    vi.stubEnv('OPENQAREER_HIDE_NO_TEXT', mode);
    const { database } = mixedBase();
    const whole = countSitemapListings(database, NOW, {}, false).rows;
    expect(whole.length).toBeGreaterThan(20);
    expect(whole.some((row) => row.freshest === '2026-12-30')).toBe(true);
    expect(countSitemapListings(database, NOW, window(rows), true).rows).toEqual(whole);
  });

  it('групп больше, чем ячеек: таблица растёт, числа те же', () => {
    const { database } = emptyBase();
    database.exec('BEGIN');
    // Роли почти все разные, как на проде: списков мало, групп — тысячи.
    for (let i = 0; i < 3_000; i += 1)
      put(database, `m${i}`, { place: `p${i % 700}`, role: i % 5 ? `role-${i}` : `r${i % 40}` });
    database.exec('COMMIT');
    const whole = countSitemapListings(database, NOW, {}, false).rows;
    const counted = countSitemapListings(database, NOW, { ...window(500), firstSlots: 8 }, true);
    expect(whole.length).toBeGreaterThan(700);
    expect(counted.rows).toEqual(whole);
  });

  it('публикация из будущего считается, но даты списку не даёт', () => {
    const { database } = emptyBase();
    const at = new Date(NOW.getTime() + 20 * DAY);
    for (let i = 0; i < 3; i += 1) put(database, `f${i}`, { place: 'oslo', role: null, at });
    expect(countSitemapListings(database, NOW).rows).toEqual([
      { place: 'oslo', count: 3, freshest: null },
    ]);
  });

  it('пустой каталог даёт пустой список', () => {
    const { database } = emptyBase();
    expect(countSitemapListings(database, NOW)).toMatchObject({ rows: [], windows: { count: 0 } });
  });

  it('между окнами карточки меняются: ни одна не посчитана дважды, список не повторяется', () => {
    const { database, path } = emptyBase();
    for (let i = 0; i < 60; i += 1)
      put(database, `c${i}`, { place: i < 30 ? 'berlin' : 'oslo', role: 'cook' });
    const writer = connect(path);
    let pauses = 0;
    const pause = () => {
      pauses += 1;
      if (pauses !== 3) return; // прочитаны rowid 1–30, то есть весь Берлин
      // Прочитанные: переезд, новая роль, снятие, удаление. Непрочитанная: снятие.
      writer.exec("UPDATE catalog_entries SET place_slug = 'oslo' WHERE cluster_id = 'c1'");
      writer.exec("UPDATE catalog_entries SET role_slug = 'baker' WHERE cluster_id = 'c2'");
      writer.exec("UPDATE catalog_entries SET status = 'archived' WHERE cluster_id = 'c3'");
      writer.exec("DELETE FROM catalog_entries WHERE cluster_id = 'c4'");
      writer.exec("UPDATE catalog_entries SET status = 'archived' WHERE cluster_id = 'c50'");
      put(writer, 'new', { place: 'oslo', role: 'cook' });
    };
    const { rows } = countSitemapListings(database, NOW, window(10, pause));
    expect(pauses).toBe(5);
    expect(rows.map(key).sort()).toEqual(['berlin|', 'berlin|cook', 'oslo|', 'oslo|cook']);
    // Берлин — каким его застало окно; Осло — без снятой и без добавленной за проход.
    expect(countOf(rows, 'berlin')).toBe(30);
    expect(countOf(rows, 'berlin', 'cook')).toBe(30);
    expect(countOf(rows, 'oslo')).toBe(29);
    // Следующая карта видит всё, что изменилось.
    const next = countSitemapListings(database, NOW, window(10)).rows;
    expect(next).toEqual(countSitemapListings(database, NOW, {}, false).rows);
    expect(countOf(next, 'berlin')).toBe(27);
    expect(countOf(next, 'oslo')).toBe(31);
  });

  it('между окнами wal_checkpoint(TRUNCATE) проходит без busy', () => {
    const { database, path } = mixedBase();
    const writer = connect(path);
    const busy: number[] = [];
    const pause = () => {
      writer.exec("UPDATE catalog_entries SET company = company || 'x' WHERE rowid = 1");
      const row = writer.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get() as { busy: number };
      busy.push(row.busy);
    };
    const { windows } = countSitemapListings(database, NOW, window(100, pause));
    expect(busy).toEqual([0, 0, 0]);
    expect(windows).toMatchObject({ count: 4, slow: 0, longest: { table: 'catalog_entries' } });
  });

  it('выключает только off', () => {
    expect([undefined, '', 'on', '0'].map((value) => sitemapWindowsOn(value))).toEqual([
      ...[true, true, true, true],
    ]);
    expect(sitemapWindowsOn('off')).toBe(false);
    vi.stubEnv('OPENQAREER_SITEMAP_WINDOWS', 'off');
    const { database } = mixedBase(60);
    expect(countSitemapListings(database, NOW).windows.count).toBe(0);
  });
});
