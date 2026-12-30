/**
 * B998: страница проверки или ошибки самого Cloudflare узнаётся по признакам страницы. Слово
 * «cloudflare» и служебный скрипт `challenge-platform` есть и на обычных страницах.
 */
const HTML_PAGE = /<(?:!doctype html|html)\b/iu;
const CHALLENGE_TITLE =
  /<title[^>]*>\s*(?:just a moment|attention required|access denied|verify (?:you are human|your browser))/iu;
const CHALLENGE_MARK = /_cf_chl_opt|cf-error-details|challenge-error-text|recaptcha required/iu;

export const isChallengePage = (body: string): boolean =>
  HTML_PAGE.test(body.slice(0, 1_000)) && (CHALLENGE_TITLE.test(body) || CHALLENGE_MARK.test(body));

/** Проверка вместо страницы — отказ: не пустой список и не «доски нет». */
export const challengeError = (): Error =>
  Object.assign(new Error('vacancy_source_unreachable: challenge'), { statusCode: 403 });
