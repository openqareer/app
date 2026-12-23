import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { createTranslator, withTranslator } from '../../../shared/i18n/t';
import type { TranslatedLanguage } from '../../../shared/i18n/language';
import { messages as de } from '../../../shared/i18n/catalogs/de';
import { messages as en } from '../../../shared/i18n/catalogs/en';
import { messages as es } from '../../../shared/i18n/catalogs/es';
import { messages as fr } from '../../../shared/i18n/catalogs/fr';
import { messages as pt } from '../../../shared/i18n/catalogs/pt-BR';
import { LANDING_STATS_SNAPSHOT, type LandingStats } from '../../../shared/landingStats';
import {
  APP_RENDERED_PATHS,
  openSiteLanguages,
  siteLanguage,
  type SiteLanguageCode,
} from '../../../shared/siteLanguages';
import { AboutPage } from './AboutPages';
import { FaqPage } from './FaqPage';
import { SupportPage } from './PublicHelpPages';
import { SiteLanguageStaticContext, SitePathContext } from './siteLanguageContext';
import { TariffsPage } from './TariffsPage';
import { TRANSLATED_PAGES } from './translatedPages';

const CATALOGS = { en, de, es, fr, 'pt-BR': pt } as const;
const PATHS = ['/tariffs', '/faq', '/support', '/about'] as const;
const STATS: LandingStats = {
  ...LANDING_STATS_SNAPSHOT,
  activeCount: 1_993_764,
  reach: { companies: 223_641, sources: 177_141, newToday: 4_321 },
};

function render(path: string, code: SiteLanguageCode) {
  const { Page, title, description } = TRANSLATED_PAGES[path]!;
  // Данные страницы (числа и лента в <script>) ставит сервер на языке страницы: их тут не смотрим.
  const withoutData = (html: string) =>
    html.replace(/<script type="application\/json"[\s\S]*?<\/script>/gu, '');
  const page = () => ({
    html: withoutData(
      renderToStaticMarkup(
        <SitePathContext.Provider value={code === 'ru' ? path : `/${code}${path}`}>
          <SiteLanguageStaticContext.Provider value={true}>
            <Page onNavigate={vi.fn()} stats={STATS} />
          </SiteLanguageStaticContext.Provider>
        </SitePathContext.Provider>,
      ),
    ),
    title: title(),
    description: description(),
  });
  if (code === 'ru') return page();
  const language = siteLanguage(code).htmlLang as TranslatedLanguage;
  return withTranslator(createTranslator(language, CATALOGS[language]), page);
}

interface FaqNode {
  readonly url?: string;
  readonly inLanguage?: string;
  readonly mainEntity?: readonly unknown[];
  readonly itemListElement?: readonly { readonly item: string }[];
}

const count = (html: string, part: RegExp) => (html.match(part) ?? []).length;

/** Блоки страницы по порядку: секции и темы, без их содержимого. */
const blocks = (html: string): readonly string[] =>
  [
    ...html.matchAll(/<(?:section|header|footer)[^>]*?(?: class="([^"]*)")?(?: id="([^"]*)")?>/gu),
  ].map(([, name, id]) => id ?? name ?? '');

const hrefs = (html: string): readonly string[] =>
  [...html.matchAll(/<a [^>]*href="([^"]*)"/gu)].map((match) => match[1]!);

/** Названия языков в переключателе пишутся на себе: у русского это кириллица. */
const withoutLanguageNames = (html: string) =>
  openSiteLanguages().reduce((text, language) => text.split(language.name).join(''), html);

