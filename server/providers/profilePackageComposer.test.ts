import OpenAI from 'openai';
import { describe, expect, it, vi } from 'vitest';
import { buildPackageRequest } from '../domain/profilePackageRequest';
import { EMPTY_RESUME_DRAFT } from '../domain/resumeDraft';
import { QueuedProfilePackageComposer, type PackageStage } from './profilePackageComposer';

const DRAFT = {
  ...EMPTY_RESUME_DRAFT,
  experience: [
    {
      id: 'exp-1',
      chronologyMemoryId: 'c1',
      title: 'Пекарь',
      employer: 'Хлебный дом',
      current: true,
      bulletMemoryIds: [],
    },
  ],
};
const request = buildPackageRequest({
  draft: DRAFT,
  memory: [],
  story: 'Запустил новую линию за 45 дней. Обучил 12 пекарей.',
  today: '2026-12-23',
});
const line = (text: string, from: string) => ({
  places: [{ place: 'e1', lines: [{ text, from: [from] }] }],
});
const FIRST = line('Запустил новую линию за 45 дней', 's1');
const SECOND = line('Обучил 12 пекарей', 's2');

/** Ответ, оборванный пределом вывода: размышление съело всё. */
const CUT = Symbol('cut');

function stage(model: string, answers: readonly (object | string | Error | typeof CUT)[]) {
  const queue = [...answers];
  const create = vi.fn(async (_body: { messages: unknown[]; reasoning?: unknown }) => {
    const answer = queue.shift();
    if (answer === undefined) throw new Error('лишний вызов');
    if (answer instanceof Error) throw answer;
    if (answer === CUT) {
      const cut = { message: { content: '' }, finish_reason: 'length' };
      return { choices: [cut], usage: { cost: 0.005 } };
    }
    const content = typeof answer === 'string' ? answer : JSON.stringify(answer);
    return { choices: [{ message: { content }, finish_reason: 'stop' }], usage: { cost: 0.001 } };
  });
  const client = { chat: { completions: { create } } } as unknown as PackageStage['client'];
  return { stage: { model, client, openRouter: false }, create };
}

const texts = (value: Awaited<ReturnType<QueuedProfilePackageComposer['compose']>>) =>
  value?.content.lines.map(({ text }) => text);

