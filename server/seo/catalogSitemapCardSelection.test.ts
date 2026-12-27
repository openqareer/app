import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { MIGRATION_23, VACANCY_CATALOG_ENTRIES_TABLE } from '../data/sqliteSchema';
import { VACANCY_POOL_TEXT_TABLE } from '../vacancies/poolText';
import { PRIVATE_EMPLOYER } from '../../shared/privateEmployer';
import { prepareSitemapTables } from './catalogSitemapJob';
import { selectSitemapCards } from './catalogSitemapCardSelection';

const NOW = new Date('2026-12-27T12:00:00.000Z');
const TEXT = 'Build and run the hiring product. '.repeat(4);

interface Card {
  id: string;
  sources?: readonly string[];
  location?: string | null;
  company?: string;
  title?: string;
  summary?: string;
  remote?: boolean;
  hoursAgo?: number;
  poolText?: string;
}

function database(cards: readonly Card[]): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(VACANCY_CATALOG_ENTRIES_TABLE);
  db.exec(MIGRATION_23);
  db.exec(VACANCY_POOL_TEXT_TABLE);
  prepareSitemapTables(db);
  const entry = db.prepare(
    `INSERT INTO catalog_entries (cluster_id, entry_key, path, title, company, location, is_remote,
       summary, skills_json, source_url, published_at, last_seen_at, source_count, status,
       role_slug, published_ms, last_seen_ms)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, '[]', 'https://x', ?, ?, 1, 'active', 'developer', ?, ?)`,
  );
  const cluster = db.prepare(
    `INSERT INTO vacancy_clusters (id, fingerprint, title, company, cluster_json, items_count, updated_at)
     VALUES (?, ?, 't', 'c', ?, 1, 0)`,
  );
  const pool = db.prepare(
    `INSERT INTO vacancy_pool (id, source_id, published_at, stored_at, payload) VALUES (?, 's', '', '', ?)`,
  );
  for (const card of cards) {
    const posted = new Date(NOW.getTime() - (card.hoursAgo ?? 1) * 3_600_000);
    entry.run(
      `cluster-${card.id}`,
      card.id,
      `/vacancies/job/${card.id}`,
      card.title ?? 'Developer',
      card.company ?? 'Acme',
      card.location === undefined ? 'Berlin, Germany' : card.location,
      card.remote ? 1 : 0,
      card.summary ?? TEXT,
      posted.toISOString(),
      NOW.toISOString(),
      posted.getTime(),
      NOW.getTime(),
    );
    const sources = (card.sources ?? [`src-${card.id}`]).map((sourceId) => ({ sourceId }));
    cluster.run(`cluster-${card.id}`, card.id, JSON.stringify({ sources }));
    if (card.poolText !== undefined)
      pool.run(card.id, JSON.stringify({ fullDescription: card.poolText }));
  }
  return db;
}

function ids(db: DatabaseSync, portion = 100): string[] {
  return selectSitemapCards(db, NOW, portion).cards.map((card) => card.path.split('/').pop()!);
}

const many = (prefix: string, count: number, card: Partial<Card>): Card[] =>
  Array.from({ length: count }, (_, index) => ({ ...card, id: `${prefix}${index}` }));

describe('отбор карточек для поисковиков (B976)', () => {
  it('один источник занимает не больше 20 % набора', () => {
    const db = database([
      ...many('big', 10, { sources: ['src-big'] }),
      ...many('own', 10, { location: 'Paris, France', hoursAgo: 5 }),
    ]);
    const chosen = ids(db, 10);
    expect(chosen.filter((id) => id.startsWith('big'))).toHaveLength(2);
  });

  it('одна страна занимает не больше 25 % набора, неопределённая тоже', () => {
    const db = database([
      ...many('sg', 10, { location: 'Singapore' }),
      ...many('nowhere', 10, { location: 'Distributed', hoursAgo: 2 }),
      ...many('fr', 10, { location: 'Paris, France', hoursAgo: 3 }),
      ...many('de', 10, { hoursAgo: 4 }),
    ]);
    const chosen = ids(db, 20);
    for (const prefix of ['sg', 'nowhere', 'fr', 'de'])
      expect(chosen.filter((id) => id.startsWith(prefix))).toHaveLength(5);
  });

  it('когда подходящих мало, доли не ослабляются и набор короче', () => {
    expect(ids(database(many('sg', 10, { location: 'Singapore' })), 20)).toHaveLength(5);
  });

  it('сначала русский текст, открытая удалёнка, переезд, удалёнка вне США, потом свежесть', () => {
    const db = database([
      { id: 'fresh', location: 'Paris, France', hoursAgo: 1 },
      { id: 'us-remote', location: 'Remote - United States', remote: true, hoursAgo: 2 },
      { id: 'br-remote', location: 'Remote - Brazil', remote: true, hoursAgo: 3 },
      { id: 'moving', summary: `${TEXT} Relocation provided.`, hoursAgo: 4 },
      { id: 'open', location: 'Remote - Europe', remote: true, hoursAgo: 5 },
      { id: 'russian', title: 'Разработчик', location: 'Москва', hoursAgo: 6 },
    ]);
    expect(ids(db)).toEqual(['russian', 'open', 'moving', 'br-remote', 'us-remote', 'fresh']);
  });

  it('не берёт Himalayas, неизвестные источники, частного работодателя и карточки без места', () => {
    const db = database([
      { id: 'hima', sources: ['src-himalayas-api'] },
      { id: 'pair', sources: ['src-indeed', 'src-himalayas'] },
      { id: 'none', sources: [] },
      { id: 'private', company: PRIVATE_EMPLOYER },
      { id: 'noplace', location: null },
      { id: 'anywhere', location: 'Remote', remote: true },
      { id: 'good' },
    ]);
    expect(ids(db)).toEqual(['good']);
  });

  it('обрезанная выжимка годится только с полным текстом в пуле', () => {
    const cut = 'x'.repeat(300);
    const db = database([
      { id: 'cut', summary: cut },
      { id: 'full', summary: cut, poolText: `${cut} and more` },
    ]);
    expect(ids(db)).toEqual(['full']);
  });

  it('отчёт называет состав набора, ступени и время', () => {
    const { report } = selectSitemapCards(
      database([{ id: 'a', sources: ['src-a'], title: 'Разработчик', location: 'Москва' }]),
      NOW,
      100,
    );
    expect(report).toMatchObject({
      total: 1,
      byTier: { 0: 1 },
      topSources: 'src-a:1',
      topCountries: 'RU:1',
    });
    expect(report.ms).toBeGreaterThanOrEqual(0);
    expect(report).toHaveProperty('tempBytes');
  });
});
