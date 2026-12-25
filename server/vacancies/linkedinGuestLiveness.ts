import {
  budgetedFetch,
  LinkedinPaused,
  type LinkedinConsumer,
  type LinkedinGuestBudget,
} from './linkedinGuestBudget';
import { LINKEDIN_HEADERS } from './linkedinGuestSource';
import type { LivenessVerdict } from './selectionLiveness';

/**
 * B797: закрытое объявление LinkedIn отвечает 200, поэтому проверка ссылки его не видит
 * (прод 30.11: 11 из 25 в верхе подборки закрыты). Читается гостевая страница объявления.
 */
export type LinkedinLivenessProbe = (
  url: string,
  note?: (evidence: LinkedinGoneEvidence) => void,
) => Promise<LivenessVerdict>;

/** Что именно сказало «снята»: знак на странице или код ответа (B911). */
export type LinkedinGoneEvidence = 'closed_marker' | 'http_404' | 'http_410';

const POSTING_URL = 'https://www.linkedin.com/jobs-guest/jobs/api/jobPosting/';
const POSTING_ID = /^https:\/\/(?:[a-z]+\.)?linkedin\.com\/jobs\/view\/(?:[^/?#]*-)?(\d+)/u;
const CLOSED_MARKER = 'closed-job__flavor--closed';
const CARD_MARKER = 'top-card-layout';
const TIMEOUT_MS = 20_000;

export function createLinkedinLivenessProbe(
  budget: LinkedinGuestBudget,
  linkedinFetch: typeof fetch = fetch,
  consumer: LinkedinConsumer = 'guest',
): LinkedinLivenessProbe {
  const read = budgetedFetch(budget, consumer, (input, init) =>
    // Срок отсчитывается от запроса: ожидание слота бюджета в него не входит.
    linkedinFetch(input, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) }),
  );
  return async (url, note) => {
    const id = POSTING_ID.exec(url)?.[1];
    if (!id) return 'unknown';
    try {
      const response = await read(`${POSTING_URL}${id}`, { headers: { ...LINKEDIN_HEADERS } });
      if (response.status === 404 || response.status === 410) {
        note?.(response.status === 404 ? 'http_404' : 'http_410');
        return 'gone';
      }
      if (response.status === 429 || response.status === 999) {
        const refusal = { event: 'platform-refusal', platform: 'linkedin', code: response.status };
        console.warn(JSON.stringify(refusal));
        return 'refused';
      }
      if (!response.ok) return 'unknown';
      const body = await response.text();
      if (body.includes(CLOSED_MARKER)) {
        note?.('closed_marker');
        return 'gone';
      }
      if (body.includes(CARD_MARKER)) return 'open';
      // Страница входа вместо объявления — площадка не хочет отвечать (B911).
      return body.includes('authwall') ? 'refused' : 'unknown';
    } catch (error: unknown) {
      // Пауза бюджета — не ответ об объявлении: очередь не тратится. Сбой сети — повтор через час.
      return error instanceof LinkedinPaused ? 'blocked' : 'unknown';
    }
  };
}
