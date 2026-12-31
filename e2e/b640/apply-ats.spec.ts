// B787: отклик на сайте работодателя целиком внутри приложения; команды окна имитируются.
import { expect, test, type Page } from '../fixtures/test';
import { CITIES, HOST, openAts as open } from './atsFixture';
import { expectGates } from './gates';

const SHOTS = process.env.B640_SHOTS;

const commands = (page: Page, name: string) =>
  page.evaluate(
    (command) =>
      (window as unknown as { __ats: { command: string; args: unknown }[] }).__ats.filter(
        (call) => call.command === command,
      ),
    name,
  );
// g06s: к отправке ведёт «Откликнуться» — закреплённая на 390, в правой колонке от 768.
const toSend = (page: Page) =>
  (page.viewportSize()?.width ?? 0) < 768
    ? page.locator('.ap-send .btn').click()
    : page.locator('.ap-w-send').getByRole('button', { name: 'Откликнуться' }).click();
const send = (page: Page) => page.getByRole('button', { name: 'Отправить отклик', exact: true });
const withForm = (page: Page) =>
  page.getByRole('button', { name: 'Отправить отклик с анкетой' }).locator('visible=true');

async function answerQuestion(page: Page): Promise<void> {
  const why = page.getByLabel('Why do you want to work here?');
  await why.fill('Продукт мне близок');
  await why.blur();
}

/** Экран не шире окна до 280 px, кнопки не ниже 44 px, одна главная кнопка. */
async function expectLayout(page: Page): Promise<void> {
  const size = page.viewportSize()!;
  for (const width of [size.width, 320, 280]) {
    await page.setViewportSize({ width, height: size.height });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth))
      .toBeLessThanOrEqual(0);
  }
  await page.setViewportSize(size);
  const main = page.locator('[data-b640-node="o02"]');
  // g06s на 390: блоки страницы с обводкой, главная — закреплённая или в открытом листе.
  const sheet = page.locator('.ap-sheet:not([hidden])');
  const primary =
    size.width >= 768
      ? main.locator('.btn.is-primary')
      : (await sheet.count())
        ? sheet.locator('.btn.is-primary')
        : main.locator('.ap-send .btn.is-primary');
  await expect(primary.locator('visible=true')).toHaveCount(1);
  if (size.width < 768) {
    for (const button of await main.locator('.actions .btn').locator('visible=true').all()) {
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
  }
}

