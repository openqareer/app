import { describe, expect, it } from 'vitest';
import type { ResumeDraft } from './resumeDraft';
import { checkPackageOutput } from './profilePackageCheck';
import { packageOutputSchema } from './profilePackagePrompt';
import { buildPackageRequest } from './profilePackageRequest';
import {
  isKnowledge,
  longestList,
  namesOwner,
  requestedAboutSentences,
} from './profilePackageSources';
import { founderTitle, missingScale } from './profilePackageText';
import { sameSkill } from './skillIdentity';

/** Проход на проде 23.12: чужой факт, невыполненная просьба об «О себе», приписанное знание, дубли. */
const ABOUT = [
  'I lead IT teams and bring revenue.',
  'Grew annual revenue from $2M to $9M at Vega Cloud.',
  'Hands-on with multi-agent systems, n8n automation and AI coding tools.',
].join('\n');
const draft: ResumeDraft = {
  candidate: { about: ABOUT, headline: 'Head of Product' },
  experience: [
    {
      ...{ id: 'exp-1', chronologyMemoryId: 'c1', title: 'Director', employer: 'Полюс Цифра' },
      ...{ startDate: '2021', endDate: '2025', current: false, bulletMemoryIds: ['b1'] },
    },
    {
      ...{ id: 'exp-2', chronologyMemoryId: 'c2', title: 'Founder', employer: 'Northlight Lab' },
      ...{ startDate: '2025-11', current: true, bulletMemoryIds: [] },
    },
  ],
  skills: [
    { id: 's1', name: 'GDPR' },
    { id: 's2', name: '152-FZ' },
  ],
  ...{ education: [], languages: [], projects: [{ id: 'proj-1', name: 'Calmly' }] },
};
const fact = (id: string, statement: string, kind = 'consultant') => ({
  ...{ id, statement, kind: 'fact', domain: 'outcome', status: 'confirmed' },
  provenance: { kind },
});
const memory = [
  fact('b1', 'Led two IT divisions.', 'hh'),
  fact('loose', 'Запустил еженедельный релиз команды платформы.'),
  fact('named', 'В Полюсе сократил простои платформы на 35 %.'),
];
const STORY = [
  'В Northlight Lab я сделал сервис Calmly с кабинетом клиента и оплатой.',
  'Мои знания: продуктовая аналитика в Matomo, защита персональных данных по 152-ФЗ и GDPR.',
  'Настроил автоматическую выкатку, сервис обновляется каждый день.',
].join(' ');
const ASK =
  'Предложи новый раздел «О себе» на четыре-пять предложений для роли руководителя продукта и разработки.';

const check = (answer: object, story = STORY) =>
  checkPackageOutput(
    buildPackageRequest({ draft, memory, story, today: '2026-12-23' }),
    packageOutputSchema.parse(answer),
  );
const texts = (result: ReturnType<typeof check>) => result.content.lines.map(({ text }) => text);
const line = (place: string, text: string, from: string[]) => ({
  places: [{ place, lines: [{ text, from }] }],
});
const about = (value: object) => ({ about: { from: ['s1'], paragraph: null, ...value } });

