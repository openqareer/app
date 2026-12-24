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
      'Launched the ordering app in six languages, with the first version within one week',
      ['s1', 's3'],
      ['e1.1'],
    );
    const retold = result('Launched the ordering app in six languages', ['s1', 's3'], ['e1.1']);
    const { create, texts } = await continued(earlier(), [both(retold, BAKERS), whole]);
    expect(create).toHaveBeenCalledTimes(2);
    expect(texts.filter((text) => /ordering app/u.test(text))).toEqual([
      'Launched the ordering app in six languages, with the first version within one week.',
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

  it('исправление без пометки модели не возвращает прежнее число', async () => {
    const answer = both(result(LAUNCH, ['s1'], ['e1.1']), result('Trained 14 bakers', ['s3']));
    for (const fixed of ['Not 12 bakers but 14.', 'I was wrong, I trained 14 bakers.']) {
      const { create, texts } = await continued(earlier(), [answer], fixed);
      expect(askedForLoss(create)).toBe(false);
      const asked = create.mock.calls.map(([{ messages }]) => messages.at(-1)!.content);
      expect(asked.join('\n')).not.toContain(fixed.startsWith('Not') ? 'числа 12' : 'пропало');
      expect(texts).toEqual([`${LAUNCH}.`, 'Trained 14 bakers.']);
    }
  });

  it('обновлённый факт стоит один раз, даже если модель ничего не пометила', async () => {
    const story = 'I cut the release cycle from 10 to 3 days. I trained 12 bakers.';
    const cut = result('Cut the release cycle from 10 to 3 days', ['s1'], ['e1.1']);
    const now = result('Cut the release cycle to 2 days', ['s3']);
    const lines = checkPackageOutput(ask(story), packageOutputSchema.parse(both(cut, BAKERS)))
      .content.lines;
    const added = 'Now a release takes 2 days.';
    const request = ask(`${story}\n${added}`, { card: packageCard([lines]), added });
    // Модель вернула обе строки или только новую: остаётся новая, запись профиля меняет она же.
    for (const answer of [both(cut, BAKERS, now), both(BAKERS, now)]) {
      const { composer, create } = model([answer, answer, answer]);
      const { content } = (await composer.compose(request))!;
      expect(content.lines.map(({ text }) => text).sort()).toEqual([
        'Cut the release cycle to 2 days.',
        'Trained 12 bakers.',
      ]);
      expect(askedForLoss(create)).toBe(false);
    }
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

  it('отменённое словами не возвращается, даже если модель ничего не пометила', async () => {
    const added = 'Forget about the trained bakers, that never happened.';
    const kept = result(LAUNCH, ['s1'], ['e1.1']);
    const { create, texts } = await continued(earlier(), [kept, kept, kept], added);
    expect(texts).toEqual([`${LAUNCH}.`]);
    expect(askedForLoss(create)).toBe(false);
    // Ссылка на реплику из нетронутой прежней строки новым фактом её не делает.
    const cited = result(LAUNCH, ['s1', 's3'], ['e1.1']);
    expect((await continued(earlier(), [cited, cited, cited], added)).texts).toEqual([
      `${LAUNCH}.`,
    ]);
    // Назвала отменённой и тут же вернула: слова кандидата важнее.
    const again = {
      ...both(kept, BAKERS),
      outdated: packageCard([earlier()])
        .filter(({ line }) => /bakers/u.test(line.text))
        .map(({ key }) => ({ key, from: ['s3'] })),
    };
    expect((await continued(earlier(), [again, again, again], added)).texts).toEqual([
      `${LAUNCH}.`,
    ]);
    // Реплика о другом прежнюю строку не отменяет.
    const other = await continued(earlier(), [kept, kept, kept], 'Thanks a lot, looks good.');
    expect(other.texts).toContain('Trained 12 bakers.');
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
    const { lines } = restoreCard(request, { lines: skills }, [{ card: card[0]!, missing: [] }]);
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

  it('исправленный кандидатом факт потерей не считается', async () => {
    const fixed = 'I was wrong, I trained 14 bakers.';
    const answer = {
      ...both(result(LAUNCH, ['s1'], ['e1.1']), result('Trained 14 bakers', ['s3'])),
      outdated: [{ key: 'd2', from: ['s3'] }],
    };
    const { create, texts } = await continued(earlier(), [answer], fixed);
    expect(create.mock.calls.length).toBeLessThanOrEqual(2);
    expect(texts).toEqual([`${LAUNCH}.`, 'Trained 14 bakers.']);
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
});
