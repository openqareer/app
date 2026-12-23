// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { createTranslator, setTranslatorSource } from '../../../shared/i18n/t';
import type { TranslatedLanguage } from '../../../shared/i18n/language';
import { getCountryMobilityData } from '../../../shared/countryFit';
import {
  estimateRelocationCountry,
  pathSources,
  relocationProfile,
  requirementText,
} from '../../../shared/countryFit/relocationEstimate';
import { SITE_LANGUAGES } from '../../../shared/siteLanguages';
import { DICTIONARIES } from '../i18n/dictionaries';
import { RelocationPage } from './RelocationPage';
import { citizenshipOptions, destinationCountries, relocationExample } from './relocationLanguage';
import { parseRelocationQuery, relocationQuery } from './relocationQuery';

const TRANSLATED = SITE_LANGUAGES.filter((language) => language.code !== 'ru');
const CYRILLIC = /[а-яё]/iu;

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

async function speak(htmlLang: string): Promise<void> {
  if (htmlLang === 'ru') return setTranslatorSource(null);
  const { messages } = await DICTIONARIES[htmlLang as TranslatedLanguage]();
  const translator = createTranslator(htmlLang as TranslatedLanguage, messages);
  setTranslatorSource(() => translator);
}

function staticPage(): Element {
  const host = document.createElement('div');
  host.innerHTML = renderToStaticMarkup(<RelocationPage onNavigate={() => {}} />);
  return host;
}

/** Блоки, поля и кнопки страницы без шапки и подвала. */
function outline(page: Element) {
  return [...page.querySelector('main')!.querySelectorAll(':scope > section, :scope > nav')].map(
    (section) => ({
      block: section.className,
      headings: section.querySelectorAll('h1, h2, h3').length,
      fields: section.querySelectorAll('input, textarea, select').length,
      buttons: section.querySelectorAll('.rl-wf button, .rl-copy').length,
      questions: section.querySelectorAll('details').length,
      cards: section.querySelectorAll('article').length,
    }),
  );
}

// В jsdom прокрутки нет, а мастер после ответов прокручивает к результату.
Element.prototype.scrollIntoView = () => {};

const click = (element: Element) =>
  act(async () => {
    (element as HTMLElement).click();
  });

