import { expect, test, type Page } from '../fixtures/test';
import { mockSignedInCabinet } from '../fixtures/mockSignedInCabinet';
import { mockAdaptationMockup } from './adaptationMockupFixture';
import { mockDiary } from './diaryFixture';
import { DIARY_MOCKUP_NOW } from './diaryMockupData';

async function openDiary(page: Page, path: string, node: string): Promise<void> {
  await mockSignedInCabinet(page, { cabinetB640: true });
  await mockDiary(page, { mockup: true });
  await page.clock.setFixedTime(DIARY_MOCKUP_NOW);
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await expect(page.locator(`.b640 [data-b640-node="${node}"]`)).toBeVisible({ timeout: 15_000 });
}

test.describe('B821: поля «Дневника», найденные проходом .app', () => {
  test.beforeEach(({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 768, 'только широкий экран');
  });

  test('правка записи: «Тип» и «Цель» — поля кабинета, не выходят за форму', async ({ page }) => {
    await openDiary(page, '/app/diary', 'd00');
    await page.getByRole('button', { name: 'Изменить' }).first().click();
    const form = page.locator('form.dn-edit');
    const edge = await form.boundingBox();
    for (const name of ['Тип записи', 'Цель']) {
      const box = await form.getByRole('combobox', { name }).boundingBox();
      expect(Math.round(box?.height ?? 0)).toBe(44);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(
        (edge?.x ?? 0) + (edge?.width ?? 0) + 1,
      );
    }
  });

  test('итог недели: своя строка «Добавить» — поле во всю строку', async ({ page }) => {
    await openDiary(page, '/app/diary/week?week=2027-02-08', 'd00d');
    await page.getByRole('button', { name: 'Добавить', exact: true }).click();
    const box = await page.getByLabel('Что ещё получилось').boundingBox();
    expect(box?.width ?? 0).toBeGreaterThan(300);
    expect(Math.round(box?.height ?? 0)).toBeGreaterThanOrEqual(44);
  });

  test('«Новая задача»: поле задачи во всю ширину окна', async ({ page }) => {
    // Окно одно на «План» и карточку цели (`AddTaskDialog`).
    await mockSignedInCabinet(page, { cabinetB640: true });
    await mockAdaptationMockup(page);
    await page.clock.setFixedTime(DIARY_MOCKUP_NOW);
    await page.goto('/app/diary/adaptation', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Добавить задачу' }).click();
    const task = await page.locator('#at-title').boundingBox();
    // Окно 512: поле внутри него, не шире.
    expect(task?.width ?? 0).toBeGreaterThan(400);
    expect(task?.width ?? 0).toBeLessThan(512);
    const due = await page.locator('#at-due').boundingBox();
    expect(Math.round(due?.width ?? 0)).toBe(Math.round(task?.width ?? 0));
  });
});

/** Подсказка целиком в поле: на телефоне обрезанный пример не читается. */
async function placeholderFits(page: Page, label: string): Promise<boolean> {
  return page.getByLabel(label, { exact: true }).evaluate((input: HTMLInputElement) => {
    const style = getComputedStyle(input);
    const context = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D;
    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const room = input.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    return context.measureText(input.placeholder).width <= room;
  });
}

test.describe('B821: подсказки в полях «Дневника» на телефоне', () => {
  test.beforeEach(({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) >= 768, 'только телефон');
  });

  test('«Новая цель»: примеры в «Названии» и «Показателе» помещаются', async ({ page }) => {
    await openDiary(page, '/app/diary/goals/new', 'd02b');
    expect(await placeholderFits(page, 'Название')).toBe(true);
    expect(await placeholderFits(page, 'Показатель')).toBe(true);
  });

  test('итог недели: пример в своей строке помещается', async ({ page }) => {
    await openDiary(page, '/app/diary/week?week=2027-02-08', 'd00d');
    await page.getByRole('button', { name: 'Добавить', exact: true }).click();
    expect(await placeholderFits(page, 'Что ещё получилось')).toBe(true);
  });
});
