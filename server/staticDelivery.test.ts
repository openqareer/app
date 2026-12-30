import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from './app';
import type { SessionAuth } from './auth/authService';
import type { ServerConfig } from './config';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import { resetLandingStats, setLandingStats } from './landing/landingStatsCache';
import type { CoachProvider } from './providers/coachProvider';

const resources: Array<{
  app: Awaited<ReturnType<typeof buildApp>>;
  directory: string;
  store: SqliteCandidateStore;
}> = [];

afterEach(async () => {
  for (const resource of resources.splice(0)) {
    await resource.app.close();
    resource.store.close();
    rmSync(resource.directory, { recursive: true, force: true });
  }
});

const noSessions: SessionAuth = {
  async register() {
    throw new Error('registration unavailable in this test double');
  },
  async login() {
    return null;
  },
  async eraseCandidateAccount(_candidateId: string, purge: () => unknown) {
    purge();
  },
  async isUsernameTaken() {
    return false;
  },
  async authenticate() {
    return null;
  },
  async logout() {},
};

const provider: CoachProvider = {
  async createTurn() {
    throw new Error('not_used');
  },
};

async function createStaticApp(
  options: {
    adminDocument?: boolean;
    legalDocuments?: boolean;
    indexHtml?: string;
    files?: readonly string[];
    contents?: Readonly<Record<string, string>>;
  } = {},
) {
  const directory = mkdtempSync(join(tmpdir(), 'openqareer-static-'));
  writeFileSync(
    join(directory, 'index.html'),
    options.indexHtml ??
      '<!doctype html><title>current release</title><main>current release</main>',
  );
  writeFileSync(join(directory, 'faq.html'), '<!doctype html><title>faq document</title>');
  writeFileSync(join(directory, 'support.html'), '<!doctype html><title>support document</title>');
  writeFileSync(
    join(directory, 'country-fit.html'),
    '<!doctype html><title>country fit document</title>',
  );
  writeFileSync(join(directory, 'login.html'), '<!doctype html><title>login document</title>');
  writeFileSync(join(directory, 'signup.html'), '<!doctype html><title>signup document</title>');
  writeFileSync(
    join(directory, 'not-found.html'),
    '<!doctype html><title>not found document</title>',
  );
  if (options.legalDocuments !== false) {
    writeFileSync(
      join(directory, 'legal-privacy.html'),
      '<!doctype html><title>Политика обработки персональных данных · OpenQareer</title>',
    );
  }
  if (options.adminDocument !== false) {
    writeFileSync(
      join(directory, 'admin.html'),
      '<!doctype html><title>administrator console</title>',
    );
  }
  for (const file of options.files ?? []) {
    mkdirSync(dirname(join(directory, file)), { recursive: true });
    writeFileSync(join(directory, file), options.contents?.[file] ?? `contents of ${file}`);
  }
  const store = new SqliteCandidateStore({
    databasePath: ':memory:',
    encryptionKey: Buffer.alloc(32, 5),
  });
  const config: ServerConfig = {
    host: '127.0.0.1',
    port: 3210,
    openAIKey: 'not-used-by-test',
    openRouterKey: 'not-used-by-test',
    previewToken: 'preview-token-that-is-at-least-thirty-two-characters',
    dataEncryptionKey: Buffer.alloc(32, 5),
    databasePath: ':memory:',
    model: 'gpt-5.6-sol',
    staticRoot: directory,
    release: 'release-current',
    logLevel: 'fatal',
    secureCookies: false,
    allowedOrigins: ['http://localhost:3000'],
    seedAccounts: [],
  };
  const app = await buildApp({
    config,
    coachProvider: provider,
    candidateStore: store,
    authService: noSessions,
  });
  resources.push({ app, directory, store });
  return app;
}

