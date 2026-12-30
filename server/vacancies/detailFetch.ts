import { readBounded, refusedResponse } from './boundedBody';
import type { DetailFormat } from './detailTextSources';
import { fetchJobPage } from './jobPageFetch';
import { isPaycomRefusal } from './platforms/paycomRefusal';
import { fetchPublicHops } from './publicSiteFetch';

export const DETAIL_TIMEOUT_MS = 20_000;
const USER_AGENT = 'Mozilla/5.0 (compatible; openqareer/1.0; +https://openqareer.com)';
const HTML = 'text/html,application/xhtml+xml';
const ACCEPT: Readonly<Record<DetailFormat, string>> = {
  json: 'application/json',
  html: HTML,
  page: HTML,
  public: HTML,
};

export interface WorkdayDetailResponse {
  readonly status: number;
  readonly payload?: unknown;
  /** Вместо ответа Cloudflare прислал проверку «вы не бот». */
  readonly challenged?: true;
  /** Правила обхода сайта запрещают эту страницу: запроса не было. */
  readonly disallowed?: true;
  /** B974: по содержимому это список вакансий, а не вакансия. */
  readonly listPage?: true;
  /** `Crawl-delay` сайта, мс. */
  readonly crawlDelayMs?: number;
}

/** Площадка просит остановиться: 429, проверка Cloudflare или 403 там, где он значит то же. */
export function asksToWait(response: WorkdayDetailResponse, backoffOn403: boolean): boolean {
  return (
    response.challenged === true ||
    response.status === 429 ||
    (response.status === 403 && backoffOn403)
  );
}

/** `payload` — разобранный JSON для `json` и строка страницы для `html` и `public`, текст вакансии для `page`. */
export type WorkdayDetailFetch = (
  url: string,
  format: DetailFormat,
) => Promise<WorkdayDetailResponse>;

export function createDetailFetch(timeoutMs: number = DETAIL_TIMEOUT_MS): WorkdayDetailFetch {
  return async (url, format) => {
    const headers = { 'User-Agent': USER_AGENT, Accept: ACCEPT[format] };
    if (format === 'page') return fetchJobPage(url, headers, timeoutMs);
    const send = format === 'public' ? fetchPublicHops : fetch;
    const res = await send(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return refusedResponse(res);
    const body = await readBounded(res);
    // Отказ по месту запроса — то же, что 403: площадку не спрашивают, отметку не ставят.
    if (format !== 'json' && isPaycomRefusal(body)) return { status: 403 };
    return {
      status: res.status,
      payload: format === 'json' ? (JSON.parse(body) as unknown) : body,
    };
  };
}

export const fetchWorkdayDetail: WorkdayDetailFetch = createDetailFetch();
