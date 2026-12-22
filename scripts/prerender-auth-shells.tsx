import { mkdir, writeFile } from 'node:fs/promises';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TranslatedHeader } from '../src/features/site/AuthSiteFrame';
import { PublicHeader } from '../src/features/site/PublicSiteChrome';
import { DICTIONARIES } from '../src/features/i18n/dictionaries';
import { TRANSLATED_AUTH_LANGUAGES } from '../shared/authLanguagePath';
import type { TranslatedLanguage } from '../shared/i18n/language';
import { createTranslator, setTranslatorSource } from '../shared/i18n/t';
import { siteLanguage } from '../shared/siteLanguages';

/** Шапка страницы на её языке; словарь действует только на время отрисовки. */
async function headerMarkup(language: 'ru' | (typeof TRANSLATED_AUTH_LANGUAGES)[number]) {
  let header: React.ReactElement = <PublicHeader onNavigate={() => {}} signedIn={false} />;
  if (language !== 'ru') {
    const htmlLang = siteLanguage(language).htmlLang as TranslatedLanguage;
    const { messages } = await DICTIONARIES[htmlLang]();
    const translator = createTranslator(htmlLang, messages);
    setTranslatorSource(() => translator);
    header = <TranslatedHeader language={language} />;
  }
  const markup = renderToStaticMarkup(<div className="ps ps-auth">{header}</div>);
  setTranslatorSource(null);
  return markup;
}

/**
 * B845: сброс пароля, подтверждение почты, вход из приложения и страницы входа на других языках
 * показывали до загрузки приложения русский лендинг из index.html. Здесь остаются фон и шапка
 * на языке страницы. Заголовок и описание переведённых страниц ставит сервер.
 */
export async function writeAuthShells(
  distDirectory: string,
  documentWith: (markup: string) => string,
): Promise<void> {
  for (const language of ['ru', ...TRANSLATED_AUTH_LANGUAGES] as const) {
    const prefix = language === 'ru' ? '' : `${language}/`;
    await mkdir(`${distDirectory}/${prefix}`, { recursive: true });
    await writeFile(
      `${distDirectory}/${prefix}auth-shell.html`,
      documentWith(await headerMarkup(language)),
    );
  }
}
