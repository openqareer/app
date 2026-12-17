import { LANGUAGE_COOKIE } from '../../../shared/i18n/language';

const ONE_YEAR_SECONDS = 31_536_000;

/** Явный выбор человека; кабинет читает ту же куку при регистрации. */
export function rememberSiteLanguage(htmlLang: string): void {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${LANGUAGE_COOKIE}=${htmlLang}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax${secure}`;
}

export function hasSiteLanguageChoice(): boolean {
  return document.cookie.split('; ').some((pair) => pair.startsWith(`${LANGUAGE_COOKIE}=`));
}
