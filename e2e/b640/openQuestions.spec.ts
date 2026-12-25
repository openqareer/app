import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '../fixtures/test';
import { LETTER, mockApply, type ApplyOptions } from './applyFixture';
import { siteDraft } from './responsesFixture';

const SHOTS = process.env.B640_SHOTS;
const FORM = '/app/responses/a-draft/letter?step=form';
const FIRST = 'Ваш ответ: Сколько человек было в вашей команде?';

async function openForm(page: Page, options: ApplyOptions = {}): Promise<void> {
  await mockApply(page, { questionnaire: true, ...options });
  await page.goto(FORM, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-b640-node="o02"]')).toBeVisible({ timeout: 15_000 });
}

/** Поле с фокусом стоит в видимой части окна, выше закреплённых кнопок. */
async function expectAtQuestion(page: Page, name: string): Promise<void> {
  const field = page.getByLabel(name);
  await expect(field).toBeFocused();
  await expect(field).toBeInViewport({ ratio: 1 });
}

test.describe('B965: «Заполнить» открывает вопросы работодателя', () => {
  for (const [title, site] of [
    ['отклик через площадку', false],
    ['сайт компании', true],
  ] as const) {
    test(`${title}: фокус на первом вопросе без ответа`, async ({ page }, info) => {
      await openForm(page, site ? { applications: siteDraft() } : {});
      await expectAtQuestion(page, FIRST);
      if (SHOTS) {
        mkdirSync(SHOTS, { recursive: true });
        await page.screenshot({
          path: `${SHOTS}/questions-${site ? 'site' : 'hh'}-${info.project.name}.png`,
        });
      }
    });
  }

  test('письмо собралось позже: вопрос остаётся на экране с фокусом', async ({ page }) => {
    await mockApply(page, { questionnaire: true, applications: siteDraft() });
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route('**/api/v1/candidate/vacancies/*/pitch', async (route) => {
      await held;
      await route.fallback();
    });
    await page.goto(FORM, { waitUntil: 'domcontentloaded' });
    await expectAtQuestion(page, FIRST);
    release();
    await expect(page.locator('[data-block="letter"]')).toContainText(LETTER.slice(0, 20));
    await expectAtQuestion(page, FIRST);
  });

  test('без шага в адресе страница открывается с начала', async ({ page }) => {
    await mockApply(page, { questionnaire: true, applications: siteDraft() });
    await page.goto(FORM.split('?')[0]!, { waitUntil: 'domcontentloaded' });
    await expect(page.getByLabel(FIRST)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByLabel(FIRST)).not.toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });
});
