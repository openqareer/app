/**
 * B919: инструменты на других языках — те же страницы приложения, отрисованные со словарём
 * языка: те же блоки, поля и кнопки, скрипт приложения на месте.
 */
import { writeFile } from 'node:fs/promises';
import type { TranslatedLanguage } from '../shared/i18n/language';
import { createTranslator, setTranslatorSource } from '../shared/i18n/t';
import {
  localizedDocumentFile,
  SITE_LANGUAGES,
  SOURCE_SITE_LANGUAGE,
  type SiteLanguageCode,
} from '../shared/siteLanguages';
import { DICTIONARIES } from '../src/features/i18n/dictionaries';

export interface LocalizedTool {
  /** Русский адрес инструмента. */
  readonly path: string;
  /** Готовый документ страницы; вызывается, пока действует словарь языка. */
  readonly document: (code: SiteLanguageCode) => string;
}

export async function writeLocalizedTools(
  distDirectory: string,
  tools: readonly LocalizedTool[],
): Promise<void> {
  for (const { code, htmlLang, translatedPaths } of SITE_LANGUAGES) {
    if (code === SOURCE_SITE_LANGUAGE) continue;
    const translated = tools.filter((tool) => translatedPaths.includes(tool.path));
    if (!translated.length) continue;
    const language = htmlLang as TranslatedLanguage;
    const { messages } = await DICTIONARIES[language]();
    const translator = createTranslator(language, messages);
    setTranslatorSource(() => translator);
    try {
      for (const tool of translated) {
        await writeFile(
          `${distDirectory}/${localizedDocumentFile(code, tool.path)}`,
          tool.document(code),
        );
      }
    } finally {
      setTranslatorSource(null);
    }
  }
}
