import { describe, expect, it } from 'vitest';
import { SITE_LANGUAGES, type SiteLanguage } from '../../../../shared/siteLanguages';
import { DE_CONTENT } from './de';
import { EN_CONTENT } from './en';
import { ES_CONTENT } from './es';
import { FR_CONTENT } from './fr';
import { homeTools } from './homeTools';
import { PT_CONTENT } from './pt';

const ALL_TOOLS = [
  '/tools/salary-calculator',
  '/tools/resume',
  '/tools/interview-questions',
  '/tools/relocation',
];

const withPaths = (paths: readonly string[]): readonly SiteLanguage[] =>
  SITE_LANGUAGES.map((language) =>
    language.code === 'de' ? { ...language, translatedPaths: paths } : language,
  );

describe('инструменты на главной языка', () => {
  it('открытые инструменты стоят в порядке русской главной и ведут на свой язык', () => {
    const tools = homeTools('de', DE_CONTENT, withPaths(ALL_TOOLS));
    expect(tools.map((tool) => tool.href)).toEqual(ALL_TOOLS.map((path) => `/de${path}`));
  });

  it('инструмент без перевода на главную не попадает', () => {
    const tools = homeTools('de', DE_CONTENT, withPaths(['/', '/tools/resume']));
    expect(tools.map((tool) => tool.href)).toEqual(['/de/tools/resume']);
  });

  it.each([
    ['en', EN_CONTENT],
    ['de', DE_CONTENT],
    ['es', ES_CONTENT],
    ['pt-BR', PT_CONTENT],
    ['fr', FR_CONTENT],
  ] as const)('%s: у каждой карточки есть название и строка без кириллицы', (_code, content) => {
    const { calculator, resume, interviews, relocation } = content.home.tools;
    for (const card of [calculator, resume, interviews, relocation]) {
      expect(card.title.length).toBeGreaterThan(5);
      expect(card.text.length).toBeGreaterThan(10);
      expect(`${card.title} ${card.text}`).not.toMatch(/[а-яё]/iu);
    }
  });
});
