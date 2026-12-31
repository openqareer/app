import { expect, test } from '../fixtures/test';
import { openCareer } from './careerFixture';
import { expectGates } from './gates';

/** B1009: «Вакансии» у роли вне поиска открывает «Роли поиска», предупреждение — до сохранения. */
test('роль вне поиска: окно с отмеченной ролью и «раз в месяц» на Free', async ({ page }, info) => {
  await openCareer(page, '/app/career');
  await page.route('**/api/v1/candidate/billing/quotas', (route) =>
    route.fulfill({
      json: {
        data: {
          plan: 'free',
          unlimited: false,
          period: null,
          quotas: [],
          fitPercentLimit: null,
          ladder: {
            roles: { selected: 1, max: 1, canChange: true, changeAvailableFrom: null },
            manualFit: null,
            fitCalculations: null,
          },
        },
      },
    }),
  );
  const go = page.locator('button[aria-label^="Вакансии по роли"]:visible').first();
  await expect(go).toBeVisible();
  await expectGates(page);
  await info.attach('career', {
    body: await page.screenshot({ fullPage: true }),
    contentType: 'image/png',
  });
  await go.click();
  const dialog = page.getByRole('dialog', { name: 'Роли поиска' });
  await expect(dialog.getByText('На Free роль можно менять раз в месяц')).toBeVisible();
  await expect(dialog.getByRole('checkbox', { checked: true })).toHaveCount(1);
  await expect(dialog.getByRole('link', { name: 'Другие роли на Standard' })).toBeVisible();
  await info.attach('dialog', { body: await page.screenshot(), contentType: 'image/png' });
});
