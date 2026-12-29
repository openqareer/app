import { decodeFeedEntities, htmlToFeedText } from '../connectors/feedText';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { readJsonLdPostings } from './freehire/jsonLdPosting';
import { elementInnerHtml } from './htmlElement';
import { syncAbortSignal } from './syncStages';
import { returnNewCards, takeNewCards } from './newCardPortion';

/**
 * B911: JazzHR отдаёт текст только на странице вакансии, а чтение открывало их все каждый раз.
 * Открытая у нас вакансия с текстом и с теми же названием и местом в списке заново не читается.
 */
export const JAZZHR_CARDS_BUDGET_MS = 60_000;
export const JAZZHR_NEW_CARDS_LIMIT = 200;
const CARD_WORKERS = 2;
/**
 * Порция на сутки по всем доскам: раньше неполные доски не принимали старые вакансии, разом это
 * десятки тысяч строк (оценка 27.12: 33–140 тыс.) при 14 ГБ свободного диска.
 * `OPENQAREER_JAZZHR_NEW_CARDS_PER_DAY` меняет порцию; счёт переживает перезапуск.
 */
export const JAZZHR_NEW_CARDS_PER_DAY = 2_000;
/**
 * Даты изменения ни список, ни карточка не отдают: чтобы изменившийся текст обновлялся, каждое
 * чтение перечитывает около четверти известных, долю выбирают номер вакансии и день.
 */
const REFRESH_SHARE = 4;
const DAY_MS = 86_400_000;

/** Новые доски берут порцию разом; не вошедшие не открываются. */
function grantNew(
  links: readonly JazzhrLink[],
  isNew: (link: JazzhrLink) => boolean,
  nowMs: number,
): { readonly queued: JazzhrLink[]; readonly granted: number } {
  const env = 'OPENQAREER_JAZZHR_NEW_CARDS_PER_DAY';
  const wanted = links.filter(isNew).length;
  const granted = takeNewCards('jazzhr', env, JAZZHR_NEW_CARDS_PER_DAY, wanted, nowMs);
  let left = granted;
  return { queued: links.filter((link) => !isNew(link) || left-- > 0), granted };
}

