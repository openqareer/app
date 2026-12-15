import { describe, expect, it } from 'vitest';
import { parseSalaryText } from './telegramChannelParser';

describe('B866: период зарплаты из слов рядом с суммой', () => {
  it.each([
    ['Pay Rate: $15/hour', 15, undefined, 'hour'],
    ['Compensation: $15 per hour', 15, undefined, 'hour'],
    ['Hourly: $18 - $25 / hr', 18, 25, 'hour'],
    ['Ставка $20 в час', 20, undefined, 'hour'],
    ['$4,500 per month', 4500, undefined, 'month'],
    ['$4,500 - $6,000 a month', 4500, 6000, 'month'],
    ['$3000 в месяц', 3000, undefined, 'month'],
    ['$157,500 - $283,500 per year', 157500, 283500, 'year'],
    ['€90,000 annually', 90000, undefined, 'year'],
    ['$120,000 в год', 120000, undefined, 'year'],
    ['$120,000/yr', 120000, undefined, 'year'],
  ])('%s', (text, from, to, period) => {
    const salary = parseSalaryText(text);
    expect(salary?.from).toBe(from);
    expect(salary?.to).toBe(to);
    expect(salary?.period).toBe(period);
  });

  it('«в день», «в неделю», «за смену» — период неизвестен, а не месяц', () => {
    for (const text of [
      '$200 per day',
      '$800 a week',
      '$150 в день',
      '$500 в неделю',
      '$300 за смену',
    ]) {
      expect(parseSalaryText(text)?.period, text).toBe('unknown');
    }
  });

  it('период из текста не заверен источником: рынок и baseSalary его не берут', () => {
    const salary = parseSalaryText('Pay Rate: $15/hour');
    expect(salary?.periodFromText).toBe(true);
    expect(salary?.periodEvidence).toBeUndefined();
  });

  it('без слов о периоде период не называется; рубли в месяц читаются', () => {
    expect(parseSalaryText('$157,500 - $283,500')?.period).toBeUndefined();
    expect(parseSalaryText('от 150 000 руб. в месяц')?.period).toBe('month');
    expect(parseSalaryText('300 руб в час')?.period).toBe('hour');
    expect(parseSalaryText('от 150 000 руб')?.period).toBeUndefined();
  });

  it.each([
    ['$80k/year', 80_000, undefined, 'year'],
    ['$80k - $95k per year', 80_000, 95_000, 'year'],
    ['$80K–$120K', 80_000, 120_000, undefined],
    ['€60k', 60_000, undefined, undefined],
    ['€60-80k', 60_000, 80_000, undefined],
    ['$80 k annually', 80_000, undefined, 'year'],
  ])('тысячи с «k»: %s', (text, from, to, period) => {
    const salary = parseSalaryText(text);
    expect(salary?.from, text).toBe(from);
    expect(salary?.to, text).toBe(to);
    expect(salary?.period, text).toBe(period);
  });

  it('«$1.5M» и «$20 million» — не зарплата', () => {
    expect(parseSalaryText('Raised $1.5M in funding')).toBeUndefined();
    expect(parseSalaryText('Revenue $20 million')).toBeUndefined();
  });

  it('период — только целые слова: часть слова, бонус и другая строка не считаются', () => {
    expect(parseSalaryText('от 200 000 руб частичная занятость')?.period).toBeUndefined();
    expect(parseSalaryText('300 000 руб.\nГодовой бонус')?.period).toBeUndefined();
    expect(parseSalaryText('300 000 руб.\nЧасовой пояс МСК')?.period).toBeUndefined();
    expect(parseSalaryText('$120,000 annual bonus')?.period).toBeUndefined();
    expect(parseSalaryText('$120,000\nper year')?.period).toBeUndefined();
    expect(parseSalaryText('$120,000 annually')?.period).toBe('year');
    expect(parseSalaryText('$120,000 yearly bonus')?.period).toBeUndefined();
    expect(parseSalaryText('$20 hourly')?.period).toBe('hour');
    expect(parseSalaryText('500 000 руб в год')?.period).toBe('year');
    expect(parseSalaryText('500 000 руб/мес')?.period).toBe('month');
  });
});
