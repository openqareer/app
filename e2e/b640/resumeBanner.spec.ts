import { expect, test } from '../fixtures/test';
import { openCareer } from './careerFixture';

test('плашка «Резюме прочитано» на 375: текст в одну строку, кнопки не слипаются с ним', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openCareer(page, '/app/career');
  await page.route('**/api/v1/candidate/resume', (route) =>
    route.fulfill({
      json: { data: { resume: null, draft: null, importReview: { pending: 2, hidden: false } } },
    }),
  );
  await page.goto('/app/career', { waitUntil: 'domcontentloaded' });
  const banner = page.locator('.rimp');
  await expect(banner).toBeVisible({ timeout: 15_000 });
  const text = (await banner.getByText('Резюме прочитано').boundingBox())!;
  const check = (await banner.getByRole('link', { name: 'Проверить факты' }).boundingBox())!;
  const hide = (await banner.getByRole('button', { name: 'Скрыть' }).boundingBox())!;
  expect(text.height).toBeLessThan(30);
  expect(check.y).toBeGreaterThanOrEqual(text.y + text.height);
  expect(hide.y).toBeCloseTo(check.y, 0);
  expect(hide.x).toBeGreaterThanOrEqual(check.x + check.width);
  if (process.env.B640_SHOTS) {
    await banner.screenshot({ path: `${process.env.B640_SHOTS}/rimp-375.png` });
  }
});
