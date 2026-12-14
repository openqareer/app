import { expect, test, type Locator, type Page, type TestInfo } from '../fixtures/test';
import { expectGates } from './gates';
import {
  baseRun,
  installSpeech,
  openSkillCheck,
  type SkillOptions,
  type SkillRun,
} from './skillCheckFixture';

/** B839: состояния проверки навыков на 390 (макет career-skills). */
const SKILLS = '/app/career/skills';
const ROLE = 'Руководитель разработки';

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

/** Без бокового скролла, гейты B640 и снимок состояния в отчёт. */
async function accept(page: Page, testInfo: TestInfo, state: string): Promise<void> {
  await expectNoSideScroll(page);
  await expectGates(page);
  await page.mouse.move(0, 0);
  await testInfo.attach(state, {
    body: await page.screenshot({ fullPage: true }),
    contentType: 'image/png',
  });
}

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  expect(found).toBeTruthy();
  return found!;
}

/** Главная кнопка — пилюля 50 px с отступами по 12 px. */
async function expectDocked(button: Locator): Promise<void> {
  const found = await box(button);
  expect(found.height).toBeGreaterThanOrEqual(50);
  expect(found.x).toBeCloseTo(12, 0);
  expect(found.width).toBeCloseTo(366, 0);
}

/** Карточка макета: по 16 px от краёв. */
async function expectCard(card: Locator): Promise<void> {
  const found = await box(card);
  expect(found.x).toBeCloseTo(16, 0);
  expect(found.width).toBeCloseTo(358, 0);
}

async function answer(page: Page, options: SkillOptions = {}) {
  const calls = await openSkillCheck(page, SKILLS, options);
  await node(page, 'c04').getByLabel('Ваш ответ').fill('Разберу причины с командой.');
  await node(page, 'c04').getByRole('button', { name: 'Проверить ответ' }).click();
  return calls;
}

function held(): { readonly promise: Promise<void>; readonly release: () => void } {
  let release = () => {};
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { promise, release: () => release() };
}

/** Прогон закрыт: первый навык принят, остальные кейсы пропущены, два факта в профиле. */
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
    ...{
      profileChange: {
        memoryIds: ['44444444-4444-4444-8444-444444444444', '55555555-5555-4555-8555-555555555555'],
        appliedAt: run.updatedAt,
        revertedAt: null,
      },
    },
  };
}

test.beforeEach(({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) >= 768, 'только 390');
});

