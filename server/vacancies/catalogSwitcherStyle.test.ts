// B874: каталог отдаётся без бандла и держит копию стилей переключателя языка.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATALOG_STYLE } from './catalogStyle';

const plain = (css: string): string =>
  css
    .replace(/\/\*[\s\S]*?\*\//gu, '')
    .replace(/\s+/gu, ' ')
    .trim();

describe('B874: стили переключателя на страницах вакансий', () => {
  it('те же, что у остального сайта', () => {
    const site = readFileSync(
      new URL('../../src/features/site/siteLanguage.css', import.meta.url),
      'utf8',
    );
    const switcher = site.slice(0, site.indexOf('.ps-langhint {'));
    expect(switcher).toContain('@media (max-width: 760px)');
    expect(plain(CATALOG_STYLE)).toContain(plain(switcher));
  });
});
