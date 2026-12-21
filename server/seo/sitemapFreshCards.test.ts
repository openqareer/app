import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { PRIVATE_EMPLOYER } from '../../shared/privateEmployer';
import { VACANCY_CATALOG_ENTRIES_TABLE, VACANCY_CLUSTERS_TABLE } from '../data/sqliteSchema';
import { VACANCY_POOL_TEXT_TABLE, packPayload } from '../vacancies/poolText';
import { CATALOG_CARD_ROLLOUT_TABLE_SQL } from './catalogCardRollout';
import { CATALOG_RU_SUMMARY_VERSION } from './catalogRuSummary';
import { freshCardSitemapUrls } from './sitemapFreshCards';

const NOW = new Date('2026-12-21T12:00:00.000Z');
const HOUR = 3_600_000;
const FULL = 'Build and run the hiring product with the team. '.repeat(20);

interface Card {
  readonly id: string;
  readonly postedHours?: number;
  readonly seenHours?: number;
  readonly summary?: string;
  readonly poolText?: string | null;
  readonly company?: string;
  readonly role?: string | null;
  readonly location?: string | null;
  readonly remote?: boolean;
  readonly status?: 'active' | 'archived';
  readonly source?: string;
  readonly noCluster?: boolean;
  readonly rollout?: boolean;
  readonly ru?: boolean;
}

function addCard(db: DatabaseSync, card: Card): void {
  const cluster = `cluster-${card.id}`;
  const posted = +NOW - (card.postedHours ?? 24) * HOUR;
  const seen = +NOW - (card.seenHours ?? 1) * HOUR;
  const role = card.role === undefined ? 'project-manager' : card.role;
  db.prepare(
    `INSERT INTO catalog_entries (
       cluster_id, entry_key, path, title, company, location, is_remote, salary_label, summary,
       skills_json, source_url, source_name, published_at, last_seen_at, source_count, status,
       place_slug, place_label, role_slug, role_label, published_ms, last_seen_ms
     ) VALUES (?, ?, ?, 'Project Manager', ?, ?, ?, NULL, ?, '[]', 'https://x', NULL, ?, ?, 1, ?,
       'berlin', 'Berlin', ?, ?, ?, ?)`,
  ).run(
    cluster,
    card.id,
    `/vacancies/job/pm-${card.id}`,
    card.company ?? 'Acme',
    card.location === undefined ? 'Berlin' : card.location,
    card.remote ? 1 : 0,
    card.summary ?? FULL.slice(0, 300),
    new Date(posted).toISOString(),
    new Date(seen).toISOString(),
    card.status ?? 'active',
    role,
    role,
    posted,
    seen,
  );
  if (!card.noCluster) {
    db.prepare(
      `INSERT INTO vacancy_clusters (id, fingerprint, title, company, cluster_json, items_count, updated_at)
       VALUES (?, ?, 't', 'c', ?, 1, 0)`,
    ).run(
      cluster,
      card.id,
      JSON.stringify({ sources: [{ sourceType: 'x', sourceId: card.source ?? 'src-indeed' }] }),
    );
  }
  const text = card.poolText === undefined ? FULL : card.poolText;
  if (text !== null) {
    const packed = packPayload(JSON.stringify({ fullDescription: text }));
    db.prepare('INSERT INTO vacancy_pool VALUES (?, ?)').run(card.id, packed.payload);
    if (packed.textPack)
      db.prepare('INSERT INTO vacancy_pool_text VALUES (?, ?)').run(card.id, packed.textPack);
  }
  if (card.rollout)
    db.prepare('INSERT INTO catalog_card_rollout VALUES (?, ?, 900)').run(cluster, posted);
  if (card.ru)
    db.prepare(
      'INSERT INTO catalog_ru_summaries (cluster_id, status, version) VALUES (?, ?, ?)',
    ).run(cluster, 'ready', CATALOG_RU_SUMMARY_VERSION);
}

function listed(cards: readonly Card[], limit = 5_000): string[] {
  const db = new DatabaseSync(':memory:');
  db.exec(VACANCY_CATALOG_ENTRIES_TABLE);
  db.exec(VACANCY_CLUSTERS_TABLE);
  db.exec('CREATE TABLE vacancy_pool (id TEXT PRIMARY KEY, payload TEXT NOT NULL)');
  db.exec(VACANCY_POOL_TEXT_TABLE);
  db.exec(CATALOG_CARD_ROLLOUT_TABLE_SQL);
  db.exec('CREATE TABLE catalog_ru_summaries (cluster_id TEXT, status TEXT, version INTEGER)');
  for (const card of cards) addCard(db, card);
  const urls = freshCardSitemapUrls(db, NOW, limit);
  db.close();
  return urls.map((url) => url.path.replace('/vacancies/job/pm-', ''));
}

describe('B904: cards in the published sitemap', () => {
  it('needs a posting of the last 14 days confirmed by the source within 48 hours', () => {
    expect(
      listed([
        { id: 'fresh', postedHours: 13 * 24, seenHours: 47 },
        { id: 'old', postedHours: 15 * 24 },
        { id: 'unconfirmed', seenHours: 49 },
        { id: 'future', postedHours: -24 },
        { id: 'closed', status: 'archived' },
      ]),
    ).toEqual(['fresh']);
  });

  it('needs the whole text: the catalog snippet is cut at 300 characters', () => {
    expect(
      listed([
        { id: 'pool' },
        { id: 'cut', poolText: null },
        { id: 'whole-short', poolText: null, summary: FULL.slice(0, 200) },
        { id: 'tiny', poolText: 'Call us', rollout: true },
        { id: 'pool-only', summary: '', rollout: true },
        { id: 'not-admitted', summary: '' },
      ]),
    ).toEqual(['pool', 'pool-only', 'whole-short']);
  });

  it('keeps out cards that cannot carry JobPosting or whose source forbids search engines', () => {
    expect(
      listed([
        { id: 'ok' },
        { id: 'nocompany', company: ' ' },
        { id: 'private', company: PRIVATE_EMPLOYER },
        { id: 'norole', role: null },
        { id: 'noplace', location: null },
        { id: 'remote-anywhere', remote: true, location: null },
        { id: 'himalayas', source: 'src-himalayas-api' },
        { id: 'unknown-source', noCluster: true },
      ]),
    ).toEqual(['ok']);
  });

  it('puts Russian summaries first, then the freshest, up to the limit', () => {
    const cards = [
      { id: 'b', postedHours: 5 },
      { id: 'a', postedHours: 2 },
      { id: 'ru', postedHours: 200, ru: true },
      { id: 'c', postedHours: 9 },
    ];
    expect(listed(cards)).toEqual(['ru', 'a', 'b', 'c']);
    expect(listed(cards, 2)).toEqual(['ru', 'a']);
    expect(listed(cards, 0)).toEqual([]);
  });
});
