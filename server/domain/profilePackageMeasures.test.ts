import { describe, expect, it } from 'vitest';
import { measuresOf, named } from './profilePackageMeasures';

const facts = (text: string) => measuresOf(text).map(({ value, units }) => [value, units]);

describe('число вместе с единицей', () => {
  it('единица стоит после числа и общая у «с 10 до 3 дней»', () => {
    expect(facts('Сократил релиз с 10 до 3 дней')).toEqual([
      [10, ['time:day']],
      [3, ['time:day']],
    ]);
    expect(facts('Built 1.2M listings from 64K sources')).toEqual([
      [1_200_000, ['listi']],
      [64_000, ['sourc']],
    ]);
    expect(facts('не из 64, а из 46 тысяч источников')).toEqual([
      [64, ['источ']],
      [46_000, ['источ']],
    ]);
    expect(facts('Raised CSAT from 31% to 84%')).toEqual([
      [31, ['%']],
      [84, ['%']],
    ]);
  });

  it('то же число о другом — другой факт, без единицы хватает числа', () => {
    const [people] = measuresOf('Руковожу командой 40 человек');
    expect(named(people!, measuresOf('Проверка идёт 10 минут вместо 40 минут'))).toBe(false);
    expect(named(people!, measuresOf('Команда: 40'))).toBe(true);
    expect(named(measuresOf('40 инженеров')[0]!, measuresOf('40 опытных инженеров'))).toBe(true);
  });

  it('длинный ряд чисел не останавливает службу', () => {
    expect(measuresOf('40 '.repeat(10_000))).toHaveLength(10_000);
  });
});
