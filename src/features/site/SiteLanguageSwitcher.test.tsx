import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { renderLanguageSwitcherHtml } from '../../../shared/publicSiteChrome';
import { SITE_LANGUAGES, type SiteLanguage } from '../../../shared/siteLanguages';
import { SiteLanguageSwitcher } from './SiteLanguageSwitcher';
import {
  SiteLanguageListContext,
  SiteLanguageStaticContext,
  SitePathContext,
} from './siteLanguageContext';

const OPEN: readonly SiteLanguage[] = SITE_LANGUAGES.map((language) => ({
  ...language,
  open: language.code === 'ru' || language.code === 'de',
  translatedPaths: ['/', '/tariffs'],
}));

const render = (path: string, languages = OPEN, isStatic = false) =>
  renderToStaticMarkup(
    <SiteLanguageListContext.Provider value={languages}>
      <SiteLanguageStaticContext.Provider value={isStatic}>
        <SitePathContext.Provider value={path}>
          <SiteLanguageSwitcher />
        </SitePathContext.Provider>
      </SiteLanguageStaticContext.Provider>
    </SiteLanguageListContext.Provider>,
  );

const summaryOf = (html: string): string => /<summary.*?<\/summary>/su.exec(html)![0];

describe('переключатель языка', () => {
  it('не рисуется, пока открыт один русский', () => {
    const onlyRussian = SITE_LANGUAGES.map((language) => ({
      ...language,
      open: language.code === 'ru',
    }));
    expect(render('/tariffs', onlyRussian)).toBe('');
    expect(renderLanguageSwitcherHtml(onlyRussian)).toBe('');
  });

  it('ведёт на ту же страницу, в списке только названия языков', () => {
    const html = render('/tariffs', OPEN, true);
    expect(html).toContain('href="/de/tariffs"');
    expect(html).toContain('>Deutsch</a>');
    expect(html).not.toContain('Français');
    expect(html).toMatch(/href="\/tariffs"[^>]*aria-current="true"/u);
  });

  it('называет выбранный язык, а ссылки рисует при раскрытии', () => {
    const html = render('/tariffs');
    expect(html).toContain('aria-label="Язык: Русский"');
    expect(html).not.toContain('<a ');
  });

  it('на кнопке значок, название и скрытый до стилей код: одинаково у сервера и React', () => {
    for (const html of [render('/de/tariffs'), renderLanguageSwitcherHtml(OPEN, '/de/tariffs')]) {
      const summary = summaryOf(html);
      expect(summary).toContain('aria-label="Sprache: Deutsch"');
      expect(summary).toContain('<use href="/assets/oq-globe-1.svg#globe"');
      expect(summary).toContain('<span class="ps-lang-name">Deutsch</span>');
      expect(summary).toMatch(/<span class="ps-lang-code" hidden(="")?>DE<\/span>/u);
    }
    expect(summaryOf(renderLanguageSwitcherHtml(SITE_LANGUAGES, '/pt-br'))).toContain('>PT</span>');
  });

  it('с серверных страниц ведёт на главную языка', () => {
    const html = renderLanguageSwitcherHtml(OPEN);
    expect(html).toContain('href="/de"');
    expect(html).toContain('oq-lang-3.js');
  });

  // Статьи и зарплаты приложение не оживляет: раскрыть список там некому.
  it('на странице без приложения ссылки стоят в документе сразу', () => {
    const html = renderToStaticMarkup(
      <SiteLanguageListContext.Provider value={OPEN}>
        <SiteLanguageStaticContext.Provider value={true}>
          <SiteLanguageSwitcher />
        </SiteLanguageStaticContext.Provider>
      </SiteLanguageListContext.Provider>,
    );
    expect(html).toContain('<details class="ps-lang is-bar">');
    expect(html).toMatch(/<a href="\/de" lang="de">Deutsch<\/a>/u);
    expect(html).toMatch(/href="\/"[^>]*aria-current="true"/u);
  });
});
