import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from './app';
import type { SessionAuth } from './auth/authService';
import type { ServerConfig } from './config';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import type { CoachProvider } from './providers/coachProvider';

const config: ServerConfig = {
  host: '127.0.0.1',
  port: 3210,
  previewToken: 'preview-token-that-is-at-least-thirty-two-characters',
  dataEncryptionKey: Buffer.alloc(32, 7),
  databasePath: ':memory:',
  model: 'gpt-5.6-sol',
  staticRoot: '/tmp/not-used',
  release: 'test-release',
  logLevel: 'fatal',
  secureCookies: false,
  allowedOrigins: ['http://localhost:3000'],
  seedAccounts: [],
};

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

const unusedProvider: CoachProvider = {
  async createTurn() {
    throw new Error('importing a resume must not start a coach turn');
  },
};

const HEADER = `<!-- Page 1 -->

# Contact

+7 900 000 0000 (Home) qa.candidate@example.test

# Marina Orlova

VP of Technology & Operations

## Summary

I build and scale technology organizations.
`;

const FIRST_ROLE = `OptiLab AI Independent AI Consultant November 2025 - Present (10 months)

- Founded an independent AI advisory practice.
`;

const SECOND_ROLE = `Northwind Systems Chief Technology Officer March 2019 - October 2025 (6 years 8 months)

- Ran a platform organization of sixty engineers.
`;

const EDUCATION = `## Education

Universitatea Tehnică a Moldovei Bachelor of Engineering-BE · (2005 - 2010)
`;

const resume = (...roles: string[]) =>
  [HEADER, ...(roles.length > 0 ? ['## Experience\n', ...roles] : []), EDUCATION].join('\n');

const FULL = resume(FIRST_ROLE, SECOND_ROLE);

const apps: Awaited<ReturnType<typeof buildApp>>[] = [];
const stores: SqliteCandidateStore[] = [];

afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
  stores.splice(0).forEach((store) => store.close());
});

async function createApp() {
  const store = new SqliteCandidateStore({
    databasePath: ':memory:',
    encryptionKey: config.dataEncryptionKey,
  });
  const candidate = store.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
  const app = await buildApp({
    config,
    coachProvider: unusedProvider,
    candidateStore: store,
    authService: noSessions,
    serveStatic: false,
  });
  apps.push(app);
  stores.push(store);
  const importHh = (text: string, extra: Record<string, unknown> = {}) =>
    app.inject({
      method: 'POST',
      url: '/api/v1/candidate/resume/import',
      headers: { authorization: `Bearer ${candidate.accessToken}` },
      payload: {
        text,
        source: 'hh',
        sourceReceipt: {
          platform: 'hh',
          accessMode: 'native_session_snapshot',
          sourceUrl: 'https://hh.ru/resume/synthetic-resume-731',
          capturedAt: '2026-08-23T12:00:00.000Z',
        },
        ...extra,
      },
    });
  const profile = () => {
    const snapshot = store.getSnapshot(candidate.id);
    return {
      employers: snapshot.resume?.draft.experience.map((role) => role.employer) ?? [],
      facts: snapshot.memory.map((entry) => entry.statement).sort(),
    };
  };
  return { importHh, profile };
}

describe('B868: недочитанная страница резюме hh.ru ничего не меняет в профиле', () => {
  it.each([
    ['не нашлось ни одного места', resume()],
    ['видна только часть мест', resume(FIRST_ROLE)],
    // Приложение не долистало страницу (e0): места на месте, а разделы ниже могли не нарисоваться.
    ['все места на месте', FULL.replace('sixty engineers', 'eighty engineers')],
  ])('повторное чтение, где %s, отклоняется и профиль не меняется', async (_case, partial) => {
    const ctx = await createApp();
    expect((await ctx.importHh(FULL)).statusCode).toBe(200);
    const before = ctx.profile();
    expect(before.employers).toHaveLength(2);

    const response = await ctx.importHh(partial, { partialRead: true });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe('resume_read_incomplete');
    expect(ctx.profile()).toEqual(before);
  });

  it('явная замена профиля недочитанной страницей тоже ничего не убирает', async () => {
    const ctx = await createApp();
    await ctx.importHh(FULL);
    const before = ctx.profile();

    const response = await ctx.importHh(resume(FIRST_ROLE), {
      partialRead: true,
      importMode: 'replace_profile',
    });

    expect(response.statusCode).toBe(422);
    expect(ctx.profile()).toEqual(before);
  });

  it('место убрано на hh.ru: полное чтение принимается, а в профиле место остаётся и второй раз не появляется (B951)', async () => {
    const ctx = await createApp();
    await ctx.importHh(FULL);

    const before = ctx.profile();
    const response = await ctx.importHh(resume(FIRST_ROLE));

    expect(response.statusCode).toBe(200);
    expect(ctx.profile()).toEqual(before);
  });

  it('первое чтение в пустой профиль принимается, даже если страница прочитана не вся', async () => {
    const ctx = await createApp();

    const response = await ctx.importHh(resume(FIRST_ROLE), { partialRead: true });

    expect(response.statusCode).toBe(200);
    expect(ctx.profile().employers).toHaveLength(1);
  });
});
