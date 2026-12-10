// Сверка «Карьеры» с макетом career.html: данные — как в макете (Норд Строй, проектный офис, 220–300 тыс. ₽).
import type { Page } from '@playwright/test';
import { openCareer, type CareerOptions } from '../careerFixture';

export interface CareerV2State {
  readonly id: string;
  readonly root: string;
  readonly open: (page: Page) => Promise<void>;
}

const SETTLE_MS = 1000;

async function settle(page: Page, ready: string): Promise<void> {
  await page.locator(ready).first().waitFor({ state: 'visible', timeout: 20_000 });
  await page.waitForTimeout(SETTLE_MS);
}

interface RoleSeed {
  readonly id: string;
  readonly title: string;
  readonly min: number;
  readonly max: number;
  readonly matched?: readonly string[];
  readonly missing?: readonly string[];
}

function role(seed: RoleSeed) {
  const repeated = [...(seed.matched ?? []), ...(seed.missing ?? [])];
  return {
    id: seed.id,
    title: seed.title,
    origin: 'model',
    reason: null,
    evidenceRefs: [],
    family: null,
    confirmation: {
      state: 'observed',
      sampleSize: 40,
      observedFrom: '2026-11-10',
      observedTo: '2026-12-10T09:00:00.000Z',
      sources: [{ source: 'hh', count: 40 }],
      repeatedRequirements: repeated,
      matchedRequirementNames: seed.matched ?? [],
      wage: { min: seed.min * 1000, max: seed.max * 1000, sampleSize: 40 },
    },
  };
}

const PMO = 'Руководитель проектного офиса';
const COO = 'Операционный директор';

const TABLE_ROLES = [
  role({ id: 'r1', title: PMO, min: 220, max: 300 }),
  role({ id: 'r2', title: COO, min: 300, max: 450 }),
  role({ id: 'r3', title: 'Руководитель цепочки поставок', min: 200, max: 280 }),
  role({ id: 'r4', title: 'Руководитель отдела закупок', min: 180, max: 260 }),
  role({ id: 'r5', title: 'Директор по трансформации', min: 280, max: 380 }),
  role({ id: 'r6', title: 'Директор по логистике', min: 250, max: 340 }),
  role({ id: 'r7', title: 'Руководитель направления', min: 230, max: 310 }),
  role({ id: 'r8', title: 'Заместитель директора по развитию', min: 260, max: 360 }),
  role({ id: 'r9', title: 'Руководитель бизнес-единицы', min: 270, max: 370 }),
];

const PICK_ROLES = [
  role({
    id: 'r1',
    title: PMO,
    min: 220,
    max: 300,
    matched: ['8 лет руководите проектным офисом в «Норд Строй»'],
  }),
  role({
    id: 'r2',
    title: COO,
    min: 300,
    max: 450,
    matched: ['Запускали учётную систему в трёх филиалах'],
    missing: ['Управление бюджетом компании'],
  }),
  role({
    id: 'r3',
    title: 'Руководитель отдела закупок',
    min: 180,
    max: 260,
    matched: ['10 лет в закупках и логистике в «Сфера Ритейл»'],
    missing: ['Работа с поставщиками из-за рубежа'],
  }),
  role({ id: 'r4', title: 'Руководитель цепочки поставок', min: 200, max: 280 }),
  role({ id: 'r5', title: 'Директор по трансформации', min: 280, max: 400 }),
  role({ id: 'r6', title: 'Директор по логистике', min: 250, max: 340 }),
  role({ id: 'r7', title: 'Руководитель направления', min: 230, max: 310 }),
  role({ id: 'r8', title: 'Заместитель директора по развитию', min: 260, max: 360 }),
  role({ id: 'r9', title: 'Руководитель бизнес-единицы', min: 270, max: 370 }),
];

const PROFILE = {
  citizenship: ['РФ'],
  searchLocations: ['Москва', 'Удалённо из РФ'],
  languages: [],
  workFormats: ['hybrid'],
  salaryFloor: 250_000,
  salaryCurrency: 'RUB',
  hasFamily: false,
};

const withProfile = async (page: Page): Promise<void> => {
  await page.route('**/api/v1/candidate/decision-profile', (route) =>
    route.fulfill({ json: { data: PROFILE } }),
  );
};

