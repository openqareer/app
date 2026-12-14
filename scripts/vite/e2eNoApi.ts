// B853: в e2e API нет. Охранник e2e/fixtures/test.ts ловит запросы внутри браузера, но часть
// всё равно доходит до превью: задержанный мок, чью страницу спек уже закрыл, браузер отпускает в
// сеть. Без этого плагина прокси стучался на 127.0.0.1:3210 и сыпал ECONNREFUSED в лог CI.
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

type Middleware = (req: IncomingMessage, res: ServerResponse, next: () => void) => void;

const API_PATH = /^\/(?:api|health)(?:[/?]|$)/u;

export function answerUnmockedApi(log: (line: string) => void): Middleware {
  return (req, res, next) => {
    if (!API_PATH.test(req.url ?? '')) return next();
    const message = `нет мока для ${req.method} ${req.url}`;
    log(`[e2e] ${message}`);
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: { code: 'e2e_unmocked', message } }));
  };
}

/** Включается только переменной E2E_NO_API=1 (её задают конфиги Playwright). */
export function e2eNoApi(enabled: boolean): Plugin {
  return {
    name: 'oq-e2e-no-api',
    // Без возврата функции: middleware встаёт раньше прокси.
    configurePreviewServer(server) {
      if (enabled) server.middlewares.use(answerUnmockedApi((line) => console.warn(line)));
    },
  };
}
