import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { CATALOG_RU_SUMMARY_VERSION } from './catalogRuSummary';
import { CatalogRuSummaryStore } from './catalogRuSummaryStore';
import { CLOSED_CARDS_TABLES } from '../data/closedCardsSchema';
import { VACANCY_CATALOG_ENTRIES_TABLE, VACANCY_CLUSTERS_TABLE } from '../data/sqliteSchema';
import { INDEXED_PLACE_MIN, INDEXED_PLACE_ROLE_MIN } from './catalogIndexing';
import { readListingHistory } from './catalogListingHistory';
import { MIN_LISTING_SIZE } from '../vacancies/vacancyCatalogFacets';
import {
  SITEMAP_CARD_PORTION_DEFAULT,
  computeCatalogSitemaps,
  computeSitemapListings,
  readCatalogSitemaps,
  sitemapCardPortion,
  writeCatalogSitemaps,
} from './catalogSitemapJob';
import type { ListingRow } from './sitemapListingCounts';
import {
  SITEMAP_FILE_URL_LIMIT,
  buildSitemapFiles,
  renderSitemapIndex,
  renderUrlset,
} from './sitemapXml';

const NOW = new Date('2026-10-20T12:00:00.000Z');
const DAY = 86_400_000;

function iso(daysAgo: number): string {
  return new Date(NOW.getTime() - daysAgo * DAY).toISOString();
}

interface Row {
  id: string;
  title?: string;
  company?: string;
  salary?: string | null;
  role?: string | null;
  place?: string | null;
  status?: 'active' | 'archived';
  posted?: number;
  seen?: number;
  summary?: string;
  location?: string;
}

const JOB_TEXT = 'Build and run the hiring product. '.repeat(4);

