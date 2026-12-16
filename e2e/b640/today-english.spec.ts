import { expect, test, type Page } from '../fixtures/test';
import { readScreen, speakEnglish } from './englishCabinet';
import { openStart, skipGoal, upload } from './parity/todayStartStates';
import { note, openCabinet, UNDELIVERED } from './todayFixture';
import { openWideToday, wideDay, WIDE_QUEUE, type WideMocks } from './todayWideFixture';

const SHOTS = process.env.B640_SHOTS;
/** Тот же проход по-русски — вторая половина пары снимков. */
const RUSSIAN = process.env.B640_SHOTS_LANG === 'ru';
const CYRILLIC = /[а-яё]/iu;

const interview = {
  ...UNDELIVERED,
  deliveryReceipt: null,
  stage: 'interview',
  interviewScheduledAt: [new Date(Date.now() - 86_400_000).toISOString()],
};

const STATES: readonly (readonly [string, WideMocks])[] = [
  ['day', { day: wideDay(WIDE_QUEUE, 21) }],
  ['empty', { day: wideDay([]) }],
  ['undelivered', { responses: [UNDELIVERED] }],
  ['after-interview', { responses: [interview] }],
  ['offer', { responses: [{ ...interview, stage: 'offer', interviewScheduledAt: [] }] }],
  ['signal-search', { status: 'looking', signal: 'started_search' }],
  ['signal-profession', { signal: 'changing_profession' }],
  ['status-changed', { status: 'looking', revert: true }],
  ['no-role', { searchRoles: [] }],
  ['choosing-role', { status: 'choosing_role', searchRoles: [] }],
  ['changing-profession', { status: 'changing_profession' }],
  ['working', { status: 'working' }],
  ['prod-day', { day: undefined, prodDay: true }],
];

async function expectEnglish(page: Page, root: string): Promise<void> {
  const screen = await readScreen(page, root);
  expect(screen.text).not.toMatch(CYRILLIC);
  expect(screen.labels).not.toMatch(CYRILLIC);
  expect(screen.clipped).toEqual([]);
  expect(screen.overflow).toBeLessThanOrEqual(0);
}

async function finish(page: Page, root: string, name: string, project: string): Promise<void> {
  await expect(page.locator('.b640 .ls-skel')).toHaveCount(0);
  if (SHOTS) {
    const language = RUSSIAN ? 'ru' : 'en';
    await page.screenshot({ path: `${SHOTS}/${name}-${language}-${project}.png`, fullPage: true });
  }
  if (!RUSSIAN) await expectEnglish(page, root);
}

test.describe('B845: «Сегодня» на английском', () => {
  test.beforeEach(async ({ page }) => {
    if (!RUSSIAN) await speakEnglish(page);
  });

  for (const [name, mocks] of STATES) {
    test(`состояние ${name}: без русского текста, обрезки и прокрутки вбок`, async ({
      page,
    }, testInfo) => {
      await openWideToday(page, mocks);
      await expect(page.locator('[data-b640-node="s03"] h2').first()).toBeVisible();
      await finish(page, '[data-b640-node="s03"]', name, testInfo.project.name);
    });
  }

  const START = [
    ['start-goal', openStart, '.st-choice'],
    ['start-resume', skipGoal, '.st-drop'],
    ['start-city', (page: Page) => upload(page, true), '.st-next input'],
    ['start-done', (page: Page) => upload(page, false), '.st-done'],
  ] as const;

  for (const [name, open, ready] of START) {
    test(`первый вход ${name}`, async ({ page }, testInfo) => {
      await open(page);
      await expect(page.locator(ready).first()).toBeVisible({ timeout: 20_000 });
      await finish(page, '[data-b640-start]', name, testInfo.project.name);
    });
  }

  test('«Сегодня» не загрузилось', async ({ page }, testInfo) => {
    await openWideToday(page, { statusFailures: 9 });
    await expect(page.getByRole('alert').first()).toBeVisible();
    await finish(page, '[data-b640-node="s03"]', 'failed', testInfo.project.name);
  });

  test('лента уведомлений', async ({ page }, testInfo) => {
    await openCabinet(page, '/app/notifications', {
      hasMore: true,
      notes: [note(1), note(2, { title: 'Письмо ждёт одобрения', kind: 'email_approval' })],
    });
    await expect(page.locator('[data-b640-node="n01b"] li').first()).toBeVisible();
    await finish(page, '[data-b640-node="n01b"]', 'notifications', testInfo.project.name);
  });
});
