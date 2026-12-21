import { promises as nodeDns } from 'node:dns';

// c-ares, не пул потоков libuv: зависший запрос нельзя оставить занимать потоки приложения.
const resolver = new nodeDns.Resolver({ timeout: 1_500, tries: 1 });

export type DnsVerdict = 'yes' | 'no' | 'unknown';

export interface DnsClient {
  reverse(address: string): Promise<string[]>;
  lookup(host: string): Promise<{ address: string }[]>;
}

/** Суффиксы имён, которые вендор указывает для проверки своих роботов обратным DNS с прямой сверкой. */
export const REVERSE_DNS_SUFFIXES: Readonly<Record<string, readonly string[]>> = {
  Googlebot: ['.googlebot.com', '.google.com'],
  Applebot: ['.applebot.apple.com'],
  YandexBot: ['.yandex.ru', '.yandex.net', '.yandex.com'],
  YandexAdditional: ['.yandex.ru', '.yandex.net', '.yandex.com'],
  Bingbot: ['.search.msn.com'],
};

const noData = (error: unknown) => ['ENODATA', 'ENOTFOUND'].includes((error as { code?: string }).code ?? '');
async function resolveAll(host: string): Promise<{ address: string }[]> {
  const found: string[] = [];
  const results = await Promise.allSettled([resolver.resolve4(host), resolver.resolve6(host)]);
  for (const result of results) {
    if (result.status === 'fulfilled') found.push(...result.value);
    else if (!noData(result.reason)) throw result.reason;
  }
  if (found.length === 0) throw Object.assign(new Error('no address'), { code: 'ENOTFOUND' });
  return found.map((address) => ({ address }));
}

const systemDns: DnsClient = {
  reverse: (address) => resolver.reverse(address),
  lookup: resolveAll,
};

const normalise = (address: string) => (address.startsWith('::ffff:') ? address.slice(7) : address).toLowerCase();

export interface ReverseDnsOptions {
  readonly dns?: DnsClient;
  readonly timeoutMs?: number;
  readonly concurrency?: number;
  readonly ttlMs?: number;
  readonly now?: () => number;
}

/**
 * Обратный DNS вне пути ответа: предел времени и число одновременных запросов; результат «да/нет» кэшируется
 * по адресу, сбой (таймаут, DNS недоступен) — «unknown» и не кэшируется, это не подделка. Адрес в кэше —
 * только в памяти процесса, в журнал не попадает.
 */
export function createReverseDnsVerifier(options: ReverseDnsOptions = {}) {
  const dns = options.dns ?? systemDns;
  const timeoutMs = options.timeoutMs ?? 2_000;
  const concurrency = options.concurrency ?? 4;
  const ttlMs = options.ttlMs ?? 24 * 3_600_000;
  const now = options.now ?? Date.now;
  const cache = new Map<string, { hosts: readonly string[]; expires: number }>();
  const unknownUntil = new Map<string, number>();
  const UNKNOWN_TTL_MS = 60_000;
  const MAX_CACHE = 5_000;
  let running = 0;
  const waiting: Array<() => void> = [];

  const withTimeout = <T,>(promise: Promise<T>): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        // Отменяем незавершённые запросы c-ares: лимит параллельности не обходится зависшим сервером.
        if (!options.dns) resolver.cancel();
        reject(new Error('dns timeout'));
      }, timeoutMs);
      promise.then(
        (value) => { clearTimeout(timer); resolve(value); },
        (error: unknown) => { clearTimeout(timer); reject(error); },
      );
    });

  async function slot<T>(work: () => Promise<T>): Promise<T> {
    if (running >= concurrency) await new Promise<void>((resolve) => waiting.push(resolve));
    running += 1;
    try { return await work(); } finally {
      running -= 1;
      waiting.shift()?.();
    }
  }

  async function confirmedHosts(address: string): Promise<readonly string[]> {
    const names = await withTimeout(dns.reverse(address));
    const confirmed: string[] = [];
    for (const name of names.slice(0, 3)) {
      const forward = await withTimeout(dns.lookup(name));
      if (forward.some((entry) => normalise(entry.address) === address)) confirmed.push(name.toLowerCase().replace(/\.$/u, ''));
    }
    return confirmed;
  }

  return {
    async verify(rawAddress: string, suffixes: readonly string[]): Promise<DnsVerdict> {
      const address = normalise(rawAddress);
      const cached = cache.get(address);
      if (!cached && (unknownUntil.get(address) ?? 0) > now()) return 'unknown';
      let hosts: readonly string[];
      if (cached && cached.expires > now()) hosts = cached.hosts;
      else {
        try {
          hosts = await slot(() => confirmedHosts(address));
        } catch (error) {
          // ENOTFOUND — у адреса нет имени: это ответ «нет»; остальное (таймаут, SERVFAIL) — «не проверен».
          const code = (error as { code?: string }).code;
          if (code !== 'ENOTFOUND' && code !== 'ENODATA') {
            if (unknownUntil.size >= MAX_CACHE) unknownUntil.clear();
            unknownUntil.set(address, now() + UNKNOWN_TTL_MS);
            return 'unknown';
          }
          hosts = [];
        }
        if (cache.size >= MAX_CACHE) cache.clear();
        cache.set(address, { hosts, expires: now() + ttlMs });
      }
      return hosts.some((host) => suffixes.some((suffix) => host.endsWith(suffix))) ? 'yes' : 'no';
    },
  };
}

export type ReverseDnsVerifier = ReturnType<typeof createReverseDnsVerifier>;