function database(rows: readonly Row[]): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(VACANCY_CATALOG_ENTRIES_TABLE);
  db.exec(CLOSED_CARDS_TABLES);
  db.exec(VACANCY_CLUSTERS_TABLE);
  db.exec('CREATE TABLE vacancy_pool (id TEXT PRIMARY KEY, payload TEXT NOT NULL)');
  db.exec('CREATE TABLE vacancy_pool_text (id TEXT PRIMARY KEY, pack BLOB)');
  const pool = db.prepare('INSERT INTO vacancy_pool (id, payload) VALUES (?, ?)');
  // B976: без склейки источники неизвестны, и карточка в набор не идёт.
  const cluster = db.prepare(
    `INSERT INTO vacancy_clusters (id, fingerprint, title, company, cluster_json, items_count, updated_at)
     VALUES (?, ?, 't', 'c', ?, 1, 0)`,
  );
  const insert = db.prepare(
    `INSERT INTO catalog_entries (
       cluster_id, entry_key, path, title, company, location, is_remote, salary_label, summary,
       skills_json, source_url, source_name, published_at, last_seen_at, source_count, status,
       place_slug, place_label, role_slug, role_label, published_ms, last_seen_ms
     ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, '[]', 'https://x', NULL, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const row of rows) {
    const posted = iso(row.posted ?? 1);
    const seen = iso(row.seen ?? 0);
    const role = row.role === undefined ? 'frontend-developer' : row.role;
    const place = row.place === undefined ? 'berlin' : row.place;
    cluster.run(
      `cluster-${row.id}`,
      row.id,
      JSON.stringify({ sources: [{ sourceId: `src-${row.id}` }] }),
    );
    pool.run(row.id, JSON.stringify({ fullDescription: JOB_TEXT }));
    insert.run(
      `cluster-${row.id}`,
      row.id,
      `/vacancies/job/frontend-developer-at-acme-${row.id}`,
      row.title ?? 'Frontend Developer',
      row.company ?? 'Acme',
      row.location ?? 'Berlin, Germany',
      row.salary === undefined ? '5 000 USD' : row.salary,
      row.summary ?? JOB_TEXT,
      posted,
      seen,
      row.status ?? 'active',
      place,
      place ? 'Berlin' : null,
      role,
      role ? 'Frontend Developer' : null,
      Date.parse(posted),
      Date.parse(seen),
    );
  }
  return db;
}

/** Enough Berlin rows to pass the indexed-place threshold (`INDEXED_PLACE_MIN`). */
function berlinRows(prefix: string, posted = 6): Row[] {
  return Array.from({ length: INDEXED_PLACE_MIN }, (_, index) => ({
    id: `${prefix}${index}`,
    posted,
  }));
}

function locs(xml: string): string[] {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/gu)].map((match) => match[1] ?? '');
}

/** Parses the renderer's deliberately small XML vocabulary and checks well-formed nesting. */
function parseSitemapXml(xml: string): string {
  const tokens = xml.match(/<\?xml[^?]*\?>|<\/?[A-Za-z][^>]*>|[^<]+/gu) ?? [];
  expect(tokens.join('')).toBe(xml);
  const stack: string[] = [];
  let root = '';
  for (const token of tokens) {
    if (token.startsWith('<?xml')) continue;
    if (!token.startsWith('<')) continue;
    const closing = /^<\/([A-Za-z][\w]*)>$/u.exec(token);
    if (closing) {
      expect(stack.pop()).toBe(closing[1]);
      continue;
    }
    const opening = /^<([A-Za-z][\w]*)(?:\s[^>]*)?>$/u.exec(token);
    expect(opening).toBeTruthy();
    if (!opening) continue;
    if (!root) root = opening[1] ?? '';
    if (!token.endsWith('/>')) stack.push(opening[1] ?? '');
  }
  expect(stack).toEqual([]);
  return root;
}

it('B996: карточка, заведённая из-за закрытия другой, в карту сайта не идёт', async () => {
  const db = database([{ id: 'moved' }, { id: 'plain' }]);
  db.prepare("INSERT INTO closed_card_new VALUES ('cluster-moved', 1)").run();
  const pages = (await computeCatalogSitemaps(db, NOW))
    .flatMap((file) => locs(file.xml))
    .filter((url) => url.includes('/vacancies/job/'));
  expect(pages).toHaveLength(1);
  expect(pages[0]).toContain('-plain');
});

describe('source restrictions in the jobs sitemap', () => {
  it('leaves restricted cards and cards with unknown sources out of the file (B976)', async () => {
    const db = database([{ id: 'hima' }, { id: 'free' }, { id: 'unknown' }]);
    const setSources = db.prepare('UPDATE vacancy_clusters SET cluster_json = ? WHERE id = ?');
    setSources.run(
      JSON.stringify({ sources: [{ sourceId: 'src-himalayas-api' }] }),
      'cluster-hima',
    );
    db.prepare('DELETE FROM vacancy_clusters WHERE id = ?').run('cluster-unknown');

    const jobs = (await computeCatalogSitemaps(db, NOW)).find(
      (file) => file.name === 'jobs-1.xml',
    )!;

    expect(locs(jobs.xml).map((loc) => loc.split('-').pop())).toEqual(['free']);
    db.close();
  });
});

describe('computeCatalogSitemaps', async () => {
  it('splits the sitemap into static, listings and job files', async () => {
    const files = await computeCatalogSitemaps(database(berlinRows('a')), NOW);
    expect(files.map((file) => file.name)).toEqual([
      'static-1.xml',
      'languages-1.xml',
      'listings-1.xml',
      'jobs-1.xml',
    ]);
  });

  it('keeps only fresh, salaried, named, English-role cards in the job files', async () => {
    const files = await computeCatalogSitemaps(
      database([
        { id: 'good' },
        { id: 'nosalary', salary: null },
        { id: 'nocompany', company: ' ' },
        { id: 'norole', role: null },
        { id: 'stale', seen: 20 },
        { id: 'zero', salary: '0 $' },
        { id: 'gone', status: 'archived' },
        { id: 'notext', summary: '' },
        { id: 'titleonly', summary: 'Бухгалтер' },
      ]),
      NOW,
    );
    const jobs = files.find((file) => file.name === 'jobs-1.xml')!;
    // 11.11: salary is no longer a condition; the text is.
    expect(locs(jobs.xml).sort()).toEqual([
      'https://openqareer.com/vacancies/job/frontend-developer-at-acme-good',
      'https://openqareer.com/vacancies/job/frontend-developer-at-acme-nosalary',
      'https://openqareer.com/vacancies/job/frontend-developer-at-acme-zero',
    ]);
    expect(jobs.urlCount).toBe(3);
  });

  it('lists a card without a snippet once it has a Russian summary of the current version (03.11)', async () => {
    const db = database([
      { id: 'hh', summary: '' },
      { id: 'hhold', summary: '' },
    ]);
    const store = new CatalogRuSummaryStore(db);
    store.ensureTable();
    const summary = { text: 'Первое. Второе.', facts: {} };
    store.saveReady('cluster-hh', 'hash', CATALOG_RU_SUMMARY_VERSION, summary, 'm', NOW.getTime());
    store.saveReady(
      'cluster-hhold',
      'hash',
      CATALOG_RU_SUMMARY_VERSION - 1,
      summary,
      'm',
      NOW.getTime(),
    );
    const jobs = (await computeCatalogSitemaps(db, NOW)).find(
      (file) => file.name === 'jobs-1.xml',
    )!;
    expect(locs(jobs.xml)).toEqual([
      'https://openqareer.com/vacancies/job/frontend-developer-at-acme-hh',
    ]);
  });

  it('keeps a live card listed past its first week (03.11)', async () => {
    const files = await computeCatalogSitemaps(database([{ id: 'old', posted: 30, seen: 1 }]), NOW);
    const jobs = files.find((file) => file.name === 'jobs-1.xml')!;
    expect(locs(jobs.xml)).toEqual([
      'https://openqareer.com/vacancies/job/frontend-developer-at-acme-old',
    ]);
  });

  it('lists a listing only while it meets its threshold (11.11, no thin lists)', async () => {
    const db = database([
      ...Array.from({ length: INDEXED_PLACE_ROLE_MIN }, (_, index) => ({
        id: `m${index}`,
        place: 'minsk',
        role: 'business-analyst',
      })),
    ]);
    const role = 'https://openqareer.com/vacancies/minsk/business-analyst';
    const listed = async (now: Date) =>
      (await computeCatalogSitemaps(db, now)).flatMap((file) =>
        file.name.startsWith('listings') ? locs(file.xml) : [],
      );
    expect(await listed(NOW)).toContain(role);
    db.exec("DELETE FROM catalog_entries WHERE entry_key = 'm0'");
    expect(await listed(new Date(NOW.getTime() + DAY))).not.toContain(role);
  });

  it('lists a card only if it was seen within 3 days, so it outlives the crawl (11.11)', async () => {
    const files = await computeCatalogSitemaps(
      database([
        { id: 'fresh', seen: 2 },
        { id: 'fading', seen: 4 },
      ]),
      NOW,
    );
    const jobs = files.find((file) => file.name === 'jobs-1.xml')!;
    expect(locs(jobs.xml)).toEqual([
      'https://openqareer.com/vacancies/job/frontend-developer-at-acme-fresh',
    ]);
  });

  it('remembers published listings and when they last qualified', async () => {
    const db = database([
      ...berlinRows('h'),
      { id: 'p1', place: 'paris', role: null },
      { id: 'p2', place: 'paris', role: null },
      { id: 'p3', place: 'paris', role: null },
      { id: 'one', place: 'oslo', role: null },
    ]);
    await computeCatalogSitemaps(db, NOW);
    const history = await readListingHistory(db);
    expect(history.get('berlin/')).toEqual({
      firstQualifiedAt: NOW.toISOString(),
      lastQualifiedAt: NOW.toISOString(),
    });
    expect(history.get('paris/')).toEqual({});
    // Never published (below MIN_LISTING_SIZE): its path never existed for crawlers.
    expect(history.has('oslo/')).toBe(false);
  });

  it('reads only published listings: 1.6 of 1.65 million were smaller and took 1.2 GB (B957)', () => {
    const rows = [1, 2, MIN_LISTING_SIZE].flatMap((size) =>
      Array.from({ length: size }, (_, index) => ({
        id: `t${size}x${index}`,
        place: `town-${size}`,
      })),
    );
    let counts: readonly ListingRow[] = [];
    const db = database(rows);

    computeSitemapListings(db, NOW, db, undefined, (read) => (counts = read));

    expect(counts.map(({ place, role, count }) => ({ place, role, count }))).toEqual([
      { place: 'town-3', role: undefined, count: MIN_LISTING_SIZE },
      { place: 'town-3', role: 'frontend-developer', count: MIN_LISTING_SIZE },
    ]);
  });

  it('gives each listing the date of its freshest vacancy', async () => {
    const files = await computeCatalogSitemaps(
      database([
        { id: 'b1', posted: 5 },
        { id: 'b2', posted: 2 },
        { id: 'b3', posted: 9, salary: null },
        ...berlinRows('bb'),
        { id: 'one', place: 'paris' },
      ]),
      NOW,
    );
    const listings = files.find((file) => file.name === 'listings-1.xml')!;
    expect(listings.xml).toContain(
      `<url><loc>https://openqareer.com/vacancies/berlin</loc><lastmod>${iso(2).slice(0, 10)}</lastmod></url>`,
    );
    expect(listings.xml).toContain(
      '<loc>https://openqareer.com/vacancies/berlin/frontend-developer</loc>',
    );
    // A one-vacancy place is below the indexing threshold, as on the page itself.
    expect(listings.xml).not.toContain('/vacancies/paris');
    expect(listings.lastmod).toBe(iso(2).slice(0, 10));
  });

  it('never dates a listing or a card by a posting from the future (B895)', async () => {
    const files = await computeCatalogSitemaps(
      database([
        { id: 'real', posted: 2 },
        { id: 'early', posted: -14 },
        ...berlinRows('bb'),
        ...berlinRows('cc').map((row) => ({ ...row, place: 'oslo', posted: -14 })),
      ]),
      NOW,
    );
    const byName = new Map(files.map((item) => [item.name, item]));
    const listings = byName.get('listings-1.xml')!;
    expect(listings.xml).toContain(
      `<loc>https://openqareer.com/vacancies/berlin</loc><lastmod>${iso(2).slice(0, 10)}</lastmod>`,
    );
    // Only future postings: no honest date, so none is printed.
    expect(listings.xml).toContain('<loc>https://openqareer.com/vacancies/oslo</loc></url>');
    expect(byName.get('static-1.xml')!.xml).toContain(
      `<loc>https://openqareer.com/vacancies</loc><lastmod>${iso(2).slice(0, 10)}</lastmod>`,
    );
    const jobs = byName.get('jobs-1.xml')!;
    expect(jobs.xml).toMatch(/at-acme-early<\/loc><\/url>/u);
    // IndexNow and the Indexing API read the same `urls`, not the XML.
    const today = NOW.toISOString().slice(0, 10);
    const dates = [...listings.urls!, ...jobs.urls!].map((url) => url.lastmod ?? '');
    expect(dates.filter((date) => date > today)).toEqual([]);
  });

  it('never lists withdrawn vacancies or deep catalog pages', async () => {
    const files = await computeCatalogSitemaps(database([{ id: 'gone', status: 'archived' }]), NOW);
    const all = files.flatMap((file) => locs(file.xml));
    expect(all.some((loc) => loc.includes('gone'))).toBe(false);
    expect(all.some((loc) => loc.includes('/page/'))).toBe(false);
    // No job file when nothing qualifies: an empty urlset is not a valid child.
    expect(files.map((file) => file.name)).not.toContain('jobs-1.xml');
  });
});

