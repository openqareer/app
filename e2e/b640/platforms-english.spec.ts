import { expect, test, type Page } from '../fixtures/test';
import { expectEnglish, speakEnglish } from './englishCabinet';
import {
  mockContacts,
  mockHh,
  mockJournal,
  type ContactsMode,
  type JournalMode,
} from './platformsFixture';

const SHOTS = process.env.B640_SHOTS;
/** Тот же проход по-русски — вторая половина пары снимков. */
const RUSSIAN = process.env.B640_SHOTS_LANG === 'ru';
const ROOT = '[data-testid="cabinet-b640"]';
const HH = '/app/profile/hh';
const CONTACTS = '/app/profile/contacts';
const JOURNAL = '/app/profile/journal';

type Opener = (page: Page) => Promise<unknown>;

const hh =
  (connected: boolean): Opener =>
  async (page) => {
    await mockHh(page, connected);
    await page.goto(HH, { waitUntil: 'domcontentloaded' });
  };

const contacts =
  (mode: ContactsMode, then?: (page: Page) => Promise<unknown>): Opener =>
  async (page) => {
    await mockContacts(page, mode);
    await page.goto(CONTACTS, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-b640-node="a02"]')).toBeVisible({ timeout: 20_000 });
    await then?.(page);
  };

const journal =
  (mode: JournalMode): Opener =>
  async (page) => {
    await mockJournal(page, mode);
    await page.goto(JOURNAL, { waitUntil: 'domcontentloaded' });
  };

/** Окно фильтров: на 1440 — выпадающий список «Company», на 390 — нижний лист «Filters». */
async function openFilters(page: Page): Promise<void> {
  const narrow = (page.viewportSize()?.width ?? 0) < 768;
  const trigger = narrow ? page.locator('.vt-mfilter') : page.locator('.vt-fbtn').first();
  await trigger.click();
  await expect(page.getByRole('dialog')).toBeVisible();
}

/** Карточка контакта: имя открывает черновик сообщения под строкой. */
async function openContactCard(page: Page): Promise<void> {
  const name = page.locator('li.ct-row a.ct-n').first();
  await name.click();
  await expect(name).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('li.ct-row textarea').first()).toBeVisible();
}

const STATES: readonly (readonly [string, Opener])[] = [
  ['hh-off', hh(false)],
  ['hh-on', hh(true)],
  ['contacts', contacts('list')],
  ['contacts-filters', contacts('list', openFilters)],
  ['contact-card', contacts('list', openContactCard)],
  ['contacts-empty', contacts('empty')],
  ['contacts-error', contacts('error')],
  ['journal', journal('list')],
  ['journal-empty', journal('empty')],
  ['journal-error', journal('error')],
];

async function settled(page: Page): Promise<void> {
  await expect(page.locator('[data-b640-node]').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.ls-state')).toHaveCount(0);
  await expect(page.locator('[aria-busy="true"]').filter({ visible: true })).toHaveCount(0);
}

test.describe('B845: площадки на английском', () => {
  test.beforeEach(async ({ page }) => {
    if (!RUSSIAN) await speakEnglish(page);
  });

  for (const [name, open] of STATES) {
    test(`${name}: без русского текста, обрезки и прокрутки вбок`, async ({ page }, testInfo) => {
      await open(page);
      await settled(page);
      if (SHOTS) {
        await page.screenshot({
          path: `${SHOTS}/platforms-${name}-${RUSSIAN ? 'ru' : 'en'}-${testInfo.project.name}.png`,
          fullPage: true,
        });
      }
      if (!RUSSIAN) await expectEnglish(page, ROOT);
    });
  }
});
