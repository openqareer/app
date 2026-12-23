import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './fixtures/test';

/**
 * B919: ссылка с ответами на собранной странице переезда открывает результат человека,
 * а не пример. Приложение обязано стартовать и там, где вкладка видима, но кадры не
 * рисуются (перекрытое окно, встроенная панель).
 */
const PAGES = [
  {
    path: '/en/tools/relocation',
    file: 'dist/en/tools-relocation.html',
    query: 'c=DE&p=finance&x=3&d=0&en=A2&f=partner&net=5000&cur=USD&to=RS',
    country: 'Serbia',
    result: 'A route open to you',
    example: 'Three routes open to you',
  },
  {
    path: '/tools/relocation',
    file: 'dist/relocation.html',
    query: 'c=RU&p=finance&x=3&d=0&en=A2&f=partner&net=5000&cur=EUR&to=RS',
    country: 'Сербия',
    result: 'Путь, который вам открыт',
    example: 'Три пути, которые вам открыты',
  },
] as const;

/** Превью не знает адресов сервера: документ отдаём из сборки по настоящему адресу. */
async function serveBuiltPage(page: Page, path: string, file: string): Promise<void> {
  await page.route(
    (url) => url.pathname === path,
    (route) => route.fulfill({ contentType: 'text/html', body: readFileSync(file, 'utf8') }),
  );
  await page.route('**/api/v1/public/currency-rates', (route) =>
    route.fulfill({ json: { data: null } }),
  );
}

const noFrames = (page: Page) =>
  page.addInitScript(() => {
    window.requestAnimationFrame = () => 0;
  });

for (const { path, file, query, country, result, example } of PAGES) {
  test(`${path}: адрес с ответами показывает результат человека`, async ({ page }) => {
    await serveBuiltPage(page, path, file);
    await noFrames(page);
    await page.goto(`${path}?${query}`);
    await expect(page.getByRole('heading', { level: 2, name: result })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.locator('.rl-card h3')).toHaveText([country]);
  });

  test(`${path}: без ответов — пример`, async ({ page }) => {
    await serveBuiltPage(page, path, file);
    await page.goto(path);
    await expect(page.locator('[data-bootstrap-shell]')).toHaveCount(0, { timeout: 15_000 });
    await expect(page.getByRole('heading', { level: 2, name: example })).toBeVisible();
    await expect(page.locator('.rl-card h3')).toHaveCount(3);
  });
}
