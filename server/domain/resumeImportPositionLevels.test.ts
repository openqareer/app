import { describe, expect, it } from 'vitest';
import { parseResumeContent } from '../../src/features/workspace/resumeParser';
import { planResumeImport } from './resumeImport';

const TEXT = `Тимофеев Денис
Опыт работы
2013 — 2016
ООО «Северная Верфь», Псков
Специалист по снабжению
Вёл 15 поставщиков металла. Сократил срок поставки с 20 до 8 дней.
2016 — 2020
АО «Невские Лифты», Псков
Кладовщик-приёмщик
Принял склад на 2 000 позиций.
март 2020 — настоящее время
ООО «Балтийские Краны», Псков
Руководитель отдела снабжения
Управляет отделом из 4 человек. Перевёл заявки в электронный вид за 5 месяцев.
Образование
2008 — 2013, Псковский государственный университет
Языки
Английский, Татарский, Немецкий (B1)`;

const parsed = parseResumeContent(TEXT);

describe('B877: раскладка «период → компания → должность → текст»', () => {
  it('названием идёт должность, а не фраза из описания', () => {
    expect(parsed.experience.map((place) => place.title)).toEqual([
      'Специалист по снабжению',
      'Кладовщик-приёмщик',
      'Руководитель отдела снабжения',
    ]);
  });

  it('описание остаётся у своего места, должность в пункты не попадает', () => {
    const bullets = parsed.experience.map((place) =>
      [...place.responsibilities, ...place.achievements].join(' '),
    );
    expect(bullets).toEqual([
      'Вёл 15 поставщиков металла. Сократил срок поставки с 20 до 8 дней.',
      'Принял склад на 2 000 позиций.',
      'Управляет отделом из 4 человек. Перевёл заявки в электронный вид за 5 месяцев.',
    ]);
  });

  it('перечень языков через запятую — разные языки', () => {
    expect(parsed.languages.map((entry) => entry.name)).toEqual([
      'Английский',
      'Татарский',
      'Немецкий',
    ]);
  });
});

describe('B877: черновик профиля', () => {
  it('пункт, повторяющий должность, не заводится (ответ модели плюс строки правил)', () => {
    const plan = planResumeImport(
      {
        ...parsed,
        experience: [
          {
            title: 'Старший специалист по снабжению',
            employer: 'АО «Невские Лифты»',
            startDate: '2016',
            endDate: '2020',
            current: false,
            responsibilities: ['Старший специалист по снабжению.', 'Принял склад.'],
            achievements: [],
          },
        ],
      },
      { idPrefix: 'imp0000000001' },
    );
    const statements = new Map(plan.evidence.map((fact) => [fact.memoryId, fact.statement]));

    expect(plan.draft.experience[0]?.bulletMemoryIds.map((id) => statements.get(id))).toEqual([
      'Принял склад.',
    ]);
  });

  it.each([
    [{ name: 'Немецкий (B1)' }, { name: 'Немецкий', cefr: 'B1' }],
    [
      { name: 'Немецкий (B1)', cefr: 'B1' as const },
      { name: 'Немецкий', cefr: 'B1' },
    ],
    [{ name: 'английский (свободно)' }, { name: 'английский', sourceLabel: 'свободно' }],
  ])('уровень в названии языка %j не повторяется', (language, expected) => {
    const plan = planResumeImport(
      { ...parsed, languages: [language] },
      { idPrefix: 'imp0000000001' },
    );

    expect(plan.draft.languages[0]).toMatchObject(expected);
  });
});
