import { describe, expect, it } from 'vitest';
import { withSwitcherStyles } from './prerender-switcher-styles';

const SHEET = '/assets/siteLanguage-abc.css';
const page = (body: string, head = '') => `<html><head>${head}</head><body>${body}</body></html>`;
const SWITCHER = '<details class="ps-lang is-bar"><summary>Русский</summary></details>';

describe('withSwitcherStyles', () => {
  it('links the switcher stylesheet in a document that draws the switcher', () => {
    expect(withSwitcherStyles(page(SWITCHER), SHEET)).toContain(
      `<link rel="stylesheet" crossorigin href="${SHEET}"></head>`,
    );
  });

  it('leaves a document without the switcher untouched', () => {
    const document = page('<main></main>');
    expect(withSwitcherStyles(document, SHEET)).toBe(document);
  });

  it('leaves server pages, whose shared sheet already has the rules', () => {
    const document = page(SWITCHER, '<link rel="stylesheet" href="/assets/server-pages-1.css">');
    expect(withSwitcherStyles(document, SHEET)).toBe(document);
  });
});
