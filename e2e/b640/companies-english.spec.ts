import { expect, test, type Page } from '../fixtures/test';
import { mockSignedInCabinet } from '../fixtures/mockSignedInCabinet';
import { expectEnglish, speakEnglish } from './englishCabinet';

const SHOTS = process.env.B640_SHOTS;
/** Тот же проход по-русски — вторая половина пары снимков. */
const RUSSIAN = process.env.B640_SHOTS_LANG === 'ru';
const LIST_PATH = '/app/vacancies/companies';
const KEY = 'a1b2c3d4e5f6a1b2c3d4e5f6';
const AT = '2026-11-10T09:00:00.000Z';

const NAMES = [
  ['Гринкод', 'Москва', 1, 1, true],
  ['Лента Финанс', 'Москва', 2, 0, true],
  ['Арка Холдинг', 'Москва', 2, 1, false],
  ['Ладога Банк', 'Москва', 1, 2, false],
  ['Маркет Софт', 'Москва', 1, 1, false],
  ['Сфера Пэй', 'Санкт-Петербург', 1, 0, false],
] as const;

const company = (
  [name, location, vacancyCount, contactsCount, want]: (typeof NAMES)[number],
  index: number,
) => ({
  key: index === 3 ? KEY : `${String(index).padStart(2, '0')}${'f'.repeat(22)}`,
  name,
  location,
  industry: 'Банки',
  vacancyCount,
  contactsCount,
  contactsImportedAt: AT,
  want,
  nextStep: null,
  hasRecruiter: index === 3,
  recruiterSearchStatus: 'idle',
  sources: [{ name: 'hh.ru', observedAt: AT }],
  vacancies: [],
  recruiters: [],
  relocation: index % 3 === 0 ? { sourceLabel: 'hh.ru', readAt: '2026-11-10' } : null,
});

const vacancy = (
  id: string,
  title: string,
  salary: readonly [number, number],
  percent?: number,
) => ({
  cluster: {
    id,
    canonicalTitle: title,
    canonicalCompany: 'Ладога Банк',
    canonicalLocation: 'Москва',
    isRemote: false,
    workFormat: 'hybrid',
    salary: { from: salary[0], to: salary[1], currency: 'RUR' },
    skills: [],
    descriptionSummary: '',
    primaryUrl: '',
    sources: [],
    firstObservedAt: AT,
    lastSeenAt: AT,
    status: 'active',
    vacanciesCount: 1,
  },
  explanation: {
    clusterId: id,
    roleMatch: 'target',
    matchingPoints: [],
    missingPoints: [],
    summary: '',
    calculatedAt: '',
    ...(percent
      ? {
          fitView: {
            state: 'ready',
            result: {
              status: 'assessed',
              dataState: 'known',
              coveragePercent: percent,
              coverage: { total: 5 },
            },
          },
        }
      : {}),
  },
});

const person = (id: string, circle: 1 | 2 | 3, fields: Record<string, unknown>) => ({
  id,
  circle,
  name: null,
  roleTitle: null,
  evidence: null,
  vacancyId: 'cluster-0',
  platformMember: false,
  message: null,
  ...fields,
});

const PEOPLE = [
  person('p1', 1, {
    name: 'Роман Ефимов',
    roleTitle: 'руководитель группы платежей',
    evidence: 'общее место работы в вашем резюме: «Сфера Платежи», 2018–2021',
    nextStep: 'write_known_contact',
    message: { kind: 'known_contact', target: { contactId: 'c-roman' } },
  }),
  person('p2', 2, {
    name: 'Наталья Седова',
    roleTitle: 'директор по разработке',
    evidence: 'Знакома с вашим контактом Роман Ефимов · импорт контактов LinkedIn, 10.11',
    nextStep: 'ask_for_introduction',
  }),
  person('p3', 2, {
    roleTitle: 'Руководитель платформы',
    evidence: 'Знаком с участником openqareer — тот согласен представлять кандидатов',
    nextStep: 'ask_for_introduction',
    platformMember: true,
  }),
  person('p4', 3, {
    name: 'Алина Громова',
    roleTitle: 'технический рекрутер',
    evidence: 'рекрутер вакансии на hh.ru, 11.11',
    nextStep: 'cold_application',
  }),
];

interface Mock {
  readonly empty?: boolean;
  readonly people?: boolean;
  readonly vacancies?: boolean;
}

const COMPANIES = NAMES.map(company);

