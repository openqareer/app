import { readBoundedText } from '../connectors/readBoundedJson';
import { fetchPublicHops, isPublicTarget } from './publicSiteFetch';
import { withRequestTimeout } from './requestTimeout';

/** B761: срок на запрос вместе с телом. */
const PAGE_READ_TIMEOUT_MS = 45_000;
const MAX_CORPORATE_HTML_BYTES = 8 * 1024 * 1024;

const BROWSER_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.8,*/*;q=0.7',
  'Accept-Language': 'en-US,en;q=0.9,ru;q=0.8',
  'Cache-Control': 'no-cache',
};

const PAGE_GONE_STATUSES: ReadonlySet<number> = new Set([404, 410]);

/** Страница сайта: пустая строка, если её больше нет; отказ и обрыв — ошибка, а не пустая страница. */
export async function readCorporateHtml(targetUrl: string): Promise<string> {
  // Имя не нашлось или ведёт во внутреннюю сеть: страница не прочитана, запроса нет.
  if (!(await isPublicTarget(targetUrl))) throw new Error('company_site_host_not_public');
  // Тело читается под тем же сроком: после снятия таймера оборвать его нечем.
  const page = await withRequestTimeout(PAGE_READ_TIMEOUT_MS, async (signal) => {
    const res = await fetchPublicHops(targetUrl, { headers: BROWSER_HEADERS, signal });
    return res.ok
      ? { html: await readBoundedText(res, MAX_CORPORATE_HTML_BYTES) }
      : { status: res.status };
  });
  if (page.html !== undefined) return page.html;
  if (PAGE_GONE_STATUSES.has(page.status)) return '';
  throw new Error(`company_site_page_unreadable: ${page.status}`);
}

/** То же чтение там, где отказ страницы и её отсутствие ведут к одному и тому же. */
export function fetchCorporateHtml(targetUrl: string): Promise<string> {
  return readCorporateHtml(targetUrl).catch(() => '');
}
