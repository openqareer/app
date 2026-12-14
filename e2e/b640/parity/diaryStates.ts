// Сверка «Дневника» (B795): записи, итог недели, цели, план 30-60-90 на фикстурах e2e раздела.
import type { Page } from '@playwright/test';
import { mockSignedInCabinet } from '../../fixtures/mockSignedInCabinet';
import { mockAdaptationMockup } from '../adaptationMockupFixture';
import { mockDiary } from '../diaryFixture';
import { DIARY_MOCKUP_NOW, MOCKUP_CARDS, MOCKUP_ENTRIES, MOCKUP_WEEK } from '../diaryMockupData';
import type { ParityState } from './states';

const SETTLE_MS = 1000;

/** Макет g26d: замеры этой недели ещё не внесены («было …»), «Что мешает» заполнено, без «Недель подряд». */
const WEEK_PREVIOUS: Readonly<Record<string, number>> = {
  'i-turn': 36,
  'i-hire': 0,
  'i-idle': 6,
  'i-load': 82,
};

async function mockWeekState(page: Page): Promise<void> {
  const items = MOCKUP_CARDS.map((card) => ({
    ...card,
    indicators: card.indicators
      .filter((item) => item.id !== 'i-norm')
      .map((item) =>
        item.latestMeasurement && item.id in WEEK_PREVIOUS
          ? {
              ...item,
              latestMeasurement: {
                ...item.latestMeasurement,
                value: WEEK_PREVIOUS[item.id]!,
                measuredAt: '2027-02-07',
              },
            }
          : item,
      ),
  }));
  await page.route('**/api/v1/candidate/career-diary/goal-cards', (route) =>
    route.fulfill({ json: { data: { items, archived: [] } } }),
  );
  await page.route('**/api/v1/candidate/career-diary/weeks/*', (route) =>
    route.fulfill({
      json: {
        data: {
          ...MOCKUP_WEEK,
          blockers: 'Запчасти для кранов привозят с общего склада: ждали 4 дня.',
        },
      },
    }),
  );
}

/** Макет g26: у прошлой недели подведён итог и лента длиннее одной страницы. */
async function mockEntriesFeed(page: Page): Promise<void> {
  const summary = {
    weekStart: '2027-02-01',
    achievedEntryIds: [],
    achievedNotes: ['оборот 36 часов (было 38)', 'убрали ручную сверку документов.'],
    blockers: 'Запчасти для кранов привозят с общего склада.',
    plan: [],
    createdAt: '2027-02-07T18:00:00.000Z',
    updatedAt: '2027-02-07T18:00:00.000Z',
  };
  await page.route(/\/api\/v1\/candidate\/career-diary\/entries(\?.*)?$/u, (route) =>
    route.request().method() === 'GET'
      ? route.fulfill({
          json: { data: { items: MOCKUP_ENTRIES, nextCursor: 'more', summaries: [summary] } },
        })
      : route.fallback(),
  );
}

async function openNode(
  page: Page,
  path: string,
  node: string,
  plan = false,
  week = false,
  extra?: (page: Page) => Promise<void>,
): Promise<void> {
  await mockSignedInCabinet(page, { cabinetB640: true });
  if (plan) await mockAdaptationMockup(page);
  else await mockDiary(page, { mockup: true });
  if (week) await mockWeekState(page);
  if (path === '/app/diary') await mockEntriesFeed(page);
  if (extra) await extra(page);
  await page.clock.setFixedTime(DIARY_MOCKUP_NOW);
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await page
    .locator(`.b640 [data-b640-node="${node}"]`)
    .first()
    .waitFor({ state: 'visible', timeout: 20_000 });
  await page.waitForTimeout(SETTLE_MS);
}

type MockupCard = (typeof MOCKUP_CARDS)[number];

