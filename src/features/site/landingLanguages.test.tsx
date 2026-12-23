import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { createTranslator, withTranslator } from '../../../shared/i18n/t';
import type { TranslatedLanguage } from '../../../shared/i18n/language';
import { messages as de } from '../../../shared/i18n/catalogs/de';
import { messages as en } from '../../../shared/i18n/catalogs/en';
import { messages as es } from '../../../shared/i18n/catalogs/es';
import { messages as fr } from '../../../shared/i18n/catalogs/fr';
import { messages as pt } from '../../../shared/i18n/catalogs/pt-BR';
import { landingTokenStats } from '../../../shared/landingStats';
import { applyPriceCurrency } from '../../../shared/priceCurrencyHtml';
import { openSiteLanguages, siteLanguage } from '../../../shared/siteLanguages';
import { LandingPage } from './LandingPage';
import { landingDescription, landingTitle } from './siteTitles';
import { SiteLanguageStaticContext, SitePathContext } from './siteLanguageContext';

const CATALOGS = { en, de, es, fr, 'pt-BR': pt } as const;

function render(code: 'en' | 'de' | 'es' | 'fr' | 'pt-br' | 'ru') {
  const htmlLang = siteLanguage(code).htmlLang;
  const page = () =>
    renderToStaticMarkup(
      <SitePathContext.Provider value={code === 'ru' ? '/' : `/${code}`}>
        <SiteLanguageStaticContext.Provider value={true}>
          <LandingPage onNavigate={vi.fn()} stats={landingTokenStats()} />
        </SiteLanguageStaticContext.Provider>
      </SitePathContext.Provider>,
    ) + `${landingTitle()} ${landingDescription()}`;
  if (code === 'ru') return page();
  const language = htmlLang as TranslatedLanguage;
  return withTranslator(createTranslator(language, CATALOGS[language]), page);
}

const blocks = (html: string): readonly string[] =>
  [...html.matchAll(/<section class="([^"]+)"(?: id="([^"]+)")?/gu)].map(
    ([, name, id]) => id ?? name!,
  );

const hrefs = (html: string): readonly string[] =>
  [...html.matchAll(/<a [^>]*href="([^"]*)"/gu)].map((match) => match[1]!);

const count = (html: string, part: string) => html.split(part).length - 1;

/** Названия языков в переключателе пишутся на себе: у русского это кириллица. */
const withoutLanguageNames = (html: string) =>
  openSiteLanguages().reduce((text, language) => text.split(language.name).join(''), html);

describe('B874: главная на других языках — та же страница', () => {
  const russian = render('ru');

  describe.each(['en', 'de', 'es', 'fr', 'pt-br'] as const)('%s', (code) => {
    const html = render(code);

    it('has the same blocks in the same order', () => {
      expect(blocks(html)).toEqual(blocks(russian));
      expect(blocks(russian)).toHaveLength(7);
      for (const part of ['<ol class="how">', 'class="tier', 'class="q"', 'class="macbadge"'])
        expect(count(html, part)).toBe(count(russian, part));
    });

    it('has no Russian text, no hh.ru and no links to Russian pages', () => {
      const text = withoutLanguageNames(html);
      expect(text).not.toMatch(/[\u0400-\u04FF]/u);
      expect(text).not.toMatch(/hh\.ru/iu);
      const own = new RegExp(
        `^(?:#|/${code}(?:[/#?]|$)|/downloads/|/app$|/admin$|/en/legal/)`,
        'u',
      );
      const switcher = new Set(openSiteLanguages().map((item) => `/${item.code}`));
      const foreign = hrefs(html).filter(
        (href) =>
          !own.test(href) &&
          !switcher.has(href) &&
          href !== '/' &&
          !href.startsWith('%%') &&
          !href.startsWith('https://t.me/'),
      );
      expect(foreign).toEqual([]);
    });

    it('promises nothing for later and prints no rubles to a foreign visitor', () => {
      expect(withoutLanguageNames(html)).not.toMatch(
        /kommt später|coming soon|próximamente|em breve|bientôt|not yet available/iu,
      );
      expect(applyPriceCurrency(`<html>${html}`, 'USD')).not.toContain('₽');
    });

    it('names in the answers only the tools this language has, each as a link', () => {
      for (const path of ['/tools/resume', '/tools/salary-calculator', '/tools/relocation']) {
        const ready = siteLanguage(code).translatedPaths.includes(path);
        expect(html.includes(`href="/${code}${path}"`)).toBe(ready);
      }
    });

    it('keeps the Telegram bot in the footer', () => {
      expect(html).toContain('href="https://t.me/openqareer_bot"');
    });

    it('shows every open tool as a card', () => {
      for (const path of ['/tools/salary-calculator', '/tools/interview-questions'])
        expect(html).toContain(`<a class="tool" href="/${code}${path}"`);
    });

    it('never leaves the tools row with one card', () => {
      expect(count(html, 'class="tool"')).toBeGreaterThanOrEqual(3);
    });
  });
});
