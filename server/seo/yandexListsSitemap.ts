/**
 * B912: a sitemap for Yandex alone. Its few clicks came from role lists and small towns
 * that the Google sitemap (150 busiest cities, 07.12) leaves out. The file is served at
 * /sitemaps/yandex-lists.xml and named nowhere: not in robots.txt, not in the index;
 * it is added by hand in Yandex Webmaster.
 */
import { placeSlugWithoutPostalCode } from '../../shared/postalPlace';
import { listingPath } from '../../shared/vacancyCatalogRoutes';
import type { ListingCount } from './catalogListingHistory';
import type { SitemapFile, SitemapUrl } from './sitemapXml';
import { YANDEX_LISTS_SITEMAP } from './sitemapXml';

export { YANDEX_LISTS_SITEMAP };

/** Role lists and CIS cities need this many open vacancies. */
export const YANDEX_LIST_MIN = 50;
/** A list Yandex has already shown needs only this many. */
export const YANDEX_SHOWN_LIST_MIN = 10;
/** A new file under this share of the previous one is a failed build, not a smaller catalog. */
const KEEP_SHARE = 0.5;
const REMOTE = 'remote';
const CIS_PLACES: ReadonlySet<string> = new Set(
  (
    'moscow saint-petersburg novosibirsk yekaterinburg kazan nizhny-novgorod chelyabinsk ' +
    'samara rostov-on-don ufa krasnodar voronezh perm volgograd krasnoyarsk omsk tyumen ' +
    'izhevsk minsk almaty astana tashkent bishkek yerevan tbilisi baku dubai limassol belgrade'
  ).split(' '),
);

interface CountedList extends ListingCount {
  readonly freshest: string | null;
}

function busy(list: CountedList): boolean {
  if (list.count < YANDEX_LIST_MIN) return false;
  return CIS_PLACES.has(list.place) || (list.role !== undefined && list.place === REMOTE);
}

/** `shown`: path to the day Yandex last showed it; `main`: paths the Google sitemap has. */
export function yandexListUrls(
  counts: readonly CountedList[],
  shown: Readonly<Record<string, string>>,
  main: ReadonlySet<string>,
): SitemapUrl[] {
  return counts.flatMap((list) => {
    const path = listingPath(list.place, list.role);
    if (!path || main.has(path) || placeSlugWithoutPostalCode(list.place)) return [];
    const seen = shown[path] !== undefined && list.count >= YANDEX_SHOWN_LIST_MIN;
    if (!seen && !busy(list)) return [];
    return [{ path, ...(list.freshest ? { lastmod: list.freshest.slice(0, 10) } : {}) }];
  });
}

export function keepUnlessShrunk(
  built: SitemapFile,
  previous: SitemapFile | undefined,
): SitemapFile {
  if (!previous) return built;
  const failed = built.urlCount === 0 || built.urlCount < previous.urlCount * KEEP_SHARE;
  return failed ? previous : built;
}
