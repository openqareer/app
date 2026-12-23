import { AsyncLocalStorage } from 'node:async_hooks';
import { SOURCE_LANGUAGE, type CabinetLanguage } from '../../shared/i18n/language';

/**
 * Язык текущего запроса, без каталогов переводов. Отдельный файл, потому что его читают и фоновые
 * процессы: импорт `requestLanguage.ts` клал по 3 МБ переводов в каждый их бандл, и 23.12 архив
 * выпуска перестал проходить на сервер.
 */
export interface LanguageContext {
  language: CabinetLanguage;
}

export const languageContext = new AsyncLocalStorage<LanguageContext>();

/** Язык, на котором `t()` отвечает в этом запросе. */
export function requestLanguage(): CabinetLanguage {
  return languageContext.getStore()?.language ?? SOURCE_LANGUAGE;
}

/** Выполняет `read` на заданном языке: для текста, который сохраняется, а не показывается. */
export function inLanguage<T>(language: CabinetLanguage, read: () => T): T {
  return languageContext.run({ language }, read);
}
