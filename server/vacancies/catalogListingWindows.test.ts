import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { countCatalogListingsInWindows, type WindowRead } from './catalogListingWindows';
import { catalogEntriesTotalSql } from './catalogTextHidden';
import { CATALOG_LISTINGS_SQL } from './catalogListingsSql';

const directories: string[] = [];
const opened: Array<{ close(): void }> = [];

afterEach(() => {
  vi.unstubAllEnvs();
  opened.splice(0).forEach((item) => item.close());
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

const TITLES = ['Бухгалтер', 'Accountant', 'Главный бухгалтер', '😀 Boss', 'ﬀ Boss', 'Ёлка'];
const LABELS = ['Berlin', 'Берлин', '😀', 'ﬀ'];
const pick = <T>(items: readonly T[], seed: number): T => items[seed % items.length] as T;

/** Карточки всех видов: закрытые, без адреса, без места, без роли, скрытые «без текста». */
function openBase(rows = 400) {
  const directory = mkdtempSync(join(tmpdir(), 'catalog-listing-windows-'));
  directories.push(directory);
  const path = join(directory, 'pool.db');
  const store = new SqliteVacancyPoolStore({ databasePath: path });
  const database = new DatabaseSync(path);
  opened.push(store, database);
  database.exec('PRAGMA busy_timeout = 0');
  const insert = database.prepare(`INSERT INTO catalog_entries (cluster_id, entry_key, path, title,
      company, is_remote, summary, skills_json, source_url, published_at, last_seen_at, source_count,
      status, place_slug, place_label, role_slug, role_label, published_ms, last_seen_ms)
    VALUES (?, ?, ?, ?, 'C', 0, '', '[]', '', '', '', 1, ?, ?, ?, ?, ?, 0, 0)`);
  const hide = database.prepare('INSERT INTO catalog_text_hidden (cluster_id) VALUES (?)');
  for (let i = 0; i < rows; i += 1) {
    const mixed = (i * 7919) % 1009;
    const place = mixed % 6 === 0 ? null : `place-${mixed % 5}`;
    const role = mixed % 7 === 0 ? null : `role-${mixed % 11}`;
    insert.run(
      `c${i}`,
      `k${i}`,
      mixed % 13 === 0 ? '' : `/v/${i}`,
      pick(TITLES, mixed),
      mixed % 9 === 0 ? 'archived' : 'active',
      place,
      place && pick(LABELS, mixed),
      role,
      role && pick(LABELS, mixed + 1),
    );
    if (mixed % 17 === 0) hide.run(`c${i}`);
  }
  // Дыры в rowid: удалённые карточки не должны обрывать проход.
  database.exec('DELETE FROM catalog_entries WHERE rowid BETWEEN 40 AND 90');
  return { store, database, path };
}

const readFrom =
  (database: DatabaseSync): WindowRead =>
  async <T>(sql: string, params: readonly SQLInputValue[]) =>
    database.prepare(sql).all(...params) as unknown as T[];

const plain = (rows: readonly unknown[]) => rows.map((row) => ({ ...(row as object) }));

describe('catalog listings and total in windows (B878)', () => {
  it.each([
    ['off', 1],
    ['off', 7],
    ['off', 1_000],
    ['on', 7],
    ['on', 1_000],
  ])('equals the whole-table reads, hide=%s, window %i', async (mode, windowRows) => {
    vi.stubEnv('OPENQAREER_HIDE_NO_TEXT', mode);
    const { database } = openBase();
    const counted = await countCatalogListingsInWindows(readFrom(database), windowRows);
    const whole = database.prepare(CATALOG_LISTINGS_SQL()).all();
    expect(whole.length).toBeGreaterThan(20);
    expect(plain(counted.listings)).toEqual(plain(whole));
    const total = database.prepare(catalogEntriesTotalSql()).get() as { n: number };
    expect(counted.total).toBe(total.n);
  });

  it('returns nothing for an empty catalog', async () => {
    const { database } = openBase(0);
    expect(await countCatalogListingsInWindows(readFrom(database), 10)).toEqual({
      listings: [],
      total: 0,
    });
  });

  it('lets a write and a WAL reset through between windows', async () => {
    // Прод 24.12: одно чтение держало снимок минутами, WAL за это время рос на 0,5–1 ГБ.
    const { database, path } = openBase();
    const reader = new DatabaseSync(path, { readOnly: true });
    opened.push(reader);
    const resets: number[] = [];
    await countCatalogListingsInWindows(
      async <T>(sql: string, params: readonly SQLInputValue[]) => {
        const rows = await readFrom(reader)<T>(sql, params);
        database.exec("UPDATE catalog_entries SET company = company || 'x' WHERE rowid = 1");
        const reset = database.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get() as { busy: number };
        resets.push(reset.busy);
        return rows;
      },
      100,
    );
    expect(resets.length).toBeGreaterThan(3);
    expect(resets.every((busy) => busy === 0)).toBe(true);
  });

  it('does not count a card twice when it is rewritten between windows', async () => {
    const { database } = openBase();
    const before = await countCatalogListingsInWindows(readFrom(database), 1_000);
    const rewritten = await countCatalogListingsInWindows(
      async <T>(sql: string, params: readonly SQLInputValue[]) => {
        const rows = await readFrom(database)<T>(sql, params);
        database.exec(`INSERT INTO catalog_entries SELECT * FROM catalog_entries WHERE rowid = 1
        ON CONFLICT(cluster_id) DO UPDATE SET company = excluded.company`);
        return rows;
      },
      50,
    );
    expect(rewritten).toEqual(before);
  });

  it('keeps the stored totals when a window fails, and the next pass writes them', async () => {
    const { store, database } = openBase();
    await store.recomputeCatalogTotalsInSlices('2026-12-25T10:00:00.000Z');
    const stored = store.loadCatalogListings();
    const total = store.readCatalogEntriesTotal();
    database.exec('ALTER TABLE catalog_entries RENAME COLUMN role_label TO role_label_gone');
    await expect(store.recomputeCatalogTotalsInSlices('2026-12-25T10:15:00.000Z')).rejects.toThrow(
      /role_label/u,
    );
    expect(store.loadCatalogListings()).toEqual(stored);
    expect(store.readCatalogEntriesTotal()).toBe(total);
    expect(store.readCatalogTotals()?.updatedAt).toBe('2026-12-25T10:00:00.000Z');
    database.exec('ALTER TABLE catalog_entries RENAME COLUMN role_label_gone TO role_label');
    database.exec("DELETE FROM catalog_entries WHERE place_slug = 'place-1'");
    await store.recomputeCatalogTotalsInSlices('2026-12-25T10:30:00.000Z');
    expect(store.loadCatalogListings().some((listing) => listing.place === 'place-1')).toBe(false);
  });
});
