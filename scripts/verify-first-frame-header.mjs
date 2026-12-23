/**
 * B874: шапка готовой страницы оформлена до запуска приложения. Переключатель языка стоит
 * в документе сразу, а его стили раньше подключал только React: без них на 390 px вошедший
 * видел «Русский +», документ был шире окна и кнопка меню уезжала за край.
 *
 * Отдельный запуск после сборки: `node scripts/verify-first-frame-header.mjs`.
 */
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';

const WIDTH = 390;
const PAGES = ['', 'tariffs', 'faq', 'support', 'about', 'relocation', 'salary-calculator'];
/** Вход приложения не приезжает: проверяется именно первый кадр. */
const APP_ENTRY = /\/assets\/index-[^/]+\.js$/u;

export async function verifyFirstFrameHeader(browser, baseUrl) {
  const context = await browser.newContext({ viewport: { width: WIDTH, height: 844 } });
  await context.route(APP_ENTRY, (route) => route.abort());
  // Вошедший: «Открыть кабинет» — самая длинная кнопка шапки.
  await context.addInitScript(() => localStorage.setItem('oq_signed_in', '1'));
  const page = await context.newPage();
  const broken = [];
  for (const path of PAGES) {
    await page.goto(`${baseUrl}${path}`, { waitUntil: 'load' });
    const state = await page.evaluate(() => {
      const menu = document.querySelector('.ps-top .ps-menu-btn')?.getBoundingClientRect();
      const bar = document.querySelector('.ps-top .ps-lang.is-bar > summary');
      return {
        document: document.documentElement.scrollWidth,
        menuRight: menu && menu.width > 0 ? Math.round(menu.right) : null,
        // Без стилей переключателя у кнопки остаётся «+» от вопросов-ответов.
        plus: bar ? getComputedStyle(bar, '::after').content.includes('+') : false,
      };
    });
    const fits = state.document <= WIDTH && state.menuRight !== null && state.menuRight <= WIDTH;
    if (!fits || state.plus) broken.push(`/${path} ${JSON.stringify(state)}`);
  }
  await context.close();
  if (broken.length > 0) {
    throw new Error(`Шапка до запуска приложения сломана на ${WIDTH} px:\n${broken.join('\n')}`);
  }
  return PAGES.length;
}

async function main() {
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
  const browser = await chromium.launch({ headless: true });
  try {
    const { port } = server.httpServer.address();
    const pages = await verifyFirstFrameHeader(browser, `http://127.0.0.1:${port}/`);
    process.stdout.write(`first-frame header fits ${WIDTH}px on ${pages} pages\n`);
  } finally {
    await browser.close();
    await server.close();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
