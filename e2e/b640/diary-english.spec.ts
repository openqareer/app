import { mockSignedInCabinet } from '../fixtures/mockSignedInCabinet';
import { expect, test, type Page } from '../fixtures/test';
import { mockDiary } from './diaryFixture';
import { DIARY_MOCKUP_NOW } from './diaryMockupData';
import { expectEnglish, speakEnglish } from './englishCabinet';

const SHOTS = process.env.B640_SHOTS;
/** Тот же проход по-русски — вторая половина пары снимков. */
const RUSSIAN = process.env.B640_SHOTS_LANG === 'ru';
const ROOT = '**/api/v1/candidate/career-diary';
const GOALS = '/app/diary/goals';

type Opener = (page: Page) => Promise<unknown>;

const visible = (page: Page, selector: string) =>
  page.locator(selector).filter({ visible: true }).first();

const diary =
  (path: string, after?: Opener): Opener =>
  async (page) => {
    await mockSignedInCabinet(page, { cabinetB640: true });
    await mockDiary(page);
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await after?.(page);
  };

const mockup =
  (path: string): Opener =>
  async (page) => {
    await mockSignedInCabinet(page, { cabinetB640: true });
    await mockDiary(page, { mockup: true });
    await page.clock.setFixedTime(DIARY_MOCKUP_NOW);
    await page.goto(path, { waitUntil: 'domcontentloaded' });
  };

const empty =
  (path: string): Opener =>
  async (page) => {
    await mockSignedInCabinet(page, { cabinetB640: true });
    await mockDiary(page);
    await page.route(`${ROOT}/entries**`, (route) =>
      route.fulfill({ json: { data: { items: [], nextCursor: null, total: 0 } } }),
    );
    await page.route(`${ROOT}/goal-cards`, (route) =>
      route.fulfill({ json: { data: { items: [], archived: [] } } }),
    );
    await page.goto(path, { waitUntil: 'domcontentloaded' });
  };

const failed =
  (path: string): Opener =>
  async (page) => {
    await mockSignedInCabinet(page, { cabinetB640: true });
    await page.route(`${ROOT}**`, (route) => route.fulfill({ status: 500, json: {} }));
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.b640 .dn-load .re-line')).toBeVisible({ timeout: 15_000 });
  };

const review: Opener = async (page) => {
  await page.locator('#kd-text').fill('Release in a week or less, 30% weight');
  await visible(page, '[data-b640-node="d02k"] .btn.is-primary').click();
  await expect(page.locator('[data-b640-node="d02l"]')).toBeVisible();
};

/** Пустая форма: ошибки полей на месте. */
const submitEmpty: Opener = async (page) => {
  await visible(page, '[data-b640-node="d02b"] .btn.is-primary').click();
  await expect(visible(page, '[aria-invalid="true"]')).toBeVisible();
};

const STATES: readonly (readonly [string, Opener])[] = [
  ['entries', diary('/app/diary')],
  ['entries-mockup', mockup('/app/diary')],
  ['entries-empty', empty('/app/diary')],
  ['entries-failed', failed('/app/diary')],
  ['week', mockup('/app/diary/week?week=2027-02-08')],
  ['goals', diary(GOALS)],
  ['goals-mockup', mockup(GOALS)],
  ['goals-empty', empty(GOALS)],
  ['goal', diary(`${GOALS}/goal-1`)],
  ['goal-new', diary(`${GOALS}/new`)],
  ['goal-errors', diary(`${GOALS}/new`, submitEmpty)],
  ['kpi', diary(`${GOALS}/import`)],
  ['kpi-review', diary(`${GOALS}/import`, review)],
];

async function settled(page: Page): Promise<void> {
  await expect(page.locator('[data-b640-node]').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.ls-state, .dn-skel')).toHaveCount(0);
  await expect(page.locator('[aria-busy="true"]').filter({ visible: true })).toHaveCount(0);
}

test.describe('B845: дневник на английском', () => {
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