async function type(input: HTMLInputElement, value: string): Promise<void> {
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  await act(async () => {
    setValue.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

/** Проходит все шесть вопросов; возвращает разметку каждого шага и результата. */
async function walkWizard(): Promise<{ readonly screens: string[]; readonly address: string }> {
  window.history.replaceState(null, '', '/');
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(<RelocationPage onNavigate={() => {}} />));
  const screens: string[] = [];
  const all = (selector: string) => [...host.querySelectorAll(selector)];
  for (let step = 0; step < 6; step += 1) {
    screens.push(host.querySelector('main')!.outerHTML);
    for (const group of all('.rl-wiz [role="group"]')) {
      await click(group.querySelector('button')!);
    }
    const money = host.querySelector<HTMLInputElement>('.rl-money-in input');
    if (money) await type(money, '4000');
    await click(all('.rl-wf button')[1]!);
  }
  screens.push(host.querySelector('main')!.outerHTML);
  await act(async () => root.unmount());
  host.remove();
  return { screens, address: window.location.pathname };
}

afterEach(() => {
  setTranslatorSource(null);
  window.history.replaceState(null, '', '/');
});

describe('B919: страница переезда на языках сайта', () => {
  it.each(SITE_LANGUAGES)('$code: страница открыта', ({ translatedPaths }) => {
    expect(translatedPaths).toContain('/tools/relocation');
  });

  it.each(TRANSLATED)('$code: те же блоки, поля и кнопки, что по-русски', async ({ htmlLang }) => {
    const russian = outline(staticPage());
    await speak(htmlLang);
    expect(outline(staticPage())).toEqual(russian);
  });

  it.each(TRANSLATED)('$code: ссылки только своего языка', async ({ code, htmlLang }) => {
    await speak(htmlLang);
    const internal = [...staticPage().querySelectorAll('main a')]
      .map((a) => a.getAttribute('href') ?? '')
      .filter((href) => href.startsWith('/'));
    expect(internal.filter((href) => !new RegExp(`^/${code}(?:[/?#]|$)`, 'u').test(href))).toEqual(
      [],
    );
  });

  it.each(TRANSLATED)('$code: в «Что дальше» не меньше двух карточек', async ({ htmlLang }) => {
    await speak(htmlLang);
    expect(staticPage().querySelectorAll('main .rl-next a').length).toBeGreaterThanOrEqual(2);
  });

  it.each(TRANSLATED)('$code: своя страна первая, без России и Беларуси', async ({ htmlLang }) => {
    await speak(htmlLang);
    const home = { en: 'GB', de: 'DE', es: 'ES', fr: 'FR', 'pt-BR': 'BR' }[htmlLang]!;
    expect(citizenshipOptions()[0]).toBe(home);
    expect(citizenshipOptions()).not.toEqual(expect.arrayContaining(['RU']));
    expect(destinationCountries()).toHaveLength(11);
    expect(destinationCountries()).not.toContain('RU');
    expect(destinationCountries()).not.toContain('BY');
    expect(relocationExample().countries).not.toContain(home);
  });

  it.each([
    { htmlLang: 'de', home: 'DE' },
    { htmlLang: 'en', home: 'GB' },
  ])('$htmlLang: своя страна не предлагается для переезда', async ({ htmlLang, home }) => {
    await speak(htmlLang);
    expect(destinationCountries(home)).not.toContain(home);
    expect(destinationCountries(home)).toHaveLength(10);
    const own = { ...relocationExample(), citizenship: home, countries: ['CY', home] };
    expect(parseRelocationQuery(relocationQuery(own))).toBeUndefined();
    const abroad = { ...own, countries: ['CY'] };
    expect(parseRelocationQuery(relocationQuery(abroad))).toEqual(abroad);
  });

  it.each(TRANSLATED)(
    '$code: ни для одного гражданства его страна не предлагается',
    async ({ htmlLang }) => {
      await speak(htmlLang);
      for (const citizenship of citizenshipOptions()) {
        expect(destinationCountries(citizenship)).not.toContain(citizenship);
        const own = {
          ...relocationExample(),
          citizenship,
          countries: ['CY', citizenship],
        };
        expect(parseRelocationQuery(relocationQuery(own))).toBeUndefined();
      }
    },
  );

  it.each([
    { htmlLang: 'en', citizenship: 'GB', own: 'United Kingdom' },
    { htmlLang: 'de', citizenship: 'DE', own: 'Deutschland' },
  ])('$htmlLang: в «добавить страну» своей страны нет', async ({ htmlLang, citizenship, own }) => {
    await speak(htmlLang);
    const answers = { ...relocationExample(), citizenship, countries: ['CY'] };
    window.history.replaceState(null, '', `/${htmlLang}/tools/relocation${relocationQuery(answers)}`);
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(<RelocationPage onNavigate={() => {}} />));
    const options = [...host.querySelectorAll('.rl-cadd option')].map((item) => item.textContent);
    expect(options.length).toBeGreaterThan(5);
    expect(options).not.toContain(own);
    await act(async () => root.unmount());
    host.remove();
  });

  it.each(['DE', 'ES', 'FR'])(
    '%s: в стране ЕС — свободное передвижение, а не визовый путь',
    (citizenship) => {
      for (const country of ['DE', 'CY'].filter((code) => code !== citizenship)) {
        for (const hasDegree of [true, false]) {
          const card = estimateRelocationCountry(country, {
            ...relocationExample(),
            citizenship,
            hasDegree,
            countries: [country],
          });
          expect(card).toMatchObject({ pathLabel: 'Свободное передвижение граждан ЕС' });
        }
      }
    },
  );

  it.each(['GB', 'BR', 'RU'])('%s: в стране ЕС свободного передвижения нет', (citizenship) => {
    const card = estimateRelocationCountry('DE', {
      ...relocationExample(),
      citizenship,
      countries: ['DE'],
    });
    expect(card).not.toMatchObject({ pathLabel: 'Свободное передвижение граждан ЕС' });
  });

  it('выбранная страна пропадает, когда она оказалась своим гражданством', async () => {
    await speak('en');
    window.history.replaceState(null, '', '/');
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(<RelocationPage onNavigate={() => {}} />));
    const button = (text: string) =>
      [...host.querySelectorAll('.rl-wiz button')].find((item) => item.textContent === text);
    const forward = () => click(host.querySelectorAll('.rl-wf button')[1]!);
    const toCountries = async () => {
      for (let step = 0; step < 5; step += 1) {
        for (const group of host.querySelectorAll('.rl-wiz [role="group"]')) {
          if (step > 0) await click(group.querySelector('button')!);
        }
        const money = host.querySelector<HTMLInputElement>('.rl-money-in input');
        if (money) await type(money, '4000');
        await forward();
      }
    };

    await click(button('United Kingdom')!);
    await toCountries();
    await click(button('Germany')!);
    for (let step = 0; step < 5; step += 1) await click(host.querySelector('.rl-wf button')!);
    await click(button('Germany')!);
    await toCountries();

    expect(button('Germany')).toBeUndefined();
    expect((host.querySelectorAll('.rl-wf button')[1] as HTMLButtonElement).disabled).toBe(true);
    await act(async () => root.unmount());
    host.remove();
  });

  it.each(TRANSLATED)(
    '$code: все шаги мастера и результат без русских букв и hh.ru',
    async ({ code, htmlLang }) => {
      await speak(htmlLang);
      const { screens, address } = await walkWizard();
      expect(screens).toHaveLength(7);
      expect(address).toBe(`/${code}/tools/relocation`);
      for (const screen of screens) {
        expect(screen).not.toMatch(CYRILLIC);
        expect(screen).not.toContain('hh.ru');
      }
    },
  );

  it.each(TRANSLATED)(
    '$code: карточки всех стран для всех гражданств без русских букв и hh.ru',
    async ({ htmlLang }) => {
      await speak(htmlLang);
      const cards = citizenshipOptions().flatMap((citizenship) =>
        destinationCountries().flatMap((country) =>
          (['it', 'other'] as const).map((profession) =>
            estimateRelocationCountry(country, {
              ...relocationExample(),
              citizenship,
              profession,
              countries: [country],
            }),
          ),
        ),
      );
      const text = JSON.stringify(cards);
      expect(text.match(/[^"]*[а-яё][^"]*/giu) ?? []).toEqual([]);
      expect(text).not.toContain('hh.ru');
    },
  );

  it.each(['GB', 'DE', 'ES', 'BR', 'FR'])(
    '%s: ни в одной стране результат не говорит о россиянах',
    async (citizenship) => {
      const cards = () =>
        destinationCountries().flatMap((country) =>
          (['it', 'other'] as const).map((profession) =>
            estimateRelocationCountry(country, {
              ...relocationExample(),
              citizenship,
              profession,
              hasDegree: true,
              countries: [country],
            }),
          ),
        );
      // Пустой словарь: страница языковая, а строки видны по-русски тем же кодом.
      const untranslated = createTranslator('en', {});
      setTranslatorSource(() => untranslated);
      const source = cards();
      expect(JSON.stringify(source.map((card) => card.requirements))).not.toContain('Росси');
      expect(JSON.stringify(source)).not.toContain('граждане России');
      for (const { htmlLang } of TRANSLATED) {
        await speak(htmlLang);
        expect(JSON.stringify(cards())).not.toMatch(
          /Граждане России|Russian (citizens|nationals)|russische[nr]? Staatsangehörige|Staatsbürger Russlands|ciudadanos (de Rusia|rusos)|cidadãos (da Rússia|russos)|ressortissants russes|citoyens russes/iu,
        );
      }
    },
  );

  it('непроверенный безвизовый въезд: своя строка, источник о россиянах скрыт', () => {
    const untranslated = createTranslator('en', {});
    setTranslatorSource(() => untranslated);
    // Сейчас такой путь другим гражданам не выпадает лучшим, поэтому проверяется сам путь.
    const profile = relocationProfile(relocationExample());
    const path = getCountryMobilityData('GE')
      .scenarios.flatMap(({ paths }) => paths)
      .find(({ id }) => id === 'georgia-visa-free-remote-work')!;
    expect(requirementText(path.requirements[0]!, profile)).toBe(
      'Безвизовый въезд для вашего гражданства не проверен: уточните на официальном сайте страны.',
    );
    expect(
      pathSources(path, profile)
        .map((source) => source.title)
        .join(),
    ).not.toContain('Росси');
    setTranslatorSource(null);
    const russian = relocationProfile({ ...relocationExample(), citizenship: 'KZ' });
    expect(requirementText(path.requirements[0]!, russian)).toContain('Граждане России');
  });

  it('русская страница: мастер проходится, адрес и ссылки прежние', async () => {
    const { screens, address } = await walkWizard();
    expect(address).toBe('/tools/relocation');
    expect(screens[0]).toContain('для россиян и не только');
    expect(screens[0]).toContain('href="/faq#abroad"');
    expect(destinationCountries()).toContain('RU');
  });
});