describe('static release delivery', () => {
  /** The release folder holds the server beside the client; only the client is public. */
  const SERVER_FILES = [
    'server.mjs',
    'maintenance.mjs',
    'company-cleanup.mjs',
    'maintenance.fingerprint',
    'permanent-pages.json',
    'chunks/chunk-AAAA.mjs',
    'data/careerOps/employer-boards.ndjson',
    'data/geonames/cities.json.gz',
    'shared/interviewQuestions/locales/en/accountant.json',
    'fonts/resume/DejaVuSans.ttf',
    'no-warm-reserve',
  ];
  const CLIENT_FILES = ['assets/pdf.worker-abc.mjs', 'robots.txt', 'og/home.png'];

  it('answers 404 for every server file of the release', async () => {
    const app = await createStaticApp({ files: [...SERVER_FILES, ...CLIENT_FILES] });
    for (const file of SERVER_FILES) {
      for (const method of ['GET', 'HEAD'] as const) {
        const response = await app.inject({ method, url: `/${file}` });
        expect(response.statusCode, `${method} /${file}`).toBe(404);
        expect(response.body).not.toContain('contents of');
      }
    }
  });

  it('still serves the client files beside them', async () => {
    const app = await createStaticApp({ files: [...SERVER_FILES, ...CLIENT_FILES] });
    for (const file of CLIENT_FILES) {
      const response = await app.inject({ method: 'GET', url: `/${file}` });
      expect(response.statusCode, file).toBe(200);
      expect(response.body).toBe(`contents of ${file}`);
    }
  });

  it('never validates entry HTML with a release-agnostic ETag', async () => {
    const app = await createStaticApp();
    const first = await app.inject({ method: 'GET', url: '/' });

    expect(first.statusCode).toBe(200);
    expect(first.headers.etag).toBeUndefined();
    expect(first.headers['last-modified']).toBeUndefined();
    expect(first.headers['cache-control']).toContain('no-store');

    const conditional = await app.inject({
      method: 'GET',
      url: '/',
      headers: { 'if-none-match': 'W/"283-0"' },
    });

    expect(conditional.statusCode).toBe(200);
    expect(conditional.body).toContain('current release');
  });

  it('answers a dated revisit with the page, not 304 (B904)', async () => {
    const app = await createStaticApp({ files: ['support.html', 'robots.txt'] });
    for (const url of ['/support', '/support.html', '/robots.txt', '/']) {
      const response = await app.inject({
        method: 'GET',
        url,
        headers: { 'if-modified-since': new Date().toUTCString() },
      });
      expect(response.statusCode, url).toBe(200);
      expect(response.body, url).not.toBe('');
    }
  });

  /**
   * B089 — the administrator deep link used to receive the workspace document,
   * so the console's visitors watched the candidate cabinet for seconds while
   * the bundle arrived. Each surface now answers with its own first paint.
   */
  /**
   * B535 — the landing is prerendered with tokens; the served document carries
   * the pool numbers and featured vacancies, never a raw token.
   */
  it('serves the landing with pool numbers instead of prerender tokens', async () => {
    setLandingStats({
      activeCount: 1_998_115,
      remoteCount: 3,
      sourceCount: 324,
      updatedAt: '2026-10-26',
      vacancies: Array.from({ length: 7 }, (_, index) => ({
        title: `Бухгалтер ${index}`,
        salary: '1',
        country: 'Россия',
      })),
    });
    try {
      const app = await createStaticApp({
        indexHtml:
          '<!doctype html><b>%%OQ_ACTIVE%%</b> <b>%%OQ_SOURCES%%</b> %%OQ_SOURCES_WORD%% <i>%%OQ_DATE%%</i> <u>%%OQ_V0_TITLE%%</u>',
      });
      for (const url of ['/', '/index.html']) {
        const response = await app.inject({ method: 'GET', url });
        expect(response.statusCode, url).toBe(200);
        expect(response.headers['content-type'], url).toContain('text/html');
        expect(response.headers['cache-control'], url).toContain('no-store');
        expect(response.body, url).not.toContain('%%OQ_');
        expect(response.body, url).toContain('<b>1\u00a0998\u00a0115</b>');
        expect(response.body, url).toContain('<b>324</b> источника');
        expect(response.body, url).toContain('<i>26.10.2026</i>');
        expect(response.body, url).toContain('<u>Бухгалтер 0</u>');
      }
    } finally {
      resetLandingStats();
    }
  });

  it('B890: without a live reading the page has no built-in number and no empty <b>', async () => {
    resetLandingStats();
    const app = await createStaticApp({
      indexHtml:
        '<!doctype html><b>%%OQ_ACTIVE%%</b>%%OQ_COUNT_REST%% <b>%%OQ_SOURCES%%</b> <b>%%OQ_REMOTE%%</b>',
    });
    const response = await app.inject({ method: 'GET', url: '/' });
    expect(response.body).not.toContain('%%OQ_');
    expect(response.body).not.toMatch(/712[\s\u00a0\u202f]?000/u);
    expect(response.body).not.toContain('<b></b>');
    expect(response.body).toContain('<b>Вакансии</b> с сайтов работодателей');
  });

  it('B874: ставит числа на переведённые «Вопросы»', async () => {
    resetLandingStats();
    const app = await createStaticApp({
      files: ['de/faq.html'],
      contents: { 'de/faq.html': '<!doctype html><b>%%OQ_ACTIVE%%</b>%%OQ_COUNT_REST%%' },
    });
    const response = await app.inject({ method: 'GET', url: '/de/faq' });
    expect(response.statusCode).toBe(200);
    expect(response.body).not.toContain('%%OQ_');
    await app.close();
  });

  it('takes the landing numbers from the live pool reading, not the snapshot', async () => {
    setLandingStats({
      ...{ activeCount: 698_400, remoteCount: 1, sourceCount: 330, updatedAt: '2026-10-28' },
      vacancies: Array.from({ length: 7 }, () => ({
        title: 'Бухгалтер',
        salary: '1',
        country: 'Россия',
      })),
    });
    try {
      const app = await createStaticApp({
        indexHtml: '<!doctype html><b>%%OQ_ACTIVE%%</b> <i>%%OQ_DATE%%</i>',
      });
      const response = await app.inject({ method: 'GET', url: '/' });
      expect(response.body).toContain('<b>698 400</b>');
      expect(response.body).toContain('<i>28.10.2026</i>');
    } finally {
      resetLandingStats();
    }
  });

  it('defers the application bundle on the landing only', async () => {
    const app = await createStaticApp({
      indexHtml:
        '<!doctype html><script type="module" crossorigin src="/assets/index-abc.js"></script><!--oq-page-hints--><link rel="modulepreload" href="/assets/LandingPage-x.js"><!--/oq-page-hints--><b>%%OQ_ACTIVE%%</b>',
    });
    const landing = await app.inject({ method: 'GET', url: '/' });
    expect(landing.body).toContain(
      '<script defer src="/assets/oq-entry-loader-4.js" data-entry="/assets/index-abc.js">',
    );
    for (const url of ['/app', '/app/profile', '/reset-password']) {
      const response = await app.inject({ method: 'GET', url });
      expect(response.body, url).toContain(
        '<script type="module" crossorigin src="/assets/index-abc.js">',
      );
      // B574: the workspace never preloads the landing chunk.
      expect(response.body, url).not.toContain('LandingPage-x.js');
    }
    expect(landing.body).toContain('LandingPage-x.js');
  });

  it('B845: до загрузки кабинета вкладка называется брендом, а не русским заголовком лендинга', async () => {
    const app = await createStaticApp({
      indexHtml: '<!doctype html><title>Кем работать по резюме</title>',
    });
    for (const url of ['/app', '/app/profile', '/app?x=1']) {
      const response = await app.inject({ method: 'GET', url });
      expect(response.body, url).toContain('<title>OpenQareer</title>');
      expect(response.body, url).not.toContain('Кем работать');
    }
    const landing = await app.inject({ method: 'GET', url: '/' });
    expect(landing.body).toContain('<title>Кем работать по резюме</title>');
  });

  it('answers /faq and /support with their own prerendered documents and redirects legacy /tools/country-fit', async () => {
    const app = await createStaticApp();
    for (const [url, marker] of [
      ['/faq', 'faq document'],
      ['/support', 'support document'],
    ] as const) {
      const response = await app.inject({ method: 'GET', url });
      expect(response.statusCode, url).toBe(200);
      expect(response.body, url).toContain(marker);
    }
    const redirect = await app.inject({ method: 'GET', url: '/tools/country-fit?country=DE' });
    expect(redirect.statusCode).toBe(301);
    expect(redirect.headers.location).toBe('/tools/salary-calculator?country=DE');
  });

  it('answers unknown addresses with 404 and keeps client routes on 200 (B535)', async () => {
    const app = await createStaticApp();
    const missing = await app.inject({ method: 'GET', url: '/no-such-page' });
    expect(missing.statusCode).toBe(404);
    expect(missing.body).toContain('not found document');
    for (const url of [
      '/',
      '/app/profile',
      '/login',
      '/app-sign-in?challenge=c&state=s',
      '/legal/privacy',
      '/faq/',
      '/admin/users',
    ]) {
      const response = await app.inject({ method: 'GET', url });
      expect(response.statusCode, url).toBe(200);
      expect(response.body, url).not.toContain('not found document');
    }
  });

  it('answers /login and /signup with their own documents (B535)', async () => {
    const app = await createStaticApp();
    for (const [url, marker] of [
      ['/login', 'login document'],
      ['/signup', 'signup document'],
    ] as const) {
      const response = await app.inject({ method: 'GET', url });
      expect(response.statusCode, url).toBe(200);
      expect(response.body, url).toContain(marker);
    }
  });

  it('answers HEAD on public pages like GET instead of 404 (B535)', async () => {
    const app = await createStaticApp();
    for (const url of ['/', '/faq', '/support']) {
      const response = await app.inject({ method: 'HEAD', url });
      expect(response.statusCode, url).toBe(200);
      expect(response.headers['cache-control'], url).toContain('no-store');
    }
  });

  it('answers the administrator deep link with the administrator document', async () => {
    const app = await createStaticApp();

    for (const url of ['/admin', '/admin/', '/admin/users?query=maria']) {
      const response = await app.inject({ method: 'GET', url });
      expect(response.statusCode, url).toBe(200);
      expect(response.body, url).toContain('administrator console');
      expect(response.body, url).not.toContain('current release');
    }
  });

  it('keeps every other deep link on the workspace document', async () => {
    const app = await createStaticApp();

    for (const url of ['/', '/app', '/app/career']) {
      const response = await app.inject({ method: 'GET', url });
      expect(response.statusCode, url).toBe(200);
      expect(response.body, url).toContain('current release');
    }
    // No client route owns these: a real 404, not the landing (B535).
    for (const url of ['/career', '/administrators', '/adminsomething']) {
      const response = await app.inject({ method: 'GET', url });
      expect(response.statusCode, url).toBe(404);
    }
  });

  /**
   * B168 / INC-026 — a build-output path either exists in this release or it
   * does not. Answering a missing `/assets/*` with the entry document made the
   * split-bundle loader read an HTML page as a bundle part and dead-end on
   * "bad part length", which is what the owner saw on `/admin`. The same
   * substitution is the archived INC-018 defect.
   */
  it('answers a missing build asset with 404 instead of the entry document', async () => {
    const app = await createStaticApp();

    for (const url of [
      '/assets/index-Cl6oP_Oi.js.split.js.oqpart-999.js',
      '/assets/index-DEADBEEF.js',
      '/assets/index-DEADBEEF.css',
      '/assets/nested/thing.js?v=2',
    ]) {
      const response = await app.inject({ method: 'GET', url });
      expect(response.statusCode, url).toBe(404);
      expect(response.body, url).not.toContain('current release');
      expect(response.body, url).not.toContain('administrator console');
    }
  });

  it('falls back to the workspace document when the release has no admin one', async () => {
    const app = await createStaticApp({ adminDocument: false });

    const response = await app.inject({ method: 'GET', url: '/admin' });

    // A release built before this split must keep serving a working route
    // rather than 404 a page that used to load.
    expect(response.statusCode).toBe(200);
    expect(response.body).toContain('current release');
  });

  /**
   * B173 — a legal deep link must reach the prerendered document, so a crawler
   * reads the text instead of the workspace bootstrap.
   */
  it('answers a legal deep link with that document, not the workspace shell', async () => {
    const app = await createStaticApp();

    const response = await app.inject({ method: 'GET', url: '/legal/privacy' });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain('Политика обработки персональных данных');
    expect(response.body).not.toContain('current release');
  });

  it('falls back to the workspace document when the legal page was not built', async () => {
    const app = await createStaticApp({ legalDocuments: false });

    const response = await app.inject({ method: 'GET', url: '/legal/privacy' });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain('current release');
  });

  it('does not invent a document for a slug the pack does not publish', async () => {
    const app = await createStaticApp();

    const response = await app.inject({ method: 'GET', url: '/legal/offer' });

    expect(response.statusCode).toBe(404);
    expect(response.body).toContain('not found document');
  });
});