describe('B874: страницы на других языках — те же компоненты', () => {
  it('пререндер берёт компоненты русских страниц и все адреса приложения', () => {
    expect(TRANSLATED_PAGES['/tariffs']!.Page).toBe(TariffsPage);
    expect(TRANSLATED_PAGES['/faq']!.Page).toBe(FaqPage);
    expect(TRANSLATED_PAGES['/support']!.Page).toBe(SupportPage);
    expect(TRANSLATED_PAGES['/about']!.Page).toBe(AboutPage);
    expect(['/', ...Object.keys(TRANSLATED_PAGES)]).toEqual(APP_RENDERED_PATHS);
  });

  describe.each(PATHS)('%s', (path) => {
    const russian = render(path, 'ru');

    describe.each(['en', 'de', 'es', 'fr', 'pt-br'] as const)('%s', (code) => {
      const page = render(path, code);
      const all = `${page.html} ${page.title} ${page.description}`;

      it('has the same blocks in the same order', () => {
        expect(blocks(page.html)).toEqual(blocks(russian.html));
        for (const part of [
          /class="pg-qa /gu,
          /class="pg-tc[ "]/gu,
          /class="pg-mode[ "]/gu,
          /<details/gu,
          /<tr/gu,
        ])
          expect(count(page.html, part)).toBe(count(russian.html, part));
      });

      it('has no Russian text, hh.ru or links to Russian pages', () => {
        const text = withoutLanguageNames(all);
        expect(text).not.toMatch(/[\u0400-\u04FF]/u);
        expect(text).not.toMatch(/hh\.ru/iu);
        const own = new RegExp(
          `^(?:#|/${code}(?:[/#?]|$)|/downloads/|/app$|/admin$|/en/legal/|mailto:|https://t\\.me/openqareer_bot$|https://www\\.linkedin\\.com/)`,
          'u',
        );
        const switcher = new Set(openSiteLanguages().map((item) => `/${item.code}`));
        const foreign = hrefs(page.html).filter(
          (href) =>
            !own.test(href) &&
            href !== '/' &&
            !switcher.has(href.replace(path, '')) &&
            !switcher.has(href) &&
            href !== path,
        );
        expect(foreign).toEqual([]);
      });

      it('promises nothing for later and leaves no empty block', () => {
        expect(withoutLanguageNames(all)).not.toMatch(
          /kommt später|coming soon|próximamente|em breve|bientôt|not yet available/iu,
        );
        expect(page.html).not.toMatch(/<(p|ul|ol)(?: class="[^"]*")?><\/\1>/u);
        if (path !== '/faq') expect(page.html).not.toContain('application/ld+json');
      });

      it('keeps the Telegram bot where the Russian page has it', () => {
        const bot = 'href="https://t.me/openqareer_bot"';
        expect(count(page.html, new RegExp(bot, 'gu'))).toBe(
          count(russian.html, new RegExp(bot, 'gu')),
        );
      });

      it('marks up in JSON-LD exactly the questions on the page, in its language', () => {
        if (path !== '/faq') return;
        const json = /<script type="application\/ld\+json">(.*?)<\/script>/su.exec(page.html)![1]!;
        const [faq, crumbs] = (JSON.parse(json) as { '@graph': FaqNode[] })['@graph'];
        expect(faq!.url).toBe(`https://openqareer.com/${code}/faq`);
        expect(faq!.inLanguage).toBe(siteLanguage(code).htmlLang);
        expect(faq!.mainEntity).toHaveLength(count(page.html, /class="pg-qa/gu));
        expect(json).not.toMatch(/[\u0400-\u04FF]/u);
        expect(crumbs!.itemListElement![1]!.item).toBe(faq!.url);
      });

      it('finds an element for every # link, here and on /faq', () => {
        for (const source of [russian, page]) {
          for (const href of hrefs(source.html).filter((link) => link.includes('#'))) {
            const [target, anchor] = href.split('#') as [string, string];
            const own = source === page ? (code as SiteLanguageCode) : 'ru';
            const prefix = own === 'ru' ? '' : `/${own}`;
            if (target !== '' && target !== `${prefix}/faq`) continue;
            const where = target === '' ? source.html : render('/faq', own).html;
            expect(where, href).toContain(`id="${anchor}"`);
          }
        }
      });

      it('keeps the title and description short', () => {
        expect(page.title.length, page.title).toBeLessThanOrEqual(80);
        expect(page.description.length, page.description).toBeLessThanOrEqual(220);
      });
    });
  });
});
