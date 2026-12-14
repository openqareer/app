// B853: общий `test` всех спеков. API в e2e нет: запрос без мока получает предсказуемый 404, а
// тест падает с именем запроса и спека. То, что браузер отпускает в сеть уже после проверки
// (задержанный мок закрытой страницы), отвечает само превью — scripts/vite/e2eNoApi.ts.
import { test as base, expect, type BrowserContext } from '@playwright/test';

export * from '@playwright/test';

type Browser = BrowserContext extends { browser(): infer B } ? NonNullable<B> : never;

// Запросы, которые делает любая страница без входа. Ключ доступа страница входа предлагает сама;
// отказ она молча пропускает.
const GUEST_ANSWERS: Readonly<Record<string, { status?: number; json: unknown }>> = {
  'GET /api/v1/auth/me': { json: { data: null } },
  'GET /api/v1/desktop/release': { json: { data: { available: false } } },
  'POST /api/v1/auth/passkey/options': { status: 404, json: { error: { code: 'not_found' } } },
};

/**
 * Ловит запросы к API, не разобранные моками. Маршрут вешается на контекст: `page.route` и
 * `route.fallback()` спека имеют приоритет над ним, так что моки он не перехватывает.
 */
async function guardApi(
  context: BrowserContext,
  origin: string,
  unmocked: string[],
): Promise<void> {
  await context.route(
    (url) => url.origin === origin && /^\/(?:api|health)(?:\/|$)/u.test(url.pathname),
    async (route) => {
      const request = route.request();
      const { pathname, search } = new URL(request.url());
      const guest = GUEST_ANSWERS[`${request.method()} ${pathname}`];
      if (guest) return route.fulfill(guest);
      unmocked.push(`${request.method()} ${pathname}${search}`);
      await route.fulfill({
        status: 404,
        json: { error: { code: 'e2e_unmocked', message: `нет мока для ${pathname}` } },
      });
    },
  );
}

/** Контексты, которые спек открывает сам (`browser.newContext()`), проверяются так же. */
function guardNewContexts(browser: Browser, origin: string, unmocked: string[]): () => void {
  const open = browser.newContext;
  browser.newContext = async (...options) => {
    const context = await open.apply(browser, options);
    await guardApi(context, origin, unmocked);
    return context;
  };
  return () => {
    browser.newContext = open;
  };
}

export const test = base.extend<{ apiGuard: void }>({
  apiGuard: [
    async ({ browser, context, baseURL }, use, testInfo) => {
      const origin = new URL(baseURL ?? 'http://127.0.0.1:4173').origin;
      const unmocked: string[] = [];
      await guardApi(context, origin, unmocked);
      const restore = guardNewContexts(browser, origin, unmocked);
      try {
        await use();
      } finally {
        restore();
      }
      const list = [...new Set(unmocked)].join('\n');
      expect(
        unmocked,
        `немоканный запрос в спеке ${testInfo.titlePath[0]}: добавьте page.route\n${list}`,
      ).toEqual([]);
    },
    { auto: true },
  ],
});
