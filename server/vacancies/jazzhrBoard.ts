import { decodeFeedEntities } from '../connectors/feedText';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { syncAbortSignal } from './syncStages';

/**
 * B911: JazzHR отдаёт текст только на странице вакансии, а чтение открывало их все каждый раз.
 * Открытая у нас вакансия с текстом и с теми же названием и местом в списке заново не читается.
 */
export const JAZZHR_CARDS_BUDGET_MS = 60_000;
export const JAZZHR_NEW_CARDS_LIMIT = 200;
const CARD_WORKERS = 2;
/**
 * Даты изменения ни список, ни карточка не отдают: чтобы изменившийся текст обновлялся, каждое
 * чтение перечитывает около четверти известных, долю выбирают номер вакансии и день.
 */
const REFRESH_SHARE = 4;
const DAY_MS = 86_400_000;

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
const ANCHOR = /<a\b[^>]*href=["'][^"']*\/apply\/([A-Za-z0-9]+)(?:\/[^"']*)?["'][^>]*>([\s\S]*?)<\/a>/i;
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

const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const regionName = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });
const COUNTRIES: ReadonlySet<string> = new Set([
  'usa',
  'uk',
  ...LETTERS.flatMap((a) =>
    LETTERS.flatMap((b) => regionName.of(a + b)?.toLowerCase() ?? []),
  ),
]);

/** Список дописывает страну («Loganholme, QLD, Australia»), в разметке вакансии её нет. */
function samePlace(stored: string | undefined, listed: string): boolean {
  if (same(stored, listed)) return true;
  const place = plain(stored ?? '').toLowerCase();
  const shown = listed.toLowerCase();
  return place !== '' && shown.startsWith(`${place}, `) && COUNTRIES.has(shown.slice(place.length + 2));
}

function reused(
  known: UnifiedVacancy | undefined,
  listed: JazzhrListed | undefined,
  link: JazzhrLink,
  sourceName: string,
): Record<string, unknown> | undefined {
  if (!known || !listed) return undefined;
  const description =
    known.fullDescription || (known.description !== known.title ? known.description : '');
  if (!description || !same(known.title, listed.title)) return undefined;
  if (!samePlace(known.location, listed.location)) return undefined;
  return {
    externalId: link.id,
    url: link.url,
    title: known.title,
    company: known.company || sourceName,
    description,
    location: known.location,
    remote: known.isRemote,
    datePosted: known.publishedAt,
  };
}

export interface JazzhrCardsInput {
  readonly sourceId: string;
  readonly sourceName: string;
  readonly links: readonly JazzhrLink[];
  readonly listingHtml: string;
  readonly getKnown?: (id: string) => UnifiedVacancy | undefined;
  readonly readCard: (link: JazzhrLink) => Promise<Record<string, unknown> | undefined>;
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
  /** Известные карточки как они есть: перечитанная заменяет свою запись. */
  readonly records: Map<string, Record<string, unknown>>;
  readonly unknown: JazzhrLink[];
  readonly refresh: JazzhrLink[];
}

function planCards(input: JazzhrCardsInput): Plan {
  const listed = jazzhrListed(input.listingHtml);
  const day = Math.floor(input.now() / DAY_MS);
  const plan: Plan = { records: new Map(), unknown: [], refresh: [] };
  for (const link of input.links) {
    const known = input.getKnown?.(`${input.sourceId}:${link.id}`);
    const record = reused(known, listed.get(link.id), link, input.sourceName);
    if (!record) plan.unknown.push(link);
    else {
      plan.records.set(link.id, record);
      if (refreshDue(link.id, day)) plan.refresh.push(link);
    }
  }
  return plan;
}

export async function readJazzhrCards(input: JazzhrCardsInput): Promise<JazzhrCards> {
  const { records, unknown, refresh } = planCards(input);
  const fresh = shuffled(unknown).slice(0, JAZZHR_NEW_CARDS_LIMIT);
  // Новые впереди: перечитывание известных занимает только остаток времени.
  const queue = [...fresh, ...shuffled(refresh)];
  const deadline = input.now() + JAZZHR_CARDS_BUDGET_MS;
  const signal = syncAbortSignal();
  let cursor = 0;
  let failed = false;
  const worker = async (): Promise<void> => {
    while (cursor < queue.length && input.now() < deadline && !signal?.aborted) {
      const link = queue[cursor++]!;
      const record = await input.readCard(link).catch(() => undefined);
      if (record) records.set(link.id, record);
      else if (!records.has(link.id)) failed = true;
    }
  };
  await Promise.all(Array.from({ length: CARD_WORKERS }, () => worker()));
  const unread = unknown.length - Math.min(cursor, fresh.length);
  return { records: [...records.values()], unread, failed };
}
