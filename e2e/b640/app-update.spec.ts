import { expect, test } from '../fixtures/test';
import { mockAppWithUpdate } from './desktopUpdateFixture';
import { openCabinet } from './todayFixture';
import { openWideToday } from './todayWideFixture';

// B987: новую версию видно в рейке на любом экране, а сбой загрузки приложение переживает само.
test.skip(({ isMobile, viewport }) => isMobile || (viewport?.width ?? 0) < 1440, 'только десктоп');

test('B987: загрузка оборвалась — без нажатий доходит до «готово»', async ({ page }) => {
  await mockAppWithUpdate(page, { downloads: ['broken', 'done'] });
  await openWideToday(page);
  const icon = page.locator('.rail .upd');
  await expect(page.locator('.td-next .btn.is-primary')).toBeVisible();
  await expect(icon).toHaveCount(0);
  await page.clock.runFor(16_000);
  await expect(icon).toHaveClass('upd is-error');
  await expect(page.locator('.upd-plate')).toContainText('Не удалось загрузить обновление');
  await page.clock.runFor(80_000);
  await expect(icon).toHaveClass('upd is-ready');
  await expect(page.locator('.upd-plate')).toHaveText('Обновление готовоПерезапустить');
  await expect(page.locator('.b640 .is-primary:visible')).toHaveText(['Перезапустить']);
});

test('B987: автообновление выключено — значок «доступно» есть и на «Откликах»', async ({
  page,
}) => {
  await mockAppWithUpdate(page, { downloads: [62], autoUpdate: false });
  await openCabinet(page, '/app/responses');
  await expect(page.locator('.rail')).toBeVisible();
  await page.clock.runFor(16_000);
  const icon = page.getByRole('button', {
    name: 'Доступна новая версия. Нажмите, чтобы загрузить',
  });
  await icon.click();
  await expect(page.getByRole('button', { name: 'Загружается новая версия: 62 %' })).toBeVisible();
  await expect(page.locator('.upd-plate, .rimp')).toHaveCount(0);
});
