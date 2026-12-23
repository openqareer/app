import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { CATALOG_TEXT_HIDDEN_TABLE_SQL } from '../vacancies/catalogTextHidden';
import { VACANCY_CATALOG_ENTRIES_TABLE } from '../data/sqliteSchema';
import { readLandingFeeds } from './landingFeedRead';

const NOW = new Date('2026-12-23T12:00:00Z');
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

interface Card {
  readonly id: string;
  readonly title?: string;
  readonly company?: string;
  readonly remote?: boolean;
  readonly ageMs?: number;
  readonly salary?: string | null;
  readonly location?: string | null;
  readonly url?: string;
  readonly status?: 'active' | 'archived';
}

function database(cards: readonly Card[]): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(VACANCY_CATALOG_ENTRIES_TABLE);
  db.exec(CATALOG_TEXT_HIDDEN_TABLE_SQL);
  const insert = db.prepare(
    `INSERT INTO catalog_entries (cluster_id, entry_key, path, title, company, location, is_remote,
       salary_label, summary, skills_json, source_url, source_name, published_at, last_seen_at,
       source_count, status, place_slug, place_label, role_slug, role_label, published_ms, last_seen_ms)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', '[]', ?, NULL, 'd', 'd', 1, ?, NULL, NULL, NULL, NULL, ?, 1)`,
  );
  cards.forEach((card, index) => {
    insert.run(
      card.id,
      card.id,
      `/vacancies/job/${card.id}`,
      card.title ?? `Product Manager ${card.id}`,
      card.company ?? 'GitLab',
      card.location === undefined ? 'United States' : card.location,
      card.remote === false ? 0 : 1,
      card.salary === undefined ? '100 000 — 120 000 $ в год' : card.salary,
      card.url ?? 'https://example.com/job',
      card.status ?? 'active',
      NOW.getTime() - (card.ageMs ?? (index + 1) * HOUR),
    );
  });
  return db;
}

const hrefs = (rows: readonly { readonly href: string }[]) =>
  rows.map((row) => row.href.replace('/vacancies/job/', ''));

describe('B926: the landing feeds', () => {
  it('puts fresh remote cards first and tops up with fresh office ones', () => {
    const db = database([
      { id: 'office-new', remote: false, ageMs: HOUR },
      { id: 'remote-old', ageMs: 40 * DAY },
      { id: 'remote-new', ageMs: 2 * DAY },
    ]);
    expect(hrefs(readLandingFeeds(db, NOW).feed)).toEqual([
      'remote-new',
      'office-new',
      'remote-old',
    ]);
  });

  it('does not take a card whose salary names no currency', () => {
    const db = database([{ id: 'no-currency', salary: '120 000 в год' }, { id: 'ok' }]);
    const feeds = readLandingFeeds(db, NOW);
    expect(hrefs(feeds.feed)).toEqual(['ok']);
    expect(hrefs(feeds.feedIntl)).toEqual(['ok']);
  });

  it('keeps spare rows to replace those a visitor currency cannot show', () => {
    const db = database(
      Array.from({ length: 40 }, (_, index) => ({ id: `c${index}`, company: `Employer${index}` })),
    );
    expect(readLandingFeeds(db, NOW).feedIntl.length).toBe(36);
  });

  it('shows no closed, textless, unsalaried or future card', () => {
    const db = database([
      { id: 'closed', status: 'archived' },
      { id: 'textless' },
      { id: 'no-salary', salary: null },
      { id: 'future', ageMs: -DAY },
      { id: 'ok' },
    ]);
    db.exec("INSERT INTO catalog_text_hidden VALUES ('textless')");
    const feeds = readLandingFeeds(db, NOW);
    expect(hrefs(feeds.feed)).toEqual(['ok']);
    expect(hrefs(feeds.feedIntl)).toEqual(['ok']);
  });

  it('keeps hh.ru and Cyrillic cards out of the international feed only', () => {
    const db = database([
      { id: 'hh', title: 'Product Manager HH', url: 'https://hh.ru/vacancy/1' },
      { id: 'ru', title: 'Менеджер продукта', company: 'Сбер', salary: 'от 200 000 ₽ в месяц' },
      { id: 'us', location: 'United States' },
      { id: 'eu', location: 'Europe' },
      { id: 'world', location: 'Worldwide' },
      { id: 'berlin', remote: false, location: 'Berlin, Germany' },
    ]);
    const feeds = readLandingFeeds(db, NOW);
    expect(hrefs(feeds.feedIntl)).toEqual(['us', 'eu', 'world', 'berlin']);
    expect(feeds.feedIntl[0]).toMatchObject({ remote: true, area: 'US', company: 'GitLab' });
    expect(feeds.feedIntl.map((row) => row.area)).toEqual(['US', 'europe', 'anywhere', 'Berlin']);
    expect(hrefs(feeds.feed)).toContain('ru');
    expect(feeds.feed.find((row) => row.href.endsWith('/us'))?.meta).toBe(
      'Удалённо · США · GitLab',
    );
  });

  it('shows one vacancy per employer, whatever the legal suffix', () => {
    const batch: Card[] = Array.from({ length: 8 }, (_, index) => ({
      id: `hs${index}`,
      company: index % 2 ? 'HEALTHSTREAM INC' : 'HealthStream',
    }));
    const others: Card[] = ['Acme', 'Globex', 'Initech', 'Umbrella'].map((company) => ({
      id: company,
      company,
      ageMs: 20 * HOUR,
    }));
    const feeds = readLandingFeeds(database([...batch, ...others]), NOW);
    const expected = ['hs0', 'Acme', 'Globex', 'Initech', 'Umbrella'];
    expect(hrefs(feeds.feedIntl)).toEqual(expected);
    expect(hrefs(feeds.feed)).toEqual(expected);
  });

  it('prefers a new place and profession among the cards of the last day', () => {
    const db = database([
      { id: 'us-manager', company: 'A', title: 'Account Manager' },
      { id: 'us-manager-2', company: 'B', title: 'Sales Manager' },
      { id: 'de-engineer', company: 'C', title: 'QA Engineer', location: 'Germany' },
      {
        id: 'week-analyst',
        company: 'D',
        title: 'Data Analyst',
        location: 'Spain',
        ageMs: 3 * DAY,
      },
    ]);
    expect(hrefs(readLandingFeeds(db, NOW).feedIntl)).toEqual([
      'us-manager',
      'de-engineer',
      'us-manager-2',
      'week-analyst',
    ]);
  });

  it('takes older cards of other employers before repeating one', () => {
    const db = database([
      ...['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, company: 'Acme' })),
      { id: 'old', company: 'Globex', ageMs: 30 * DAY },
    ]);
    expect(hrefs(readLandingFeeds(db, NOW).feedIntl)).toEqual(['a', 'old', 'b', 'c', 'd']);
  });

  it('is empty without a catalog', () => {
    expect(readLandingFeeds(new DatabaseSync(':memory:'), NOW)).toEqual({ feed: [], feedIntl: [] });
  });
});
