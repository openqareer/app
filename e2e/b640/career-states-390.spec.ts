import { expect, test, type Locator, type Page, type TestInfo } from '@playwright/test';
import { openCareer, type CareerOptions, type CareerOutage } from './careerFixture';
import { expectGates } from './gates';

/** B839: каждое состояние макета career на 390 — тексты, положение, гейты и снимок. */
const node = (page: Page, code: string) =>
  page.locator(`[data-b640-node="${code}"]:not([data-b640-state]), [data-b640-state="${code}"]`);

async function expectNoSideScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => {
    const main = document.querySelector('main');
    return Math.max(
      document.documentElement.scrollWidth - window.innerWidth,
      main ? main.scrollWidth - main.clientWidth : 0,
    );
  });
  expect(overflow).toBeLessThanOrEqual(0);
}

const PATH_READY = {
  state: 'ready',
  target: 'Продакт-менеджер',
  forms: { toBecome: 'продакт-менеджеры', genitive: 'продакта', instrumental: 'продактом' },
  sampleSize: 118,
  observedAt: '2026-11-10T09:00:00.000Z',
  requirements: [
    { name: 'Управление командой', vacancies: 60, inProfile: true },
    { name: 'Бюджет', vacancies: 44, inProfile: true },
    { name: 'Исследования', vacancies: 70, inProfile: false },
    { name: 'Метрики', vacancies: 66, inProfile: false },
  ],
  wage: {
    state: 'ready',
    min: 350_000,
    max: 420_000,
    sampleSize: 24,
    observedAt: '2026-11-10T09:00:00.000Z',
  },
  responses: { sent: 3, invited: 0 },
  lowerIncome: null,
};

const CHANGING: CareerOptions = {
  status: 'changing_profession',
  professionPath: PATH_READY,
  // Выше верха вилки промежуточной роли (520 тыс.), иначе вопроса о доходе нет.
  income: 540_000,
};

/** День внутри «за год»: фиксированная дата со временем выпала бы из списка. */
const RECENT = new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 10);

const GROWTH = {
  state: 'ready',
  company: 'Вектор Банк',
  title: 'Руководитель разработки',
  goal: { kind: 'promotion', chosenAt: '2026-01-12T09:00:00.000Z' },
  steps: [
    { title: 'План 90 дней закрыт', sub: '1 марта', state: 'done', source: 'из плана' },
    { title: 'Вторая команда', sub: 'до 31 декабря', state: 'now', source: 'из дневника' },
  ],
  arguments: [
    {
      id: 'e1',
      text: 'Выпуск релиза: с 14 до 5 дней',
      date: RECENT,
      weekStart: '2025-12-29',
      source: 'Дневник, 3 января',
    },
  ],
  wage: null,
};

async function shot(page: Page, info: TestInfo, state: string, gates = true): Promise<void> {
  await expectNoSideScroll(page);
  // Блок сбоя по макету без заголовка: гейт первого экрана к нему не относится.
  if (gates) await expectGates(page);
  await info.attach(state, {
    body: await page.screenshot({ fullPage: true }),
    contentType: 'image/png',
  });
  await page.mouse.move(0, 0);
}

const top = async (locator: Locator) => Math.round((await locator.boundingBox())!.y);

test.beforeEach(({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) >= 768, 'только 390');
});

