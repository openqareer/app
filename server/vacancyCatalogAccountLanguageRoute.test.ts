import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from './app';
import { config, successProvider } from './appTestHarness';
import { login } from './auth/authRoutesTestSupport';
import { AuthService } from './auth/authService';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import type { UnifiedVacancy } from './domain/unifiedVacancy';
import { MemoryVacancyPoolStore } from './vacancies/memoryVacancyPoolStore';
import { MultiSourceVacancyEngine } from './vacancies/multiSourceVacancyEngine';

const PASSWORD = 'candidate-password-for-tests';
const ORIGIN = 'http://localhost:3000';
const TEXT =
  'We are looking for a developer to join our team and build the products that our customers use with us every day.';

function vacancy(company: string, index: number): UnifiedVacancy {
  const url = `https://boards.example.com/job/${index}`;
  // Похожие тексты движок склеил бы в одну вакансию: у каждой свой хвост.
  const own = Array.from({ length: 30 }, (_, word) => `k${index}w${word}`).join(' ');
  return {
    id: `v${index}`,
    fingerprint: `f${index}`,
    title: 'Backend Engineer',
    company,
    location: 'Berlin',
    isRemote: false,
    description: `${TEXT} ${own}`,
    requiredSkills: ['React'],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId: 'src-remoteok',
      sourceUrl: url,
      observedAt: new Date().toISOString(),
    },
    publishedAt: new Date(Date.now() - index * 60_000).toISOString(),
    status: 'active',
  };
}

const opened: Array<() => Promise<void>> = [];

afterEach(async () => {
  for (const close of opened.splice(0)) await close();
});

function catalogEngine(): MultiSourceVacancyEngine {
  const pool = new MemoryVacancyPoolStore();
  pool.replaceSourceSlice('src-remoteok', ['Acme', 'Globex', 'Initech', 'Umbrella'].map(vacancy));
  const engine = new MultiSourceVacancyEngine({ pool });
  engine.restore();
  return engine;
}

/** Настоящий вход: язык аккаунта сервер берёт из сессии. */
async function catalogApp() {
  // Вход и кандидаты делят одну базу: миграции заводит хранилище кандидатов.
  const directory = mkdtempSync(join(tmpdir(), 'catalog-language-'));
  const databasePath = join(directory, 'app.db');
  const candidates = new SqliteCandidateStore({
    databasePath,
    encryptionKey: config.dataEncryptionKey,
  });
  const auth = new AuthService({ databasePath });
  await auth.seedAccounts(
    [{ username: 'candidate.test', password: PASSWORD, role: 'candidate' }],
    candidates,
  );
  const app = await buildApp({
    config: {
      ...config,
      databasePath,
      secureCookies: false,
      allowedOrigins: [ORIGIN],
      cabinetB640Usernames: ['*'],
      englishUsernames: ['*'],
    },
    coachProvider: successProvider,
    candidateStore: candidates,
    authService: auth,
    serveStatic: false,
    multiSourceVacancyEngine: catalogEngine(),
  });
  opened.push(async () => {
    await app.close();
    auth.close();
    candidates.close();
    rmSync(directory, { recursive: true, force: true });
  });
  return app;
}

describe('B918: язык страницы каталога задаёт адрес, а не аккаунт', () => {
  it('вошедший с английским кабинетом видит те же страницы, что гость', async () => {
    const app = await catalogApp();
    const { cookie } = await login(app, 'candidate.test', PASSWORD);
    const saved = await app.inject({
      method: 'PUT',
      url: '/api/v1/account/interface-language',
      headers: { cookie, origin: ORIGIN },
      payload: { language: 'en' },
    });
    expect(saved.statusCode).toBe(200);
    const get = (url: string, headers: Record<string, string> = {}) =>
      app.inject({ method: 'GET', url, headers });
    const card = async (list: string) =>
      /href="([^"]*\/vacancies\/job\/[^"?]+)"/u.exec((await get(list)).body)![1]!;

    const pages = [
      ['ru', '/vacancies'],
      ['ru', '/vacancies/berlin'],
      ['ru', await card('/vacancies/berlin')],
      ['de', '/de/vacancies'],
      ['de', '/de/vacancies/berlin'],
      // Продолжение проверяет сессию ради лимита: её язык не должен попасть на страницу.
      ['de', '/de/vacancies/berlin?after=20'],
      ['de', await card('/de/vacancies/berlin')],
    ] as const;

    for (const [language, url] of pages) {
      const guest = await get(url);
      const signed = await get(url, { cookie });
      expect(signed.statusCode, url).toBe(200);
      expect(signed.body, url).toContain(`<html lang="${language}"`);
      expect(signed.body, url).toBe(guest.body);
    }
  });
});
