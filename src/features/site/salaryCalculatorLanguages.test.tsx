// @vitest-environment jsdom
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { createTranslator, setTranslatorSource } from '../../../shared/i18n/t';
import type { TranslatedLanguage } from '../../../shared/i18n/language';
import { SITE_LANGUAGES } from '../../../shared/siteLanguages';
import { DICTIONARIES } from '../i18n/dictionaries';
import { SalaryCalculatorPage } from './SalaryCalculatorPage';
import { calcHome, calcHomeFaq, calcHomeScale } from './salaryCalculatorHome';

const TRANSLATED = SITE_LANGUAGES.filter((language) => language.code !== 'ru');

async function renderIn(htmlLang: TranslatedLanguage | 'ru'): Promise<Element> {
  if (htmlLang !== 'ru') {
    const { messages } = await DICTIONARIES[htmlLang]();
    const translator = createTranslator(htmlLang, messages);
    setTranslatorSource(() => translator);
  }
  const host = document.createElement('div');
  host.innerHTML = renderToStaticMarkup(<SalaryCalculatorPage onNavigate={() => {}} />);
  setTranslatorSource(null);
  return host;
}

/** Блоки, поля и кнопки страницы без шапки и подвала. */
function outline(page: Element) {
  const main = page.querySelector('main')!;
  return [...main.querySelectorAll(':scope > section, :scope > nav')]
    .filter((section) => !section.querySelector('#months'))
    .map((section) => ({
      block: section.className,
      headings: section.querySelectorAll('h1, h2, h3').length,
      fields: section.querySelectorAll('input, select, textarea').length,
      buttons: section.querySelectorAll('button:not(.ps-fold-more)').length,
      questions: section.querySelectorAll('details.sc-q').length,
      tables: section.querySelectorAll('table').length,
    }));
}

afterEach(() => setTranslatorSource(null));

describe('B919: калькулятор на языках сайта', () => {
  it.each(TRANSLATED)('$code: те же блоки, поля и кнопки, что по-русски', async ({ htmlLang }) => {
    const russian = outline(await renderIn('ru'));
    const translated = outline(await renderIn(htmlLang as TranslatedLanguage));
    // Исключения: помесячная таблица есть только у России (ставка растёт внутри года),
    // ссылки на разделы зарплат есть только по-русски (B921).
    expect(translated).toEqual(russian);
  });

  it.each(TRANSLATED)('$code: в тексте страницы нет русских букв', async ({ htmlLang }) => {
    const page = await renderIn(htmlLang as TranslatedLanguage);
    expect(page.querySelector('main')!.outerHTML).not.toMatch(/[а-яё]/iu);
  });

  it.each(TRANSLATED)('$code: ссылок на русские разделы зарплат нет', async ({ htmlLang }) => {
    const page = await renderIn(htmlLang as TranslatedLanguage);
    const links = [...page.querySelectorAll('main a')].map((a) => a.getAttribute('href') ?? '');
    expect(links.filter((href) => href.startsWith('/salaries'))).toEqual([]);
  });

  it('страна расчёта берётся по языку', () => {
    expect(calcHome('ru')).toBe('RU');
    expect(calcHome('de')).toBe('DE');
    expect(calcHome('en')).toBe('GB');
  });

  it('открыты только языки, для страны которых есть расчёт', () => {
    const open = SITE_LANGUAGES.filter((language) =>
      language.translatedPaths.includes('/tools/salary-calculator'),
    ).map((language) => language.code);
    expect(open).toEqual(['ru', 'en', 'de']);
  });

  it('шкала ставок и пример в вопросах считаются по данным налогов', () => {
    expect(calcHomeScale('DE').bands).toHaveLength(5);
    expect(calcHomeScale('GB').bands).toHaveLength(4);
    expect(calcHomeScale('GB').source.url).toContain('gov.uk');
    expect(calcHomeFaq('DE')).toHaveLength(6);
    expect(calcHomeFaq('GB')).toHaveLength(6);
  });
});
