import type { TranslatedAuthLanguage } from '../../../shared/authLanguagePath';
import { DICTIONARIES } from '../i18n/dictionaries';
import { activateDictionary } from '../i18n/activateDictionary';
import { markLoadedLanguage } from '../i18n/interfaceLanguage';
import { siteLanguage } from '../../../shared/siteLanguages';
import type { TranslatedLanguage } from '../../../shared/i18n/language';
import { rememberSiteLanguage } from './siteLanguageCookie';

/**
 * B874: страницы входа под префиксом языка говорят на своём языке. Словарь B845 подключается до
 * первой отрисовки. Серверу язык страницы передаёт заголовок `X-OpenQareer-Page-Language`
 * (его ставит клиент API по `html lang`), и письма с ошибками приходят на том же языке.
 * Кука `oq_lang` нужна другому: при регистрации она подсказывает язык нового аккаунта.
 */
export async function prepareAuthLanguage(language: TranslatedAuthLanguage): Promise<void> {
  const htmlLang = siteLanguage(language).htmlLang as TranslatedLanguage;
  rememberSiteLanguage(htmlLang);
  const { messages } = await DICTIONARIES[htmlLang]();
  activateDictionary(htmlLang, messages);
  document.documentElement.lang = htmlLang;
  markLoadedLanguage(htmlLang);
}
