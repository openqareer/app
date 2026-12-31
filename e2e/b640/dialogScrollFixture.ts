import type { Locator, Page } from '@playwright/test';
import { expect, test } from '../fixtures/test';
import { openCareer } from './careerFixture';
import { openResume } from './openResumeFixture';
import { mockResponses } from './responsesFixture';
import { FULL } from './resumeDocumentFixture';

const SHORT = { ...FULL, experience: FULL.experience.slice(0, 1) };
const LONG = { ...FULL, experience: Array.from({ length: 6 }, () => FULL.experience).flat() };

interface Opened {
  readonly trigger: Locator;
  readonly dialog: Locator;
}

async function resume(page: Page, document: object): Promise<Opened> {
  await openResume(page, document);
  await page.goto('/app/responses/a-draft/letter', { waitUntil: 'domcontentloaded' });
  return {
    trigger: page.getByRole('button', { name: 'Открыть', exact: true }),
    dialog: page.getByRole('dialog', { name: 'Резюме', exact: true }),
  };
}

async function automation(page: Page): Promise<Opened> {
  await mockResponses(page, { plan: 'max' });
  await page.goto('/app/responses', { waitUntil: 'domcontentloaded' });
  return {
    trigger: page
      .getByRole('group', { name: 'Автоотклики' })
      .getByRole('button', { name: 'Настроить' }),
    dialog: page.getByRole('dialog', { name: 'Настроить автоотклики' }),
  };
}

async function roles(page: Page): Promise<Opened> {
  await openCareer(page, '/app/career');
  return {
    trigger: page.locator('button[aria-label^="Вакансии по роли"]:visible').first(),
    dialog: page.getByRole('dialog', { name: 'Роли поиска' }),
  };
}

/** Полоса прокрутки, которая занимает место, как в Windows. */
const PAGE_STYLE = 'body { padding-block: 600px; } ::-webkit-scrollbar { width: 16px; }';

const pageWidth = (page: Page): Promise<number> =>
  page.evaluate(() => document.querySelector('.b640')!.getBoundingClientRect().width);

const pageTop = (page: Page): Promise<number> => page.evaluate(() => window.scrollY);

/** Странице под окном есть куда двигаться в обе стороны: иначе проверка ничего не ловит. */
async function openMidPage(page: Page, { trigger, dialog }: Opened): Promise<number> {
  await expect(trigger).toBeVisible({ timeout: 15_000 });
  await page.addStyleTag({ content: PAGE_STYLE });
  // WebKit берёт вид полосы прокрутки, только когда создаёт её заново.
  await page.evaluate(() => {
    const root = document.documentElement;
    root.style.overflow = 'hidden';
    root.getBoundingClientRect();
    root.style.overflow = '';
  });
  await trigger.evaluate((node) => node.scrollIntoView({ block: 'center' }));
  const width = await pageWidth(page);
  await trigger.click();
  await expect(dialog).toBeVisible();
  expect(await pageWidth(page)).toBe(width);
  const top = await pageTop(page);
  expect(top).toBeGreaterThan(100);
  return top;
}

async function wheel(page: Page, delta: number): Promise<void> {
  for (let step = 0; step < 30; step += 1) await page.mouse.wheel(0, delta);
  // Прокрутка доходит до страницы не сразу после колеса.
  await page.waitForTimeout(400);
}

async function expectPageStays(page: Page, opened: Opened): Promise<void> {
  const top = await openMidPage(page, opened);
  const width = await pageWidth(page);
  const box = (await opened.dialog.boundingBox())!;
  const middle = Math.min(box.y + box.height / 2, page.viewportSize()!.height - 60);
  // Над окном, а затем над затемнённой страницей.
  for (const [x, y] of [
    [box.x + box.width / 2, middle],
    [4, 4],
  ] as const) {
    await page.mouse.move(x, y);
    await wheel(page, 500);
    expect(await pageTop(page)).toBe(top);
    await wheel(page, -500);
    expect(await pageTop(page)).toBe(top);
  }
  await opened.dialog.getByRole('button', { name: 'Закрыть' }).first().click();
  await expect(opened.dialog).toHaveCount(0);
  expect(await pageTop(page)).toBe(top);
  expect(await pageWidth(page)).toBe(width);
  // Окно закрыто — страница снова прокручивается.
  await page.mouse.move(box.x + box.width / 2, middle);
  await wheel(page, -60);
  expect(await pageTop(page)).toBeLessThan(top);
}

/** Прод 31.12: колесо над коротким резюме и после конца длинного двигало страницу под окном. */
export function dialogScrollTests(): void {
  test('короткое резюме: страница под окном стоит', async ({ page }) => {
    await expectPageStays(page, await resume(page, SHORT));
  });
  test('длинное резюме: колесо после конца листа страницу не двигает', async ({ page }) => {
    await expectPageStays(page, await resume(page, LONG));
  });
  test('«Настроить автоотклики»: страница под окном стоит', async ({ page }) => {
    await expectPageStays(page, await automation(page));
  });
  test('«Роли поиска»: страница под окном стоит', async ({ page }) => {
    await expectPageStays(page, await roles(page));
  });
}
