// Витрины «состояния» списка компаний и «Хочу в компанию» (g18z, g23z): по фикстуре на состояние,
// карточки макета — в parts.json.
import type { Page, Route } from '@playwright/test';
import { COMPANIES, company, mockCompanies, WANTS } from './careerVacanciesStates';
import { CARD, COMPANY_KEY, mockCompanyCard } from './companyParityFixture';
import type { ParityState } from './states';

type Reply = (route: Route) => Promise<unknown> | void;

const LIST = '**/api/v1/candidate/b640/companies?*';
const WANT_PAGE = '**/api/v1/candidate/companies/wants?*';
const ADD = '**/api/v1/candidate/company-wants';
const MARK = '**/api/v1/candidate/companies/*/want';
const AT = '2026-12-22T09:00:00.000Z';

const failWith =
  (message: string): Reply =>
  (route) =>
    route.fulfill({
      status: 500,
      json: { error: { code: 'internal', message, retryable: false } },
    });
const fail: Reply = failWith('x');
/** Ответ не приходит: на экране остаётся ожидание. */
const never: Reply = () => undefined;

const COUNTS = { all: 132, want: 4, contacts: 3, recruiter: 18, relocation: 16 };
const CITIES = [
  { name: 'Москва', count: 96 },
  { name: 'Санкт-Петербург', count: 21 },
  { name: 'Казань', count: 7 },
  { name: 'Дубай', count: 5 },
];

const listPage = (patch: Record<string, unknown>) => ({
  data: {
    items: COMPANIES,
    total: 132,
    offset: 0,
    limit: 20,
    sort: 'default',
    filter: 'all',
    filterCounts: COUNTS,
    linkedin: { status: 'connected', importedAt: AT, contactsImported: true },
    searchConsentGranted: false,
    relocation: false,
    city: null,
    cities: CITIES,
    ...patch,
  },
});

/** Список: ответ зависит от запроса. */
const list =
  (answer: (query: URLSearchParams) => Record<string, unknown>): Reply =>
  (route) =>
    route.fulfill({ json: listPage(answer(new URL(route.request().url()).searchParams)) });

const emptyList = list(() => ({ items: [], total: 0 }));

const wantPage = (items: readonly unknown[], total: number): Reply => {
  return (route) =>
    route.fulfill({
      json: {
        data: {
          items,
          total,
          offset: 0,
          limit: 20,
          counts: { all: 4, new: 2, want: 2, path: 1, waiting: 1 },
          industries: [],
        },
      },
    });
};

const pendingWants: Reply = (route) =>
  route.fulfill({
    json: {
      data: {
        items: [company('Балтик Порт', 'Порты', 0, 1, { want: true, wantStage: 'waiting' })],
        total: 1,
        offset: 0,
        limit: 20,
        counts: { all: 4, new: 0, want: 2, path: 1, waiting: 1 },
        industries: [],
        vacanciesPending: true,
      },
    },
  });

async function settle(page: Page, text: string): Promise<void> {
  await page.getByText(text).first().waitFor({ state: 'visible', timeout: 20_000 });
  await page.waitForTimeout(800);
}

async function openList(
  page: Page,
  routes: Record<string, Reply>,
  path = '/app/vacancies/companies',
): Promise<void> {
  await mockCompanies(page, WANTS);
  for (const [url, reply] of Object.entries(routes)) await page.route(url, reply);
  await page.goto(path, { waitUntil: 'domcontentloaded' });
}

async function openWants(page: Page, routes: Record<string, Reply>): Promise<void> {
  await openList(page, routes);
  await page.getByRole('link', { name: /Хочу в компанию/u }).click();
}

const listState = (name: string, open: (page: Page) => Promise<void>): ParityState => ({
  id: `vacancies-companies#sostoyaniya-${name}`,
  root: 'main',
  open,
});

const wantState = (name: string, open: (page: Page) => Promise<void>): ParityState => ({
  id: `vacancies-companies#hochu-sostoyaniya-${name}`,
  root: 'main',
  open,
});

const recruiterEmpty = list((query) =>
  query.get('filter') === 'recruiter' ? { items: [], total: 0, filter: 'recruiter' } : {},
);

