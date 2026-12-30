/**
 * B886: страницы этих площадок отвечают 200 и на снятое объявление. Закрытие видно по
 * карточке в открытом API: 404.
 */
const EURES_PAGE = 'https://europa.eu/eures/portal/jv-se/jv-details/';
const EURES_CARD = 'https://europa.eu/eures/api/jv-searchengine/public/jv/id/';
const JOBTECH_PAGE = 'https://arbetsformedlingen.se/platsbanken/annonser/';
const JOBTECH_CARD = 'https://jobsearch.api.jobtechdev.se/ad/';

/**
 * Площадки, где закрытие называет ответ самой страницы. Срок `validThrough` не снимает: замер
 * 24.12 — у Shine с прошедшим сроком отклик открыт, у остальных прошедших сроков не нашлось.
 * Замер делался GET-запросом, поэтому HEAD к этим страницам не идёт.
 */
const POSTING_PAGES = [
  'https://www.shine.com/jobs/',
  'https://www.xing.com/jobs/',
  'https://www.jobs.ch/en/vacancies/',
  // Снятую Catho переадресует на список, JobKorea отвечает 404.
  'https://www.catho.com.br/vagas/',
  'https://www.jobkorea.co.kr/Recruit/GI_Read/',
];

const SARAMIN_VIEW = /^https:\/\/www\.saramin\.co\.kr\/zf_user\/jobs\/relay\/view\?rec_idx=(\d+)$/;

/** Карточка Saramin без `Referer` отвечает 404 на любой номер, поэтому он шлётся всегда. */
export function saraminCard(url: string): { url: string; referer: string } | undefined {
  const id = SARAMIN_VIEW.exec(url)?.[1];
  return id
    ? {
        url: `https://www.saramin.co.kr/zf_user/jobs/relay/view-ajax?rec_idx=${id}&rec_seq=0`,
        referer: 'https://www.saramin.co.kr/zf_user/jobs/list/job-category',
      }
    : undefined;
}

const JOBKOREA_PAGE = 'https://www.jobkorea.co.kr/Recruit/GI_Read/';

/** Страницы, где закрытую называет сама площадка; надпись стоит не в начале страницы. */
export const namesClosed = (url: string): boolean =>
  saraminCard(url) !== undefined || url.startsWith(JOBKOREA_PAGE);

/**
 * Надпись JobKorea «закрыто» ищется по всей странице и может стоять в тексте открытой вакансии:
 * она не даёт считать страницу открытой, но и не снимает — снимает 404.
 */
export const closedTextRetires = (url: string): boolean => !url.startsWith(JOBKOREA_PAGE);

/** Saramin гасит кнопку отклика, JobKorea пишет «закрыто» (замер 24.12). */
export const saysClosed = (url: string, html: string): boolean =>
  html.includes(saraminCard(url) ? 'sri_btn_expired' : '마감되었습니다');

export const isPostingPage = (url: string): boolean =>
  POSTING_PAGES.some((prefix) => url.startsWith(prefix));

/** InHire отдаёт 200 с пустой оболочкой на любой адрес; карточку называет API с именем доски. */
const INHIRE_PAGE =
  /^https:\/\/([a-z0-9-]+)\.inhire\.app\/vagas\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})(?:[/?]|$)/i;
const INHIRE_CARD = 'https://api.inhire.app/job-posts/public/pages/';

export function platformCardHeaders(url: string): Record<string, string> {
  const board = INHIRE_PAGE.exec(url)?.[1];
  return board ? { 'X-Tenant': board.toLowerCase() } : {};
}

export function platformCardUrl(url: string): string | undefined {
  const inhire = INHIRE_PAGE.exec(url)?.[2];
  if (inhire) return `${INHIRE_CARD}${inhire}`;
  if (url.startsWith(EURES_PAGE)) {
    const id = url.slice(EURES_PAGE.length).split('?')[0] ?? '';
    return `${EURES_CARD}${encodeURIComponent(decodeURIComponent(id))}?requestLang=en`;
  }
  if (url.startsWith(JOBTECH_PAGE)) return `${JOBTECH_CARD}${url.slice(JOBTECH_PAGE.length)}`;
  return undefined;
}
