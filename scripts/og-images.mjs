/**
 * B914: 1200x630 share pictures of the public pages, variant A.
 * Run: node scripts/og-images.mjs [sheet.png] [name ...]  (writes public/og/<name>-<version>.png,
 * commit them; `sheet.png` is one sheet with the drawn pictures for review, names limit the run).
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { OG_PICTURES, OG_VERSION } from './og/content.mjs';
import { toPalettePng } from './og/palette.mjs';
import { HEIGHT, pictureHtml, WIDTH } from './og/template.mjs';

const OUTPUT = new URL('../public/og/', import.meta.url);

/** Text outside the safe area or its card; an empty list means the picture is fine. */
function overflowingText() {
  const texts = document.createTreeWalker(document.querySelector('.p'), NodeFilter.SHOW_TEXT);
  const found = [];
  const card = document.querySelector('.card').getBoundingClientRect();
  while (texts.nextNode()) {
    const node = texts.currentNode;
    if (!node.data.trim()) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const box = range.getBoundingClientRect();
    const inCard = node.parentElement.closest('.card');
    const right = inCard ? card.right - 14 : card.left - 14;
    if (box.left < 58 || box.right > right || box.top < 34 || box.bottom > 596)
      found.push(node.data);
  }
  const rows = [...document.querySelectorAll('.row,.fit')];
  if (rows.some((row) => row.scrollHeight > row.clientHeight + 1)) found.push('card overflow');
  const logo = document.querySelector('.logo').getBoundingClientRect();
  if (document.querySelector('h1').getBoundingClientRect().top < logo.bottom + 24)
    found.push('heading under the logo');
  return found;
}

async function writeSheet(tab, files, path) {
  const images = files
    .map(
      ({ name, png }) =>
        `<figure><img src="data:image/png;base64,${png.toString('base64')}"><figcaption>${name}</figcaption></figure>`,
    )
    .join('');
  await tab.setViewportSize({ width: 2040, height: 600 });
  await tab.setContent(
    `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:32px;background:#d9dde3;font:22px sans-serif;display:grid;grid-template-columns:repeat(3,1fr);gap:24px}figure{margin:0}img{width:100%;display:block}figcaption{padding-top:6px}</style>${images}`,
  );
  await tab.screenshot({ path, fullPage: true });
}

await mkdir(OUTPUT, { recursive: true });
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT } });
  const tab = await context.newPage();
  const files = [];
  const [sheet, ...names] = process.argv.slice(2);
  for (const picture of OG_PICTURES.filter(({ name }) => !names.length || names.includes(name))) {
    await tab.setContent(pictureHtml(picture));
    await tab.evaluate(() => document.fonts.ready);
    const problems = await tab.evaluate(overflowingText);
    if (problems.length > 0) {
      process.exitCode = 1;
      process.stderr.write(`${picture.name}: ${problems.join(' | ')}\n`);
    }
    const png = toPalettePng(await tab.screenshot({ type: 'png' }));
    await writeFile(new URL(`${picture.name}-${picture.version ?? OG_VERSION}.png`, OUTPUT), png);
    files.push({ name: picture.name, png });
  }
  if (sheet) await writeSheet(tab, files, sheet);
} finally {
  await browser.close();
}
