import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { runHeavyReadJob } from '../maintenance/heavyReads/heavyReadJobs';
import { VACANCY_CATALOG_ENTRIES_TABLE, VACANCY_CLUSTERS_TABLE } from '../data/sqliteSchema';
import { SqliteVacancyPoolStore } from '../vacancies/sqliteVacancyPoolStore';
import { CATALOG_LISTINGS_TABLE } from '../vacancies/catalogTotalsTable';
import { recordListingHistory } from './catalogListingHistory';
import { readCatalogSitemaps, writeCatalogSitemaps } from './catalogSitemapJob';
import { sitemapFailure } from './catalogSitemapSchedule';

const NOW = new Date('2026-11-24T12:00:00.000Z');
const dirs: string[] = [];

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function catalogFile(cards: number): DatabaseSync {
  const dir = mkdtempSync(join(tmpdir(), 'oq-sitemaps-'));
  dirs.push(dir);
  const path = join(dir, 'db.sqlite');
  new SqliteVacancyPoolStore({ databasePath: path });
  const database = new DatabaseSync(path);
  database.exec('PRAGMA journal_mode = WAL;');
  database.exec(VACANCY_CATALOG_ENTRIES_TABLE);
  database.exec(VACANCY_CLUSTERS_TABLE);
  const cluster = database.prepare(
    `INSERT INTO vacancy_clusters (id, fingerprint, title, company, cluster_json, items_count, updated_at)
     VALUES (?, ?, 't', 'c', ?, 1, 0)`,
  );
  const insert = database.prepare(
    `INSERT INTO catalog_entries (
       cluster_id, entry_key, path, title, company, location, is_remote, salary_label, summary,
       skills_json, source_url, source_name, published_at, last_seen_at, source_count, status,
       place_slug, place_label, role_slug, role_label, published_ms, last_seen_ms
     ) VALUES (?, ?, ?, 'Frontend Developer', 'Acme', 'Berlin, Germany', 0, NULL, ?, '[]', 'https://x', NULL,
       ?, ?, 1, 'active', 'berlin', 'Berlin', 'frontend-developer', 'Frontend Developer', ?, ?)`,
  );
  for (let i = 0; i < cards; i += 1) {
    const key = `a${i}`;
    const path = `/vacancies/job/frontend-developer-at-acme-${key}`;
    const at = NOW.toISOString();
    cluster.run(`c-${i}`, key, JSON.stringify({ sources: [{ sourceId: `src-${i}` }] }));
    insert.run(`c-${i}`, key, path, 'Build the product. '.repeat(10), at, at, +NOW, +NOW);
  }
  return database;
}

const xmlFile = (name: string) => ({ name, xml: `<${name}/>`, urlCount: 1 });
const signature = (database: DatabaseSync) =>
  (
    database.prepare('SELECT signature FROM catalog_sitemaps_build').get() as {
      signature: string;
    }
  ).signature;

