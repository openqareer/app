import { compileMessage } from '@lingui/message-utils/compileMessage';
import { afterEach, describe, expect, it } from 'vitest';
import { createTranslator, setTranslatorSource, t } from './t';

const VACANCIES =
  '{count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}}';

afterEach(() => setTranslatorSource(null));

describe('B845: t()', () => {
  it('без словаря отдаёт русский текст как есть', () => {
    expect(t('Часовой пояс')).toBe('Часовой пояс');
    expect(t({ id: 'apply.verb', message: 'Откликнуться' })).toBe('Откликнуться');
  });

  it('подставляет значения', () => {
    expect(t('Здравствуйте, {name}', { name: 'Анна' })).toBe('Здравствуйте, Анна');
  });

  it.each([
    [1, '1 вакансия'],
    [3, '3 вакансии'],
    [5, '5 вакансий'],
    [11, '11 вакансий'],
    [21, '21 вакансия'],
    [1.5, '1,5 вакансии'],
  ])('русские формы числа: %s', (count, expected) => {
    expect(t(VACANCIES, { count })).toBe(expected);
  });

  it('на английском берёт перевод, а непереведённое показывает по-русски', () => {
    const english = createTranslator('en', {
      'Часовой пояс': ['Time zone'],
      'apply.verb': ['Apply'],
      [VACANCIES]: compileMessage('{count, plural, one {# job} other {# jobs}}'),
    });
    setTranslatorSource(() => english);
    expect(t('Часовой пояс')).toBe('Time zone');
    expect(t({ id: 'apply.verb', message: 'Откликнуться' })).toBe('Apply');
    expect([1, 5].map((count) => t(VACANCIES, { count }))).toEqual(['1 job', '5 jobs']);
    expect(t('Тема')).toBe('Тема');
  });
});
