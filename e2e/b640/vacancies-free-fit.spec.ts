import { expect, test } from '../fixtures/test';
import type { VacancyFitView } from '../../shared/vacancyFit';
import { mockSignedInCabinet } from '../fixtures/mockSignedInCabinet';
import { matchedVacancyPage } from '../fixtures/readabilityWorkspace';

// B877: на Free фоном процент не считается — вместо него две строки в узкой колонке (1440 и 390).

const ON_OPEN = {
  state: 'not_requested',
  requirements: [],
  onOpen: true,
} as unknown as VacancyFitView;

test('B877: «откройте вакансию» помещается в колонке процента', async ({ page }, testInfo) => {
  await mockSignedInCabinet(page, { cabinetB640: true, vacancyTotal: 12 });
  await page.route(/\/api\/v1\/candidate\/(?:b640\/)?matched-vacancies(?:\?|$)/u, (route) => {
    const offset = Number(new URL(route.request().url()).searchParams.get('offset') ?? 0);
    const pool = matchedVacancyPage(offset, 12, 50);
    return route.fulfill({
      json: {
        ...pool,
        data: pool.data.map((item) => ({
          ...item,
          explanation: { ...item.explanation, fitView: ON_OPEN },
        })),
      },
    });
  });
  await page.goto('/app/vacancies', { waitUntil: 'domcontentloaded' });
  const row = page.locator('.b640 tr.vt-row').first();
  const cell = row.locator('.vt-fitc');
  await expect(cell).toContainText('откройте вакансию', { timeout: 15_000 });
  if (testInfo.project.name === 'desktop-1440') {
    await expect(cell).toContainText('посчитаем совпадение');
  }
  await page.evaluate(() => document.fonts.ready);

  const layout = await row.evaluate((node) => {
    const fit = node.querySelector('.vt-fitc')!;
    const box = fit.getBoundingClientRect();
    const clipped = [fit, ...fit.querySelectorAll<HTMLElement>('*')]
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        if (rect.width <= 1) return false;
        const style = getComputedStyle(element);
        const cut =
          (style.overflowX !== 'visible' || style.textOverflow === 'ellipsis') &&
          element.scrollWidth > element.clientWidth + 1;
        return cut || rect.right > box.right + 1 || rect.left < box.left - 1;
      })
      .map((element) => element.getAttribute('class') ?? element.tagName);
    const covered = [...node.querySelectorAll(':scope > td')]
      .filter((other) => other !== fit)
      .filter((other) => {
        const rect = other.getBoundingClientRect();
        return (
          Math.min(rect.right, box.right) - Math.max(rect.left, box.left) > 1 &&
          Math.min(rect.bottom, box.bottom) - Math.max(rect.top, box.top) > 1
        );
      })
      .map((other) => other.className);
    return { clipped, covered, right: box.right, window: window.innerWidth };
  });

  await testInfo.attach(`free-fit-${testInfo.project.name}`, {
    body: await row.screenshot(),
    contentType: 'image/png',
  });
  expect(layout.clipped).toEqual([]);
  expect(layout.covered).toEqual([]);
  expect(layout.right).toBeLessThanOrEqual(layout.window);
});

// Прод 31.12: длинная вилка и подпись вместе не помещались в строку, «⋯» уходило за край списка.
test('на телефоне строка с длинной вилкой не шире списка на 390 и 320', async ({
  page,
}, testInfo) => {
  test.skip((page.viewportSize()?.width ?? 0) >= 768, 'только телефон');
  await mockSignedInCabinet(page, { cabinetB640: true, vacancyTotal: 12 });
  await page.route(/\/api\/v1\/candidate\/(?:b640\/)?matched-vacancies(?:\?|$)/u, (route) => {
    const offset = Number(new URL(route.request().url()).searchParams.get('offset') ?? 0);
    const pool = matchedVacancyPage(offset, 12, 50);
    const salary = { from: 10_104_000, to: 11_868_000, currency: 'RUR', period: 'month' };
    return route.fulfill({
      json: {
        ...pool,
        data: pool.data.map((item) => ({
          ...item,
          cluster: { ...item.cluster, salary },
          explanation: { ...item.explanation, fitView: ON_OPEN },
        })),
      },
    });
  });
  await page.goto('/app/vacancies', { waitUntil: 'domcontentloaded' });
  const row = page.locator('.b640 tr.vt-row').first();
  await expect(row.locator('.vt-fitc')).toContainText('откройте вакансию', { timeout: 15_000 });
  await expect(row.locator('.vt-money')).toContainText(/11\s868/u);
  await page.evaluate(() => document.fonts.ready);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await testInfo.attach(`free-fit-money-${width}`, {
      body: await row.screenshot(),
      contentType: 'image/png',
    });
    const outside = await row.evaluate((node) => {
      const edge = node.getBoundingClientRect().right;
      return [...node.querySelectorAll('.num, .va-b svg, .vt-date')]
        .filter((item) => item.getClientRects().length > 0)
        .filter((item) => item.getBoundingClientRect().right > edge)
        .map((item) => item.getAttribute('class') ?? item.tagName);
    });
    expect(outside, `${width}`).toEqual([]);
    const overlap = await row.evaluate((node) => {
      const date = node.querySelector('.vt-date')!.getBoundingClientRect();
      const save = node.querySelector('.va-b svg')!.getBoundingClientRect();
      const money = node.querySelector('.vt-money .num')!.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(node.querySelector('.vt-date')!);
      const text = range.getBoundingClientRect();
      const sameLine = money.bottom > date.top + 1 && money.top < date.bottom - 1;
      return sameLine && (text.right > save.left || money.right > text.left + 1);
    });
    const touching = await row.evaluate((node) => {
      const range = document.createRange();
      range.selectNodeContents(node.querySelector('.vt-role')!);
      return (
        range.getBoundingClientRect().right >
        node.querySelector('.vt-fitc')!.getBoundingClientRect().left
      );
    });
    const lines = await row
      .locator('.vt-money .num')
      .evaluate((node) => Math.round(node.getBoundingClientRect().height));
    expect(lines, `${width}: деньги в одну строку`).toBeLessThan(30);
    expect(touching, `${width}: название не под подписью`).toBe(false);
    expect(overlap, `${width}: дата не под кнопками и не под деньгами`).toBe(false);
  }
});
