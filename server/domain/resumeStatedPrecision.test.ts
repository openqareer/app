import { describe, expect, it } from 'vitest';
import { statedDates, statedLevel } from './resumeStatedPrecision';

const SOURCE = [
  '2009 – 2012 Руководитель проекта',
  '2012-2014 Директор по продажам',
  'Март 2015 – 2016 Консультант',
  'Иностранные языки: английский (свободно), французский (разговорный)',
].join('\n');

describe('B811: месяц, которого в резюме нет, не появляется', () => {
  it('«2009 – 2012» остаётся годами, даже если модель дописала январь и декабрь', () => {
    expect(statedDates({ startDate: '2009-01', endDate: '2012-12' }, SOURCE)).toEqual({
      startDate: '2009',
      endDate: '2012',
    });
  });

  it('названный месяц сохраняется', () => {
    const dates = { startDate: '2015-03', endDate: '2016' };
    expect(statedDates(dates, SOURCE)).toEqual(dates);
    expect(statedDates({ startDate: '2020-05', endDate: undefined }, '05.2020 – по наст. время')).toEqual({
      startDate: '2020-05',
      endDate: undefined,
    });
  });
});

describe('B811: что не считается месяцем и что считается', () => {
  const dates = { startDate: '2009-01', endDate: '2012-12' };
  const years = { startDate: '2009', endDate: '2012' };

  it.each(['Маркетинг', 'Marketing', 'Junior'])('слово «%s» перед годами — не месяц', (word) => {
    expect(statedDates(dates, `${word} 2009 – 2012`)).toEqual(years);
  });

  it('годы учёбы не стирают месяцы работы за те же годы', () => {
    const source = 'Январь 2009 — Декабрь 2012 Инженер\nОбразование\n2009–2012 Университет';
    expect(statedDates(dates, source)).toEqual(dates);
  });

  it('длинный повтор начала месяца не подвешивает разбор', () => {
    const started = Date.now();
    statedDates(dates, `${'мар'.repeat(20_000)} x 2009 – 2012`);
    expect(Date.now() - started).toBeLessThan(1_000);
  });
});

describe('B811: уровень языка из резюме не теряется', () => {
  it('дописывается в скобках, если модель вернула только название', () => {
    expect(statedLevel('английский', SOURCE)).toBe('английский (свободно)');
    expect(statedLevel('Французский', SOURCE)).toBe('Французский (разговорный)');
  });

  it('без уровня в тексте и с уже указанным уровнем название не меняется', () => {
    expect(statedLevel('немецкий', SOURCE)).toBe('немецкий');
    expect(statedLevel('английский (B2)', SOURCE)).toBe('английский (B2)');
  });
});
