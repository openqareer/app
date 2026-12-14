// Сверка: b795-chat-v2 и company (макет v2). Фикстуры берутся из e2e этого экрана.
import type { Page } from '@playwright/test';
import { mockResponses, type ChatMock } from '../responsesFixture';
import {
  CHAT_PARITY_APPLICATIONS,
  CHAT_PARITY_DIALOG,
  CHAT_PARITY_REFUSAL,
  CHAT_PARITY_SUMMARY,
} from './chatParityData';
import { COMPANY_KEY, mockCompanyCard } from './companyParityFixture';
import { COMPANY_SHEET_STATES } from './companySheetStates';
import type { ParityState } from './states';

const SETTLE_MS = 1000;
const CHAT_MOCK = { applications: CHAT_PARITY_APPLICATIONS, automation: false } as const;
const REPLY = 'Удобно в четверг с 15:00 до 18:00 по Москве.';

const view = (chat: object | null, connected = true, asked: object = {}) => ({
  connected,
  chat: chat && { messages: [], unread: false, closed: false, ...chat },
  reply: null,
  opening: null,
  ...asked,
});

async function mockChatList(page: Page, chat: ChatMock): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-09T09:00:00Z'));
  await mockResponses(page, { ...CHAT_MOCK, chat });
  await page.route('**/api/v1/candidate/b640/responses/summary', (route) =>
    route.fulfill({ json: { data: CHAT_PARITY_SUMMARY } }),
  );
}

/** Непрочитанный ответ компании: строка стоит первой, как раскрытая в макете. */
const REPLY_MARK = {
  applicationId: 'a-interview',
  fresh: true,
  newAt: '2026-12-08T13:12:00Z',
  listCount: 3,
  listArchived: false,
  syncedAt: '2026-12-08T13:20:00Z',
};

async function openChat(
  page: Page,
  chat: ChatMock,
  fill?: string,
  id = 'a-interview',
): Promise<void> {
  await mockChatList(page, chat);
  await page.goto(`/app/responses/${id}`, { waitUntil: 'domcontentloaded' });
  const block = page.locator(`#otklik-${id} .ch`);
  await block.getByRole('heading', { name: 'Переписка' }).waitFor({ timeout: 20_000 });
  if (fill) await block.getByLabel('Ваш ответ').fill(fill);
  await page.waitForTimeout(SETTLE_MS);
}

async function openList(page: Page): Promise<void> {
  await mockChatList(page, { marks: [REPLY_MARK] });
  await page.goto('/app/responses', { waitUntil: 'domcontentloaded' });
  await page.locator('tr[data-response-id="a-interview"]').first().waitFor({ timeout: 20_000 });
  await page.waitForTimeout(SETTLE_MS);
}

async function openCompany(page: Page): Promise<void> {
  await mockCompanyCard(page);
  await page.goto(`/app/vacancies/companies/${COMPANY_KEY}`, { waitUntil: 'domcontentloaded' });
  await page.locator('#co-name').waitFor({ state: 'visible', timeout: 20_000 });
  // g19 рисует открытое письмо; в продукте его открывает кнопка (черновик списывает квоту).
  await page
    .getByRole('button', { name: 'Написать Денису' })
    .first()
    .click({ timeout: 8000 })
    .catch(() => undefined);
  await page.waitForTimeout(SETTLE_MS);
}

/** Состояния с ответом компании несут пометку; «нет переписки» и «закрыта» открывают свои строки. */
const chatState = (name: string, chat: ChatMock, fill?: string, id?: string): ParityState => ({
  id: `b795-chat-v2#${name}`,
  root: 'main',
  open: (page) => openChat(page, id ? chat : { marks: [REPLY_MARK], ...chat }, fill, id),
});

export const CHAT_COMPANY_PARITY_STATES: readonly ParityState[] = [
  { id: 'b795-chat-v2#spisok', root: 'main', open: openList },
  chatState('dialog', { view: view({ messages: CHAT_PARITY_DIALOG }) }),
  chatState('otvet', { view: view({ messages: CHAT_PARITY_DIALOG }) }, REPLY),
  chatState('ne-otpravlen', {
    view: view({ messages: CHAT_PARITY_DIALOG }, true, { reply: { text: REPLY, state: 'failed' } }),
  }),
  chatState('neprochitano', { view: view({ unread: true }) }),
  chatState('net', { view: view(null) }, undefined, 'a-logistics'),
  chatState(
    'zakryta',
    { view: view({ closed: true, messages: CHAT_PARITY_REFUSAL }) },
    undefined,
    'a-terminal',
  ),
  chatState('oshibka', { view: null }),
  chatState('ne-podklyuchena', { view: view(null, false) }),
  { id: 'company#kompaniya', root: 'main', open: openCompany },
  ...COMPANY_SHEET_STATES,
];
