// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTranslator, setTranslatorSource } from '../../../shared/i18n/t';
import type { TranslatedLanguage } from '../../../shared/i18n/language';
import { estimateRelocation } from '../../../shared/countryFit/relocationEstimate';
import { isEuMember } from '../../../shared/countryFit/mobilityData';
import { SITE_LANGUAGES } from '../../../shared/siteLanguages';
import { DICTIONARIES } from '../i18n/dictionaries';
import { RelocationPage } from './RelocationPage';
import { countryName } from './RelocationWizard';
import { formatDate, relocationExample, relocationLocale } from './relocationLanguage';
import { relocationCurrencies, relocationQuery } from './relocationQuery';

const TRANSLATED = SITE_LANGUAGES.filter((language) => language.code !== 'ru');
const EU_PERMITS =
  /Blue ?Card|Blaue Karte|Chancenkarte|carte bleue|tarjeta azul|make-it-in-germany/iu;
const RATES = { date: '2026-12-23', rubPerUnit: { USD: 80, EUR: 100, BRL: 16, GBP: 110 } };

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.scrollIntoView = () => {};

async function speak(htmlLang: string): Promise<void> {
  if (htmlLang === 'ru') return setTranslatorSource(null);
  const { messages } = await DICTIONARIES[htmlLang as TranslatedLanguage]();
  const translator = createTranslator(htmlLang as TranslatedLanguage, messages);
  setTranslatorSource(() => translator);
}

let mounted: { readonly host: HTMLElement; readonly root: Root } | undefined;

async function openPage(search = '', rates: unknown = null): Promise<HTMLElement> {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify({ data: rates }), { status: 200 })),
  );
  window.history.replaceState(null, '', `/${search}`);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(<RelocationPage onNavigate={() => {}} />));
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
  mounted = { host, root };
  return host.querySelector('main')!;
}

afterEach(async () => {
  if (mounted) {
    const { host, root } = mounted;
    await act(async () => root.unmount());
    host.remove();
    mounted = undefined;
  }
  vi.unstubAllGlobals();
  setTranslatorSource(null);
  window.history.replaceState(null, '', '/');
});

const answerTo = (main: HTMLElement, index: number): string =>
  main.querySelectorAll('.ps-faq details p')[index]!.textContent!;

describe('B919: блоки зависят от гражданства читателя', () => {
  it.each(TRANSLATED)(
    '$code: гражданину ЕС не называют разрешения внутри ЕС, своей страны среди направлений нет',
    async ({ htmlLang }) => {
      await speak(htmlLang);
      const own = relocationLocale().citizenship;
      const main = await openPage('', RATES);
      expect(relocationExample().countries).not.toContain(own);
      expect(answerTo(main, 2)).not.toContain(countryName(own));
      if (!isEuMember(own)) return;
      expect(main.textContent).not.toMatch(EU_PERMITS);
      expect(main.querySelectorAll('.rl-paths > div')).toHaveLength(3);
      expect(main.querySelector('.rl-answer')!.textContent).toContain('europa.eu');
      expect(main.querySelector('.rl-answer')!.textContent).toContain('gov.uk');
      expect(main.querySelectorAll('.ps-faq details')).toHaveLength(7);
    },
  );

  it.each(['en', 'pt-BR'])('%s: читателю вне ЕС пути названы как раньше', async (htmlLang) => {
    await speak(htmlLang);
    const main = await openPage('', RATES);
    expect(main.querySelector('.rl-paths')!.textContent).toMatch(EU_PERMITS);
  });

  it('en: читатель назвал гражданство ЕС — разрешения внутри ЕС пропадают со всех блоков', async () => {
    await speak('en');
    const answers = { ...relocationExample(), citizenship: 'DE', countries: ['GB', 'AE'] };
    const main = await openPage(relocationQuery(answers), RATES);
    expect(main.textContent).not.toMatch(EU_PERMITS);
    expect(answerTo(main, 2)).not.toContain('Germany');
  });
});

describe('B919: валюта идёт за языком страницы', () => {
  const CURRENCY = { ru: 'EUR', en: 'USD', de: 'EUR', es: 'EUR', fr: 'EUR', 'pt-br': 'BRL' };

  it.each(SITE_LANGUAGES)('$code: пример, список и анкета', async ({ code, htmlLang }) => {
    await speak(htmlLang);
    const expected = CURRENCY[code];
    expect(relocationExample().netCurrency).toBe(expected);
    expect(relocationCurrencies()).toContain(expected);
    const answers = { ...relocationExample(), netCurrency: expected };
    const main = await openPage(relocationQuery(answers), RATES);
    expect(main.querySelector('.rl-answers, .rl-wiz')).not.toBeNull();
  });

  it('сумма в долларах пересчитывается в евро по курсу, дата видна', async () => {
    await speak('en');
    const [germany] = estimateRelocation({ ...relocationExample(), countries: ['DE'] }, RATES);
    expect(germany!.money).toMatchObject({
      kind: 'gross',
      currency: 'EUR',
      netMonthly: 5_000,
      rateDate: '2026-12-23',
    });
    const inEuro = estimateRelocation({
      ...relocationExample(),
      countries: ['DE'],
      netMonthly: 4_000,
      netCurrency: 'EUR',
    })[0]!.money;
    expect((germany!.money as { grossMonthly: number }).grossMonthly).toBe(
      (inEuro as { grossMonthly: number }).grossMonthly,
    );
    const main = await openPage('', RATES);
    expect(main.querySelector('.rl-money')!.textContent).toContain(formatDate('2026-12-23'));
  });

  it.each(TRANSLATED)('$code: в статичной разметке нет вечной загрузки', async ({ htmlLang }) => {
    await speak(htmlLang);
    const html = renderToStaticMarkup(<RelocationPage onNavigate={() => {}} />);
    const host = document.createElement('div');
    host.innerHTML = html;
    for (const row of host.querySelectorAll('.rl-money')) {
      expect(row.textContent).not.toContain('…');
    }
  });

  it('курс ещё грузится или недоступен: чужой суммы вместо расчёта нет', () => {
    const answers = { ...relocationExample(), netCurrency: 'USD', countries: ['DE'] };
    expect(estimateRelocation(answers, 'loading')[0]!.money).toEqual({
      kind: 'other_currency',
      currency: 'EUR',
      pending: true,
    });
    expect(estimateRelocation(answers)[0]!.money).toEqual({
      kind: 'other_currency',
      currency: 'EUR',
    });
  });
});