describe('buildSitemapFiles', async () => {
  it('lists the landing, help pages, legal documents and the catalog root in the static file', () => {
    const [staticFile] = buildSitemapFiles({ listings: [], jobs: [] });
    const urls = locs(staticFile!.xml);
    expect(urls).toContain('https://openqareer.com/');
    expect(urls).toContain('https://openqareer.com/faq');
    expect(urls).toContain('https://openqareer.com/support');
    expect(urls).toContain('https://openqareer.com/tariffs');
    expect(urls).toContain('https://openqareer.com/legal/privacy');
    expect(urls).toContain('https://openqareer.com/vacancies');
    // country-fit redirects (301) to the calculator and is not listed.
    expect(urls).not.toContain('https://openqareer.com/tools/country-fit');
    expect(urls).toContain('https://openqareer.com/tools/resume');
    // B574: the calculator and the relocation list answer 200 and belong in the map.
    expect(urls).toContain('https://openqareer.com/tools/salary-calculator');
    expect(urls).toContain('https://openqareer.com/vacancies/relocation');
    expect(urls).toContain('https://openqareer.com/tools/relocation');
    // B568: the interview hub and six reviewed professions.
    expect(urls).toContain('https://openqareer.com/tools/interview-questions');
    expect(urls).toContain('https://openqareer.com/tools/interview-questions/accountant');
    // B616: the guides hub and three guides.
    expect(urls).toContain('https://openqareer.com/guides/cant-find-a-job');
    // B617: the blog hub and its posts (41 after the 30 posts of 2026-12-07).
    expect(urls).toContain('https://openqareer.com/blog/probation-period');
    expect(urls).toContain('https://openqareer.com/blog/reason-for-leaving-a-job');
    // Every published address has its own entry once; the exact count is not pinned,
    // so adding a page does not break this test.
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).toContain('https://openqareer.com/about');
    expect(urls).toContain('https://openqareer.com/authors/alexey-denisov');
    expect(urls).toContain('https://openqareer.com/blog/hh-ru-job-search');
  });

  it('splits 0, 1, 10,000, 10,001 and 25,000 URLs without truncation', () => {
    for (const count of [0, 1, 10_000, 10_001, 25_000]) {
      const jobs = Array.from({ length: count }, (_, index) => ({
        path: `/vacancies/job/frontend-developer-${index}`,
        lastmod: index < SITEMAP_FILE_URL_LIMIT ? '2026-10-19' : '2026-10-20',
      }));
      const files = buildSitemapFiles({ listings: [], jobs });
      const jobFiles = files.filter((file) => file.name.startsWith('jobs-'));
      expect(jobFiles.reduce((sum, file) => sum + file.urlCount, 0)).toBe(count);
      expect(jobFiles.every((file) => file.urlCount <= 10_000)).toBe(true);
      expect(jobFiles.map((file) => file.urlCount)).toEqual(
        count === 0
          ? []
          : Array.from({ length: Math.ceil(count / 10_000) }, (_, index) =>
              Math.min(10_000, count - index * 10_000),
            ),
      );
      expect(jobFiles.map((file) => file.name)).toEqual(
        jobFiles.map((_, index) => `jobs-${index + 1}.xml`),
      );
    }
    expect(SITEMAP_FILE_URL_LIMIT).toBe(10_000);
  });

  it('chunks every listing and gives each child its maximum URL lastmod', () => {
    const listings = Array.from({ length: 10_001 }, (_, index) => ({
      path: `/vacancies/place-${index}`,
      lastmod: index === 0 ? '2026-10-20' : '2026-10-19',
    }));
    const files = buildSitemapFiles({ listings, jobs: [] });
    const listingFiles = files.filter((file) => file.name.startsWith('listings-'));
    expect(listingFiles.map((file) => [file.name, file.urlCount, file.lastmod])).toEqual([
      ['listings-1.xml', 10_000, '2026-10-20'],
      ['listings-2.xml', 1, '2026-10-19'],
    ]);
  });

  it('parses the sitemap index and every child as well-formed namespaced XML', () => {
    const files = buildSitemapFiles({
      listings: [{ path: '/vacancies/berlin', lastmod: '2026-10-19' }],
      jobs: [{ path: '/vacancies/job/role', lastmod: '2026-10-20' }],
    });
    const index = renderSitemapIndex(files);
    expect(parseSitemapXml(index)).toBe('sitemapindex');
    expect(index).toContain('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');
    for (const file of files) {
      expect(parseSitemapXml(file.xml)).toBe('urlset');
      expect(file.urlCount).toBeLessThanOrEqual(10_000);
    }
  });
});

