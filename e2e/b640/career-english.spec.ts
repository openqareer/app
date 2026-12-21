import { expect, test, type Page } from '../fixtures/test';
import { openCareer } from './careerFixture';
import { CHANGING, GROWTH_NO_GOAL, WORKING } from './careerStates';
import { cabinetLanguage, expectEnglish, speakEnglish } from './englishCabinet';
import { PARITY_STATES } from './parity/states';
import { openSkillCheck } from './skillCheckFixture';

const SHOTS = process.env.B640_SHOTS;
/** Тот же проход по-русски — вторая половина пары снимков. */
const RUSSIAN = process.env.B640_SHOTS_LANG === 'ru';
const SKILLS = '/app/career/skills';
const CONDITIONS = '/app/career?view=conditions';

function parity(id: string): (page: Page) => Promise<void> {
  const state = PARITY_STATES.find((entry) => entry.id === id);
  if (!state) throw new Error(`Нет состояния ${id}`);
  return state.open;
}

const STATES: readonly (readonly [string, (page: Page) => Promise<unknown>])[] = [
  ['role', parity('career#rol-vybrana')],
  ['choose', parity('career#rol-ne-vybrana')],
  ['empty', parity('career#pusto')],
  ['change', parity('career#smena')],
  ['growth', parity('career#rost')],
  ['change-thin', (page) => openCareer(page, '/app/career', { ...CHANGING, income: null })],
  ['growth-goal', (page) => openCareer(page, '/app/career', WORKING)],
  [
    'growth-start',
    (page) => openCareer(page, '/app/career', { status: 'working', growth: GROWTH_NO_GOAL }),
  ],
  ['growth-no-work', (page) => openCareer(page, '/app/career', { status: 'working' })],
  ['roles', (page) => openCareer(page, '/app/career/roles', { searchRoles: [] })],
  ['conditions', (page) => openCareer(page, CONDITIONS)],
  ['skill-question', (page) => openSkillCheck(page, SKILLS)],
  [
    'skill-no-role',
    (page) => openSkillCheck(page, SKILLS, { current: { state: 'role_not_selected' } }),
  ],
  [
    'skill-little-data',
    (page) =>
      openSkillCheck(page, SKILLS, {
        ready: true,
        insufficient: ['Руководитель разработки'],
      }),
  ],
];

test.describe('B845: «Карьера» на английском', () => {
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

  for (const [name, grades] of [
    ['skill-accepted', ['confirmed', 'confirmed', 'partial']],
    ['skill-missed', ['not_confirmed', 'not_confirmed', 'not_confirmed']],
  ] as const) {
    test(`${name}: итог ответа говорит целой фразой`, async ({ page }, testInfo) => {
      await openSkillCheck(page, SKILLS, { grades });
      await settled(page);
      await page.getByRole('textbox').first().fill('I would look into the causes with the team.');
      await page
        .getByRole('button', {
          name: RUSSIAN
            ? 'Проверить ответ'
            : { en: 'Check my answer', de: 'Antwort prüfen' }[cabinetLanguage()],
        })
        .click();
      await expect(
        page.getByRole('heading', {
          name: RUSSIAN ? /засчитан|раскрыт/u : /accepted|covered|gewertet|abgedeckt/u,
        }),
      ).toBeVisible();
      await shoot(page, name, testInfo.project.name);
      if (!RUSSIAN) await expectEnglish(page, '[data-testid="cabinet-b640"]');
    });
  }

  test('условия сохраняются с суммой в английской записи', async ({ page }) => {
    test.skip(RUSSIAN || cabinetLanguage() !== 'en', 'запись с запятой есть только у английского');
    const calls = await openCareer(page, CONDITIONS);
    await settled(page);
    const field = page.getByLabel(/^Minimum pay/u).first();
    await field.fill('550,000');
    await page.getByRole('button', { name: 'Save preferences' }).click();
    await expect
      .poll(() => calls.profiles.map((profile) => profile.salaryFloor))
      .toEqual([550_000]);
  });
});

async function settled(page: Page): Promise<void> {
  await expect(page.locator('[data-b640-node]').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.b640 [aria-busy="true"]')).toHaveCount(0);
}

async function shoot(page: Page, name: string, project: string): Promise<void> {
  if (!SHOTS) return;
  await page.screenshot({
    path: `${SHOTS}/${name}-${RUSSIAN ? 'ru' : 'en'}-${project}.png`,
    fullPage: true,
  });
}
