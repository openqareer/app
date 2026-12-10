import { test } from '@playwright/test';
import { applyParityFont } from './parityFont.mjs';
import { PARITY_STATES } from './states';
for (const state of PARITY_STATES.filter((s) => s.id === process.env.ST)) {
  test(`zz ${state.id}`, async ({ page }) => {
    await state.open(page);
    await applyParityFont(page);
    const out = await page.evaluate((sel) => [...document.querySelectorAll(sel)].map((e) => { const r = e.getBoundingClientRect(); return `${e.tagName}.${e.className} y${Math.round(r.y)} h${Math.round(r.height * 10) / 10} x${Math.round(r.x)} w${Math.round(r.width)}`; }).join('\n'), process.env.SEL ?? 'main label');
    console.log('RECTS\n' + out);
  });
}
