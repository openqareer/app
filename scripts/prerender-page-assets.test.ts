import { describe, expect, it } from 'vitest';
import { joinPageAssets } from './prerender-page-assets';

const sheet = '<link rel="stylesheet" crossorigin href="/assets/r.css">';
const preload = (file: string) => `<link rel="preload" as="style" crossorigin href="${file}">`;
const script = '<link rel="modulepreload" crossorigin href="/assets/r.js">';

describe('B918: подсказки страницы инструмента', () => {
  it('не повторяют стиль, уже подключённый ссылкой', () => {
    const hints = script + preload('/assets/r.css') + preload('/assets/other.css');

    expect(joinPageAssets(sheet, hints)).toBe(sheet + script + preload('/assets/other.css'));
  });

  it('без подключённых стилей остаются как были', () => {
    expect(joinPageAssets('', preload('/assets/r.css'))).toBe(preload('/assets/r.css'));
  });
});
