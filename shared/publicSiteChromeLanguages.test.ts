// @vitest-environment jsdom
// B874: общая шапка и подвал на языках сайта.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PublicFooter, PublicHeader } from '../src/features/site/PublicSiteChrome';
import { messages as german } from './i18n/catalogs/de';
import { createTranslator, withTranslator } from './i18n/t';
import {
  chromeHref,
  renderChromeFooterHtml,
  renderChromeHeaderHtml,
  renderPlanBarHtml,
} from './publicSiteChrome';
import { SITE_LANGUAGES, type SiteLanguage } from './siteLanguages';

const inGerman = <T>(render: () => T): T => withTranslator(createTranslator('de', german), render);

const SWITCHER = /<details class="ps-lang.*?<\/details>/gsu;
const serverChrome = (): string =>
  renderChromeHeaderHtml('', 'faq') + renderPlanBarHtml() + renderChromeFooterHtml('', 2026);
const hrefs = (html: string): string[] => [...html.matchAll(/href="([^"]*)"/gu)].map((m) => m[1]!);

function withReady(code: string, patch: Partial<SiteLanguage>): readonly SiteLanguage[] {
  return SITE_LANGUAGES.map((language) =>
    language.code === code ? { ...language, ...patch } : language,
  );
}

describe('B874: шапка и подвал на языке страницы', () => {
  it('немецкие шапка, полоса и подвал без русского и без ссылок на русские страницы', () => {
    const html = inGerman(serverChrome).replace(SWITCHER, '');
    expect(html).not.toMatch(/[а-яё]/iu);
    for (const href of hrefs(html)) {
      expect(href).toMatch(/^\/(de([/#]|$)|en\/legal\/|downloads\/|app$|admin$)/u);
    }
    expect(html).toContain('href="/de#how"');
    expect(html).toContain('href="/de/faq" aria-current="page"');
    expect(html).toContain('href="/de/login">Anmelden</a>');
  });

  it('пункт появляется, когда переведены страница или блок главной', () => {
    const ready = withReady('de', {
      translatedPaths: ['/', '/vacancies'],
      homeBlocks: ['how', 'tools'],
    });
    const without = withReady('de', { translatedPaths: ['/'] });
    expect(chromeHref('/#vacancies', 'de', without)).toBeNull();
    // B918: каталог переведён, пункт «Вакансии» на языковых страницах есть.
    expect(chromeHref('/#vacancies', 'de')).toBe('/de/vacancies');
    expect(chromeHref('/#vacancies', 'de', ready)).toBe('/de/vacancies');
    expect(chromeHref('/#tools', 'de', ready)).toBe('/de#tools');
    expect(chromeHref('/reports', 'en')).toBeNull();
    expect(chromeHref('/signup', 'fr')).toBe('/fr/signup');
    expect(chromeHref('/legal/terms', 'es')).toBe('/en/legal/terms');
    expect(chromeHref('/#vacancies', 'ru')).toBe('/#vacancies');
  });

  it('переключатель ведёт на пары самой страницы', () => {
    const header = inGerman(() =>
      renderChromeHeaderHtml('', 'vacancies', {
        path: '/de/vacancies',
        pairs: { ru: '/vacancies', en: '/en/vacancies' },
      }),
    );
    expect(header).toContain('<a href="/vacancies" lang="ru">');
    expect(header).toContain('<a href="/en/vacancies" lang="en">');
    expect(header).toContain('<a href="" lang="de" aria-current="true">');
  });

  it('React рисует те же ссылки и слова, что и сервер', () => {
    const props = { onNavigate: () => undefined, signedIn: false };
    const [react, server] = inGerman(() => [
      renderToStaticMarkup(React.createElement(PublicFooter, props)),
      renderChromeFooterHtml('', 2026),
    ]);
    expect(hrefs(react).filter((href) => href !== '/de')).toEqual(hrefs(server));
    const header = inGerman(() => renderToStaticMarkup(React.createElement(PublicHeader, props)));
    expect(header).toContain('So funktioniert es');
    expect(header).toContain('href="/de/login"');
  });

  it('после немецкой отрисовки русская страница остаётся русской', () => {
    inGerman(serverChrome);
    expect(renderPlanBarHtml()).toContain('Free навсегда');
  });
});

describe('B874: список рядом со словом меню на другом языке', () => {
  afterEach(() => {
    vi.doUnmock('./siteLanguages');
    vi.resetModules();
  });

  it('напечатан сервером, в меню телефона не повторяет id и открывается скриптом', async () => {
    vi.resetModules();
    vi.doMock('./siteLanguages', async () => {
      const actual = await vi.importActual<typeof import('./siteLanguages')>('./siteLanguages');
      return {
        ...actual,
        SITE_LANGUAGES: actual.SITE_LANGUAGES.map((language) =>
          language.code === 'de' ? { ...language, homeBlocks: ['how', 'download'] } : language,
        ),
      };
    });
    const chrome = await import('./publicSiteChrome');
    const i18n = await import('./i18n/t');
    document.body.innerHTML = i18n.withTranslator(i18n.createTranslator('de', german), () =>
      chrome.renderChromeHeaderHtml(''),
    );
    new Function(readFileSync(join(process.cwd(), 'public/assets/oq-chrome-4.js'), 'utf8'))();

    const ids = [...document.querySelectorAll('[id]')].map((node) => node.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(document.querySelectorAll('.ps-menu .ps-sl')).toHaveLength(1);
    expect(document.querySelectorAll('.ps-sl-caret')).toHaveLength(2);
    const caret = document.querySelector<HTMLButtonElement>('.ps-menu .ps-sl-caret')!;
    caret.click();
    expect(document.getElementById('ps-menu-download')!.hidden).toBe(false);
    expect(document.getElementById('ps-menu-download')!.textContent).toBe('Für WindowsFür Mac');
  });
});