test.describe('B839: вопрос, результат и итог на 390', () => {
  test('вопрос: прогресс, пункты, поле с микрофоном, «Продолжить позже» в «Ещё»', async ({
    page,
  }, testInfo) => {
    await installSpeech(page, 'record');
    await openSkillCheck(page, SKILLS);
    const screen = node(page, 'c04');
    await expect(screen.getByRole('progressbar', { name: 'Вопрос 5 из 6' })).toBeVisible();
    const title = screen.getByRole('heading', { name: /сорвала срок релиза/u });
    await expect(title).toHaveCSS('font-size', '20px');
    await expect(title).toHaveCSS('font-weight', '700');
    await expect(screen.getByText('Оценим ответ по трём пунктам:')).toBeVisible();
    await expect(screen.getByRole('listitem')).toHaveText([
      'исходные данные и риск',
      'порядок действий',
      'проверка результата',
    ]);
    const field = screen.getByPlaceholder('Ваш ответ');
    await expect(screen.getByRole('button', { name: 'Надиктовать' })).toBeVisible();
    await field.fill('Разберу причины с командой.');
    const send = screen.getByRole('button', { name: 'Проверить ответ' });
    await expectDocked(send);
    const area = await box(field);
    expect(area.height).toBeGreaterThanOrEqual(150);
    expect(area.y + area.height).toBeLessThanOrEqual((await box(send)).y);
    await accept(page, testInfo, 'vopros');
    await page.locator('.b640 .topbar').getByRole('button', { name: 'Ещё' }).click();
    await page.getByRole('button', { name: 'Продолжить позже' }).click();
    await expect(page).toHaveURL(/\/app\/career$/u);
  });

  test('результат: «Ответ засчитан», «Исправить» отправляет на пересмотр; гейты', async ({
    page,
  }, testInfo) => {
    const appealed = held();
    const calls = await answer(page, {
      grades: ['confirmed', 'confirmed', 'not_confirmed'],
      holdAppeal: appealed.promise,
    });
    const result = node(page, 'c04b');
    await expect(
      result.getByRole('heading', { name: 'Ответ засчитан: 2 пункта из 3' }),
    ).toBeVisible();
    await expectDocked(result.getByRole('button', { name: 'Подтвердить «Управление сроками»' }));
    for (const name of ['Следующий вопрос', 'Завершить и посмотреть итог', 'Пройти ещё раз'])
      await expect(result.getByRole('button', { name })).toBeVisible();
    await result.getByText('Не согласны с оценкой?').click();
    await result.getByRole('button', { name: 'Исправить' }).click();
    const send = result.getByRole('button', { name: 'Отправить на пересмотр' });
    await expect(send).toBeDisabled();
    await result.getByLabel('Что оценка упустила').fill('Про повтор: ввёл сверку сроков');
    await accept(page, testInfo, 'rezultat');
    await send.click();
    const line = result.getByText('Ответ отправлен на пересмотр. Итог придёт сюда');
    await expect(line).toBeVisible();
    await accept(page, testInfo, 'na-peresmotre');
    appealed.release();
    await expect(line).toHaveCount(0);
    const appeal = calls.posts.find((post) => post.path.endsWith('/cases/c2/appeal'));
    expect(appeal?.body.reason).toBe('Про повтор: ввёл сверку сроков');
  });

  test('что добавить в профиль: карточка с отметками; гейты', async ({ page }, testInfo) => {
    await answer(page, { run: baseRun('dialogue') });
    const screen = node(page, 'c04');
    await expect(screen.getByRole('heading', { name: 'Что добавить в профиль' })).toBeVisible();
    await screen.getByRole('checkbox').first().check();
    await expect(screen.getByRole('button', { name: 'Добавить в профиль · 1' })).toBeVisible();
    await expect(screen.getByRole('button', { name: 'Пропустить' })).toBeVisible();
    await expectCard(screen.locator('.skm-add'));
    await accept(page, testInfo, 'dobavit-v-profil');
  });

  test('итог: строка профиля, навыки списком, «К ролям» над меню; гейты', async ({
    page,
  }, testInfo) => {
    await openSkillCheck(page, SKILLS, { run: completedRun() });
    await node(page, 'c04b').getByRole('button', { name: 'Следующий вопрос' }).click();
    const screen = node(page, 'c04');
    await expect(screen.getByText('Добавлено в профиль · 2')).toBeVisible();
    await expect(screen.getByRole('button', { name: 'Отменить' })).toBeVisible();
    await expect(screen.getByText('Проверка роли пройдена')).toBeVisible();
    await expect(screen.getByRole('heading', { name: 'Подтверждено 1 навык из 3' })).toBeVisible();
    await expect(screen.getByText('Навыки видны работодателям в резюме.')).toBeVisible();
    await expect(screen.getByRole('link', { name: 'Вакансии' })).toBeVisible();
    await expect(screen.getByRole('heading', { name: 'Навыки роли · 3' })).toBeVisible();
    const check = await box(screen.getByRole('button', { name: 'Проверить «Управление сроками»' }));
    expect([check.width, check.height]).toEqual([44, 44]);
    const back = screen.getByRole('link', { name: 'К ролям' });
    await expectDocked(back);
    await accept(page, testInfo, 'itog');
    await back.click();
    await expect(page).toHaveURL(/\/app\/career$/u);
  });
});

