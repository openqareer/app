import type { TranslatedAuthLanguage } from '../../../shared/authLanguagePath';
import { DICTIONARIES } from '../i18n/dictionaries';
import { activateDictionary } from '../i18n/activateDictionary';
import { markLoadedLanguage } from '../i18n/interfaceLanguage';
import { rememberSiteLanguage } from './siteLanguageCookie';

/**
 * B874: страницы входа под `/en` и `/de` говорят на своём языке. Словарь B845 подключается до
 * первой отрисовки. Серверу язык страницы передаёт заголовок `X-OpenQareer-Page-Language`
 * (его ставит клиент API по `html lang`), и письма с ошибками приходят на том же языке.
 * Кука `oq_lang` нужна другому: при регистрации она подсказывает язык нового аккаунта.
 */
export async function prepareAuthLanguage(language: TranslatedAuthLanguage): Promise<void> {
  rememberSiteLanguage(language);
  const { messages } = await DICTIONARIES[language]();
  activateDictionary(language, messages);
  document.documentElement.lang = language;
  markLoadedLanguage(language);
}
