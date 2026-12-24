/**
 * B886: страницы этих площадок отвечают 200 и на снятое объявление. Закрытие видно по
 * карточке в открытом API: 404.
 */
const EURES_PAGE = 'https://europa.eu/eures/portal/jv-se/jv-details/';
const EURES_CARD = 'https://europa.eu/eures/api/jv-searchengine/public/jv/id/';
const JOBTECH_PAGE = 'https://arbetsformedlingen.se/platsbanken/annonser/';
const JOBTECH_CARD = 'https://jobsearch.api.jobtechdev.se/ad/';

export function platformCardUrl(url: string): string | undefined {
  if (url.startsWith(EURES_PAGE)) {
    const id = url.slice(EURES_PAGE.length).split('?')[0] ?? '';
    return `${EURES_CARD}${encodeURIComponent(decodeURIComponent(id))}?requestLang=en`;
  }
  if (url.startsWith(JOBTECH_PAGE)) return `${JOBTECH_CARD}${url.slice(JOBTECH_PAGE.length)}`;
  return undefined;
}
