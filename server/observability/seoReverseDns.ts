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

const UNKNOWN_TTL_MS = 60_000;
const MAX_CACHE = 5_000;

function createWithTimeout(timeoutMs: number, cancelResolver: boolean) {
  return <T,>(promise: Promise<T>): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        // Отменяем незавершённые запросы c-ares: лимит параллельности не обходится зависшим сервером.
        if (cancelResolver) resolver.cancel();
        reject(new Error('dns timeout'));
      }, timeoutMs);
      promise.then(
        (value) => { clearTimeout(timer); resolve(value); },
        (error: unknown) => { clearTimeout(timer); reject(error); },
      );
    });
}

function createLimiter(concurrency: number) {
  let running = 0;
  const waiting: Array<() => void> = [];
  return async <T,>(work: () => Promise<T>): Promise<T> => {
    if (running >= concurrency) await new Promise<void>((resolve) => waiting.push(resolve));
    running += 1;
    try { return await work(); } finally {
      running -= 1;
      waiting.shift()?.();
    }
  };
}

async function confirmedHosts(dns: DnsClient, address: string, within: ReturnType<typeof createWithTimeout>): Promise<readonly string[]> {
  const names = await within(dns.reverse(address));
  const confirmed: string[] = [];
  for (const name of names.slice(0, 3)) {
    const forward = await within(dns.lookup(name));
    if (forward.some((entry) => normalise(entry.address) === address)) confirmed.push(name.toLowerCase().replace(/\.$/u, ''));
  }
  return confirmed;
}

/**
 * Обратный DNS вне пути ответа: предел времени и число одновременных запросов; результат «да/нет» кэшируется
 * по адресу, сбой (таймаут, DNS недоступен) — «unknown», запоминается на минуту и не считается подделкой.
 * Адрес в кэше — только в памяти процесса, в журнал не попадает.
 */
export function createReverseDnsVerifier(options: ReverseDnsOptions = {}) {
  const dns = options.dns ?? systemDns;
  const ttlMs = options.ttlMs ?? 24 * 3_600_000;
  const now = options.now ?? Date.now;
  const within = createWithTimeout(options.timeoutMs ?? 2_000, !options.dns);
  const limited = createLimiter(options.concurrency ?? 4);
  const cache = new Map<string, { hosts: readonly string[]; expires: number }>();
  const unknownUntil = new Map<string, number>();

  async function hostsFor(address: string): Promise<readonly string[] | null> {
    const cached = cache.get(address);
    if (cached && cached.expires > now()) return cached.hosts;
    if ((unknownUntil.get(address) ?? 0) > now()) return null;
    let hosts: readonly string[] = [];
    try {
      hosts = await limited(() => confirmedHosts(dns, address, within));
    } catch (error) {
      // ENOTFOUND/ENODATA — у адреса нет имени: ответ «нет»; остальное (таймаут, SERVFAIL) — «не проверен».
      const code = (error as { code?: string }).code;
      if (code !== 'ENOTFOUND' && code !== 'ENODATA') {
        if (unknownUntil.size >= MAX_CACHE) unknownUntil.clear();
        unknownUntil.set(address, now() + UNKNOWN_TTL_MS);
        return null;
      }
    }
    if (cache.size >= MAX_CACHE) cache.clear();
    cache.set(address, { hosts, expires: now() + ttlMs });
    return hosts;
  }

  return {
    async verify(rawAddress: string, suffixes: readonly string[]): Promise<DnsVerdict> {
      const hosts = await hostsFor(normalise(rawAddress));
      if (!hosts) return 'unknown';
      return hosts.some((host) => suffixes.some((suffix) => host.endsWith(suffix))) ? 'yes' : 'no';
    },
  };
}

export type ReverseDnsVerifier = ReturnType<typeof createReverseDnsVerifier>;
