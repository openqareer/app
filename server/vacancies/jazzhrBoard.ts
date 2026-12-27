import { decodeFeedEntities, htmlToFeedText } from '../connectors/feedText';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { readJsonLdPostings } from './freehire/jsonLdPosting';
import { elementInnerHtml } from './htmlElement';
import {
  readCardBoard,
  type CardBoardInput,
  type CardBoardReading,
  type CardSource,
} from './cardBoard';

/**
 * B911: JazzHR отдаёт текст только на странице вакансии, а чтение открывало их все каждый раз.
 * Открытая у нас вакансия с текстом и с теми же названием и местом в списке заново не читается.
 */
export const JAZZHR_CARDS_BUDGET_MS = 60_000;
export const JAZZHR_NEW_CARDS_LIMIT = 200;
/**
 * Порция на сутки по всем доскам: раньше неполные доски не принимали старые вакансии, разом это
 * десятки тысяч строк (оценка 27.12: 33–140 тыс.) при 14 ГБ свободного диска.
 * `OPENQAREER_JAZZHR_NEW_CARDS_PER_DAY` меняет порцию; счёт в памяти службы.
 */
export const JAZZHR_NEW_CARDS_PER_DAY = 2_000;
const DAY_MS = 86_400_000;
let portion = { day: -1, used: 0 };

function takeNewCard(nowMs: number): boolean {
  const day = Math.floor(nowMs / DAY_MS);
  const raw = process.env.OPENQAREER_JAZZHR_NEW_CARDS_PER_DAY?.trim();
  const set = raw ? Number(raw) : JAZZHR_NEW_CARDS_PER_DAY;
  const limit = Number.isInteger(set) && set >= 0 ? set : JAZZHR_NEW_CARDS_PER_DAY;
  const used = portion.day === day ? portion.used : 0;
  if (used >= limit) return false;
  portion = { day, used: used + 1 };
  return true;
}

export interface JazzhrListed {
  readonly title: string;
  readonly location: string;
}

const ITEM = /<li\b[^>]*\bclass=["'][^"']*\blist-group-item\b[^"']*["'][^>]*>/i;
const ANCHOR =
  /<a\b[^>]*href=["'][^"']*\/apply\/([A-Za-z0-9]+)(?:\/[^"']*)?["'][^>]*>([\s\S]*?)<\/a>/i;
const PLACE = /fa-map-marker[^>]*>\s*<\/i>([\s\S]*?)<\/li>/i;

function plain(value: string): string {
  return decodeFeedEntities(value.replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

/** Название и место каждой вакансии так, как их показывает список доски. */
export function jazzhrListed(html: string): ReadonlyMap<string, JazzhrListed> {
  const listed = new Map<string, JazzhrListed>();
  for (const item of html.split(ITEM).slice(1)) {
    const anchor = ANCHOR.exec(item);
    if (!anchor) continue;
    listed.set(anchor[1]!, {
      title: plain(anchor[2]!),
      location: plain(PLACE.exec(item)?.[1] ?? ''),
    });
  }
  return listed;
}

const same = (left: string | undefined, right: string): boolean =>
  plain(left ?? '').toLowerCase() === right.toLowerCase();

/** Список пишет «Reunion», справочник — «Réunion». */
const unaccented = (value: string): string =>
  value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const regionName = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });
const COUNTRIES: ReadonlySet<string> = new Set([
  'usa',
  'uk',
  ...LETTERS.flatMap((a) => LETTERS.flatMap((b) => unaccented(regionName.of(a + b) ?? '') || [])),
]);

/** Список дописывает страну («Loganholme, QLD, Australia»), в разметке вакансии её нет. */
function withCountry(place: string, shown: string): boolean {
  return (
    place !== '' &&
    shown.startsWith(`${place}, `) &&
    COUNTRIES.has(unaccented(shown.slice(place.length + 2)))
  );
}

/** «Remote» в списке — удалённая вакансия, даже когда в разметке названы город и ничего больше. */
function listedRemote(listed: string): boolean {
  const shown = listed.toLowerCase();
  return shown === 'remote' || withCountry('remote', shown);
}

function samePlace(known: UnifiedVacancy, listed: string): boolean {
  if (listedRemote(listed)) return known.isRemote === true;
  return (
    same(known.location, listed) ||
    withCountry(plain(known.location ?? '').toLowerCase(), listed.toLowerCase())
  );
}

const unchanged = (known: UnifiedVacancy, listed: JazzhrListed | undefined): boolean =>
  listed !== undefined && same(known.title, listed.title) && samePlace(known, listed.location);

const TEXT_BLOCK =
  /<([a-z][a-z0-9]*)\b[^<>]{0,2000}\bid\s*=\s*["']job-description["'][^<>]{0,2000}>/i;

/** Часть страниц отдаёт текст без разметки JobPosting: он в блоке `job-description`. */
function blockText(html: string): string {
  const opening = TEXT_BLOCK.exec(html);
  const inner = opening ? elementInnerHtml(html, opening[1]!, opening)?.content : undefined;
  return inner && htmlToFeedText(inner).trim() ? inner : '';
}

/** Запись по странице вакансии; без разметки и без текста — ничего. */
function cardRecord(
  html: string,
  { link, known, sourceName }: CardSource,
  listed: JazzhrListed | undefined,
): Record<string, unknown> | undefined {
  const remote = listed !== undefined && listedRemote(listed.location);
  const base = { externalId: link.id, url: link.url };
  const posting = readJsonLdPostings(html)[0];
  if (posting?.title) {
    return {
      ...base,
      title: posting.title,
      company: posting.company,
      description: posting.description,
      // Разметка без места: берём показанное списком, иначе сравнивать было бы не с чем.
      location: posting.location || listed?.location,
      remote: posting.remote || remote,
      datePosted: posting.datePosted,
    };
  }
  const description = blockText(html);
  if (!description || !listed?.title) return undefined;
  return {
    ...base,
    title: listed.title,
    company: sourceName,
    description,
    location: listed.location,
    remote,
    // Без разметки даты нет; названную раньше не теряем, новую не выдумываем.
    datePosted: known?.publishedAt,
  };
}

export interface JazzhrCardsInput extends CardBoardInput {
  readonly listingHtml: string;
}

export function readJazzhrCards(input: JazzhrCardsInput): Promise<CardBoardReading> {
  const listed = jazzhrListed(input.listingHtml);
  return readCardBoard(input, {
    unchanged: (known, link) => unchanged(known, listed.get(link.id)),
    record: (html, card) => cardRecord(html, card, listed.get(card.link.id)),
    newPerReading: JAZZHR_NEW_CARDS_LIMIT,
    budgetMs: JAZZHR_CARDS_BUDGET_MS,
    takeNew: takeNewCard,
  });
}