describe('старый факт из прежних бесед', () => {
  it('без работодателя ни к какому месту не приписывается', () => {
    const text = 'Launched weekly releases for the platform team';
    expect(texts(check(line('e1', text, ['r1'])))).toEqual([]);
    expect(texts(check(line('e2', text, ['r1'])))).toEqual([]);
  });

  it('с названным работодателем встаёт к нему и только к нему', () => {
    const text = 'Cut platform downtime by 35%';
    expect(texts(check(line('e1', text, ['r2'])))).toEqual([`${text}.`]);
    expect(texts(check(line('e2', text, ['r2'])))).toEqual([]);
  });

  it('не подменяет строку места чужим', () => {
    const swap = (from: string[]) => ({
      places: [
        { place: 'e1', lines: [{ text: 'Launched weekly releases', from, replaces: ['e1.1'] }] },
      ],
    });
    expect(texts(check(swap(['r1'])))).toEqual([]);
    expect(texts(check(swap(['s2'])))).toEqual([]);
    expect(texts(check(swap(['s3'])))).toEqual(['Launched weekly releases.']);
  });

  it('не даёт строке рассказа чужого числа', () => {
    const loose = [...memory, fact('count', 'Обучил 47 человек за квартал.')];
    const { content, problems } = checkPackageOutput(
      buildPackageRequest({ draft, memory: loose, story: STORY, today: '2026-12-23' }),
      packageOutputSchema.parse(line('e2', 'Automated releases for 47 people', ['s3', 'r3'])),
    );
    expect(content.lines).toEqual([]);
    expect(problems.join()).toContain('47');
  });

  it.each([
    ['В Россетях запустил портал', 'Россети Цифра', true],
    ['Работал с цифрами продаж', 'Россети Цифра', false],
    ['Склад Север перевёл на адреса', 'ООО «Склад Север»', true],
    ['На Складе Север перевёл учёт', 'Склад Север', true],
    ['Склад переехал', 'Склад Север', false],
    ['Открыл в Москве точку', 'Банк Москвы', false],
    ['Вёл смену в Центре', 'Медицинский Центр Здоровье', false],
    ['Перешёл в Банк Москвы', 'Банк Москвы', true],
    ['Поддержка VK Cloud выросла', 'VK Cloud', true],
    ['Запустил релиз', '', false],
  ])('«%s» — %s: %s', (note, owner, named) => {
    expect(namesOwner(note, owner)).toBe(named);
  });
});

describe('просьба о новом «О себе»', () => {
  const five =
    'Product and engineering leader who builds teams and services. Grew annual revenue from $2M to $9M at Vega Cloud. Founded Calmly, a service with client accounts and payments. Runs delivery with daily releases. Focuses on user tasks first.';

  it('новый текст встаёт целиком, хотя прежние числа вошли не все', () => {
    const { content, incomplete, problems } = check(
      about({ mode: 'all', text: five.replace('from $2M to $9M', 'to $9M') }),
      `${STORY} ${ASK}`,
    );
    expect(content.lines).toMatchObject([{ kind: 'about', aboutMode: 'all', previous: ABOUT }]);
    expect(problems).toEqual([]);
    expect(incomplete).toBe(false);
  });

  it.each([
    ['один абзац вместо раздела', { mode: 'paragraph', paragraph: 'a3', text: 'Built Calmly.' }],
    ['ничего', { mode: 'none', text: null }],
    ['длиннее просьбы', { mode: 'all', text: `${five} ${five.replaceAll('and', 'with')}` }],
  ])('%s — ответ возвращается на доработку', (_name, value) => {
    const { problems, incomplete } = check(about(value), `${STORY} ${ASK}`);
    expect(incomplete).toBe(true);
    expect(problems.join()).toContain('5 предложений');
  });

  it('прежние числа не вошли: модель просят их вернуть, но раздел кандидат получает', () => {
    const text = 'Product and engineering leader who builds teams and services.';
    const { content, problems, incomplete } = check(
      about({ mode: 'all', text }),
      `${STORY} ${ASK}`,
    );
    expect(content.lines).toMatchObject([{ kind: 'about', aboutMode: 'all', text }]);
    expect(incomplete).toBe(true);
    expect(problems.join()).toContain('сохрани два-три сильных достижения');
  });

  it('без просьбы прежние достижения целиком не стираются', () => {
    const { content } = check(about({ mode: 'all', text: 'Product leader who builds services.' }));
    expect(content.lines).toEqual([]);
  });

  it('перечень технологий в раздел не идёт', () => {
    const list = 'React, Docker, Nginx, Caddy, Linux, Prisma, SQLite, Fastify, Tauri';
    const { content, problems } = check(
      about({ mode: 'paragraph', paragraph: 'a3', text: `Built Calmly with ${list}.` }),
      `${STORY} Технологии: ${list}.`,
    );
    expect(content.lines).toEqual([]);
    expect(problems.join()).toContain('оставь в skills');
  });

  it('название из прежнего абзаца не пропадает молча', () => {
    const lost = check(
      about({ mode: 'paragraph', paragraph: 'a3', text: 'Built Calmly with AI.' }),
    );
    expect(lost.problems.join()).toContain('верни из прежнего абзаца n8n');
    const kept = 'Built Calmly with n8n automation and AI.';
    expect(
      check(about({ mode: 'paragraph', paragraph: 'a3', text: kept })).problems.join(),
    ).not.toContain('верни');
  });

  it.each([
    [ASK, 5],
    ['Напиши раздел о себе из трёх предложений.', 3],
    ['Please write a new About section, 4 sentences.', 4],
    ['Rewrite my professional summary.', 5],
    ['Дополни проекты, навыки и раздел «О себе».', undefined],
    ['Напиши, пожалуйста, о себе три предложения.', 3],
    ['Перепиши раздел «Обо мне».', 5],
    ['Нужен новый раздел «О себе».', 5],
    ['Хочу дополнить раздел «О себе».', undefined],
    ['Не переписывай раздел «О себе».', undefined],
    ['Сделай мне профиль, сейчас расскажу о себе.', undefined],
    ['I write professional summary reports for the board.', undefined],
    ['Write about my warehouse work.', undefined],
  ])('%s', (said, count) => {
    expect(requestedAboutSentences([said])).toBe(count);
  });
});

