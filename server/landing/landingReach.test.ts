import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { landingFeedMeta } from './landingReach';

const row = (overrides: Partial<Parameters<typeof landingFeedMeta>[0]>) => ({
  company: 'vidIQ',
  location: null,
  place_label: null,
  is_remote: 1,
  ...overrides,
});

describe('landingFeedMeta (B648: «Формат · География · Компания»)', () => {
  it('names the format, the area and the employer, never the source or the date', () => {
    expect(landingFeedMeta(row({ location: 'Worldwide' }))).toBe('Удалённо · Везде · vidIQ');
    expect(landingFeedMeta(row({ company: 'GitLab', location: 'United States' }))).toBe(
      'Удалённо · США · GitLab',
    );
    expect(
      landingFeedMeta(
        row({ company: 'Сбер', is_remote: 0, place_label: 'Москва', location: 'Москва, Россия' }),
      ),
    ).toBe('Офис · Москва · Сбер');
  });

  it('never invents an area and drops an unnamed employer', () => {
    expect(landingFeedMeta(row({ location: 'Remote' }))).toBe('Удалённо · vidIQ');
    expect(landingFeedMeta(row({ location: 'Remote - Florida' }))).toBe('Удалённо · vidIQ');
    expect(landingFeedMeta(row({ company: '', location: 'United States' }))).toBe('Удалённо · США');
    expect(landingFeedMeta(row({ is_remote: 0, location: 'Chicago, IL' }))).toBe(
      'Офис · Chicago · vidIQ',
    );
  });
});

describe('readLandingFeeds (B648)', () => {
  it('shows only cards with a named employer', async () => {
    const { readLandingFeeds } = await import('./landingFeedRead');
    const database = new DatabaseSync(':memory:');
    database.exec(`CREATE TABLE catalog_entries (title TEXT, path TEXT, salary_label TEXT,
      place_label TEXT, location TEXT, is_remote INTEGER, company TEXT, status TEXT, published_ms INTEGER)`);
    const insert = database.prepare(
      "INSERT INTO catalog_entries VALUES (?, ?, '100 000 $', NULL, 'United States', 1, ?, 'active', ?)",
    );
    insert.run('Product Manager', '/vacancies/job/pm', '', 2);
    insert.run('Data Engineer', '/vacancies/job/de', 'GitLab', 1);
    expect(readLandingFeeds(database, new Date()).feed.map((row) => row.meta)).toEqual([
      'Удалённо · США · GitLab',
    ]);
  });
});

describe('readVacancyCounts with B891 hiding', () => {
  it('off and count count a hidden card, on does not; every surface gives one number', async () => {
    const { readVacancyCounts } = await import('./landingReach');
    const { CATALOG_TEXT_HIDDEN_TABLE_SQL, catalogEntriesTotalSql } =
      await import('../vacancies/catalogTextHidden');
    const { VACANCY_CATALOG_ENTRIES_TABLE } = await import('../data/sqliteSchema');
    const database = new DatabaseSync(':memory:');
    database.exec(VACANCY_CATALOG_ENTRIES_TABLE);
    database.exec(CATALOG_TEXT_HIDDEN_TABLE_SQL);
    const insert = database.prepare(
      `INSERT INTO catalog_entries (cluster_id, entry_key, path, title, company, location, is_remote, salary_label,
         summary, skills_json, source_url, source_name, published_at, last_seen_at, source_count, status,
         place_slug, place_label, role_slug, role_label, published_ms, last_seen_ms)
       VALUES (?, ?, ?, 'T', ?, NULL, ?, NULL, '', '[]', 'https://x', NULL, 'd', 'd', 1, 'active',
         NULL, NULL, NULL, NULL, ?, 1)`,
    );
    const now = new Date('2026-12-20T12:00:00Z');
    const ms = now.getTime() - 1000;
    insert.run('cluster-a', 'a', '/a', 'Acme', 1, ms);
    insert.run('cluster-b', 'b', '/b', 'Beta', 0, ms);
    insert.run('cluster-c', 'c', '/c', 'Beta', 0, ms);
    database.exec("INSERT INTO catalog_text_hidden VALUES ('cluster-a')");
    for (const mode of ['off', 'count'] as const) {
      expect(readVacancyCounts(database, now, mode)).toMatchObject({
        open: 3,
        remote: 1,
        reach: { companies: 2, newToday: 3 },
      });
    }
    expect(readVacancyCounts(database, now, 'on')).toMatchObject({
      open: 2,
      remote: 0,
      reach: { companies: 1, newToday: 2 },
    });
    const total = (mode: 'off' | 'count' | 'on') =>
      (database.prepare(catalogEntriesTotalSql(mode)).get() as { n: number }).n;
    expect(total('on')).toBe(2);
    expect(total('count')).toBe(3);
  });
});
