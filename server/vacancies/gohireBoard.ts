import { decodeFeedEntities, htmlToFeedText } from '../connectors/feedText';
import {
  readCardBoard,
  type CardBoardInput,
  type CardBoardReading,
  type CardSource,
} from './cardBoard';
import { readJsonLdPostings } from './freehire/jsonLdPosting';
import { GohireResting } from './gohirePace';
import { elementInnerHtml } from './htmlElement';

/**
 * B911: GoHire открывал все карточки доски каждым чтением и упирался в 429, а одна карточка без
 * разметки оставляла чтение неполным навсегда. Название стоит в адресе вакансии: тот же адрес —
 * та же вакансия.
 */
const NEW_CARDS_PER_READING = 20;
/** При темпе хоста (запрос в 3 с) это не больше 20 запросов за чтение. */
const CARDS_BUDGET_MS = 60_000;

const TEXT_BLOCK = /<(div)\b[^<>]{0,2000}\bclass\s*=\s*["']jp-text["'][^<>]{0,2000}>/i;
const HEADING = /<h1\b[^<>]{0,500}>([^<]{1,500})<\/h1>/i;
const SITE_NAME = /<meta\s+property="og:site_name"\s+content="([^"]{1,300})"/gi;

const clean = (value: string | undefined): string => decodeFeedEntities(value ?? '').trim();

/** Строка боковой колонки: «Location», «Date Posted». */
function sidebar(html: string, label: string): string {
  const row = new RegExp(
    `jp-sidebar-item-title">${label}</p>\\s*<p class="jp-sidebar-item-data">([^<]{0,300})<`,
    'i',
  );
  return clean(row.exec(html)?.[1]);
}

/** «February 18th, 2026» → «2026-02-18»; непонятная дата не выдумывается. */
function postedDate(shown: string): string | undefined {
  const time = Date.parse(`${shown.replace(/(\d)(st|nd|rd|th)\b/i, '$1')} UTC`);
  return Number.isNaN(time) ? undefined : new Date(time).toISOString().slice(0, 10);
}

/** Страницы GoHire без разметки JobPosting: текст в блоке `jp-text`, поля в шапке. */
function plainRecord(html: string, { link, sourceName }: CardSource) {
  const opening = TEXT_BLOCK.exec(html);
  const description = opening ? elementInnerHtml(html, opening[1]!, opening)?.content : undefined;
  const heading = clean(HEADING.exec(html)?.[1]);
  if (!description || !htmlToFeedText(description).trim() || !heading) return undefined;
  const site = [...html.matchAll(SITE_NAME)].map((m) => clean(m[1])).find((n) => n !== 'GoHire');
  const suffix = ` at ${site}`;
  return {
    externalId: link.id,
    url: link.url,
    title: site && heading.endsWith(suffix) ? heading.slice(0, -suffix.length) : heading,
    company: site || sourceName,
    description,
    location: sidebar(html, 'Location'),
    datePosted: postedDate(sidebar(html, 'Date Posted')),
  };
}

function cardRecord(html: string, card: CardSource): Record<string, unknown> | undefined {
  const posting = readJsonLdPostings(html)[0];
  if (!posting?.title) return plainRecord(html, card);
  return {
    externalId: card.link.id,
    url: card.link.url,
    title: posting.title,
    company: posting.company,
    description: posting.description,
    location: posting.location,
    remote: posting.remote,
    datePosted: posting.datePosted,
  };
}

export function readGohireCards(input: CardBoardInput): Promise<CardBoardReading> {
  return readCardBoard(input, {
    unchanged: (known, link) => known.url === link.url,
    record: cardRecord,
    newPerReading: NEW_CARDS_PER_READING,
    budgetMs: CARDS_BUDGET_MS,
    stopOn: (error) =>
      error instanceof GohireResting ||
      (error instanceof Error && /\b(403|429)\b/.test(error.message)),
  });
}
