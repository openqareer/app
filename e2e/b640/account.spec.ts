import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { openAccount } from './accountFixture';
import { expectGates } from './gates';

const SHOTS = process.env.B640_SHOTS;

test.describe('B661: «Аккаунт» нового кабинета, часть 1', () => {
  test('n00: разделы аккаунта ведут в свои экраны', async ({ page }) => {
    await openAccount(page, '/app/account');
    const screen = page.locator('[data-b640-node="n00"]');
    if ((page.viewportSize()?.width ?? 0) >= 768) {
      // B830 (К8): от 768 px «Аккаунт» — боковая карточка разделов и «Подключения» справа.
      await expect(page.locator('.acc-nav a[aria-current="page"]')).toHaveText('Подключения');
      await expect(page.locator('.acc-nav a')).toHaveText([
        'Подключения',
        'Уведомления',
        'Вход и безопасность',
        'Согласия и данные',
        'Подписка и оплата',
        'Приложение',
      ]);
      await expect(screen.locator('.set-h')).toHaveText('Подключено 2 из 4');
      await page.locator('.acc-nav a', { hasText: 'Вход и безопасность' }).click();
      await expect(page).toHaveURL(/\/app\/account\/security$/u);
      return;
    }
    // Макет n00 (B645): «Назад: Сегодня» — в пути на 1440, в шапке на 390.
    await expect(screen).toHaveCSS('padding-top', '8px');
    const phone = (page.viewportSize()?.width ?? 0) < 768;
    const back = page.locator(phone ? '.topbar .mob-back' : '.crumbs .crumb-back');
    await expect(back).toHaveAccessibleName('Назад: Сегодня');
    await expect(page.locator('.topbar h1')).toHaveCSS('font-size', phone ? '16px' : '20px');
    const links = screen.locator('a.acx-row');
    await expect(links.locator('.acx-t')).toHaveText([
      'Подключения',
      'Уведомления',
      'Вход и безопасность',
      'Согласия и данные',
      'Подписка и оплата',
      'Приложение',
    ]);
    await expect(links.nth(0).locator('.acx-s')).toHaveText('hh.ru подключён');
    await expect(links.nth(4).locator('.acx-s')).toHaveText('Pro');
    await expect(screen.getByRole('button', { name: 'Выйти из аккаунта' })).toBeVisible();
    await expectGates(page);
    await links.nth(0).click();
    await expect(page).toHaveURL(/\/app\/account\/connections$/u);
    await expect(page.locator('[data-b640-node="n03"]')).toBeVisible();
  });

  test('n03: подключения и отключение площадки на месте', async ({ page }) => {
    const calls = await openAccount(page, '/app/account/connections');
    const screen = page.locator('[data-b640-node="n03"]');
    const phone = (page.viewportSize()?.width ?? 0) < 768;
    if (phone) {
      // B843 (g34): на телефоне сначала список, действия — по нажатию на строку.
      await expect(screen.locator('.cnx-h')).toHaveText('Подключено 2 из 4');
      await expectGates(page);
      await screen.locator('.cnx-row', { hasText: 'hh.ru' }).click();
    }
    await expect(screen.locator('.set-h')).toHaveText('Подключено 2 из 4');
    await expect(screen.locator('.cn-row .set-t')).toHaveText([
      'Почта',
      'hh.ru',
      'LinkedIn',
      'Telegram',
    ]);
    await expectGates(page);
    await screen.getByRole('button', { name: 'Отключить hh.ru' }).click();
    const confirm = page.getByRole('dialog', { name: 'Отключить hh.ru?' });
    await expect(confirm).toBeVisible();
    await expectGates(page);
    await confirm.getByRole('button', { name: /^Отключить/u }).click();
    await expect(screen.locator('.set-h')).toHaveText('Подключено 1 из 4');
    await expect(confirm).toHaveCount(0);
    expect(calls.disconnected).toEqual(['hh']);
    await screen.getByRole('link', { name: 'Подключить Telegram' }).click();
    await expect(page).toHaveURL(/\/app\/account\/notifications$/u);
  });

  test('n03: вход в hh.ru истёк — предупреждение в строке hh', async ({ page }) => {
    await openAccount(page, '/app/account/connections');
    await page.route('**/api/v1/candidate/b640/hh/session', (route) =>
      route.fulfill({ json: { data: { expired: true, since: '2026-11-19T10:00:00.000Z' } } }),
    );
    await page.reload({ waitUntil: 'domcontentloaded' });
    const screen = page.locator('[data-b640-node="n03"]');
    if ((page.viewportSize()?.width ?? 0) < 768) {
      await screen.locator('.cnx-row', { hasText: 'вход истёк' }).click();
    }
    const hh = screen.locator('.cn-row').nth(1);
    // g39z: на телефоне — одна подпись «имя · вход истёк».
    if ((page.viewportSize()?.width ?? 0) < 768) {
      await expect(hh.locator('.set-v')).toHaveText(/вход истёк$/u);
    } else {
      await expect(hh.locator('.set-v.is-warn')).toHaveText('вход истёк');
    }
    await expect(hh.getByRole('button', { name: 'Отключить hh.ru' })).toBeVisible();
    await expectGates(page);
  });

  test('n02: переключатель сохраняется, Telegram привязывается на месте', async ({
    page,
  }, testInfo) => {
    const calls = await openAccount(page, '/app/account/notifications');
    const screen = page.locator('[data-b640-node="n02"]');
    await expect(screen.locator('.set-mx.is-head .set-ch')).toHaveText([
      'Приложение',
      'Почта',
      'Telegram',
    ]);
    await expect(screen.locator('.set-mx:not(.is-head)')).toHaveCount(7);
    await expect(screen.locator('.set-mx:not(.is-head) .set-t').first()).toHaveText('Приглашения');
    await expectGates(page);
    const invitations = screen.getByRole('switch', { name: 'Приглашения: Почта' });
    await expect(invitations).toBeChecked();
    await invitations.uncheck();
    await expect.poll(() => calls.invitationWrites).toBe(1);
    await expect(invitations).not.toBeChecked();
    expect(calls.preferenceWrites).toBe(0);
    const digest = screen.getByRole('switch', { name: 'Итоги недели: Приложение' });
    await expect(digest).not.toBeChecked();
    await digest.check();
    await expect.poll(() => calls.preferenceWrites).toBe(1);
    await expect(digest).toBeChecked();

    await screen.getByRole('switch', { name: /Ответы: Telegram — подключить/u }).click();
    // g35b: на телефоне ожидание — кнопка «Открыть бота» над навигацией.
    const phone = testInfo.project.name === 'mobile-390';
    const waiting = screen.locator(phone ? '.act-dock' : 'p.set-res', {
      hasText: phone ? 'Открыть бота' : 'Ждём подтверждения в Telegram',
    });
    await expect(waiting).toBeVisible();
    await expect(waiting.getByRole('link', { name: 'Открыть бота' })).toHaveAttribute(
      'href',
      'https://t.me/openqareer_bot?start=mock-code',
    );
    await expectGates(page);
    const linked = screen.locator('p.set-res', { hasText: 'Telegram · @msokolova_dev' });
    await expect(linked).toBeVisible({ timeout: 10_000 });
    await expect(screen.getByRole('switch', { name: 'Ответы: Telegram' })).toBeVisible();
    await linked.getByRole('button', { name: 'Отвязать' }).click();
    await expect(
      screen.getByRole('switch', { name: /Ответы: Telegram — подключить/u }),
    ).toBeVisible();
    expect(calls.linkRequests).toBe(1);
    await expect(screen).not.toContainText(/пока недоступно/iu);

    const how = screen.getByRole('radiogroup', { name: 'Как часто' });
    await expect(how.getByRole('radio', { name: 'Сразу' })).toBeChecked();
    await how.getByRole('radio', { name: 'Раз в день' }).check();
    await expect.poll(() => calls.deliveryWrites.length).toBe(1);
    await expect(how.getByRole('radio', { name: 'Раз в день' })).toBeChecked();
    const hide = screen.getByRole('switch', { name: /Не показывать название компании/u });
    await hide.check();
    await expect
      .poll(() => calls.deliveryWrites.at(-1))
      .toEqual({ frequency: 'daily', hideCompany: true });
    await expect(hide).toBeChecked();
    await expectGates(page);
  });

  test('n04: смена пароля на месте, устройства, выход', async ({ page }, testInfo) => {
    const calls = await openAccount(page, '/app/account/security');
    const screen = page.locator('[data-b640-node="n04"]');
    await expect(screen.locator('.set-h')).toHaveText([
      'Почта и имя',
      'Вход',
      /^Устройства · \d+$/u,
    ]);
    await expect(screen).not.toContainText(/Двухфакторная|Touch ID/u);
    await expectGates(page);
    await screen.getByRole('button', { name: 'Сменить пароль' }).click();
    const form = screen.locator('form.c5-form');
    await form.getByLabel('Текущий пароль').fill('test-current-1');
    await form.getByLabel('Новый пароль', { exact: true }).fill('test-next-12345');
    await form.getByLabel('Повторите новый пароль').fill('test-next-1234');
    await expect(form.locator('.set-res.is-err')).toHaveText('Пароли не совпадают');
    await expect(form.getByRole('button', { name: 'Сохранить пароль' })).toBeDisabled();
    // g36b: на 390 форма раскрыта под «Паролем», кнопка по макету ниже линии 700.
    await expectGates(
      page,
      testInfo.project.name === 'mobile-390'
        ? { only: ['primary_pinned', 'spacing', 'modal_fit', 'row_actions', 'field_height'] }
        : {},
    );
    await form.getByLabel('Повторите новый пароль').fill('test-next-12345');
    await form.getByRole('button', { name: 'Сохранить пароль' }).click();
    const saved = testInfo.project.name === 'mobile-390' ? '.stx-ban' : '.res-row';
    await expect(screen.locator(saved)).toHaveText('Пароль изменён');
    await expect(form).toHaveCount(0);
    expect(calls.passwordChanges).toBe(1);
    // На 1440 «Выйти из аккаунта» есть и в боковой карточке, и в ряду «Устройств» (макет account.html).
    await expect(screen.getByRole('button', { name: 'Выйти из аккаунта' }).last()).toBeVisible();
  });

  test('вкладки аккаунта: текущая отмечена, на 390 «Назад» ведёт к разделам', async ({
    page,
  }, testInfo) => {
    await openAccount(page, '/app/account/security');
    if (testInfo.project.name === 'mobile-390') {
      await page.locator('.b640 .mob-back').click();
      await expect(page).toHaveURL(/\/app\/account$/u);
      return;
    }
    const tabs = page.locator('.b640 nav.acc-nav a');
    await expect(tabs.filter({ hasText: 'Вход и безопасность' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await tabs.filter({ hasText: 'Подключения' }).click();
    await expect(page.locator('[data-b640-node="n03"]')).toBeVisible();
  });

  test('снимки «Аккаунта»: 1440, 1176, 390, светлая и тёмная', async ({ page }, testInfo) => {
    test.skip(
      !SHOTS || testInfo.project.name !== 'desktop-1440',
      'снимки снимаются по запросу: B640_SHOTS=1',
    );
    test.setTimeout(240_000);
    mkdirSync('.s13-shots', { recursive: true });
    const views = [
      ['n00', '/app/account'],
      ['n03', '/app/account/connections'],
      ['n02', '/app/account/notifications'],
      ['n04', '/app/account/security'],
    ] as const;
    for (const theme of ['light', 'dark']) {
      await page.addInitScript(
        (value) => window.localStorage.setItem('oq_b640_theme', value),
        theme,
      );
      for (const [name, path] of views) {
        for (const [width, height] of [
          [1440, 900],
          [1176, 900],
          [390, 844],
        ]) {
          await page.unrouteAll({ behavior: 'ignoreErrors' });
          await page.setViewportSize({ width, height });
          await openAccount(page, path);
          await page.screenshot({ path: `.s13-shots/${name}-${width}-${theme}.png` });
        }
      }
      await page.unrouteAll({ behavior: 'ignoreErrors' });
      await page.setViewportSize({ width: 1440, height: 900 });
      await openAccount(page, '/app/account/security');
      await page.getByRole('button', { name: 'Сменить пароль' }).click();
      await page.screenshot({ path: `.s13-shots/n04b-1440-${theme}.png` });
      await page.unrouteAll({ behavior: 'ignoreErrors' });
      await openAccount(page, '/app/account/connections');
      await page.getByRole('button', { name: 'Отключить hh.ru' }).click();
      await page.screenshot({ path: `.s13-shots/n03f-1440-${theme}.png` });
    }
  });
});
