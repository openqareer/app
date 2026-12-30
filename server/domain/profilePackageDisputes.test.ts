import { describe, expect, it } from 'vitest';
import { checkPackageOutput } from './profilePackageCheck';
import { packageOutputSchema } from './profilePackagePrompt';
import { buildPackageRequest } from './profilePackageRequest';
import type { ResumeDraft } from './resumeDraft';

const draft: ResumeDraft = {
  candidate: { about: '13 лет в закупках. Годовой бюджет закупок 480 млн рублей.' },
  experience: [
    {
      ...{ id: 'pack', chronologyMemoryId: 'c1', title: 'Руководитель группы закупок' },
      ...{ employer: 'Вымышленная Упаковка', startDate: '2020-03', current: true },
      bulletMemoryIds: ['b1'],
    },
  ],
  ...{ skills: [], education: [], languages: [], projects: [] },
};
const memory = [
  {
    ...{ id: 'b1', kind: 'fact', domain: 'outcome', status: 'confirmed' },
    statement: 'Управляла годовым бюджетом закупок 480 млн рублей.',
    provenance: { kind: 'hh' },
  },
];
const BUDGET = 'Годовой бюджет закупок 640 миллионов рублей.';
const DISPUTE = {
  ...{ about: 'годовой бюджет закупок', said: '640 миллионов рублей', known: '480 млн рублей' },
};
const QUESTION =
  'Годовой бюджет закупок: в профиле 480 млн рублей, в рассказе 640 миллионов рублей. Какая цифра верна?';

function check(
  story: string,
  output: {
    lines?: object[];
    about?: object;
    disputes?: object[];
    undone?: string[];
    foreign?: string[];
  },
  more: { question?: string; clarified?: boolean; replies?: string } = {},
) {
  const { lines = [], ...rest } = output;
  return checkPackageOutput(
    buildPackageRequest({ draft, memory, story, today: '2026-12-30', ...more }),
    packageOutputSchema.parse({ ...rest, places: [{ place: 'e1', lines }] }),
  );
}
const texts = (result: ReturnType<typeof check>) => result.content.lines.map(({ text }) => text);

