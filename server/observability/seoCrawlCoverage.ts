import { REVERSE_DNS_SUFFIXES, type ReverseDnsVerifier } from './seoReverseDns';
import type { AddressVerdict } from './seoBotRanges';

/** verified — адрес подтверждён диапазонами или обратным DNS; header — вендор не даёт способа, считаем по заголовку. */
export type CrawlKind = 'verified' | 'header';
export interface CrawlPair { readonly bot: string; readonly path: string; readonly kind: CrawlKind }

const MAX_PENDING = 200;
const MAX_ATTEMPTS = 3;

interface Pending { readonly bot: string; readonly path: string; readonly address: string; attempts: number }

interface State {
  readonly pairs: Map<string, CrawlPair>;
  readonly fresh: CrawlPair[];
  readonly pending: Pending[];
  readonly pages: ReadonlySet<string>;
  readonly reverseDns: ReverseDnsVerifier;
}

const keyOf = (bot: string, path: string) => `${bot}\u0000${path}`;

function addPair(state: State, pair: CrawlPair): void {
  const known = state.pairs.get(keyOf(pair.bot, pair.path));
  if (known && (known.kind === 'verified' || pair.kind === 'header')) return;
  state.pairs.set(keyOf(pair.bot, pair.path), pair);
  state.fresh.push(pair);
}

async function checkPending(state: State, item: Pending): Promise<'done' | 'retry'> {
  const suffixes = REVERSE_DNS_SUFFIXES[item.bot];
  if (!suffixes) return 'done';
  const verdict = await state.reverseDns.verify(item.address, suffixes);
  if (verdict === 'yes') addPair(state, { bot: item.bot, path: item.path, kind: 'verified' });
  return verdict === 'unknown' ? 'retry' : 'done';
}

async function drain(state: State): Promise<void> {
  const batch = state.pending.splice(0, state.pending.length);
  await Promise.all(batch.map(async (item) => {
    if ((await checkPending(state, item)) === 'retry' && item.attempts + 1 < MAX_ATTEMPTS && state.pending.length < MAX_PENDING) {
      state.pending.push({ ...item, attempts: item.attempts + 1 });
    }
  }));
}

export interface CrawlObservation {
  readonly bot: string;
  readonly path: string;
  readonly status: number;
  readonly verdict: AddressVerdict;
  readonly address: string | undefined;
}

function observe(state: State, input: CrawlObservation): void {
  if (input.status !== 200 || !state.pages.has(input.path)) return;
  if (input.bot === 'other' || input.bot === 'ambiguous') return;
  if (state.pairs.get(keyOf(input.bot, input.path))?.kind === 'verified') return;
  if (input.verdict === 'yes') return addPair(state, { bot: input.bot, path: input.path, kind: 'verified' });
  if (!REVERSE_DNS_SUFFIXES[input.bot]) return addPair(state, { bot: input.bot, path: input.path, kind: 'header' });
  if (!input.address || state.pending.length >= MAX_PENDING) return;
  if (state.pending.some((item) => item.bot === input.bot && item.path === input.path)) return;
  state.pending.push({ bot: input.bot, path: input.path, address: input.address, attempts: 0 });
  void drain(state);
}

/**
 * B906: какие основные страницы какой робот получил с ответом 200. Хранится в памяти слота; в журнал уходят
 * только пары «робот × путь из списка основных страниц». Адрес живёт в очереди проверки до результата.
 */
export function createCrawlCoverage(options: { mainPages: readonly string[]; reverseDns: ReverseDnsVerifier }) {
  const state: State = {
    pairs: new Map(), fresh: [], pending: [], pages: new Set(options.mainPages), reverseDns: options.reverseDns,
  };
  return {
    mainPages: options.mainPages,
    /** Вызывается на каждом ответе; быстро, проверка адреса уходит в фон. */
    observe: (input: CrawlObservation): void => observe(state, input),
    /** Повтор проверок, которые не удались (сеть, таймаут). */
    retryPending: (): Promise<void> => drain(state),
    takeNew: (): CrawlPair[] => state.fresh.splice(0, state.fresh.length),
    all: (): CrawlPair[] => [...state.pairs.values()],
    pendingCount: (): number => state.pending.length,
  };
}

export type CrawlCoverage = ReturnType<typeof createCrawlCoverage>;