test.describe('B839: состояния ответа на 390', () => {
  test('идёт запись: время и «Остановить запись»; гейты', async ({ page }, testInfo) => {
    await installSpeech(page, 'record');
    await openSkillCheck(page, SKILLS);
    const screen = node(page, 'c04');
    await screen.getByRole('button', { name: 'Надиктовать' }).click();
    await expect(screen.getByText(/^Запись · 0:0\d$/u)).toBeVisible();
    const stop = screen.getByRole('button', { name: 'Остановить запись' });
    await expectCard(screen.locator('.skm-rec'));
    await accept(page, testInfo, 'zapis');
    await stop.click();
    await expect(stop).toHaveCount(0);
  });

  test('нет доступа к микрофону: строка под полем; гейты', async ({ page }, testInfo) => {
    await installSpeech(page, 'deny');
    await openSkillCheck(page, SKILLS);
    const screen = node(page, 'c04');
    await screen.getByRole('button', { name: 'Надиктовать' }).click();
    await expect(
      screen.getByText('Нет доступа к микрофону. Разрешите его или напишите ответ.'),
    ).toBeVisible();
    await expectCard(screen.locator('.skm-err'));
    await accept(page, testInfo, 'net-mikrofona');
  });

  test('оцениваем ответ: карточка ожидания, затем результат; гейты', async ({ page }, testInfo) => {
    const evaluated = held();
    await answer(page, { holdAnswer: evaluated.promise });
    const screen = node(page, 'c04');
    await expect(screen.getByText('Оцениваем ответ')).toBeVisible();
    await expect(screen.getByLabel('Ваш ответ')).toBeDisabled();
    await expectCard(screen.locator('.skm-wait'));
    await accept(page, testInfo, 'ocenivaem');
    evaluated.release();
    await expect(node(page, 'c04b').getByRole('heading').first()).toBeVisible();
  });

  test('оценка не получилась: «Повторить», ответ остался; гейты', async ({ page }, testInfo) => {
    await answer(page, { failAnswers: 1 });
    const screen = node(page, 'c04');
    await expect(screen.getByRole('alert')).toContainText('Оценка не получилась.');
    await expect(screen.getByLabel('Ваш ответ')).toHaveValue('Разберу причины с командой.');
    await accept(page, testInfo, 'ocenka-ne-poluchilas');
    await screen.getByRole('button', { name: 'Повторить' }).click();
    await expect(node(page, 'c04b').getByRole('heading').first()).toBeVisible();
  });

  test('ответ не засчитан: чего не хватило и два действия; гейты', async ({ page }, testInfo) => {
    await answer(page, { grades: ['not_confirmed', 'not_confirmed', 'not_confirmed'] });
    const result = node(page, 'c04b');
    await expect(
      result.getByRole('heading', { name: 'Ответ не засчитан: 0 пунктов из 3' }),
    ).toBeVisible();
    await expect(
      result.getByText(
        'Не хватило: исходные данные и риск, порядок действий и проверка результата.',
      ),
    ).toBeVisible();
    const again = await box(result.getByRole('button', { name: 'Пройти ещё раз' }));
    const next = await box(result.getByRole('button', { name: 'Следующий вопрос' }));
    expect(next.y).toBeCloseTo(again.y, 0);
    await expectCard(result.locator('.skm-state'));
    await accept(page, testInfo, 'ne-zaschitan');
  });
});

const BLOCKED: ReadonlyArray<{
  readonly state: string;
  readonly current: Record<string, unknown>;
  readonly title: string;
  readonly action: string | null;
}> = [
  {
    state: 'rol-ne-vybrana',
    current: { state: 'role_not_selected' },
    title: 'Сначала выберите роль поиска',
    action: 'Выбрать роль',
  },
  {
    state: 'malo-vakansij',
    current: { state: 'too_few_vacancies', roleTitle: ROLE, sampleSize: 3, threshold: 20 },
    title: 'Для этой роли проверки пока нет',
    action: 'Выбрать другую роль',
  },
  {
    state: 'trebovaniya-sobirayutsya',
    current: {
      state: 'insufficient_requirements',
      roleTitle: ROLE,
      sampleSize: 12,
      requirementCount: 1,
      collecting: true,
    },
    title: 'Требования роли ещё собираются',
    action: null,
  },
];

test.describe('B839: роль проверить нельзя, 390', () => {
  for (const { state, current, title, action } of BLOCKED) {
    test(`${title}; гейты`, async ({ page }, testInfo) => {
      await openSkillCheck(page, SKILLS, { searchRoles: [], current });
      const screen = node(page, 'c04');
      await expect(screen.getByRole('heading', { name: title })).toBeVisible();
      await expectCard(screen.locator('.skm-state'));
      await expect(screen.getByRole('link')).toHaveCount(action ? 1 : 0);
      if (action)
        await expect(screen.getByRole('link', { name: action })).toHaveAttribute(
          'href',
          '/app/career?pick=1',
        );
      await accept(page, testInfo, state);
    });
  }
});
