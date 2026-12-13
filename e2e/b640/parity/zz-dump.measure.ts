import { writeFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { applyParityFont } from './parityFont.mjs';
import { PARITY_STATES } from './states';

const IDS = (process.env.DUMP_IDS ?? '').split(',').filter(Boolean);
const DUMP = `(() => { const m = document.querySelector('main'); const o = m.getBoundingClientRect(); const out = [];
const walk = (e, d) => { if (d > 6) return; for (const c of e.children) { const r = c.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue; const cs = getComputedStyle(c);
 out.push('  '.repeat(d) + c.tagName.toLowerCase() + (c.className && typeof c.className === 'string' ? '.' + c.className.trim().split(/\\s+/).join('.') : '') + ' [' + Math.round(r.x - o.x) + ',' + Math.round(r.y - o.y) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + '] m:' + cs.margin + ' p:' + cs.padding + ' g:' + cs.gap + ' ' + (c.children.length === 0 ? (c.textContent || '').trim().slice(0, 28) : ''));
 walk(c, d + 1); } }; walk(m, 0); return out.join('\\n'); })()`;
for (const id of IDS) {
  test(`dump ${id}`, async ({ page }, testInfo) => {
    const state = PARITY_STATES.find((s) => s.id === id);
    if (!state) throw new Error(id);
    await state.open(page);
    await applyParityFont(page);
    const text: string = await page.evaluate(DUMP);
    const w = testInfo.project.use.viewport?.width;
    writeFileSync(`/tmp/dump-${id.replace('#', '_')}-${w}.txt`, text);
  });
}
