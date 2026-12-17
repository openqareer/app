import { createContext, useContext } from 'react';
import { SITE_LANGUAGES, type SiteLanguage } from '../../../shared/siteLanguages';

/** Адрес страницы при пререндере, где `window` нет; в браузере берётся из адресной строки. */
export const SitePathContext = createContext<string | null>(null);

/** Список языков; подменяется только в тестах и снимках. */
export const SiteLanguageListContext = createContext<readonly SiteLanguage[]>(SITE_LANGUAGES);

export function useSitePath(): string {
  const fixed = useContext(SitePathContext);
  return fixed ?? (typeof window === 'undefined' ? '/' : window.location.pathname);
}

export function useSiteLanguageList(): readonly SiteLanguage[] {
  return useContext(SiteLanguageListContext);
}