describe('спорные числа', () => {
  const story = `${BUDGET} Экономия составила 38 миллионов рублей в год.`;
  const saving = { text: 'Сэкономила 38 млн рублей в год.', from: ['s2'] };

  it('спорное число не вносится, остальное вносится, вопрос один', () => {
    const result = check(story, {
      lines: [{ text: 'Веду закупки с бюджетом 640 млн рублей.', from: ['s1'] }, saving].map(
        (line) => ({ ...line, text: line.text.replace('Веду', 'Вела') }),
      ),
      disputes: [DISPUTE],
    });
    expect(texts(result)).toEqual([saving.text]);
    expect(result.content.clarify).toBe(QUESTION);
  });

  it('рост из двух чисел не складывается, даже если модель о споре промолчала', () => {
    const grown = 'Бюджет закупок 480 млн рублей, выросший до 640 млн рублей.';
    const result = check(story, { lines: [{ text: grown, from: ['s1'] }, saving] });
    expect(texts(result)).toEqual([saving.text]);
    expect(result.content.clarify).toContain('480 млн');
  });

  it.each([
    'Бюджет закупок вырос до 640 миллионов рублей.',
    'Теперь бюджет закупок 640 миллионов рублей.',
    'Бюджет закупок не 480, а 640 миллионов рублей.',
  ])('кандидат сам объяснил число: %s', (said) => {
    const line = { text: 'Управляла бюджетом закупок 640 млн рублей.', from: ['s1'] };
    const result = check(said, { lines: [line], disputes: [DISPUTE] });
    expect(texts(result)).toEqual([line.text]);
    expect(result.content.clarify).toBeUndefined();
  });

  it.each([
    ['640', true],
    ['Как в рассказе.', true],
    ['480', false],
    ['Сейчас не помню.', false],
    ['Добавь ещё новый проект.', false],
    ['Второй момент: я веду тендеры.', false],
  ])('ответ «%s»: число вносится — %s, второй раз не спрашивает', (reply, written) => {
    const line = { text: 'Управляла бюджетом закупок 640 млн рублей.', from: ['s1'] };
    const result = check(
      `${BUDGET}\n${reply}`,
      { lines: [line], disputes: [DISPUTE] },
      { question: QUESTION, clarified: true, replies: reply },
    );
    expect(texts(result)).toEqual(written ? [line.text] : []);
    expect(result.content.clarify).toBeUndefined();
  });

  it('без ответа число не вносится, даже если модель о споре забыла', () => {
    const line = { text: 'Управляла бюджетом закупок 640 млн рублей.', from: ['s1'] };
    const asked = { question: QUESTION, clarified: true, replies: 'Не помню.' };
    expect(texts(check(`${BUDGET}\nНе помню.`, { lines: [line] }, asked))).toEqual([]);
  });

  it('после ответа прежнее число убирается и просится замена в «О себе»', () => {
    const both = 'Управляла бюджетом 640 млн рублей (ранее 480 млн рублей).';
    const line = { text: 'Управляла бюджетом 640 млн рублей.', from: ['s1'], replaces: ['e1.1'] };
    const asked = { question: QUESTION, clarified: true, replies: '640' };
    const story = `${BUDGET}\n640`;
    expect(texts(check(story, { lines: [{ ...line, text: both }] }, asked))).toEqual([]);
    const result = check(story, { lines: [line] }, asked);
    expect(texts(result)).toEqual([line.text]);
    expect(result.problems.join()).toContain('замени здесь 480 млн рублей');
  });

  it('два разных числа в самом рассказе: не идёт ни одно', () => {
    const result = check('Брак упал на 12 процентов. По итогам года брак упал на 20 процентов.', {
      lines: [
        { text: 'Снизила брак на 12 %.', from: ['s1'] },
        { text: 'Снизила брак на 20 %.', from: ['s2'] },
      ],
      disputes: [{ about: 'снижение брака', said: '20 процентов', known: '12 процентов' }],
    });
    expect(texts(result)).toEqual([]);
    expect(result.content.clarify).toBe(
      'Снижение брака: вы назвали и 12 процентов, и 20 процентов. Какая цифра верна?',
    );
  });

  it('повтор числа в самом рассказе ответом не считается', () => {
    const line = { text: 'Управляла бюджетом закупок 640 млн рублей.', from: ['s1'] };
    const told = `${BUDGET} Из этих 640 миллионов рублей сберегла пять процентов.`;
    const asked = { question: QUESTION, clarified: true, replies: 'Продолжим завтра.' };
    const result = check(`${told}\nПродолжим завтра.`, { lines: [line] }, asked);
    expect(texts(result)).toEqual([]);
  });

  it('число без единицы от модели понимается по рассказу', () => {
    const line = { text: 'Управляла бюджетом закупок 640 млн рублей.', from: ['s1'] };
    const result = check(story, {
      lines: [line, saving],
      disputes: [{ about: 'бюджет закупок', said: '640', known: '480' }],
    });
    expect(texts(result)).toEqual([saving.text]);
    expect(result.content.clarify).toContain('в профиле 480 млн, в рассказе 640 миллионов');
  });

  it('прежнее спорное число из профиля до ответа не стирается', () => {
    const line = { text: 'Управляла бюджетом закупок.', from: ['s1'], replaces: ['e1.1'] };
    expect(texts(check(story, { lines: [line, saving], disputes: [DISPUTE] }))).toEqual([
      saving.text,
    ]);
  });

  it('один показатель с двумя числами в строке — спор, два снижения — нет', () => {
    const grown = 'Вела бюджет 480 млн рублей; удерживала бюджет на уровне 640 млн рублей.';
    expect(texts(check(story, { lines: [{ text: grown, from: ['s1'] }] }))).toEqual([]);
    const two = 'Управляла бюджетом 480 млн рублей, экономия 38 млн рублей в год.';
    expect(texts(check(story, { lines: [{ text: two, from: ['s2'] }] }))).toEqual([two]);
  });

  it('два роста в одной строке — не спор', () => {
    const text = 'Управляла бюджетом 480 млн рублей и довела экономию до 38 млн рублей.';
    const result = check(story, { lines: [{ text, from: ['s2'] }] });
    expect(texts(result)).toEqual([text]);
    expect(result.content.clarify).toBeUndefined();
  });

  it('разные показатели рядом спором не считаются', () => {
    const text = 'Управляла бюджетом 480 млн рублей, сэкономила 38 млн рублей.';
    const result = check(story, { lines: [{ text, from: ['s2'] }] });
    expect(texts(result)).toEqual([text]);
    expect(result.content.clarify).toBeUndefined();
  });

  it('выдуманный моделью спор отбрасывается', () => {
    const invented = { about: 'бюджет', said: '700 млн', known: '480 млн' };
    expect(check(story, { lines: [saving], disputes: [invented] }).content.clarify).toBeUndefined();
  });
});

describe('невыполненные просьбы', () => {
  const TITLE = 'Исправь должность: я была ведущим менеджером, а не старшим.';
  const line = { text: 'Перевела 70 % закупок на тендеры.', from: ['s1'] };
  const FACT = 'Перевела 70 процентов закупок на тендеры.';

  it('просьбу о должности называет код, даже если модель о ней промолчала', () => {
    expect(check(`${FACT} ${TITLE}`, { lines: [line] }).content.undone).toEqual([
      { where: 'place', text: TITLE },
    ]);
  });

  it('просьба кандидата не теряется, когда модель приняла её за чужой текст', () => {
    const output = { lines: [line], foreign: ['s2'] };
    expect(check(`${FACT} ${TITLE}`, output).content.undone).toHaveLength(1);
    const letter = `${FACT} Исправьте должность в анкете.`;
    expect(check(letter, output).content.undone).toBeUndefined();
  });

  it('просьба о контактах — о профиле, «добавь язык» — со слов модели', () => {
    const story = `${FACT} Убери из профиля телефон. Добавь английский язык.`;
    expect(check(story, { lines: [line], undone: ['s3'] }).content.undone).toEqual([
      { where: 'profile', text: 'Убери из профиля телефон.' },
      { where: 'profile', text: 'Добавь английский язык.' },
    ]);
  });

  it('английская просьба и рассказ с тем же глаголом различаются', () => {
    const story = `${FACT} Please change my title there. I had to rename the service.`;
    expect(check(story, { lines: [line] }).content.undone).toEqual([
      { where: 'place', text: 'Please change my title there.' },
    ]);
  });

  it.each(['Исправь письмо рекрутёру.', 'Не меняй должность.', 'Меня повысили в должности.'])(
    'не просьба о профиле: %s',
    (said) => {
      expect(check(`${FACT} ${said}`, { lines: [line] }).content.undone).toBeUndefined();
    },
  );
});