describe('прод 24.11: карты сайта собирает поток со своим соединением-писателем', () => {
  // С 13.11 (#659) расчёт шёл на соединении readOnly и падал на записи истории списков.
  it('файлы, история списков и архив записаны; наружу — сводка и адреса строками', async () => {
    const database = catalogFile(60);
    const summary = await runHeavyReadJob(database.location() ?? '', 'sitemapsWrite', {
      nowMs: +NOW,
    });
    // 07.12: карточки вакансий не в sitemap (уходят через Indexing API), но в сводке остаются.
    expect(readCatalogSitemaps(database)?.map((file) => file.name)).not.toContain('jobs-1.xml');
    expect(summary.files.map((file) => file.name)).toContain('jobs-1.xml');
    const count = (table: string) =>
      (database.prepare(`SELECT count(*) AS n FROM ${table}`).get() as { n: number }).n;
    expect(count('catalog_listing_history')).toBeGreaterThan(0);
    expect(count('catalog_sitemaps_build')).toBe(1);
    expect(summary.archive).toMatchObject({ copied: 60 });
    expect(count('catalog_archive_cards')).toBe(60);
    expect(summary.files.some((file) => 'xml' in file || 'urls' in file)).toBe(false);
    expect(summary.urlsJson.flatMap((json) => JSON.parse(json) as unknown[])).toHaveLength(
      summary.files.reduce((sum, file) => sum + file.urlCount, 0),
    );
    database.close();
  });

  it('OPENQAREER_SITEMAP_CARDS=off: отбор не идёт, архив не тронут, списки записаны', async () => {
    vi.stubEnv('OPENQAREER_SITEMAP_CARDS', 'off');
    const database = catalogFile(60);
    const summary = await runHeavyReadJob(database.location() ?? '', 'sitemapsWrite', {
      nowMs: +NOW,
    });
    vi.unstubAllEnvs();
    expect(summary.cardsHeld).toBe(true);
    expect(summary.cardSelection).toBeUndefined();
    expect(summary.archive).toBeNull();
    expect(summary.files.map((file) => file.name)).not.toContain('jobs-1.xml');
    expect(readCatalogSitemaps(database)?.length).toBeGreaterThan(0);
    database.close();
  });

  it('набор меняется целиком: лишний файл уходит, подпись новая', () => {
    const database = catalogFile(0);
    writeCatalogSitemaps(database, [xmlFile('a'), xmlFile('b')], NOW);
    const before = signature(database);
    writeCatalogSitemaps(database, [xmlFile('b'), xmlFile('c')], new Date(+NOW + 1));
    expect(signature(database)).not.toBe(before);
    expect(readCatalogSitemaps(database)?.map((row) => row.name)).toEqual(['b', 'c']);
    database.close();
  });

  it('B1000: обрыв посередине записи оставляет прежний набор и подпись', () => {
    const database = catalogFile(0);
    writeCatalogSitemaps(database, [xmlFile('a'), xmlFile('b')], NOW);
    const before = { files: readCatalogSitemaps(database), signature: signature(database) };
    database.exec(`CREATE TRIGGER cut BEFORE INSERT ON catalog_sitemaps WHEN NEW.name = 'c'
      BEGIN SELECT RAISE(ABORT, 'cut'); END`);
    const next = [{ ...xmlFile('a'), xml: '<new/>' }, xmlFile('c')];
    expect(() => writeCatalogSitemaps(database, next, new Date(+NOW + 1))).toThrow('cut');
    const seen = new DatabaseSync(database.location() ?? '');
    expect({ files: readCatalogSitemaps(seen), signature: signature(seen) }).toEqual(before);
    seen.close();
    database.close();
  });

  it('B1000: число списков не сошлось — карта, история и отметка прежние', async () => {
    const database = catalogFile(60);
    const build = (at: number) =>
      runHeavyReadJob(database.location() ?? '', 'sitemapsWrite', { nowMs: at });
    const first = await build(+NOW);
    expect(first.listingsReport).toMatchObject({
      check: { built: 2, against: 'none' },
      windows: { slow: 0, longest: { table: 'catalog_entries' } },
      writeMs: expect.any(Number),
    });
    expect((await build(+NOW + 1)).listingsReport?.check).toEqual({
      ...{ built: 2, against: 'previous', expected: 2 },
    });
    const state = () => ({
      files: readCatalogSitemaps(database),
      signature: signature(database),
      history: database.prepare('SELECT * FROM catalog_listing_history').all(),
      steps: database.prepare('SELECT * FROM catalog_sitemap_steps').all(),
    });
    const before = state();
    const lists = Array.from({ length: 50 }, (_, i) => ({ place: `p${i}`, count: 10 }));
    database.exec(CATALOG_LISTINGS_TABLE);
    database
      .prepare('INSERT OR REPLACE INTO catalog_listings VALUES (1, ?, ?)')
      .run(JSON.stringify(lists), NOW.toISOString());
    await expect(build(+NOW + 2)).rejects.toThrow(/2 listings, catalog has 50/u);
    expect(state()).toEqual(before);
    database.close();
  });

  it('история списков пишется порциями', () => {
    const database = new DatabaseSync(':memory:');
    const pause = vi.fn();
    const counts = Array.from({ length: 2_500 }, (_, i) => ({ place: `p${i}`, count: 50 }));
    recordListingHistory(database, counts, NOW, pause);
    expect(pause).toHaveBeenCalledTimes(2);
  });
});

describe('журнал называет причину сбоя', () => {
  it('имя, сообщение и код; токены вырезаны', () => {
    const error = Object.assign(
      new Error(`attempt to write a readonly database ${'x'.repeat(40)}`),
      { code: 'ERR_SQLITE_ERROR' },
    );
    expect(sitemapFailure(error)).toEqual({
      errorName: 'Error',
      errorCode: 'ERR_SQLITE_ERROR',
      reason: 'attempt to write a readonly database [redacted]',
    });
  });
});