describe('знание кандидата', () => {
  const text = 'Delivered Calmly with personal data protection aligned to 152-FZ and GDPR';

  it('не становится результатом места или проекта', () => {
    const result = check(line('e2', text, ['s1', 's2']));
    expect(texts(result)).toEqual([]);
    expect(result.problems.join()).toContain('назвал знанием');
    const project = { project: 'p1', description: `${text}.`, from: ['s1', 's2'] };
    expect(texts(check({ projects: [project] }))).toEqual([]);
    expect(
      texts(check(about({ mode: 'paragraph', paragraph: 'a3', text: `${text}, n8n.` }))),
    ).toEqual([]);
  });

  it('не становится делом и в «О себе» без названия места, и в списке под заголовком', () => {
    const story = `${STORY}\nМои знания:\n- учёт и HACCP`;
    const said = (text: string) =>
      texts(check(about({ mode: 'paragraph', paragraph: 'a3', text }), story));
    expect(said('Implemented GDPR data protection, n8n.')).toEqual([]);
    expect(said('Implemented HACCP, n8n.')).toEqual([]);
    expect(said('Versed in GDPR and HACCP, n8n.')).toHaveLength(1);
  });

  it('само по себе строку не держит, а навык даёт', () => {
    expect(texts(check(line('e2', 'Ran product analytics', ['s2'])))).toEqual([]);
    expect(texts(check({ skills: [{ name: 'Matomo', from: ['s2'] }] }))).toEqual(['Matomo']);
  });

  it('то же название, сказанное о деле, проходит', () => {
    const story = `${STORY} Перевёл Calmly на требования GDPR.`;
    const done = 'Brought Calmly in line with GDPR';
    expect(texts(check(line('e2', done, ['s4']), story))).toEqual([`${done}.`]);
  });

  it.each([
    ['Мои знания: рынок труда', true],
    ['Знаю 1С и Excel', true],
    ['I know SAP and Excel', true],
    ['Знаю 1С, веду в ней учёт двух юрлиц', false],
    ['Знаю 1С, обучил по ней 12 кассиров', false],
    ['Стиль работы перестроил, выручка выросла', false],
    ['Разбираюсь с жалобами: их стало на 30 % меньше', false],
    ['Знаю материалы и правила отдела персонала', true],
    ['Владею салоном красоты с 2019 года', false],
    ['Владею языком жестов', true],
    ['Внедрил 1С', false],
  ])('«%s»: %s', (said, knowledge) => {
    expect(isKnowledge(said)).toBe(knowledge);
  });
});

