import { expect, test, type Page } from '../fixtures/test';
import { openCabinet } from './vacanciesFixture';

/** B942: значок «Откликнулись» стоит в потоке строки и не ложится на название и компанию. */
const TITLES = [
  'Директор по ИИ',
  'Операционный директор / Исполнительный директор',
  'Операционный директор / Управляющий сетью фитнес-клубов и спортивных центров региона',
];
const COMPANIES = [
  'Частный работодатель',
  'Частный работодатель',
  'Объединённая сеть фитнес-клубов и спортивных центров «Северо-Запад»',
];

/** Сколько пар «значок — строка текста» той же вакансии пересекаются. */
async function overlaps(page: Page): Promise<{ marks: number; hits: string[]; taller: number[] }> {
  return page.evaluate(() => {
    const hits: string[] = [];
    let marks = 0;
    for (const row of document.querySelectorAll('.b640 table.vt tr.vt-row')) {
      const mark = row.querySelector('.vt-co-u .va-tag');
      if (!mark) continue;
      marks += 1;
      const m = mark.getBoundingClientRect();
      for (const text of row.querySelectorAll('.vt-toggle > span, .vt-co, .vt-geo-u')) {
        const range = document.createRange();
        range.selectNodeContents(text);
        const crosses = [...range.getClientRects()].some(
          (r) =>
            Math.min(r.right, m.right) - Math.max(r.left, m.left) > 0.5 &&
            Math.min(r.bottom, m.bottom) - Math.max(r.top, m.top) > 0.5,
        );
        if (crosses) hits.push(`${marks}: ${text.textContent}`);
      }
    }
    // Отметка не добавляет строке компании высоты: та остаётся кратной строке текста.
    const taller = [...document.querySelectorAll<HTMLElement>('.b640 table.vt .vt-co-u')]
      .map(
        (line) =>
          line.getBoundingClientRect().height / parseFloat(getComputedStyle(line).lineHeight),
      )
      .filter((lines) => Math.abs(lines - Math.round(lines)) > 0.05);
    return { marks, hits, taller };
  });
}

test.describe('B942: значок отклика в списке вакансий', () => {
  for (const width of [390, 280]) {
    test(`на ${width} не пересекается с названием и компанией`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openCabinet(page, '/app/vacancies', {
        total: 3,
        applied: { 0: '2026-12-16', 1: '2026-12-16', 2: '2026-12-16' },
        itemsMap: (items) =>
          items.map((item, index) => ({
            ...item,
            cluster: {
              ...item.cluster,
              canonicalTitle: TITLES[index % TITLES.length]!,
              canonicalCompany: COMPANIES[index % COMPANIES.length]!,
            },
          })),
      });
      await expect(page.locator('.b640 .vt-co-u .va-tag').first()).toBeVisible();
      // Рамки строк текста выше самих букв: проверяется поток, а не пиксели глифов.
      await page.evaluate(() => document.fonts.ready);

      const result = await overlaps(page);
      expect(result.marks).toBe(3);
      expect(result.hits).toEqual([]);
      expect(result.taller).toEqual([]);
    });
  }
});
