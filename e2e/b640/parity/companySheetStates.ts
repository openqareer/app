// Витрина «состояния» компании (company.html): по фикстуре на состояние, карточки макета — в parts.json.
import type { Page, Route } from '@playwright/test';
import { CARD, COMPANY_KEY, mockCompanyCard } from './companyParityFixture';
import type { ParityState } from './states';

type Reply = (route: Route) => Promise<unknown> | void;

const COMPANY = `**/api/v1/candidate/b640/companies/${COMPANY_KEY}?*`;
const PEOPLE = `**/api/v1/candidate/b640/companies/${COMPANY_KEY}/people?*`;

const fail =
  (status: number, code: string): Reply =>
  (route) =>
    route.fulfill({ status, json: { error: { code, message: 'x', retryable: false } } });
/** Ответ не приходит: на экране остаётся ожидание. */
const never: Reply = () => undefined;

const noPeople: Reply = (route) =>
  route.fulfill({ json: { data: { items: [], total: 0, offset: 0, nextOffset: null } } });

const emptyCompany: Reply = (route) =>
  route.fulfill({ json: { data: { ...CARD, roleVacancies: [], roleTotal: 0 } } });

async function open(page: Page, routes: Record<string, Reply>, text: string): Promise<void> {
  await mockCompanyCard(page);
  for (const [url, reply] of Object.entries(routes)) await page.route(url, reply);
  await page.goto(`/app/vacancies/companies/${COMPANY_KEY}`, { waitUntil: 'domcontentloaded' });
  await page.getByText(text).first().waitFor({ state: 'visible', timeout: 20_000 });
  await page.waitForTimeout(800);
}

const state = (name: string, routes: Record<string, Reply>, text: string): ParityState => ({
  id: `company#sostoyaniya-${name}`,
  root: 'main',
  open: (page) => open(page, routes, text),
});

/** «Я написал Денису» из открытого черновика: внизу тост с «Отменить». */
async function sent(page: Page): Promise<void> {
  await mockCompanyCard(page);
  const message = {
    id: 'm-denis',
    kind: 'known_contact',
    text: 'Денис, привет!',
    recipient: { name: 'Денис Лавров', linkedinUrl: null },
    createdAt: '2026-11-28T09:00:00.000Z',
  };
  await page.route('**/api/v1/candidate/b640/contact-messages/m-denis**', (route) =>
    route.fulfill({
      json: {
        data: {
          ...message,
          state: 'sent',
          approvedAt: message.createdAt,
          sentAt: message.createdAt,
          openUrl: null,
        },
      },
    }),
  );
  await page.goto(`/app/vacancies/companies/${COMPANY_KEY}`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Написать знакомому' }).first().click();
  await page.getByRole('button', { name: 'Я написал Денису' }).click();
  await page.locator('.va-snack').waitFor({ state: 'visible', timeout: 20_000 });
  await page.waitForTimeout(800);
}

export const COMPANY_SHEET_STATES: readonly ParityState[] = [
  { id: 'company#sostoyaniya-pismo-otpravleno', root: '.va-snack', open: sent },
  state('bez-vakansij', { [COMPANY]: emptyCompany }, 'Подходящих вакансий сейчас нет'),
  state('net-znakomyh', { [PEOPLE]: noPeople }, 'Знакомых в компании не нашли'),
  state('ishchem', { [PEOPLE]: never }, 'Ищем знакомых в компании'),
  state('lyudi-ne-zagruzilis', { [PEOPLE]: fail(500, 'internal') }, 'Люди не загрузились.'),
  state('zagruzka', { [COMPANY]: never }, 'Загружаем компанию'),
  state('ne-zagruzilas', { [COMPANY]: fail(500, 'internal') }, 'Компания не загрузилась.'),
  state(
    'net-v-podborke',
    { [COMPANY]: fail(404, 'company_not_in_selection') },
    'Подходящих вакансий в этой компании нет',
  ),
];
