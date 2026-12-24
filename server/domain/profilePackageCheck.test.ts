import { describe, expect, it } from 'vitest';
import type { ResumeDraft } from './resumeDraft';
import { checkPackageOutput } from './profilePackageCheck';
import { unsourcedNames } from './profilePackageNames';
import { packageOutputSchema, packageUserMessage } from './profilePackagePrompt';
import { buildPackageRequest, storySentences } from './profilePackageRequest';

const draft: ResumeDraft = {
  candidate: { about: 'Старшая медсестра с опытом 9 лет.\nРаботаю в хирургии.' },
  experience: [
    {
      id: 'exp-1',
      chronologyMemoryId: 'c1',
      title: 'Старшая медсестра',
      employer: 'Клиника «Северная»',
      startDate: '2017-03',
      current: true,
      bulletMemoryIds: ['b1', 'b2'],
      skills: ['1С:Медицина'],
    },
  ],
  skills: [{ id: 'skill-1', name: 'Стерилизация инструментов' }],
  education: [],
  languages: [],
  projects: [{ id: 'proj-1', name: 'Школа ухода', description: 'Занятия для родственников.' }],
};
const memory = [
  {
    id: 'b1',
    kind: 'fact',
    domain: 'responsibility',
    status: 'confirmed',
    statement: 'Организую работу поста хирургии.',
    provenance: { kind: 'hh' },
  },
  {
    id: 'b2',
    kind: 'fact',
    domain: 'outcome',
    status: 'confirmed',
    statement: 'ну обучили мы там 12 новичков',
    provenance: { kind: 'consultant' },
  },
  {
    id: 'raw',
    kind: 'fact',
    domain: 'outcome',
    status: 'confirmed',
    statement: 'с расписанием пока не справилась',
    provenance: { kind: 'consultant' },
  },
];
const story =
  'Я руковожу сменой из 14 медсестёр. За год обучила 12 новичков. Ввела чек-лист, и ошибок в назначениях стало меньше на 30 процентов. С расписанием пока не справилась.';
const request = buildPackageRequest({ draft, memory, story, today: '2026-12-23' });

const answer = (value: object) => packageOutputSchema.parse(value);
const place = (value: object) => ({ places: [{ place: 'e1', lines: [], ...value }] });

describe('buildPackageRequest', () => {
  it('делит рассказ на предложения и не рвёт адрес сайта', () => {
    expect(storySentences('Сайт openqareer.com. База 2.5 млн. Да')).toEqual([
      'Сайт openqareer.com.',
      'База 2.5 млн.',
      'Да',
    ]);
  });

  it('даёт модели короткие ключи и сырые записи, а не id', () => {
    const message = packageUserMessage(request);
    expect(request.sentences).toHaveLength(4);
    expect(request.facts.map((fact) => fact.memoryId)).toEqual(['raw']);
    expect(message).toContain('"e1.2"');
    expect(message).not.toContain('exp-1');
  });

  it('язык пустого профиля берёт из рассказа', () => {
    const empty = { candidate: {}, experience: [], education: [], languages: [] };
    const built = buildPackageRequest({
      draft: empty,
      memory: [],
      story: 'I led a team of nine engineers.',
      today: '2026-12-23',
    });
    expect(built.aboutLanguage).toBe('en');
    expect(built.projectLanguage).toBe('en');
  });
});

