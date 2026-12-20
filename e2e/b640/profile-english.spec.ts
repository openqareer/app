import { expect, test, type Page } from '../fixtures/test';
import { expectEnglish, speakEnglish } from './englishCabinet';
import { openFootprint } from './footprintFixture';
import { PARITY_STATES, profile } from './parity/states';

const SHOTS = process.env.B640_SHOTS;
/** Тот же проход по-русски — вторая половина пары снимков. */
const RUSSIAN = process.env.B640_SHOTS_LANG === 'ru';

function parity(id: string): (page: Page) => Promise<void> {
  const state = PARITY_STATES.find((entry) => entry.id === id);
  if (!state) throw new Error(`Нет состояния ${id}`);
  return state.open;
}

const STATES: readonly (readonly [string, (page: Page) => Promise<unknown>])[] = [
  ['profile', parity('profile#obychnyj')],
  ['profile-empty', parity('profile#opyta-net')],
  ['status', parity('profile#status')],
  ['photo', parity('profile#foto')],
  ['photo-crop', parity('profile#foto-kadr')],
  ['job', parity('profile#mesto')],
  ['education', (page) => profile(page, '/app/profile/education/edu-1')],
  ['review', (page) => profile(page, '/app/profile/review')],
  ['sources', (page) => profile(page, '/app/profile/sources')],
  ['question', (page) => profile(page, '/app/profile/question')],
  ['history', parity('profile-history#istoriya')],
  ['connections', parity('profile-links#svyazi')],
  ['footprint', parity('profile-web#obzor')],
  ['finding', parity('profile-finding#nahodka')],
  ['footprint-start', (page) => openFootprint(page, '/app/profile/footprint/start', 'fresh')],
  ['footprint-checking', (page) => openFootprint(page, '/app/profile/footprint', 'checking')],
  ['footprint-nothing', (page) => openFootprint(page, '/app/profile/footprint', 'nothing')],
  ['footprint-failed', (page) => openFootprint(page, '/app/profile/footprint', 'failed')],
  ['findings', (page) => openFootprint(page, '/app/profile/footprint/findings', 'ready')],
];

test.describe('B845: «Профиль» и цифровой след на английском', () => {
  test.beforeEach(async ({ page }) => {
    if (!RUSSIAN) await speakEnglish(page);
  });

  for (const [name, open] of STATES) {
    test(`${name}: без русского текста, обрезки и прокрутки вбок`, async ({ page }, testInfo) => {
      await open(page);
      await expect(page.locator('[data-b640-node]').first()).toBeVisible({ timeout: 20_000 });
      if (name !== 'footprint-checking') {
        await expect(page.locator('.b640 [aria-busy="true"]')).toHaveCount(0);
      }
      if (SHOTS) {
        const language = RUSSIAN ? 'ru' : 'en';
        await page.screenshot({
          path: `${SHOTS}/${name}-${language}-${testInfo.project.name}.png`,
          fullPage: true,
        });
      }
      if (!RUSSIAN) await expectEnglish(page, '[data-testid="cabinet-b640"]');
    });
  }

  test('размер команды назван один раз, LinkedIn стоит раньше hh.ru', async ({ page }) => {
    await parity('profile#obychnyj')(page);
    const screen = page.locator('[data-testid="cabinet-b640"]');
    if (RUSSIAN) return;
    await expect(screen.getByText('Team of 40 people', { exact: true })).toHaveCount(1);
    const text = (await screen.innerText()).split('Where your experience comes from').at(-1) ?? '';
    expect(text.indexOf('LinkedIn')).toBeGreaterThanOrEqual(0);
    expect(text.indexOf('LinkedIn')).toBeLessThan(text.indexOf('hh.ru'));
  });

  test('подпись фильтра контактов длиннее на треть остаётся в карточке', async ({ page }) => {
    await parity('profile-links#svyazi')(page);
    const filter = page.locator('.ln-chip-pool');
    await filter.evaluate((button) => {
      button.textContent = 'Nur Unternehmen aus der Auswahl passender Stellen';
    });
    const own = await filter.boundingBox();
    expect(own!.x + own!.width).toBeLessThanOrEqual(page.viewportSize()!.width - 32 + 1);
  });
});