describe('B874: страницы на других языках', () => {
  const files = [
    'de/index.html',
    'de/tariffs.html',
    'en/legal-terms.html',
    'en/blog.html',
    'en/blog-ghost-jobs.html',
    'en/not-found.html',
  ];

  it('отдаёт статью и раздел статей языка', async () => {
    const app = await createStaticApp({ files });
    for (const url of ['/en/blog', '/en/blog/ghost-jobs']) {
      const response = await app.inject({ url, headers: { accept: 'text/html' } });
      expect(response.statusCode, url).toBe(200);
    }
    await app.close();
  });

  it('неизвестный адрес под префиксом языка отдаёт 404 на этом языке', async () => {
    const app = await createStaticApp({ files });
    for (const url of ['/en/nope', '/en/blog/nope', '/en/reports/monthly']) {
      const response = await app.inject({ url, headers: { accept: 'text/html' } });
      expect(response.statusCode, url).toBe(404);
      expect(response.body, url).toContain('en/not-found.html');
    }
    await app.close();
  });

  it('отдаёт собранный документ языка', async () => {
    const app = await createStaticApp({ files });
    for (const [url, file] of [
      ['/de', 'de/index.html'],
      ['/de/tariffs/', 'de/tariffs.html'],
      ['/en/legal/terms?utm=1', 'en/legal-terms.html'],
    ]) {
      const response = await app.inject({ method: 'GET', url });
      expect(response.statusCode).toBe(200);
      expect(response.body).toBe(`contents of ${file}`);
    }
  });

  it('отдаёт вход, регистрацию, почту и сброс пароля на английском, закрытыми от поиска', async () => {
    const app = await createStaticApp({
      files,
      indexHtml:
        '<!doctype html><html lang="ru"><head><title>ru</title><meta name="description" content="ru">' +
        '<link rel="canonical" href="https://openqareer.com/"></head><body></body></html>',
    });
    for (const [url, title] of [
      ['/en/login', 'Sign in'],
      ['/en/signup?next=%2Fapp', 'Create an account'],
      ['/en/verify-email', 'Confirm your email'],
      ['/en/reset-password?token=abc', 'Reset your password'],
    ]) {
      const response = await app.inject({ method: 'GET', url, headers: { accept: 'text/html' } });
      expect(response.statusCode, url).toBe(200);
      expect(response.body, url).toContain('<html lang="en"');
      expect(response.body, url).toContain(`<title>${title}`);
      expect(response.body, url).toContain('name="robots" content="noindex, follow"');
      expect(response.body, url).not.toContain('rel="canonical"');
    }
    await app.close();
  });

  it('не показывает лендинг на входе, регистрации, почте и сбросе пароля (B845)', async () => {
    const app = await createStaticApp({
      indexHtml: '<!doctype html><title>landing</title><h1>Выберите роль</h1>',
      files: ['auth-shell.html', 'en/auth-shell.html', 'pt-br/auth-shell.html'],
    });
    for (const [url, file] of [
      ['/en/login', 'en/auth-shell.html'],
      ['/en/signup?next=%2Fapp', 'en/auth-shell.html'],
      ['/en/verify-email', 'en/auth-shell.html'],
      ['/pt-br/reset-password?token=abc', 'pt-br/auth-shell.html'],
      ['/reset-password?token=abc', 'auth-shell.html'],
      ['/verify-email', 'auth-shell.html'],
      ['/app-sign-in?challenge=c&state=s', 'auth-shell.html'],
    ]) {
      const response = await app.inject({ method: 'GET', url, headers: { accept: 'text/html' } });
      expect(response.statusCode, url).toBe(200);
      expect(response.body, url).toContain(`contents of ${file}`);
      expect(response.body, url).not.toContain('Выберите роль');
    }
    await app.close();
  });

  it('ставит переведённой странице входа голову на её языке поверх шапки (B845)', async () => {
    const app = await createStaticApp({
      files: ['en/auth-shell.html'],
      contents: {
        'en/auth-shell.html':
          '<!doctype html><html lang="ru"><head><title>OpenQareer</title></head><body>shell</body></html>',
      },
    });
    const response = await app.inject({ url: '/en/login', headers: { accept: 'text/html' } });
    expect(response.body).toContain('<html lang="en"');
    expect(response.body).toContain('<title>Sign in · OpenQareer</title>');
    expect(response.body).toContain('shell');
    await app.close();
  });

  it('отдаёт вход и регистрацию на немецком, закрытыми от поиска', async () => {
    const app = await createStaticApp({
      files,
      indexHtml:
        '<!doctype html><html lang="ru"><head><title>ru</title><meta name="description" content="ru">' +
        '<link rel="canonical" href="https://openqareer.com/"></head><body></body></html>',
    });
    for (const [url, title] of [
      ['/de/login', 'Anmelden'],
      ['/de/signup?next=%2Fapp', 'Konto erstellen'],
      ['/de/verify-email', 'E-Mail-Adresse bestätigen'],
      ['/de/reset-password?token=abc', 'Passwort zurücksetzen'],
    ]) {
      const response = await app.inject({ method: 'GET', url, headers: { accept: 'text/html' } });
      expect(response.statusCode, url).toBe(200);
      expect(response.body, url).toContain('<html lang="de"');
      expect(response.body, url).toContain(`<title>${title}`);
      expect(response.body, url).toContain('name="robots" content="noindex, follow"');
      expect(response.body, url).not.toContain('rel="canonical"');
    }
    await app.close();
  });

  it.each([
    ['es', 'es', 'Iniciar sesión'],
    ['pt-br', 'pt-BR', 'Entrar'],
    ['fr', 'fr', 'Connexion'],
  ])('отдаёт вход под /%s с головой на языке', async (prefix, htmlLang, title) => {
    const app = await createStaticApp({
      files,
      indexHtml:
        '<!doctype html><html lang="ru"><head><title>ru</title><meta name="description" content="ru">' +
        '<link rel="canonical" href="https://openqareer.com/"></head><body></body></html>',
    });
    const response = await app.inject({
      method: 'GET',
      url: `/${prefix}/login`,
      headers: { accept: 'text/html' },
    });
    expect(response.statusCode).toBe(200);
    expect(response.body).toContain(`<html lang="${htmlLang}"`);
    expect(response.body).toContain(`<title>${title} · OpenQareer</title>`);
    expect(response.body).toContain('name="robots" content="noindex, follow"');
    await app.close();
  });

  it('отвечает 404, пока перевода страницы нет', async () => {
    const app = await createStaticApp({ files });
    for (const url of ['/fr', '/de/faq', '/de/reports/monthly', '/en/..%2Findex']) {
      const response = await app.inject({ method: 'GET', url });
      expect(response.statusCode).toBe(404);
    }
  });
});

