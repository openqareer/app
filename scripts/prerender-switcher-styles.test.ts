import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { linkSwitcherStyles, withSwitcherStyles } from './prerender-switcher-styles';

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

  it('leaves language documents that link their own switcher sheet', () => {
    const document = page(SWITCHER, '<link rel="stylesheet" href="/assets/site-language-1.css">');
    expect(withSwitcherStyles(document, SHEET)).toBe(document);
  });
});

describe('linkSwitcherStyles', () => {
  it('reaches pages in language folders, such as /de/tools/salary-calculator', async () => {
    const dist = mkdtempSync(join(tmpdir(), 'openqareer-switcher-'));
    try {
      const nested = join(dist, 'de', 'tools');
      mkdirSync(nested, { recursive: true });
      const files = [join(dist, 'faq.html'), join(nested, 'salary-calculator.html')];
      files.forEach((file) => writeFileSync(file, page(SWITCHER)));
      await linkSwitcherStyles(dist, {
        'src/features/site/siteLanguage.css': { file: SHEET.slice(1) },
      });
      files.forEach((file) => expect(readFileSync(file, 'utf8')).toContain(`href="${SHEET}"`));
    } finally {
      rmSync(dist, { recursive: true, force: true });
    }
  });
});
