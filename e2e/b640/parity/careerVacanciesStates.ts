// Сверка: vacancies-companies, career-conditions и career-skills (макет v2). Фикстуры берутся из e2e этого экрана.
// Не заведены: сводные листы «#sostoyaniya» и «#hochu-sostoyaniya» (в сборке это не экраны, а состояния внутри).
import type { Page } from '@playwright/test';
import { mockSignedInCabinet } from '../../fixtures/mockSignedInCabinet';
import { openCareer } from '../careerFixture';
import { openSkillCheck } from '../skillCheckFixture';
import { PMO_ROLE, pmoEvaluation, pmoRun } from './careerSkillsRun';
import type { ParityState } from './states';

const SETTLE_MS = 800;
const AT = '2026-11-27T09:00:00.000Z';

async function settle(page: Page, selector: string): Promise<void> {
  await page.locator(selector).first().waitFor({ state: 'visible', timeout: 20_000 });
  await page.waitForTimeout(SETTLE_MS);
}

// ---------- vacancies-companies ----------

export const company = (
  name: string,
  industry: string,
  vacancyCount: number,
  contactsCount: number,
  extra = {},
) => ({
  key: Buffer.from(name).toString('hex').slice(0, 24).padEnd(24, '0'),
  name,
  location: 'Москва',
  industry,
  vacancyCount,
  contactsCount,
  contactsImportedAt: AT,
  want: false,
  nextStep: null,
  hasRecruiter: false,
  recruiterSearchStatus: 'idle',
  sources: [],
  vacancies: [],
  recruiters: [],
  relocation: null,
  ...extra,
});

export const COMPANIES = [
  company('Гранд Ритейл', 'Розничная сеть', 4, 0),
  company('Ладога Логистик', 'Склады и доставка', 3, 2),
  company('Северный Терминал', 'Порт и терминалы', 2, 1),
  company('Альфа Девелопмент', 'Строительство', 2, 0),
  company('Сфера Софт', 'Учётные системы', 1, 3),
];

export const WANTS = [
  company('Карго Тех', 'Логистика', 1, 2, { want: true, wantStage: 'want', hasNewVacancies: true }),
  company('Волна Маркет', 'Маркетплейсы', 2, 0, {
    want: true,
    wantStage: 'want',
    hasNewVacancies: true,
  }),
  company('Балтик Порт', 'Порты', 0, 1, {
    want: true,
    wantStage: 'waiting',
    nextStep: { text: 'написать знакомому', dueAt: null },
  }),
  company('Тракт Девелопмент', 'Строительство', 0, 0, { want: true, wantStage: 'path' }),
];

export async function mockCompanies(page: Page, wants: readonly unknown[]): Promise<void> {
  await mockSignedInCabinet(page, { cabinetB640: true });
  await page.route('**/api/v1/candidate/b640/companies?*', (route) => {
    const query = new URL(route.request().url()).searchParams;
    return route.fulfill({
      json: {
        data: {
          items: COMPANIES,
          total: 132,
          offset: 0,
          limit: 20,
          sort: query.get('sort') ?? 'default',
          filter: query.get('filter') ?? 'all',
          filterCounts: {
            all: 132,
            want: wants.length,
            contacts: 3,
            recruiter: 18,
            relocation: 16,
          },
          linkedin: { status: 'connected', importedAt: AT, contactsImported: true },
          searchConsentGranted: false,
          relocation: false,
          city: query.get('city'),
          cities: [
            { name: 'Москва', count: 96 },
            { name: 'Санкт-Петербург', count: 21 },
          ],
        },
      },
    });
  });
  const counts = wants.length
    ? { all: 4, new: 2, want: 2, path: 1, waiting: 1 }
    : { all: 0, new: 0, want: 0, path: 0, waiting: 0 };
  await page.route('**/api/v1/candidate/companies/wants?*', (route) =>
    route.fulfill({
      json: {
        data: { items: wants, total: wants.length, offset: 0, limit: 20, counts, industries: [] },
      },
    }),
  );
}

