import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { CATALOG_TOTALS_TABLE } from '../vacancies/catalogTotalsTable';
import { CATALOG_FIRST_SEEN_TABLE } from '../data/catalogFirstSeen';
import { computeLandingStats } from './landingStatsJob';

/**
 * B890: one snapshot, one rule. «Open vacancy visible in the catalog» is a row of
 * `catalog_entries` that is active and has a public path. Every number of the
 * snapshot is counted from that table in one pass.
 */
const NOW = new Date('2026-12-20T12:00:00Z');
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

function database(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE vacancy_pool (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
    CREATE TABLE vacancy_pool_text (id TEXT PRIMARY KEY, pack BLOB);
    CREATE TABLE vacancy_pool_index (id TEXT PRIMARY KEY, source_id TEXT, published_ms INTEGER,
      is_active INTEGER, is_remote INTEGER, expired INTEGER);
    CREATE TABLE catalog_entries (cluster_id TEXT PRIMARY KEY, path TEXT, title TEXT, company TEXT,
      status TEXT, is_remote INTEGER, published_ms INTEGER,
      salary_label TEXT, location TEXT, place_label TEXT);
    CREATE TABLE vacancy_source_state (source_id TEXT, items_active_total INTEGER);`);
  db.exec(CATALOG_FIRST_SEEN_TABLE);
  // The old, rival numbers: they must never reach the snapshot.
  db.exec(CATALOG_TOTALS_TABLE);
  db.prepare(`INSERT INTO catalog_totals VALUES (1, 999999, 'x', 'x')`).run();
  for (let i = 0; i < 40; i += 1) {
    db.prepare('INSERT INTO vacancy_pool_index VALUES (?, ?, ?, 1, 1, 0)').run(`p${i}`, 's', 1);
  }
  const entry = db.prepare(
    'INSERT INTO catalog_entries (cluster_id, path, title, company, status, is_remote, published_ms) VALUES (?, ?, ?, ?, ?, ?, ?)',
  );
  const seen = db.prepare('INSERT INTO catalog_first_seen VALUES (?, ?)');
  const at = (ms: number) => NOW.getTime() - ms;
  entry.run('a', '/vacancies/job/a', 'A', 'GitLab', 'active', 1, at(2 * HOUR)); seen.run('a', at(HOUR)); // new
  entry.run('b', '/vacancies/job/b', 'B', 'GitLab', 'active', 0, at(30 * DAY)); seen.run('b', at(HOUR)); // old backlog of a new board
  entry.run('c', '/vacancies/job/c', 'C', 'Сбер', 'active', 0, at(HOUR)); // first seen unknown
  entry.run('d', '/vacancies/job/d', 'D', 'Сбер', 'active', 0, at(2 * DAY)); seen.run('d', at(2 * DAY)); // seen earlier
  entry.run('e', '', 'E', 'Hidden', 'active', 0, at(HOUR)); seen.run('e', at(HOUR)); // no public path
  entry.run('f', '/vacancies/job/f', 'F', 'Gone', 'archived', 0, at(HOUR)); seen.run('f', at(HOUR)); // archived
  entry.run('g', '/vacancies/job/g', 'G', 'Yandex', 'active', 1, at(3 * DAY)); seen.run('g', at(2 * HOUR)); // late but fresh enough
  const source = db.prepare('INSERT INTO vacancy_source_state VALUES (?, ?)');
  source.run('ats-greenhouse-gitlab', 40);
  source.run('src-company-site-sber', 3);
  source.run('src-hh-search', 500_000);
  source.run('ats-lever-gone', 0);
  return db;
}

describe('B890: «new in 24 h» before and after the first-seen dates exist', () => {
  function legacy(): DatabaseSync {
    const db = database();
    db.exec('DELETE FROM catalog_first_seen');
    return db;
  }

  it('counts by publication date while no first appearance is recorded', () => {
    // a, c, e(no path) published within a day; f archived; d two days; b old; g three days.
    expect(computeLandingStats(legacy(), NOW).reach?.newToday).toBe(2); // a and c
  });

  it('counts by publication date until the first record is a day old, then switches', () => {
    const db = legacy();
    db.prepare('INSERT INTO catalog_first_seen VALUES (?, ?)').run('a', NOW.getTime() - HOUR);
    expect(computeLandingStats(db, NOW).reach?.newToday).toBe(2); // still the old rule: a, c
    db.prepare('INSERT INTO catalog_first_seen VALUES (?, ?)').run('d', NOW.getTime() - 3 * DAY);
    expect(computeLandingStats(db, NOW).reach?.newToday).toBe(1); // new rule: only a
  });

  it('never counts a card dated in the future, by either rule', () => {
    const db = legacy();
    db.prepare(
      `INSERT INTO catalog_entries (cluster_id, path, title, company, status, is_remote, published_ms)
       VALUES ('h', '/vacancies/job/h', 'H', 'Future', 'active', 0, ?)`,
    ).run(NOW.getTime() + 5 * DAY);
    expect(computeLandingStats(db, NOW).reach?.newToday).toBe(2);
    db.prepare('INSERT INTO catalog_first_seen VALUES (?, ?)').run('d', NOW.getTime() - 3 * DAY);
    for (const id of ['h', 'a']) {
      db.prepare('INSERT OR REPLACE INTO catalog_first_seen VALUES (?, ?)').run(id, NOW.getTime() - HOUR);
    }
    expect(computeLandingStats(db, NOW).reach?.newToday).toBe(1);
  });
});

describe('B890: the vacancy snapshot', () => {
  it('counts open vacancies of the catalog by the one public rule', () => {
    const stats = computeLandingStats(database(), NOW);
    expect(stats.activeCount).toBe(5); // a b c d g; not e (no path), not f (archived)
    expect(stats.remoteCount).toBe(2);
    expect(stats.reach?.companies).toBe(3);
  });

  it('counts a source as any feed we collect company vacancies from, aggregators included', () => {
    const stats = computeLandingStats(database(), NOW);
    expect(stats.reach?.sources).toBe(3);
    expect(stats.sourceCount).toBe(3);
  });

  it('counts «new in 24 h» by first appearance, not by the board backlog or unknown dates', () => {
    const stats = computeLandingStats(database(), NOW);
    // a and g: first seen in the last day with a publication date in the last week.
    // b: a backlog a new board brought along; c: unknown; d: seen two days ago.
    expect(stats.reach?.newToday).toBe(2);
  });
});

describe('B890: catalog_first_seen is written once and read by its index', () => {
  it('reads «new» through the first_seen_ms index', () => {
    const plan = database()
      .prepare(
        `EXPLAIN QUERY PLAN SELECT count(*) FROM catalog_first_seen f
           JOIN catalog_entries e ON e.cluster_id = f.cluster_id
          WHERE f.first_seen_ms > 1 AND f.first_seen_ms <= 2`,
      )
      .all() as { detail: string }[];
    expect(plan.map((row) => row.detail).join(' | ')).toMatch(/catalog_first_seen_at/u);
  });
});
