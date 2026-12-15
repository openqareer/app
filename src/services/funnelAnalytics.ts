/**
 * B864: шаги воронки в кабинете для собственного Matomo (stats.openqareer.com).
 *
 * Правила, которые держат тесты:
 *  - считается только по отдельному согласию на кабинет (ключ `oq-consent-cabinet`,
 *    версия 1); прежнее согласие `mt` кабинет не включает; отказ и отзыв действуют
 *    со следующего запроса, потому что выбор читается при каждом шаге;
 *  - шаг засчитывается по успешному ответу сервера, а не по нажатию;
 *  - в Matomo уходят название шага, шаблон маршрута без параметров, случайный
 *    идентификатор посетителя и исходный источник из его cookie Matomo (_pk_id,
 *    _pk_ref); поля запроса заданы белым списком `FUNNEL_REQUEST_FIELDS`;
 *    title и referrer кабинета не передаются; ни ID пользователя и вакансии,
 *    ни почты, роли, компании, суммы, имени файла; IP и браузер сервер видит из
 *    самого запроса, как на публичных страницах;
 *  - в окне .app (Tauri) и вне openqareer.com счётчика нет.
 */

export const FUNNEL_STEPS = [
  'signup_completed',
  'resume_uploaded',
  'role_selected',
  'vacancy_opened',
  'application_sent',
  'tariff_chosen',
  'payment_succeeded',
] as const;
export type FunnelStep = (typeof FUNNEL_STEPS)[number];

export const FUNNEL_CONSENT_KEY = 'oq-consent-cabinet';
export const FUNNEL_CONSENT_VERSION = 1;
const CONSENT_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;
const TRACKER_URL = 'https://stats.openqareer.com/matomo.php';
const SITE_ID = '1';
const PUBLIC_ORIGIN = 'https://openqareer.com';
const EVENT_CATEGORY = 'oq_funnel';

/** Единственные поля, которые могут уйти в Matomo. Тест сверяет запрос с этим списком. */
export const FUNNEL_REQUEST_FIELDS = [
  'idsite',
  'rec',
  'apiv',
  'send_image',
  'rand',
  'url',
  'e_c',
  'e_a',
  '_id',
  '_ref',
] as const;

/** Статические части маршрутов кабинета; всё остальное (id, slug) становится `:param`. */
const STATIC_SEGMENTS: ReadonlySet<string> = new Set([
  'app',
  'signup',
  'login',
  'vacancies',
  'responses',
  'profile',
  'today',
  'tariffs',
  'account',
  'billing',
  'career',
  'roles',
  'diary',
  'goals',
  'new',
  'consultant',
  'history',
  'connections',
  'security',
  'data',
  'resume',
  'interview',
]);

export interface FunnelEnvironment {
  readonly now: () => number;
  readonly pathname: string;
  readonly hostname: string;
  readonly cookie: string;
  readonly isDesktop: boolean;
  readonly readStorage: (key: string) => string | null;
  readonly send: (url: string) => void;
  readonly random: () => number;
}

/** Согласие на кабинет: версия 1, `mc === true`, не старше года. */
export function funnelConsentGranted(raw: string | null, nowMs: number): boolean {
  if (!raw) return false;
  try {
    const saved = JSON.parse(raw) as { v?: unknown; mc?: unknown; at?: unknown };
    const at = typeof saved.at === 'string' ? Date.parse(saved.at) : Number.NaN;
    return (
      saved.v === FUNNEL_CONSENT_VERSION &&
      saved.mc === true &&
      Number.isFinite(at) &&
      nowMs - at < CONSENT_MAX_AGE_MS
    );
  } catch {
    return false;
  }
}

/** Шаблон маршрута: известные слова остаются, идентификаторы и slug заменяются. */
export function routeTemplate(pathname: string): string {
  const parts = pathname
    .split('?')[0]
    .split('#')[0]
    .split('/')
    .filter((part) => part.length > 0)
    .slice(0, 4)
    .map((part) => (STATIC_SEGMENTS.has(part) ? part : ':param'));
  return `${PUBLIC_ORIGIN}/${parts.join('/')}`;
}

