import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '../fixtures/test';
import { mockApply } from './applyFixture';
import { openApplySheet, phone } from './applyPhone';
import { expectGates } from './gates';

const SHOTS = process.env.B640_SHOTS;
const TEAM = 'За пять лет я вырастила группу разработки с 3 до 9 человек.';
const BUDGET = 'Отвечала за бюджет 420 млн рублей.';
const LAST = 'Последнее место работы — «Ладога Логистик».';
const letter = (...wrong: string[]) =>
  `Здравствуйте!\n\nОткликаюсь на вакансию руководителя разработки. ${[TEAM, ...wrong].join(' ')}\n\nРезюме приложено, готова обсудить ваши задачи.\n\nМарина Соколова`;

/** Письмо открыто, в поле — текст; сверка находит те из фраз, что в нём остались. */
async function openLetter(page: Page, wrong: readonly string[]) {
  const checked: string[] = [];
  await mockApply(page, {});
  await page.route('**/api/v1/candidate/letter-check', (route) => {
    const { body } = route.request().postDataJSON() as { body: string };
    checked.push(body);
    return route.fulfill({
      json: { data: { missing: wrong.filter((one) => body.includes(one)) } },
    });
  });
  await page.goto('/app/responses/a-draft/letter', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-b640-node="o02"]')).toBeVisible();
  if (phone(page)) await openApplySheet(page, 'Письмо');
  const field = page.getByLabel('Текст письма');
  await expect(field).not.toHaveValue('');
  await field.fill(letter(...wrong));
  return { field, checked, note: page.locator('.ap-own') };
}

async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.mouse.move(2, 2);
  await page.screenshot({ path: `${SHOTS}/${name}-${page.viewportSize()?.width}.png` });
}

test.describe('B1012: письмо сверяется с профилем до одобрения', () => {
  test('одна фраза: кнопки не меньше 44 px, «Исправить» выделяет её, новый текст сверен', async ({
    page,
  }) => {
    const { field, checked, note } = await openLetter(page, [BUDGET]);
    await expect(note).toContainText('В письме есть факт, которого нет в профиле:');
    await expect(page.getByRole('button', { name: /^Одобрить( письмо)?$/u }).first()).toBeEnabled();
    const [fix, keep] = await Promise.all(
      ['Исправить', 'Оставить как есть'].map((name) =>
        note.getByRole('button', { name }).boundingBox(),
      ),
    );
    for (const box of [fix, keep]) {
      expect(box?.height).toBeGreaterThanOrEqual(44);
      expect(box?.width).toBeGreaterThanOrEqual(44);
    }
    expect((keep?.x ?? 0) - (fix?.x ?? 0) - (fix?.width ?? 0)).toBeGreaterThanOrEqual(16);
    await field.blur();
    await expectGates(page);
    await shot(page, '1-odna-fraza');

    await note.getByRole('button', { name: 'Исправить' }).click();
    const picked = await field.evaluate((node: HTMLTextAreaElement) =>
      node.value.slice(node.selectionStart, node.selectionEnd),
    );
    expect(picked).toBe(BUDGET);
    await shot(page, '3-ispravit');
    await field.fill(letter());
    await expect(note).toHaveCount(0);
    await expect.poll(() => checked.at(-1)).toBe(letter());
    await expect(note).toHaveCount(0);
  });

  test('две фразы: «Оставить как есть» убирает замечание', async ({ page }) => {
    const { field, note } = await openLetter(page, [BUDGET, LAST]);
    await expect(note).toContainText('В письме есть факты, которых нет в профиле:');
    await expect(note).toContainText('«Последнее место работы — „Ладога Логистик“»');
    await field.blur();
    await expectGates(page);
    await shot(page, '2-dve-frazy');
    await note.getByRole('button', { name: 'Оставить как есть' }).click();
    await expect(note).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Одобрить( письмо)?$/u }).first()).toBeFocused();
  });
});