function refreshDue(id: string, day: number): boolean {
  let hash = 2_166_136_261;
  for (const char of `${id}:${day}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16_777_619);
  return (hash >>> 0) % REFRESH_SHARE === 0;
}

export interface JazzhrLink {
  readonly id: string;
  readonly url: string;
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

/** Открытая у нас запись как она есть: непрочитанная карточка из списка не выпадает. */
function kept(
  known: UnifiedVacancy,
  link: JazzhrLink,
  sourceName: string,
): Record<string, unknown> {
  return {
    externalId: link.id,
    url: link.url,
    title: known.title,
    company: known.company || sourceName,
    description: knownText(known),
    location: known.location,
    remote: known.isRemote,
    datePosted: known.publishedAt,
  };
}

const knownText = (known: UnifiedVacancy): string =>
  known.fullDescription || (known.description !== known.title ? known.description : '');

const unchanged = (known: UnifiedVacancy, listed: JazzhrListed | undefined): boolean =>
  listed !== undefined &&
  knownText(known) !== '' &&
  same(known.title, listed.title) &&
  samePlace(known, listed.location);

const TEXT_BLOCK =
  /<([a-z][a-z0-9]*)\b[^<>]{0,2000}\bid\s*=\s*["']job-description["'][^<>]{0,2000}>/i;

/** Часть страниц отдаёт текст без разметки JobPosting: он в блоке `job-description`. */
function blockText(html: string): string {
  const opening = TEXT_BLOCK.exec(html);
  const inner = opening ? elementInnerHtml(html, opening[1]!, opening)?.content : undefined;
  return inner && htmlToFeedText(inner).trim() ? inner : '';
}

interface CardSource {
  readonly link: JazzhrLink;
  readonly listed: JazzhrListed | undefined;
  readonly known: UnifiedVacancy | undefined;
  readonly sourceName: string;
}

/** Запись по странице вакансии; без разметки и без текста — ничего. */
function cardRecord(html: string, card: CardSource): Record<string, unknown> | undefined {
  const { link, listed, known, sourceName } = card;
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

/**
 * Снимают по списку номеров, поэтому он должен быть прочитан весь: пустой или оборванный
 * ответ ничего не снимает.
 */
export function wholeListing(html: string, links: number): boolean {
  return links > 0 && /<\/html>\s*$/i.test(html);
}

export interface JazzhrCardsInput {
  readonly sourceId: string;
  readonly sourceName: string;
  readonly links: readonly JazzhrLink[];
  readonly listingHtml: string;
  readonly getKnown?: (id: string) => UnifiedVacancy | undefined;
  readonly fetchCard: (url: string) => Promise<string>;
  readonly now: () => number;
}

export interface JazzhrCards {
  readonly records: Record<string, unknown>[];
  /** Новые карточки, которые это чтение не открыло: их возьмёт следующее. */
  readonly unread: number;
  readonly failed: boolean;
}

/** Случайный порядок: карточка, которая не читается, не держит остальные за пределом. */
function shuffled<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap]!, result[index]!];
  }
  return result;
}

interface Plan {
  /** Открытые у нас записи как есть: прочитанная карточка заменяет свою. */
  readonly records: Map<string, Record<string, unknown>>;
  readonly cards: Map<string, CardSource>;
  /** Новые и изменившиеся в списке. */
  readonly unknown: JazzhrLink[];
  readonly refresh: JazzhrLink[];
}

function planCards(input: JazzhrCardsInput): Plan {
  const listed = jazzhrListed(input.listingHtml);
  const day = Math.floor(input.now() / DAY_MS);
  const plan: Plan = { records: new Map(), cards: new Map(), unknown: [], refresh: [] };
  for (const link of input.links) {
    const known = input.getKnown?.(`${input.sourceId}:${link.id}`);
    const shown = listed.get(link.id);
    plan.cards.set(link.id, { link, listed: shown, known, sourceName: input.sourceName });
    if (known) plan.records.set(link.id, kept(known, link, input.sourceName));
    if (!known || !unchanged(known, shown)) plan.unknown.push(link);
    else if (refreshDue(link.id, day)) plan.refresh.push(link);
  }
  return plan;
}

export async function readJazzhrCards(input: JazzhrCardsInput): Promise<JazzhrCards> {
  const { records, cards, unknown, refresh } = planCards(input);
  const isNew = (link: JazzhrLink) => !cards.get(link.id)!.known;
  const takenAt = input.now();
  const batch = shuffled(unknown).slice(0, JAZZHR_NEW_CARDS_LIMIT);
  const { queued: fresh, granted } = grantNew(batch, isNew, takenAt);
  // Новые впереди: перечитывание известных занимает только остаток времени.
  const queue = [...fresh, ...shuffled(refresh)];
  const deadline = input.now() + JAZZHR_CARDS_BUDGET_MS;
  const signal = syncAbortSignal();
  let cursor = 0;
  let failed = false;
  let opened = 0;
  let openedNew = 0;
  const worker = async (): Promise<void> => {
    while (cursor < queue.length && input.now() < deadline && !signal?.aborted) {
      const index = cursor++;
      const link = queue[index]!;
      if (index < fresh.length) opened += 1;
      if (isNew(link)) openedNew += 1;
      const record = await input
        .fetchCard(link.url)
        .then((html) => cardRecord(html, cards.get(link.id)!))
        .catch(() => undefined);
      if (record) records.set(link.id, record);
      else if (!records.has(link.id)) failed = true;
    }
  };
  await Promise.all(Array.from({ length: CARD_WORKERS }, () => worker()));
  returnNewCards('jazzhr', granted - openedNew, takenAt);
  const unread = unknown.length - opened;
  return { records: [...records.values()], unread, failed };
}