/** Макет g28: сверх четырёх целей из общих данных — достигнутая, годовая и «Кандидатов в финале». */
function goalsScreenCards() {
  const [turn, hire, idle, load] = MOCKUP_CARDS as readonly [
    MockupCard,
    MockupCard,
    MockupCard,
    MockupCard,
  ];
  const one = (from: MockupCard, id: string, title: string, latest: number, target: number) => {
    const base = from.indicators[0]!;
    return {
      ...base,
      id,
      title,
      unit: '',
      baselineValue: 0,
      targetValue: target,
      latestMeasurement: { ...base.latestMeasurement!, id: `m-${id}`, goalId: id, value: latest },
    };
  };
  // Названия и числа как в макете: без единицы у «недель подряд», вклад кварталов у годовой цели.
  const weeks = turn.indicators.map((item) =>
    item.id === 'i-norm' ? { ...item, unit: '' } : item,
  );
  const final = {
    ...one(hire, 'i-final', 'Кандидатов в финале', 1, 0),
    baselineValue: null,
    targetValue: null,
  };
  const met = one(idle, 'i-1on1', 'Встреч проведено', 9, 9);
  const quarterTargets = [85, 88, 92, 95].map((value, at) => ({ quarter: at + 1, value }));
  return [
    { ...turn, indicators: weeks },
    { ...hire, indicators: [...hire.indicators, final] },
    idle,
    {
      ...idle,
      id: 'g-1on1',
      title: 'Встречи один на один со всей командой',
      dueDate: '2027-01-31',
      risk: { ...idle.risk, status: 'achieved' },
      details: { ...idle.details, setBy: 'self' },
      indicators: [
        {
          ...met,
          baselineValue: null,
          latestMeasurement: { ...met.latestMeasurement, measuredAt: '2027-01-20' },
        },
      ],
    },
    { ...load, horizon: 'year', details: { ...load.details, quarterTargets } },
    {
      ...load,
      id: 'g-lead',
      title: 'Вырастить руководителя смены из команды',
      horizon: 'year',
      dueDate: '2027-12-01',
      details: { ...load.details, setBy: 'self' },
      indicators: [
        {
          ...one(load, 'i-lead', 'Сделано или нет', 0, 1),
          baselineValue: null,
          targetValue: null,
          latestMeasurement: { ...load.indicators[0]!.latestMeasurement!, value: false },
        },
      ],
    },
  ];
}

/** Правая колонка g28: встреча 18 февраля с темой «цели года с директором». */
async function mockGoalsScreen(page: Page): Promise<void> {
  await page.route('**/api/v1/candidate/career-diary/goal-cards', (route) =>
    route.fulfill({ json: { data: { items: goalsScreenCards(), archived: [] } } }),
  );
  await page.route(/\/api\/v1\/candidate\/career-diary\/?$/u, (route) =>
    route.fulfill({
      json: {
        data: {
          asOf: '2027-02-14',
          platformStartedAt: '2027-01-11',
          primaryWorkplace: { id: 'w-mockup' },
          summary: {},
        },
      },
    }),
  );
  await page.route(/\/api\/v1\/candidate\/career-diary\/workplaces\/w-mockup\/people$/u, (route) =>
    route.fulfill({
      json: {
        data: {
          workplaceId: 'w-mockup',
          total: 0,
          withoutMeeting: 0,
          groups: [],
          nextMeeting: { personId: 'p1', date: '2027-02-18', topic: 'цели года с директором' },
        },
      },
    }),
  );
}

