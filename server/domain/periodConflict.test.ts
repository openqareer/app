import { describe, expect, it } from 'vitest';
import { longerThanPlace } from './periodConflict';

const TODAY = '2026-12-23';
const since = { startDate: '2026-07' };

describe('longerThanPlace', () => {
  it.each([
    ['Удвоил выручку за два года.', 'за два года'],
    ['Удвоил выручку за последние 2 года.', 'за последние 2 года'],
    ['Doubled revenue in 3 years.', 'in 3 years'],
    ['Снизил отток за полтора года.', 'за полтора года'],
  ])('%s', (text, said) => {
    expect(longerThanPlace(text, since, TODAY)).toBe(said);
  });

  it.each([
    'Вырастил сервис за пять месяцев.',
    'Launched the first version in under 3 months.',
    'Подвёл итоги за 2025 год.',
    'Заключил контракт на 5 лет.',
    'Перенёс архив за 10 лет в новую систему.',
    'Migrated over 10 years of records.',
    'Сократил срок на 30 %.',
  ])('не спорит: %s', (text) => {
    expect(longerThanPlace(text, since, TODAY)).toBeNull();
  });

  it('у закрытого места считает до его конца, без начала не сравнивает', () => {
    const closed = { startDate: '2020', endDate: '2021' };
    expect(longerThanPlace('Вырос за 2 года.', closed, TODAY)).toBeNull();
    expect(longerThanPlace('Вырос за 3 года.', closed, TODAY)).toBe('за 3 года');
    expect(longerThanPlace('Вырос за 30 лет.', {}, TODAY)).toBeNull();
  });
});
