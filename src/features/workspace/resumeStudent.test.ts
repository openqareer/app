import { describe, expect, it } from 'vitest';
import { splitPeriod } from './resumeEducationPeriod';
import { parseResumeContent } from './resumeParser';

/** B811: резюме студента. Все люди и учебные заведения в примерах вымышленные. */

const HH = `Тимофеева Дарья Олеговна
Женщина, 21 год, родилась 12 мая 2005
+7 900 000-00-00
daria.timofeeva@example.com
Проживает: Псков
Образование
Неоконченное высшее
2027
Псковский университет прикладных наук
Институт математики, прикладная информатика
Навыки
Python, SQL, Figma`;

const TWO_COLUMNS = `Тимофеева Дарья
Псков
daria.timofeeva@example.com
Образование
2022 — настоящее время
Псковский университет прикладных наук
прикладная информатика
2019 — 2022
Псковский колледж связи
сетевое администрирование
Навыки
Python, SQL`;

const DOCX = `Тимофеева Дарья
г. Великие Луки
Образование
2022 — настоящее время, Псковский университет прикладных наук, прикладная информатика
2019 – 2022, Великолукский колледж связи
Навыки
Python, SQL`;

const INSTITUTION_FIRST = `Тимофеева Дарья
Псков, Россия
Образование
Псковский университет прикладных наук, 2022 — настоящее время
Навыки
Python`;

const ENGLISH = `Daria Timofeeva
London, United Kingdom
daria.timofeeva@example.com
Education
Northfield University, Sep 2022 – Present
BSc Computer Science
Skills
Python, SQL`;

const schools = (text: string) =>
  parseResumeContent(text).education.map(({ institution, startDate, endDate }) => ({
    institution,
    startDate,
    endDate,
  }));

describe('B811: должность у студента', () => {
  it.each([
    ['hh', HH],
    ['PDF в две колонки', TWO_COLUMNS],
    ['DOCX', DOCX],
    ['учебное заведение первым', INSTITUTION_FIRST],
    ['английское', ENGLISH],
  ])('%s: не указана — поле пустое, город должностью не становится', (_, text) => {
    expect(parseResumeContent(text).targetRole).toBeUndefined();
  });

  it('указанная желаемая должность читается', () => {
    const text = HH.replace(
      'Образование',
      'Желаемая должность и зарплата\nСтажёр-аналитик\nОбразование',
    );
    expect(parseResumeContent(text).targetRole).toBe('Стажёр-аналитик');
  });

  it('должность строкой под именем читается и после города', () => {
    const text = DOCX.replace('г. Великие Луки', 'г. Великие Луки\nМладший тестировщик');
    expect(parseResumeContent(text).targetRole).toBe('Младший тестировщик');
  });
});

describe('B811: период не остаётся в названии вуза', () => {
  it('PDF в две колонки: период отдельной строкой', () => {
    expect(schools(TWO_COLUMNS)).toEqual([
      {
        institution: 'Псковский университет прикладных наук',
        startDate: '2022',
        endDate: undefined,
      },
      { institution: 'Псковский колледж связи', startDate: '2019', endDate: '2022' },
    ]);
  });

  it('DOCX: период в начале строки', () => {
    expect(schools(DOCX)).toEqual([
      {
        institution: 'Псковский университет прикладных наук, прикладная информатика',
        startDate: '2022',
        endDate: undefined,
      },
      { institution: 'Великолукский колледж связи', startDate: '2019', endDate: '2022' },
    ]);
  });

  it('период в конце строки', () => {
    expect(schools(INSTITUTION_FIRST)).toEqual([
      {
        institution: 'Псковский университет прикладных наук',
        startDate: '2022',
        endDate: undefined,
      },
    ]);
  });

  it('английское: месяц и Present', () => {
    expect(schools(ENGLISH)).toEqual([
      { institution: 'Northfield University', startDate: '2022', endDate: undefined },
    ]);
  });

  it('период строкой под специальностью относится к тому же вузу', () => {
    const text = `Тимофеева Дарья
Образование
Псковский университет прикладных наук
прикладная информатика
2022 — настоящее время
Псковский колледж связи
сетевое администрирование
2019 — 2022`;
    expect(schools(text)).toEqual([
      {
        institution: 'Псковский университет прикладных наук',
        startDate: '2022',
        endDate: undefined,
      },
      { institution: 'Псковский колледж связи', startDate: '2019', endDate: '2022' },
    ]);
  });

  it('один год через запятую или тире — тоже дата, а не часть названия', () => {
    const text = `Тимофеева Дарья
Образование
Псковский университет прикладных наук, 2026
прикладная информатика
2022 — Псковский колледж связи
сетевое администрирование`;
    expect(schools(text)).toEqual([
      {
        institution: 'Псковский университет прикладных наук',
        startDate: undefined,
        endDate: '2026',
      },
      { institution: 'Псковский колледж связи', startDate: undefined, endDate: '2022' },
    ]);
  });

  it('число в самом названии вуза остаётся', () => {
    const text = `Тимофеева Дарья
Образование
Псковский университет 2035
прикладная информатика`;
    expect(schools(text)[0]?.institution).toBe('Псковский университет 2035');
  });

  it('hh: год выпуска колонкой остаётся годом выпуска', () => {
    expect(schools(HH)).toEqual([
      {
        institution: 'Псковский университет прикладных наук',
        startDate: undefined,
        endDate: '2027',
      },
    ]);
  });
});

describe('B811: резюме с опытом', () => {
  const WORKER = `Орлова Мария
Казань
Руководитель отдела закупок
Опыт работы
март 2020 — настоящее время
ООО «Образец», Казань
Руководитель отдела закупок
Управляет группой из 4 человек.
Образование
2008 — 2013, Казанский университет прикладных наук`;

  it('город под именем не должность', () => {
    expect(parseResumeContent(WORKER).targetRole).toBe('Руководитель отдела закупок');
  });

  it('должность вне списка слов читается как раньше', () => {
    const text = WORKER.replace('Казань\nРуководитель отдела закупок', 'Кладовщик-приёмщик');
    expect(parseResumeContent(text).targetRole).toBe('Кладовщик-приёмщик');
  });
});

describe('B811: длинная строка из файла не вешает разбор', () => {
  it('строка длиннее строки об учёбе не разбирается на период', () => {
    expect(splitPeriod(`${'а'.repeat(400)} 2019 — 2022`).found).toBe(false);
  });
});
