import { LANGUAGE_COOKIE } from '../../../shared/i18n/language';
import { SITE_CHOICE_COOKIE } from '../../../shared/siteLanguages';

const ONE_YEAR_SECONDS = 31_536_000;

function remember(name: string, value: string): void {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${name}=${value}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax${secure}`;
}

/** Язык страницы, на которой человек оказался; кабинет читает эту куку при регистрации. */
export function rememberSiteLanguage(htmlLang: string): void {
  remember(LANGUAGE_COOKIE, htmlLang);
}

/** Язык, который человек выбрал сам: по нему `/` открывает главную на этом языке. */
export function rememberChosenLanguage(htmlLang: string): void {
  rememberSiteLanguage(htmlLang);
  remember(SITE_CHOICE_COOKIE, htmlLang);
}

export function hasSiteLanguageChoice(): boolean {
  return document.cookie.split('; ').some((pair) => pair.startsWith(`${LANGUAGE_COOKIE}=`));
}
