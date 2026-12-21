import { afterEach, describe, expect, it } from 'vitest';
import {
  getCatalogSitemaps,
  resetCatalogSitemaps,
  setCatalogSitemaps,
} from './catalogSitemapSchedule';
import { withCurrentPages } from './sitemapCurrentPages';
import { extractLocs } from './sitemapRules';
import { file, staticSitemapUrls } from './sitemapXml';

const listings = file('listings-1.xml', [{ path: '/vacancies/moscow', lastmod: '2026-12-20' }]);
/** The set as the job wrote it before a deploy added articles. */
const stale = file('static-1.xml', [
  { path: '/' },
  { path: '/vacancies', lastmod: '2026-12-20' },
  { path: '/reports', lastmod: '2026-12-19' },
  { path: '/blog/removed-article', lastmod: '2026-11-08' },
]);

describe('B904: постоянные страницы в карте сайта не ждут фоновой сборки', () => {
  afterEach(() => resetCatalogSitemaps());

  it('добавляет каждую страницу из кода, оставляет отчёт из базы и убирает снятую', () => {
    const [pages, ...rest] = withCurrentPages([stale, listings]);
    const locs = extractLocs(pages!.xml);
    for (const url of staticSitemapUrls())
      expect(locs).toContain(`https://openqareer.com${url.path}`);
    expect(locs.some((loc) => loc.includes('/blog/'))).toBe(true);
    expect(locs).toContain('https://openqareer.com/reports');
    expect(locs).not.toContain('https://openqareer.com/blog/removed-article');
    expect(new Set(locs).size).toBe(locs.length);
    expect(pages!.urlCount).toBe(locs.length);
    expect(pages!.xml).toContain('/vacancies</loc><lastmod>2026-12-20</lastmod>');
    expect(rest).toContainEqual(listings);
  });

  it('набор без файла постоянных страниц не меняет', () => {
    expect(withCurrentPages([listings])).toEqual([listings]);
  });

  it('веб-процесс отдаёт набор уже с текущими страницами', () => {
    setCatalogSitemaps([stale, listings]);
    expect(getCatalogSitemaps()?.[0]?.urlCount).toBeGreaterThan(stale.urlCount);
  });
});
