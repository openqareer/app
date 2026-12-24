import { describe, expect, it, vi } from 'vitest';
import { PROFILE_PACKAGE_MAX_LINES } from '../../shared/profilePackage';
import {
  QueuedProfilePackageComposer,
  type PackageStage,
} from '../providers/profilePackageComposer';
import type { PackageLine } from './profilePackage';
import { packageCard, restoreCard } from './profilePackageCard';
import { checkPackageOutput } from './profilePackageCheck';
import { continueDecisions } from './profilePackageContinuity';
import { packageOutputSchema, packageUserMessage } from './profilePackagePrompt';
import { buildPackageRequest } from './profilePackageRequest';
import { EMPTY_RESUME_DRAFT, type ResumeDraft } from './resumeDraft';

const DRAFT = {
  ...EMPTY_RESUME_DRAFT,
  candidate: { ...EMPTY_RESUME_DRAFT.candidate, about: 'Product lead for bakery tools.' },
  experience: [
    {
      ...{ id: 'exp-1', chronologyMemoryId: 'c1', title: 'Product lead', employer: 'Breadline' },
      ...{ current: true, bulletMemoryIds: ['m1'] },
    },
  ],
} as ResumeDraft;
const MEMORY = [{ id: 'm1', statement: 'Planned the ordering app.' }] as never;
const TOLD =
  'I launched the ordering app and shipped the first version within one week. I trained 12 bakers.';
const ADDED = 'The app works in six languages.';

const ask = (story: string, extra: object = {}) =>
  buildPackageRequest({ draft: DRAFT, memory: MEMORY, story, today: '2026-12-24', ...extra });
const result = (text: string, from: string[], replaces: string[] = []) => ({
  places: [{ place: 'e1', lines: [{ text, from, replaces }] }],
});
const both = (...items: { places: object[] }[]) => ({
  places: items.flatMap(({ places }) => places),
});

const LAUNCH = 'Launched the ordering app, shipping the first version within one week';
const LANGUAGES = 'Localized the ordering app into six languages';
const BAKERS = result('Trained 12 bakers', ['s2']);
const FIRST = both(result(LAUNCH, ['s1'], ['e1.1']), BAKERS);

const NOTHING = packageOutputSchema.parse({});

const earlier = (answer: object = FIRST): PackageLine[] =>
  checkPackageOutput(ask(TOLD), packageOutputSchema.parse(answer)).content.lines;

function model(answers: readonly object[]) {
  const queue = [...answers];
  const failures: unknown[] = [];
  const create = vi.fn(async (_body: { messages: { content: string }[] }) => {
    const answer = queue.shift();
    if (!answer) throw new Error('лишний вызов');
    return { choices: [{ message: { content: JSON.stringify(answer) }, finish_reason: 'stop' }] };
  });
  const client = { chat: { completions: { create } } } as unknown as PackageStage['client'];
  return {
    composer: new QueuedProfilePackageComposer(
      [{ model: 'one', client, openRouter: false }],
      (_model, error) => failures.push(error),
    ),
    create,
    failures,
  };
}

async function continued(lines: PackageLine[], answers: readonly object[], added = ADDED) {
  const { composer, create, failures } = model(answers);
  const request = ask(`${TOLD}\n${added}`, { card: packageCard([lines]), added });
  const composed = await composer.compose(request);
  if (!composed) throw failures.at(-1);
  const pack = { id: 'p1', status: 'proposed' as const, lines, pastLines: [] };
  const content = continueDecisions(composed!.content.lines, [pack]);
  return { request, create, lines: content.lines, texts: content.lines.map(({ text }) => text) };
}

const askedForLoss = (create: ReturnType<typeof model>['create']): boolean =>
  create.mock.calls.some(([{ messages }]) => messages.at(-1)!.content.includes('потеряны факты'));

