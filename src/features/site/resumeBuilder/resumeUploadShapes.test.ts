import { describe, expect, it } from 'vitest';
import { resumeFromText } from './resumeFromText';

/** Четыре обычных устройства резюме на пяти языках: что находит загрузка файла. */
interface Words {
  readonly title: string;
  readonly experience: string;
  readonly education: string;
  readonly skills: string;
  readonly start: string;
  readonly end: string;
  readonly ongoing: string;
  readonly company: string;
  readonly bullet: string;
  readonly school: string;
}

const LANGUAGES: Readonly<Record<string, Words>> = {
  en: {
    title: 'Project Manager',
    experience: 'Work Experience',
    education: 'Education',
    skills: 'Skills',
    start: 'January 2020',
    end: 'March 2024',
    ongoing: 'Present',
    company: 'Example Ltd',
    bullet: 'Led 12 projects with a budget of 2 million pounds.',
    school: 'University of Leeds, Computer Science',
  },
  de: {
    title: 'Projektleiter',
    experience: 'Berufserfahrung',
    education: 'Ausbildung',
    skills: 'Kenntnisse',
    start: 'Januar 2020',
    end: 'März 2024',
    ongoing: 'heute',
    company: 'Beispiel GmbH',
    bullet: 'Leitete 12 Projekte mit einem Budget von 2 Mio. Euro.',
    school: 'Technische Universität Berlin, Informatik',
  },
  es: {
    title: 'Jefe de proyecto',
    experience: 'Experiencia laboral',
    education: 'Formación',
    skills: 'Habilidades',
    start: 'enero 2020',
    end: 'marzo 2024',
    ongoing: 'actualidad',
    company: 'Ejemplo SL',
    bullet: 'Dirigí 12 proyectos con un presupuesto de 2 millones.',
    school: 'Universidad de Sevilla, Informática',
  },
  fr: {
    title: 'Chef de projet',
    experience: 'Expérience professionnelle',
    education: 'Formation',
    skills: 'Compétences',
    start: 'janvier 2020',
    end: 'mars 2024',
    ongoing: 'aujourd’hui',
    company: 'Exemple SARL',
    bullet: 'Pilotage de 12 projets avec un budget de 2 millions.',
    school: 'Université de Lyon, Informatique',
  },
  'pt-br': {
    title: 'Gerente de projetos',
    experience: 'Experiência profissional',
    education: 'Formação',
    skills: 'Habilidades',
    start: 'janeiro 2020',
    end: 'março 2024',
    ongoing: 'atual',
    company: 'Exemplo Ltda',
    bullet: 'Liderei 12 projetos com orçamento de 2 milhões.',
    school: 'Universidade de São Paulo, Computação',
  },
};

const SHAPES = {
  'A: даты, компания, должность': (w: Words) => [
    `${w.start} - ${w.end}`,
    w.company,
    w.title,
    w.bullet,
  ],
  'B: должность, компания, даты': (w: Words) => [
    w.title,
    w.company,
    `${w.start} - ${w.end}`,
    `• ${w.bullet}`,
  ],
  'C: даты цифрами над строкой «должность, компания»': (w: Words) => [
    '01/2020 - 03/2024',
    `${w.title}, ${w.company}`,
    `• ${w.bullet}`,
  ],
  'D: «должность, компания», даты цифрами по сегодня': (w: Words) => [
    `${w.title}, ${w.company}`,
    `01/2020 - ${w.ongoing}`,
    `• ${w.bullet}`,
  ],
} as const;

const file = (w: Words, place: readonly string[]): string =>
  [
    'Max Muster',
    w.title,
    'Berlin',
    'max@example.com',
    '',
    w.experience,
    ...place,
    '',
    w.education,
    '2011 - 2015',
    w.school,
    '',
    w.skills,
    'Jira, Excel',
  ].join('\n');

const CASES = Object.entries(LANGUAGES).flatMap(([language, words]) =>
  Object.entries(SHAPES).map(([shape, place]) => ({ language, shape, words, place })),
);

/** «01.2020» и «01/2020» — одна и та же запись месяца. */
const month = (value: string) => value.replace('/', '.');

