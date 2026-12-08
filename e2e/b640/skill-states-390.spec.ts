import { expect, test, type Page } from '@playwright/test';
import { expectGates } from './gates';
import { baseRun, openSkillCheck, type SkillRun } from './skillCheckFixture';

/** B839: состояния проверки навыков на 390 (макет career-skills). */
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
