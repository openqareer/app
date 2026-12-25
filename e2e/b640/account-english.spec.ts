import { expect, test, type Page } from '../fixtures/test';
import { mockSignedInCabinet } from '../fixtures/mockSignedInCabinet';
import { openAccount, type AccountMocks } from './accountFixture';
import { expectEnglish, speakEnglish } from './englishCabinet';

const SHOTS = process.env.B640_SHOTS;
/** Тот же проход по-русски — вторая половина пары снимков. */
const RUSSIAN = process.env.B640_SHOTS_LANG === 'ru';
const ACCOUNT = '/app/account';

type Opener = (page: Page) => Promise<unknown>;

const account =
  (path: string, mocks: AccountMocks = {}, after?: Opener): Opener =>
  async (page) => {
    await openAccount(page, path, mocks);
    await after?.(page);
  };

/** Тарифы и оплата — не экран настроек: общий `openAccount` ждёт его разметку. */
const plans =
  (path: string, initialPlan: 'free' | 'pro'): Opener =>
  async (page) => {
    await mockSignedInCabinet(page, { cabinetB640: true, billing: { initialPlan } });
    await page.route('**/api/v1/candidate/plan-requests', (route) =>
      route.fulfill({ json: { data: [] } }),
    );
    await page.goto(path, { waitUntil: 'domcontentloaded' });
  };

const deletion: AccountMocks = {
  before: (page) =>
    page.route('**/api/v1/candidate/account/deletion', (route) =>
      route.fulfill({ json: { data: null } }),
    ),
};

const failed =
  (path: string, api: string): Opener =>
  (page) =>
    openAccount(page, path, {
      before: (target) => target.route(api, (route) => route.fulfill({ status: 500, json: {} })),
    });

/** Окно поверх экрана: открывается первой видимой кнопкой с этим именем. */
const dialog =
  (name: RegExp): Opener =>
  async (page) => {
    await page.getByRole('button', { name }).filter({ visible: true }).first().click();
    await expect(page.getByRole('dialog').filter({ visible: true }).first()).toBeVisible();
  };

const STATES: readonly (readonly [string, Opener])[] = [
  ['sections', account(ACCOUNT)],
  ['connections', account(`${ACCOUNT}/connections`)],
  ['connections-failed', failed(`${ACCOUNT}/connections`, '**/api/v1/candidate/connections')],
  ['notifications', account(`${ACCOUNT}/notifications`)],
  ['notifications-telegram', account(`${ACCOUNT}/notifications`, { telegram: 'on' })],
  ['security', account(`${ACCOUNT}/security`)],
  ['data', account(`${ACCOUNT}/data`, deletion)],
  [
    'data-delete',
    account(
      `${ACCOUNT}/data`,
      deletion,
      dialog(
        RUSSIAN
          ? /Удалить аккаунт/u
          : /Delete account|Konto löschen|Eliminar cuenta|Supprimer le compte|Excluir conta/u,
      ),
    ),
  ],
  ['app', account(`${ACCOUNT}/app`)],
  ['billing', account(`${ACCOUNT}/billing`)],
  ['billing-free', account(`${ACCOUNT}/billing`, { plan: 'free' })],
  ['checkout', plans(`${ACCOUNT}/billing?pay=max`, 'pro')],
  ['plans', plans('/app/tariffs', 'pro')],
  ['plans-free', plans('/app/tariffs', 'free')],
];

/** Окно входа в hh.ru: его открывает адрес, на который ведёт знакомство в приложении. */
const signInWindow = account(`${ACCOUNT}/connections?import=1`, {
  before: (page) =>
    page.route('**/api/v1/candidate/connections', (route) =>
      route.fulfill({
        json: {
          data: [
            {
              platform: 'hh',
              available: true,
              capabilities: ['resume_read'],
              importsCareerHistory: true,
              status: 'disconnected',
            },
          ],
        },
      }),
    ),
});

async function settled(page: Page): Promise<void> {
  await expect(page.locator('[data-b640-node]').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('[aria-busy="true"]').filter({ visible: true })).toHaveCount(0);
}

test.describe('B845: «Аккаунт» и тарифы на английском', () => {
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
      if (!RUSSIAN) await expectEnglish(page, '[data-testid="cabinet-b640"]', ['Русский']);
    });
  }

  test('окно входа в hh.ru: без русского текста, обрезки и прокрутки вбок', async ({ page }) => {
    await signInWindow(page);
    await settled(page);
    const window = page.getByRole('dialog').filter({ visible: true });
    await expect(window).toHaveCount(1);
    if (!RUSSIAN) await expectEnglish(page, '[role="dialog"]:visible');
  });
});
