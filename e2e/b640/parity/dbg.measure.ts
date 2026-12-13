import { test } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { PARITY_STATES } from './states';
test('dbg', async ({ page }, info) => {
  const [id, sel] = (process.env.DBG ?? '').split('@@');
  const st = PARITY_STATES.find((s) => s.id === id)!;
  try { await st.open(page); } catch (e) { writeFileSync("/tmp/dbg-" + info.project.name + ".txt", "OPENFAIL " + String(e).slice(0,200) + "\n" + (await page.evaluate(() => document.body.innerText)).slice(0, 1500)); return; }
  if (sel.startsWith('T:')) {
    const t = await page.evaluate((q) => (document.querySelector(q) as HTMLElement).innerText, sel.slice(2));
    writeFileSync('/tmp/dbg-' + info.project.name + '.txt', t);
    return;
  }
  const out = await page.evaluate((sel) =>
    [...document.querySelectorAll(sel)].slice(0, 40).map((n) => {
      const r = n.getBoundingClientRect();
      const c = getComputedStyle(n);
      return `${n.tagName}.${n.className} x=${Math.round(r.x)} y=${Math.round(r.y * 10) / 10} w=${Math.round(r.width)} h=${r.height} pad=${c.padding} mar=${c.margin} lh=${c.lineHeight} fs=${c.fontSize} gap=${c.gap}`;
    }), sel);
  writeFileSync('/tmp/dbg-' + info.project.name + '.txt', out.join('\n'));
});
