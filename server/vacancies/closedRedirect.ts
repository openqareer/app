import type { LinkProbeOutcome } from './linkLivenessProbe';

/** B911: о закрытой вакансии эти площадки отвечают переходом на доску с меткой. */
const CLOSED_MARKS = [
  { host: /^(?:job-boards|boards)(?:\.eu)?\.greenhouse\.io$/iu, param: 'error' },
  { host: /^apply\.workable\.com$/iu, param: 'not_found' },
];

/** Страница объявления Pinpoint, в том числе на домене работодателя. */
const PINPOINT_PATH = /^\/[a-z]{2}\/postings\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\/?$/iu;

export function isPinpointPosting(url: string): boolean {
  return URL.canParse(url) && PINPOINT_PATH.test(new URL(url).pathname);
}

/** Закрытое объявление Pinpoint переводит на главную своего же сайта. */
function redirectsHome(url: string, location: string): boolean {
  if (!isPinpointPosting(url) || !URL.canParse(location, url)) return false;
  const to = new URL(location, url);
  return to.host === new URL(url).host && to.pathname === '/' && to.search === '';
}

/** Куда CareerPlug переносит доски партнёров; адрес там начинается с того же имени доски. */
const CAREERPLUG_PARTNERS = [
  'apscareerportal.com',
  'careinhomesjobs.com',
  'otrecruit.com',
  'r365hire.com',
  'sfagentjobs.com',
];
const CAREERPLUG_JOB = /^\/jobs\/\d+\/?$/u;

/**
 * Закрытая вакансия перенесённой доски уходит на корень партнёрского домена, а номер, которого
 * у доски нет, — на общий список `app.careerplug.com/jobs`.
 */
export function redirectsOffBoard(url: string, location: string): boolean {
  if (!URL.canParse(url) || !URL.canParse(location, url)) return false;
  const from = new URL(url);
  const to = new URL(location, from);
  const board = /^([a-z0-9-]+)\.careerplug\.com$/u.exec(from.hostname)?.[1];
  if (!board || !CAREERPLUG_JOB.test(from.pathname)) return false;
  if (to.hostname === 'app.careerplug.com') return /^\/jobs\/?$/u.test(to.pathname);
  if (to.pathname !== '/') return false;
  return CAREERPLUG_PARTNERS.some((domain) => to.hostname === `${board}.${domain}`);
}

/** Метка принимается только на том же хосте и на корне доски, где была вакансия. */
function redirectsToClosedMark(url: string, location: string): boolean {
  try {
    const from = new URL(url);
    const to = new URL(location, from);
    const mark = CLOSED_MARKS.find(({ host }) => host.test(from.hostname));
    if (!mark || to.host !== from.host || to.searchParams.get(mark.param) !== 'true') return false;
    const [board] = from.pathname.split('/').filter(Boolean);
    const target = to.pathname.split('/').filter(Boolean);
    return target.length === 1 && target[0]!.toLowerCase() === board?.toLowerCase();
  } catch {
    return false;
  }
}

const WORKABLE_SHORT = /^https:\/\/apply\.workable\.com\/j\/([0-9a-z]+)\/?$/iu;

/** `/j/{код}` Workable сначала отдаёт адрес с именем доски; ответ о вакансии даёт уже он. */
function workableBoardUrl(url: string, location: string | undefined): string | undefined {
  const code = WORKABLE_SHORT.exec(url)?.[1];
  if (!code || !location) return undefined;
  const to = new URL(location, url);
  const [, marker, found, ...rest] = to.pathname.split('/').filter(Boolean);
  const same = marker === 'j' && found?.toLowerCase() === code.toLowerCase() && rest.length === 0;
  return same && to.host === new URL(url).host ? to.href : undefined;
}

/** GET объявления; явное закрытие переходом возвращается готовым ответом. */
export async function askPage(
  url: string,
  get: (url: string) => Promise<Response>,
): Promise<{ readonly page: Response; readonly closed?: LinkProbeOutcome }> {
  let asked = url;
  let page = await get(url);
  const boardUrl = workableBoardUrl(url, page.headers.get('location') ?? undefined);
  if (boardUrl) {
    asked = boardUrl;
    page = await get(boardUrl);
  }
  const location = page.headers.get('location');
  const closed =
    location && (redirectsToClosedMark(asked, location) || redirectsHome(asked, location));
  if (!location || !closed) return { page };
  return { page, closed: { status: page.status, location, pageSignal: 'closed' } };
}