describe('checkPackageOutput', () => {
  it('новое «О себе» целиком не стирает прежние достижения', () => {
    const { content, problems, incomplete } = checkPackageOutput(
      request,
      answer({
        about: {
          mode: 'all',
          text: 'Старшая медсестра, руковожу сменой из 14 человек.'.replace(
            'руковожу',
            'руководство',
          ),
          from: ['s1'],
        },
      }),
    );
    expect(content.lines).toEqual([]);
    expect(incomplete).toBe(true);
    expect(problems.join()).toContain('пропали 9');
  });

  it('добавление к «О себе» не повторяет соседние абзацы', () => {
    const text = 'Старшая медсестра с опытом 9 лет.\nОбучение 12 новичков за год.';
    const { content } = checkPackageOutput(
      request,
      answer({ about: { mode: 'paragraph', text, from: ['s2'] } }),
    );
    expect(content.lines).toEqual([
      expect.objectContaining({
        kind: 'about',
        aboutMode: 'add',
        text: 'Обучение 12 новичков за год.',
      }),
    ]);
  });

  it('слабое место из прежних бесед убирает сам, если модель его не назвала', () => {
    const weak = { ...memory[1]!, statement: 'сервис работает, но продажи я ещё не развивала' };
    const built = buildPackageRequest({
      draft,
      memory: [memory[0]!, weak],
      story,
      today: '2026-12-23',
    });
    expect(checkPackageOutput(built, answer({})).content.lines).toEqual([
      expect.objectContaining({ kind: 'remove', previous: weak.statement }),
    ]);
  });

  it('чувствительную запись беседы модели не показывает', () => {
    const secret = {
      ...memory[1]!,
      id: 'secret',
      statement: 'после операции берегу спину',
      sensitive: true,
    };
    const built = buildPackageRequest({
      draft,
      memory: [...memory, secret],
      story,
      today: '2026-12-23',
    });
    expect(JSON.stringify(built)).not.toContain('берегу спину');
  });

  it('замечает число, пропавшее при замене строки', () => {
    const { problems } = checkPackageOutput(
      request,
      answer(
        place({
          lines: [{ text: 'Обучила новых медсестёр хирургии', replaces: ['e1.2'], from: ['s2'] }],
        }),
      ),
    );
    expect(problems.join()).toContain('верни из прежнего текста 12');
  });

  it('переписывает сырую строку вместо второй такой же', () => {
    const { content } = checkPackageOutput(
      request,
      answer(
        place({
          lines: [{ text: 'Обучила 12 новых медсестёр за год', replaces: ['e1.2'], from: ['s2'] }],
        }),
      ),
    );
    expect(content.lines).toEqual([
      expect.objectContaining({
        kind: 'result',
        text: 'Обучила 12 новых медсестёр за год.',
        previous: 'ну обучили мы там 12 новичков',
        replacesMemoryIds: ['b2'],
        experienceId: 'exp-1',
      }),
    ]);
  });

  it('не пускает чужое число, первое лицо и чужой язык и говорит об этом модели', () => {
    const { content, problems } = checkPackageOutput(
      request,
      answer(
        place({
          lines: [
            { text: 'Снизила ошибки в назначениях на 45 %', from: ['s3'] },
            { text: 'Я обучила 12 новичков за год', from: ['s2'] },
            { text: 'Trained 12 new nurses within a year', from: ['s2'] },
          ],
        }),
      ),
    );
    expect(content.lines).toEqual([]);
    expect(problems.slice(0, 3).every((problem) => problem.startsWith('«'))).toBe(true);
    expect(problems[0]).toContain('45');
  });

  it('слабое место не попадает в профиль и убирается из записей беседы', () => {
    const { content } = checkPackageOutput(
      request,
      answer({
        ...place({
          lines: [
            { text: 'Работала над расписанием смен', from: ['s4'] },
            { text: 'Расписание пока не освоено', from: ['s1'] },
          ],
        }),
        weak: ['s4', 'r1'],
      }),
    );
    expect(content).toEqual({ lines: [], droppedFactIds: ['raw'] });
  });

  it('вставленная вакансия правок не даёт и о себе не напоминает', () => {
    const mixed = buildPackageRequest({
      draft,
      memory: [],
      story:
        'Напиши отклик, я 6 лет веду пост хирургии. Старшая медсестра в стоматологию. Требования: команда от 10 человек, опыт от 5 лет.',
      today: '2026-12-23',
    });
    const { content, incomplete } = checkPackageOutput(
      mixed,
      answer({
        ...place({
          lines: [
            { text: 'Организация работы поста хирургии 6 лет', from: ['s1'] },
            { text: 'Управление командой от 10 человек', from: ['s1', 's3'] },
          ],
          team: { size: 10, from: ['s3'] },
        }),
        skills: [{ name: 'Стоматология', from: ['s2'] }],
        foreign: ['s2', 's3'],
      }),
    );
    expect(content.lines.map(({ text }) => text)).toEqual([
      'Организация работы поста хирургии 6 лет.',
    ]);
    // Числа вакансии не считаются пропущенными, иначе уточнение вернуло бы их в профиль.
    expect(incomplete).toBe(false);
  });

  it('строка без слов кандидата не проходит', () => {
    const { content } = checkPackageOutput(
      request,
      answer(
        place({
          lines: [
            { text: 'Наладила учёт лекарств', from: [] },
            { text: 'Вела документацию', from: ['s99'] },
          ],
        }),
      ),
    );
    expect(content.lines).toEqual([]);
  });

  it('обновляет существующий проект, а не заводит второй', () => {
    const { content } = checkPackageOutput(
      request,
      answer({
        projects: [
          {
            project: 'new',
            name: 'Школа ухода',
            description: 'Курс для родственников пациентов, 14 медсестёр в команде',
            from: ['s1'],
          },
        ],
      }),
    );
    expect(content.lines).toEqual([
      expect.objectContaining({ kind: 'project', projectId: 'proj-1' }),
    ]);
  });

  it('навык, который уже есть, не повторяется; размер команды — отдельной строкой', () => {
    const { content } = checkPackageOutput(
      request,
      answer({
        ...place({ team: { size: 14, from: ['s1'] } }),
        skills: [
          { name: 'стерилизация инструментов', from: ['s2'] },
          { name: 'Обучение персонала', from: ['s2'] },
          { name: 'Обучение персонала', from: ['s1'] },
        ],
      }),
    );
    expect(content.lines.map(({ kind, text }) => [kind, text])).toEqual([
      ['teamSize', '14'],
      ['skill', 'Обучение персонала'],
    ]);
  });

  it('«О себе» меняет один абзац и помнит прежний', () => {
    const { content } = checkPackageOutput(
      request,
      answer({
        about: {
          mode: 'paragraph',
          paragraph: 'a2',
          text: 'Руководит сменой из 14 медсестёр в хирургии.',
          from: ['s1'],
        },
      }),
    );
    expect(content.lines[0]).toMatchObject({
      kind: 'about',
      aboutMode: 'paragraph',
      previous: 'Работаю в хирургии.',
    });
  });

  it('строки нового места держатся за строку места', () => {
    const withFirm = buildPackageRequest({
      draft,
      memory,
      story: 'С мая 2024 веду школу «Забота». Обучила 40 человек.',
      today: '2026-12-23',
    });
    const { content } = checkPackageOutput(
      withFirm,
      answer({
        places: [
          {
            place: 'new1',
            new: {
              title: 'Руководитель',
              employer: 'Школа «Забота»',
              start: '2024-05',
              end: null,
              current: true,
              from: ['s1'],
            },
            lines: [{ text: 'Обучила 40 человек', from: ['s2'] }],
          },
        ],
      }),
    );
    expect(content.lines[0]).toMatchObject({
      kind: 'place',
      fields: { startDate: '2024-05', current: true },
    });
    expect(content.lines[1]).toMatchObject({ kind: 'result', dependsOn: 'l1', experienceId: 'l1' });
  });

  it('убирает только запись беседы, запись из резюме остаётся', () => {
    const { content } = checkPackageOutput(request, answer({ remove: ['e1.1', 'e1.2'] }));
    expect(content.lines).toEqual([
      expect.objectContaining({ kind: 'remove', replacesMemoryIds: ['b2'] }),
    ]);
  });
});

