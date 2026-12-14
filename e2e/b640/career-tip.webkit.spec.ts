import { expect, test } from '../fixtures/test';
import { openCareer, tipAloneLengths } from './careerFixture';

/**
 * s10 (B645-2, 24.11): в .app (системный WebKit) с длинным заголовком «Как посчитано»
 * уходило отдельной строкой под него. Значок держится за последнее слово.
 */
test.use({ browserName: 'webkit' });

// Только 1440: на 390 по макету career#rol-ne-vybrana значка у заголовка нет.
test('S10 1440: «Как посчитано» на строке последнего слова заголовка', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openCareer(page, '/app/career', { status: 'choosing_role', searchRoles: [] });
  const head = page.locator('[data-b640-state="s10"] .lead-head').first();
  await expect(head.locator('.lead-title')).toBeVisible();
  expect(await tipAloneLengths(head)).toEqual([]);
});
