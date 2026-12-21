import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../server/app';
import type { SessionAuth } from '../server/auth/authService';
import { SqliteCandidateStore } from '../server/data/sqliteCandidateStore';
import { SALARY_MARKET_TABLE_SQL } from '../server/salaryMarket/salaryMarketSnapshot';
import { salaryMarketSitemapUrls } from '../server/seo/salaryMarketSitemap';
import { staticSitemapUrls } from '../server/seo/sitemapXml';
import type { SalaryMarketSnapshot } from '../shared/salaryMarketSnapshot';
import salaryIndex from './fixtures/salary-index.json';
import { prerenderShells } from './prerender-career-shell';

/**
 * B904: Google reads a page it can reach by a link. The test serves the built documents with the
 * salary index of 21.12 and walks every link of the main pages: each sitemap page has at least one
 * plain link, and no link leads to an error or a redirect.
 *
 * Out of reach here: vacancy lists, cards and market reports come from the live catalog,
 * installers redirect to the current release on purpose.
 */
const UPDATED_AT = '2026-12-19T00:30:01.786Z';
const LIVE_DATA = /^\/(?:vacancies\/|downloads\/|assets\/|reports(?:\/|$))/u;

type IndexRow = readonly [string, string, string, number, boolean];

function snapshotOf([role, roleLabel, roleId, sampleSize]: IndexRow): SalaryMarketSnapshot {
  return {
    role,
    roleLabel,
    profession: { kind: 'b267', roleId, matchedAlias: role },
    updatedAt: UPDATED_AT,
    sampleSize,
    windowDays: 90,
    source: 'deduplicated_public_catalog',
    skills: [],
    grades: 'unavailable',
    quarterlyTrend: 'unavailable',
    salary: {
      status: 'unavailable',
      reason: 'missing_explicit_salary_period',
      excluded: {
        missingPeriod: sampleSize,
        missingCurrency: 0,
        openRange: 0,
        invalidRange: 0,
        belowMinimumSample: 0,
      },
    },
  } as SalaryMarketSnapshot;
}

function seedSalaries(databasePath: string): readonly string[] {
  const database = new DatabaseSync(databasePath);
  try {
    database.exec(SALARY_MARKET_TABLE_SQL);
    const rows = salaryIndex as unknown as readonly IndexRow[];
    const insert = database.prepare('INSERT INTO salary_market_snapshots VALUES (?, ?)');
    for (const row of rows) insert.run(row[0], JSON.stringify(snapshotOf(row)));
    const index = rows.map(([role, roleLabel, roleId, sampleSize, indexable]) => ({
      role,
      roleLabel,
      profession: { kind: 'b267', roleId },
      sampleSize,
      updatedAt: UPDATED_AT,
      indexable,
    }));
    database.prepare('INSERT INTO salary_market_index VALUES (1, ?)').run(JSON.stringify(index));
    return salaryMarketSitemapUrls(database).map((url) => url.path);
  } finally {
    database.close();
  }
}

/** Addresses of `<a>` on this site, without the fragment; a query is another view of the page. */
function linksOf(html: string): readonly string[] {
  const hrefs = [...html.matchAll(/<a\b[^>]*?\shref="([^"]+)"/gu)].map(
    ([, href = '']) =>
      href.replace(/&amp;/gu, '&').replace('https://openqareer.com', '').split('#')[0]!,
  );
  return [...new Set(hrefs.filter((href) => /^\/(?!\/)/u.test(href)))];
}

describe('internal links of the main pages (B904)', () => {
  const directory = mkdtempSync(join(tmpdir(), 'openqareer-links-'));
  const databasePath = join(directory, 'openqareer.sqlite');
  const sources = new Map<string, string[]>();
  const failures: string[] = [];
  let sitemap: readonly string[] = [];
  let app: FastifyInstance;
  let store: SqliteCandidateStore;

  beforeAll(async () => {
    const indexPath = join(directory, 'index.html');
    writeFileSync(
      indexPath,
      '<!doctype html><html><head><title>x</title></head><body><div id="root"></div></body></html>',
    );
    await prerenderShells(indexPath, join(directory, 'admin.html'));
    const encryptionKey = Buffer.alloc(32, 5);
    store = new SqliteCandidateStore({ databasePath, encryptionKey });
    const salaries = seedSalaries(databasePath);
    app = await buildApp({
      config: {
        host: '127.0.0.1',
        port: 3210,
        openAIKey: 'not-used-by-test',
        openRouterKey: 'not-used-by-test',
        previewToken: 'preview-token-that-is-at-least-thirty-two-characters',
        dataEncryptionKey: encryptionKey,
        databasePath,
        model: 'gpt-5.6-sol',
        staticRoot: directory,
        release: 'release-current',
        logLevel: 'fatal',
        secureCookies: false,
        allowedOrigins: ['http://localhost:3000'],
        seedAccounts: [],
      },
      coachProvider: {
        async createTurn() {
          throw new Error('not_used');
        },
      },
      candidateStore: store,
      authService: { authenticate: async () => null } as unknown as SessionAuth,
    });
    sitemap = [...staticSitemapUrls().map((url) => url.path), ...salaries];

    const main = sitemap.filter((path) => !LIVE_DATA.test(path));
    for (const path of main) {
      const page = await app.inject({ method: 'GET', url: path });
      if (page.statusCode !== 200) failures.push(`${page.statusCode} ${path} (sitemap)`);
      for (const link of linksOf(page.body))
        if (link !== path) sources.set(link, [...(sources.get(link) ?? []), path]);
    }
    for (const [link, from] of sources) {
      if (LIVE_DATA.test(link)) continue;
      const { statusCode } = await app.inject({ method: 'GET', url: link });
      if (statusCode !== 200) failures.push(`${statusCode} ${link} ← ${from[0]}`);
    }
  }, 120_000);

  afterAll(async () => {
    await app?.close();
    store?.close();
    rmSync(directory, { recursive: true, force: true });
  });

  it('reads a real set of pages', () => {
    expect(sitemap.length).toBeGreaterThan(180);
    expect(sources.size).toBeGreaterThan(180);
  });

  it('gives every sitemap page at least one plain link', () => {
    expect(sitemap.filter((path) => path !== '/' && !sources.has(path))).toEqual([]);
  });

  it('links to no error page and no redirect', () => {
    expect(failures).toEqual([]);
  });
});
