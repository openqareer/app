import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import {
  MIGRATION_23,
  VACANCY_CATALOG_ENTRIES_TABLE,
  VACANCY_POOL_INDEX_TABLE,
} from '../data/sqliteSchema';
import { VACANCY_POOL_GONE_TABLE } from '../vacancies/expiredPurgeSchema';
import { VACANCY_POOL_TEXT_TABLE } from '../vacancies/poolText';
import { PRIVATE_EMPLOYER } from '../../shared/privateEmployer';
import { prepareSitemapTables } from './catalogSitemapJob';
import { CATALOG_RU_SUMMARY_VERSION } from './catalogRuSummary';
import {
  selectSitemapCards,
  CARD_COUNTRY_SHARE,
  CARD_SOURCE_SHARE,
  type CardSelectionOptions,
} from './catalogSitemapCardSelection';
import { cardCountry, cardTier } from './catalogCardAudience';
import { hasPostingLocation } from '../vacancies/vacancyCatalogPage';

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

const idOf = (card: { path: string }) => card.path.split('/').pop()!;

async function ids(
  db: DatabaseSync,
  portion = 100,
  options: CardSelectionOptions = { pause: async () => undefined },
): Promise<string[]> {
  return (await selectSitemapCards(db, NOW, portion, options)).cards.map(idOf);
}

const many = (prefix: string, count: number, card: Partial<Card>): Card[] =>
  Array.from({ length: count }, (_, index) => ({ ...card, id: `${prefix}${index}` }));

describe('отбор карточек для поисковиков (B976)', () => {
  it('один источник занимает не больше 20 % набора', async () => {
    const db = database([
      ...many('big', 10, { sources: ['src-big'] }),
      ...many('own', 10, { location: 'Paris, France', hoursAgo: 5 }),
    ]);
    const chosen = await ids(db, 10);
    expect(chosen.filter((id) => id.startsWith('big'))).toHaveLength(2);
  });

  it('одна страна занимает не больше 25 % набора, неопределённая тоже', async () => {
    const db = database([
      ...many('sg', 10, { location: 'Singapore' }),
      ...many('nowhere', 10, { location: 'Remote - Europe', remote: true, hoursAgo: 2 }),
      ...many('fr', 10, { location: 'Paris, France', hoursAgo: 3 }),
      ...many('de', 10, { hoursAgo: 4 }),
    ]);
    const chosen = await ids(db, 20);
    for (const prefix of ['sg', 'nowhere', 'fr', 'de'])
      expect(chosen.filter((id) => id.startsWith(prefix))).toHaveLength(5);
  });

  it('когда подходящих мало, доли не ослабляются и набор короче', async () => {
    expect(await ids(database(many('sg', 10, { location: 'Singapore' })), 20)).toHaveLength(5);
  });

  it('сначала русский текст, открытая удалёнка, переезд, удалёнка вне США, потом свежесть', async () => {
    const db = database([
      { id: 'fresh', location: 'Paris, France', hoursAgo: 1 },
      { id: 'us-remote', location: 'Remote - United States', remote: true, hoursAgo: 2 },
      { id: 'br-remote', location: 'Remote - Brazil', remote: true, hoursAgo: 3 },
      { id: 'moving', summary: `${TEXT} Relocation provided.`, hoursAgo: 4 },
      { id: 'open', location: 'Remote - Europe', remote: true, hoursAgo: 5 },
      { id: 'russian', title: 'Разработчик', location: 'Москва', hoursAgo: 6 },
    ]);
    expect(await ids(db)).toEqual(['russian', 'open', 'moving', 'br-remote', 'us-remote', 'fresh']);
  });

  it('не берёт Himalayas, неизвестные источники, частного работодателя и карточки без места', async () => {
    const db = database([
      { id: 'hima', sources: ['src-himalayas-api'] },
      { id: 'pair', sources: ['src-indeed', 'src-himalayas'] },
      { id: 'none', sources: [] },
      { id: 'private', company: PRIVATE_EMPLOYER },
      { id: 'noplace', location: null },
      { id: 'anywhere', location: 'Remote', remote: true },
      { id: 'good' },
    ]);
    expect(await ids(db)).toEqual(['good']);
  });

  it('обрезанная выжимка годится только с полным текстом в пуле', async () => {
    const cut = 'x'.repeat(300);
    const db = database([
      { id: 'cut', summary: cut },
      { id: 'full', summary: cut, poolText: `${cut} and more` },
    ]);
    expect(await ids(db)).toEqual(['full']);
  });

  it('отчёт называет состав набора, ступени и время', async () => {
    const { report } = await selectSitemapCards(
      database([{ id: 'a', sources: ['src-a'], title: 'Разработчик', location: 'Москва' }]),
      NOW,
      100,
    );
    expect(report).toMatchObject({
      total: 1,
      candidates: 1,
      chunks: 1,
      byTier: { 0: 1 },
      topSources: 'src-a:1',
      topCountries: 'RU:1',
    });
    expect(report.ms).toBeGreaterThanOrEqual(0);
    expect(report.maxChunkMs).toBeGreaterThanOrEqual(0);
  });
});

