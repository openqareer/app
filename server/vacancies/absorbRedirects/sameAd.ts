import { oracleCard } from '../freehire/oracleBulkDetail';

/** Метки перехода; номер, повторённый параметром (`/job/12?gh_jid=12`), отбрасывается отдельно. */
const TRACKING = /^(utm_\w+|gclid|fbclid)$/iu;

/**
 * Объявление за ссылкой: узел Oracle и номер (сайты одного узла показывают одну вакансию) либо
 * адрес без меток перехода. Адрес без цифр бывает общей страницей вакансий и ничего не доказывает.
 */
function adKey(url: string): string | undefined {
  const oracle = oracleCard(url);
  if (oracle) return `${new URL(url).hostname}#${oracle.id}`;
  if (!URL.canParse(url)) return undefined;
  const { hostname, pathname, searchParams, hash } = new URL(url);
  const path = pathname.replace(/\/+$/u, '');
  const segments = path.split('/');
  const query = Array.from(searchParams)
    .filter(([name, value]) => !TRACKING.test(name) && !segments.includes(value))
    .map(([name, value]) => `${name}=${value}`)
    .sort()
    .join('&');
  const place = `${path}?${query}${hash}`;
  return /\d/u.test(place) ? `${hostname}${place}` : undefined;
}

/** B959: одна вакансия доказана номером или адресом объявления, а не похожим текстом. */
export function isSameAd(a: string | undefined, b: string | undefined): boolean {
  const key = a ? adKey(a) : undefined;
  return key !== undefined && b !== undefined && key === adKey(b);
}
