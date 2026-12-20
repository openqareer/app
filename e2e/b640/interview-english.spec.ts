import { expect, test, type Page } from '../fixtures/test';
import { openDebrief, openVoices } from './debriefFixture';
import { expectEnglish, speakEnglish } from './englishCabinet';
import { mockPrep, PREP_NOW, type PrepMockOptions } from './interviewFixture';
import { mockInterview, type MockInterviewOptions } from './mockInterviewFixture';
import { mockPractice, PRACTICE_ANSWER, type PracticeOptions } from './practiceFixture';

const SHOTS = process.env.B640_SHOTS;
/** Тот же проход по-русски — вторая половина пары снимков. */
const RUSSIAN = process.env.B640_SHOTS_LANG === 'ru';
const RESPONSE = '/app/responses/r-arka';

type Opener = (page: Page) => Promise<unknown>;

const visible = (page: Page, selector: string) =>
  page.locator(selector).filter({ visible: true }).first();

const prep =
  (options: PrepMockOptions = {}): Opener =>
  async (page) => {
    await page.clock.setFixedTime(new Date(PREP_NOW));
    await mockPrep(page, options);
    await page.goto(`${RESPONSE}/interview`, { waitUntil: 'domcontentloaded' });
  };

const mock =
  (options: MockInterviewOptions = {}, answer = false): Opener =>
  async (page) => {
    await page.clock.setFixedTime(new Date(PREP_NOW));
    await mockInterview(page, options);
    await page.goto(`${RESPONSE}/interview/mock`, { waitUntil: 'domcontentloaded' });
    if (!answer) return;
    await visible(page, 'textarea').fill('In 2024 we moved the platform to Kubernetes.');
    await visible(page, '.btn.is-primary').click();
    await expect(page.locator('ul.mi-crit > li.row')).toHaveCount(4);
  };

const practice =
  (options: PracticeOptions = {}): Opener =>
  async (page) => {
    await page.clock.setFixedTime(new Date(PREP_NOW));
    await mockPractice(page, options);
    await page.goto(`${RESPONSE}/interview/practice`, { waitUntil: 'domcontentloaded' });
  };

const STATES: readonly (readonly [string, Opener])[] = [
  ['prep', prep()],
  ['prep-recording', prep({ interviewRecording: true, plan: 'max' })],
  ['prep-no-company', prep({ noCompany: true })],
  ['prep-when', prep({ noInterview: true })],
  ['mock', mock()],
  ['mock-review', mock({}, true)],
  ['mock-paywall', mock({ paywall: true })],
  ['mock-other', mock({ otherSession: true })],
  ['practice', practice()],
  ['practice-free', practice({ free: true })],
  ['practice-review', practice({ answered: PRACTICE_ANSWER })],
  ['debrief', (page) => openDebrief(page, `${RESPONSE}/debrief`, 'i04', 'ready')],
  ['debrief-failed', (page) => openDebrief(page, `${RESPONSE}/debrief`, 'i04', 'failed', 'failed')],
  [
    'debrief-empty',
    (page) => openDebrief(page, `${RESPONSE}/debrief`, 'i04', 'none', 'none', false),
  ],
  [
    'upload',
    (page) => openDebrief(page, `${RESPONSE}/debrief/upload`, 'i04c', 'none', 'none', false),
  ],
  ['upload-voices', (page) => openVoices(page, 'ready')],
];

async function settled(page: Page): Promise<void> {
  await expect(page.locator('[data-b640-node]').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.ls-state')).toHaveCount(0);
  await expect(page.locator('[aria-busy="true"]').filter({ visible: true })).toHaveCount(0);
}

test.describe('B845: интервью на английском', () => {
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