async function mockCompanies(page: Page, options: Mock = {}): Promise<void> {
  const { empty = false, people = true, vacancies = true } = options;
  await mockSignedInCabinet(page, { cabinetB640: true });
  await page.route('**/api/v1/candidate/b640/companies?*', (route) => {
    const items = empty ? [] : COMPANIES;
    return route.fulfill({
      json: {
        data: {
          items,
          total: empty ? 0 : 132,
          offset: 0,
          limit: 20,
          sort: 'default',
          filter: 'all',
          filterCounts: empty
            ? { all: 0, want: 0, contacts: null, recruiter: 0, relocation: 0 }
            : { all: 132, want: 2, contacts: 5, recruiter: 4, relocation: 9 },
          linkedin: { status: 'connected', importedAt: AT, contactsImported: true },
          searchConsentGranted: false,
          relocation: false,
          city: null,
          cities: [
            { name: 'Москва', count: 8 },
            { name: 'Санкт-Петербург', count: 2 },
          ],
        },
      },
    });
  });
  await page.route(`**/api/v1/candidate/b640/companies/${KEY}/people?*`, (route) =>
    route.fulfill({
      json: {
        data: {
          items: people ? PEOPLE : [],
          total: people ? 4 : 0,
          offset: 0,
          nextOffset: null,
        },
      },
    }),
  );
  await page.route(`**/api/v1/candidate/b640/companies/${KEY}?*`, (route) =>
    route.fulfill({
      json: {
        data: {
          company: { ...COMPANIES[3]!, want: false },
          site: null,
          roleVacancies: vacancies
            ? [vacancy('cluster-0', 'Руководитель разработки', [480000, 580000], 86)]
            : [],
          roleTotal: vacancies ? 1 : 0,
          roleNextOffset: null,
          otherVacancies: [
            vacancy('cluster-8', 'Руководитель группы QA', [320000, 380000]),
            vacancy('cluster-9', 'Аналитик данных', [220000, 280000]),
          ],
          otherTotal: 2,
          applications: {},
        },
      },
    }),
  );
}

type Opener = (page: Page) => Promise<unknown>;

const list =
  (options: Mock = {}): Opener =>
  async (page) => {
    await mockCompanies(page, options);
    await page.goto(LIST_PATH, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-b640-node="v10"]')).toBeVisible({ timeout: 20_000 });
  };

const card =
  (options: Mock = {}, section?: string): Opener =>
  async (page) => {
    await mockCompanies(page, options);
    await page.goto(`${LIST_PATH}/${KEY}`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-b640-node="v10b"]')).toBeVisible({ timeout: 20_000 });
    if (section) await page.locator(section).scrollIntoViewIfNeeded();
  };

/** Окно фильтров: кнопка «Фильтры» (Filters / Filter) открывает его поверх списка. */
const filters: Opener = async (page) => {
  await list()(page);
  await page
    .getByRole('button', { name: /^(Filters|Filter|Filtros|Filtres)(?![a-z])/u })
    .filter({ visible: true })
    .first()
    .click();
  await expect(page.getByRole('dialog').filter({ visible: true }).first()).toBeVisible();
};

const STATES: readonly (readonly [string, Opener])[] = [
  ['companies', list()],
  ['companies-empty', list({ empty: true })],
  ['companies-filters', filters],
  ['company', card()],
  ['company-people', card({}, '#co-ppl')],
  ['company-no-people', card({ people: false }, '#co-ppl')],
  ['company-vacancies', card({}, '#co-vac')],
  ['company-no-vacancies', card({ vacancies: false }, '#co-vac')],
];

async function settled(page: Page): Promise<void> {
  await expect(page.locator('[data-b640-node]').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('[aria-busy="true"]').filter({ visible: true })).toHaveCount(0);
}

test.describe('B845: «Компании» на английском', () => {
  test.beforeEach(async ({ page }) => {
    if (!RUSSIAN) await speakEnglish(page);
  });

  for (const [name, open] of STATES) {
    test(`${name}: без русского текста, обрезки и прокрутки вбок`, async ({ page }, testInfo) => {
      await open(page);
      await settled(page);
      if (SHOTS) {
        await page.screenshot({
          path: `${SHOTS}/${name}-${RUSSIAN ? 'ru' : 'en'}-${testInfo.project.name}.png`,
          fullPage: true,
        });
      }
      if (!RUSSIAN) await expectEnglish(page, '[data-testid="cabinet-b640"]');
    });
  }
});
