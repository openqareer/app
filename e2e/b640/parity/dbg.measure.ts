import { test } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { PARITY_STATES } from './states';
test('dbg', async ({ page }, info) => {
  const [id, sel] = (process.env.DBG ?? '').split('@@');
  const st = PARITY_STATES.find((s) => s.id === id)!;
  await st.open(page);
  const out = await page.evaluate((sel) =>
    [...document.querySelectorAll(sel)].slice(0, 40).map((n) => {
      const r = n.getBoundingClientRect();
      const c = getComputedStyle(n);
      return `${n.tagName}.${n.className} x=${Math.round(r.x)} y=${Math.round(r.y * 10) / 10} w=${Math.round(r.width)} h=${r.height} pad=${c.padding} mar=${c.margin} lh=${c.lineHeight} fs=${c.fontSize} gap=${c.gap}`;
    }), sel);
  writeFileSync('/tmp/dbg-' + info.project.name + '.txt', out.join('\n'));
});
