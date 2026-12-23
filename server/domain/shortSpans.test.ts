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

  it('другие числа и слова сроком не считаются', () => {
    expect(
      lostSpans('Вёл 2 проекта и 12 месяцев поддержки, 1,5 года; a year-round day care.', ''),
    ).toEqual([]);
  });
});
