import { expect, test, type Page } from '../fixtures/test';
import { openAccount } from './accountFixture';

/** Достижимость действий «Аккаунта» на 1440 и 390: видны, в окне по ширине, не закрыты чужим слоем. */
const PAGES: readonly (readonly [string, string])[] = [
  ['разделы', '/app/account'],
  ['подключения', '/app/account/connections'],
  ['уведомления', '/app/account/notifications'],
  ['вход и безопасность', '/app/account/security'],
  ['согласия и данные', '/app/account/data'],
  ['подписка', '/app/account/billing'],
  ['приложение', '/app/account/app'],
];

/** Основные действия экранов на 1440: [страница, название кнопки]. */
const NAMED_DESKTOP: readonly (readonly [string, RegExp])[] = [
  ['/app/account/security', /^Изменить$/u],
  ['/app/account/security', /Сменить пароль/u],
  ['/app/account/connections', /Подключить|Отключить/u],
  ['/app/account/billing', /тариф/iu],
  ['/app/account/data', /Скачать мои данные/u],
];

async function openPage(page: Page, path: string): Promise<void> {
  await openAccount(page, path);
  await page.locator('.b640 .page.set-page').first().waitFor({ state: 'visible' });
}

async function expectControlsReachable(page: Page): Promise<void> {
  const controls = page.locator('.b640 .page.set-page :is(button, a[href]):visible');
  const count = await controls.count();
  expect(count).toBeGreaterThan(0);
  const viewport = page.viewportSize()!;
  for (let i = 0; i < count; i += 1) {
    const control = controls.nth(i);
    await control.scrollIntoViewIfNeeded();
    const box = await control.boundingBox();
    expect(box, `control ${i} has a box`).not.toBeNull();
    expect(box!.x, `control ${i} left edge`).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width, `control ${i} right edge`).toBeLessThanOrEqual(viewport.width);
    // В середину окна: у края кнопка законно уезжает под шапку или нижнее меню.
    const cover = await control.evaluate((element) => {
      element.scrollIntoView({ block: 'center' });
      const rect = element.getBoundingClientRect();
      const top = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
      if (top === null || element.contains(top) || top.contains(element)) return null;
      return `«${element.textContent?.trim()}» под ${top.tagName}.${top.className}`;
    });
    expect(cover, `control ${i} is not covered`).toBeNull();
  }
}

test.describe('Аккаунт: действия достижимы', () => {
  for (const [title, path] of PAGES) {
    test(`${title}: все кнопки и ссылки в окне и не закрыты`, async ({ page }) => {
      await openPage(page, path);
      await expectControlsReachable(page);
    });
  }

  test('выход из аккаунта виден на каждом экране 1440 и на списке разделов 390', async ({
    page,
  }, testInfo) => {
    const phone = testInfo.project.name === 'mobile-390';
    for (const [, path] of phone ? PAGES.slice(0, 1) : PAGES) {
      await openPage(page, path);
      await expect(page.getByRole('button', { name: 'Выйти из аккаунта' }).first()).toBeVisible();
    }
  });

  test('основные действия экранов есть на 1440', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile-390', 'только 1440');
    for (const [path, name] of NAMED_DESKTOP) {
      await openPage(page, path);
      // Действие может быть ссылкой: «Сменить тариф» ведёт на экран тарифов (#1700).
      const action = page.getByRole('button', { name }).or(page.getByRole('link', { name }));
      await expect(action.first(), `${path} ${String(name)}`).toBeVisible();
    }
  });
});
