import { expect, test, type Page } from '@playwright/test';
import { openCareer, type CareerOptions, type CareerOutage } from './careerFixture';
import { expectGates } from './gates';
import { baseRun, openSkillCheck, type SkillRun } from './skillCheckFixture';

/**
 * B839: состояния «Карьеры» на 390, которые на проде не получить без записи (макеты career и
 * career-skills). Тексты проверяются только там, где код совпадает с макетом.
 */
const SKILLS = '/app/career/skills';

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
  income: 440_000,
};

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
      date: '2026-01-03',
      weekStart: '2025-12-29',
      source: 'Дневник, 3 января',
    },
  ],
  wage: null,
};

/** Прогон закрыт: первый навык принят, остальные кейсы пропущены. */
function completedRun(): SkillRun {
  const run = baseRun();
  return {
    ...run,
    status: 'complete',
    completedAt: run.updatedAt,
    currentCaseIndex: run.cases.length,
    cases: run.cases.map((record, index) =>
      index === 0
        ? { ...record, decision: 'accepted' as const }
        : { ...record, status: 'skipped' as const },
    ),
  };
}

test.beforeEach(({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) >= 768, 'только 390');
});

test.describe('B839: состояния «Карьеры» на 390', () => {
  test('роль не выбрана: три роли с отметками, вторая уходит в поиск', async ({ page }) => {
    const calls = await openCareer(page, '/app/career', {
      status: 'choosing_role',
      searchRoles: [],
    });
    const screen = node(page, 's10');
    await expect(
      screen.getByText(
        'Роли, где ваш опыт подходит лучше всего. Отметьте подходящие и смотрите вакансии по ним.',
      ),
    ).toBeVisible();
    const picks = screen.locator('.rr-list input[type="checkbox"]');
    await expect(picks).toHaveCount(3);
    await expect(picks.first()).toBeChecked();
    await expect(screen.getByRole('heading', { name: 'Нет вашей роли?' })).toBeVisible();
    await expect(screen.getByText('Назовите её, посчитаем так же')).toBeVisible();
    await expectNoSideScroll(page);
    await picks.nth(1).check();
    await screen.locator('.cr-pick-bar .r2-main').click();
    await expect(page).toHaveURL(/\/app\/vacancies$/u);
    expect((calls.campaigns[0] as { roles: string[] }).roles).toHaveLength(2);
  });

  test('пусто: объяснение, открытые разделы, «Добавить опыт» и своя роль; гейты', async ({
    page,
  }) => {
    const calls = await openCareer(page, '/app/career', { noRoles: true, searchRoles: [] });
    const screen = node(page, 's09');
    await expect(screen.getByRole('heading', { name: 'Роли появятся после опыта' })).toBeVisible();
    await expect(
      screen.getByText(
        'По резюме покажем три роли с зарплатой. Если роль уже знаете, назовите её.',
      ),
    ).toBeVisible();
    await expect(screen.getByRole('heading', { name: 'Уже открыто' })).toBeVisible();
    await expect(
      screen.getByRole('link', { name: /Условия поиска\s*Город, деньги, формат/u }),
    ).toHaveAttribute('href', '/app/career?view=conditions');
    await expect(
      screen.getByRole('link', { name: /Релокация\s*Работа в другом городе или стране/u }),
    ).toHaveAttribute('href', '/app/career/relocation');
    await expect(screen.getByRole('link', { name: 'Добавить опыт' })).toHaveAttribute(
      'href',
      '/app/profile/sources',
    );
    // Таблица ролей и полоса «Ваши роли» на 390 в пустом состоянии скрыты.
    await expect(screen.locator('.c9-near')).toBeHidden();
    await expect(screen.locator('.cr-next')).toBeHidden();
    await expectNoSideScroll(page);
    await expectGates(page);
    await page.mouse.move(0, 0);
    const empty = screen.locator('.cr-m-view');
    await empty.locator('.cr-own').click();
    await empty.getByLabel('Своя роль').fill('Архитектор решений');
    await empty.getByRole('button', { name: 'Добавить роль' }).click();
    await expect(empty.getByText('Роль добавлена в поиск')).toBeVisible();
    expect(calls.ownRoles).toEqual([{ action: 'add', title: 'Архитектор решений' }]);
  });

  test('рост: цель, шаги и записи дневника без боковой прокрутки', async ({ page }) => {
    await openCareer(page, '/app/career', { status: 'working', growth: GROWTH });
    const screen = node(page, 's12');
    await expect(screen.getByText('Цель', { exact: true })).toBeVisible();
    await expect(screen.getByRole('heading', { name: 'Шаги к цели' })).toBeVisible();
    await expect(screen.getByText('1 из 2')).toBeVisible();
    await expect(screen.getByRole('link', { name: 'Открыть запись' })).toBeVisible();
    await expect(screen.getByRole('link', { name: 'Открыть дневник' })).toHaveAttribute(
      'href',
      '/app/diary',
    );
    await expectNoSideScroll(page);
  });

  test('смена: промежуточная роль, отклики и ответ о доходе; гейты', async ({ page }) => {
    const calls = await openCareer(page, '/app/career', CHANGING);
    const screen = node(page, 's11');
    const hero = screen.locator('.cr-m-hero');
    await expect(hero.getByText('Новая роль')).toBeVisible();
    await expect(hero.getByText('350–420 тыс. ₽')).toBeVisible();
    await expect(hero.getByText('Сначала: Руководитель разработки')).toBeVisible();
    await expect(hero.getByRole('link', { name: 'Сменить роль' })).toHaveAttribute(
      'href',
      '/app/profile/status?status=changing_profession',
    );
    await expect(screen.getByRole('heading', { name: 'Чего не хватает' })).toBeVisible();
    await expect(screen.getByRole('link', { name: 'Вакансии промежуточной роли' })).toBeVisible();
    await expect(screen.getByRole('heading', { name: /^Доход при переходе/u })).toBeVisible();
    await expect(screen.getByRole('link', { name: 'Открыть отклики' })).toHaveAttribute(
      'href',
      '/app/responses',
    );
    await expectNoSideScroll(page);
    await expectGates(page);
    await page.mouse.move(0, 0);
    const answers = screen.getByRole('group', { name: 'Ответ' });
    await expect(answers.getByRole('button')).toHaveText(['Да', 'Нет', 'Зависит']);
    await answers.getByRole('button', { name: 'Нет' }).click();
    await expect(answers.getByRole('button', { name: 'Нет' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect.poll(() => calls.lowerIncome).toEqual([{ answer: 'no' }]);
  });
});

const OUTAGES: ReadonlyArray<{
  readonly name: string;
  readonly outage: CareerOutage;
  readonly options: CareerOptions;
  readonly code: string;
  readonly recovered: RegExp;
}> = [
  {
    name: 'роли не загрузились',
    outage: 'roles',
    options: {},
    code: 's09',
    recovered: /^Роли по вашему опыту · 5/u,
  },
  {
    name: 'цель роста не загрузилась',
    outage: 'growth',
    options: { status: 'working' },
    code: 's12a',
    recovered: /^Где вы работаете сейчас\?$/u,
  },
  {
    name: 'вакансии профессии не прочитались',
    outage: 'profession-sources',
    options: CHANGING,
    code: 's11',
    recovered: /^Чего не хватает$/u,
  },
];

test.describe('B839: сбои «Карьеры» на 390', () => {
  for (const { name, outage, options, code, recovered } of OUTAGES) {
    test(`${name}: «Повторить» на месте возвращает экран`, async ({ page }) => {
      const down = new Set<CareerOutage>([outage]);
      await openCareer(page, '/app/career', { ...options, outage: down });
      // Формулировка ошибки расходится с макетом (#sostoyaniya) — проверяется только действие.
      const alert = page.locator('main').getByRole('alert');
      await expect(alert).toBeVisible();
      await expectNoSideScroll(page);
      down.delete(outage);
      await alert.getByRole('button', { name: 'Повторить' }).click();
      await expect(node(page, code).getByRole('heading', { name: recovered })).toBeVisible();
      await expect(alert).toHaveCount(0);
    });
  }
});

test.describe('B839: состояния проверки навыков на 390', () => {
  test('вопрос и ожидание: «Оцениваем ответ», затем итог кейса', async ({ page }) => {
    let release = () => {};
    const holdAnswer = new Promise<void>((resolve) => {
      release = resolve;
    });
    await openSkillCheck(page, SKILLS, { holdAnswer });
    const screen = node(page, 'c04');
    await screen.getByLabel('Ваш ответ').fill('Разберу причины с командой.');
    await expectNoSideScroll(page);
    await screen.getByRole('button', { name: 'Ответить' }).click();
    await expect(screen.getByText('Оцениваем ответ')).toBeVisible();
    await expect(screen.getByLabel('Ваш ответ')).toBeDisabled();
    release();
    await expect(node(page, 'c04b').getByRole('button', { name: 'Верно' })).toBeVisible();
  });

  test('результат: «Исправить» отправляет замечание на пересмотр; гейты', async ({ page }) => {
    const calls = await openSkillCheck(page, SKILLS);
    await node(page, 'c04').getByLabel('Ваш ответ').fill('Мой ответ');
    await node(page, 'c04').getByRole('button', { name: 'Ответить' }).click();
    const result = node(page, 'c04b');
    await result.getByRole('button', { name: 'Исправить' }).click();
    const send = result.getByRole('button', { name: 'Отправить на пересмотр' });
    await expect(send).toBeDisabled();
    await result.getByLabel('Что оценка упустила').fill('Про повтор: ввёл сверку сроков');
    await expectNoSideScroll(page);
    await expectGates(page);
    await page.mouse.move(0, 0);
    await send.click();
    await expect(send).toHaveCount(0);
    const appeal = calls.posts.find((post) => post.path.endsWith('/cases/c2/appeal'));
    expect(appeal?.body.reason).toBe('Про повтор: ввёл сверку сроков');
  });

  test('итог: проверка роли закрыта, «К ролям» ведёт в «Карьеру»; гейты', async ({ page }) => {
    await openSkillCheck(page, SKILLS, { run: completedRun() });
    await node(page, 'c04b').getByRole('button', { name: 'Дальше' }).click();
    const screen = node(page, 'c04');
    const back = screen.getByRole('link', { name: 'К ролям' });
    await expect(back).toBeVisible();
    await expect(screen.getByLabel('Ваш ответ')).toHaveCount(0);
    await expectNoSideScroll(page);
    await expectGates(page);
    await page.mouse.move(0, 0);
    await back.click();
    await expect(page).toHaveURL(/\/app\/career$/u);
  });

  test('роль не выбрана: строка и «Выбрать роль»; гейты', async ({ page }) => {
    await openSkillCheck(page, SKILLS, {
      searchRoles: [],
      current: { state: 'role_not_selected' },
    });
    const screen = node(page, 'c04');
    await expect(screen.locator('.re-line')).toContainText('Сначала выберите роль поиска');
    await expect(screen.getByRole('link', { name: 'Выбрать роль' })).toHaveAttribute(
      'href',
      '/app/career?pick=1',
    );
    await expectNoSideScroll(page);
    await expectGates(page);
  });
});
