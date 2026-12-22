/**
 * B912: Yandex dropped 3 803 pages as «low quality». Two switches, both off until the
 * owner decides, close pages to Yandex alone: cards without Russian text, and city
 * lists the sitemap does not name and Yandex has not shown in the last 28 days. `<meta name="yandex">` is not read by Google.
 * `count` changes nothing and writes to the journal how many pages it would touch.
 * A card has Russian text when it comes from hh.ru, has our Russian summary, or at
 * least half of the letters of its title and the employer's short text are Cyrillic.
 * The rendered description is not asked: our template adds Russian words to it.
 */
import { DatabaseSync } from 'node:sqlite';
import { SITE_ORIGIN } from '../../shared/siteOrigin';
import { LISTINGS_SITEMAP } from './sitemapXml';
import { YANDEX_SHOWN_LISTS } from './yandexShownLists';

export type YandexMode = 'off' | 'count' | 'on';

export function yandexModeFrom(value: string | undefined): YandexMode {
  return value === 'count' || value === 'on' ? value : 'off';
}

export interface CardText {
  readonly title: string;
  readonly summary: string;
  readonly ruSummary?: unknown;
  readonly sourceName?: string;
}

const HH_SOURCE = /^hh\.ru/iu;

export function hasRussianText(card: CardText): boolean {
  if (card.ruSummary || HH_SOURCE.test(card.sourceName ?? '')) return true;
  const text = `${card.title} ${card.summary}`;
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  const cyrillic = text.match(/\p{Script=Cyrillic}/gu)?.length ?? 0;
  return letters > 0 && cyrillic * 2 >= letters;
}

export type YandexEvent =
  | {
      readonly kind: 'card' | 'list';
      readonly mode: 'count';
      readonly seen: number;
      readonly affected: number;
    }
  /** Lists the catalog publishes against lists the sitemap names. */
  | { readonly kind: 'list-total'; readonly published: number; readonly named: number }
  /** The sitemap is missing or older than 48 hours: no list is closed. */
  | { readonly kind: 'list-sitemap-stale'; readonly updatedAt: string | null }
  /** The list of shown pages was not refreshed for 14 days: no list is closed. */
  | { readonly kind: 'list-shown-stale'; readonly collectedAt: string };

export interface YandexIndexingOptions {
  readonly databasePath: string;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly log: (event: YandexEvent) => void;
  /** Tests pass their own; the server uses the committed `yandexShownLists`. */
  readonly shown?: typeof YANDEX_SHOWN_LISTS;
}

export interface YandexIndexing {
  card(html: string, card: CardText): string;
  /** `published`: how many lists the catalog has, for the journal total. */
  list(html: string, path: string, published?: number): string;
}

const LOG_EVERY = 1000;
const SITEMAP_TTL_MS = 5 * 60 * 1000;
/** A sitemap this old no longer says which lists are worth keeping. */
const SITEMAP_MAX_AGE_MS = 48 * 60 * 60 * 1000;

const SHOWN_WITHIN_MS = 28 * 24 * 60 * 60 * 1000;
/** Refreshed weekly; after two weeks without it we no longer know what Yandex shows. */
const SHOWN_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;

/** `true` when the list must stay open whatever the sitemap says. */
function shownKeeper(options: YandexIndexingOptions) {
  const shown = options.shown ?? YANDEX_SHOWN_LISTS;
  let reported = false;
  return (path: string): boolean => {
    if (!(Date.now() - Date.parse(shown.collectedAt) <= SHOWN_MAX_AGE_MS)) {
      if (!reported) options.log({ kind: 'list-shown-stale', collectedAt: shown.collectedAt });
      reported = true;
      return true;
    }
    const last = shown.lastShown[path];
    return last !== undefined && Date.now() - Date.parse(last) <= SHOWN_WITHIN_MS;
  };
}

function withMeta(html: string, content: string): string {
  return html.replace('</head>', () => `<meta name="yandex" content="${content}"></head>`);
}

interface SitemapLists {
  /** `null`: nothing to trust, so no list is closed. */
  readonly paths: ReadonlySet<string> | null;
  readonly updatedAt: string | null;
}

/** Paths of the lists in `listings-1.xml`, unless the file is missing or stale. */
function readSitemapLists(databasePath: string): SitemapLists {
  let database: DatabaseSync | undefined;
  try {
    database = new DatabaseSync(databasePath, { readOnly: true });
    const row = database
      .prepare('SELECT xml, updated_at AS updatedAt FROM catalog_sitemaps WHERE name = ?')
      .get(LISTINGS_SITEMAP) as { xml: string; updatedAt: string } | undefined;
    if (!row) return { paths: null, updatedAt: null };
    const age = Date.now() - Date.parse(row.updatedAt);
    if (!(age <= SITEMAP_MAX_AGE_MS)) return { paths: null, updatedAt: row.updatedAt };
    const paths = [...row.xml.matchAll(/<loc>([^<]+)<\/loc>/gu)].map((match) =>
      match[1]!.slice(SITE_ORIGIN.length),
    );
    return { paths: paths.length > 0 ? new Set(paths) : null, updatedAt: row.updatedAt };
  } catch {
    // No sitemap means no list may be closed: the caller leaves the page as it is.
    return { paths: null, updatedAt: null };
  } finally {
    database?.close();
  }
}

/** The answer, empty included, is kept for five minutes: no database read per page view. */
function sitemapReader(options: YandexIndexingOptions) {
  let known: SitemapLists | undefined;
  let readAt = 0;
  let totalLogged = false;
  return (published: number | undefined): ReadonlySet<string> | null => {
    if (!known || Date.now() - readAt >= SITEMAP_TTL_MS) {
      known = readSitemapLists(options.databasePath);
      readAt = Date.now();
      totalLogged = false;
      if (!known.paths) options.log({ kind: 'list-sitemap-stale', updatedAt: known.updatedAt });
    }
    if (known.paths && published !== undefined && !totalLogged) {
      totalLogged = true;
      options.log({ kind: 'list-total', published, named: known.paths.size });
    }
    return known.paths;
  };
}

/** Journal line for `count`: the first affected page, then every thousandth seen. */
function counter(kind: 'card' | 'list', log: YandexIndexingOptions['log']) {
  let seen = 0;
  let affected = 0;
  return (touched: boolean): void => {
    seen += 1;
    if (touched) affected += 1;
    if ((touched && affected === 1) || seen % LOG_EVERY === 1) {
      if (affected > 0) log({ kind, mode: 'count', seen, affected });
    }
  };
}

export function createYandexIndexing(options: YandexIndexingOptions): YandexIndexing {
  const cards = yandexModeFrom(options.env.OPENQAREER_YANDEX_CARDS);
  const lists = yandexModeFrom(options.env.OPENQAREER_YANDEX_LISTS);
  const countCard = counter('card', options.log);
  const countList = counter('list', options.log);
  const sitemapLists = sitemapReader(options);
  const keptByShows = shownKeeper(options);
  return {
    card(html, card) {
      if (cards === 'off') return html;
      const touched = !hasRussianText(card);
      if (cards === 'count') countCard(touched);
      return cards === 'on' && touched ? withMeta(html, 'noindex') : html;
    },
    list(html, path, published) {
      if (lists === 'off') return html;
      const named = sitemapLists(published);
      if (!named) return html;
      const touched = !named.has(path) && !keptByShows(path);
      if (lists === 'count') countList(touched);
      return lists === 'on' && touched ? withMeta(html, 'noindex, follow') : html;
    },
  };
}