/** Прежний отбор: один запрос с сортировкой в SQLite по всему каталогу. */
function referenceSelection(db: DatabaseSync, portion: number): string[] {
  db.function('ref_tier', (title, summary, location, remote) =>
    cardTier({
      title: title as string,
      summary: summary as string,
      location: location as string | null,
      isRemote: remote === 1,
    }),
  );
  const rows = db
    .prepare(
      `SELECT path, catalog_entries.title AS title, location, is_remote, cluster_json
         FROM catalog_entries JOIN vacancy_clusters c ON c.id = catalog_entries.cluster_id
        WHERE status = 'active' AND path <> ''
        ORDER BY ref_tier(catalog_entries.title, summary, location, is_remote),
                 EXISTS (SELECT 1 FROM catalog_ru_summaries s
                          WHERE s.cluster_id = catalog_entries.cluster_id) DESC,
                 published_ms DESC, catalog_entries.rowid`,
    )
    .all() as Array<Record<string, string>>;
  const taken = new Map<string, number>();
  const chosen: string[] = [];
  for (const row of rows) {
    const remote = Number(row.is_remote) === 1;
    const country = cardCountry(row.location);
    const source = `s:${JSON.parse(row.cluster_json!).sources[0].sourceId}`;
    if (!remote && country === 'unknown') continue;
    const entry = { title: row.title!, ...(row.location ? { location: row.location } : {}) };
    if (!hasPostingLocation(entry, remote)) continue;
    if ((taken.get(country) ?? 0) >= Math.floor(portion * CARD_COUNTRY_SHARE)) continue;
    if ((taken.get(source) ?? 0) >= Math.floor(portion * CARD_SOURCE_SHARE)) continue;
    taken.set(country, (taken.get(country) ?? 0) + 1);
    taken.set(source, (taken.get(source) ?? 0) + 1);
    chosen.push(idOf({ path: row.path! }));
    if (chosen.length >= portion) break;
  }
  return chosen;
}

/** Разные ступени, страны и источники, одинаковые даты и дыры в номерах строк. */
function mixedCatalog(): DatabaseSync {
  const locations = [
    'Berlin, Germany',
    'Paris, France',
    'Москва',
    'Singapore',
    'Austin, TX',
    'Distributed',
    'Remote - Europe',
    'Remote - United States',
    'Remote - Brazil',
    'Wilmington, DE',
  ];
  const cards = Array.from({ length: 400 }, (_, i): Card => ({
    id: `m${i}`,
    location: locations[(i * 7) % locations.length]!,
    remote: (i * 7) % locations.length >= 6 && (i * 7) % locations.length <= 8,
    sources: [`src-${(i * 11) % 9}`],
    title: i % 13 === 0 ? 'Разработчик' : 'Developer',
    summary: i % 17 === 0 ? `${TEXT} Relocation provided.` : TEXT,
    hoursAgo: (i * 3) % 40,
  }));
  const db = database(cards);
  db.exec('DELETE FROM catalog_entries WHERE rowid % 5 = 0 OR rowid BETWEEN 100 AND 180');
  const ready = db.prepare(
    `INSERT INTO catalog_ru_summaries (cluster_id, version, status, source_hash, checked_ms, updated_at)
     SELECT cluster_id, ?, 'ready', '', 0, '' FROM catalog_entries WHERE rowid % 6 = 0`,
  );
  ready.run(CATALOG_RU_SUMMARY_VERSION);
  return db;
}

describe('отбор порциями (B976)', () => {
  it('выбирает то же и в том же порядке, что один запрос по всему каталогу', async () => {
    const db = mixedCatalog();
    for (const portion of [20, 60, 1_000]) {
      const expected = referenceSelection(db, portion);
      expect(expected.length).toBeGreaterThan(10);
      expect(await ids(db, portion, { chunkRows: 7, pause: async () => undefined })).toEqual(
        expected,
      );
    }
  });

  it('при любом размере порции набор и порядок одни и те же', async () => {
    const db = mixedCatalog();
    const pause = async () => undefined;
    const expected = await ids(db, 60, { pause });
    expect(expected.length).toBeGreaterThan(10);
    for (const chunkRows of [1, 7, 100, 10_000])
      expect(await ids(db, 60, { chunkRows, pause })).toEqual(expected);
  });

  it('между порциями отдаёт цикл событий и сообщает о каждой', async () => {
    const chunks: number[] = [];
    let turns = 0;
    const timer = setInterval(() => (turns += 1), 0);
    await ids(mixedCatalog(), 100, { chunkRows: 100, onChunk: (chunk) => chunks.push(chunk.rows) });
    clearInterval(timer);
    expect(chunks.length).toBeGreaterThan(2);
    expect(Math.max(...chunks)).toBeLessThanOrEqual(100);
    expect(turns).toBeGreaterThan(0);
  });

  it('карточку, изменившуюся после обхода, не берёт', async () => {
    const db = database([{ id: 'a' }, { id: 'b', location: 'Paris, France' }]);
    const pause = async () => {
      db.exec("UPDATE catalog_entries SET status = 'archived' WHERE entry_key = 'a'");
    };
    expect(await ids(db, 100, { chunkRows: 1, pause })).toEqual(['b']);
  });

  it('офисную карточку без страны не берёт, удалённую берёт', async () => {
    const db = database([
      { id: 'office', location: 'Distributed' },
      { id: 'remote', location: 'Remote - Europe', remote: true },
    ]);
    expect(await ids(db)).toEqual(['remote']);
  });
});

describe('отбор карточек: карточка без открытых записей (B941)', () => {
  it('не попадает в набор и не занимает долю', async () => {
    const db = database([{ id: 'closed' }, { id: 'open', hoursAgo: 2 }]);
    db.exec(VACANCY_POOL_INDEX_TABLE);
    db.exec(VACANCY_POOL_GONE_TABLE);
    db.prepare("INSERT INTO vacancy_pool_gone (id, expired_at, record) VALUES (?, ?, '{}')").run(
      'closed',
      NOW.toISOString(),
    );

    expect(await ids(db, 10)).toEqual(['open']);
  });
});
