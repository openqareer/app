import { expect, test } from '../fixtures/test';
import { openCareer } from './careerFixture';

/**
 * B940 (прод 30.12): после смены ролей подборка считается около минуты. Прежний список остаётся
 * на экране, «собираем» само сменяется новым списком.
 */
test('после смены ролей «Карьера» держит прежний список и сама дочитывает новый', async ({
  page,
}) => {
  await openCareer(page, '/app/career');
  const s09 = page.locator('[data-b640-node="s09"]');
  await expect(s09.getByRole('heading', { name: /Роли по вашему опыту/u })).toBeVisible();

  let ready = false;
  let asked = 0;
  await page.route(
    (url) => url.pathname.endsWith('/candidate/role-hypotheses'),
    (route) => {
      asked += 1;
      if (ready) return route.fallback();
      const meta = { building: true, retryAfterMs: 500 };
      return route.fulfill({ json: { data: null, meta } });
    },
  );

  await s09.getByRole('button', { name: 'Сменить роли' }).click();
  const dialog = page.getByRole('dialog', { name: 'Роли поиска' });
  await dialog.getByLabel(/Директор по разработке/u).check();
  await dialog.getByRole('button', { name: 'Искать в 2 ролях' }).click();
  await expect(page).toHaveURL(/\/app\/vacancies/u);
  await page.goBack();

  await expect.poll(() => asked).toBeGreaterThan(2);
  await expect(s09.getByRole('heading', { name: /Роли по вашему опыту/u })).toBeVisible();
  await expect(s09.getByRole('status', { name: 'Подбираем роли' })).toHaveCount(0);
  await expect(s09.getByText('Роли не загрузились.')).toHaveCount(0);

  ready = true;
  const before = asked;
  await expect.poll(() => asked).toBeGreaterThan(before);
  await page.waitForTimeout(1_500);
  // Готовый список получен: экран больше не спрашивает.
  const settled = asked;
  await page.waitForTimeout(1_500);
  expect(asked).toBe(settled);
  await expect(s09.getByRole('heading', { name: /Роли по вашему опыту/u })).toBeVisible();
});