/** Макет g28a: цель «найм» — 4 замера, три задачи с подсказкой, две записи, три показателя рядом. */
async function mockGoalCard(page: Page): Promise<void> {
  const [turn, hire, idle] = MOCKUP_CARDS as readonly [MockupCard, MockupCard, MockupCard];
  const near = (from: MockupCard, id: string, title: string) => ({
    ...from.indicators.find((item) => item.id === id)!,
    title,
  });
  const card = {
    ...hire,
    risk: { ...hire.risk, explanation: 'До срока 7 недель, вакансии не закрыты.' },
    indicators: [
      // Без «старта»: в макете замеров четыре.
      { ...hire.indicators[0]!, baselineValue: null },
      near(hire, 'i-time', 'Срок найма: до оффера и до выхода'),
      near(idle, 'i-fast', 'Доля срочных простоев'),
      near(turn, 'i-safe', 'Закрытые замечания охраны труда'),
    ],
  };
  const measured = [
    ['2027-02-14', '1 финал перенесён на 18 февраля'],
    ['2027-02-07', '2 финала'],
    ['2027-01-26', '12 откликов, 3 интервью'],
    ['2027-01-12', 'открыты 2 вакансии'],
  ].map(([date, note]) => ({
    ...hire.indicators[0]!.latestMeasurement!,
    id: `m-${date}`,
    measuredAt: date!,
    note: note!,
  }));
  const tasks = [
    ['t1', 'Финальное интервью, решение за 2 дня', '2027-02-20'],
    ['t2', 'Созвон с отделом найма о воронке', '2027-02-17'],
    ['t3', 'Попросить отдел найма о второй площадке', '2027-02-25'],
  ].map(([id, title, dueDate]) => ({
    id: id!,
    title: title!,
    description: '',
    stage: 'days_31_60',
    category: 'delivery',
    dueDate: dueDate!,
    completed: false,
    source: 'candidate',
  }));
  const data = (value: unknown) => ({ json: { data: value } });
  await page.route('**/api/v1/candidate/career-diary/goal-cards', (route) =>
    route.fulfill(data({ items: [card], archived: [] })),
  );
  await page.route('**/api/v1/candidate/career-diary/goal-cards/*/task-suggestion', (route) =>
    route.fulfill(
      data({
        id: 's1',
        text: 'Описание второй вакансии в повестку 18 февраля',
        dueDate: '2027-02-18',
      }),
    ),
  );
  await page.route('**/api/v1/candidate/career-diary/goals/*/measurements**', (route) =>
    route.fulfill(data({ items: measured, nextCursor: null })),
  );
  await page.route(/\/api\/v1\/candidate\/career-diary\/entries(\?.*)?$/u, (route) =>
    route.fulfill(
      data({
        items: [
          MOCKUP_ENTRIES.find((item) => item.id === 'e3'),
          {
            ...MOCKUP_ENTRIES[2]!,
            id: 'e-note',
            date: '2027-01-26',
            weekStart: '2027-01-25',
            kind: 'note',
            text: 'Отдел найма: 12 откликов, 3 интервью за две недели.',
          },
        ],
        nextCursor: null,
        summaries: [],
      }),
    ),
  );
  await page.route(/\/api\/v1\/candidate\/career-diary\/?$/u, (route) =>
    route.fulfill(data({ primaryWorkplace: { id: 'w-mockup' }, summary: {} })),
  );
  await page.route('**/api/v1/candidate/career-diary/workplaces/w-mockup', (route) =>
    route.fulfill(
      data({
        id: 'w-mockup',
        company: 'Терминал',
        title: 'Директор',
        startDate: '2027-01-11',
        planning: { adaptationPlan: { id: 'p1', workplaceId: 'w-mockup', tasks } },
      }),
    ),
  );
  await page.route('**/api/v1/candidate/career-diary/workplaces/w-mockup/adaptation', (route) =>
    route.fulfill(
      data({
        workplaceId: 'w-mockup',
        startDate: '2027-01-11',
        stages: [
          {
            stage: 'days_31_60',
            tasks: tasks.map((item) => ({ ...item, step: null, group: null, goalId: 'g-hire' })),
          },
        ],
      }),
    ),
  );
}

export const DIARY_PARITY_STATES: readonly ParityState[] = [
  {
    id: 'diary#zapisi',
    root: 'main',
    open: (p) => openNode(p, '/app/diary', 'd00'),
  },
  {
    id: 'diary#itog-nedeli',
    root: 'main',
    open: (p) => openNode(p, '/app/diary/week?week=2027-02-08', 'd00d', false, true),
  },
  {
    id: 'diary-goals#celi',
    root: 'main',
    open: (p) => openNode(p, '/app/diary/goals', 'd02', false, false, mockGoalsScreen),
  },
  {
    id: 'diary-goals#kartochka',
    root: 'main',
    open: (p) => openNode(p, '/app/diary/goals/g-hire', 'd02a', false, false, mockGoalCard),
  },
  {
    id: 'diary-plan#plan',
    root: 'main',
    open: (p) => openNode(p, '/app/diary/adaptation', 'd01', true),
  },
];
