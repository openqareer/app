import { execFileSync } from 'node:child_process';
import { expect, test } from './fixtures/test';

/** Страницу /reports собирает сервер, а в e2e его нет: готовый HTML печатает отдельный процесс. */
let html = '';
test.beforeAll(() => {
  html = execFileSync('node', ['--import', 'tsx', 'e2e/helpers/renderMarketReport.ts'], {
    encoding: 'utf8',
  });
});

for (const width of [280, 390, 1440]) {
  test(`отчёт о рынке не шире экрана на ${width}`, async ({ page }) => {
    await page.route('**/reports', (route) =>
      route.fulfill({
        contentType: 'text/html; charset=utf-8',
        body: html,
      }),
    );
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/reports');
    await expect(page.getByText(/181\s511\sисточников/u).first()).toBeVisible();
    // innerWidth растёт вместе со страницей на телефоне, поэтому сравнение с заданной шириной.
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(width);
  });
}