interface Rule {
  readonly method: 'GET' | 'POST';
  readonly path: RegExp;
  readonly step: FunnelStep;
  /** Условие по телу запроса; без него шаг от тела не зависит. */
  readonly body?: (body: Readonly<Record<string, unknown>>) => boolean;
  /** Условие по телу ответа (оплата засчитывается только по статусу `paid`). */
  readonly response?: (data: Readonly<Record<string, unknown>>) => boolean;
}

const RULES: readonly Rule[] = [
  { method: 'POST', path: /^\/api\/v1\/auth\/register$/u, step: 'signup_completed' },
  { method: 'POST', path: /^\/api\/v1\/candidate\/resume\/import$/u, step: 'resume_uploaded' },
  {
    method: 'POST',
    path: /^\/api\/v1\/candidate\/career-roles$/u,
    step: 'role_selected',
    body: (body) => body.action === 'add',
  },
  { method: 'POST', path: /^\/api\/v1\/candidate\/strategy$/u, step: 'role_selected' },
  {
    method: 'POST',
    path: /^\/api\/v1\/candidate\/manual-applications\/[^/]+\/sent$/u,
    step: 'application_sent',
  },
  {
    method: 'POST',
    path: /^\/api\/v1\/candidate\/vacancy-applications$/u,
    step: 'application_sent',
    body: (body) => body.status === 'applied',
  },
  {
    method: 'POST',
    path: /^\/api\/v1\/candidate\/hh\/applications\/[^/]+\/result$/u,
    step: 'application_sent',
    body: (body) => body.outcome === 'sent',
  },
  { method: 'POST', path: /^\/api\/v1\/candidate\/billing\/checkouts$/u, step: 'tariff_chosen' },
  {
    method: 'GET',
    path: /^\/api\/v1\/candidate\/billing\/checkouts\/[^/]+$/u,
    step: 'payment_succeeded',
    response: (data) => data.status === 'paid',
  },
];

export interface FunnelRequest {
  readonly method: string;
  readonly path: string;
  readonly body?: unknown;
}

function asRecord(value: unknown): Readonly<Record<string, unknown>> {
  return value !== null && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function parseBody(body: unknown): Readonly<Record<string, unknown>> {
  if (typeof body !== 'string') return {};
  try {
    return asRecord(JSON.parse(body));
  } catch {
    return {};
  }
}

/** Какое правило подходит запросу; `null` — запрос не шаг воронки. */
export function matchFunnelRule(request: FunnelRequest): Rule | null {
  const method = request.method.toUpperCase();
  const path = request.path.replace(/^https?:\/\/[^/]+/u, '').split('?')[0];
  const body = parseBody(request.body);
  for (const rule of RULES) {
    if (rule.method !== method || !rule.path.test(path)) continue;
    if (rule.body && !rule.body(body)) continue;
    return rule;
  }
  return null;
}

/** Идентификатор посетителя Matomo из cookie `_pk_id` (16 hex), общий с публичными страницами. */
export function matomoVisitorId(cookie: string): string | null {
  const pair = cookie.split(';').find((part) => part.trim().startsWith('_pk_id.1.'));
  const value = pair?.split('=')[1]?.split('.')[0] ?? '';
  return /^[0-9a-f]{16}$/u.test(value) ? value : null;
}

/** Исходный источник перехода из cookie `_pk_ref`: до 4 строк и чисел, без чужих полей. */
export function matomoReferrerAttribution(cookie: string): string | null {
  const pair = cookie.split(';').find((part) => part.trim().startsWith('_pk_ref.1.'));
  const raw = pair?.slice(pair.indexOf('=') + 1) ?? '';
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(decodeURIComponent(raw));
    if (!Array.isArray(parsed) || parsed.length === 0 || parsed.length > 4) return null;
    const clean = parsed.map((item) =>
      typeof item === 'string' ? item.slice(0, 300) : typeof item === 'number' ? item : '',
    );
    return JSON.stringify(clean);
  } catch {
    return null;
  }
}

