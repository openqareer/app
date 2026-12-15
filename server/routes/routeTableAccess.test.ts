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
const PUBLIC_PATHS: readonly RegExp[] = [
  /^\/health$/u,
  /^\/api\/v1\/health$/u,
  /^\/api\/v1\/auth\//u,
  /^\/api\/v1\/(market|vacancies|companies|integrations|provider|desktop|billing)\b/u,
  // Публичные страницы и отписка по ссылке из письма.
  /^\/(vacancies|sitemap\.xml|sitemaps|desktop|downloads)\b/u,
  /^\/api\/v1\/candidate\/notifications\/unsubscribe$/u,
];

/**
 * Эти маршруты сначала проверяют тело и только потом сессию. Действия они не
 * выполняют (пустое тело отклоняется), но порядок надо менять осознанно, поэтому
 * список явный. Когда проверку сессии поставят первой, запись отсюда удаляют.
 */
const VALIDATES_BEFORE_SESSION: readonly string[] = [
  'DELETE /api/v1/account/sessions/x',
  'POST /api/v1/account/email-change-requests',
  'POST /api/v1/account/email-change-requests/current/verification',
  'POST /api/v1/candidate/parse-resume',
  'POST /api/v1/candidate/resume/import',
  'POST /api/v1/resume-builder/keywords',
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
const isPublic = (route: RouteEntry) => PUBLIC_PATHS.some((pattern) => pattern.test(route.url));

describe('таблица маршрутов: доступ без входа (B859)', () => {
  it('в приложении зарегистрировано достаточно маршрутов для проверки', () => {
    expect(routes.length).toBeGreaterThan(300);
    expect(routes.filter(isAdmin).length).toBeGreaterThan(10);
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
      if (VALIDATES_BEFORE_SESSION.includes(`${route.method} ${route.url}`)) continue;
      const result = await denial(route, {});
      if (result) wrong.push(result);
    }
    expect(wrong).toEqual([]);
  }, 240_000);
});
