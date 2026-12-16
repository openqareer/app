/**
 * B873: ключ ссылки вакансии — один для новой склейки, догона и разбиения. Номер вакансии
 * часто живёт в запросе или после решётки (ADP, Paycor, Taleo, UltiPro, маршруты SPA):
 * без них одна ссылка притягивала всю площадку. Отбрасываются только известные метки
 * перехода, незнакомый параметр остаётся частью ссылки.
 */

const TRACKING_PARAM =
  /^(?:utm_.*|source|src|lang|locale|l|rcm_site_locale|gclid|fbclid|yclid|msclkid|mc_cid|mc_eid|_ga|_gl|_hsenc|_hsmi|_ts|_s\.crb|jsessionid|trk|trackingid|refid|referrer|lever-source|lever-origin|gh_src|jobsite|jobpipeline|rb|iis|iisn|tz|tzname|jbsrc|codes|posteddate|indeed-apply-token|cmpid|~)$/u;

/** `ref` бывает номером вакансии: это метка, только когда номера в значении нет. */
const TRACKING_WITHOUT_NUMBER = /^ref$/u;

/** Якоря разделов страницы. Прочее после решётки — маршрут, в нём бывает номер. */
const PAGE_ANCHOR =
  /^(?:apply|jobs|careers|positions|open-positions|openings|main|main-content|content|top|form|formfooter|jobs-overview|careers-jobs|-.*|job_boards\..*)$/u;

function isTracking(pair: string): boolean {
  const at = pair.indexOf('=');
  const name = (at < 0 ? pair : pair.slice(0, at)).replace(/%5f/gu, '_');
  if (TRACKING_PARAM.test(name)) return true;
  return TRACKING_WITHOUT_NUMBER.test(name) && !/\d{3}/u.test(at < 0 ? '' : pair.slice(at + 1));
}

/** Значимые параметры по алфавиту: порядок в ссылке ничего не значит. */
function keptQuery(query: string): string {
  return query
    .split('&')
    .filter((pair) => pair !== '' && !isTracking(pair))
    .sort()
    .join('&');
}

function keptAnchor(hash: string): string {
  const [route = '', query = ''] = hash.split(/\?(.*)/su);
  if (route === '' || PAGE_ANCHOR.test(route)) return '';
  const kept = keptQuery(query);
  return `#${route}${kept ? `?${kept}` : ''}`;
}

export function normalizeUrl(url: string): string {
  const text = url.trim().replace(/&amp;/giu, '&').toLowerCase();
  const hashAt = text.indexOf('#');
  const beforeHash = hashAt < 0 ? text : text.slice(0, hashAt);
  const queryAt = beforeHash.indexOf('?');
  const base = (queryAt < 0 ? beforeHash : beforeHash.slice(0, queryAt)).replace(/\/$/u, '');
  const query = queryAt < 0 ? '' : keptQuery(beforeHash.slice(queryAt + 1));
  const anchor = hashAt < 0 ? '' : keptAnchor(text.slice(hashAt + 1));
  return `${base}${query ? `?${query}` : ''}${anchor}`;
}

/** Вид ключей, записанных до B873: по нему ещё лежат строки `vacancy_cluster_keys`. */
export function strippedUrlKey(url: string): string {
  return url
    .trim()
    .replace(/[?#].*$/su, '')
    .replace(/\/$/u, '')
    .toLowerCase();
}

/** Сайт, в ссылке которого есть номер: под ним разные ссылки — разные записи. */
function numberedSite(key: string): string | undefined {
  const found = /^https?:\/\/([^/?#]+)([^]*)$/u.exec(key);
  return found && /\d/u.test(found[2]!) ? found[1] : undefined;
}

export function isOtherNumberOnSameSite(a: string, b: string): boolean {
  if (a === b) return false;
  const site = numberedSite(a);
  return site !== undefined && site === numberedSite(b);
}

/** Пара «доска + номер вакансии на ней». */
export interface BoardNumber {
  readonly sourceId: string;
  readonly externalId: string;
}

export function boardNumberOf(source: {
  readonly sourceId?: string;
  readonly externalId?: string;
}): BoardNumber | undefined {
  return source.sourceId && source.externalId
    ? { sourceId: source.sourceId, externalId: source.externalId }
    : undefined;
}

/** Есть ли среди источников другой номер той же доски. */
export function sourcesHoldOtherNumber(
  sources: readonly { readonly sourceId?: string; readonly externalId?: string }[],
  record: BoardNumber,
): boolean {
  return sources.some(
    (source) =>
      source.sourceId === record.sourceId &&
      Boolean(source.externalId) &&
      source.externalId !== record.externalId,
  );
}

/** То же по ключам членства записанного представителя (`доска:номер`). */
export function membersHoldOtherNumber(members: ReadonlySet<string>, record: BoardNumber): boolean {
  const board = `${record.sourceId}:`;
  const own = `${board}${record.externalId}`;
  for (const member of members) if (member !== own && member.startsWith(board)) return true;
  return false;
}
