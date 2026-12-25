/**
 * B911: закрытая вакансия SuccessFactors отвечает 200, заголовок страницы остаётся прежним, а на
 * месте описания стоит одна строка. HEAD об этом не говорит, поэтому страница читается целиком.
 */
const POSTING_PATH = /\/job\/[^/]+\/\d+(?:-[a-z]{2}_[A-Z]{2})?\/?$/u;

export function isSuccessFactorsPosting(url: string): boolean {
  return URL.canParse(url) && POSTING_PATH.test(new URL(url).pathname);
}

/** Надпись бывает дальше первых 64 КБ (замер 25.12: 70 КБ из 125). */
export const SUCCESSFACTORS_PAGE_LIMIT = 256 * 1024;

/**
 * Надпись — всё содержимое блока вакансии. Те же слова внутри описания открытой вакансии
 * закрытием не считаются.
 */
const CLOSED_BLOCK =
  /<div class="job">\s*<p>\s*(?:<strong>\s*)?(?:Sorry, this position has been filled|[^<]{0,120}?this opportunity is no longer available)\.?\s*(?:<\/strong>\s*)?<\/p>\s*(?:<div>\s*<\/div>\s*)?<\/div>/iu;

export const saysPositionFilled = (html: string): boolean => CLOSED_BLOCK.test(html);