describe('один рост с разным итогом', () => {
  const grew = 'Grew annual revenue from 230 to 920 million rubles (+300%).';
  const margin = 'Improved profitability from 16% to 40%.';
  const lineOf = (id: string, statement: string) => ({ ...memory[0]!, id, statement });
  const run = (story: string, lines: object[], more: object = {}, disputes: object[] = []) =>
    checkPackageOutput(
      buildPackageRequest({
        draft: {
          ...draft,
          candidate: {},
          experience: [
            {
              ...draft.experience[0]!,
              ...{ title: 'VP of Operations', employer: 'Fictional Grid' },
              bulletMemoryIds: ['r1', 'r2'],
            },
          ],
        },
        memory: [lineOf('r1', grew), lineOf('r2', margin)],
        ...{ story, today: '2026-12-30', ...more },
      }),
      packageOutputSchema.parse({ disputes, places: [{ place: 'e1', lines }] }),
    );
  const revenue = {
    ...{ text: 'Raised annual revenue from 230 to 800 million rubles.', from: ['s1'] },
    replaces: ['e1.1'],
  };

  it.each([[revenue], [{ ...revenue, replaces: [] }]])(
    'итог спорит с профилем: число не вносится, задан вопрос (%#)',
    (line) => {
      const result = run('Выручку подняли с 230 до 800 млн рублей.', [line]);
      expect(texts(result)).toEqual([]);
      expect(result.content.clarify).toBe(
        'В профиле 920 million, в рассказе 800 млн. Какая цифра верна?',
      );
    },
  );

  it('ответ «800» снимает спор', () => {
    const question = 'В профиле 920 million, в рассказе 800 млн. Какая цифра верна?';
    const result = run('Выручку подняли с 230 до 800 млн рублей.\n800', [revenue], {
      ...{ question, clarified: true, replies: '800' },
    });
    expect(texts(result), result.problems.join()).toEqual([revenue.text]);
  });

  it('процент спорит только со строкой, которую правка заменяет', () => {
    const story = 'Рентабельность подняли с 16 до 35 процентов.';
    const line = { text: 'Improved profitability from 16% to 35%.', from: ['s1'] };
    const swapped = run(story, [{ ...line, replaces: ['e1.2'] }]);
    expect(texts(swapped)).toEqual([]);
    expect(swapped.content.clarify).toContain('В профиле 40%, в рассказе 35 процентов');
    const other = { text: 'Raised conversion from 16% to 35%.', from: ['s1'] };
    expect(texts(run('Конверсию подняли с 16 до 35 процентов.', [other]))).toEqual([other.text]);
  });

  it('спор назван отрезком: спорит итог, начало без итога тоже не вносится', () => {
    const lines = [
      { text: 'Raised profitability from 16% to 35%.', from: ['s1'], replaces: ['e1.2'] },
      { text: 'Improved profitability from 16% through weekly reviews.', from: ['s1'] },
    ];
    const dispute = {
      ...{ about: 'рентабельность', said: 'с 16 до 35 процентов', known: 'с 16% до 40%' },
    };
    const story = 'Рентабельность подняли с 16 до 35 процентов.';
    const result = run(story, lines, {}, [dispute]);
    expect(texts(result)).toEqual([]);
    expect(result.content.clarify).toBe(
      'Рентабельность: в профиле 40%, в рассказе 35 процентов. Какая цифра верна?',
    );
  });

  it('тот же итог и другое начало спором не считаются', () => {
    const same = { ...revenue, text: 'Raised annual revenue from 230 to 920 million rubles.' };
    expect(run('Выручку подняли с 230 до 920 млн рублей.', [same]).content.clarify).toBeUndefined();
    const line = { text: 'Raised service revenue from 100 to 800 million rubles.', from: ['s1'] };
    const result = run('Выручку сервиса подняли со 100 до 800 млн рублей.', [line]);
    expect(texts(result)).toEqual([line.text]);
  });

  it('кандидат сам назвал прежнее число неверным', () => {
    const result = run('Исправь: выручку подняли с 230 до 800 млн рублей.', [revenue]);
    expect(texts(result), result.problems.join()).toEqual([revenue.text]);
  });
});
