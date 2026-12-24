import { describe, expect, it } from 'vitest';
import { lostSpans } from './shortSpans';

describe('короткие сроки прежнего текста', () => {
  it('пропавший срок до трёх единиц виден, сказанный по-другому — нет', () => {
    const old = 'Launched a SaaS platform in under 3 months.';
    expect(lostSpans(old, 'Launched a SaaS platform with payments.')).toEqual(['3 months']);
    expect(lostSpans(old, 'Launched it in less than three months.')).toEqual([]);
    expect(lostSpans(old, 'Запустил платформу меньше чем за три месяца.')).toEqual([]);
    expect(lostSpans(old, 'Launched it in 3 weeks.')).toEqual(['3 months']);
  });

  it('срок в одну единицу виден и числом, и словами', () => {
    const old = 'Shipped the first version within one week.';
    expect(lostSpans(old, 'Shipped the first version.')).toEqual(['one week']);
    for (const same of ['Shipped in a week.', 'Live in 1 week.', 'Выпустил версию за неделю.'])
      expect(lostSpans(old, same)).toEqual([]);
    expect(lostSpans('Выпустил версию за неделю.', 'Выпустил версию.')).toEqual(['за неделю']);
    expect(lostSpans('Разобрал 500 заявок за месяц.', 'Разбирал 500 заявок в месяц.')).toEqual([]);
    expect(lostSpans('Три смены в неделю, раз в месяц отчёт, за дни до запуска.', '')).toEqual([]);
  });

  it('другие числа и слова сроком не считаются', () => {
    expect(
      lostSpans('Вёл 2 проекта и 12 месяцев поддержки, 1,5 года; a year-round day care.', ''),
    ).toEqual([]);
  });
});
