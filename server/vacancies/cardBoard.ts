import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { syncAbortSignal } from './syncStages';

/**
 * B911: доска, где текст есть только на странице вакансии. Открытая у нас вакансия с текстом, не
 * изменившаяся в списке, заново не читается; непрочитанная остаётся в ответе прежней.
 */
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

export interface CardLink {
  readonly id: string;
  readonly url: string;
}

export interface CardSource {
  readonly link: CardLink;
  readonly known: UnifiedVacancy | undefined;
  readonly sourceName: string;
}

export interface CardBoardRules {
  /** Открытая у нас вакансия с текстом в списке выглядит прежней. */
  readonly unchanged: (known: UnifiedVacancy, link: CardLink) => boolean;
  /** Запись по странице вакансии; без текста — ничего. */
  readonly record: (html: string, card: CardSource) => Record<string, unknown> | undefined;
  /** Предел новых карточек и времени на одно чтение доски. */
  readonly newPerReading: number;
  readonly budgetMs: number;
  /** Суточная порция новых: доска берёт её разом, взятое и не открытое возвращает. */
  readonly portion?: {
    readonly take: (wanted: number, nowMs: number) => number;
    readonly giveBack: (count: number, takenAtMs: number) => void;
  };
  /** Отказ площадки: дальше в это чтение её не спрашивают. */
  readonly stopOn?: (error: unknown) => boolean;
}

export interface CardBoardInput {
  readonly sourceId: string;
  readonly sourceName: string;
  readonly links: readonly CardLink[];
  readonly getKnown?: (id: string) => UnifiedVacancy | undefined;
  readonly fetchCard: (url: string) => Promise<string>;
  readonly now: () => number;
}

export interface CardBoardReading {
  readonly records: Record<string, unknown>[];
  /** Новые карточки, которые это чтение не открыло: их возьмёт следующее. */
  readonly unread: number;
  readonly failed: boolean;
}

export const knownText = (known: UnifiedVacancy): string =>
  known.fullDescription || (known.description !== known.title ? known.description : '');

/** Открытая у нас запись как она есть: непрочитанная карточка из списка не выпадает. */
function kept(known: UnifiedVacancy, link: CardLink, name: string): Record<string, unknown> {
  return {
    externalId: link.id,
    url: link.url,
    title: known.title,
    company: known.company || name,
    description: knownText(known),
    location: known.location,
    remote: known.isRemote,
    datePosted: known.publishedAt,
  };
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
  readonly unknown: CardLink[];
  readonly refresh: CardLink[];
}

function planCards(input: CardBoardInput, rules: CardBoardRules): Plan {
  const day = Math.floor(input.now() / DAY_MS);
  const plan: Plan = { records: new Map(), cards: new Map(), unknown: [], refresh: [] };
  for (const link of input.links) {
    const known = input.getKnown?.(`${input.sourceId}:${link.id}`);
    plan.cards.set(link.id, { link, known, sourceName: input.sourceName });
    if (known) plan.records.set(link.id, kept(known, link, input.sourceName));
    if (!known || knownText(known) === '' || !rules.unchanged(known, link)) plan.unknown.push(link);
    else if (refreshDue(link.id, day)) plan.refresh.push(link);
  }
  return plan;
}

/** Не вошедшие в суточную порцию новые не открываются. */
function grantNew(
  links: readonly CardLink[],
  isNew: (link: CardLink) => boolean,
  { portion }: CardBoardRules,
  nowMs: number,
): { readonly queued: readonly CardLink[]; readonly granted: number } {
  if (!portion) return { queued: links, granted: 0 };
  const granted = portion.take(links.filter(isNew).length, nowMs);
  let left = granted;
  return { queued: links.filter((link) => !isNew(link) || left-- > 0), granted };
}

export async function readCardBoard(
  input: CardBoardInput,
  rules: CardBoardRules,
): Promise<CardBoardReading> {
  const { records, cards, unknown, refresh } = planCards(input, rules);
  const isNew = (link: CardLink) => !cards.get(link.id)!.known;
  const takenAt = input.now();
  const batch = shuffled(unknown).slice(0, rules.newPerReading);
  const { queued: fresh, granted } = grantNew(batch, isNew, rules, takenAt);
  // Новые впереди: перечитывание известных занимает только остаток времени.
  const queue = [...fresh, ...shuffled(refresh)];
  const deadline = input.now() + rules.budgetMs;
  const signal = syncAbortSignal();
  let cursor = 0;
  let failed = false;
  let stopped = false;
  let opened = 0;
  let openedNew = 0;
  const worker = async (): Promise<void> => {
    while (cursor < queue.length && input.now() < deadline && !stopped && !signal?.aborted) {
      const index = cursor++;
      const link = queue[index]!;
      if (index < fresh.length) opened += 1;
      if (isNew(link)) openedNew += 1;
      const record = await input
        .fetchCard(link.url)
        .then((html) => rules.record(html, cards.get(link.id)!))
        .catch((error: unknown) => {
          stopped ||= rules.stopOn?.(error) === true;
          return undefined;
        });
      if (record) records.set(link.id, record);
      else if (!records.has(link.id)) failed = true;
    }
  };
  await Promise.all(Array.from({ length: CARD_WORKERS }, () => worker()));
  rules.portion?.giveBack(granted - openedNew, takenAt);
  return { records: [...records.values()], unread: unknown.length - opened, failed };
}

/**
 * Снимают по списку номеров, поэтому он должен быть прочитан весь: пустой или оборванный
 * ответ ничего не снимает.
 */
export function wholeListing(html: string, links: number): boolean {
  return links > 0 && /<\/html>\s*$/i.test(html);
}