async function filtersSheet(page: Page): Promise<void> {
  await openList(page, {
    [LIST]: list((query) => (query.get('relocation') ? { total: 12 } : {})),
  });
  await page.getByRole('button', { name: 'Фильтры' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('button', { name: /Помогают с переездом/u }).click();
  await sheet.getByRole('button', { name: /Москва/u }).click();
  await settle(page, 'Показать 12 компаний');
}

/** Отметка «Хочу» с карточки компании: тост или строка ошибки. `want` — отмечена ли компания. */
async function markOnCard(page: Page, reply: Reply, want: boolean): Promise<void> {
  await mockCompanyCard(page);
  await page.route(`**/api/v1/candidate/b640/companies/${COMPANY_KEY}?*`, (route) =>
    route.fulfill({ json: { data: { ...CARD, company: { ...CARD.company, want } } } }),
  );
  await page.route(MARK, reply);
  await page.goto(`/app/vacancies/companies/${COMPANY_KEY}`, { waitUntil: 'domcontentloaded' });
  await page
    .getByRole('button', { name: /^Хочу в компанию/u })
    .first()
    .click();
}

const ok: Reply = (route) => route.fulfill({ json: { data: { ok: true } } });

const toast = async (page: Page, want: boolean, text: string): Promise<void> => {
  await markOnCard(page, ok, want);
  await page.locator('.va-snack').filter({ hasText: text }).waitFor({ timeout: 20_000 });
  await page.waitForTimeout(800);
};

async function addCompany(page: Page, name: string, text: string): Promise<void> {
  await page.getByLabel('Добавить компанию').fill(name);
  await page.getByRole('button', { name: 'Добавить', exact: true }).click();
  await settle(page, text);
}

export const COMPANY_GALLERY_STATES: readonly ParityState[] = [
  listState('filtry', filtersSheet),
  {
    id: 'vacancies-companies#sostoyaniya-otmecheno',
    root: '.va-snack',
    open: (p) => toast(p, false, 'в списке'),
  },
  listState('otmetka-ne-sohranilas', async (p) => {
    await markOnCard(p, fail, false);
    await settle(p, 'Не удалось сохранить отметку');
  }),
  listState('dochityvanie', async (p) => {
    await openList(p, {
      [LIST]: (route) =>
        new URL(route.request().url()).searchParams.get('offset') === '5'
          ? fail(route)
          : list(() => ({}))(route),
    });
    await p.getByRole('button', { name: 'Показать ещё 20' }).click();
    await settle(p, 'Не удалось загрузить следующие');
  }),
  listState('zagruzka', async (p) => {
    await openList(p, { [LIST]: never });
    await settle(p, 'Загружаем компании');
  }),
  listState('ne-zagruzilis', async (p) => {
    await openList(p, { [LIST]: fail });
    await settle(p, 'Не удалось загрузить компании');
  }),
  listState('filtry-pusto', async (p) => {
    await openList(p, { [LIST]: recruiterEmpty });
    await p.getByRole('button', { name: /Рекрутер известен/u }).click();
    await settle(p, 'Таких компаний в подборке нет');
  }),
  listState('net-kompanij', async (p) => {
    await openList(p, { [LIST]: emptyList });
    await settle(p, 'В подборке пока нет компаний');
  }),
  listState('relokaciya-pusto', async (p) => {
    await openList(p, {
      [LIST]: list((query) =>
        query.get('relocation') ? { items: [], total: 0, relocation: true, city: 'Казань' } : {},
      ),
    });
    await p.getByRole('button', { name: 'Фильтры' }).click();
    const sheet = p.getByRole('dialog');
    await sheet.getByRole('button', { name: /Помогают с переездом/u }).click();
    await sheet.getByRole('button', { name: /Казань/u }).click();
    await sheet.getByRole('button', { name: /^Показать/u }).click();
    await settle(p, 'не нашли');
  }),

  wantState('net-s-takim-statusom', async (p) => {
    await openWants(p, {
      [WANT_PAGE]: (route) =>
        new URL(route.request().url()).searchParams.get('stage') === 'path'
          ? wantPage([], 0)(route)
          : wantPage(WANTS, WANTS.length)(route),
    });
    await p.getByRole('button', { name: /^Ищу связи/u }).click();
    await settle(p, 'С таким статусом компаний нет');
  }),
  wantState('schitayutsya', async (p) => {
    await openWants(p, { [WANT_PAGE]: pendingWants });
    await settle(p, 'Балтик Порт');
  }),
  wantState('ne-vse', async (p) => {
    await openWants(p, { [WANT_PAGE]: wantPage(WANTS, 12) });
    await settle(p, 'Показать ещё 8');
  }),
  wantState('ne-zagruzilos-eshche', async (p) => {
    await openWants(p, {
      [WANT_PAGE]: (route) =>
        new URL(route.request().url()).searchParams.get('offset') === '4'
          ? fail(route)
          : wantPage(WANTS, 12)(route),
    });
    await p.getByRole('button', { name: 'Показать ещё 8' }).click();
    await settle(p, 'Не получилось загрузить ещё');
  }),
  wantState('dobavlena', async (p) => {
    await openWants(p, {
      [ADD]: (route) => route.fulfill({ json: { data: { key: 'k', name: 'Волна Маркет' } } }),
    });
    await settle(p, 'Карго Тех');
    await addCompany(p, 'Волна Маркет', 'добавлена в список');
  }),
  wantState('pustoe-nazvanie', async (p) => {
    await openWants(p, {});
    await settle(p, 'Карго Тех');
    await addCompany(p, '', 'Введите название компании');
  }),
  wantState('ne-dobavilos', async (p) => {
    await openWants(p, { [ADD]: failWith('Не получилось добавить. Повторите.') });
    await settle(p, 'Карго Тех');
    await addCompany(p, 'Волна Маркет', 'Не получилось добавить');
  }),
  wantState('otmetka-s-kartochki', (p) => toast(p, false, 'в списке')),
  wantState('ubrana', (p) => toast(p, true, 'убрана')),
  wantState('zagruzka', async (p) => {
    await openWants(p, { [WANT_PAGE]: never });
    await settle(p, 'Загружаем компании');
  }),
  wantState('ne-zagruzilis', async (p) => {
    await openWants(p, { [WANT_PAGE]: failWith('Компании не загрузились.') });
    await settle(p, 'Компании не загрузились');
  }),
];
