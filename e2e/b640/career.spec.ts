import { mkdirSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '../fixtures/test';
import { openCareer, tipAloneLengths, type CareerOptions } from './careerFixture';
import { expectGates } from './gates';

const SHOTS = process.env.B640_SHOTS;
/** Узел адреса без варианта или вариант экрана (s10 на корне при «Ищу, кем работать», c10). */
const node = (page: Page, code: string) =>
  page.locator(`[data-b640-node="${code}"]:not([data-b640-state]), [data-b640-state="${code}"]`);
const desk = (page: Page) => page.viewportSize()!.width >= 768;

/** Роль поиска в полосе: на 1440 — скрытый заголовок, на 390 — плитка под «Ваши роли» (макет v2). */
async function expectRole(page: Page, screen: Locator, title: string): Promise<void> {
  if (desk(page)) {
    await expect(screen.locator('#role-title')).toHaveText(title);
    return;
  }
  await expect(screen.locator('#role-title')).toHaveText('Ваши роли');
  await expect(screen.locator('.cr-role-l')).toContainText(title);
}

test.describe('B653: «Карьера» — роли и условия поиска', () => {
  test('S9: «Ваши роли», роли по опыту, условия и проверка навыков на одной странице; гейты', async ({
    page,
  }) => {
    await openCareer(page, '/app/career');
    const screen = node(page, 's09');
    await expectRole(page, screen, 'Руководитель разработки');
    if (!desk(page)) {
      await expect(screen.getByRole('link', { name: 'Смотреть вакансии' })).toBeVisible();
    }
    await expect(screen.getByText(/по подборке за/u)).toHaveCount(0);
    await expect(screen.getByText(/6 вопросов по роли\./u)).toBeVisible();
    await expect(screen.getByRole('heading', { name: 'Условия поиска' })).toBeVisible();
    await expect(
      screen.getByRole('link', { name: desk(page) ? 'Релокация' : /^Другой город или страна/u }),
    ).toBeVisible();
    // На 390 роль поиска уже в «Ваших ролях»: в списке только остальные (макет «· 7»).
    await expect(
      screen.getByRole('heading', {
        name: new RegExp(`Роли по вашему опыту · ${desk(page) ? 5 : 4}`, 'u'),
      }),
    ).toBeVisible();
    const list = desk(page) ? screen.locator('.cr-rt-r') : screen.locator('.c9-acc');
    await expect(list).toHaveCount(desk(page) ? 5 : 3);
    await expectGates(page);
    // Гейты меняют размер окна: курсор мог остаться над ⓘ, и подсказка закрывает строки.
    await page.mouse.move(0, 0);
    if (desk(page)) {
      await expect(list.first()).toContainText('380–520 тыс. ₽');
      // B726: ссылка несёт роль и «Дату: 30 дней» в «Подборку» — строки числа роли.
      await expect(
        screen.getByRole('link', { name: 'Вакансии по роли «Руководитель разработки»' }),
      ).toHaveAttribute(
        'href',
        '/app/vacancies?role=%D0%A0%D1%83%D0%BA%D0%BE%D0%B2%D0%BE%D0%B4%D0%B8%D1%82%D0%B5%D0%BB%D1%8C+%D1%80%D0%B0%D0%B7%D1%80%D0%B0%D0%B1%D0%BE%D1%82%D0%BA%D0%B8&date=30',
      );
      await expect(list.last()).toContainText('нет данных о зарплатах');
      await expect(list.nth(2)).toContainText('600–750 тыс. ₽');
    }
  });

  test('B737: роль поиска на английском — по-русски в полосе и в выборе ролей', async ({
    page,
  }) => {
    await openCareer(page, '/app/career', {
      searchRoles: ['Chief Operating Officer'],
      titlesRu: { 'Chief Operating Officer': 'Операционный директор (COO)' },
    });
    const screen = node(page, 's09');
    await expectRole(page, screen, 'Операционный директор (COO)');
    if (desk(page)) {
      await screen.getByRole('button', { name: 'Ещё 1 роль' }).click();
      await expect(screen.locator('.cr-rt-r').last()).toContainText('Операционный директор (COO)');
    }
    await expect(page.getByText('Chief Operating Officer')).toHaveCount(0);
  });

  test('S9: крестик скрывает предложение, «Отменить» возвращает', async ({ page }) => {
    await openCareer(page, '/app/career');
    const strip = page.locator('.sk-strip');
    await strip.getByRole('button', { name: 'Скрыть предложение' }).click();
    await expect(strip).toHaveCount(0);
    await page.getByRole('button', { name: 'Отменить' }).click();
    await expect(strip).toBeVisible();
  });

  test('S9c: роли поиска — отметить вторую, «Искать» сохраняет и ведёт к вакансиям', async ({
    page,
  }) => {
    const calls = await openCareer(page, '/app/career');
    await node(page, 's09').getByRole('button', { name: 'Сменить роли' }).click();
    const dialog = page.getByRole('dialog', { name: 'Роли поиска' });
    await expect(dialog.getByLabel(/Руководитель разработки/u)).toBeChecked();
    await expectGates(page, { only: ['modal_fit'] });
    await dialog.getByLabel(/Директор по разработке/u).check();
    if (page.viewportSize()!.width < 768) {
      // Макет s09c на 390: подвал `rs-foot`, «Искать» и «Отмена» столбцом во всю ширину, шаг 12.
      const search = await dialog.getByRole('button', { name: 'Искать в 2 ролях' }).boundingBox();
      const cancel = await dialog.getByRole('button', { name: 'Отмена' }).boundingBox();
      expect(Math.round(search!.width)).toBe(356);
      expect(Math.round(cancel!.width)).toBe(356);
      expect(Math.round(cancel!.x)).toBe(Math.round(search!.x));
      expect(Math.round(cancel!.y - search!.y - search!.height)).toBe(12);
    }
    await dialog.getByRole('button', { name: 'Искать в 2 ролях' }).click();
    await expect(page).toHaveURL(/\/app\/vacancies$/u);
    expect(calls.campaigns).toEqual([
      expect.objectContaining({ roles: ['Руководитель разработки', 'Директор по разработке'] }),
    ]);
  });

  test('B940: тринадцать ролей сохраняются, снятая уходит отдельным списком, без географии', async ({
    page,
  }) => {
    const titles = [
      'Руководитель разработки',
      ...Array.from({ length: 12 }, (_, index) => `Руководитель направления ${index + 1}`),
    ];
    const calls = await openCareer(page, '/app/career', { searchRoles: titles });
    await node(page, 's09').getByRole('button', { name: 'Сменить роли' }).click();
    const dialog = page.getByRole('dialog', { name: 'Роли поиска' });
    await expect(dialog.getByRole('checkbox', { checked: true })).toHaveCount(13);
    await expectGates(page, { only: ['modal_fit'] });
    if (SHOTS) {
      mkdirSync(SHOTS, { recursive: true });
      await page.screenshot({ path: `${SHOTS}/roli-13-${page.viewportSize()!.width}.png` });
    }
    await dialog.getByLabel('Руководитель направления 12').uncheck();
    await dialog.getByRole('button', { name: 'Искать в 12 ролях' }).click();
    await expect(page).toHaveURL(/\/app\/vacancies$/u);
    expect(calls.campaigns).toEqual([
      { roles: titles.slice(0, 12), removedRoles: ['Руководитель направления 12'] },
    ]);
  });

  test('B863: «Искать в роли <длинное название>» переносится, лист не шире экрана на 390 и 280', async ({
    page,
  }) => {
    const title = 'Руководитель направления разработки облачных платформ и инфраструктуры';
    await openCareer(page, '/app/career', { searchRoles: [title] });
    for (const width of desk(page) ? [page.viewportSize()!.width] : [390, 280]) {
      await page.setViewportSize({ width, height: 800 });
      await node(page, 's09').getByRole('button', { name: 'Сменить роли' }).click();
      const dialog = page.getByRole('dialog', { name: 'Роли поиска' });
      const search = dialog.getByRole('button', { name: `Искать в роли ${title}` });
      await expect(search).toBeVisible();
      const fits = await search.evaluate((node) => {
        const box = node.getBoundingClientRect();
        const sheet = node.closest('[role="dialog"]')!.getBoundingClientRect();
        return {
          clipped: node.scrollWidth > node.clientWidth,
          inSheet: box.left >= sheet.left - 1 && box.right <= sheet.right + 1,
          sheetInScreen: sheet.left >= 0 && sheet.right <= window.innerWidth,
        };
      });
      expect(fits).toEqual({ clipped: false, inSheet: true, sheetInScreen: true });
      await dialog.getByRole('button', { name: 'Отмена' }).click();
    }
  });

  test('S9c: снять все отметки — искать нечего; «Сравнить роли» ведёт на S10', async ({ page }) => {
    await openCareer(page, '/app/career');
    await node(page, 's09').getByRole('button', { name: 'Сменить роли' }).click();
    const dialog = page.getByRole('dialog', { name: 'Роли поиска' });
    await dialog.getByLabel(/Руководитель разработки/u).uncheck();
    await expect(dialog.getByRole('button', { name: 'Искать' })).toBeDisabled();
    await dialog.getByRole('link', { name: 'Сравнить роли' }).click();
    await expect(
      node(page, 's10').getByRole('heading', { level: 2, name: /Кем вы можете работать/u }),
    ).toHaveText('Кем вы можете работать');
  });

  test('S10 на корне при «Ищу, кем работать»: сравнение, проверка навыков, свои роли; гейты', async ({
    page,
  }) => {
    const options: CareerOptions = { status: 'choosing_role', searchRoles: [] };
    const calls = await openCareer(page, '/app/career', options);
    const screen = node(page, 's10');
    await expect(screen).toHaveAttribute('data-b640-node', 's09');
    if (desk(page)) {
      await expect(screen.locator('.cr-role .r2-pick')).toHaveCount(3);
      // v2: три карточки ролей равной ширины.
      const widths = await screen
        .locator('.cr-role')
        .evaluateAll((cells) => cells.map((cell) => cell.getBoundingClientRect().width));
      expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);
    }
    // B645-2: «Как посчитано» на строке последнего слова заголовка (на 390 такого заголовка нет).
    if (desk(page)) {
      const head = await screen
        .locator('.lead-head')
        .first()
        .evaluate((el) => {
          const title = el.querySelector('.lead-title')!.getClientRects();
          const tip = el.querySelector('.tip')!.getBoundingClientRect();
          const last = title[title.length - 1];
          return { tipMid: tip.top + tip.height / 2, top: last.top, bottom: last.bottom };
        });
      expect(head.tipMid).toBeGreaterThanOrEqual(head.top);
      expect(head.tipMid).toBeLessThanOrEqual(head.bottom);
    }
    await expectGates(page);
    // Гейты меняют размер окна: курсор мог остаться над ⓘ, и подсказка закрывает строки.
    await page.mouse.move(0, 0);
    await screen
      .getByRole('button', { name: desk(page) ? 'Назвать свою' : /Нет вашей роли/u })
      .click();
    await screen.getByLabel('Своя роль').fill('Архитектор решений');
    await screen.getByRole('button', { name: 'Добавить роль' }).click();
    await expect(page.getByText('Роль «Архитектор решений» добавлена в поиск')).toBeVisible();
    expect(calls.ownRoles).toEqual([{ action: 'add', title: 'Архитектор решений' }]);
  });

  test('B645-2: длинный заголовок S10 — «Как посчитано» на строке последнего слова', async ({
    page,
  }) => {
    test.skip(!desk(page), 'на 390 экран без этого заголовка');
    await openCareer(page, '/app/career', { status: 'choosing_role', searchRoles: [] });
    const head = node(page, 's10').locator('.lead-head').first();
    await expect(head.locator('.lead-title')).toBeVisible();
    const alone = await tipAloneLengths(head);
    expect(alone).toEqual([]);
  });

  test('B764: «Проверить вторую роль» не называет роль — C04 сам берёт роль, проверку которой можно начать', async ({
    page,
  }) => {
    test.skip((page.viewportSize()?.width ?? 0) >= 768, 'на 1440 по макету g11 ссылки нет');
    await openCareer(page, '/app/career/roles', {
      searchRoles: ['Технический продакт-менеджер', 'Директор по разработке'],
    });
    if (!desk(page)) {
      // На 390 ссылка лежит в раскрытой карточке роли.
      const toggles = node(page, 's10').getByRole('button', { name: /^Раскрыть:/u });
      await expect(toggles.first()).toBeVisible();
      for (const toggle of await toggles.all()) await toggle.click();
    }
    const link = node(page, 's10').getByRole('link', { name: 'Проверить вторую роль' }).first();
    await expect(link).toHaveAttribute('href', '/app/career/skills');
  });

  test('B645-2: проверка под другим названием не попадает в столбец этой роли', async ({
    page,
  }) => {
    await openCareer(page, '/app/career/roles', {
      searchRoles: ['Директор по разработке', 'Руководитель разработки'],
      roleAliases: { 'Директор по разработке': ['Head of Engineering'] },
      checkedRoles: [
        {
          roleTitle: 'Head of Engineering',
          roleTitleRu: 'Руководитель направления разработки',
          completedAt: '2026-11-22',
          confirmedSkills: ['Найм', 'Бюджет', 'Управление командой'],
          skillCount: 5,
        },
      ],
    });
    const screen = node(page, 's10');
    await expect(screen.getByText(/пройдена для/u)).toHaveCount(0);
  });

  test('S10: «Искать в роли» сохраняет отмеченную роль', async ({ page }) => {
    const calls = await openCareer(page, '/app/career/roles', { searchRoles: [] });
    await node(page, 's10')
      .getByRole('button', { name: /Искать в роли Руководитель разработки|Смотреть вакансии/u })
      .click();
    await expect(page).toHaveURL(/\/app\/vacancies$/u);
    expect(calls.campaigns).toEqual([
      expect.objectContaining({ roles: ['Руководитель разработки'] }),
    ]);
  });

  test('C10 по макету career-conditions: форма в карточке 820, деньги сохраняются, «Вернуть прежнее»', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-1440', 'макет снят на 1440');
    const calls = await openCareer(page, '/app/career?view=conditions');
    const screen = node(page, 'c10');
    const card = await screen.locator('.cc-form').boundingBox();
    expect(Math.round(card?.width ?? 0)).toBe(820);
    expect(Math.round(card?.x ?? 0)).toBe(Math.round((76 + 1440 - 820) / 2));
    await expectGates(page);
    await page.mouse.move(0, 0);
    const field = screen.getByLabel('Деньги от, ₽ в месяц на руки');
    await expect(field).toHaveValue('500 000');
    await field.fill('пятьсот');
    await screen.getByRole('button', { name: 'Сохранить условия' }).click();
    await expect(screen.getByText('Введите сумму цифрами')).toBeVisible();
    await field.fill('550 000');
    await screen.getByRole('button', { name: 'Сохранить условия' }).click();
    await expect(screen.getByRole('button', { name: 'Вернуть прежнее' })).toBeVisible();
    await screen.getByRole('button', { name: 'Вернуть прежнее' }).click();
    await expect
      .poll(() => calls.profiles.map((profile) => profile.salaryFloor))
      .toEqual([550_000, 500_000]);
  });

  const SCREENS: ReadonlyArray<readonly [string, string, CareerOptions]> = [
    ['s09-karera-ishchu', '/app/career', {}],
    ['s10-karera-ishchu-kem', '/app/career/roles', { searchRoles: [] }],
    ['c10-usloviya-poiska', '/app/career?view=conditions', {}],
  ];

  for (const [name, path, options] of SCREENS) {
    test(`снимки: ${name}`, async ({ page }, testInfo) => {
      test.skip(!SHOTS, 'снимки снимаются по запросу: B640_SHOTS=1');
      mkdirSync('.s13-shots', { recursive: true });
      const desktop = testInfo.project.name === 'desktop-1440';
      const widths = desktop ? [1440, 1176] : [390];
      await openCareer(page, path, options);
      for (const theme of ['light', 'dark'] as const) {
        await page.evaluate((value) => window.localStorage.setItem('oq_b640_theme', value), theme);
        await page.goto(path, { waitUntil: 'domcontentloaded' });
        await expect(
          page.locator('.b640 [data-b640-node] .lead, .b640 [data-b640-node] .mod').first(),
        ).toBeVisible();
        for (const width of widths) {
          await page.setViewportSize({ width, height: desktop ? 900 : 844 });
          await page.screenshot({
            path: `.s13-shots/${name}-${width}-${theme}.png`,
            fullPage: true,
          });
        }
      }
    });
  }
});