async function mockLetterDraft(page: Page): Promise<void> {
  await page.route(/\/api\/v1\/candidate\/applications(\?.*)?$/u, (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    return route.fulfill({
      json: {
        data: [
          {
            id: 'draft-fixture',
            candidateId: 'candidate-fixture',
            clusterId: 'draft-cluster',
            stage: 'saved',
            starred: false,
            archivePreviousStage: null,
            materials: {},
            version: 1,
            vacancy: { title: 'Отклик', company: 'Карго Тех', url: '', source: 'fixture' },
            stageChangedAt: AT,
            createdAt: AT,
            updatedAt: AT,
          },
        ],
      },
    });
  });
}

async function openCompanies(
  page: Page,
  wants: readonly unknown[],
  tab: 'all' | 'wants',
): Promise<void> {
  await mockCompanies(page, wants);
  if (tab === 'wants') {
    // g23: дата в пояснении к заголовку и черновик письма по первой компании.
    await page.clock.setFixedTime(new Date('2026-12-22T09:00:00.000Z'));
    await mockLetterDraft(page);
  }
  await page.goto('/app/vacancies/companies', { waitUntil: 'domcontentloaded' });
  if (tab === 'all') {
    await settle(page, '.cow-row');
    return;
  }
  await page.getByRole('link', { name: /Хочу в компанию/u }).click();
  await settle(page, wants.length ? '.cw-row' : 'main h2');
}

// ---------- career-conditions ----------

const PLACE_COUNTS = {
  relocationHelp: 16,
  remote: 64,
  remoteFrom: { ru: 52, any: 12 },
  places: [
    { location: 'Москва', region: 'ru', count: 208 },
    { location: 'Санкт-Петербург', region: 'ru', count: 22 },
    { location: 'Казань', region: 'ru', count: 9 },
    { location: 'Белград, Сербия', count: 9 },
    { location: 'Дубай, ОАЭ', count: 7 },
    { location: 'Ереван, Армения', count: 6 },
    { location: 'Берлин, Германия', count: 5 },
    { location: 'Амстердам, Нидерланды', count: 4 },
  ],
};

const CONDITIONS_PROFILE = {
  relocationHelpOnly: true,
  citizenship: ['РФ'],
  searchLocations: ['Москва', 'Удалённо из РФ', 'Сербия'],
  languages: [],
  workFormats: ['home_market', 'remote_home'],
  salaryFloor: 250_000,
  salaryCurrency: 'RUB',
  hasFamily: false,
};