const shot = async (page: Page, name: string, project: string) => {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${project}.png`, fullPage: true });
};

test.describe('B787: отклик на сайте работодателя в приложении', () => {
  test('анкета читается, известное стоит, одно нажатие отправляет отклик', async ({
    page,
  }, info) => {
    const calls = await open(page, 'form');
    // g06s: готовый ответ читается строкой, поле открывается по «Изменить».
    await expect(page.locator('.ap-q', { hasText: 'Full name' })).toContainText('Марина Соколова');
    await expect(page.getByText('processing of my personal data')).toHaveCount(0);
    await expect(page.getByText('Вернулись с сайта компании?')).toHaveCount(0);
    await expectLayout(page);
    await expectGates(page);
    await shot(page, 'form', info.project.name);
    await answerQuestion(page);
    await withForm(page).first().click();
    await expect(page.locator('.ap-parts')).toContainText(HOST);
    await page.getByText('Ответы · 3').click();
    await expect(page.locator('details .cb-item')).toHaveCount(3);
    await expect(page.locator('details .cb-list')).toContainText(
      'I consent to the processing of my personal data',
    );
    await expectLayout(page);
    await expectGates(page);
    await shot(page, 'ready', info.project.name);
    expect(await commands(page, 'ats_form_submit')).toHaveLength(0);
    await send(page).click();
    await expect(page.getByText(new RegExp(`^Отправлено .* · ${HOST}$`, 'u'))).toBeVisible();
    await expect(send(page)).toHaveCount(0);
    await expectLayout(page);
    await shot(page, 'sent', info.project.name);
    expect(await commands(page, 'ats_form_submit')).toHaveLength(1);
    const [fill] = await commands(page, 'ats_form_fill');
    expect(JSON.stringify(fill)).toContain('Марина Соколова.pdf');
    expect(await commands(page, 'ats_form_show')).toHaveLength(0);
    expect(calls.indexOf('consent')).toBeLessThan(calls.indexOf('consent result'));
    expect(calls).toContain('applied');
    expect(calls).toContain('form submitted');
  });

  test('B1018: письмо не одобрено — вечной загрузки и просьбы вставлять нет', async ({
    page,
  }, info) => {
    await open(page, 'letter', { approved: false });
    await expect(page.locator('[data-block="letter"]')).toBeVisible();
    await expect(page.getByText(/^Загружаем отклик/u)).toHaveCount(0);
    await expect(page.getByText('Резюме и письмо вставьте в форму на сайте')).toHaveCount(0);
    expect(await commands(page, 'ats_form_open')).toHaveLength(0);
    await expectLayout(page);
    await shot(page, 'unapproved', info.project.name);
  });

  test('«Отправка»: неотвеченный вопрос ведёт в анкету', async ({ page }, info) => {
    await open(page, 'send');
    await expect(page.getByRole('button', { name: 'Ответить · 1 вопрос' })).toBeVisible();
    await expect(send(page)).toHaveCount(0);
    await expectLayout(page);
    await expectGates(page);
    await shot(page, 'send', info.project.name);
    await page.getByRole('button', { name: 'Ответить · 1 вопрос' }).click();
    await expect(page.getByLabel('Why do you want to work here?')).toBeVisible();
  });

  test('поручение спрашивают один раз, затем отклик уходит', async ({ page }) => {
    const calls = await open(page, 'form', { mandate: false });
    await answerQuestion(page);
    await withForm(page).first().click();
    await send(page).click();
    // На 390 (B843) под поручением остаётся лист отправки: берём верхнее окно.
    const dialog = page.getByRole('dialog').last();
    await expect(dialog).toBeVisible();
    expect(await commands(page, 'ats_form_submit')).toHaveLength(0);
    await dialog.locator('.btn.is-primary').click();
    await expect(page.getByText(new RegExp(`^Отправлено .* · ${HOST}$`, 'u'))).toBeVisible();
    expect(calls.filter((call) => call === 'mandate')).toHaveLength(1);
  });

  test('без подтверждения второго нажатия нет', async ({ page }, info) => {
    const calls = await open(page, 'form', { outcome: 'unconfirmed' });
    await answerQuestion(page);
    await withForm(page).first().click();
    await send(page).click();
    await expect(page.getByText(`${HOST} не подтвердил отклик.`)).toBeVisible();
    await expect(send(page)).toHaveCount(0);
    await shot(page, 'unconfirmed', info.project.name);
    expect(calls).not.toContain('applied');
    expect(calls.some((call) => call.startsWith('queue'))).toBe(false);
  });

  test('код из письма вводится в приложении', async ({ page }, info) => {
    await open(page, 'form', { outcome: 'code' });
    await answerQuestion(page);
    await withForm(page).first().click();
    await send(page).click();
    const field = page.getByLabel('Код из письма на почте', { exact: true });
    await expect(field).toBeFocused();
    await expect(page.getByRole('heading', { name: 'На почту пришёл код' })).toBeVisible();
    for (const theme of ['light', 'dark'] as const) {
      await page
        .getByTestId('cabinet-b640')
        .evaluate((cabinet, value) => cabinet.setAttribute('data-theme', value), theme);
      await expectLayout(page);
      await expectGates(page);
      await shot(page, `code-${theme}`, info.project.name);
    }
    await field.fill('zzzz1111');
    await field.press('Enter');
    await expect(page.getByText('Неверный код')).toBeVisible();
    await expect(field).toBeFocused();
    await expectGates(page);
    await shot(page, 'code-wrong', info.project.name);
    await field.fill(' aB3d E9x0 ');
    await expect(field).toHaveValue('aB3dE9x0');
    await page.getByRole('button', { name: 'Подтвердить' }).click();
    await expect(page.getByText(new RegExp(`^Отправлено .* · ${HOST}$`, 'u'))).toBeVisible();
    expect(await commands(page, 'ats_form_code')).toHaveLength(2);
    expect(await commands(page, 'ats_form_submit')).toHaveLength(1);
    expect(await commands(page, 'ats_form_show')).toHaveLength(0);
  });

  test('B922: письмо уходит файлом, город выбирают до отправки', async ({ page }, info) => {
    await open(page, 'form', { letterForm: true });
    await answerQuestion(page);
    // Своей строки за кандидата не выбираем: в профиле «Berlin», в списке их два.
    await page.getByText(CITIES[0]!, { exact: true }).locator('visible=true').first().click();
    await shot(page, 'city', info.project.name);
    await withForm(page).first().click();
    const letter = page.locator('.ap-parts > li', { hasText: 'Письмо' });
    await expect(letter).toContainText('готово');
    await expect(page.getByText('нет поля для письма')).toHaveCount(0);
    await shot(page, 'letter-ready', info.project.name);
    await send(page).click();
    await expect(page.getByText(new RegExp(`^Отправлено .* · ${HOST}$`, 'u'))).toBeVisible();
    const [fill] = await commands(page, 'ats_form_fill');
    expect(JSON.stringify(fill)).toContain('Марина Соколова Cover Letter.pdf');
    expect(JSON.stringify(fill)).toContain(CITIES[0]);
  });

  test('B922: «Отправить отклик с анкетой» показывает отправку', async ({ page }) => {
    await open(page, 'form');
    await answerQuestion(page);
    await withForm(page).first().click();
    const title = page.getByRole('heading', { name: 'Всё одобрено — можно отправлять' });
    await expect(title).toBeInViewport();
    // На 390 карточка — лист со своим фокусом.
    if (page.viewportSize()!.width >= 768) await expect(title).toBeFocused();
    await expect(
      page.getByText(`На ${HOST} нет поля для письма, отклик уйдёт без него`),
    ).toBeVisible();
  });

  test('B922: сайт просит проверку — заполненная форма открыта сразу', async ({ page }, info) => {
    const calls = await open(page, 'form', { outcome: 'captcha' });
    await answerQuestion(page);
    await withForm(page).first().click();
    await shot(page, 'no-letter-place', info.project.name);
    await send(page).click();
    await expect(page.getByRole('heading', { name: 'Пройдите проверку' })).toBeVisible();
    await expect.poll(() => commands(page, 'ats_form_show')).toHaveLength(1);
    await expect(send(page)).toHaveCount(0);
    await expectLayout(page);
    await expectGates(page);
    await shot(page, 'captcha', info.project.name);
    expect(calls).not.toContain('applied');
  });

  test('B922: последнее нажатие за кандидатом — форма открыта, отклик ждёт в очереди', async ({
    page,
  }, info) => {
    const calls = await open(page, 'form', { outcome: 'captcha', unpressed: true });
    await answerQuestion(page);
    await withForm(page).first().click();
    await send(page).click();
    await expect(page.getByRole('heading', { name: 'Пройдите проверку' })).toBeVisible();
    await expect.poll(() => commands(page, 'ats_form_show')).toHaveLength(1);
    await expect.poll(() => calls).toContain(`queue captcha ${HOST}`);
    // Постановка в очередь экран с открытой формой не меняет.
    await expect(page.getByRole('heading', { name: 'Пройдите проверку' })).toBeVisible();
    await expect(send(page)).toHaveCount(0);
    await expectLayout(page);
    await expectGates(page);
    await shot(page, 'captcha-unpressed', info.project.name);
    expect(calls).not.toContain('applied');
  });

  test('капча до нажатия: отклик в очереди, всё готово для копирования', async ({ page }) => {
    const calls = await open(page, 'letter', { formState: 'captcha' });
    await toSend(page);
    await expect.poll(() => calls).toContain(`queue captcha ${HOST}`);
    await expect(page.getByRole('button', { name: 'Скопировать' }).first()).toBeVisible();
    expect(await commands(page, 'ats_form_submit')).toHaveLength(0);
  });

  test('сайт вне списка и веб: отклик встаёт в очередь', async ({ page }) => {
    const calls = await open(page, 'letter', { inApp: false, channel: 'site' });
    await toSend(page);
    await expect.poll(() => calls).toContain('queue other grinkod.example');
    await expect(page.getByRole('button', { name: 'Скопировать' }).first()).toBeVisible();
  });

  test('открытый адрес «Отправки» в очередь не ставит (Н2)', async ({ page }) => {
    const calls = await open(page, 'send', { inApp: false, channel: 'site' });
    await expect(page.getByRole('button', { name: 'Скопировать' }).first()).toBeVisible();
    expect(calls.some((call) => call.startsWith('queue'))).toBe(false);
  });

  for (const queued of ['other', 'captcha'] as const) {
    test(`отклик из очереди приложение заполняет и отправляет само (${queued})`, async ({
      page,
    }) => {
      const calls = await open(page, 'form', { queued });
      await answerQuestion(page);
      await withForm(page).first().click();
      await send(page).click();
      await expect(page.getByText(new RegExp(`^Отправлено .* · ${HOST}$`, 'u'))).toBeVisible();
      await expect.poll(() => calls).toContain('queue sent');
    });
  }

  for (const step of ['form', 'send']) {
    test(`B979: сайт не открылся, отклик на месте, «Попробовать снова» читает анкету (${step})`, async ({
      page,
    }, info) => {
      const calls = await open(page, step, { unopened: true });
      // На 390 «Отправка» — лист поверх страницы, под ним остаётся блок анкеты.
      const phone = (page.viewportSize()?.width ?? 0) < 768;
      const place =
        phone && step === 'send' ? page.getByRole('dialog', { name: 'Отправка' }) : page;
      const failed = place
        .getByText('Сайт работодателя не открылся из вашей сети. Отклик не отправлен.')
        .locator('visible=true');
      await expect(failed).toHaveCount(1);
      await expect(page.getByText('Вакансия закрыта')).toHaveCount(0);
      await shot(page, `unopened-${step}`, info.project.name);
      await expect(
        place.getByRole('link', { name: 'Открыть вакансию' }).locator('visible=true').first(),
      ).toBeVisible();
      await place
        .getByRole('button', { name: 'Попробовать снова' })
        .locator('visible=true')
        .first()
        .click();
      await expect(failed).toHaveCount(0);
      await expect.poll(() => commands(page, 'ats_form_open')).toHaveLength(2);
      expect(calls.filter((call) => /^(?:queue|applied)/u.test(call))).toEqual([]);
    });
  }
});
