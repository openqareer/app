import { expect, test } from '../fixtures/test';
import { expectGates } from './gates';
import { openDebrief as open, openVoices } from './debriefFixture';

test.describe('B751: «Разбор интервью» (I4)', () => {
  test('готовый разбор: вопросы с цитатой, договорённость, заметки; модель не зовётся', async ({
    page,
  }) => {
    const calls = await open(page, '/app/responses/r-arka/debrief', 'i04', 'ready');
    await expect(page.getByRole('heading', { name: 'Что спросили и как прошло' })).toBeVisible();
    await expect(page.locator('.lead-sub').first()).toHaveText(
      'Арка Холдинг · интервью 9 ноября · собеседник: Ирина Петрова',
    );
    await expect(page.getByText('Как снижали затраты на инфраструктуру').first()).toBeVisible();
    await expect(page.getByText('Ответ до пятницы').first()).toBeVisible();
    await expect(page.getByText('Ваши заметки').first()).toBeVisible();
    await expect(page.getByText(/доля речи/iu)).toHaveCount(0);
    expect(calls.filter((call) => call.startsWith('POST'))).toEqual([]);
    await expectGates(page);
  });

  test('расшифровка без разбора: один вызов модели, затем вопросы', async ({ page }) => {
    const calls = await open(page, '/app/responses/r-arka/debrief', 'i04', 'none', 'ready');
    await expect(page.getByText('Как снижали затраты на инфраструктуру').first()).toBeVisible();
    expect(calls.filter((call) => call === 'POST debrief/analysis')).toHaveLength(1);
  });

  test('сбой модели: меры и заметки на месте, «Повторить разбор» зовёт модель', async ({
    page,
  }) => {
    const calls = await open(page, '/app/responses/r-arka/debrief', 'i04', 'failed', 'ready');
    await expect(page.getByText('Разбор вопросов не получился.')).toBeVisible();
    await expect(page.getByText('Ваши заметки').first()).toBeVisible();
    await page.getByRole('button', { name: 'Повторить разбор' }).click();
    await expect(page.getByText('Как снижали затраты на инфраструктуру').first()).toBeVisible();
    expect(calls.filter((call) => call === 'POST debrief/analysis')).toHaveLength(1);
    await expectGates(page);
  });

  test('записи нет: на сайте — путь к загрузке файла', async ({ page }) => {
    await open(page, '/app/responses/r-arka/debrief', 'i04', 'none', 'none', false);
    await expect(page.getByText('Записи этого интервью ещё нет.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Загрузить запись' })).toHaveAttribute(
      'href',
      '/app/responses/r-arka/debrief/upload',
    );
  });
});

