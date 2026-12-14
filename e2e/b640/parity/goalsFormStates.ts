// Сверка «Целей»: «Новая цель», «Целей нет», «Загрузить KPI», «Проверьте KPI» (макет g28b–g28l).
import type { Page } from '@playwright/test';
import { mockSignedInCabinet } from '../../fixtures/mockSignedInCabinet';
import { mockDiary } from '../diaryFixture';
import { DIARY_MOCKUP_NOW } from '../diaryMockupData';
import type { ParityState } from './states';

const SETTLE_MS = 1000;
const ROLE = 'операционный директор';
const DIARY_API = '**/api/v1/candidate/career-diary';

/** Текст KPI из макета g28k: поле «Текст» заполнено. */
const KPI_TEXT =
  'Оборот контейнера: не больше 30 часов к концу февраля. 2 вакансии закрыть до 31.03. ' +
  'Простои техники: не больше 2 в месяц к концу квартала. Год: 95 % погрузок по графику.';

const EXAMPLES = [
  { title: 'Выполнить план квартала', measure: '% от плана' },
  { title: 'Закрыть вакансии в команду', measure: 'закрыто по плану найма' },
  { title: 'Сократить срок ключевого процесса', measure: 'дней от начала до результата' },
];

const kpiRow = (id: string, title: string, target: string, horizon: string, weight: number) => ({
  id,
  title,
  target,
  targetValue: null,
  unit: '',
  dueDate: null,
  horizon,
  weight,
  setBy: 'manager',
  quote: '',
});

/** Четыре показателя макета g28l. */
const KPI_DRAFT = {
  id: 'kpi-1',
  sourceKind: 'text',
  sourceName: null,
  createdAt: '2027-02-14T09:00:00.000Z',
  rows: [
    kpiRow('r1', 'Оборот контейнера', '30 часов', 'quarter', 30),
    kpiRow('r2', 'Закрыто вакансий', '2 шт.', 'quarter', 30),
    kpiRow('r3', 'Простои техники', '2 в месяц', 'quarter', 20),
    kpiRow('r4', 'Погрузки по графику', '95 %', 'year', 20),
  ],
  weightSum: 100,
  acceptedGoalIds: [],
  sourceStored: true,
};

async function mockNoGoals(page: Page): Promise<void> {
  const data = (value: unknown) => ({ json: { data: value } });
  await page.route(`${DIARY_API}/goal-cards`, (route) =>
    route.fulfill(data({ items: [], archived: [] })),
  );
  await page.route(/\/api\/v1\/candidate\/career-diary\/?$/u, (route) =>
    route.fulfill(data({ primaryWorkplace: { id: 'w-mockup', title: ROLE }, summary: {} })),
  );
  await page.route(`${DIARY_API}/goal-examples`, (route) =>
    route.fulfill(data({ items: EXAMPLES })),
  );
  await page.route(`${DIARY_API}/role-title-ru**`, (route) =>
    route.fulfill(data({ titleRu: ROLE })),
  );
}

async function open(
  page: Page,
  path: string,
  node: string,
  prepare?: (page: Page) => Promise<void>,
): Promise<void> {
  await mockSignedInCabinet(page, { cabinetB640: true });
  await mockDiary(page, { mockup: true });
  if (prepare) await prepare(page);
  await page.clock.setFixedTime(DIARY_MOCKUP_NOW);
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await page
    .locator(`.b640 [data-b640-node="${node}"]`)
    .first()
    .waitFor({ state: 'visible', timeout: 20_000 });
  await page.waitForTimeout(SETTLE_MS);
}

/** g28b: введён первый показатель, в записях нашлось значение — «Подставить 36 в «Сейчас»?». */
async function openNewGoal(page: Page): Promise<void> {
  await open(page, '/app/diary/goals/new', 'd02b', (p) =>
    p.route(`${DIARY_API}/goal-baseline`, (route) =>
      route.fulfill({
        json: {
          data: {
            value: 36,
            quote: 'Оборот контейнера 36 часов: впервые ниже 38',
            entryDate: '2027-02-05',
          },
        },
      }),
    ),
  );
  // Макет g28b: «Кто поставил» — руководитель.
  await page.getByRole('radio', { name: 'Руководитель' }).check({ force: true });
  const indicator = page.getByLabel('Показатель', { exact: true }).first();
  await indicator.fill('Оборот контейнера, часов');
  await indicator.blur();
  await page.waitForTimeout(SETTLE_MS);
}

async function openUpload(page: Page): Promise<void> {
  await open(page, '/app/diary/goals/import', 'd02k');
  await page.locator('#kd-text').fill(KPI_TEXT);
  await page.locator('#kd-text').blur();
}

async function openReview(page: Page): Promise<void> {
  await open(page, '/app/diary/goals/import/review?import=kpi-1', 'd02l', (p) =>
    p.route(`${DIARY_API}/kpi-imports/kpi-1`, (route) =>
      route.fulfill({ json: { data: KPI_DRAFT } }),
    ),
  );
}

export const GOALS_FORM_PARITY_STATES: readonly ParityState[] = [
  { id: 'diary-goals#novaya', root: 'main', open: openNewGoal },
  {
    id: 'diary-goals#net',
    root: 'main',
    open: (p) => open(p, '/app/diary/goals', 'd02', mockNoGoals),
  },
  { id: 'diary-goals#zagruzka', root: 'main', open: openUpload },
  { id: 'diary-goals#proverka', root: 'main', open: openReview },
];
