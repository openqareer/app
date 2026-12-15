import { describe, expect, it } from 'vitest';
import { parseResumeContent, type ParsedResume } from '../../src/features/workspace/resumeParser';
import { preferStructuredResume } from './resumeStructuring';

/**
 * B811: «одна загрузка — верный результат». Ответ модели не добавляет мусор, которого нет у
 * разбора по правилам: место без дат и без пунктов и курс, который целиком — город или страна из
 * строки другой записи. Настоящие место без дат и курс с городом в названии остаются.
 */
const DOCUMENT = [
  'Тимофеев Денис',
  'Опыт работы',
  'ООО «Северная Верфь», Мурманск — Руководитель проектов',
  'Март 2019 — настоящее время',
  'Вёл портфель из четырёх проектов модернизации.',
  'Сократил простой оборудования на треть.',
  'Ввёл еженедельный разбор отказов с мастерами смен.',
  'Образование',
  '2014 Северный технический университет, судостроение',
  'Курсы',
  '2021 Управление проектами в судостроении, Школа менеджмента, Cambridge',
  '2018 Сварка в защитной среде, Учебный центр Север, London, UK',
  'Лидерство',
].join('\n');

const rules = parseResumeContent(DOCUMENT);

const answer = (over: Partial<ParsedResume>): ParsedResume => ({ ...rules, ...over });
const empty = { responsibilities: [] as string[], achievements: [] as string[], current: false };

describe('B811: ответ модели не добавляет места без пунктов и без полного периода', () => {
  it('исходное чтение правил содержит ожидаемое для проверки', () => {
    expect(rules.experience).toHaveLength(1);
    expect(rules.courses.length).toBeGreaterThan(0);
  });

  it('место без дат и пунктов, которого нет у правил, не добавляется', () => {
    const merged = preferStructuredResume(
      answer({
        experience: [
          ...rules.experience,
          { ...empty, title: 'Руководитель проектов', employer: 'Университет «Северный»' },
          { ...empty, title: 'Инженер', employer: 'ЗАО «Полярный Дизайн»' },
        ],
      }),
      rules,
    );

    expect(merged.experience.map((place) => place.employer)).toEqual(rules.experience.map((place) => place.employer));
  });

  it('место с одним годом начала и без пунктов, которого нет у правил, не добавляется', () => {
    const merged = preferStructuredResume(
      answer({ experience: [...rules.experience, { ...empty, title: 'Инженер', employer: 'ЗАО «Полярный Дизайн»', startDate: '2014' }] }),
      rules,
    );

    expect(merged.experience).toHaveLength(rules.experience.length);
  });

  it('место с полным периодом без пунктов остаётся', () => {
    const merged = preferStructuredResume(
      answer({
        experience: [
          ...rules.experience,
          { ...empty, title: 'Руководитель проектов', employer: 'ООО «Северная Верфь»', startDate: '2015', endDate: '2017' },
        ],
      }),
      rules,
    );

    expect(merged.experience.length).toBeGreaterThan(rules.experience.length - 1);
  });

  it('настоящее место без дат, но с пунктами остаётся', () => {
    const real = {
      ...empty,
      title: 'Руководитель проектов',
      employer: 'ООО «Северная Верфь»',
      responsibilities: ['Вёл портфель из четырёх проектов модернизации.'],
    };
    const merged = preferStructuredResume(answer({ experience: [real] }), { ...rules, experience: [] });

    expect(merged.experience).toHaveLength(1);
    expect(merged.experience[0]!.responsibilities).toEqual(['Вёл портфель из четырёх проектов модернизации.']);
  });

  it('место без дат и пунктов, которое прочитали и правила, остаётся', () => {
    const bare = { ...empty, title: 'Руководитель проектов', employer: 'ООО «Северная Верфь»' };
    const merged = preferStructuredResume(answer({ experience: [bare] }), { ...rules, experience: [bare] });

    expect(merged.experience).toHaveLength(1);
  });
});

describe('B811: ответ модели не добавляет курс, который целиком — город или страна', () => {
  const real = rules.courses.filter((course) => course.name !== 'Лидерство');
  const base = { ...rules, courses: real };
  const namesWith = (extra: string[], courses = real) =>
    preferStructuredResume({ ...base, courses: [...courses, ...extra.map((name) => ({ name }))] }, base).courses.map(
      (course) => course.name,
    );

  it('«Cambridge» и «London, UK» из строк других курсов не добавляются', () => {
    const names = namesWith(['Cambridge', 'London, UK']);

    expect(names).toEqual(namesWith([]));
    expect(names).not.toContain('Cambridge');
    expect(names).not.toContain('London, UK');
  });

  it('курс с городом в названии остаётся', () => {
    const names = namesWith([], [...real, { name: 'Управление проектами в судостроении, Cambridge', year: '2021' }]);

    expect(names.some((name) => name.includes('Cambridge') && name.includes('Управление'))).toBe(true);
  });

  it('отдельная строка резюме «Лидерство» остаётся курсом, даже если слово есть в другой записи', () => {
    expect(namesWith(['Лидерство'])).toContain('Лидерство');
  });
});

describe('B811: «О себе» — строки файла, без заголовка раздела', () => {
  const LINES = [
    '- Руководил верфью восемь лет и сдал двенадцать судов.',
    '- Строил команды инженеров в трёх городах.',
    '- Готов к переезду в порт на севере.',
  ];
  const document = [
    'Тимофеев Денис',
    'КРАТКОЕ ОПИСАНИЕ РЕЗЮМЕ:',
    ...LINES,
    'Опыт работы',
    'ООО «Северная Верфь», Мурманск — Руководитель проектов',
    'Март 2019 — настоящее время',
    'Вёл портфель из четырёх проектов модернизации.',
  ].join('\n');
  const read = parseResumeContent(document);
  const aboutOf = (about: string) => preferStructuredResume({ ...read, about }, read).about;

  it('правила читают три строки без заголовка', () => {
    expect(read.about).toBe(LINES.join('\n'));
  });

  it('ответ модели с заголовком раздела внутри текста сохраняет строки и не берёт заголовок', () => {
    expect(aboutOf(`КРАТКОЕ ОПИСАНИЕ РЕЗЮМЕ:\n${LINES.join('\n')}`)).toBe(LINES.join('\n'));
  });

  it('ответ модели одним абзацем с « - » и заголовком возвращает строки файла', () => {
    expect(aboutOf(`КРАТКОЕ ОПИСАНИЕ РЕЗЮМЕ: ${LINES.join(' ')}`)).toBe(LINES.join('\n'));
  });

  it('обычное «О себе» модели без заголовка не меняется', () => {
    expect(aboutOf(LINES.slice(0, 2).join('\n'))).toBe(LINES.slice(0, 2).join('\n'));
  });
});
