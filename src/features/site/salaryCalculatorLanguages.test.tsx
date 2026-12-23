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
  EXTRA_CALC_COUNTRIES,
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
      // Исключение: кнопки стран. На других языках стран семнадцать, по-русски тринадцать.
      buttons: [...section.querySelectorAll('button:not(.ps-fold-more)')].filter(
        (button) => !button.closest('[aria-labelledby="sc-cc"], [aria-labelledby="sc-cc2"]'),
      ).length,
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
      for (const country of [...CALC_COUNTRIES, ...EXTRA_CALC_COUNTRIES]) {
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

  it.each(TRANSLATED)('$code: у второй страны в сравнении видна её оговорка', async (language) => {
    const page = await renderIn(language.htmlLang as TranslatedLanguage);
    // Пометку читаем на том же языке, что и страница.
    await speak(language.htmlLang as TranslatedLanguage);
    // Второй по умолчанию идёт США, а на странице США — Германия.
    const second = calcCountry(language.code === 'en' ? 'DE' : 'US')!;
    expect(page.querySelector('.sc-compare-body')!.textContent).toContain(second.note);
  });

  it.each(TRANSLATED)('$code: в пометке Франции сказано про CEHR', async ({ htmlLang }) => {
    await speak(htmlLang as TranslatedLanguage);
    expect(calcCountry('FR')!.note).toContain('CEHR');
  });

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
    // Блока инструментов на главной языка нет — крошка на него не рисуется.
    expect(internal).not.toContain(`/${code}#tools`);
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
    // На языковой странице к тринадцати добавлены США, Испания, Бразилия и Франция.
    expect(calcCountries('DE')).toHaveLength(17);
    expect(calcCountries('DE').map((c) => c.code)).toEqual(expect.arrayContaining(['RU', 'BY']));
  });

  it('в шкале подсвечена ступень расчёта по умолчанию', () => {
    // Германия: 60 000 € в год дают облагаемый доход в зоне 24–42 %; США: 96 000 $ — 22 %.
    expect(calcHomeScale('DE').bands[calcHomeScale('DE').current]!.rate).toMatch(/^24/u);
    expect(calcHomeScale('US').bands[calcHomeScale('US').current]!.rate).toMatch(/^22/u);
  });

  it('страна расчёта берётся по языку', () => {
    expect(
      (['ru', 'en', 'de', 'es', 'pt-br', 'fr'] as const).map((code) => calcHome(code)),
    ).toEqual(['RU', 'US', 'DE', 'ES', 'BR', 'FR']);
  });

  it('калькулятор открыт на всех языках сайта', () => {
    const closed = SITE_LANGUAGES.filter(
      (language) => !language.translatedPaths.includes('/tools/salary-calculator'),
    ).map((language) => language.code);
    expect(closed).toEqual([]);
  });

  it('на русской странице прежние тринадцать стран, на других страна языка первой', () => {
    expect(calcCountries('RU').map((c) => c.code)).toEqual(
      expect.not.arrayContaining(['US', 'ES', 'BR', 'FR']),
    );
    expect(calcCountries('RU')).toHaveLength(13);
    for (const home of ['US', 'DE', 'ES', 'BR', 'FR'] as const) {
      const codes = calcCountries(home).map((c) => c.code);
      expect(codes[0]).toBe(home);
      expect(new Set(codes).size).toBe(17);
    }
  });

  it('шкала ставок и вопросы есть у каждой страны языка', () => {
    const bands = (['US', 'DE', 'ES', 'BR', 'FR'] as const).map((home) => {
      expect(calcHomeFaq(home)).toHaveLength(6);
      expect(calcHomeScale(home).source.url).toMatch(/^https:\/\//u);
      return calcHomeScale(home).bands.length;
    });
    expect(bands).toEqual([7, 5, 6, 5, 5]);
  });
});
