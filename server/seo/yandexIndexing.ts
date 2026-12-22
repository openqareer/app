/**
 * B912: Yandex dropped 3 803 pages as «low quality». Two switches, both off until the
 * owner decides, close pages to Yandex alone: cards without Russian text, and city
 * lists the sitemap does not name. `<meta name="yandex">` is not read by Google.
 * `count` changes nothing and writes to the journal how many pages it would touch.
 */
import { DatabaseSync } from 'node:sqlite';
import { SITE_ORIGIN } from '../../shared/siteOrigin';
import { LISTINGS_SITEMAP } from './sitemapXml';

export type YandexMode = 'off' | 'count' | 'on';

export function yandexModeFrom(value: string | undefined): YandexMode {
  return value === 'count' || value === 'on' ? value : 'off';
}

export interface CardText {
  readonly title: string;
  readonly description: string;
  readonly summary: string;
  readonly ruSummary?: unknown;
}

export function hasRussianText(card: CardText): boolean {
  if (card.ruSummary) return true;
  const text = `${card.title} ${card.description || card.summary}`;
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  const cyrillic = text.match(/\p{Script=Cyrillic}/gu)?.length ?? 0;
  return letters > 0 && cyrillic * 2 >= letters;
}

export interface YandexCount {
  readonly kind: 'card' | 'list';
  readonly mode: 'count';
  readonly seen: number;
  readonly affected: number;
}

export interface YandexIndexingOptions {
  readonly databasePath: string;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly log: (count: YandexCount) => void;
}

export interface YandexIndexing {
  card(html: string, card: CardText): string;
  list(html: string, path: string): string;
}

const LOG_EVERY = 1000;
const SITEMAP_TTL_MS = 5 * 60 * 1000;

function withMeta(html: string, content: string): string {
  return html.replace('</head>', () => `<meta name="yandex" content="${content}"></head>`);
}

/** Paths of the lists in `listings-1.xml`; `null` while there is no such file to trust. */
function readSitemapLists(databasePath: string): ReadonlySet<string> | null {
  let database: DatabaseSync | undefined;
  try {
    database = new DatabaseSync(databasePath, { readOnly: true });
    const row = database
      .prepare('SELECT xml FROM catalog_sitemaps WHERE name = ?')
      .get(LISTINGS_SITEMAP) as { xml: string } | undefined;
    if (!row) return null;
    const paths = [...row.xml.matchAll(/<loc>([^<]+)<\/loc>/gu)].map((match) =>
      match[1]!.slice(SITE_ORIGIN.length),
    );
    return paths.length > 0 ? new Set(paths) : null;
  } catch {
    // No sitemap means no list may be closed: the caller leaves the page as it is.
    return null;
  } finally {
    database?.close();
  }
}

/** Journal line for `count`: the first affected page, then every thousandth seen. */
function counter(kind: YandexCount['kind'], log: YandexIndexingOptions['log']) {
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
  let sitemap: ReadonlySet<string> | null = null;
  let readAt = 0;
  const sitemapLists = () => {
    if (Date.now() - readAt >= SITEMAP_TTL_MS || !sitemap) {
      sitemap = readSitemapLists(options.databasePath);
      readAt = Date.now();
    }
    return sitemap;
  };
  return {
    card(html, card) {
      if (cards === 'off') return html;
      const touched = !hasRussianText(card);
      if (cards === 'count') countCard(touched);
      return cards === 'on' && touched ? withMeta(html, 'noindex') : html;
    },
    list(html, path) {
      if (lists === 'off') return html;
      const named = sitemapLists();
      if (!named) return html;
      const touched = !named.has(path);
      if (lists === 'count') countList(touched);
      return lists === 'on' && touched ? withMeta(html, 'noindex, follow') : html;
    },
  };
}
