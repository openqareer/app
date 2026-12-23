import { describe, expect, it } from 'vitest';
import { DE_CONTENT } from './de';
import { DE_GUIDE_TEXT } from './deGuideText';
import { EN_CONTENT } from './en';
import { EN_GUIDE_TEXT } from './enGuideText';
import { ES_CONTENT } from './es';
import { ES_GUIDE_TEXT } from './esGuideText';
import { FR_CONTENT } from './fr';
import { FR_GUIDE_TEXT } from './frGuideText';
import { PT_CONTENT } from './pt';
import { PT_GUIDE_TEXT } from './ptGuideText';

// B874: шапка статей и подвал на других языках, без русских реалий.
describe.each([
  ['en', EN_CONTENT, EN_GUIDE_TEXT],
  ['de', DE_CONTENT, DE_GUIDE_TEXT],
  ['es', ES_CONTENT, ES_GUIDE_TEXT],
  ['fr', FR_CONTENT, FR_GUIDE_TEXT],
  ['pt-br', PT_CONTENT, PT_GUIDE_TEXT],
])('%s: тексты страниц без приложения', (_code, content, guideText) => {
  it('без кириллицы и российских площадок', () => {
    const text = JSON.stringify([content, guideText.finalText]);
    expect(text).not.toMatch(/[\u0400-\u04FF]/u);
    expect(text).not.toMatch(/hh\.ru|headhunter|Yandex|\bSber\b|Rubel|₽/iu);
  });
});
