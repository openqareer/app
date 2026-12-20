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

describe('readLandingFeed (B648)', () => {
  it('shows only cards with a named employer', async () => {
    const { readLandingFeed } = await import('./landingStatsJob');
    const database = new DatabaseSync(':memory:');
    database.exec(`CREATE TABLE catalog_entries (title TEXT, path TEXT, salary_label TEXT,
      place_label TEXT, location TEXT, is_remote INTEGER, company TEXT, status TEXT, published_ms INTEGER)`);
    const insert = database.prepare(
      "INSERT INTO catalog_entries VALUES (?, ?, '$100 тыс.', NULL, 'United States', 1, ?, 'active', ?)",
    );
    insert.run('Product Manager', '/vacancies/job/pm', '', 2);
    insert.run('Data Engineer', '/vacancies/job/de', 'GitLab', 1);
    expect(readLandingFeed(database).map((row) => row.meta)).toEqual(['Удалённо · США · GitLab']);
  });
});
