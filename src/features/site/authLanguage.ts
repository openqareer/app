import { rememberSiteLanguage } from './siteLanguageCookie';

/**
 * B874: страницы входа под `/en` говорят по-английски. Словарь B845 подключается до
 * первой отрисовки; кука `oq_lang` уходит вместе с запросами, и сервер отвечает письмами
 * и ошибками на том же языке.
 */
export async function prepareAuthLanguage(): Promise<void> {
  rememberSiteLanguage('en');
  const { activateEnglish } = await import('../i18n/englishDictionary');
  activateEnglish();
  document.documentElement.lang = 'en';
}