test.describe('B751: «Загрузка записи» (I4c)', () => {
  test('выбор файла и имя собеседника; записи в приложении на сайте нет', async ({ page }) => {
    await open(page, '/app/responses/r-arka/debrief/upload', 'i04c', 'none', 'none', false);
    await expect(page.getByText('Выбрать файл').first()).toBeVisible();
    await expect(page.getByLabel('Имя собеседника')).toHaveValue('Ирина Петрова');
    await expect(page.getByRole('link', { name: 'Записать интервью' })).toHaveCount(0);
    await expectGates(page);
  });

  test('до файла текущий шаг — «Запись или файл»; файл не прочитался — снова «Загрузите запись»', async ({
    page,
  }) => {
    // 390 (B844): строки шагов нет, вместо неё вкладки раздела.
    test.skip(true, 'строки шагов нет ни на 390, ни на 1440 (B849): вкладки раздела');
    await open(page, '/app/responses/r-arka/debrief/upload', 'i04c', 'none', 'none', false);
    const steps = page.getByRole('navigation', { name: 'Шаги' });
    await expect(steps.getByRole('link', { name: 'Запись или файл' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await page.locator('input[type="file"]').setInputFiles({
      name: 'interview.m4a',
      mimeType: 'audio/mp4',
      buffer: Buffer.from('not audio at all'),
    });
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Загрузите запись интервью');
    await expect(page.locator('.ls-err, [role="alert"]').first()).toBeVisible();
    await expect(steps.getByRole('link', { name: 'Запись или файл' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });
});

test.describe('B642: «Чей голос» после расшифровки файла (I4c)', () => {
  test('голоса делятся один раз; «Нет» — кандидат второй голос, имя у первого; подтверждение ведёт к разбору', async ({
    page,
  }) => {
    const calls = await openVoices(page);
    // 390 (B844, макет g24u): одна карточка, подписи через двоеточие, имя под списком.
    const narrow = true; // 390 и 1440 по макету g24u (B849)
    await expect(
      page.getByRole('heading', {
        name: narrow ? 'Отметьте, кто говорит' : 'Запись загружена. Отметьте, кто говорит',
      }),
    ).toBeVisible();
    const voices = narrow
      ? page.locator('[data-b640-node="i04c"] section.lead')
      : page.locator('section.mod', { hasText: 'Чей голос' });
    await expect(voices.locator('.ir-voice .row-title')).toHaveText(
      narrow ? ['Голос 1: это вы?', 'Голос 2: интервьюер'] : ['Голос 1 — это вы?', 'Голос 2'],
    );
    await expect(voices.locator('.ir-voice').first()).toContainText(
      '84 % речи · «Мы перенесли кластеры',
    );
    const confirm = voices.getByRole('button', { name: 'Подтвердить голоса' });
    for (const name of ['Да, это я', 'Нет']) {
      await expect(voices.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'false');
    }
    await expect(confirm).toBeDisabled();
    await expectGates(page);
    await voices.getByRole('button', { name: 'Да, это я' }).click();
    await expect(voices.locator('.ir-voice .row-title').nth(1)).toHaveText(
      narrow ? 'Голос 2: интервьюер' : 'Голос 2 — интервьюер',
    );
    await expect(confirm).toBeEnabled();
    await voices.getByRole('button', { name: 'Нет' }).click();
    await expect(voices.locator('.ir-voice .row-title').nth(1)).toHaveText(
      narrow ? 'Голос 2: это вы' : 'Голос 2 — это вы',
    );
    const nameHolder = narrow ? voices : voices.locator('.ir-voice').first();
    await expect(nameHolder.getByLabel('Имя собеседника')).toHaveValue('Ирина Петрова');
    await confirm.click();
    await expect(page.locator('[data-b640-node="i04"]')).toBeVisible();
    expect(calls.filter((call) => call.startsWith('POST /voices'))).toHaveLength(1);
    expect(calls).toContain('PUT /voices {"candidate":2}');
  });

  test('разбор до подтверждения голосов ведёт на «Чей голос» и модель не зовёт', async ({
    page,
  }) => {
    const calls = await openVoices(page, 'ready');
    // 390 (B844): строки шагов нет — на разбор приходят по адресу.
    await page.goto('/app/responses/r-arka/debrief');
    await expect(page).toHaveURL(/\/debrief\/upload$/u);
    await expect(
      page.getByRole('heading', {
        name: 'Отметьте, кто говорит',
      }),
    ).toBeVisible();
    await expect.poll(() => calls.filter((call) => call === 'GET /').length).toBeGreaterThan(2);
    await expect(page).toHaveURL(/\/debrief\/upload$/u);
    expect(calls.filter((call) => call.startsWith('POST /analysis'))).toEqual([]);
  });
});

test.describe('B642: запись разговоров выключена на сервере (до редакции 1.3)', () => {
  test('экраны разбора не открываются и сервер разбора не зовётся', async ({ page }) => {
    const calls = await open(
      page,
      '/app/responses/r-arka/debrief',
      'i04',
      'ready',
      'ready',
      true,
      false,
    );
    await expect(page.getByRole('heading', { name: 'Что спросили и как прошло' })).toHaveCount(0);
    expect(calls).toEqual([]);
  });
});