export async function openConditions(page: Page): Promise<void> {
  await openCareer(page, '/app/career?view=conditions');
  await page.route(
    (url) => url.pathname.endsWith('/candidate/condition-place-counts'),
    (route) => route.fulfill({ json: { data: PLACE_COUNTS } }),
  );
  await page.route(
    (url) => url.pathname.endsWith('/candidate/decision-profile'),
    (route) => route.fulfill({ json: { data: CONDITIONS_PROFILE } }),
  );
  await page.reload();
  await page.getByRole('heading', { name: 'Условия поиска' }).first().waitFor({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Казань 9' }).waitFor({ timeout: 20_000 });
  await page.waitForTimeout(SETTLE_MS);
}

// ---------- career-skills ----------

const SKILLS_PATH = '/app/career/skills';
const node = (page: Page, code: string) =>
  page.locator(`[data-b640-node="${code}"]:not([data-b640-state]), [data-b640-state="${code}"]`);
const submitName = (): string => 'Проверить ответ';

const ANSWER =
  'Сначала соберу руководителей филиалов и найду, где застряли. Руководству в тот же день назову новый срок и что сдвигаем из плана.';

async function answerQuestion(page: Page): Promise<void> {
  await node(page, 'c04').getByLabel('Ваш ответ').waitFor({ timeout: 20_000 });
  await node(page, 'c04').getByLabel('Ваш ответ').fill(ANSWER);
  await node(page, 'c04').getByRole('button', { name: submitName() }).click();
  await node(page, 'c04b').getByRole('heading').first().waitFor({ timeout: 20_000 });
}

/** Блок «Не согласны с оценкой?» открыт на «Исправить» с замечанием, как в макете. */
async function openDispute(page: Page): Promise<void> {
  const screen = node(page, 'c04b');
  await screen.getByText('Не согласны с оценкой?').click();
  await screen.getByRole('button', { name: 'Исправить' }).click();
  await screen
    .getByLabel('Что оценка упустила')
    .fill('Про повтор: ввёл еженедельную сверку сроков с филиалами');
}

/** Результат ответа как в макете: засчитано 2 пункта из 3 (мок по умолчанию засчитывает все три). */
async function partialAnswer(page: Page): Promise<void> {
  await page.route('**/role-skill-assessments/*/cases/*/answer', (route) => {
    const run = pmoRun();
    const cases = run.cases.map((record, index) =>
      index === 1
        ? {
            ...record,
            status: 'answered' as const,
            answer: 'ответ',
            evaluation: pmoEvaluation('ответ', ['confirmed', 'confirmed', 'partial']),
            profileFacts: {
              status: 'pending' as const,
              memoryIds: [],
              items: [
                {
                  id: '8f6d1c52-1111-4111-8111-000000000001',
                  domain: 'outcome' as const,
                  statement:
                    'Возвращал отстающий проект в срок: собрал руководителей филиалов, назвал руководству новый срок',
                  sourceExcerpt: 'ответ',
                },
                {
                  id: '8f6d1c52-1111-4111-8111-000000000002',
                  domain: 'responsibility' as const,
                  statement: 'Ввёл еженедельную сверку сроков с филиалами',
                  sourceExcerpt: 'ответ',
                },
              ],
            },
            decision: 'pending' as const,
          }
        : record,
    );
    return route.fulfill({
      json: {
        data: {
          state: 'run',
          run: { ...run, revision: run.revision + 1, cases, currentCaseIndex: 2 },
        },
      },
    });
  });
}

export const CAREER_VAC_PARITY_STATES: readonly ParityState[] = [
  { id: 'vacancies-companies#kompanii', root: 'main', open: (p) => openCompanies(p, WANTS, 'all') },
  { id: 'vacancies-companies#hochu', root: 'main', open: (p) => openCompanies(p, WANTS, 'wants') },
  {
    id: 'vacancies-companies#hochu-pusto',
    root: 'main',
    open: (p) => openCompanies(p, [], 'wants'),
  },
  { id: 'career-conditions#usloviya', root: 'main', open: openConditions },
  {
    id: 'career-skills#vopros',
    root: 'main',
    open: async (p) => {
      await openSkillCheck(p, SKILLS_PATH, { ready: true, run: pmoRun(), searchRoles: [PMO_ROLE] });
      await node(p, 'c04').getByLabel('Ваш ответ').fill(ANSWER);
      await p.waitForTimeout(SETTLE_MS);
    },
  },
  {
    id: 'career-skills#rezultat',
    root: 'main',
    open: async (p) => {
      await openSkillCheck(p, SKILLS_PATH, { ready: true, run: pmoRun(), searchRoles: [PMO_ROLE] });
      await partialAnswer(p);
      await answerQuestion(p);
      await openDispute(p);
      await p.waitForTimeout(SETTLE_MS);
    },
  },
  {
    id: 'career-skills#itog',
    root: 'main',
    open: async (p) => {
      await openSkillCheck(p, SKILLS_PATH, { run: pmoRun(true), searchRoles: [PMO_ROLE] });
      await node(p, 'c04b')
        .getByRole('button', { name: 'Завершить и посмотреть итог' })
        .click({ timeout: 20_000 });
      await p.getByRole('heading', { name: /Навыки роли/u }).waitFor({ timeout: 20_000 });
      await p.waitForTimeout(SETTLE_MS);
    },
  },
];
