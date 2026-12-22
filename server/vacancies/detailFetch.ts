import { readBounded } from './boundedBody';
import type { DetailFormat } from './detailTextSources';

export const DETAIL_TIMEOUT_MS = 20_000;
const USER_AGENT = 'Mozilla/5.0 (compatible; openqareer/1.0; +https://openqareer.com)';
const ACCEPT: Readonly<Record<DetailFormat, string>> = {
  json: 'application/json',
  html: 'text/html,application/xhtml+xml',
};

export interface WorkdayDetailResponse {
  readonly status: number;
  readonly payload?: unknown;
  /** Вместо ответа Cloudflare прислал проверку «вы не бот». */
  readonly challenged?: true;
}

/** Площадка просит остановиться: 429, проверка Cloudflare или 403 там, где он значит то же. */
export function asksToWait(response: WorkdayDetailResponse, backoffOn403: boolean): boolean {
  return (
    response.challenged === true ||
    response.status === 429 ||
    (response.status === 403 && backoffOn403)
  );
}

/** `payload` — разобранный JSON для `json` и строка страницы для `html`. */
export type WorkdayDetailFetch = (
  url: string,
  format: DetailFormat,
) => Promise<WorkdayDetailResponse>;

export function createDetailFetch(timeoutMs: number = DETAIL_TIMEOUT_MS): WorkdayDetailFetch {
  return async (url, format) => {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: ACCEPT[format] },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      await res.body?.cancel().catch(() => undefined);
      return res.headers.get('cf-mitigated') === 'challenge'
        ? { status: res.status, challenged: true }
        : { status: res.status };
    }
    const body = await readBounded(res);
    return {
      status: res.status,
      payload: format === 'json' ? (JSON.parse(body) as unknown) : body,
    };
  };
}

export const fetchWorkdayDetail: WorkdayDetailFetch = createDetailFetch();
