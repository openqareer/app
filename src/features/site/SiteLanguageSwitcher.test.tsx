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

const render = (path: string, where: 'bar' | 'menu', languages = OPEN) =>
  renderToStaticMarkup(
    <SiteLanguageListContext.Provider value={languages}>
      <SitePathContext.Provider value={path}>
        <SiteLanguageSwitcher where={where} />
      </SitePathContext.Provider>
    </SiteLanguageListContext.Provider>,
  );

describe('переключатель языка', () => {
  it('не рисуется, пока открыт один русский', () => {
    const onlyRussian = SITE_LANGUAGES.map((language) => ({
      ...language,
      open: language.code === 'ru',
    }));
    expect(render('/tariffs', 'bar', onlyRussian)).toBe('');
    expect(render('/tariffs', 'menu', onlyRussian)).toBe('');
    expect(renderLanguageSwitcherHtml(onlyRussian)).toBe('');
  });

  it('в меню ведёт на ту же страницу', () => {
    const html = render('/tariffs', 'menu');
    expect(html).toContain('href="/de/tariffs"');
    expect(html).toContain('>Deutsch</a>');
    expect(html).not.toContain('Français');
    expect(html).toMatch(/href="\/tariffs"[^>]*aria-current="true"/u);
  });

  it('в шапке называет выбранный язык, а ссылки рисует при раскрытии', () => {
    const html = render('/tariffs', 'bar');
    expect(html).toContain('aria-label="Язык: Русский"');
    expect(html).not.toContain('<a ');
  });

  it('с серверных страниц ведёт на главную языка', () => {
    const html = renderLanguageSwitcherHtml(OPEN);
    expect(html).toContain('href="/de"');
    expect(html).toContain('oq-lang-2.js');
  });

  // Статьи и зарплаты приложение не оживляет: раскрыть список там некому.
  it('на странице без приложения ссылки стоят в документе сразу', () => {
    const html = renderToStaticMarkup(
      <SiteLanguageListContext.Provider value={OPEN}>
        <SiteLanguageStaticContext.Provider value={true}>
          <SiteLanguageSwitcher where="bar" />
        </SiteLanguageStaticContext.Provider>
      </SiteLanguageListContext.Provider>,
    );
    expect(html).toContain('<details class="ps-lang is-bar" data-label="Язык">');
    expect(html).toMatch(/<a href="\/de" lang="de">Deutsch<\/a>/u);
    expect(html).toMatch(/href="\/"[^>]*aria-current="true"/u);
  });
});
