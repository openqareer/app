import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '../fixtures/test';
import { mockResponses } from './responsesFixture';

const SHOTS = process.env.B640_SHOTS;

async function shoot(page: Page, name: string) {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SHOTS}/${name}-${page.viewportSize()?.width}.png` });
}

for (const width of [1440, 390]) {
  test(`B1012: кандидат отвечает на вопросы форм один раз, и строка очереди исчезает (${width})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await mockResponses(page, {
      automation: true,
      plan: 'max',
      formAnswers: { companyRules: true },
    });
    await page.route('**/api/v1/candidate/b640/auto-apply/matches', (route) =>
      route.fulfill({ json: { data: { count: 42 } } }),
    );
    await page.goto('/app/responses', { waitUntil: 'domcontentloaded' });
    const line = page.getByText(
      '3 отклика ждут ваших ответов для форм: проверка биографии, арбитраж',
    );
    await expect(line).toBeVisible({ timeout: 15_000 });
    await shoot(page, '1-ochered');

    await page.getByRole('button', { name: 'Ответить', exact: true }).click();
    const dialog = page.getByRole('dialog');
    const question = (name: RegExp) => dialog.getByRole('radiogroup', { name });
    await expect(question(/проверить вашу биографию/)).toBeInViewport({ ratio: 1 });
    await shoot(page, '2-otvety');

    await question(/проверить вашу биографию/)
      .getByRole('radio', { name: 'Да' })
      .check();
    await question(/в арбитраже/)
      .getByRole('radio', { name: 'Нет' })
      .check();
    await question(/18 лет/)
      .getByRole('radio', { name: 'Да' })
      .check();
    await question(/SMS/).scrollIntoViewIfNeeded();
    await shoot(page, '3-otvety-dany');
    await dialog.getByText('Под правило подходят 42 вакансии').scrollIntoViewIfNeeded();
    await shoot(page, '4-chislo');
    await dialog.getByRole('button', { name: 'Сохранить' }).click();
    await expect(dialog).toBeHidden();
    await expect(line).toBeHidden();
  });
}
