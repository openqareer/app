import type { WorkdayDetailFetch, WorkdayDetailResponse } from './detailFetch';
import { detailTextSourceFor, type DetailFormat } from './detailTextSources';
import { NETWORK_REASONS, reasonForError } from './textFillFailures';

/**
 * B886: несколько карточек одной доски за одно место в работе. Место освобождает цикл обслуживания,
 * а он стоит по 20–60 секунд (прод 22.12), и площадка без списочного запроса получала за место один
 * текст. Серию целиком ведёт поток: та же пауза хоста, один запрос за раз.
 */
export interface CardSeries {
  readonly sourceId: string;
  readonly urls: readonly string[];
  readonly format: DetailFormat;
  readonly intervalMs: number;
  readonly jitterMs: number;
}

export interface CardRead {
  readonly response: WorkdayDetailResponse;
  readonly text: string;
  /** Страница ответила 200 и сама говорит, что вакансии нет. */
  readonly gone: boolean;
}

export type SeriesAnswer = CardRead | { readonly error: unknown };

/** Ответы идут в порядке адресов; их меньше, если серия оборвана. */
export type SeriesFetch = (series: CardSeries) => Promise<readonly SeriesAnswer[]>;

/** Карточек в серии: столько же текстов пишет одна короткая транзакция. */
export const SERIES_CARDS = 10;
/** Сколько серия держит место и хост: дольше ждала бы и карточка, которую открыл человек. */
export const SERIES_BUDGET_MS = 45_000;

export interface SeriesClock {
  readonly now: () => number;
  readonly random: () => number;
  readonly sleep: (ms: number) => Promise<void>;
}

const REAL_CLOCK: SeriesClock = {
  now: () => performance.now(),
  random: Math.random,
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

/** Текст из ответа площадки. Сама страница дальше не нужна и границу потока не переходит. */
function readCard(sourceId: string, { payload, ...response }: WorkdayDetailResponse): CardRead {
  const source = detailTextSourceFor(sourceId);
  if (!source || response.status !== 200) return { response, text: '', gone: false };
  const text = source.readText(payload);
  return { response, text, gone: !text && source.isGone?.(payload) === true };
}

export async function askCard(
  { sourceId, format }: Pick<CardSeries, 'sourceId' | 'format'>,
  url: string,
  fetchDetail: WorkdayDetailFetch,
): Promise<SeriesAnswer> {
  let response: WorkdayDetailResponse;
  try {
    response = await fetchDetail(url, format);
  } catch (error: unknown) {
    return { error };
  }
  try {
    return readCard(sourceId, response);
  } catch {
    // Страница пришла, но не разобралась: это попытка карточки, а не отказ сети.
    return { error: Object.assign(new Error('unreadable card'), { name: 'SyntaxError' }) };
  }
}

/** Отказ хоста или сети: остальные карточки серии ждут следующего раза. */
function stopsSeries(answer: SeriesAnswer): boolean {
  if ('error' in answer) return NETWORK_REASONS.has(reasonForError(answer.error));
  const { status, challenged } = answer.response;
  return challenged === true || status === 429 || status === 403 || status >= 500;
}

export async function readSeries(
  series: CardSeries,
  fetchDetail: WorkdayDetailFetch,
  clock: SeriesClock = REAL_CLOCK,
): Promise<SeriesAnswer[]> {
  const startedAt = clock.now();
  const answers: SeriesAnswer[] = [];
  for (const url of series.urls) {
    if (answers.length > 0) {
      const pause = series.intervalMs + Math.round(clock.random() * series.jitterMs);
      const last = answers.at(-1)!;
      const asked = 'response' in last ? (last.response.crawlDelayMs ?? 0) : 0;
      const wait = Math.max(pause, asked);
      if (clock.now() + wait - startedAt > SERIES_BUDGET_MS) break;
      await clock.sleep(wait);
    }
    const answer = await askCard(series, url, fetchDetail);
    answers.push(answer);
    if (stopsSeries(answer)) break;
  }
  return answers;
}