test.describe('B839: состояния «Карьеры» на 390', () => {
  test('rol-vybrana: «Ваши роли» под шапкой, группы и проверка навыков', async ({ page }, info) => {
    await openCareer(page, '/app/career');
    const screen = node(page, 's09');
    await expect(screen.getByText('Ваши роли', { exact: true })).toBeVisible();
    await expect(screen.getByRole('link', { name: 'Смотреть вакансии' })).toBeVisible();
    await expect(screen.getByRole('button', { name: 'Сменить роли' })).toBeVisible();
    await expect(screen.getByRole('heading', { name: 'Проверка навыков' })).toBeVisible();
    expect(await top(screen.locator('.cr-next'))).toBe(60);
    await shot(page, info, 'rol-vybrana');
  });

  test('rol-ne-vybrana: роли с отметками, «Выбрано N», вторая уходит в поиск', async ({
    page,
  }, info) => {
    const calls = await openCareer(page, '/app/career', {
      status: 'choosing_role',
      searchRoles: [],
    });
    const screen = node(page, 's10');
    await expect(screen.getByRole('heading', { name: 'Кем вы можете работать' })).toBeVisible();
    for (const line of [
      'Ещё 2 роли по вашему профилю',
      'Условия поиска',
      'Не можете выбрать?',
      'Поможет выбрать роль за пару вопросов',
      'Нет вашей роли?',
      'Назовите её, посчитаем так же',
      'Выбрано 1 роль',
    ])
      await expect(screen.getByText(line, { exact: true })).toBeVisible();
    await expect(screen.getByText(/· Выше зарплата$/u)).toBeVisible();
    await screen.getByRole('button', { name: 'Раскрыть: Руководитель разработки' }).click();
    await expect(screen.getByText('Почему подходит')).toBeVisible();
    await shot(page, info, 'rol-ne-vybrana');
    await screen.getByLabel('Искать в этой роли: Технический продакт-менеджер').check();
    await expect(screen.getByText('Выбрано 2 роли')).toBeVisible();
    await screen.getByRole('button', { name: 'Смотреть вакансии' }).click();
    await expect(page).toHaveURL(/\/app\/vacancies$/u);
    expect((calls.campaigns[0] as { roles: string[] }).roles).toHaveLength(2);
  });

  test('pusto: «Добавить опыт», «Назвать роль», открытые разделы', async ({ page }, info) => {
    const calls = await openCareer(page, '/app/career', { noRoles: true, searchRoles: [] });
    const screen = node(page, 's09');
    await expect(screen.getByRole('heading', { name: 'Роли появятся после опыта' })).toBeVisible();
    await expect(screen.getByRole('heading', { name: 'Уже открыто' })).toBeVisible();
    await expect(screen.getByRole('link', { name: 'Условия поиска' })).toHaveAttribute(
      'href',
      '/app/career?view=conditions',
    );
    await expect(screen.getByRole('link', { name: 'Релокация' })).toHaveAttribute(
      'href',
      '/app/career/relocation',
    );
    await expect(screen.getByRole('link', { name: 'Добавить опыт' })).toHaveAttribute(
      'href',
      '/app/profile/sources',
    );
    await expect(screen.locator('.c9-near')).toBeHidden();
    await expect(screen.locator('.cr-next')).toBeHidden();
    await shot(page, info, 'pusto');
    const empty = screen.locator('.cr-m-view');
    await empty.getByRole('button', { name: 'Назвать роль' }).click();
    await empty.getByLabel('Своя роль').fill('Архитектор решений');
    await empty.getByRole('button', { name: 'Добавить роль' }).click();
    // Результат на месте: с названной ролью пустое состояние уходит.
    await expect(screen.getByRole('heading', { name: 'Роли появятся после опыта' })).toBeHidden();
    expect(calls.ownRoles).toEqual([{ action: 'add', title: 'Архитектор решений' }]);
  });

  test('rost: доход и цель, четыре варианта, «Открыть план»', async ({ page }, info) => {
    const calls = await openCareer(page, '/app/career', {
      status: 'working',
      growth: GROWTH,
      income: 240_000,
    });
    const screen = node(page, 's12');
    await expect(screen.getByText(/Сейчас 240\s000 ₽ · цель выбрана 12 января/u)).toBeVisible();
    await expect(screen.getByText('Чего хотите через год')).toBeVisible();
    const goals = screen.getByRole('group', { name: 'Цель роста' });
    await expect(goals.getByRole('button')).toHaveText([
      'Повышение',
      'Прибавка',
      'Другая роль',
      'Остаюсь',
    ]);
    await expect(screen.getByRole('link', { name: 'Открыть план' })).toHaveAttribute(
      'href',
      '/app/diary/adaptation',
    );
    await expect(screen.getByText('1 из 2')).toBeVisible();
    await expect(screen.getByRole('heading', { name: 'Ваши результаты за год' })).toBeVisible();
    await expect(screen.getByRole('link', { name: 'Открыть дневник' })).toHaveAttribute(
      'href',
      '/app/diary',
    );
    expect(await top(screen.locator('.cr-next'))).toBe(60);
    await shot(page, info, 'rost');
    await goals.getByRole('button', { name: 'Прибавка' }).click();
    await expect.poll(() => calls.growthGoals).toEqual([{ goal: 'raise' }]);
  });

  test('smena: недостающее, доход по ролям, отклики и ответ о доходе', async ({ page }, info) => {
    const calls = await openCareer(page, '/app/career', CHANGING);
    const screen = node(page, 's11');
    const hero = screen.locator('.cr-m-hero');
    await expect(hero.getByText('118 вакансий за месяц')).toBeVisible();
    await expect(hero.getByText('2 из 4 требований уже есть.')).toBeVisible();
    await expect(hero.getByText('Сначала: Руководитель разработки')).toBeVisible();
    await expect(screen.getByText('Пример из вашего опыта')).toBeVisible();
    await expect(screen.getByRole('heading', { name: 'Доход при переходе' })).toBeVisible();
    await expect(screen.getByText('Промежуточная роль')).toBeVisible();
    await expect(screen.getByText('Отправлено 3, приглашений пока нет')).toBeVisible();
    await expect(screen.getByRole('link', { name: 'Вакансии промежуточной роли' })).toBeVisible();
    await expect(screen.getByText(/доходу на 30 % ниже\?/u)).toBeVisible();
    await shot(page, info, 'smena');
    const answers = screen.getByRole('group', { name: 'Ответ' });
    await answers.getByRole('button', { name: 'Нет' }).click();
    await expect.poll(() => calls.lowerIncome).toEqual([{ answer: 'no' }]);
  });

  test('podskazki: первый шаг подсказки раздела', async ({ page }, info) => {
    await openCareer(page, '/app/career');
    await page.route('**/api/v1/candidate/section-hints**', (route) =>
      route.fulfill({
        json: { data: { shown: [], hasResponses: false, interviewScheduled: false } },
      }),
    );
    await page.reload();
    const hint = page.getByRole('dialog').filter({ hasText: /Шаг 1 из 3/u });
    await expect(hint.getByText('Откройте вакансии по роли')).toBeVisible();
    await expect(
      hint.getByText('Получите подборку с деньгами и процентом совпадения.'),
    ).toBeVisible();
    await expectNoSideScroll(page);
    await info.attach('podskazki', {
      body: await page.screenshot({ fullPage: true }),
      contentType: 'image/png',
    });
  });
});

