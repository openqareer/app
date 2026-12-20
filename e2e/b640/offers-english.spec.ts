import { expect, test, type Page } from '../fixtures/test';
import { mockAdaptation } from './adaptationFixture';
import { openStart } from './adaptationStartFixture';
import { expectEnglish, speakEnglish } from './englishCabinet';
import { mockOffers, type OffersMockOptions } from './offersFixture';
import { mockSignedInCabinet } from '../fixtures/mockSignedInCabinet';

const SHOTS = process.env.B640_SHOTS;
/** Тот же проход по-русски — вторая половина пары снимков. */
const RUSSIAN = process.env.B640_SHOTS_LANG === 'ru';
const OFFERS = '/app/responses/offers';
const PLAN = '/app/diary/adaptation';

type Opener = (page: Page) => Promise<unknown>;

const offers =
  (path: string, options: OffersMockOptions = {}): Opener =>
  async (page) => {
    await mockOffers(page, options);
    await page.goto(path, { waitUntil: 'domcontentloaded' });
  };

const plan =
  (path: string): Opener =>
  async (page) => {
    await mockSignedInCabinet(page, { cabinetB640: true });
    await mockAdaptation(page);
    await page.goto(path, { waitUntil: 'domcontentloaded' });
  };

const STATES: readonly (readonly [string, Opener])[] = [
  ['offers', offers(OFFERS)],
  ['offers-two', offers(OFFERS, { mockup: 'two' })],
  ['offers-one', offers(OFFERS, { mockup: 'one' })],
  ['offers-empty', offers(OFFERS, { empty: true })],
  ['offer-terms', offers(`${OFFERS}/o-vector`)],
  ['offer-terms-filled', offers(`${OFFERS}/o-vector`, { filledTerms: true })],
  ['plan-start', openStart],
  ['plan', plan(PLAN)],
  ['plan-before-start', plan(`${PLAN}/before-start`)],
  ['plan-first-weeks', plan(`${PLAN}/first-weeks`)],
  ['plan-manager', plan(`${PLAN}/manager-meeting`)],
  ['plan-people', plan(`${PLAN}/people`)],
  ['plan-day-30', plan(`${PLAN}/day-30`)],
  ['plan-settling', plan(`${PLAN}/settling`)],
  ['results-90', plan('/app/diary/results')],
];

async function settled(page: Page): Promise<void> {
  await expect(page.locator('[data-b640-node]').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.ls-state')).toHaveCount(0);
  await expect(page.locator('[aria-busy="true"]').filter({ visible: true })).toHaveCount(0);
}

test.describe('B845: офферы и адаптация на английском', () => {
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
