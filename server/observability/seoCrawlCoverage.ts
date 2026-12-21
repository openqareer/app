import { REVERSE_DNS_SUFFIXES, type ReverseDnsVerifier } from './seoReverseDns';
import type { AddressVerdict } from './seoBotRanges';

/** verified — адрес подтверждён диапазонами или обратным DNS; header — вендор не даёт способа, считаем по заголовку. */
export type CrawlKind = 'verified' | 'header';
export interface CrawlPair { readonly bot: string; readonly path: string; readonly kind: CrawlKind }

const MAX_PENDING = 200;
const MAX_ATTEMPTS = 3;

interface Pending { readonly bot: string; readonly path: string; readonly address: string; attempts: number }

/**
 * B906: какие основные страницы какой робот получил с ответом 200. Хранится в памяти слота; в журнал уходят
 * только пары «робот × путь из списка основных страниц». Адрес живёт в очереди проверки до результата.
 */
export function createCrawlCoverage(options: { mainPages: readonly string[]; reverseDns: ReverseDnsVerifier }) {
  const pages = new Set(options.mainPages);
  const pairs = new Map<string, CrawlPair>();
  const fresh: CrawlPair[] = [];
  const pending: Pending[] = [];
  const keyOf = (bot: string, path: string) => `${bot}\u0000${path}`;

  const add = (pair: CrawlPair) => {
    const key = keyOf(pair.bot, pair.path);
    const known = pairs.get(key);
    if (known && (known.kind === 'verified' || pair.kind === 'header')) return;
    pairs.set(key, pair);
    fresh.push(pair);
  };

  async function check(item: Pending): Promise<'done' | 'retry'> {
    const suffixes = REVERSE_DNS_SUFFIXES[item.bot];
    if (!suffixes) return 'done';
    const verdict = await options.reverseDns.verify(item.address, suffixes);
    if (verdict === 'yes') add({ bot: item.bot, path: item.path, kind: 'verified' });
    return verdict === 'unknown' ? 'retry' : 'done';
  }

  async function drain(): Promise<void> {
    const batch = pending.splice(0, pending.length);
    await Promise.all(batch.map(async (item) => {
      if ((await check(item)) === 'retry' && item.attempts + 1 < MAX_ATTEMPTS && pending.length < MAX_PENDING) {
        pending.push({ ...item, attempts: item.attempts + 1 });
      }
    }));
  }

  return {
    mainPages: options.mainPages,
    /** Вызывается на каждом ответе; быстро, проверка адреса уходит в фон. */
    observe(input: { bot: string; path: string; status: number; verdict: AddressVerdict; address: string | undefined }): void {
      if (input.status !== 200 || !pages.has(input.path)) return;
      if (input.bot === 'other' || input.bot === 'ambiguous') return;
      const known = pairs.get(keyOf(input.bot, input.path));
      if (known?.kind === 'verified') return;
      if (input.verdict === 'yes') return add({ bot: input.bot, path: input.path, kind: 'verified' });
      if (REVERSE_DNS_SUFFIXES[input.bot]) {
        if (!input.address || pending.length >= MAX_PENDING) return;
        if (pending.some((item) => item.bot === input.bot && item.path === input.path)) return;
        pending.push({ bot: input.bot, path: input.path, address: input.address, attempts: 0 });
        void drain();
        return;
      }
      add({ bot: input.bot, path: input.path, kind: 'header' });
    },
    /** Повтор проверок, которые не удались (сеть, таймаут). */
    retryPending: drain,
    takeNew(): CrawlPair[] {
      return fresh.splice(0, fresh.length);
    },
    all(): CrawlPair[] {
      return [...pairs.values()];
    },
    pendingCount: () => pending.length,
  };
}

export type CrawlCoverage = ReturnType<typeof createCrawlCoverage>;
