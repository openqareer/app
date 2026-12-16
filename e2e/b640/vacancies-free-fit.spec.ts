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