describe('B919: 20 обычных файлов дают место работы, учёбу и навыки', () => {
  it.each(CASES)('$language, $shape', ({ shape, words, place }) => {
    const { resume, usable } = resumeFromText(file(words, place(words)));
    const ongoing = shape.startsWith('D');

    expect(usable).toBe(true);
    expect(
      resume.jobs.map((job) => ({
        role: job.role,
        company: job.company,
        start: month(job.start),
        end: month(job.end),
        current: job.current,
        bullets: job.bullets,
      })),
    ).toEqual([
      {
        role: words.title,
        company: words.company,
        start: '01.2020',
        end: ongoing ? '' : '03.2024',
        current: ongoing,
        bullets: [words.bullet],
      },
    ]);
    expect(resume.education).toHaveLength(1);
    const study = resume.education[0]!;
    expect(`${study.school}, ${study.degree}`).toContain(words.school);
    expect(study.year).toBe('2015');
    expect(resume.skills).toBe('Jira, Excel');
  });
});

describe('B919: раздел опыта есть, а места не разобрать', () => {
  const unreadable = [
    'Julia Becker',
    '',
    'Berufserfahrung',
    'Viele Jahre in der Buchhaltung.',
    'Monatsabschluss und Steuern.',
    '',
    'Ausbildung',
    'Universität Hamburg, B.Sc. BWL, 2017',
    '',
    'Kenntnisse',
    'DATEV, SAP',
  ].join('\n');

  it('учёба и навыки взяты, строки опыта лежат в поле для правки', () => {
    const { resume, usable, partial } = resumeFromText(unreadable);
    expect([usable, partial]).toEqual([false, true]);
    expect(resume.jobs).toHaveLength(1);
    expect(resume.jobs[0]).toMatchObject({
      role: '',
      company: '',
      bullets: ['Viele Jahre in der Buchhaltung.', 'Monatsabschluss und Steuern.'],
    });
    expect(resume.education[0]!.school).toBe('Universität Hamburg');
    expect(resume.skills).toBe('DATEV, SAP');
  });

  it('прочитанные наполовину места остаются как прочитаны', () => {
    const half = 'Julia Becker\n\nBerufserfahrung\nBuchhaltung\n2019 bis 2021\n- Abschluss';
    const { resume, partial } = resumeFromText(half);
    expect(partial).toBe(true);
    expect(resume.jobs[0]!.bullets).toContain('Buchhaltung');
  });

  it.each([
    ['без разделов', 'Julia Becker\nHallo'],
    ['по-русски', 'Анна Смирнова\n\nОпыт работы\nМного лет в бухгалтерии.'],
  ])('%s — всё как раньше', (_name, text) => {
    expect(resumeFromText(text).partial).toBeUndefined();
  });
});

describe('B919: где разбор не уверен, черновик не заменяется', () => {
  it('английский файл с непрочитанным периодом остаётся у общего разбора и не склеивает места', () => {
    const { resume } = resumeFromText(
      'Max Muster\n\nExperience\nEngineer, Acme Ltd\n2021 - Present\n- Built API\nAnalyst, Initech Ltd\nJanuary 2015 - March 2019 (4 years 3 months)\n- Reports',
    );
    const acme = resume.jobs.find((job) => job.company.includes('Acme'));
    expect(acme?.bullets.join(' ') ?? '').not.toContain('Initech');
  });

  it.each([
    ['непрочитанный период', 'Ingenieur, Alt GmbH\n2021 - 2023\n- API\nAnalyst, Neu GmbH\n2015 to 2019\n- SQL'],
    ['даты сверху, компания не видна по форме', '2019 - 2021\nSiemens\nProjektleiterin\nTeam geführt.'],
    ['даты сверху, «компания, город»', '2019 - 2021\nSiemens, München\n- Team'],
  ])('%s', (_name, experience) => {
    const read = resumeFromText(`Julia Becker\n\nBerufserfahrung\n${experience}`);
    expect([read.usable, read.partial]).toEqual([false, true]);
  });

  it('длинный неразобранный раздел не обрезается', () => {
    const lines = Array.from({ length: 45 }, (_, index) => `Aufgabe Nummer ${index}.`);
    const { resume } = resumeFromText(`Julia Becker\n\nBerufserfahrung\n${lines.join('\n')}`);
    expect(resume.jobs.flatMap((job) => job.bullets)).toEqual(lines);
  });
});
