import { FeedHttpError } from './feedClient';

/** B886: от начала одного запроса к площадке до начала следующего, запросы по одному. */
export const MCF_MIN_GAP_MS = 3_000;
/** Дочитывание первых страниц после последней: дальше обход не считается полным. */
export const HEAD_MAX_PAGES = 20;
const RETRIES = 2;
const MIN_REFUSAL_HOLD_MS = 60 * 60 * 1000;
/** Чужой заголовок не останавливает обход насовсем. */
export const MAX_REFUSAL_HOLD_MS = 48 * 60 * 60 * 1000;

/** Площадка отказала (429, 403): сколько не спрашивать. Прочие сбои не держат. */
export function refusalHoldMs(error: unknown, nowMs: number): number | undefined {
  if (!(error instanceof FeedHttpError)) return undefined;
  if (error.statusCode !== 429 && error.statusCode !== 403) return undefined;
  const raw = error.headers?.get('retry-after')?.trim();
  const seconds = Number(raw);
  const asked = Number.isFinite(seconds) ? seconds * 1_000 : Date.parse(raw!) - nowMs;
  return Math.min(MAX_REFUSAL_HOLD_MS, Math.max(MIN_REFUSAL_HOLD_MS, asked || 0));
}

/** Отказ 4xx — ответ площадки, повторять его нечем. */
function retryable(error: unknown): boolean {
  return !(error instanceof FeedHttpError) || error.statusCode >= 500;
}

export interface PacedClient {
  getJson(url: string): Promise<unknown>;
  pause(ms: number): Promise<void>;
}

/** Темп и повторы обхода; клиент под ним сам не повторяет. */
export function pacedClient(client: PacedClient, now: () => number): PacedClient {
  let nextStartAt = 0;
  const paced = async (url: string): Promise<unknown> => {
    const wait = nextStartAt - now();
    if (wait > 0) await client.pause(wait);
    nextStartAt = now() + MCF_MIN_GAP_MS;
    return client.getJson(url);
  };
  return {
    async getJson(url) {
      for (let attempt = 0; ; attempt += 1) {
        try {
          return await paced(url);
        } catch (error) {
          if (attempt >= RETRIES || !retryable(error)) throw error;
        }
      }
    },
    pause: (ms) => client.pause(ms),
  };
}
