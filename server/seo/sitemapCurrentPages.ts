/**
 * B904 (21.12): permanent pages (articles, guides, tools) come from the code, but
 * the files were written only by the ~17-minute maintenance job. Deploys restarted
 * that process every 10–60 minutes, the job had not finished for 20 hours, and the
 * articles published that day were missing from the sitemap. The web server knows
 * its own pages, so it rebuilds these files itself; listings stay the job's.
 */
import { SITE_ORIGIN } from '../../shared/aeoSurface';
import { MARKET_REPORTS_ROOT } from '../../shared/marketReport';
import {
  LANGUAGES_SITEMAP,
  STATIC_SITEMAP,
  buildSitemapFiles,
  file,
  staticSitemapUrls,
  type SitemapFile,
  type SitemapUrl,
} from './sitemapXml';

/** The one permanent page dated by the listings; its stored date is the job's. */
const CATALOG_PATH = '/vacancies';

function storedUrls(xml: string): SitemapUrl[] {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/gu)].map(
    ([, loc = '', lastmod]) => ({
      path: loc.replace(SITE_ORIGIN, '') || '/',
      ...(lastmod ? { lastmod } : {}),
    }),
  );
}

/** Database pages (yearly reports) are not in the code registry and stay as the job wrote them. */
function isDatabasePage(url: SitemapUrl): boolean {
  return url.path === MARKET_REPORTS_ROOT || url.path.startsWith(`${MARKET_REPORTS_ROOT}/`);
}

export function withCurrentPages(files: readonly SitemapFile[]): readonly SitemapFile[] {
  const stored = files.find((item) => item.name === STATIC_SITEMAP);
  if (!stored) return files;
  const before = storedUrls(stored.xml);
  const current = staticSitemapUrls(before.find((url) => url.path === CATALOG_PATH)?.lastmod);
  const known = new Set(current.map((url) => url.path));
  const database = before.filter((url) => isDatabasePage(url) && !known.has(url.path));
  const languages = buildSitemapFiles({ listings: [], jobs: [] }).filter(
    (item) => item.name === LANGUAGES_SITEMAP,
  );
  return [
    file(STATIC_SITEMAP, [...current, ...database]),
    ...languages,
    ...files.filter((item) => item.name !== STATIC_SITEMAP && item.name !== LANGUAGES_SITEMAP),
  ];
}
