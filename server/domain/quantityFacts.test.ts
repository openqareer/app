import { describe, expect, it } from 'vitest';
import { quantityFacts, unsourcedQuantities } from './quantityFacts';

const values = (text: string) => quantityFacts(text).map(({ value }) => value);

describe('quantityFacts', () => {
  it('сводит разные записи одного числа к одному значению', () => {
    expect(values('2,5 млн')).toEqual([2_500_000]);
    expect(values('2.5M jobs')).toEqual([2_500_000]);
    expect(values('179 тысяч')).toEqual([179_000]);
    expect(values('179K sources')).toEqual([179_000]);
    expect(values('2 160 изменений')).toEqual([2_160]);
    expect(values('2,160 merged')).toEqual([2_160]);
    expect(values('99,5%')).toEqual([99.5]);
  });

  it('не принимает первую букву слова за миллион или тысячу', () => {
    expect(values('6 month')).toEqual([6]);
    expect(values('6 клиентов')).toEqual([6]);
    expect(values('3 best')).toEqual([3]);
  });
});

describe('unsourcedQuantities', () => {
  it('пропускает перевод числа на другой язык и числа словами', () => {
    expect(
      unsourcedQuantities('Built a base of 2.5M jobs in five months, 6 languages', [
        'За пять месяцев собрал 2,5 млн вакансий, шесть языков',
      ]),
    ).toEqual([]);
  });

  it('находит число, которого нет в источнике, и число словом', () => {
    expect(unsourcedQuantities('Сократил сроки на 30 %', ['Сократил сроки'])).toEqual([
      { value: 30, percent: true },
    ]);
    expect(unsourcedQuantities('Led seven teams', ['Руководил командами'])).toEqual([
      { value: 7, percent: false },
    ]);
  });

  it('40 млн не доказывает 40 %, а «с 25 до 85 процентов» доказывает оба процента', () => {
    expect(unsourcedQuantities('Рост 40 %', ['бюджет 40 млн'])).toHaveLength(1);
    expect(unsourcedQuantities('from 25% to 85%', ['с 25 до 85 процентов'])).toEqual([]);
    expect(unsourcedQuantities('25 человек', ['двадцать пять человек'])).toEqual([]);
  });
});
