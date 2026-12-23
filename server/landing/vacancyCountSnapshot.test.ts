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
  entry.run('a', '/vacancies/job/a', 'A', 'GitLab', 'active', 1, at(2 * HOUR));
  seen.run('a', at(HOUR)); // new
  entry.run('b', '/vacancies/job/b', 'B', 'GitLab', 'active', 0, at(30 * DAY));
  seen.run('b', at(HOUR)); // old backlog of a new board
  entry.run('c', '/vacancies/job/c', 'C', 'Сбер', 'active', 0, at(HOUR)); // first seen unknown
  entry.run('d', '/vacancies/job/d', 'D', 'Сбер', 'active', 0, at(2 * DAY));
  seen.run('d', at(2 * DAY)); // seen earlier
  entry.run('e', '', 'E', 'Hidden', 'active', 0, at(HOUR));
  seen.run('e', at(HOUR)); // no public path
  entry.run('f', '/vacancies/job/f', 'F', 'Gone', 'archived', 0, at(HOUR));
  seen.run('f', at(HOUR)); // archived
  entry.run('g', '/vacancies/job/g', 'G', 'Yandex', 'active', 1, at(3 * DAY));
  seen.run('g', at(2 * HOUR)); // late but fresh enough
  const source = db.prepare('INSERT INTO vacancy_source_state VALUES (?, ?)');
  source.run('ats-greenhouse-gitlab', 40);
  source.run('src-company-site-sber', 3);
  source.run('src-hh-search', 500_000);
  source.run('ats-lever-gone', 0);
  return db;
}

/** B927: «за сутки» — опубликовано за последние 24 часа, а не «увидели за сутки». */
describe('B927: «new in 24 h» is publication in the last 24 hours', () => {
  it('never counts a card dated in the future or older than a day', () => {
    const db = database();
    db.prepare(
      `INSERT INTO catalog_entries (cluster_id, path, title, company, status, is_remote, published_ms)
       VALUES ('h', '/vacancies/job/h', 'H', 'Future', 'active', 0, ?)`,
    ).run(NOW.getTime() + 5 * DAY);
    db.prepare('INSERT INTO catalog_first_seen VALUES (?, ?)').run('h', NOW.getTime() - HOUR);
    expect(computeLandingStats(db, NOW).reach?.newToday).toBe(2); // a and c
  });

  it('does not depend on when the card was first seen', () => {
    const db = database();
    db.exec('DELETE FROM catalog_first_seen');
    expect(computeLandingStats(db, NOW).reach?.newToday).toBe(2);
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

  it('counts «new in 24 h» by publication date, not by the first appearance', () => {
    // a (2 h) and c (1 h). b, d, g were published days ago although seen today.
    expect(computeLandingStats(database(), NOW).reach?.newToday).toBe(2);
  });
});