describe('unsourcedNames', () => {
  it('узнаёт название в другой записи и ловит чужое', () => {
    expect(unsourcedNames('Rolled out Bitrix24 for sales', ['внедрила Битрикс24'])).toEqual([]);
    expect(unsourcedNames('Moved to PostgreSQL', ['переехали на новую базу'])).toEqual([
      'PostgreSQL',
    ]);
    expect(unsourcedNames('Внедрила CRM и KPI', ['учёт клиентов'])).toEqual([]);
    expect(unsourcedNames('Работала в Газпроме', ['работала в банке'])).toEqual(['Газпроме']);
  });
});

describe('перенос результатов в другое место', () => {
  const told =
    'Школу ухода заведи отдельным местом: я её основатель, начала в июле 2026 года. Клинику оставь.';
  const line = { text: 'Обучила 12 новичков.', replaces: ['e1.2'], from: [] };
  const founder = { title: 'Основатель', employer: 'Школа ухода', start: '2026-07', current: true };
  const check = (value: object, words = told) =>
    checkPackageOutput(
      buildPackageRequest({ draft, memory, story: words, today: '2026-12-23' }),
      answer(value),
    ).content;

  it('строка прежнего места встаёт под новым и уходит со старого', () => {
    const { lines } = check({
      places: [{ place: 'new1', new: { ...founder, from: ['s1'] }, lines: [line] }],
    });
    const created = lines.find((item) => item.kind === 'place')!;
    expect(created.fields).toMatchObject({ employer: 'Школа ухода', startDate: '2026-07' });
    expect(lines.find((item) => item.kind === 'result')).toMatchObject({
      dependsOn: created.id,
      previous: 'ну обучили мы там 12 новичков',
      replacesMemoryIds: ['b2'],
    });
  });

  it.each([
    ['одно место под двумя ключами стоит один раз', {}, 1],
    ['другое начало работы — другое место', { start: '2024-01', from: ['s2'] }, 2],
  ])('%s', (_name, over, count) => {
    const { lines } = check(
      {
        places: [
          { place: 'new1', new: { ...founder, from: ['s1'] }, lines: [line] },
          { place: 'new2', new: { ...founder, from: ['s1'], ...over }, lines: [line] },
        ],
      },
      'Школу ухода заведи отдельным местом: я её основатель, начала в июле 2026 года. Раньше я была основатель Школа ухода с января 2024 года.',
    );
    const created = lines.filter(({ kind }) => kind === 'place');
    expect(created).toHaveLength(count);
    const results = lines.filter(({ kind }) => kind === 'result');
    if (count === 1) expect(results.map(({ dependsOn }) => dependsOn)).toEqual([created[0]!.id]);
  });

  it('просьбу о разделах результатом не пишет', () => {
    const words = 'Клинику оставь параллельно, с марта 2017 года.';
    const lines = [{ text: 'Работала в клинике параллельно с марта 2017 года', from: ['s1'] }];
    expect(check({ places: [{ place: 'e1', lines }] }, words).lines).toEqual([]);
  });

  it('место, о котором кандидат не говорил, чужих строк не забирает', () => {
    const two = {
      ...draft,
      experience: [
        ...draft.experience,
        { ...draft.experience[0]!, id: 'exp-2', employer: 'Госпиталь', bulletMemoryIds: [] },
      ],
    };
    const { lines } = checkPackageOutput(
      buildPackageRequest({ draft: two, memory, story: told, today: '2026-12-23' }),
      answer({ places: [{ place: 'e2', lines: [{ ...line, from: ['s1'] }] }] }),
    ).content;
    expect(lines.some((item) => item.replacesMemoryIds)).toBe(false);
  });
});