describe('навык под другим именем', () => {
  it('второй раз не добавляется', () => {
    const skills = ['GDPR Compliance', '152-FZ Compliance', '152-ФЗ', 'Matomo', 'Matomo Skills'];
    const result = check({ skills: skills.map((name) => ({ name, from: ['s2'] })) });
    expect(texts(result)).toEqual(['Matomo']);
  });

  it.each([
    ['Model Context Protocol', 'MCP', true],
    ['Large Language Models (LLM)', 'LLM', true],
    ['Знание 1С', '1С', true],
    ['Machine Learning (ML)', 'ML', true],
    ['ML (Machine Learning)', 'Machine Learning', true],
    ['Excel (VBA)', 'VBA', false],
    ['React (Native)', 'Native', false],
    ['React', 'React Native', false],
    ['C++', 'C#', false],
    ['User Experience', 'User', false],
    ['Knowledge Management', 'Management', false],
    ['Основы права', 'Права', false],
    ['Customer Relationship Management', 'Change Request Management', false],
    ['Product Management', 'Project Management', false],
  ])('%s и %s: %s', (left, right, same) => {
    expect(sameSkill(left, right)).toBe(same);
    expect(sameSkill(right, left)).toBe(same);
  });
});

it('перечисление считается по коротким названиям подряд', () => {
  expect(longestList('Built a service with React, Node.js and Docker.')).toBe(2);
  expect(longestList('Strategy, architecture, pricing, hiring. React, Docker, S3, Linux')).toBe(4);
});

