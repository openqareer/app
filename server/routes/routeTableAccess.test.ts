import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import type { AuthPrincipal, SessionAuth } from '../auth/authService';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { config, noSessions, successProvider } from '../appTestHarness';

/**
 * B859: список маршрутов берётся из зарегистрированных в приложении, руками он не
 * ведётся. Закрытый маршрут без входа и под обычным пользователем отвечает 401/403.
 * Публичные маршруты кандидата перечислены явно; новый публичный маршрут без записи
 * здесь роняет тест, и это намеренно.
 */
/**
 * Точный перечень «метод + путь» маршрутов, которые отвечают без входа. Всё остальное
 * без входа даёт 401/403 (или «маршрута нет» у кабинета B640). Новый открытый маршрут
 * без записи здесь роняет тест, и это намеренно: репозиторий публичный.
 */
const PUBLIC_PATHS: readonly string[] = [
  'GET /health',
  'GET /api/v1/health',
  // Вход, регистрация, сброс пароля, обмен кода приложения: сессии у человека ещё нет.
  'POST /api/v1/auth/register',
  'POST /api/v1/auth/login',
  'POST /api/v1/auth/login/two-factor',
  'POST /api/v1/auth/logout',
  'GET /api/v1/auth/me',
  'POST /api/v1/auth/passkey/options',
  'POST /api/v1/auth/passkey',
  'POST /api/v1/auth/password-reset-requests',
  'POST /api/v1/auth/password-resets',
  'POST /api/v1/auth/app-code/exchange',
  // Гостевые инструменты на лендинге, с лимитом до входа.
  'POST /api/v1/candidate/parse-resume',
  'POST /api/v1/resume-builder/keywords',
  'GET /api/v1/market/hh',
  // Публичный каталог компаний и сводка.
  'GET /api/v1/companies',
  'GET /api/v1/companies/stats',
  'GET /api/v1/companies/x',
  // Ссылки скачивания приложения.
  'GET /api/v1/desktop/macos',
  'GET /api/v1/desktop/windows',
  'GET /api/v1/desktop/release',
  // Вебхук платёжной системы: подпись проверяет сам маршрут.
  'POST /api/v1/billing/robokassa/result',
  'GET /api/v1/billing/robokassa/result',
  // Отписка по ссылке из письма.
  'GET /api/v1/candidate/notifications/unsubscribe',
  'POST /api/v1/candidate/notifications/unsubscribe',
  // Публичные страницы вакансий и карта сайта.
  'GET /vacancies',
  'GET /vacancies/search-index.json',
  'GET /vacancies/resolve.json',
  'GET /vacancies/home-counts.json',
  'GET /vacancies/match-bundle.json',
  'GET /vacancies/page/x',
  'GET /vacancies/job/x',
  'GET /vacancies/x',
  'GET /vacancies/x/page/x',
  'GET /vacancies/x/x',
  'GET /vacancies/x/x/page/x',
  // B918: тот же публичный каталог на пяти языках.
  ...['en', 'de', 'es', 'pt-br', 'fr'].flatMap((code) =>
    [
      '',
      '/search-index.json',
      '/resolve.json',
      '/home-counts.json',
      '/page/x',
      '/job/x',
      '/x',
      '/x/page/x',
      '/x/x',
      '/x/x/page/x',
    ].map((path) => `GET /${code}/vacancies${path}`),
  ),
  'GET /sitemap.xml',
  'GET /desktop/x',
  'GET /sitemaps/x',
  'GET /downloads/openqareer-macos.dmg',
  'GET /downloads/openqareer-windows.exe',
  'GET /downloads/x',
];

const candidate: AuthPrincipal = {
  userId: 'candidate-1',
  username: 'candidate.test',
  email: null,
  displayName: null,
  role: 'candidate',
  isTest: true,
  candidate: null,
};

const sessions: SessionAuth = {
  ...noSessions,
  authenticate: async (token: string) => (token === 'candidate-session' ? candidate : null),
};