describe('QueuedProfilePackageComposer', () => {
  it('спрашивает недостающее и складывает оба ответа', async () => {
    const one = stage('one', [FIRST, SECOND]);
    const result = await new QueuedProfilePackageComposer([one.stage]).compose(request);
    expect(texts(result)).toEqual(['Запустил новую линию за 45 дней.', 'Обучил 12 пекарей.']);
    expect(result).toMatchObject({ model: 'one', calls: 2, refused: 0 });
    expect(result!.costUsd).toBeCloseTo(0.002);
    expect(JSON.stringify(one.create.mock.calls[1]![0].messages)).toContain('12');
  });

  it('сбой уточнения оставляет первый ответ', async () => {
    const one = stage('one', [FIRST, new Error('timeout')]);
    expect(texts(await new QueuedProfilePackageComposer([one.stage]).compose(request))).toEqual([
      'Запустил новую линию за 45 дней.',
    ]);
  });

  it('небрежный ответ без навыков спрашивает заново и берёт полный', async () => {
    const told = buildPackageRequest({
      draft: EMPTY_RESUME_DRAFT,
      memory: [],
      story: 'Я пекарь в «Хлебном доме». Запустил линию. Обучил новичков. Наладил учёт муки.',
      today: '2026-12-23',
    });
    const bakery = {
      place: 'new1',
      new: { title: 'Пекарь', employer: 'Хлебном доме', from: ['s1'] },
      lines: [
        { text: 'Запустил линию выпечки', from: ['s2'] },
        { text: 'Обучил новичков', from: ['s3'] },
        { text: 'Наладил учёт муки', from: ['s4'] },
      ],
    };
    const skills = ['Выпечка', 'Обучение персонала', 'Складской учёт', 'Запуск линии'];
    const full = { places: [bakery], skills: skills.map((name) => ({ name, from: ['s2'] })) };
    const one = stage('one', [{ places: [bakery] }, {}, full]);
    const result = await new QueuedProfilePackageComposer([one.stage]).compose(told);
    expect(result?.calls).toBe(3);
    expect(result?.content.lines.filter(({ kind }) => kind === 'skill')).toHaveLength(4);

    // В профиле навыков много: о новых спрашиваем, но один раз — их может и не быть.
    const rich = { ...told, skills: ['Кассовые операции', 'Закупки', 'Мерчандайзинг', '1С'] };
    const added = stage('one', [{ places: [bakery] }, { skills: full.skills }]);
    const asked = await new QueuedProfilePackageComposer([added.stage]).compose(rich);
    expect(asked?.content.lines.filter(({ kind }) => kind === 'skill')).toHaveLength(4);
    expect(JSON.stringify(added.create.mock.calls[1]![0].messages)).toContain('новых навыков 0');
    const none = stage('one', [{ places: [bakery] }, {}]);
    expect((await new QueuedProfilePackageComposer([none.stage]).compose(rich))?.calls).toBe(2);
  });

  it('длинный рассказ с парой правок читает заново и берёт полный ответ', async () => {
    const steps = [
      'Запустил утреннюю выпечку багетов',
      'Обучил новичков работе с тестом',
      'Наладил учёт муки и сахара',
      'Договорился с поставщиками масла',
      'Составил график ночных смен',
      'Отремонтировал старую печь',
      'Открыл доставку для кофеен',
      'Придумал рецепт ржаного хлеба',
      'Провёл проверку санитарных норм',
    ].map((text, i) => [text, `s${i + 1}`]);
    const long = buildPackageRequest({
      draft: DRAFT,
      memory: [],
      story: steps
        .map(([text]) => `${text}, хотя сначала никто в это не верил и помогать не хотел.`)
        .join(' '),
      today: '2026-12-23',
    });
    const skills = ['Выпечка', 'Обучение персонала', 'Складской учёт', 'Закупки'];
    const answer = (count: number) => ({
      places: [
        {
          place: 'e1',
          lines: steps.slice(0, count).map(([text, from]) => ({ text, from: [from] })),
        },
      ],
      skills: skills.slice(0, count > 2 ? 4 : 0).map((name) => ({ name, from: ['s1'] })),
    });
    const poor = stage('one', [answer(1), answer(9)]);
    const result = await new QueuedProfilePackageComposer([poor.stage]).compose(long);
    expect(result?.content.lines).toHaveLength(13);
    expect(result?.calls).toBe(2);
    expect(poor.create.mock.calls[1]![0].messages).toHaveLength(2);

    const stuck = stage('one', [answer(1), answer(2), answer(1)]);
    const kept = await new QueuedProfilePackageComposer([stuck.stage]).compose(long);
    expect(kept?.content.lines).toHaveLength(2);
    expect(kept?.calls).toBe(3);
  });

  it('негодный ответ передаёт следующей ступени, без ступеней — null', async () => {
    const failures = vi.fn();
    const [one, two] = [
      stage('one', ['не JSON']),
      stage('two', [{ ...FIRST, places: [...FIRST.places, ...SECOND.places] }]),
    ];
    const result = await new QueuedProfilePackageComposer([one.stage, two.stage], failures).compose(
      request,
    );
    expect(result?.model).toBe('two');
    expect(failures).toHaveBeenCalledWith('one', expect.any(Error));
    const none = stage('one', [new Error('503')]);
    expect(await new QueuedProfilePackageComposer([none.stage]).compose(request)).toBeNull();
  });

  it('размышление съело ответ или время — та же модель отвечает без него', async () => {
    const whole = { ...FIRST, places: [...FIRST.places, ...SECOND.places] };
    const timeout = new OpenAI.APIConnectionTimeoutError();
    for (const [failure, cost] of [
      [CUT, 0.006],
      [timeout, 0.001],
    ] as const) {
      const failures = vi.fn();
      const [one, two] = [stage('one', [failure, whole]), stage('two', [])];
      const result = await new QueuedProfilePackageComposer(
        [{ ...one.stage, openRouter: false }, two.stage],
        failures,
      ).compose(request);
      expect(result).toMatchObject({ model: 'one', calls: 2 });
      expect(result!.costUsd).toBeCloseTo(cost);
      expect(failures).toHaveBeenCalledTimes(1);
      expect(two.create).not.toHaveBeenCalled();
    }
    // Модель, которая без размышления не отвечает, уступает следующей.
    const [glm, next] = [stage('z-ai/glm', [CUT]), stage('two', [whole])];
    const result = await new QueuedProfilePackageComposer([glm.stage, next.stage]).compose(request);
    expect(result?.model).toBe('two');
    expect(glm.create).toHaveBeenCalledTimes(1);
  });
});
