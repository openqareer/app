// B809: подпись в конце одного поля конструктора снимает номер в начале соседнего.
import { describe, expect, it } from 'vitest';
import { EMPTY_BUILDER_RESUME, EMPTY_JOB, type BuilderResume } from '../../shared/resumeBuilder/model';
import { scrubBuilderPdn } from './builderResumeImport';

const NUMBER = '4510 123456';
const job = { ...EMPTY_JOB, company: 'ООО «Север»', role: 'Бухгалтер', bullets: ['Вела учёт'] };
const base: BuilderResume = { ...EMPTY_BUILDER_RESUME, fullName: 'Анна', jobs: [job] };

const CASES: ReadonlyArray<readonly [string, Partial<BuilderResume>]> = [
  ['должность → компания', { jobs: [{ ...job, role: 'Паспорт:', company: NUMBER }] }],
  ['компания → город', { jobs: [{ ...job, company: 'Паспорт', city: NUMBER }] }],
  ['о себе → результаты', { about: 'Готова к переезду. Паспорт:', results: [NUMBER] }],
  ['навыки → языки', { skills: 'Excel, паспорт -', languages: NUMBER }],
  [
    'последний пункт → следующее место',
    { jobs: [{ ...job, bullets: ['Паспорт серия и номер:'] }, { ...job, company: NUMBER }] },
  ],
  ['СНИЛС в соседнем поле', { about: 'СНИЛС:', results: ['123-456-789 00 выдан давно'] }],
  ['номер, за которым идёт текст', { about: 'паспорт', results: [`${NUMBER}, Москва`] }],
  ['номер паспорта', { about: 'Номер паспорта:', results: [NUMBER] }],
  ['паспорт РФ и запятая', { about: 'Мои данные. Паспорт РФ:', results: ['4510, 123456'] }],
  ['внутри одного поля', { about: `Паспорт серия и номер:\n${NUMBER}, Москва` }],
  ['серия и номер без слова «паспорт»', { about: `Мои данные, серия и номер:\n${NUMBER}` }],
  ['документ, удостоверяющий личность', { about: 'Документ, удостоверяющий личность:', results: [`${NUMBER}, Москва`] }],
  ['загранпаспорт', { about: 'Есть загранпаспорт:', results: ['53 0123456, до 2030'] }],
];

describe('B809: соседние поля конструктора', () => {
  it.each(CASES)('%s', (_, fields) => {
    const clean = JSON.stringify(scrubBuilderPdn({ ...base, ...fields }));

    expect(clean).not.toContain('123456');
    expect(clean).not.toContain('123-456-789');
  });

  it.each([
    ['Регламент согласования прописан', 'Сэкономил 150000 рублей в год'],
    ['Все процессы прописаны', 'Область ответственности: продажи, ул. Ленина'],
    ['Компания зарегистрирована', 'Выручка 150000 ₽ в месяц'],
    ['Запущена новая серия', '2019 150000 зрителей'],
  ])('после «%s» соседнее поле остаётся', (about, next) => {
    expect(scrubBuilderPdn({ ...base, about, results: [next] }).results).toEqual([next]);
  });

  it('числа рядом с обычным текстом остаются', () => {
    const input: BuilderResume = {
      ...base,
      phone: '+7 900 123-45-67',
      about: 'Оформляла паспорт сделки',
      results: ['Выручка 150000000 ₽ за 2019', '2019, 150000 договоров'],
    };

    expect(scrubBuilderPdn(input)).toMatchObject({
      phone: input.phone,
      about: input.about,
      results: input.results,
    });
  });
});
