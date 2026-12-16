import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { createExpiredPurge } from './expiredPurge';
import { PEOPLE_REFERENCES } from './expiredPurgeReferences';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';

const SOURCE = 'ats-test';
const NOW = Date.parse('2026-12-16T00:00:00Z');
const OLD = '2026-10-01T00:00:00.000Z';
const RECENT = '2026-12-10T00:00:00.000Z';
const dirs: string[] = [];

afterEach(() => dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));

function vacancy(n: number): UnifiedVacancy {
  return {
    id: `${SOURCE}:${n}`,
    title: `Engineer ${n}`,
    company: 'Acme',
    publishedAt: '2026-09-20T00:00:00.000Z',
    description: 'long text '.repeat(50),
    sourceUrl: `https://example.com/${n}`,
    provenance: { sourceId: SOURCE, externalId: String(n), observedAt: '2026-09-20T00:00:00.000Z' },
  } as unknown as UnifiedVacancy;
}

function setup(count = 3) {
  const dir = mkdtempSync(join(tmpdir(), 'oq-purge-'));
  dirs.push(dir);
  const databasePath = join(dir, 'pool.db');
  const store = new SqliteVacancyPoolStore({ databasePath });
  store.replaceSourceSlice(
    SOURCE,
    Array.from({ length: count }, (_, i) => vacancy(i + 1)),
  );
  const database = new DatabaseSync(databasePath);
  const rows = () =>
    (database.prepare('SELECT id FROM vacancy_pool ORDER BY id').all() as { id: string }[]).map(
      (row) => row.id,
    );
  const purge = (mode: 'on' | 'dry' = 'on', windowRows?: number) =>
    createExpiredPurge(database, { mode, now: () => NOW, windowRows });
  return { store, database, rows, purge };
}

describe('B878 purge of long-expired vacancies', () => {
  it('removes only rows expired more than 30 days ago', async () => {
    const { store, database, rows, purge } = setup();
    store.markExpired([`${SOURCE}:1`], OLD);
    store.markExpired([`${SOURCE}:2`], RECENT);
    const step = await purge().step();
    expect(step).toMatchObject({ removed: 1, referenced: 0, passFinished: true });
    expect(rows()).toEqual([`${SOURCE}:2`, `${SOURCE}:3`]);
    for (const table of ['vacancy_pool_index', 'vacancy_cluster_input']) {
      expect(database.prepare(`SELECT 1 FROM ${table} WHERE id = ?`).get(`${SOURCE}:1`)).toBe(
        undefined,
      );
    }
  });

  it('counts without writing in dry mode', async () => {
    const { store, rows, purge } = setup();
    store.markExpired([`${SOURCE}:1`], OLD);
    const step = await purge('dry').step();
    expect(step.removed).toBe(1);
    expect(step.payloadBytes).toBeGreaterThan(400);
    expect(rows()).toHaveLength(3);
  });

  it('keeps answering for a purged vacancy and does not make it new again', async () => {
    const { store, database, purge } = setup();
    const id = `${SOURCE}:1`;
    const firstSeen = () =>
      (
        database
          .prepare('SELECT first_seen_ms AS ms FROM vacancy_pool_index WHERE id = ?')
          .get(id) as {
          ms: number;
        }
      ).ms;
    database.prepare('UPDATE vacancy_pool_index SET first_seen_ms = 1000 WHERE id = ?').run(id);
    store.markExpired([id], OLD);
    await purge().step();
    expect(store.expiredAtOf(id)).toBe(OLD);
    expect(store.getVacancy(id)).toBeUndefined();
    const card = store.getVacancyIncludingExpired(id);
    expect(card?.title).toBe('Engineer 1');
    expect(card?.description).toBeUndefined();

    store.replaceSourceSlice(SOURCE, [vacancy(1), vacancy(2), vacancy(3)]);
    expect(firstSeen()).toBe(1000);
    expect(store.expiredAtOf(id)).toBeUndefined();
    expect(store.getVacancy(id)?.description).toBeDefined();
  });

  it('walks the pool window by window and resumes where it stopped', async () => {
    const { store, rows, purge } = setup(5);
    store.markExpired(
      [1, 2, 3, 4, 5].map((n) => `${SOURCE}:${n}`),
      OLD,
    );
    expect(await purge('on', 2).step()).toMatchObject({ removed: 2, passFinished: false });
    expect(await purge('on', 2).step()).toMatchObject({ removed: 4, passFinished: false });
    expect(await purge('on', 2).step()).toMatchObject({ removed: 5, passFinished: true });
    expect(rows()).toEqual([]);
  });

  it.each(PEOPLE_REFERENCES)('keeps a vacancy referenced by %s.%s', async (table, column) => {
    const { store, database, rows, purge } = setup();
    database.exec(`DROP TABLE IF EXISTS ${table}; CREATE TABLE ${table} (${column} TEXT)`);
    database.prepare(`INSERT INTO ${table} (${column}) VALUES (?)`).run(`cluster-${SOURCE}:1`);
    store.markExpired([`${SOURCE}:1`, `${SOURCE}:2`], OLD);
    expect(await purge().step()).toMatchObject({ removed: 1, referenced: 1 });
    expect(rows()).toEqual([`${SOURCE}:1`, `${SOURCE}:3`]);
  });

  it('keeps every member of a referenced cluster and an hh response by number', async () => {
    const { store, database, rows, purge } = setup();
    database
      .prepare(
        `INSERT INTO vacancy_clusters (id, fingerprint, title, company, cluster_json, items_count, updated_at)
         VALUES ('cluster-x', 'f', 't', 'c', ?, 1, ?)`,
      )
      .run(JSON.stringify({ sources: [{ sourceId: SOURCE, externalId: '2' }] }), NOW);
    database.exec('DROP TABLE IF EXISTS applications; CREATE TABLE applications (cluster_id TEXT)');
    database.prepare('INSERT INTO applications VALUES (?)').run('cluster-x');
    store.markExpired([`${SOURCE}:1`, `${SOURCE}:2`], OLD);
    await purge().step();
    expect(rows()).toEqual([`${SOURCE}:2`, `${SOURCE}:3`]);
  });

  it('names only tables and columns that the server creates', () => {
    const root = join(__dirname, '..');
    const sources = readdirSync(root, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.ts') && !file.includes('.test.'))
      .map((file) => readFileSync(join(root, file), 'utf8'))
      .join('\n');
    for (const [table, column] of PEOPLE_REFERENCES) {
      const body = new RegExp(
        `CREATE TABLE (IF NOT EXISTS )?${table}(_v\\d+)? \\(([\\s\\S]*?)\\n\\s*\\)`,
        'u',
      ).exec(sources);
      expect(body?.[3], table).toMatch(new RegExp(`\\b${column}\\b`, 'u'));
    }
  });
});
