import { expect, type Locator } from '@playwright/test';

/** DESIGN.md: цель нажатия не меньше 44 px. */
const MIN = 44;

/**
 * B821: цель нажатия ≥ 44 px по приёмке — от центра цели на 21 px вверх и вниз
 * (и в середине) попадаем в неё же или в её содержимое; метка, привязанная к полю, тоже она.
 * Растянутая область (::after) принадлежит самой цели, поэтому высота рамки не важна.
 */
export async function expectTapTargets(locator: Locator, name: string): Promise<void> {
  expect(await locator.count(), `${name}: цели есть на экране`).toBeGreaterThan(0);
  const misses = await locator.evaluateAll((elements, min) => {
    const owns = (target: Element, hit: Element | null): boolean => {
      if (!hit) return false;
      if (target === hit || target.contains(hit)) return true;
      const label = hit.closest('label');
      return Boolean(label && (label as HTMLLabelElement).control === target);
    };
    const bad: string[] = [];
    for (const element of elements) {
      element.scrollIntoView({ block: 'center' });
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      for (const dy of [-(min / 2 - 1), 0, min / 2 - 1]) {
        const hit = document.elementFromPoint(x, y + dy);
        if (!owns(element, hit)) {
          const what = hit ? `${hit.tagName}.${String(hit.className).slice(0, 40)}` : 'ничто';
          bad.push(
            `«${(element.textContent ?? '').trim().slice(0, 30)}» ${Math.round(rect.width)}×${Math.round(rect.height)}, ${dy > 0 ? '+' : ''}${dy} px → ${what}`,
          );
          break;
        }
      }
    }
    return bad;
  }, MIN);
  expect(misses, `${name}: цели ≥ ${MIN} px`).toEqual([]);
}

/**
 * Строка с галочкой и подписью — одна цель на всю строку: и середина галочки, и середина подписи
 * попадают в одну и ту же метку, а сама строка не ниже 44 px.
 */
export async function expectRowsOneTarget(rows: Locator, name: string): Promise<void> {
  expect(await rows.count(), `${name}: строки есть на экране`).toBeGreaterThan(0);
  const bad = await rows.evaluateAll((elements, min) => {
    const out: string[] = [];
    for (const row of elements) {
      row.scrollIntoView({ block: 'center' });
      const box = row.querySelector('input');
      const label = row.querySelector('label');
      if (!box || !label) {
        out.push('нет галочки или подписи');
        continue;
      }
      const at = (element: Element) => {
        const rect = element.getBoundingClientRect();
        return document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      };
      // Кнопки и ссылки внутри строки лежат выше накладки метки: в центре попадаем в них самих.
      for (const control of row.querySelectorAll('button, a')) {
        if (at(control) !== null && !control.contains(at(control))) {
          out.push(
            `«${(control.getAttribute('aria-label') ?? control.textContent ?? '').trim().slice(0, 30)}» перекрыта накладкой строки`,
          );
        }
      }
      const height = row.getBoundingClientRect().height;
      if ((at(box) !== label && at(box) !== box) || at(label) !== label || height < min) {
        out.push(
          `«${(label.textContent ?? '').trim().slice(0, 30)}» строка ${Math.round(height)} px, галочка → ${at(box)?.tagName}`,
        );
      }
    }
    return out;
  }, MIN);
  expect(bad, `${name}: галочка и подпись — одна цель`).toEqual([]);
}
