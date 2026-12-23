import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { LANDING_STATS_SNAPSHOT, type LandingStats } from '../../shared/landingStats';
import { VACANCY_CATALOG_ENTRIES_TABLE } from '../data/sqliteSchema';
import { computeFreshLanding, writeFreshLanding } from './landingFreshRefresh';
import { LANDING_STATS_TABLE_SQL, writeLandingStats } from './landingStatsJob';

const NOW = new Date('2026-12-23T12:00:00Z');
const HOUR = 3_600_000;
const OLD: LandingStats = {
  ...LANDING_STATS_SNAPSHOT,
  activeCount: 2_575_254,
  updatedAt: '2026-12-22',
  reach: { companies: 5, sources: 7, newToday: 21_188 },
  feed: [],
  feedIntl: [],
};

function database(agesHours: readonly number[]): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(VACANCY_CATALOG_ENTRIES_TABLE);
  db.exec(LANDING_STATS_TABLE_SQL);
  const insert = db.prepare(
    `INSERT INTO catalog_entries (cluster_id, entry_key, path, title, company, location, is_remote,
       salary_label, summary, skills_json, source_url, source_name, published_at, last_seen_at,
       source_count, status, place_slug, place_label, role_slug, role_label, published_ms, last_seen_ms)
     VALUES (?, ?, ?, ?, 'GitLab', 'United States', 1, '100 000 $ в год', '', '[]',
       'https://example.com', NULL, 'd', 'd', 1, 'active', NULL, NULL, NULL, NULL, ?, 1)`,
  );
  agesHours.forEach((age, index) => {
    const id = `v${index}`;
    insert.run(
      id,
      id,
      `/vacancies/job/${id}`,
      `Product Manager ${index}`,
      NOW.getTime() - age * HOUR,
    );
  });
  return db;
}

const stored = (db: DatabaseSync): { payload: LandingStats; updatedAt: string } => {
  const row = db.prepare('SELECT payload, updated_at FROM landing_stats WHERE id = 1').get() as {
    payload: string;
    updated_at: string;
  };
  return { payload: JSON.parse(row.payload) as LandingStats, updatedAt: row.updated_at };
};

describe('B927: the quick part of the landing row', () => {
  it('rewrites the 24-hour count and the feeds, keeps the numbers of the full reading', () => {
    const db = database([1, 23, 25, 100]);
    writeLandingStats(db, OLD, new Date('2026-12-22T22:03:00Z'));

    expect(writeFreshLanding(db, computeFreshLanding(db, NOW)!)).toBe(true);

    const { payload, updatedAt } = stored(db);
    expect(payload.reach).toEqual({ companies: 5, sources: 7, newToday: 2 });
    expect(payload.feed?.length).toBe(4);
    expect(payload.feedIntl?.length).toBe(4);
    expect(payload.activeCount).toBe(2_575_254);
    expect(payload.updatedAt).toBe('2026-12-22');
    expect(updatedAt).toBe('2026-12-22T22:03:00.000Z');
  });

  it('writes nothing while there is no full reading yet', () => {
    const db = database([1]);
    expect(writeFreshLanding(db, computeFreshLanding(db, NOW)!)).toBe(false);
  });

  it('has nothing to compute before the catalog exists', () => {
    expect(computeFreshLanding(new DatabaseSync(':memory:'), NOW)).toBeUndefined();
  });
});
