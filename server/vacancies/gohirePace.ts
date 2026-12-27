import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { parseRetryAfterMs } from './hhSearchTransport';
import { pacedPlatformOf } from './pacedPlatforms';
import { inStage } from './syncStages';

/**
 * B911: около 500 запросов подряд хватило, чтобы jobs.gohire.io стал отвечать 429. Запрос раз в
 * 3 с на все доски; после 403 или 429 хост отдыхает, сколько просит `Retry-After`, но не меньше
 * часа. Память службы: перезапуск паузу забывает.
 */
export const GOHIRE_GAP_MS = 3_000;
export const GOHIRE_REST_MS = 3_600_000;
const REST_MAX_MS = 24 * 3_600_000;
const REQUEST_TIMEOUT_MS = 30_000;

/** Хост отдыхает: запрос не отправлялся. */
export class GohireResting extends Error {
  constructor() {
    super('gohire_resting');
  }
}

export interface GohireClock {
  readonly now?: () => number;
  readonly sleep?: (ms: number) => Promise<void>;
}

export class GohirePace {
  private nextAt = 0;
  private restUntil = 0;

  resting(nowMs: number): boolean {
    return this.restUntil > nowMs;
  }

  async request(
    url: string,
    headers: Record<string, string>,
    fetchImpl: typeof fetch,
    clock: GohireClock,
  ): Promise<Response> {
    const now = clock.now ?? Date.now;
    const sleep =
      clock.sleep ?? ((ms: number) => new Promise<void>((done) => setTimeout(done, ms)));
    if (this.resting(now())) throw new GohireResting();
    const at = Math.max(now(), this.nextAt);
    this.nextAt = at + GOHIRE_GAP_MS;
    const wait = at - now();
    if (wait > 0) await inStage('queue_paced', () => sleep(wait));
    if (this.resting(now())) throw new GohireResting();
    const signal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
    const response = await fetchImpl(url, { headers, signal });
    if (response.status === 403 || response.status === 429) {
      const asked = parseRetryAfterMs(response.headers.get('retry-after'), now()) ?? 0;
      this.restUntil = now() + Math.min(REST_MAX_MS, Math.max(GOHIRE_REST_MS, asked));
    }
    return response;
  }
}

/** Один на процесс: чтение идёт в главном потоке, и очередь источников видит ту же паузу. */
export const gohirePace = new GohirePace();

/** Пока jobs.gohire.io отдыхает после отказа, его доски ждут своей очереди. */
export function hostResting(source: VacancySourceConfig, nowMs: number): boolean {
  return gohirePace.resting(nowMs) && pacedPlatformOf(source.targetUrl) === 'gohire.io';
}