test.describe('B839: career#sostoyaniya на 390', () => {
  test('предложение проверки скрыто, «Отменить» возвращает', async ({ page }, info) => {
    await openCareer(page, '/app/career');
    await page.getByRole('button', { name: 'Скрыть предложение' }).click();
    await expect(page.getByText('Проверку навыков больше не предлагаем')).toBeVisible();
    await shot(page, info, 'sostoyaniya-skryto');
    await page.getByRole('button', { name: 'Отменить' }).click();
    await expect(page.getByRole('heading', { name: 'Проверка навыков' })).toBeVisible();
  });

  test('подбираем роли: строка над каркасом', async ({ page }, info) => {
    await openCareer(page, '/app/career');
    await page.route(
      (url) => url.pathname.endsWith('/candidate/role-hypotheses'),
      () => undefined,
    );
    await page.reload();
    await expect(page.locator('.cr-wait')).toHaveText('Подбираем роли по вашему опыту');
    await shot(page, info, 'sostoyaniya-podbiraem');
  });

  test('где вы работаете: переход в дневник', async ({ page }, info) => {
    await openCareer(page, '/app/career', { status: 'working' });
    await expect(page.getByRole('heading', { name: 'Где вы работаете сейчас?' })).toBeVisible();
    await shot(page, info, 'sostoyaniya-gde-rabotaete');
  });

  const FEW = [
    {
      sampleSize: 4,
      title: 'Мало вакансий для разбора',
      action: 'Выбрать похожую роль',
      href: '/app/career/roles',
    },
    {
      sampleSize: 0,
      title: 'По этой роли мало данных',
      action: 'Сменить профессию',
      href: '/app/profile/status?status=changing_profession',
    },
  ];
  for (const { sampleSize, title, action, href } of FEW) {
    test(`смена профессии: ${title}`, async ({ page }, info) => {
      await openCareer(page, '/app/career', {
        status: 'changing_profession',
        professionPath: { state: 'too_few', target: 'Сомелье', sampleSize, threshold: 20 },
      });
      await expect(page.getByRole('heading', { name: title })).toBeVisible();
      await expect(page.getByRole('link', { name: action })).toHaveAttribute('href', href);
      await expect(page.getByRole('link', { name: 'Сменить профессию' })).toBeVisible();
      await shot(page, info, `sostoyaniya-${sampleSize === 0 ? 'malo-dannyh' : 'malo-vakansij'}`);
    });
  }
});

const OUTAGES: ReadonlyArray<{
  readonly name: string;
  readonly outage: CareerOutage;
  readonly options: CareerOptions;
  readonly code: string;
  readonly recovered: RegExp;
  readonly text: string;
}> = [
  {
    name: 'роли не загрузились',
    text: 'Роли не загрузились.',
    outage: 'roles',
    options: {},
    code: 's09',
    recovered: /^Роли по вашему опыту · 5/u,
  },
  {
    name: 'цель роста не загрузилась',
    text: 'Цель роста не загрузилась.',
    outage: 'growth',
    options: { status: 'working' },
    code: 's12a',
    recovered: /^Где вы работаете сейчас\?$/u,
  },
  {
    name: 'вакансии профессии не прочитались',
    text: 'Вакансии профессии не прочитались.',
    outage: 'profession-sources',
    options: CHANGING,
    code: 's11',
    recovered: /^Чего не хватает$/u,
  },
];

test.describe('B839: сбои «Карьеры» на 390', () => {
  for (const { name, outage, options, code, recovered, text } of OUTAGES) {
    test(`${name}: «Повторить» на месте возвращает экран`, async ({ page }, info) => {
      const down = new Set<CareerOutage>([outage]);
      await openCareer(page, '/app/career', { ...options, outage: down });
      const alert = page.locator('main').getByRole('alert');
      await expect(alert).toContainText(text);
      await shot(page, info, `sostoyaniya-${outage}`, outage === 'roles');
      down.delete(outage);
      await alert.getByRole('button', { name: 'Повторить' }).click();
      await expect(node(page, code).getByRole('heading', { name: recovered })).toBeVisible();
      await expect(alert).toHaveCount(0);
    });
  }
});
