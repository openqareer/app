// @vitest-environment jsdom
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { createTranslator, setTranslatorSource } from '../../../shared/i18n/t';
import type { TranslatedLanguage } from '../../../shared/i18n/language';
import {
  CALC_COUNTRIES,
  calcCountries,
  calcCountry,
  formatCalcMoney,
  primaryCountries,
} from '../../../shared/salaryCalculator';
import { SITE_LANGUAGES } from '../../../shared/siteLanguages';
import { DICTIONARIES } from '../i18n/dictionaries';
import { SalaryCalculatorPage } from './SalaryCalculatorPage';
import { calcHome, calcHomeFaq, calcHomeScale } from './salaryCalculatorHome';

const TRANSLATED = SITE_LANGUAGES.filter((language) => language.code !== 'ru');

async function speak(htmlLang: TranslatedLanguage): Promise<void> {
  const { messages } = await DICTIONARIES[htmlLang]();
  const translator = createTranslator(htmlLang, messages);
  setTranslatorSource(() => translator);
}

async function renderIn(htmlLang: TranslatedLanguage | 'ru'): Promise<Element> {
  if (htmlLang !== 'ru') await speak(htmlLang);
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

  it.each(TRANSLATED)(
    '$code: ни у одной страны нет кириллицы в названии, пометке и деньгах',
    async ({ htmlLang }) => {
      await speak(htmlLang as TranslatedLanguage);
      for (const country of CALC_COUNTRIES) {
        const shown = [
          country.label,
          country.note,
          country.symbol,
          formatCalcMoney(1000, country),
        ].join(' ');
        expect(shown, country.code).not.toMatch(/[а-яё]/iu);
      }
    },
  );

  it('по-русски узбекские суммы записаны как раньше', () => {
    expect(calcCountry('UZ')!.symbol).toBe('сум');
    expect(formatCalcMoney(1000, calcCountry('UZ')!)).toContain('сум');
  });

  it.each(TRANSLATED)('$code: в main нет ссылок без префикса языка', async ({ code, htmlLang }) => {
    const page = await renderIn(htmlLang as TranslatedLanguage);
    const internal = [...page.querySelectorAll('main a')]
      .map((a) => a.getAttribute('href') ?? '')
      .filter((href) => href.startsWith('/'));
    expect(internal.length).toBeGreaterThan(0);
    // B874: блок инструментов есть на главной каждого языка, и крошка ведёт на него.
    expect(internal).toContain(`/${code}#tools`);
    // Главная языка — `/de`, без косой черты на конце.
    expect(internal.filter((href) => !new RegExp(`^/${code}(?:[/?#]|$)`, 'u').test(href))).toEqual(
      [],
    );
  });

  it.each(TRANSLATED)(
    '$code: пока каталога на языке нет, главная кнопка ведёт на регистрацию',
    async ({ code, htmlLang }) => {
      const page = await renderIn(htmlLang as TranslatedLanguage);
      const button = page.querySelector('main .sc-out a.sc-btn')!;
      expect(button.getAttribute('href')).toBe(`/${code}/signup?from=calc`);
    },
  );

  it.each(TRANSLATED)('$code: в «Что дальше» не меньше двух карточек', async ({ htmlLang }) => {
    const page = await renderIn(htmlLang as TranslatedLanguage);
    expect(page.querySelectorAll('main .sc-hint a').length).toBeGreaterThanOrEqual(2);
  });

  it('русская страница ведёт в каталог, переезд и зарплаты, как раньше', async () => {
    const page = await renderIn('ru');
    const links = [...page.querySelectorAll('main a')].map((a) => a.getAttribute('href'));
    expect(page.querySelector('main .sc-out a.sc-btn')!.getAttribute('href')).toBe('/vacancies');
    expect(links).toContain('/tools/relocation');
    expect(
      [...page.querySelectorAll('main .sc-hint a')].map((a) => a.getAttribute('href')),
    ).toEqual([
      '/salaries/accountant',
      '/salaries/germany',
      '/tools/relocation',
      '/signup?from=calc',
    ]);
  });

  it('на языковой странице своя страна первая, Россия и Беларусь только в полном списке', () => {
    const codes = (home: 'RU' | 'DE' | 'GB') => primaryCountries(home).map((c) => c.code);
    expect(codes('DE')).toEqual(['DE', 'GB', 'CY', 'AE', 'ME', 'RS']);
    expect(codes('GB')).toEqual(['GB', 'DE', 'CY', 'AE', 'ME', 'RS']);
    expect(codes('RU')).toEqual(['RU', 'DE', 'CY', 'RS', 'AE', 'GE']);
    expect(calcCountries('RU')).toBe(CALC_COUNTRIES);
    expect(calcCountries('DE')).toHaveLength(CALC_COUNTRIES.length);
    expect(calcCountries('DE').map((c) => c.code)).toEqual(expect.arrayContaining(['RU', 'BY']));
  });

  it('в шкале подсвечена ступень расчёта по умолчанию', () => {
    // Германия: 60 000 € в год дают облагаемый доход в зоне 24–42 %; Великобритания: 40 %.
    expect(calcHomeScale('DE').bands[calcHomeScale('DE').current]!.rate).toMatch(/^24/u);
    expect(calcHomeScale('GB').bands[calcHomeScale('GB').current]!.rate).toMatch(/^40/u);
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