describe('второй проход на проде 23.12', () => {
  const OWN = 'Kiosk заведи отдельным местом: я его основатель, начал в 2026 году.';
  const kiosk = (title: string, lines: object[] = []) => ({
    places: [
      { place: 'new1', new: { title, employer: 'Kiosk', start: '2026', from: ['s1'] }, lines },
    ],
  });
  const titled = (title: string, story = OWN) =>
    checkPackageOutput(
      buildPackageRequest({
        draft: {
          ...draft,
          experience: draft.experience.map((place) => ({
            ...place,
            title: 'Founder, Product & Engineering',
          })),
        },
        ...{ memory, story, today: '2026-12-23' },
      }),
      packageOutputSchema.parse(kiosk(title)),
    );

  it('должность нового места — из рассказа, а не с соседнего', () => {
    const copied = titled('Founder, Product & Engineering');
    expect(copied.content.lines[0]!.fields).toMatchObject({ title: 'Founder', employer: 'Kiosk' });
    expect(titled('Founder & CTO').content.lines[0]?.fields?.title).not.toBe('Founder');
    const said = 'В Kiosk с 2026 года я Founder, Product & Engineering, это моя вторая компания.';
    expect(titled('Founder, Product & Engineering', said).content.lines[0]!.fields!.title).toBe(
      'Founder, Product & Engineering',
    );
    const unknown = titled('Founder, Product & Engineering', 'Работаю в Kiosk с 2026 года.');
    expect(unknown.problems.join()).toContain('возьми её из рассказа');
    const boss = 'В Kiosk с 2026 года отчитывался основателю сети.';
    expect(titled('Founder, Product & Engineering', boss).content.lines[0]!.fields!.title).not.toBe(
      'Founder',
    );
    expect(founderTitle('Я сооснователь клиники.', 'ru')).toBe('Сооснователь');
    expect(founderTitle('I founded Kiosk in 2026.', 'en')).toBe('Founder');
    expect(founderTitle('A company founded in 1994.', 'en')).toBeUndefined();
  });

  it('склеенные навыки встают по одному и сверяются с профилем', () => {
    const told = 'Мои технологии: React, Next.js, Fastify. Знаю SEO и GEO, 152-ФЗ и GDPR.';
    const names = ['React, Next.js', 'SEO & GEO', '152-FZ & GDPR', 'React', 'P&L Management'];
    const { content } = check({ skills: names.map((name) => ({ name, from: ['s1'] })) }, told);
    expect(content.lines.map(({ text }) => text)).toEqual(
      expect.arrayContaining(['React', 'Next.js', 'SEO', 'GEO']),
    );
    expect(content.lines.filter(({ text }) => /React|FZ|GDPR|,/u.test(text))).toHaveLength(1);
  });

  it('о навыках спрашивают и при полном профиле, но ответ неполным не считается', () => {
    const lines = ['Built Calmly billing', 'Automated releases', 'Launched client accounts'];
    const answer = {
      places: [{ place: 'e2', lines: lines.map((text) => ({ text, from: ['s1'] })) }],
    };
    const skills = Array.from({ length: 45 }, (_, i) => ({ id: `k${i}`, name: `Навык ${i}` }));
    const rich = checkPackageOutput(
      buildPackageRequest({
        draft: { ...draft, skills },
        memory,
        story: STORY,
        today: '2026-12-23',
      }),
      packageOutputSchema.parse(answer),
    );
    expect(rich).toMatchObject({ fewSkills: true, thin: false });
    expect(rich.problems.join()).toContain('новых навыков 0');
  });

  it('короткий срок прежнего абзаца не пропадает молча', () => {
    const old = 'Built and launched Calmly with payments in under 3 months.';
    const rewritten = (text: string) =>
      checkPackageOutput(
        buildPackageRequest({
          draft: { ...draft, candidate: { ...draft.candidate, about: `${ABOUT}\n${old}` } },
          ...{ memory, story: STORY, today: '2026-12-23' },
        }),
        packageOutputSchema.parse(about({ mode: 'paragraph', paragraph: 'a4', text })),
      );
    expect(rewritten('Built Calmly with client accounts and payments.').problems.join()).toContain(
      '3 months',
    );
    expect(rewritten('Built Calmly with client accounts in under 3 months.').problems).toEqual([]);
  });

  it('короткий итог вместо строк без их чисел не принимается, прежние строки остаются', () => {
    const facts = ['Built a base of 2.5M jobs.', 'Shipped 2,160 code changes.', 'Released apps.'];
    const summary = (...written: string[]) =>
      checkPackageOutput(
        buildPackageRequest({
          draft: {
            ...draft,
            experience: draft.experience.map((place) =>
              place.id === 'exp-2' ? { ...place, bulletMemoryIds: ['n0', 'n1', 'n2'] } : place,
            ),
          },
          memory: [...memory, ...facts.map((text, i) => fact(`n${i}`, text, 'hh'))],
          ...{ story: STORY, today: '2026-12-23' },
        }),
        packageOutputSchema.parse({
          places: [
            {
              place: 'e2',
              lines: written.map((text) => ({
                ...{ text, replaces: ['e2.1', 'e2.2', 'e2.3'], from: ['s1'] },
              })),
            },
          ],
        }),
      );
    const weak = summary('Founded and launched Calmly, a service with client accounts.');
    expect(weak.content.lines).toEqual([]);
    expect(weak.incomplete).toBe(true);
    expect(weak.problems.join()).toContain('2500000, 2160');
    expect(missingScale('Вёл закупки.', [{ text: 'По 44-ФЗ' }, { text: 'По ISO 9001' }])).toEqual(
      [],
    );
    const good = 'Built Calmly with a base of 2.5M jobs and 2,160 code changes.';
    const both = summary('Founded and launched Calmly, a service with client accounts.', good);
    expect(both).toMatchObject({ incomplete: false, problems: [] });
    expect(both.content.lines).toHaveLength(1);
    const strong = summary(good);
    expect(strong.content.lines[0]!.replacesMemoryIds).toEqual(['n0', 'n1', 'n2']);
  });
});
