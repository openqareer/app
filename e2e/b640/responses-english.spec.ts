import { expect, test, type Page } from '../fixtures/test';
import { expectEnglish, speakEnglish } from './englishCabinet';
import { PARITY_STATES } from './parity/states';
import { mockResponses, responseFixtures, type ResponsesMockOptions } from './responsesFixture';

const SHOTS = process.env.B640_SHOTS;
/** Тот же проход по-русски — вторая половина пары снимков. */
const RUSSIAN = process.env.B640_SHOTS_LANG === 'ru';
const LIST = '/app/responses';
const REVIEW = '/app/responses/review';
const WANTS = '/app/vacancies/companies/wanted';
const CHAT = '/app/responses/a-interview';

const DIALOG = [
  { from: 'employer', text: 'Когда вам удобно созвониться?', sentAt: '2026-12-08T13:12:00Z' },
  { from: 'candidate', text: 'Удобно в четверг.', sentAt: '2026-12-08T13:40:00Z' },
];
const chat = (shown: object | null, rest: object = {}) => ({
  chat: {
    view: {
      connected: true,
      chat: shown && { messages: DIALOG, unread: false, closed: false, ...shown },
      reply: null,
      opening: null,
      ...rest,
    },
  },
});
const reply = (state: string) => ({ reply: { text: 'Удобно в четверг.', state } });

type Opener = (page: Page) => Promise<unknown>;

const at =
  (path: string, options: ResponsesMockOptions = {}): Opener =>
  async (page) => {
    await mockResponses(page, options);
    await page.goto(path, { waitUntil: 'domcontentloaded' });
  };

function parity(id: string): Opener {
  const state = PARITY_STATES.find((entry) => entry.id === id);
  if (!state) throw new Error(`Нет состояния ${id}`);
  return state.open;
}

/** Открыть и нажать: лист настроек, меню, заметку, таблицу площадок. */
const then =
  (open: Opener, act: Opener): Opener =>
  async (page) => {
    await open(page);
    await expect(page.locator('[data-b640-node]').first()).toBeVisible({ timeout: 20_000 });
    await act(page);
  };
const click =
  (selector: string): Opener =>
  (page) =>
    page.locator(selector).filter({ visible: true }).first().click();

const setup = click('.ot-auto-b');
const saveSheet: Opener = async (page) => {
  await setup(page);
  await page.locator('[role="dialog"] .btn.is-primary').click();
  await expect(page.locator('[role="dialog"] [role="alert"]')).toBeVisible();
};
const card = (id: string) => `${LIST}/${id}`;

const STATES: readonly (readonly [string, Opener])[] = [
  ['list', at(LIST)],
  ['list-three-weeks', parity('responses#tri-nedeli')],
  ['list-empty', at(LIST, { applications: [] })],
  ['list-failed', at(LIST, { failList: 9 })],
  ['auto-numbers', at(LIST, { autoIds: ['a-silent'] })],
  ['sources', then(at(LIST), click('.rw-fn-d > summary'))],
  ['auto-settings', then(at(LIST, { plan: 'max' }), setup)],
  ['auto-consent', then(at(LIST, { plan: 'max', automation: false }), saveSheet)],
  ['auto-plan', then(at(LIST, { plan: 'pro' }), setup)],
  ...responseFixtures().map(({ id }) => [`card-${id.slice(2)}`, at(card(id))] as const),
  ['card-unknown', at(card('no-such'))],
  ['card-mark', then(at(card('a-silent')), click('.ways > summary'))],
  ['note-new', then(at(CHAT), click('.rw-nt-add'))],
  ['note-edit', then(at(CHAT), click('.rw-nt-text'))],
  ['chat', at(CHAT, chat({}))],
  ['chat-unread', at(CHAT, chat({ messages: [], unread: true }))],
  ['chat-none', at(CHAT, chat(null))],
  ['chat-closed', at(CHAT, chat({ closed: true }))],
  ['chat-failed', at(CHAT, { chat: { view: null } })],
  ['chat-not-connected', at(CHAT, chat(null, { connected: false }))],
  ['chat-sending', at(CHAT, chat({}, reply('pending')))],
  ['chat-not-sent', at(CHAT, chat({}, reply('failed')))],
  ['chat-not-opened', at(CHAT, chat({ messages: [], unread: true }, { opening: 'failed' }))],
  ['review-low', at(REVIEW)],
  ['review-ready', at(REVIEW, { reviewReady: true })],
  ['review-resume', at(REVIEW, { reviewReady: true, resumeFact: true })],
  ['review-three-weeks', parity('responses#rekomendacii')],
  ['rejection', at(`${card('a-rejected')}?from=review`)],
  ['wants', at(WANTS)],
  ['wants-empty', at(WANTS, { companies: [] })],
];

async function settled(page: Page): Promise<void> {
  await expect(page.locator('[data-b640-node]').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.ls-state')).toHaveCount(0);
}

async function shoot(page: Page, name: string, project: string): Promise<void> {
  if (!SHOTS) return;
  await page.screenshot({
    path: `${SHOTS}/${name}-${RUSSIAN ? 'ru' : 'en'}-${project}.png`,
    fullPage: true,
  });
}

test.describe('B845: «Отклики» на английском', () => {
  test.beforeEach(async ({ page }) => {
    if (!RUSSIAN) await speakEnglish(page);
  });

  for (const [name, open] of STATES) {
    test(`${name}: без русского текста, обрезки и прокрутки вбок`, async ({ page }, testInfo) => {
      await open(page);
      await settled(page);
      await shoot(page, name, testInfo.project.name);
      if (!RUSSIAN) await expectEnglish(page, '[data-testid="cabinet-b640"]');
    });
  }
});
