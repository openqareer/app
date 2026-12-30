import { expect, it } from 'vitest';
import { letterFileName } from './atsFacts';

it.each([
  ['Dear Hiring Team', 'Мила Пример', 'Mila Primer Cover Letter.pdf'],
  ['Dear Hiring Team', 'Mila Primer', 'Mila Primer Cover Letter.pdf'],
  ['Добрый день', 'Мила Пример', 'Мила Пример Cover Letter.pdf'],
])('%s, %s → %s', (text, name, file) => {
  expect(letterFileName(text, name)).toBe(file);
});
