import { expect, test } from '../fixtures/test';
import { openV2Card, V2_ID } from './vacancyV2Fixture';

test('ссылка на компанию несёт открытую вакансию', async ({ page }) => {
  await openV2Card(page);
  const asked: string[] = [];
  page.on('request', (request) => {
    if (/\/b640\/companies\/[^/?]+/u.test(request.url())) asked.push(request.url());
  });
  await page.getByRole('link', { name: 'Ладога Логистик' }).first().click();
  await expect(page.locator('[data-b640-node="v10b"]')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('heading', { name: 'Ладога Логистик' })).toBeVisible();
  expect(new URL(page.url()).searchParams.get('vacancy')).toBe(V2_ID);
  await expect
    .poll(() => asked.some((url) => new URL(url).searchParams.get('vacancy') === V2_ID))
    .toBe(true);
});

test('закладка в карточке сразу видна в числе вкладки «Сохранённые»', async ({ page }) => {
  let starred = false;
  const application = () => ({
    id: 'app-1',
    clusterId: V2_ID,
    stage: 'saved',
    starred,
    version: starred ? 2 : 1,
    appliedAt: null,
  });
  await openV2Card(page);
  await page.route(/\/api\/v1\/candidate\/applications(\?|$)/u, (route) =>
    route.fulfill({
      json: {
        data: [application(), { ...application(), id: 'app-2', clusterId: 'other', starred: true }],
        meta: { total: 2, offset: 0, limit: 100 },
      },
    }),
  );
  await page.route(/\/api\/v1\/candidate\/applications\//u, (route) => {
    if (route.request().method() === 'GET') return route.fallback();
    starred = true;
    return route.fulfill({ json: { data: application() } });
  });
  const toList = page
    .getByRole('link', { name: 'Все вакансии' })
    .or(page.locator('.topbar').getByRole('link', { name: 'Назад' }));
  const tab = page.getByRole('link', { name: /^Сохранённые/u }).first();
  await toList.first().click();
  await expect(tab).toContainText('1');
  await page.goBack();
  await page.getByRole('button', { name: 'Сохранить вакансию' }).click();
  await expect(page.locator('[aria-pressed="true"]').first()).toBeVisible();
  await toList.first().click();
  await expect(tab).toContainText('2');
});
