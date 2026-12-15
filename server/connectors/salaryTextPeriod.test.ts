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
});