describe('B874: /ru и переход с главной по языку', () => {
  const files = [
    'en/index.html',
    'de/index.html',
    'pt-br/index.html',
    'en/tariffs.html',
    'en/not-found.html',
  ];

  it.each([
    ['/ru', '/'],
    ['/ru/', '/'],
    ['/ru/support', '/support'],
    ['/ru/faq?utm_source=x', '/faq?utm_source=x'],
    ['/ru/ru/support', '/support'],
    ['/ru//ru//ru/support', '/support'],
  ])('%s ведёт 301 на %s', async (url, location) => {
    const app = await createStaticApp({ files });
    const response = await app.inject({ url });
    expect(response.statusCode).toBe(301);
    expect(response.headers.location).toBe(location);
  });

  it('под /ru нет того, чего нет без него, и чужой адрес не получается', async () => {
    const app = await createStaticApp({ files });
    for (const url of ['/ru/nope', '/ru//evil.example', '/ru/api/v1/auth/session', '/rubric']) {
      const response = await app.inject({ url });
      expect(response.statusCode, url).toBe(404);
      expect(response.headers.location, url).toBeUndefined();
    }
  });

  const home = (headers: Record<string, string>, url = '/') =>
    createStaticApp({ files }).then((app) => app.inject({ url, headers }));
  const browser = (acceptLanguage: string) => ({
    'accept-language': acceptLanguage,
    'user-agent': 'Mozilla/5.0 (Macintosh) Safari/605.1.15',
  });

  it.each([
    ['en-US,en;q=0.9', '/en'],
    ['de-AT,de;q=0.8,en;q=0.5', '/de'],
    ['es-MX', '/es'],
    ['pt-PT,pt;q=0.9', '/pt-br'],
    ['fr-CH, fr;q=0.9', '/fr'],
    ['pl-PL,pl;q=0.9', '/en'],
    ['pl,de;q=0.7', '/de'],
    ['en;q=0.4,fr;q=0.9', '/fr'],
  ])('браузер «%s»: / отвечает 302 на %s', async (header, location) => {
    const app = await createStaticApp({ files });
    for (const method of ['GET', 'HEAD'] as const) {
      const response = await app.inject({ method, url: '/', headers: browser(header) });
      expect(response.statusCode).toBe(302);
      expect(response.headers.location).toBe(location);
      expect(response.headers['cache-control']).toBe('private, no-store');
      expect(response.headers.vary).toContain('Accept-Language, Cookie');
    }
  });

  it.each(['ru-RU,ru;q=0.9,en;q=0.8', 'kk, ru', '*', ''])(
    'браузер «%s»: остаётся русская',
    async (header) => {
      const response = await home(browser(header));
      expect(response.statusCode).toBe(200);
      expect(response.body).toContain('current release');
      expect(response.headers.vary).toContain('Accept-Language, Cookie');
    },
  );

  it('без заголовка языка остаётся русская', async () => {
    const response = await home({});
    expect(response.statusCode).toBe(200);
  });

  it.each([
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)',
    'Mozilla/5.0 (compatible; YandexAccessibilityBot/3.0; +http://yandex.com/bots)',
    'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
    'TelegramBot (like TwitterBot)',
    'facebookexternalhit/1.1',
  ])('роботу %s русская и с английским заголовком', async (agent) => {
    const response = await home({ 'accept-language': 'en-US', 'user-agent': agent });
    expect(response.statusCode).toBe(200);
  });

  it.each([
    'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 YaApp_Android/23.1 YandexSearch/23.1',
    'Mozilla/5.0 (Linux; Android 12; CUBOT X50) AppleWebKit/537.36 Chrome/120 Mobile',
  ])('обычный человек с %s не робот', async (agent) => {
    const response = await home({ 'accept-language': 'en-US', 'user-agent': agent });
    expect(response.headers.location).toBe('/en');
  });

  it.each([
    ['de', 'en-US', '/de'],
    ['pt-BR', 'ru-RU', '/pt-br'],
    ['en', '', '/en'],
  ])('выбранный %s сильнее браузера «%s»', async (choice, header, location) => {
    const response = await home({ ...browser(header), cookie: `oq_site_lang=${choice}` });
    expect(response.statusCode).toBe(302);
    expect(response.headers.location).toBe(location);
  });

  it('выбранный «Русский» не уводит, чужая кука и страница входа выбором не считаются', async () => {
    const chosen = await home({ ...browser('en-US'), cookie: 'oq_site_lang=ru' });
    expect(chosen.statusCode).toBe(200);
    for (const cookie of ['oq_site_lang=xx', 'oq_lang=de']) {
      const response = await home({ ...browser('en-US'), cookie });
      expect(response.headers.location, cookie).toBe('/en');
    }
  });

  it('метки адреса при переходе сохраняются', async () => {
    const response = await home(browser('en-US'), '/?utm_source=x&utm_medium=cpc');
    expect(response.headers.location).toBe('/en?utm_source=x&utm_medium=cpc');
  });

  it('внутренние страницы не переадресуются ни по выбору, ни по браузеру', async () => {
    const app = await createStaticApp({ files });
    for (const url of ['/support', '/vacancies', '/faq']) {
      const headers = { ...browser('en-US'), cookie: 'oq_site_lang=de' };
      const response = await app.inject({ url, headers });
      expect(response.headers.location, url).toBeUndefined();
    }
  });
});
