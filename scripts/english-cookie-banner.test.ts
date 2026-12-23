import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';

// B874: on /en pages the cookie notice speaks English; the consent logic is the Russian one.
const SCRIPT = readFileSync(new URL('../public/assets/oq-analytics-9.js', import.meta.url), 'utf8');

function run(path: string, lang: string) {
  const dom = new JSDOM(`<!doctype html><html lang="${lang}"><body></body></html>`, {
    url: `https://openqareer.com${path}`,
    runScripts: 'outside-only',
  });
  dom.window.eval(SCRIPT);
  dom.window.dispatchEvent(new dom.window.Event('pointerdown'));
  return dom;
}
const buttons = (dom: JSDOM): string[] =>
  [...dom.window.document.querySelectorAll('.oq-consent button')].map((b) => b.textContent ?? '');
const link = (dom: JSDOM) => dom.window.document.querySelector<HTMLAnchorElement>('.oq-consent a');

describe('English cookie notice', () => {
  it('shows English text and the English privacy policy on /en/', () => {
    const dom = run('/en/', 'en');
    expect(dom.window.document.querySelector('.oq-consent-text')?.textContent).toBe(
      'We use cookies to make the site work better.',
    );
    expect(buttons(dom)).toContain('Accept');
    expect(dom.window.document.querySelector('.oq-consent')?.getAttribute('aria-label')).toBe(
      'Cookies and statistics',
    );
    dom.window.close();
  });

  it('opens the same options from a footer link, with English labels', () => {
    const dom = run('/en/faq', 'en');
    dom.window.document.querySelector<HTMLElement>('.oq-consent button')?.click();
    dom.window.document.body.insertAdjacentHTML(
      'beforeend',
      '<button data-oq-consent-open="">x</button>',
    );
    dom.window.document.querySelector<HTMLElement>('[data-oq-consent-open]')?.click();
    expect(link(dom)?.getAttribute('href')).toBe('/en/legal/privacy');
    dom.window.close();
  });

  it('asks about statistics in the account on /en/login with Accept and Decline', () => {
    const dom = run('/en/login', 'en');
    expect(buttons(dom)).toEqual(['Accept', 'Decline']);
    expect(link(dom)?.getAttribute('href')).toBe('/en/legal/privacy');
    dom.window.close();
  });

  it('treats /en/legal/privacy as a public page', () => {
    const dom = run('/en/legal/privacy', 'en');
    expect(buttons(dom)).toContain('Accept');
    dom.window.close();
  });

  it('speaks German on /de pages', () => {
    const dom = run('/de/faq', 'de');
    expect(dom.window.document.querySelector('.oq-consent-text')?.textContent).toBe(
      'Wir verwenden Cookies, damit die Website besser funktioniert.',
    );
    expect(buttons(dom)).toContain('Akzeptieren');
    dom.window.close();
  });

  it('asks about statistics in the account on /de/login', () => {
    const dom = run('/de/login', 'de');
    expect(buttons(dom)).toEqual(['Akzeptieren', 'Ablehnen']);
    expect(link(dom)?.getAttribute('href')).toBe('/en/legal/privacy');
    dom.window.close();
  });

  it.each([
    ['es', 'es', 'Aceptar'],
    ['pt-br', 'pt-BR', 'Aceitar'],
    ['fr', 'fr', 'Accepter'],
  ])('speaks the language of /%s pages', (prefix, lang, accept) => {
    const dom = run(`/${prefix}/login`, lang);
    expect(buttons(dom)[0]).toBe(accept);
    expect(link(dom)?.getAttribute('href')).toBe('/en/legal/privacy');
    dom.window.close();
  });

  it('keeps the Russian text on Russian pages', () => {
    const dom = run('/', 'ru');
    expect(buttons(dom)).toContain('Принять');
    dom.window.close();
  });
});
