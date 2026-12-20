import { expect, test, type Page } from '../fixtures/test';
import { LETTER, mockApply, type ApplyOptions } from './applyFixture';
import { openAts, type Scenario } from './atsFixture';
import { expectEnglish, speakEnglish } from './englishCabinet';
import { installHhWindow, mockHhResumes } from './hhApplyFixture';
import { siteDraft } from './responsesFixture';

const SHOTS = process.env.B640_SHOTS;
/** Тот же проход по-русски — вторая половина пары снимков. */
const RUSSIAN = process.env.B640_SHOTS_LANG === 'ru';
const LETTER_PATH = '/app/responses/a-draft/letter';

type Opener = (page: Page) => Promise<unknown>;

const phone = (page: Page) => (page.viewportSize()?.width ?? 0) < 768;

const at =
  (step: string, options: ApplyOptions = {}): Opener =>
  async (page) => {
    await mockApply(page, options);
    await page.goto(`${LETTER_PATH}${step && `?step=${step}`}`, { waitUntil: 'domcontentloaded' });
  };

const visible = (page: Page, selector: string) =>
  page.locator(selector).filter({ visible: true }).first();

/** Анкета сайта работодателя: ответить, перейти к отправке и отправить. */
const ats =
  (scenario: Scenario, send = false): Opener =>
  async (page) => {
    await openAts(page, 'form', scenario);
    const why = page.getByLabel('Why do you want to work here?').first();
    await why.fill('I like the product');
    await why.blur();
    await visible(page, '.ap-w-send .btn.is-primary, .ap-send .btn').click();
    await expect(visible(page, '.ap-parts')).toBeVisible();
    if (send) await visible(page, '.ap-parts ~ .actions .btn.is-primary').click();
  };

const hh =
  (signedIn: boolean, ...selectors: readonly string[]): Opener =>
  async (page) => {
    await installHhWindow(page, signedIn);
    await mockApply(page, { approvedBody: LETTER });
    if (signedIn) await mockHhResumes(page);
    else
      await page.route('**/api/v1/candidate/hh/resumes*', (route) =>
        route.fulfill({ json: { data: null } }),
      );
    await page.goto(`${LETTER_PATH}?step=send`, { waitUntil: 'domcontentloaded' });
    for (const selector of selectors) await visible(page, selector).click();
  };

/** «Не откликаюсь»: на 390 лист причины, от 768 — кнопка под блоками отклика. */
const skip: Opener = async (page) => {
  await at('send', { approvedBody: LETTER })(page);
  if (!phone(page)) return;
  await visible(page, '.ap-sheet .btn.is-quiet').click();
};

const PICK_RESUME = '.ap-parts .row:nth-child(2) .row-title';
const SHEET_PRIMARY = '.hh2-sheet .btn.is-primary';

const STATES: readonly (readonly [string, Opener])[] = [
  ['page', at('')],
  ['letter', at('letter')],
  ['letter-failed', at('letter', { failPitch: 9 })],
  ['letter-approved', at('letter', { approvedBody: LETTER, approvedResume: true })],
  ['letter-stale', at('letter', { approvedBody: LETTER, factsChanged: true })],
  ['letter-contact', at('letter', { withPath: true })],
  ['letter-friend', at('letter', { viaFriend: true })],
  ['resume', at('resume')],
  ['form', at('form', { questionnaire: true })],
  ['form-long', at('form', { questionnaire: true, longChoice: true })],
  ['send-no-letter', at('send')],
  ['send', at('send', { approvedBody: LETTER })],
  ['send-form', at('send', { approvedBody: LETTER, questionnaire: true })],
  ['site', at('', { questionnaire: true, applications: siteDraft() })],
  ['quota', at('letter', { quotaExhausted: true, plan: 'free' })],
  ['skip', skip],
  ['ats-ready', ats({})],
  ['ats-sent', ats({}, true)],
  ['ats-code', ats({ outcome: 'code' }, true)],
  ['ats-unconfirmed', ats({ outcome: 'unconfirmed' }, true)],
  ['hh-send', hh(true)],
  ['hh-sign-in', hh(false, PICK_RESUME)],
  ['hh-resumes', hh(true, PICK_RESUME)],
  ['hh-edits', hh(true, PICK_RESUME, SHEET_PRIMARY)],
];

async function settled(page: Page): Promise<void> {
  await expect(page.locator('[data-b640-node]').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.ls-state')).toHaveCount(0);
  await expect(page.locator('[aria-busy="true"]').filter({ visible: true })).toHaveCount(0);
}

async function shoot(page: Page, name: string, project: string): Promise<void> {
  if (!SHOTS) return;
  await page.screenshot({
    path: `${SHOTS}/${name}-${RUSSIAN ? 'ru' : 'en'}-${project}.png`,
    fullPage: !phone(page) || (await page.locator('[role="dialog"]:visible').count()) === 0,
  });
}

test.describe('B845: отклик по шагам на английском', () => {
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