describe('дополнение рассказа держится прежней карточки', () => {
  it('модель видит прежние правки и новые предложения', () => {
    const card = packageCard([earlier()]);
    const sent = JSON.parse(
      packageUserMessage(ask(`${TOLD}\n${ADDED}`, { card, added: ADDED })),
    ) as { added: string[]; card: object[] };
    expect(sent.added).toEqual(['s3']);
    expect(sent.card).toEqual([
      {
        ...{ key: 'd1', kind: 'result', where: 'e1', text: `${LAUNCH}.` },
        ...{ replaces: ['e1.1'], from: ['s1'] },
      },
      { key: 'd2', kind: 'result', where: 'e1', text: 'Trained 12 bakers.', from: ['s2'] },
    ]);
    expect(packageUserMessage(ask(TOLD))).not.toContain('"card"');
  });

  it('срок первой версии переживает дополнение про шесть языков', async () => {
    const retold = result('Launched the ordering app in six languages', ['s1', 's3'], ['e1.1']);
    const { create, texts, lines } = await continued(earlier(), [
      both(retold, BAKERS),
      both(retold, BAKERS),
    ]);
    expect(create).toHaveBeenCalledTimes(2);
    expect(create.mock.calls[1]![0].messages.at(-1)!.content).toContain('пропало one week');
    expect(texts).toContain(`${LAUNCH}.`);
    expect(texts).toContain('Trained 12 bakers.');
    expect(lines.filter(({ replacesMemoryIds }) => replacesMemoryIds)).toHaveLength(1);
  });

  it('повтор вернул срок — остаётся его строка, лишних вызовов нет', async () => {
    const whole = result(
      'Launched the ordering app in six languages, shipping the first version within one week',
      ['s1', 's3'],
      ['e1.1'],
    );
    const retold = result('Launched the ordering app in six languages', ['s1', 's3'], ['e1.1']);
    const { create, texts } = await continued(earlier(), [both(retold, BAKERS), whole]);
    expect(create).toHaveBeenCalledTimes(2);
    expect(texts.filter((text) => /ordering app/u.test(text))).toEqual([
      'Launched the ordering app in six languages, shipping the first version within one week.',
    ]);
    const kept = await continued(earlier(), [both(FIRST, result(LANGUAGES, ['s3']))]);
    expect(askedForLoss(kept.create)).toBe(false);
    expect(kept.texts).toEqual([`${LAUNCH}.`, 'Trained 12 bakers.', `${LANGUAGES}.`]);
  });

  it('пропавшая строка с числом возвращается целиком', async () => {
    const only = result(LAUNCH, ['s1'], ['e1.1']);
    const { texts } = await continued(earlier(), [
      both(only, result(LANGUAGES, ['s3'])),
      result(LANGUAGES, ['s3']),
    ]);
    expect(texts).toEqual([`${LAUNCH}.`, `${LANGUAGES}.`, 'Trained 12 bakers.']);
  });

  it('поправленное рукой не переписывается, выключенное основой не служит', async () => {
    const [launch, bakers] = earlier();
    const mine = 'Got the ordering app live, first version in one week';
    const decided = [
      { ...launch!, kept: { text: mine } },
      { ...bakers!, kept: { off: true as const } },
    ] as PackageLine[];
    const { request, lines, create } = await continued(decided, [
      both(result(`${mine}.`, ['s1'], ['e1.1']), BAKERS, result(LANGUAGES, ['s3'])),
    ]);
    expect(request.card).toHaveLength(1);
    expect(request.card![0]).toMatchObject({ edited: true });
    expect(askedForLoss(create)).toBe(false);
    expect(lines[0]).toMatchObject({ kept: { text: mine } });
    expect(lines.find(({ text }) => /bakers/u.test(text))).toMatchObject({ kept: { off: true } });
  });

  it('модель выбросила поправленное рукой — оно возвращается', async () => {
    const [launch, bakers] = earlier();
    const mine = 'Got the ordering app live fast';
    const decided = [{ ...launch!, kept: { text: mine } }, bakers!] as PackageLine[];
    const poor = both(BAKERS, result(LANGUAGES, ['s3']));
    const { lines } = await continued(decided, [poor, poor]);
    expect(lines.map((line) => line.kept?.text ?? line.text)).toContain(mine);
  });

  it('две строки одной фразы возвращаются обе, вернувшаяся соседнюю не вытесняет', async () => {
    const kazan = result('Opened the Boston bakery, raising sales by 40%', ['s1']);
    const perm = result('Opened the Denver bakery, raising sales by 40%', ['s1']);
    const story = 'I opened the Boston bakery and the Denver bakery, raising sales by 40%.';
    const lines = checkPackageOutput(ask(story), packageOutputSchema.parse(both(kazan, perm)))
      .content.lines;
    const { composer } = model([result(LANGUAGES, ['s2']), result(LANGUAGES, ['s2'])]);
    const request = ask(`${story}\n${ADDED}`, { card: packageCard([lines]), added: ADDED });
    const { content } = (await composer.compose(request))!;
    expect(content.lines.map(({ text }) => text).sort()).toEqual([
      `${LANGUAGES}.`,
      ...lines.map(({ text }) => text),
    ]);
  });

  it('то же число о другом не скрывает потерю', async () => {
    const about = (text: string, from: string[]) => ({
      about: { mode: 'paragraph', paragraph: 'a1', text, from },
    });
    const story = 'I lead 40 people in the bakery tools team.';
    const old = 'Product lead for bakery tools, leading 40 people.';
    const lines = checkPackageOutput(ask(story), packageOutputSchema.parse(about(old, ['s1'])))
      .content.lines;
    const added = 'Instead of manual checks I set up autotests, from 40 to 10 minutes.';
    const request = ask(`${story}\n${added}`, { card: packageCard([lines]), added });
    const tests = result('Set up autotests instead of manual checks, from 40 to 10 minutes', [
      's2',
    ]);
    const poor = {
      ...tests,
      ...about('Product lead for bakery tools and autotests.', ['s1', 's2']),
    };
    const { composer, create } = model([poor, poor, poor]);
    const { content } = (await composer.compose(request))!;
    expect(askedForLoss(create)).toBe(true);
    expect(content.lines.find(({ kind }) => kind === 'about')?.text).toBe(old);
    expect(content.lines.filter(({ kind }) => kind === 'result')).toHaveLength(1);
  });

  it('новое из дополнения встаёт после поправленного рукой «О себе» и держится дальше', async () => {
    const about = (text: string, from: string[]) => ({
      about: { mode: 'paragraph', paragraph: 'a1', text, from },
    });
    const [line] = earlier(about('Product lead for bakery tools and ordering app.', ['s1']));
    const mine = 'Bakery tools are my thing.';
    const next = about('Product lead for bakery tools. The app works in six languages.', [
      's1',
      's3',
    ]);
    const { lines, create } = await continued(
      [{ ...line!, kept: { text: mine } }],
      [next, next, next],
    );
    const whole = `${mine} The app works in six languages.`;
    const [own] = lines.filter(({ kind }) => kind === 'about');
    expect(own).toMatchObject({ text: whole, kept: { text: whole } });
    expect(askedForLoss(create)).toBe(false);
  });

  it('вернувшаяся строка не попадает под предел пакета: уступает последний навык', () => {
    const card = packageCard([earlier()]);
    const request = ask(`${TOLD}\n${ADDED}`, { card, added: ADDED });
    const [{ line }] = card as [(typeof card)[number]];
    const skills = Array.from({ length: PROFILE_PACKAGE_MAX_LINES }, (_, index) => ({
      ...line,
      id: `l${index + 1}`,
      kind: 'skill' as const,
      text: `Skill ${index + 1}`,
    }));
    const { lines } = restoreCard(request, NOTHING, { lines: skills }, [
      { card: card[0]!, missing: [] },
    ]);
    expect(lines).toHaveLength(PROFILE_PACKAGE_MAX_LINES);
    expect(lines.map(({ text }) => text)).toContain(line.text);
    expect(lines.map(({ text }) => text)).not.toContain(`Skill ${PROFILE_PACKAGE_MAX_LINES}`);
  });

  it('общее число ещё не делает дело тем же', async () => {
    const story = 'I trained 12 engineers and cut failures by 35%.';
    const old = result('Trained 12 engineers and cut failures by 35%', ['s1']);
    const next = result('Hired 12 engineers and grew revenue by 20%', ['s2']);
    const lines = checkPackageOutput(ask(story), packageOutputSchema.parse(old)).content.lines;
    const added = 'I hired 12 engineers and grew revenue by 20%.';
    const request = ask(`${story}\n${added}`, { card: packageCard([lines]), added });
    for (const answer of [next, both(old, next)]) {
      const { composer } = model([answer, answer, answer]);
      const { content } = (await composer.compose(request))!;
      expect(content.lines).toHaveLength(2);
    }
  });

  it('разные дела с одной единицей остаются обе', async () => {
    const story = 'I opened the bakery in Boston, raising sales by 40%.';
    const boston = result('Opened the bakery in Boston, raising sales by 40%', ['s1']);
    const denver = result('Opened the bakery in Denver, raising sales by 25%', ['s2']);
    const lines = checkPackageOutput(ask(story), packageOutputSchema.parse(boston)).content.lines;
    const added = 'I opened the bakery in Denver, raising sales by 25%.';
    const request = ask(`${story}\n${added}`, { card: packageCard([lines]), added });
    const { composer } = model([denver, denver, denver]);
    const { content } = (await composer.compose(request))!;
    expect(content.lines).toHaveLength(2);
  });

  it('поправленное описание проекта не уступает пересказу, новое встаёт после него', async () => {
    const project = (description: string, from: string[]) => ({
      projects: [{ project: 'new', name: 'ordering app', description, from }],
    });
    const [first] = earlier(project('Ordering app for bakeries', ['s1']));
    const mine = 'My own words about it.';
    const retold = project('Localized service in six languages', ['s3']);
    const { lines } = await continued([{ ...first!, kept: { text: mine } }], [retold, retold]);
    expect(lines.filter(({ kind }) => kind === 'project')).toMatchObject([
      { kept: { text: `${mine} Localized service in six languages.` } },
    ]);
  });

  it('выключенное место уводит свои строки из основы', () => {
    const story = 'I opened my own bakery Crumb. I sold 300 loaves.';
    const crumb = {
      ...{ place: 'new1', new: { title: 'Owner', employer: 'Crumb', from: ['s1'] } },
      lines: [{ text: 'Sold 300 loaves', from: ['s2'] }],
    };
    const answer = packageOutputSchema.parse({ places: [crumb] });
    const { lines } = checkPackageOutput(ask(story), answer).content;
    expect(packageCard([lines])).toHaveLength(lines.length);
    const off = lines.map((line) =>
      line.kind === 'place' ? { ...line, kept: { off: true } } : line,
    );
    expect(packageCard([off as PackageLine[]])).toEqual([]);
  });

  it('абзац «О себе» возвращается целиком, дополнение встаёт после него', async () => {
    const about = (text: string, from: string[]) => ({
      about: { mode: 'paragraph', paragraph: 'a1', text, from },
    });
    const old = 'Product lead for bakery tools, shipping first versions within one week.';
    const lines = earlier({ ...BAKERS, ...about(old, ['s1']) });
    expect(lines.map(({ kind }) => kind)).toEqual(['about', 'result']);
    const retold = {
      ...BAKERS,
      ...about('Product lead for bakery tools. The app works in six languages.', ['s3']),
    };
    const next = await continued(lines, [retold, retold]);
    expect(next.lines.filter(({ kind }) => kind === 'about').map(({ text }) => text)).toEqual([
      `${old} The app works in six languages.`,
    ]);
  });

  const about = (text: string, from: string[]) => ({
    about: { mode: 'paragraph', paragraph: 'a1', text, from },
  });
  /** Прежняя карточка из одной фразы, реплика и ответ модели на неё. */
  async function added(story: string, old: object, reply: string, answer: object, own?: string) {
    const lines = checkPackageOutput(ask(story), packageOutputSchema.parse(old)).content.lines;
    const [first, ...rest] = lines as [PackageLine, ...PackageLine[]];
    const card = packageCard([own ? [{ ...first, kept: { text: own } }, ...rest] : lines]);
    const { composer, create } = model([answer, answer, answer]);
    const request = ask(`${story}\n${reply}`, { card, added: reply });
    const { content } = (await composer.compose(request))!;
    return { texts: content.lines.map(({ text }) => text).sort(), lines: content.lines, create };
  }

  it.each([
    [
      'I hired 10 engineers.',
      'Hired 10 engineers.',
      'Then I hired 5 engineers.',
      'Hired 5 engineers.',
    ],
    [
      'I trained 12 bakers.',
      'Trained 12 bakers.',
      'Later I trained 5 bakers.',
      'Trained 5 bakers.',
    ],
    [
      'I grew sales in Boston by 40%.',
      'Grew sales in Boston by 40%.',
      'I grew sales by 15%.',
      'Grew sales by 15%.',
    ],
    [
      'I cut the build to 5 minutes.',
      'Cut the build to 5 minutes.',
      'Now the build takes 2 minutes.',
      'Cut the build to 2 minutes.',
    ],
  ])('без названной замены стоят обе: %s', async (story, old, reply, next) => {
    const [was, now] = [result(old, ['s1']), result(next, ['s2'])];
    for (const answer of [both(was, now), now]) {
      expect((await added(story, was, reply, answer)).texts).toEqual([old, next].sort());
    }
  });

  it('пропущенная моделью строка возвращается, похвала её не отменяет', async () => {
    for (const story of ['I trained 12 bakers.', 'I trained the bakers of the city.']) {
      const text = story.replace('I trained', 'Trained');
      const { texts } = await added(
        story,
        result(text, ['s1']),
        'The bakers loved it.',
        about('Product lead for bakery tools, loved by bakers.', ['s1', 's2']),
      );
      expect(texts).toContain(text);
    }
  });

  it.each([
    ['5 minutes', '2 minutes'],
    ['5%', '2%'],
    ['5 hours', '1 hour'],
    ['10 to 3 days', '2 days'],
  ])('названная замена оставляет одну строку: %s → %s', async (before, after) => {
    const story = `I cut the build to ${before}.`;
    const was = result(`Cut the build to ${before}`, ['s1'], ['e1.1']);
    const now = result(`Cut the build to ${after}`, ['s2']);
    const quote = `the build is ${after}`;
    const outdated = [
      { key: 'd1', was: `Cut the build to ${before}`, quote, now: `the build to ${after}` },
    ];
    for (const answer of [both(was, now), now]) {
      const { texts, lines, create } = await added(story, was, `Now ${quote}.`, {
        ...answer,
        outdated,
      });
      expect(texts).toEqual([`Cut the build to ${after}.`]);
      expect(askedForLoss(create)).toBe(false);
      expect(lines[0]!.replacesMemoryIds ?? ['m1']).toEqual(['m1']);
    }
  });

  it('отмену называет модель, неверная ссылка ничего не отменяет', async () => {
    const launch = result(LAUNCH, ['s1'], ['e1.1']);
    const reply = 'Forget about the trained bakers, that never happened.';
    const link = { key: 'd2', was: 'Trained 12 bakers.', quote: 'that never happened', now: '' };
    const gone = await continued(earlier(), [{ ...both(launch, BAKERS), outdated: [link] }], reply);
    expect(gone.texts).toEqual([`${LAUNCH}.`]);
    const wrong = [
      { ...link, quote: 'I never trained anyone' },
      { ...link, was: 'Trained 14 bakers.' },
      { ...link, key: 'd9' },
      { ...link, now: 'Trained 40 cooks' },
    ];
    for (const item of wrong) {
      const answer = { ...launch, outdated: [item] };
      const { texts } = await continued(earlier(), [answer, answer, answer], reply);
      expect(texts).toContain('Trained 12 bakers.');
    }
  });

  it('отмена одного факта не уносит остальные из той же строки', async () => {
    const story = 'I trained 12 bakers and cut waste by 35%.';
    const old = result('Trained 12 bakers and cut waste by 35%', ['s1']);
    const outdated = [
      { key: 'd1', was: 'Trained 12 bakers', quote: 'Forget the training', now: '' },
    ];
    const { texts } = await added(story, old, 'Forget the training.', {
      ...about('Product lead for bakery tools.', ['s1']),
      outdated,
    });
    expect(texts).toContain('Trained 12 bakers and cut waste by 35%.');
    const rest = { ...result('Cut waste by 35%', ['s1']), outdated };
    expect((await added(story, old, 'Forget the training.', rest)).texts).toEqual([
      'Cut waste by 35%.',
    ]);
  });

  it('после текста, поправленного рукой, встаёт и новое без числа, заменённое уходит', async () => {
    const story = 'I lead bakery tools.';
    const old = about('Product lead for bakery tools and apps.', ['s1']);
    const mentor = about('Product lead for bakery tools and apps. Mentors new bakers.', [
      's1',
      's2',
    ]);
    const first = await added(story, old, 'I also mentor new bakers.', mentor, 'I love bread.');
    expect(first.texts).toEqual(['I love bread. Mentors new bakers.']);

    const reply = 'Now a release takes 2 days.';
    const next = about('Product lead for bakery tools and apps. Releases within 2 days.', [
      's1',
      's2',
    ]);
    const own = 'Release in 5 days. I love bread.';
    const outdated = [
      {
        key: 'd1',
        was: 'Release in 5 days',
        quote: 'a release takes 2 days',
        now: 'Releases within 2 days',
      },
    ];
    const second = await added(story, old, reply, { ...next, outdated }, own);
    expect(second.texts).toEqual(['I love bread. Releases within 2 days.']);
    const unnamed = await added(story, old, reply, next, own);
    expect(unnamed.texts).toEqual([`${own} Releases within 2 days.`]);
  });

  it('пропущенную реплику и старое число в ручном тексте переспрашивает один раз', async () => {
    const story = 'I cut the release to 5 days.';
    const release = result('Cut the release to 5 days', ['s1']);
    const old = { ...release, ...about('Product lead for bakery tools and apps.', ['s1']) };
    const own = 'Release in 5 days.';
    const kept = await added(story, old, 'I also mentor new bakers.', old, own);
    expect(kept.create.mock.calls.at(-1)![0].messages.at(-1)!.content).toContain(
      's2 «I also mentor new bakers.» не вошло',
    );
    const quote = 'a release takes 2 days';
    const now = result('Cut the release to 2 days', ['s2']);
    const outdated = [{ key: 'd2', was: 'to 5 days', quote, now: 'to 2 days' }];
    const stale = { ...now, ...about(own, ['s1']), outdated };
    const next = await added(story, old, `Now ${quote}.`, stale, own);
    const last = next.create.mock.calls.at(-1)![0].messages.at(-1)!.content;
    expect(last).toContain('d1 «Release in 5 days.»: здесь ещё стоит «to 5 days»');
    expect(next.texts).toEqual(['Cut the release to 2 days.', own]);
  });

  it('слово или число, которых новая строка не назвала, держат прежнюю', async () => {
    const story = 'I trained 12 bakers in Boston.';
    const old = result('Trained 12 bakers in Boston', ['s1']);
    const outdated = [{ key: 'd1', was: '12', quote: 'not 12 but 14', now: '14' }];
    const answer = { ...result('Trained 14 bakers', ['s2']), outdated };
    expect((await added(story, old, 'It was not 12 but 14.', answer)).texts).toEqual([
      'Trained 12 bakers in Boston.',
      'Trained 14 bakers.',
    ]);

    const two = both(
      result('Mentored couriers of 12 bakers', ['s1']),
      result('Ran tasting panels with 12 bakers', ['s1']),
    );
    const coached = result('Coached the 12 bakers', ['s1']);
    const merged = await added('I mentor couriers and run panels, 12 bakers.', two, ADDED, coached);
    expect(merged.texts).toContain('Mentored couriers of 12 bakers.');
    expect(merged.texts).toContain('Ran tasting panels with 12 bakers.');
  });

  it('повтор вернул потерянное и забыл новое — остаётся и то и другое', async () => {
    const story = 'I trained 12 bakers. I had a team of 8.';
    const team = (size: number, from: string[]) => ({ size, from });
    const card = (size: number, from: string[], text: string, own: string[]) => ({
      places: [{ place: 'e1', lines: [], team: team(size, from) }],
      ...about(text, own),
    });
    const old = card(8, ['s2'], 'Product lead for bakery tools, training 12 bakers.', ['s1']);
    const first = card(15, ['s3'], 'Product lead for bakery tools. Mentors couriers.', [
      's1',
      's3',
    ]);
    const lines = checkPackageOutput(ask(story), packageOutputSchema.parse(old)).content.lines;
    const reply = 'Now the team is 15 and I mentor couriers.';
    const { composer } = model([first, old, old]);
    const request = ask(`${story}\n${reply}`, { card: packageCard([lines]), added: reply });
    const { content } = (await composer.compose(request))!;
    const text = content.lines.map((line) => line.text).join('\n');
    expect(text).toContain('training 12 bakers');
    expect(text).toContain('Mentors couriers.');
    expect(content.lines.find(({ kind }) => kind === 'teamSize')?.text).toBe('15');
  });

  it('повтор дал прежний текст с ключом новой реплики — новое не потеряно', async () => {
    const story = 'I had a team of 8.';
    const team = (size: number, from: string[]) => ({
      places: [{ place: 'e1', lines: [], team: { size, from } }],
    });
    const tale = (text: string, size: number, from: string[]) => ({
      ...team(size, from),
      ...about(text, from),
      wishes: [{ text: 'Remote work', kind: 'preference', from: ['s1'] }],
    });
    const old = tale('Product lead for bakery tools.', 8, ['s1']);
    const first = {
      ...tale('Product lead for bakery tools. Mentors couriers.', 15, ['s1', 's2']),
      wishes: [],
    };
    const again = tale('Product lead for bakery tools.', 8, ['s1', 's2']);
    const lines = checkPackageOutput(ask(story), packageOutputSchema.parse(old)).content.lines;
    const reply = 'Now the team is 15 and I mentor couriers.';
    const { composer } = model([first, again, again]);
    const request = ask(`${story}\n${reply}`, { card: packageCard([lines]), added: reply });
    const { content } = (await composer.compose(request))!;
    expect(content.lines.find(({ kind }) => kind === 'about')?.text).toContain('Mentors couriers.');
    expect(content.lines.find(({ kind }) => kind === 'teamSize')?.text).toBe('15');
  });

  it('строка карточки не уступает длинной, которой в карточке нет', async () => {
    const { texts } = await added(
      'I trained 12 bakers and I also trained 12 bakers and couriers in Boston.',
      result('Trained 12 bakers', ['s1']),
      ADDED,
      both(
        result('Trained 12 bakers and couriers in Boston', ['s1']),
        result('Trained 12 bakers', ['s1']),
      ),
    );
    expect(texts).toContain('Trained 12 bakers.');
  });

  it('замена без слов исправления не принимается, число без строки переспрашивается', async () => {
    const story = 'I trained 12 bakers.';
    const old = result('Trained 12 bakers', ['s1']);
    const reply = 'Later I trained 5 bakers.';
    const outdated = [{ key: 'd1', was: '12', quote: 'I trained 5 bakers', now: '5' }];
    const next = { ...result('Trained 5 bakers', ['s2']), outdated };
    expect((await added(story, old, reply, next)).texts).toEqual([
      'Trained 12 bakers.',
      'Trained 5 bakers.',
    ]);

    const skill = { ...old, skills: [{ name: 'Staff training', from: ['s1', 's2'] }] };
    const lines = checkPackageOutput(ask(story), packageOutputSchema.parse(old)).content.lines;
    const { composer } = model([skill, result('Trained 5 bakers', ['s2'])]);
    const request = ask(`${story}\n${reply}`, { card: packageCard([lines]), added: reply });
    const { content } = (await composer.compose(request))!;
    expect(content.lines.map(({ text }) => text)).toContain('Trained 5 bakers.');
  });

  it('выключенная строка не прячет новый факт из новой реплики', async () => {
    const [launch, bakers] = earlier();
    const off = [launch!, { ...bakers!, kept: { off: true as const } }] as PackageLine[];
    const next = both(
      result(LAUNCH, ['s1'], ['e1.1']),
      result('Trained 12 bakers for the night shift', ['s3']),
    );
    const { lines } = await continued(
      off,
      [next, next, next],
      'Later 12 bakers for the night shift.',
    );
    expect(lines.find(({ text }) => /night/u.test(text))?.kept?.off).toBeUndefined();
  });

  it('должность и даты нового места пересказ не стирает, реплика дополняет', async () => {
    const story = 'I opened my own bakery Crumb in 2021 as its owner and baker. I sold 300 loaves.';
    const crumb = (extra: object) => ({
      places: [
        {
          ...{ place: 'new1', new: { title: 'Owner', employer: 'Crumb', from: ['s1'], ...extra } },
          lines: [{ text: 'Sold 300 loaves', from: ['s2'] }],
        },
      ],
    });
    const old = crumb({ start: '2021', current: true });
    const { lines } = await added(story, old, ADDED, crumb({ title: 'Baker' }));
    expect(lines.find(({ kind }) => kind === 'place')).toMatchObject({
      ...{ text: 'Owner · Crumb', fields: { title: 'Owner', startDate: '2021', current: true } },
    });
    const later = await added(
      story,
      crumb({ start: '2021', current: true }),
      'I closed it in 2023.',
      crumb({ start: '2021', end: '2023', from: ['s1', 's3'] }),
    );
    const { fields } = later.lines.find(({ kind }) => kind === 'place')!;
    expect(fields).toMatchObject({ startDate: '2021', endDate: '2023' });
    expect(fields?.current).toBeUndefined();
  });

  it('противоположное дело теми же словами прежнего не стирает', async () => {
    const { texts } = await added(
      'I opened the Boston bakery.',
      result('Opened the Boston bakery', ['s1']),
      'I also sold the Boston bakery later.',
      result('Sold the Boston bakery', ['s1', 's2']),
    );
    expect(texts).toEqual(['Opened the Boston bakery.', 'Sold the Boston bakery.']);
  });

  it('строка, целиком стоящая внутри соседней, второй раз не выводится', async () => {
    const story = 'I trained 12 bakers.';
    const { texts } = await added(
      story,
      result('Trained 12 bakers', ['s1']),
      'It was for the night shift, too.',
      both(
        result('Trained 12 bakers', ['s1']),
        result('Trained 12 bakers for the night shift', ['s1', 's2']),
      ),
    );
    expect(texts).toEqual(['Trained 12 bakers for the night shift.']);
  });

  describe('навыки и программы, связь без явной отмены', () => {
    /** Профиль на русском: правки в нём тоже по-русски. */
    const draft = {
      ...EMPTY_RESUME_DRAFT,
      candidate: { ...EMPTY_RESUME_DRAFT.candidate, about: 'Веду учёт в пекарне.' },
      experience: [
        {
          ...{ id: 'exp-1', chronologyMemoryId: 'c1', title: 'Бухгалтер', employer: 'Пекарня' },
          ...{ current: true, bulletMemoryIds: ['m1'] },
        },
      ],
    } as ResumeDraft;
    const memory = [{ id: 'm1', statement: 'Готовила отчёты.' }] as never;
    const line = (text: string, from: string[]) => ({ text, from, replaces: [] });
    const work = (lines: object[], tools?: string[]) => ({
      places: [{ place: 'e1', lines, ...(tools ? { tools: { names: tools, from: ['s1'] } } : {}) }],
    });

    async function reply(story: string, old: object, told: string, answer: object) {
      const base = { draft, memory, today: '2026-12-24' };
      const first = buildPackageRequest({ ...base, story });
      const { lines } = checkPackageOutput(first, packageOutputSchema.parse(old)).content;
      const { composer, create } = model([answer, answer, answer]);
      const request = buildPackageRequest({
        ...{ ...base, story: `${story}\n${told}` },
        ...{ card: packageCard([lines]), added: told },
      });
      const { content } = (await composer.compose(request))!;
      const of = (kind: string) =>
        content.lines.filter((item) => item.kind === kind).map(({ text }) => text);
      return { of, calls: create.mock.calls.length };
    }

    const ACCOUNTS = 'Вёл учёт в 1С и Excel. Обучал персонал.';
    const CARD = {
      ...work([line('Вёл учёт в 1С и Excel', ['s1'])], ['1С', 'Excel']),
      skills: [{ name: 'Обучение персонала', from: ['s2'] }],
    };
    const MENTOR = line('Наставлял новичков', ['s3']);
    const kept = line('Вёл учёт в 1С и Excel', ['s1']);

    it('пропущенные навык и программы возвращаются без лишнего вызова', async () => {
      const told = 'Ещё наставляю новичков.';
      const none = await reply(ACCOUNTS, CARD, told, work([kept, MENTOR]));
      expect(none.of('tools')).toEqual(['1С, Excel']);
      expect(none.of('skill')).toEqual(['Обучение персонала']);
      expect(none.of('result')).toContain('Наставлял новичков.');
      expect(none.calls).toBe(1);

      const part = await reply(ACCOUNTS, CARD, told, {
        ...work([kept, MENTOR], ['excel']),
        skills: [{ name: 'обучение персонала', from: ['s2'] }],
      });
      expect(part.of('tools')).toEqual(['excel, 1С']);
      expect(part.of('skill')).toEqual(['обучение персонала']);
    });

    it('названная отмена убирает только свою программу и свой навык', async () => {
      const quote = 'Убери Excel и обучение персонала';
      const { of } = await reply(ACCOUNTS, CARD, `${quote}.`, {
        ...work([kept]),
        outdated: [
          { key: 'd2', was: 'Excel', quote, now: '' },
          { key: 'd3', was: 'Обучение персонала', quote, now: '' },
        ],
      });
      expect(of('tools')).toEqual(['1С']);
      expect(of('skill')).toEqual([]);
    });

    const TRAINED = 'Обучил 12 пекарей.';
    const trained = work([line('Обучил 12 пекарей', ['s1'])]);
    it.each([
      ['Пекарям это не сразу понравилось.', true],
      ['Сейчас пекарей уже нет в штате.', true],
      ['Забудь про пекарей.', false],
      ['Это неправда.', false],
      ['Такого не было.', false],
      ['Пекарей я не обучал.', false],
    ])('отмена по словам «%s»: строка остаётся — %s', async (told, stays) => {
      const outdated = [{ key: 'd1', was: 'Обучил 12 пекарей.', quote: told, now: '' }];
      const { of } = await reply(TRAINED, trained, told, { ...work([]), outdated });
      expect(of('result')).toEqual(stays ? ['Обучил 12 пекарей.'] : []);
    });

    it.each([
      ['Нанял 10 инженеров', 'Уже в новом отделе нанял 5 инженеров.', 'Нанял 5 инженеров', true],
      ['Нанял 10 инженеров', 'Не сразу, но нанял 5 инженеров.', 'Нанял 5 инженеров', true],
      ['Обучил 12 пекарей', 'Не 12, а 15.', 'Обучил 15 пекарей', false],
      ['Собрал сайт за 5 минут', 'Теперь за 2 минуты.', 'Собрал сайт за 2 минуты', false],
    ])('замена «%s» по словам «%s»', async (before, told, now, stays) => {
      const outdated = [{ key: 'd1', was: `${before}.`, quote: told, now }];
      const answer = { ...work([line(now, ['s1', 's2'])]), outdated };
      const { of } = await reply(`${before}.`, work([line(before, ['s1'])]), told, answer);
      expect(of('result').sort()).toEqual(stays ? [`${before}.`, `${now}.`].sort() : [`${now}.`]);
    });
  });
});
