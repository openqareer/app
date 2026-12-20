import { Linter } from 'eslint';
import { describe, expect, it } from 'vitest';
import { noUntranslatedText } from './noUntranslatedText.mjs';

function reports(code: string): number {
  const problems = new Linter().verify(code, {
    plugins: { i18n: { rules: { 'no-untranslated-text': noUntranslatedText } } },
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: { 'i18n/no-untranslated-text': 'error' },
  } as Linter.Config);
  expect(problems.filter((problem) => problem.fatal)).toEqual([]);
  return problems.length;
}

describe('B845: русский текст вне t()', () => {
  it.each([
    "const a = 'Тема';",
    'const a = `Счёт ${n}`;',
    'const a = <p>Тема</p>;',
    "t(key, { name: 'Анна' });",
  ])('отклоняет %s', (code) => expect(reports(code)).toBe(1));

  it.each([
    "t('Тема');",
    "t({ id: 'apply.verb', message: 'Откликнуться' });",
    "const a = <p title={t('Тема')}>{t('Язык')}</p>;",
    "const a = 'sec-seg'; // Тема",
  ])('пропускает %s', (code) => expect(reports(code)).toBe(0));
});
