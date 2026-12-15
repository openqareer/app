// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FUNNEL_CONSENT_KEY,
  FUNNEL_REQUEST_FIELDS,
  FUNNEL_STEPS,
  browserFunnelEnvironment,
  buildFunnelRequestUrl,
  funnelConsentGranted,
  matchFunnelRule,
  reportFunnelResponse,
  resetFunnelState,
  routeTemplate,
  trackFunnelStep,
  type FunnelEnvironment,
} from './funnelAnalytics';

const NOW = Date.parse('2026-12-15T12:00:00Z');
const CONSENT = JSON.stringify({ v: 1, mc: true, at: '2026-12-01T00:00:00Z' });

function makeEnv(over: Partial<FunnelEnvironment> & { consent?: string | null } = {}) {
  const sent: string[] = [];
  const storage: Record<string, string | null> = {
    [FUNNEL_CONSENT_KEY]: over.consent === undefined ? CONSENT : over.consent,
  };
  const env: FunnelEnvironment = {
    now: () => NOW,
    pathname: '/app/vacancies/3f2a9c1e-0000-4000-8000-123456789abc',
    hostname: 'openqareer.com',
    cookie: '',
    isDesktop: false,
    readStorage: (key) => storage[key] ?? null,
    send: (url) => sent.push(url),
    random: () => 0.5,
    ...over,
  };
  return { env, sent, storage };
}

