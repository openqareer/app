import { describe, expect, it } from 'vitest';
import { MARKDOWN_LAYOUT_RESUME, PDFJS_LAYOUT_RESUME } from './resumePdfLayoutFixtures';
import { parseResumeContent } from './resumeParser';

/**
 * B811: a non-standard resume read from a PDF. The first import of a real file kept the rules'
 * answer, and the rules cut it in pieces: the marker «•» stood on a line of its own, a period
 * «по наст. время» was not a period, a title wrapped onto a second line lost its tail, roles
 * nested under one employer lost the employer. The text has the same line layout, an invented person.
 */
const places = (text: string) =>
  parseResumeContent(text).experience.map((place) => [
    place.employer,
    place.title,
    place.startDate,
    place.endDate,
    place.current,
  ]);

const EXPECTED_PLACES = [
  ['Грузовик Плюс', 'Руководитель сети распределительных центров', '2022', undefined, true],
  ['Мегастор', 'Заместитель директора по логистике и цепям поставок', '2020', '2022', false],
  ['Лавка Онлайн', 'Директор по операциям', '2018', '2020', false],
  [
    'AlfaTrans./TransLab',
    'Начальник склада и транспортного отдела регионального филиала оптовой компании строительных материалов',
    '2014',
    '2018',
    false,
  ],
  [
    'Колледж «Меридиан»',
    'Руководитель учебного склада и практики студентов в проекте Колледж «Меридиан»',
    '2013',
    '2014',
    false,
  ],
  [
    'Университет «Горизонт»',
    'Старший преподаватель кафедры транспорта (заочное отделение для студентов магистратуры)',
    '2011',
    '2013',
    false,
  ],
  ['Северная Дистрибуция', 'Начальник склада готовой продукции', '2009', '2011', false],
  [
    'Северная Дистрибуция',
    'Руководитель проекта «Новый склад Омск» - проект по запуску распределительного центра для сети «Дом и Сад»',
    '2007',
    '2009',
    false,
  ],
  ['Северная Дистрибуция', 'Senior Supply Chain Manager', '2005', '2007', false],
];

describe('B811: PDF, прочитанный pdf.js: период на своей строке, маркер отдельной строкой', () => {
  const parsed = parseResumeContent(PDFJS_LAYOUT_RESUME);

  it('«2021 – по наст. время» — текущее место, а не потеря периода', () => {
    expect(places(PDFJS_LAYOUT_RESUME)[0]).toEqual(EXPECTED_PLACES[0]);
  });

  it('все места названы целиком: работодатель, должность в две строки, должности под одним работодателем', () => {
    expect(places(PDFJS_LAYOUT_RESUME).slice(0, EXPECTED_PLACES.length)).toEqual(EXPECTED_PLACES);
  });

  it('предложение вместо должности не режется на должность и «работодателя»', () => {
    const sentence = parsed.experience[EXPECTED_PLACES.length];
    expect(sentence).toMatchObject({ title: '', employer: '', startDate: '1999', endDate: '2005' });
    expect(sentence.responsibilities.join(' ')).toContain(
      'Работал в разные годы кладовщиком, диспетчером и экспедитором',
    );
    expect(parsed.experience).toHaveLength(EXPECTED_PLACES.length + 1);
  });

  it('описание компании не становится должностью и местом, а остаётся строкой места', () => {
    const megastore = parsed.experience[1];
    expect(megastore.location ?? '').toBe('');
    expect(megastore.responsibilities.join('\n')).toContain(
      'Розничная сеть бытовой техники, 140 магазинов в четырёх регионах',
    );
  });

  it('маркер «•» не попадает в обязанности и не стоит записью сам по себе', () => {
    for (const place of parsed.experience) {
      for (const line of [...place.responsibilities, ...place.achievements]) {
        expect(line.trim()).not.toMatch(/^[•\-*●]?$/u);
        expect(line).not.toMatch(/^[•●]/u);
      }
    }
    expect(
      parsed.experience[2].responsibilities.length + parsed.experience[2].achievements.length,
    ).toBeGreaterThanOrEqual(6);
  });

  it('пункт, перенесённый на вторую строку, остаётся одним пунктом', () => {
    const everything = parsed.experience.flatMap((place) => [
      ...place.responsibilities,
      ...place.achievements,
    ]);
    expect(everything).toContain(
      'Организация приёмки, комплектации и отправки заказов; контроль качества сборки и возвратов;',
    );
  });

  it('«О себе» без одинокого маркера', () => {
    expect(parsed.about).toBeDefined();
    expect(parsed.about).not.toMatch(/^\s*[•●]\s*$/mu);
    expect(parsed.about).toContain('12+ + лет в складской логистике');
  });

  it('имя читается из строки заглавными буквами', () => {
    expect(parsed.fullName).toBe('Тимофеев Денис');
  });

  it('образование без лишнего пробела внутри слова', () => {
    expect(parsed.education.map((item) => item.institution)).toContain(
      'Nordic Supply Chain Academy, Hamburg',
    );
  });

  it('курс, перенесённый на вторую строку, не распадается на два', () => {
    const names = parsed.courses.map((course) => course.name);
    expect(parsed.courses).toHaveLength(5);
    expect(names.some((name) => /^DE,\s*Mar$/u.test(name))).toBe(false);
    expect(names.find((name) => name.includes('Warehouse Operations'))).toContain(
      'Hamburg, DE, Mar',
    );
  });

  it('«свободно» не превращается в уровень C2: уровня в резюме нет', () => {
    const english = parsed.languages.find((language) => language.name === 'Английский');
    expect(english?.cefr).toBeUndefined();
    expect(english?.sourceLabel).toBe('свободно');
  });
});

describe('B811: то же резюме в Markdown инспектора: строка «период работодатель должность»', () => {
  const parsed = parseResumeContent(MARKDOWN_LAYOUT_RESUME);

  it('все места и их периоды на месте, текущее место не потеряно', () => {
    const dates = parsed.experience.map((place) => [place.startDate, place.endDate, place.current]);
    expect(dates.slice(0, 9)).toEqual(
      EXPECTED_PLACES.map((place) => [place[2], place[3], place[4]]),
    );
    expect(parsed.experience).toHaveLength(10);
  });

  it('работодатель и должность делятся там, где в строке есть название роли', () => {
    expect(places(MARKDOWN_LAYOUT_RESUME).slice(1, 9)).toEqual(EXPECTED_PLACES.slice(1, 9));
  });

  it('курсы, склеенные в одну строку годами, делятся по годам', () => {
    expect(parsed.courses).toHaveLength(5);
    expect(parsed.courses.map((course) => course.year)).toEqual([
      '2019',
      '2016',
      '2014',
      '2012',
      '2008',
    ]);
  });

  it('«свободно» без уровня', () => {
    const english = parsed.languages.find((language) => language.name === 'Английский');
    expect(english?.cefr).toBeUndefined();
  });
});
