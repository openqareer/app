import { describe, expect, it } from 'vitest';
import { parseResumeContent, type ParsedResume } from '../../src/features/workspace/resumeParser';
import { planResumeImport } from './resumeImport';

type Place = ParsedResume['experience'][number];

const place = (employer: string, dates: Partial<Place>, bullet: string): Place => ({
  title: 'Менеджер проектов',
  employer,
  responsibilities: [bullet],
  achievements: [],
  current: false,
  ...dates,
});

function planned(experience: Place[]) {
  const base = parseResumeContent('Тимофеев Денис');
  return planResumeImport({ ...base, experience }, { idPrefix: 'imp0000000001' });
}

const employers = (experience: Place[]) =>
  planned(experience).draft.experience.map((entry) => entry.employer);

describe('B811: места идут от последнего к первому', () => {
  const current = place(
    'Северная Верфь',
    { startDate: '2023', current: true },
    'Ведёт портфель проектов модернизации.',
  );
  const second = place(
    'Балтийские Краны',
    { startDate: '2021', endDate: '2023' },
    'Запустил линию сборки кранов.',
  );
  const first = place(
    'Невские Лифты',
    { startDate: '2020', endDate: '2021' },
    'Открыл сервисный центр лифтов.',
  );
  const oldest = place(
    'Ладожский Завод',
    { startDate: '2015', endDate: '2018' },
    'Сократил брак на литейной линии.',
  );

  it('место 2020–2021, записанное в файле выше места 2021–2023, встаёт ниже него', () => {
    expect(employers([current, first, second, oldest])).toEqual([
      'Северная Верфь',
      'Балтийские Краны',
      'Невские Лифты',
      'Ладожский Завод',
    ]);
  });

  it('текущее место первое, даже если файл его не первым', () => {
    expect(employers([oldest, first, current, second])[0]).toBe('Северная Верфь');
  });

  it('порядок файла уже верный — ничего не меняется', () => {
    expect(employers([current, second, first, oldest])).toEqual([
      'Северная Верфь',
      'Балтийские Краны',
      'Невские Лифты',
      'Ладожский Завод',
    ]);
  });

  it('место без дат остаётся там, где стояло, остальные меняются между собой', () => {
    const undated = place('Свободный Художник', {}, 'Вёл частные заказы.');
    expect(employers([current, first, undated, second])).toEqual([
      'Северная Верфь',
      'Балтийские Краны',
      'Свободный Художник',
      'Невские Лифты',
    ]);
  });

  it('пункты остаются у своего места, а не у соседнего', () => {
    const result = planned([first, second]);
    const evidence = new Map(result.evidence.map((fact) => [fact.memoryId, fact.statement]));

    const [top, next] = result.draft.experience;

    expect(top?.employer).toBe('Балтийские Краны');
    expect(top?.bulletMemoryIds.map((id) => evidence.get(id))).toEqual([
      'Запустил линию сборки кранов.',
    ]);
    expect(next?.bulletMemoryIds.map((id) => evidence.get(id))).toEqual([
      'Открыл сервисный центр лифтов.',
    ]);
  });

  it('при равном конце раньше начавшееся место ниже', () => {
    const long = place(
      'Долгий Холдинг',
      { startDate: '2018', endDate: '2021' },
      'Вёл направление.',
    );
    const short = place(
      'Короткий Стартап',
      { startDate: '2020', endDate: '2021' },
      'Собрал команду.',
    );
    expect(employers([long, short])).toEqual(['Короткий Стартап', 'Долгий Холдинг']);
  });

  it('месяцы различают места одного года', () => {
    const spring = place(
      'Весенняя Фабрика',
      { startDate: '2020-03', endDate: '2020-06' },
      'Наладил смену.',
    );
    const autumn = place(
      'Осенняя Фабрика',
      { startDate: '2020-09', endDate: '2020-12' },
      'Запустил цех.',
    );
    expect(employers([spring, autumn])).toEqual(['Осенняя Фабрика', 'Весенняя Фабрика']);
  });
});