/** Весь исходящий запрос: только поля из `FUNNEL_REQUEST_FIELDS`. */
export function buildFunnelRequestUrl(
  step: FunnelStep,
  env: Pick<FunnelEnvironment, 'pathname' | 'cookie' | 'random'>,
): string {
  const params = new URLSearchParams();
  params.set('idsite', SITE_ID);
  params.set('rec', '1');
  params.set('apiv', '1');
  params.set('send_image', '0');
  params.set('rand', String(Math.floor(env.random() * 1_000_000_000)));
  params.set('url', routeTemplate(env.pathname));
  params.set('e_c', EVENT_CATEGORY);
  params.set('e_a', step);
  const visitor = matomoVisitorId(env.cookie);
  if (visitor) params.set('_id', visitor);
  const referrer = matomoReferrerAttribution(env.cookie);
  if (referrer) params.set('_ref', referrer);
  return `${TRACKER_URL}?${params.toString()}`;
}

function allowedHost(env: FunnelEnvironment): boolean {
  if (env.hostname === 'openqareer.com' || env.hostname === 'www.openqareer.com') return true;
  return env.readStorage('oq-analytics-dev') === '1';
}

const sentThisPage = new Set<FunnelStep>();

/** Для тестов: забыть, какие шаги уже ушли на этой странице. */
export function resetFunnelState(): void {
  sentThisPage.clear();
}

/** Отправить шаг, если есть согласие и окружение подходит. Возвращает, ушёл ли запрос. */
export function trackFunnelStep(step: FunnelStep, env: FunnelEnvironment): boolean {
  if (env.isDesktop || !allowedHost(env)) return false;
  if (!funnelConsentGranted(env.readStorage(FUNNEL_CONSENT_KEY), env.now())) return false;
  if (sentThisPage.has(step)) return false;
  sentThisPage.add(step);
  env.send(buildFunnelRequestUrl(step, env));
  return true;
}

/**
 * Вызывается транспортом кабинета после каждого ответа. Никогда не бросает и не
 * ждёт: сбой счётчика не должен задеть работу кабинета.
 */
export function reportFunnelResponse(
  request: FunnelRequest,
  response: Response,
  env: FunnelEnvironment,
): void {
  try {
    if (!response.ok) return;
    const rule = matchFunnelRule(request);
    if (!rule) return;
    if (!rule.response) {
      trackFunnelStep(rule.step, env);
      return;
    }
    const check = rule.response;
    void response
      .clone()
      .json()
      .then((payload: unknown) => {
        if (check(asRecord(asRecord(payload).data))) trackFunnelStep(rule.step, env);
      })
      .catch(() => undefined);
  } catch {
    // Счётчик не должен влиять на кабинет.
  }
}

/** Шаг, который клиент видит сам: экран вакансии показан человеку (не предзагрузка текста). */
export function trackFunnelStepNow(step: FunnelStep): void {
  try {
    const env = browserFunnelEnvironment();
    if (env) trackFunnelStep(step, env);
  } catch {
    // Счётчик не должен влиять на кабинет.
  }
}

/** Окружение браузера; `undefined` вне браузера. */
export function browserFunnelEnvironment(): FunnelEnvironment | undefined {
  if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;
  return {
    now: () => Date.now(),
    pathname: window.location.pathname,
    hostname: window.location.hostname,
    cookie: document.cookie,
    isDesktop: '__TAURI_INTERNALS__' in window,
    readStorage: (key) => {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    send: (url) => {
      void fetch(url, {
        method: 'GET',
        mode: 'no-cors',
        credentials: 'omit',
        keepalive: true,
        referrerPolicy: 'no-referrer',
      }).catch(() => undefined);
    },
    random: () => Math.random(),
  };
}
