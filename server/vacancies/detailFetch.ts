import { readBounded } from './boundedBody';
import type { DetailFormat } from './detailTextSources';
import { fetchJobPage } from './jobPageFetch';

export const DETAIL_TIMEOUT_MS = 20_000;
const USER_AGENT = 'Mozilla/5.0 (compatible; openqareer/1.0; +https://openqareer.com)';
const HTML = 'text/html,application/xhtml+xml';
const ACCEPT: Readonly<Record<DetailFormat, string>> = {
  json: 'application/json',
  html: HTML,
  page: HTML,
};

export interface WorkdayDetailResponse {
  readonly status: number;
  readonly payload?: unknown;
  /** Правила обхода сайта запрещают эту страницу: запроса не было. */
  readonly disallowed?: true;
  /** `Crawl-delay` сайта, мс. */
  readonly crawlDelayMs?: number;
}

/** `payload` — разобранный JSON для `json` и строка страницы для `html`, текст вакансии для `page`. */
export type WorkdayDetailFetch = (
  url: string,
  format: DetailFormat,
) => Promise<WorkdayDetailResponse>;

export function createDetailFetch(timeoutMs: number = DETAIL_TIMEOUT_MS): WorkdayDetailFetch {
  return async (url, format) => {
    const headers = { 'User-Agent': USER_AGENT, Accept: ACCEPT[format] };
    if (format === 'page') return fetchJobPage(url, headers, timeoutMs);
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) {
      await res.body?.cancel().catch(() => undefined);
      return { status: res.status };
    }
    const body = await readBounded(res);
    return {
      status: res.status,
      payload: format === 'json' ? (JSON.parse(body) as unknown) : body,
    };
  };
}

export const fetchWorkdayDetail: WorkdayDetailFetch = createDetailFetch();