describe('повтор в одном пакете', () => {
  it('ту же мысль другими словами второй строкой не ставит', () => {
    const from = ['s2', 's3'];
    const { lines } = checkPackageOutput(
      request,
      answer(
        place({
          lines: [
            { text: 'Ввела чек-лист назначений и сократила ошибки на 30 %', from },
            { text: 'Внедрила чек-лист, сократила ошибки назначений на 30 %', from },
            { text: 'Обучила 12 новичков за год', from },
          ],
        }),
      ),
    ).content;
    expect(lines.map(({ text }) => text)).toEqual([
      'Ввела чек-лист назначений и сократила ошибки на 30 %.',
      'Обучила 12 новичков за год.',
    ]);
  });
});

describe('срок результата и даты места', () => {
  const ask = (text: string, words: string, clarify?: string) =>
    checkPackageOutput(
      buildPackageRequest({
        draft: {
          ...draft,
          experience: [{ ...draft.experience[0]!, startDate: '2026-07' }],
        },
        memory,
        story: words,
        today: '2026-12-23',
      }),
      answer({ ...place({ lines: [{ text, from: ['s1'] }] }), clarify }),
    );

  it('срок длиннее места не вносится, консультант спрашивает', () => {
    const words = 'Сократила ошибки назначений на 30 % за два года.';
    const { content, problems } = ask(words, words);
    expect(content.lines).toEqual([]);
    expect(content.clarify).toContain('за два года');
    expect(content.clarify).toContain('Клиника «Северная»');
    expect(problems.join()).toContain('длиннее самого места');
  });

  it('вопрос модели берётся раньше готового, не вопрос — нет', () => {
    const words = 'Сократила ошибки назначений на 30 % за два года.';
    expect(ask(words, words, 'Два года или пять месяцев?').content.clarify).toBe(
      'Два года или пять месяцев?',
    );
    expect(ask(words, words, 'Проверь срок').content.clarify).toContain('за два года');
  });

  it('модель убрала срок молча — строка вносится, вопрос остаётся', () => {
    const { content } = ask(
      'Сократила ошибки назначений на 30 %.',
      'Сократила ошибки назначений на 30 % за два года.',
    );
    expect(content.lines).toHaveLength(1);
    expect(content.clarify).toContain('за два года');
  });

  it('срок в пределах места проходит без вопроса', () => {
    const words = 'Сократила ошибки назначений на 30 % за пять месяцев.';
    const { content } = ask(words, words);
    expect(content.lines).toHaveLength(1);
    expect(content.clarify).toBeUndefined();
  });
});

describe('тысячи в тексте пакета', () => {
  const run = (statement: string, story: string, text: string) => {
    const memory = [
      {
        id: 'b1',
        kind: 'fact',
        domain: 'outcome',
        status: 'confirmed',
        statement,
        provenance: { kind: 'hh' },
      },
    ];
    const experience = [
      { ...draft.experience[0]!, title: '', employer: 'Northlight', bulletMemoryIds: ['b1'] },
    ];
    const own = { ...draft, candidate: { about: statement }, experience, projects: [], skills: [] };
    return checkPackageOutput(
      buildPackageRequest({ draft: own, memory, story, today: '2026-12-23' }),
      answer(place({ lines: [{ text, from: ['s1'] }] })),
    ).content.lines.map((line) => line.text);
  };

  it('в английской строке делит запятая, в русской остаётся пробел', () => {
    const story = 'Внёс 1 340 изменений в код склада.';
    expect(
      run('Led the warehouse team.', story, 'Shipped 1 340 code changes for the warehouse'),
    ).toEqual(['Shipped 1,340 code changes for the warehouse.']);
    expect(run('Веду учёт на складе.', story, 'Внёс 1 340 изменений в код склада')).toEqual([
      'Внёс 1 340 изменений в код склада.',
    ]);
  });
});
