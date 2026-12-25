/**
 * B911: общий темп запросов к хосту — один запрос в 2 с на настоящий хост, сколько бы досок на нём
 * ни было. 403, 429 и `Retry-After` ставят хост на паузу.
 */
export const HOST_GAP_MS = 2_000;
export const HOST_PAUSE_MS = 10 * 60_000;
const HOST_PAUSE_MAX_MS = 6 * 3_600_000;
const REQUEST_TIMEOUT_MS = 8_000;

export interface HostPaceOptions {
  readonly fetchImpl?: typeof fetch;
  readonly now?: () => number;
  readonly sleep?: (ms: number) => Promise<void>;
}

function retryAfterMs(value: string | null, nowMs: number): number {
  if (!value) return 0;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1_000);
  const at = Date.parse(value);
  return Number.isNaN(at) ? 0 : Math.max(0, at - nowMs);
}

export class HostPace {
  private readonly nextAt = new Map<string, number>();
  private readonly pausedUntil = new Map<string, number>();
  private readonly fetchImpl: typeof fetch;
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;
  /** Отказы 403/429 с запуска: в отчёт такта идёт разница. */
  refusals = 0;

  constructor(options: HostPaceOptions = {}) {
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.now = options.now ?? Date.now;
    this.sleep = options.sleep ?? ((ms) => new Promise((done) => setTimeout(done, ms)));
  }

  paused(host: string): boolean {
    return (this.pausedUntil.get(host) ?? 0) > this.now();
  }

  pausedHosts(): string[] {
    return [...this.pausedUntil.keys()].filter((host) => this.paused(host));
  }

  private async slot(host: string): Promise<void> {
    const at = Math.max(this.now(), this.nextAt.get(host) ?? 0);
    this.nextAt.set(host, at + HOST_GAP_MS);
    const wait = at - this.now();
    if (wait > 0) await this.sleep(wait);
  }

  /** `fetch` с темпом; срок ответа отсчитывается после ожидания слота. */
  readonly fetch: typeof fetch = async (input, init) => {
    const host = new URL(input instanceof Request ? input.url : String(input)).host;
    await this.slot(host);
    if (this.paused(host)) throw new Error('host_paused');
    const response = await this.fetchImpl(input, {
      ...init,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (response.status === 403 || response.status === 429) {
      this.refusals += 1;
      const asked = retryAfterMs(response.headers.get('retry-after'), this.now());
      const pause = Math.min(HOST_PAUSE_MAX_MS, Math.max(HOST_PAUSE_MS, asked));
      this.pausedUntil.set(host, this.now() + pause);
    }
    return response;
  };
}