describe('sitemap XML', () => {
  it('renders a urlset and an index that point at absolute URLs', () => {
    const urlset = renderUrlset([{ path: '/faq', lastmod: '2026-10-01' }]);
    expect(urlset.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(urlset).toContain(
      '<url><loc>https://openqareer.com/faq</loc><lastmod>2026-10-01</lastmod></url>',
    );
    const index = renderSitemapIndex([
      { name: 'static-1.xml', lastmod: '2026-10-01' },
      { name: 'jobs-1.xml' },
    ]);
    expect(index).toContain('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(index).toContain(
      '<sitemap><loc>https://openqareer.com/sitemaps/static-1.xml</loc><lastmod>2026-10-01</lastmod></sitemap>',
    );
    expect(index).toContain(
      '<sitemap><loc>https://openqareer.com/sitemaps/jobs-1.xml</loc></sitemap>',
    );
  });

  it('escapes XML-special characters in addresses', async () => {
    expect(renderUrlset([{ path: '/a?b=1&c=2' }])).toContain('/a?b=1&amp;c=2');
  });
});

describe('portion of cards in the jobs sitemap (02.12)', () => {
  const jobPaths = async (db: DatabaseSync, portion?: number): Promise<string[]> => {
    const files = await computeCatalogSitemaps(db, NOW, db, () => undefined, portion);
    return files.filter((file) => file.name.startsWith('jobs-')).flatMap((file) => locs(file.xml));
  };
  const idOf = (loc: string): string => loc.split('-').pop() ?? '';

  it('lists only the freshest cards up to the portion, the rest stay out of the file', async () => {
    const db = database([
      { id: 'a', posted: 5, location: 'Paris, France' },
      { id: 'b', posted: 1, location: 'Berlin, Germany' },
      { id: 'c', posted: 3, location: 'Madrid, Spain' },
      { id: 'd', posted: 2, location: 'Rome, Italy' },
    ]);
    expect((await jobPaths(db, 2)).map(idOf)).toEqual(['b', 'd']);
    expect((await jobPaths(db, 10)).map(idOf)).toEqual(['b', 'd', 'c', 'a']);
    db.close();
  });

  it('puts a card with a Russian summary ahead of a fresher one without', async () => {
    const db = database([
      { id: 'fresh', posted: 1 },
      { id: 'ru', posted: 9, summary: '' },
    ]);
    const store = new CatalogRuSummaryStore(db);
    store.ensureTable();
    store.saveReady(
      'cluster-ru',
      'hash',
      CATALOG_RU_SUMMARY_VERSION,
      { text: 'Первое. Второе.', facts: {} },
      'm',
      NOW.getTime(),
    );
    expect((await jobPaths(db, 1)).map(idOf)).toEqual(['ru']);
    db.close();
  });

  it('keeps a portion of zero as an empty jobs list, not as no limit', async () => {
    const db = database([{ id: 'a' }]);
    expect(await jobPaths(db, 0)).toEqual([]);
    db.close();
  });

  it('reads the portion from the environment, falling back on garbage', () => {
    expect(sitemapCardPortion(undefined)).toBe(SITEMAP_CARD_PORTION_DEFAULT);
    expect(sitemapCardPortion('1500')).toBe(1500);
    expect(sitemapCardPortion('0')).toBe(0);
    for (const bad of ['', '-1', '1.5', 'many']) {
      expect(sitemapCardPortion(bad)).toBe(SITEMAP_CARD_PORTION_DEFAULT);
    }
  });
});

describe('address policy', () => {
  it('lists only addresses that pass the owner address rule', async () => {
    const { publicPathViolation } = await import('../../shared/seoSlugPolicy');
    const files = await computeCatalogSitemaps(
      database([{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }]),
      NOW,
    );
    for (const loc of files.flatMap((file) => locs(file.xml))) {
      expect(publicPathViolation(new URL(loc).pathname), loc).toBeNull();
    }
  });
});

describe('catalog_sitemaps storage', async () => {
  it('replaces the stored files as a whole and reads them back', async () => {
    const db = database(berlinRows('a'));
    expect(readCatalogSitemaps(db)).toBeNull();
    writeCatalogSitemaps(db, await computeCatalogSitemaps(db, NOW), NOW);
    expect(readCatalogSitemaps(db)?.map((file) => file.name)).toEqual([
      'static-1.xml',
      'languages-1.xml',
      'listings-1.xml',
      'jobs-1.xml',
    ]);
    writeCatalogSitemaps(db, buildSitemapFiles({ listings: [], jobs: [] }), NOW);
    expect(readCatalogSitemaps(db)?.map((file) => file.name)).toEqual([
      'static-1.xml',
      'languages-1.xml',
    ]);
  });
});
