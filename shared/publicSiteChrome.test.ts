import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PublicFooter, PublicHeader } from '../src/features/site/PublicSiteChrome';
import {
  PUBLIC_FOOTER_COLUMNS,
  PUBLIC_DOWNLOADS,
  PUBLIC_NAV,
  PUBLIC_TOOLS,
  renderChromeFooterHtml,
  renderChromeHeaderHtml,
  renderPlanBarHtml,
  sectionForPath,
  showsPlanBar,
} from './publicSiteChrome';
import { catalogChromeFooter, catalogChromeHeader } from '../server/vacancies/catalogChrome';

const hrefs = (html: string): string[] =>
  [...new Set([...html.matchAll(/href="([^"]+)"/gu)].map((m) => m[1] ?? ''))].sort();
const noop = () => {};

describe('B569: public chrome has one link list', () => {
  const props = { onNavigate: noop, onLanding: false, signedIn: false } as const;

  it('React and server headers link the same places', () => {
    // The language list is printed by the server and drawn on opening in React (B874).
    const withoutSwitcher = (html: string) =>
      html.replace(/<details class="ps-lang[\s\S]*?<\/details>/u, '');
    const react = withoutSwitcher(renderToStaticMarkup(React.createElement(PublicHeader, props)));
    const server = withoutSwitcher(catalogChromeHeader());
    const nav = PUBLIC_NAV.map((item) => item.href);
    for (const html of [react, server]) {
      for (const href of nav) expect(hrefs(html)).toContain(href);
    }
    // /signup, /login, brand, every section twice (nav + phone menu)
    expect(hrefs(react)).toEqual(hrefs(server));
  });

  it('B888: header order is the order of the landing blocks', () => {
    expect(PUBLIC_NAV.map((item) => item.label)).toEqual([
      'Как это работает',
      'Вакансии',
      'Инструменты',
      'Тарифы',
      'Вопросы',
      'Скачать',
    ]);
    expect(PUBLIC_NAV.map((item) => item.href)).toEqual([
      '/#how',
      '/#vacancies',
      '/#tools',
      '/#tariffs',
      '/#faq',
      '/#download',
    ]);
    for (const html of [
      renderToStaticMarkup(React.createElement(PublicHeader, props)),
      catalogChromeHeader(),
    ]) {
      const labels = [...html.matchAll(/<nav class="ps-nav[^>]*>(.*?)<\/nav>/gsu)][0]![1]!
        .replace(/<[^>]+>/gu, '|')
        .split('|')
        .filter(Boolean);
      expect(labels).toEqual(PUBLIC_NAV.map((item) => item.label));
    }
  });

  it('React and server footers link the same places', () => {
    const react = renderToStaticMarkup(React.createElement(PublicFooter, props));
    const server = renderChromeFooterHtml('<a href="/" class="ps-brand"></a>', 2026);
    expect(hrefs(react)).toEqual(hrefs(server));
    for (const column of PUBLIC_FOOTER_COLUMNS) {
      for (const link of column.links) expect(hrefs(react)).toContain(link.href);
    }
    expect(react).toContain('data-oq-consent-open');
    expect(server).toContain('data-oq-consent-open');
  });

  it('links the relocation list from the footer once it answers 200 (B574)', () => {
    expect(hrefs(catalogChromeFooter())).toContain('/vacancies/relocation');
  });

  it('B574, B888: the word leads to its block on both headers; the arrows are added by the bundle or by the script', () => {
    const react = renderToStaticMarkup(React.createElement(PublicHeader, props));
    const server = catalogChromeHeader();
    for (const html of [react, server]) {
      for (const word of ['/#tools', '/#download']) {
        expect(html).toMatch(new RegExp(`<a href="${word}"[^>]*>`, 'u'));
      }
      expect(html).toContain('aria-label="OpenQareer — на главную"');
      expect(html).toMatch(/class="ps-btn is-cta ps-guest"[^>]*>Войти/u);
      expect(html).toMatch(/class="ps-btn is-cta ps-member"[^>]*>Открыть кабинет/u);
    }
    // Static markup prints only the words; the arrows come with the bundle or oq-chrome-3.js.
    expect(react).not.toContain('ps-sl-caret');
    expect(server).not.toContain('ps-sl-caret');
  });

  it('B574: oq-chrome-3.js builds the same six tools as PUBLIC_TOOLS', () => {
    const script = readFileSync(
      new URL('../public/assets/oq-chrome-3.js', import.meta.url),
      'utf8',
    );
    const listed = [...script.matchAll(/\['([^']+)', '([^']+)'\]/gu)].map((m) => [m[1], m[2]]);
    expect(listed).toEqual(PUBLIC_TOOLS.map((tool) => [tool.href, tool.label]));
  });

  it('B888: oq-chrome-3.js lists the same two installers as PUBLIC_DOWNLOADS', () => {
    const script = readFileSync(
      new URL('../public/assets/oq-chrome-3.js', import.meta.url),
      'utf8',
    );
    const listed = [...script.matchAll(/href: '([^']+)', label: '([^']+)', icon: '([^']+)'/gu)].map(
      (m) => [m[1], m[2], m[3]],
    );
    expect(listed).toEqual(PUBLIC_DOWNLOADS.map((item) => [item.href, item.label, item.icon]));
    expect(PUBLIC_DOWNLOADS.map((item) => item.href)).toEqual([
      '/downloads/openqareer-windows.exe',
      '/downloads/openqareer-macos.dmg',
    ]);
  });

  it('marks the current section and shows the plan strip where the mockup does', () => {
    expect(renderChromeHeaderHtml('', 'faq')).toContain('href="/#faq" aria-current="page"');
    expect(catalogChromeHeader()).toContain('href="/#vacancies" aria-current="page"');
    expect(sectionForPath('/faq')).toBe('faq');
    expect(sectionForPath('/tariffs')).toBe('tariffs');
    expect(sectionForPath('/blog/some-article')).toBeUndefined();
    expect(sectionForPath('/')).toBeUndefined();
    expect(sectionForPath('/vacancies/moscow')).toBe('vacancies');
    expect(sectionForPath('/tools/resume')).toBe('tools');
    expect(sectionForPath('/salaries/accountant')).toBe('tools');
    expect(['/tools/resume', '/salaries/germany', '/vacancies'].every(showsPlanBar)).toBe(true);
    expect(['/', '/faq', '/legal/terms'].some(showsPlanBar)).toBe(false);
    expect(catalogChromeFooter()).toContain(renderPlanBarHtml());
    expect(
      renderToStaticMarkup(React.createElement(PublicFooter, { ...props, planBar: true })),
    ).toContain('Free навсегда');
  });
});