async function career(page: Page, options: CareerOptions): Promise<void> {
  await openCareer(page, '/app/career', {
    override: withProfile,
    ...options,
  });
  await settle(page, '[data-b640-node]');
}

const PRODUCT = 'Продакт-менеджер';

const PATH_V2 = {
  state: 'ready',
  target: PRODUCT,
  forms: {
    toBecome: 'продакт-менеджеры',
    genitive: 'продакт-менеджера',
    instrumental: 'продактом',
  },
  sampleSize: 118,
  observedAt: '2026-12-10T09:00:00.000Z',
  requirements: [
    { name: 'Управление командой', vacancies: 90, inProfile: true },
    { name: 'Бюджет', vacancies: 60, inProfile: true },
    { name: 'Работа с заказчиком', vacancies: 70, inProfile: true },
    { name: 'Roadmap', vacancies: 64, inProfile: true },
    { name: 'Исследования пользователей', vacancies: 82, inProfile: false },
    { name: 'Метрики продукта', vacancies: 74, inProfile: false },
  ],
  wage: {
    state: 'ready',
    min: 250_000,
    max: 350_000,
    sampleSize: 118,
    observedAt: '2026-12-10T09:00:00.000Z',
  },
  responses: { sent: 2, invited: 0 },
  lowerIncome: 'depends',
};

const BRIDGE = role({
  id: 'b1',
  title: 'Руководитель проектов в продуктовой компании',
  min: 220,
  max: 280,
  matched: ['Исследования пользователей', 'Метрики продукта'],
});

const GROWTH_V2 = {
  state: 'ready',
  company: 'Норд Строй',
  title: COO,
  goal: { kind: 'promotion', chosenAt: '2026-12-01T09:00:00.000Z' },
  steps: [
    {
      title: 'Отчётность проектов для совета директоров',
      sub: 'Запись в «Дневнике» 20 ноября',
      state: 'done',
      source: 'дневник',
    },
    {
      title: 'Взять бюджет склада под своё управление',
      sub: 'В плане на 90 дней, до 15 января',
      state: 'now',
      source: 'план',
    },
    {
      title: 'Разговор о повышении с руководителем',
      sub: 'После проверки 30-го дня',
      state: 'next',
      source: 'план 30',
    },
    {
      title: 'Опыт с P&L подразделения',
      sub: 'Есть в 64 из 120 вакансий операционного директора',
      state: 'next',
      source: 'вакансии',
      skillRole: COO,
    },
  ],
  entriesTotal: 14,
  arguments: [
    {
      id: 'e1',
      text: 'Сдали 3 склада на месяц раньше срока',
      date: '2026-09-12',
      weekStart: '2026-09-07',
      source: '12 сентября',
    },
    {
      id: 'e2',
      text: 'Сократили закупочный цикл с 21 до 14 дней',
      date: '2026-06-03',
      weekStart: '2026-06-01',
      source: '3 июня',
    },
  ],
  wage: {
    state: 'ready',
    min: 300_000,
    max: 450_000,
    sampleSize: 120,
    observedAt: '2026-12-10T09:00:00.000Z',
  },
};

export const CAREER_V2_STATES: readonly CareerV2State[] = [
  {
    id: 'career#rol-vybrana',
    root: 'main',
    open: (page) =>
      career(page, {
        status: 'job_search',
        searchRoles: [PMO, COO],
        hypotheses: TABLE_ROLES,
      }),
  },
  {
    id: 'career#rol-ne-vybrana',
    root: 'main',
    open: (page) =>
      career(page, {
        status: 'choosing_role',
        searchRoles: [PMO, COO],
        hypotheses: PICK_ROLES,
      }),
  },
  {
    id: 'career#pusto',
    root: 'main',
    open: (page) => career(page, { status: 'job_search', searchRoles: [], hypotheses: [] }),
  },
  {
    id: 'career#smena',
    root: 'main',
    open: (page) =>
      career(page, {
        status: 'changing_profession',
        professionPath: PATH_V2,
        income: 240_000,
        hypotheses: [BRIDGE],
        searchRoles: [PMO],
      }),
  },
  {
    id: 'career#rost',
    root: 'main',
    open: (page) => career(page, { status: 'working', growth: GROWTH_V2, income: 240_000 }),
  },
];