const ok = (data: unknown = {}) =>
  new Response(JSON.stringify({ data }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

beforeEach(() => resetFunnelState());

describe('согласие на кабинет', () => {
  it.each([
    ['нет выбора', null],
    ['только прежнее mt', JSON.stringify({ ym: true, mt: true, at: '2026-12-01T00:00:00Z' })],
    ['отказ', JSON.stringify({ v: 1, mc: false, at: '2026-12-01T00:00:00Z' })],
    ['другая версия', JSON.stringify({ v: 2, mc: true, at: '2026-12-01T00:00:00Z' })],
    ['просрочено', JSON.stringify({ v: 1, mc: true, at: '2025-11-01T00:00:00Z' })],
    ['мусор', '{не json'],
  ])('без согласия ничего не уходит: %s', (_name, consent) => {
    const { env, sent } = makeEnv({ consent });
    for (const step of FUNNEL_STEPS) expect(trackFunnelStep(step, env)).toBe(false);
    expect(sent).toEqual([]);
  });

  it('согласие версии 1 действует, отзыв срабатывает со следующего шага', () => {
    const { env, sent, storage } = makeEnv();
    expect(funnelConsentGranted(CONSENT, NOW)).toBe(true);
    expect(trackFunnelStep('signup_completed', env)).toBe(true);
    storage[FUNNEL_CONSENT_KEY] = JSON.stringify({ v: 1, mc: false, at: '2026-12-15T11:00:00Z' });
    expect(trackFunnelStep('resume_uploaded', env)).toBe(false);
    expect(sent).toHaveLength(1);
  });

  it('в окне .app и вне openqareer.com счётчика нет', () => {
    for (const over of [
      { isDesktop: true },
      { hostname: 'localhost' },
      { hostname: 'evil.test' },
    ]) {
      const { env, sent } = makeEnv(over);
      expect(trackFunnelStep('signup_completed', env)).toBe(false);
      expect(sent).toEqual([]);
    }
  });

  it('шаг уходит один раз на страницу', () => {
    const { env, sent } = makeEnv();
    trackFunnelStep('vacancy_opened', env);
    trackFunnelStep('vacancy_opened', env);
    expect(sent).toHaveLength(1);
  });
});

describe('исходящий запрос целиком', () => {
  const COOKIE =
    '_pk_id.1.1fff=0123456789abcdef.1797000000.2.1797000000.1797000000.; ' +
    '_pk_ref.1.1fff=' +
    encodeURIComponent(JSON.stringify(['Yandex', 'q', 1797000000, 'https://yandex.ru/search/'])) +
    '; session=SECRET_TOKEN';

  it('содержит только поля белого списка и только нужные значения', () => {
    const url = buildFunnelRequestUrl('application_sent', {
      pathname: '/app/vacancies/senior-qa-engineer-sber/apply',
      cookie: COOKIE,
      random: () => 0.5,
    });
    const parsed = new URL(url);
    expect(`${parsed.origin}${parsed.pathname}`).toBe('https://stats.openqareer.com/matomo.php');
    const keys = [...parsed.searchParams.keys()];
    expect(keys.every((key) => (FUNNEL_REQUEST_FIELDS as readonly string[]).includes(key))).toBe(
      true,
    );
    expect(Object.fromEntries(parsed.searchParams)).toEqual({
      idsite: '1',
      rec: '1',
      apiv: '1',
      send_image: '0',
      rand: '500000000',
      url: 'https://openqareer.com/app/vacancies/:param/:param',
      e_c: 'oq_funnel',
      e_a: 'application_sent',
      _id: '0123456789abcdef',
      _ref: JSON.stringify(['Yandex', 'q', 1797000000, 'https://yandex.ru/search/']),
    });
    expect(url).not.toContain('SECRET_TOKEN');
    expect(url).not.toContain('senior-qa');
  });

  it('адрес — шаблон: ни id, ни slug, ни запрос, ни фрагмент не проходят', () => {
    expect(routeTemplate('/app/vacancies/3f2a9c1e-0000-4000-8000-123456789abc')).toBe(
      'https://openqareer.com/app/vacancies/:param',
    );
    expect(routeTemplate('/app/account/ivan.petrov@mail.ru/billing?email=a@b.c#x')).toBe(
      'https://openqareer.com/app/account/:param/billing',
    );
    expect(routeTemplate('/signup?from=home&plan=basic')).toBe('https://openqareer.com/signup');
  });

  it('браузерное окружение не берёт title и referrer', () => {
    document.title = 'Иван Петров резюме';
    const env = browserFunnelEnvironment();
    expect(env).toBeDefined();
    expect(JSON.stringify(Object.keys(env ?? {}))).not.toMatch(/title|referrer/u);
  });

  it('не читает title и referrer страницы', () => {
    document.title = 'Иван Петров резюме';
    Object.defineProperty(document, 'referrer', {
      value: 'https://x.test/?mail=a@b.c',
      configurable: true,
    });
    const { env, sent } = makeEnv({ pathname: '/app/today' });
    trackFunnelStep('resume_uploaded', env);
    const text = decodeURIComponent(sent[0]);
    expect(text).not.toContain('Иван');
    expect(text).not.toContain('a@b.c');
  });

  it('чужая cookie _id/_ref не проходит без проверки формата', () => {
    const url = buildFunnelRequestUrl('signup_completed', {
      pathname: '/signup',
      cookie: '_pk_id.1.x=notahexid.1; _pk_ref.1.x=%7Bbroken',
      random: () => 0.1,
    });
    const params = new URL(url).searchParams;
    expect(params.has('_id')).toBe(false);
    expect(params.has('_ref')).toBe(false);
  });
});

describe('шаг засчитывается по ответу сервера', () => {
  const cases: ReadonlyArray<[string, string, string, unknown, string]> = [
    ['POST', '/api/v1/auth/register', 'signup_completed', undefined, '/signup'],
    ['POST', '/api/v1/candidate/resume/import', 'resume_uploaded', undefined, '/app'],
    [
      'POST',
      '/api/v1/candidate/career-roles',
      'role_selected',
      '{"action":"add","title":"QA"}',
      '/app/career',
    ],
    ['POST', '/api/v1/candidate/strategy', 'role_selected', '{"roleId":"x"}', '/app/career'],
    [
      'POST',
      '/api/v1/candidate/manual-applications/abc/sent',
      'application_sent',
      '{}',
      '/app/responses',
    ],
    [
      'POST',
      '/api/v1/candidate/vacancy-applications',
      'application_sent',
      '{"status":"applied"}',
      '/app/vacancies/abc',
    ],
    [
      'POST',
      '/api/v1/candidate/hh/applications/a1/result',
      'application_sent',
      '{"outcome":"sent"}',
      '/app/vacancies',
    ],
    [
      'POST',
      '/api/v1/candidate/billing/checkouts',
      'tariff_chosen',
      '{"planId":"go"}',
      '/app/tariffs',
    ],
  ];

  it.each(cases)('%s %s → %s', (method, path, step, body, pathname) => {
    const { env, sent } = makeEnv({ pathname });
    reportFunnelResponse({ method, path, body }, ok(), env);
    expect(sent).toHaveLength(1);
    expect(new URL(sent[0]).searchParams.get('e_a')).toBe(step);
  });

  it('ошибка сервера и «просмотр вакансии, не отклик» шаг не засчитывают', () => {
    const { env, sent } = makeEnv();
    reportFunnelResponse(
      { method: 'POST', path: '/api/v1/auth/register' },
      new Response('{}', { status: 400 }),
      env,
    );
    reportFunnelResponse(
      {
        method: 'POST',
        path: '/api/v1/candidate/vacancy-applications',
        body: '{"status":"opened"}',
      },
      ok(),
      env,
    );
    reportFunnelResponse(
      {
        method: 'POST',
        path: '/api/v1/candidate/hh/applications/a1/result',
        body: '{"outcome":"failed"}',
      },
      ok(),
      env,
    );
    reportFunnelResponse(
      { method: 'POST', path: '/api/v1/candidate/career-roles', body: '{"action":"remove"}' },
      ok(),
      env,
    );
    expect(sent).toEqual([]);
  });

  it('предзагрузка текста вакансии (detail) шагом не считается: открытие — экран карточки', () => {
    expect(
      matchFunnelRule({ method: 'GET', path: '/api/v1/candidate/vacancies/abc/detail' }),
    ).toBeNull();
  });

  it('экран вакансии: шаг уходит один раз и только с согласием', () => {
    const { env, sent } = makeEnv({ pathname: '/app/vacancies/abc' });
    expect(trackFunnelStep('vacancy_opened', env)).toBe(true);
    expect(trackFunnelStep('vacancy_opened', env)).toBe(false);
    expect(new URL(sent[0]).searchParams.get('url')).toBe(
      'https://openqareer.com/app/vacancies/:param',
    );
  });

  it('полный адрес API сопоставляется так же, чужие запросы шагом не бывают', () => {
    expect(
      matchFunnelRule({ method: 'POST', path: 'https://openqareer.com/api/v1/auth/register?x=1' })
        ?.step,
    ).toBe('signup_completed');
    expect(matchFunnelRule({ method: 'GET', path: '/api/v1/candidate/today' })).toBeNull();
  });

  it('оплата засчитывается только по статусу paid', async () => {
    const pending = makeEnv({ pathname: '/app/account/billing' });
    reportFunnelResponse(
      { method: 'GET', path: '/api/v1/candidate/billing/checkouts/7' },
      ok({ status: 'pending', amountKopecks: 99900 }),
      pending.env,
    );
    await vi.waitFor(() => undefined);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(pending.sent).toEqual([]);
    const paid = makeEnv({ pathname: '/app/account/billing' });
    reportFunnelResponse(
      { method: 'GET', path: '/api/v1/candidate/billing/checkouts/7' },
      ok({ status: 'paid', amountKopecks: 99900 }),
      paid.env,
    );
    await vi.waitFor(() => expect(paid.sent).toHaveLength(1));
    const url = decodeURIComponent(paid.sent[0]);
    expect(url).toContain('e_a=payment_succeeded');
    expect(url).not.toContain('99900');
    expect(url).not.toContain('/7');
  });

  it('сбой отправки не ломает кабинет', () => {
    const { env } = makeEnv({
      send: () => {
        throw new Error('сеть');
      },
    });
    expect(() =>
      reportFunnelResponse({ method: 'POST', path: '/api/v1/auth/register' }, ok(), env),
    ).not.toThrow();
  });
});
