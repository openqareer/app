import { expect, test, type Page } from '../fixtures/test';
import { expectEnglish, speakEnglish, uiLabel } from './englishCabinet';
import { consultant } from './parity/states';
import { CONSULTANT_PARITY_STATES } from './parity/consultantStates';

const SHOTS = process.env.B640_SHOTS;
/** Тот же проход по-русски — вторая половина пары снимков. */
const RUSSIAN = process.env.B640_SHOTS_LANG === 'ru';
const label = (russian: string): string => (RUSSIAN ? russian : uiLabel(russian));
const PANEL = '.b640 aside.panel-col';

type Opener = (page: Page) => Promise<unknown>;

/** Готовые состояния сверки с макетом: история, прошлый разговор, правка резюме, записи на проверку. */
const parity =
  (id: string): Opener =>
  async (page) => {
    const state = CONSULTANT_PARITY_STATES.find((item) => item.id === id);
    if (!state) throw new Error(`Нет состояния сверки ${id}`);
    await state.open(page);
  };

/** Разговор с записью, которая ждёт решения; тариф задаёт строку под полем ввода. */
const dialog =
  (consultation: Record<string, unknown>, withFeed = true): Opener =>
  (page) =>
    consultant(page, consultation, withFeed);

const OK = { state: 'ok', dialogsUsed: 3, dialogsLimit: 10, upgradePlan: 'pro' };

/** Карточка записи: «Исправить» открывает поле правки. */
const factEdit: Opener = async (page) => {
  await dialog(OK)(page);
  await page
    .locator(`${PANEL} section.fc`)
    .getByRole('button', { name: label('Исправить') })
    .click();
  await expect(page.locator(`${PANEL} section.fc textarea`)).toBeVisible();
};

/** Карточка записи, решённая «Верно»: итог с переходом в профиль. */
const factSaved: Opener = async (page) => {
  await dialog(OK)(page);
  await page.route('**/api/v1/candidate/consultant/facts/*/confirm', (route) =>
    route.fulfill({ json: { data: { ok: true } } }),
  );
  await page
    .locator(`${PANEL} section.fc`)
    .getByRole('button', { name: label('Верно') })
    .click();
  await expect(page.locator(`${PANEL} .fc-saved`)).toBeVisible();
};

const STATES: readonly (readonly [string, Opener])[] = [
  ['panel-dialog', dialog(OK)],
  ['panel-empty', dialog(OK, false)],
  ['fact-edit', factEdit],
  ['fact-saved', factSaved],
  ['limit-low', dialog({ state: 'ok', dialogsUsed: 38, dialogsLimit: 40, upgradePlan: 'max' })],
  [
    'limit-exhausted',
    dialog({ state: 'full', dialogsUsed: 3, dialogsLimit: 3, upgradePlan: 'basic' }, false),
  ],
  [
    'limit-dialog-full',
    dialog({ state: 'dialog_full', dialogsUsed: 2, dialogsLimit: 10, upgradePlan: 'pro' }),
  ],
  ['resume-edit', parity('consultant#pravka-rezyume')],
  ['review', parity('consultant#zapisi')],
  ['history', parity('consultant#istoriya')],
  ['history-empty', parity('consultant#net-razgovorov')],
  ['past-chat', parity('consultant#razgovor')],
];

async function settled(page: Page): Promise<void> {
  await expect(page.locator(PANEL)).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(`${PANEL} .ls-state`)).toHaveCount(0);
  await expect(page.locator(`${PANEL} [aria-busy="true"]`)).toHaveCount(0);
}

test.describe('B845: консультант на английском', () => {
  test.beforeEach(async ({ page }) => {
    if (!RUSSIAN) await speakEnglish(page);
  });

  for (const [name, open] of STATES) {
    test(`${name}: без русского текста, обрезки и прокрутки вбок`, async ({ page }, testInfo) => {
      await open(page);
      await settled(page);
      if (SHOTS) {
        await page.screenshot({
          path: `${SHOTS}/consultant-${name}-${RUSSIAN ? 'ru' : 'en'}-${testInfo.project.name}.png`,
          fullPage: true,
        });
      }
      if (!RUSSIAN) await expectEnglish(page, PANEL);
    });
  }
});