interface RouteEntry {
  readonly method: string;
  readonly url: string;
}

/** Разбирает вывод `printRoutes` (радиксное дерево) в плоский список методов и путей. */
export function routesFromTree(tree: string): readonly RouteEntry[] {
  const stack: string[] = [];
  const routes: RouteEntry[] = [];
  for (const line of tree.split('\n')) {
    const at = line.indexOf('── ');
    if (at < 0) continue;
    const depth = Math.floor(at / 4);
    const text = line.slice(at + 3).trim();
    const open = text.indexOf(' (');
    const segment = (open < 0 ? text : text.slice(0, open)).split('|')[0] ?? '';
    stack.length = depth;
    stack[depth] = segment;
    if (open < 0) continue;
    const methods = text.slice(open + 2, -1).split(',').map((m) => m.trim());
    const url = stack.join('').replace(/:[A-Za-z0-9_]+/gu, 'x').replace(/\*/gu, 'x');
    for (const method of methods) if (method !== 'HEAD') routes.push({ method, url });
  }
  return routes;
}

let app: Awaited<ReturnType<typeof buildApp>>;
let routes: readonly RouteEntry[] = [];

beforeAll(async () => {
  const candidateStore = new SqliteCandidateStore({
    databasePath: ':memory:',
    encryptionKey: config.dataEncryptionKey,
  });
  app = await buildApp({
    config,
    coachProvider: successProvider,
    candidateStore,
    authService: sessions,
    serveStatic: false,
  });
  await app.ready();
  routes = routesFromTree(app.printRoutes({ commonPrefix: false }));
}, 120_000);

afterAll(async () => {
  await app.close();
});

/** 401/403, либо «такого маршрута нет» от кабинета B640, который не показывает себя без входа. */
async function denial(route: RouteEntry, headers: Record<string, string>): Promise<string | null> {
  const response = await app.inject({
    method: route.method as 'GET',
    url: route.url,
    headers: { origin: 'http://localhost:3000', ...headers },
    payload: route.method === 'GET' || route.method === 'DELETE' ? undefined : {},
  });
  const status = response.statusCode;
  if (status === 401 || status === 403) return null;
  const notFound = status === 404 && response.body.includes('route_not_found');
  return notFound ? null : `${route.method} ${route.url} → ${status}`;
}

const isAdmin = (route: RouteEntry) => /^\/api(\/v1)?\/admin\//u.test(route.url);
const isPublic = (route: RouteEntry) => PUBLIC_PATHS.includes(`${route.method} ${route.url}`);

describe('таблица маршрутов: доступ без входа (B859)', () => {
  it('в приложении зарегистрировано достаточно маршрутов для проверки', () => {
    expect(routes.length).toBeGreaterThan(300);
    expect(routes.filter(isAdmin).length).toBeGreaterThan(10);
  });

  it('в перечне публичных нет записей о несуществующих маршрутах', () => {
    const known = new Set(routes.map((r) => `${r.method} ${r.url}`));
    expect(PUBLIC_PATHS.filter((entry) => !known.has(entry))).toEqual([]);
  });

  it('все /admin-маршруты без входа и под обычным пользователем закрыты', async () => {
    const wrong: string[] = [];
    for (const route of routes.filter(isAdmin)) {
      for (const headers of [{}, { authorization: 'Bearer candidate-session' }] as Array<Record<string, string>>) {
        const result = await denial(route, headers);
        if (result) wrong.push(result);
      }
    }
    expect(wrong).toEqual([]);
  }, 120_000);

  it('маршруты кандидата без входа закрыты, кроме явного перечня публичных', async () => {
    const wrong: string[] = [];
    for (const route of routes.filter((r) => !isAdmin(r) && !isPublic(r))) {
      const result = await denial(route, {});
      if (result) wrong.push(result);
    }
    expect(wrong).toEqual([]);
  }, 240_000);
});
