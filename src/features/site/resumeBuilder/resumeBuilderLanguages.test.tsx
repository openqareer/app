// @vitest-environment jsdom
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { createTranslator, setTranslatorSource } from '../../../../shared/i18n/t';
import type { TranslatedLanguage } from '../../../../shared/i18n/language';
import { SITE_LANGUAGES } from '../../../../shared/siteLanguages';
import { DICTIONARIES } from '../../i18n/dictionaries';
import { ResumeBuilderPage } from './ResumeBuilderPage';

const TRANSLATED = SITE_LANGUAGES.filter((language) => language.code !== 'ru');

async function renderIn(htmlLang: TranslatedLanguage | 'ru'): Promise<Element> {
  if (htmlLang !== 'ru') {
    const { messages } = await DICTIONARIES[htmlLang]();
    const translator = createTranslator(htmlLang, messages);
    setTranslatorSource(() => translator);
  }
  const host = document.createElement('div');
  host.innerHTML = renderToStaticMarkup(<ResumeBuilderPage onNavigate={() => {}} />);
  setTranslatorSource(null);
  return host;
}

/** Блоки и поля страницы без шапки и подвала. */
function outline(page: Element) {
  return [...page.querySelector('main')!.querySelectorAll(':scope > section, :scope > nav')].map(
    (section) => ({
      block: section.className,
      fields: section.querySelectorAll('input, select, textarea').length,
      buttons: section.querySelectorAll('button').length,
    }),
  );
}

afterEach(() => setTranslatorSource(null));

describe('B919: конструктор резюме на языках сайта', () => {
  it('открыт на всех языках', () => {
    const closed = TRANSLATED.filter(
      (language) => !language.translatedPaths.includes('/tools/resume'),
    ).map((language) => language.code);
    expect(closed).toEqual([]);
  });

  it.each(TRANSLATED)('$code: те же блоки, поля и кнопки, что по-русски', async ({ htmlLang }) => {
    const russian = outline(await renderIn('ru'));
    expect(outline(await renderIn(htmlLang as TranslatedLanguage))).toEqual(russian);
  });

  it.each(TRANSLATED)('$code: нет русских букв и hh.ru', async ({ htmlLang }) => {
    const main = (await renderIn(htmlLang as TranslatedLanguage)).querySelector('main')!;
    expect(main.outerHTML).not.toMatch(/[а-яё]/iu);
    expect(main.outerHTML).not.toMatch(/hh\.ru/iu);
  });

  it.each(TRANSLATED)(
    '$code: ссылки ведут только на страницы языка',
    async ({ code, htmlLang }) => {
      const page = await renderIn(htmlLang as TranslatedLanguage);
      const internal = [...page.querySelectorAll('main a')]
        .map((a) => a.getAttribute('href') ?? '')
        .filter((href) => href.startsWith('/'));
      expect(internal.length).toBeGreaterThan(0);
      expect(
        internal.filter((href) => !new RegExp(`^/${code}(?:[/?#]|$)`, 'u').test(href)),
      ).toEqual([]);
    },
  );

  it('русская страница по-прежнему ведёт в каталог вакансий', async () => {
    const page = await renderIn('ru');
    const links = [...page.querySelectorAll('main a')].map((a) => a.getAttribute('href'));
    expect(links).toContain('/vacancies');
  });
});
