import { afterEach, describe, expect, it } from 'vitest';
import type { ParsedResume } from '../src/features/workspace/resumeParser';
import { buildApp } from './app';
import type { SessionAuth } from './auth/authService';
import type { ServerConfig } from './config';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import type { CoachProvider } from './providers/coachProvider';
import type { ResumeStructurer } from './providers/resumeStructurer';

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

const noSessions = { authenticate: async () => null } as unknown as SessionAuth;
const unusedProvider = {} as CoachProvider;

const HEAD = 'Marina Orlova\n\nVP of Technology\n\n';
const places = (firstPeriod: string) =>
  `${HEAD}Опыт работы\n\n${firstPeriod}\nРоссети Цифра\nДиректор по поддержке\n• Отвечал за поддержку.\n\nМай 2021 — настоящее время\nKaspersky\nSupport Lead\n• Premium support`;
const DATED = places('Апрель 2023 — Октябрь 2025');
/** Текст приложения до 22.12: мест с периодами в нём нет, их читает модель. */
const UNDATED = `${HEAD}Директор по поддержке в Россети Цифра\nОтвечал за поддержку.\n\nSupport Lead в Kaspersky\nPremium support`;

const role = (title: string, employer: string, text: string) => ({
  title,
  employer,
  current: false,
  responsibilities: [text],
  achievements: [],
});
const model: ResumeStructurer = {
  structure: async (source) =>
    source.includes('Апрель')
      ? null
      : ({
          contact: { links: [] },
          experience: [
            role('Директор по поддержке', 'Россети Цифра', 'Отвечал за поддержку.'),
            role('Support Lead', 'Kaspersky', 'Premium support'),
          ],
          skills: [],
          education: [],
          courses: [],
          tests: [],
          recommendations: [],
          languages: [],
          rawText: source,
        } as ParsedResume),
};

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
    resumeStructurer: model,
    serveStatic: false,
  });
  apps.push(app);
  stores.push(store);
  const importHh = (text: string) =>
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
          sourceUrl: 'https://hh.ru/resume/synthetic-resume-732',
          capturedAt: '2026-08-23T12:00:00.000Z',
        },
      },
    });
  const profile = () => {
    const snapshot = store.getSnapshot(candidate.id);
    return {
      periods: (snapshot.resume?.draft.experience ?? []).map((item) => [
        item.employer,
        item.startDate,
        item.endDate,
        item.current,
      ]),
      facts: snapshot.memory.map((entry) => entry.statement),
    };
  };
  return { importHh, profile };
}

describe('B868: повторный импорт hh.ru не стирает сохранённые периоды', () => {
  it('текст без дат оставляет периоды тех же мест', async () => {
    const ctx = await createApp();
    expect((await ctx.importHh(DATED)).statusCode).toBe(200);
    const before = ctx.profile();
    expect(before.periods).toEqual([
      ['Kaspersky', '2021-05', undefined, true],
      ['Россети Цифра', '2023-04', '2025-10', false],
    ]);

    expect((await ctx.importHh(UNDATED)).statusCode).toBe(200);

    expect(ctx.profile().periods).toEqual(before.periods);
    expect(ctx.profile().facts.join('\n')).toContain('2023-04 — 2025-10');
  });

  it('B951: другие даты с площадки сохранённых не меняют', async () => {
    const ctx = await createApp();
    await ctx.importHh(DATED);

    await ctx.importHh(places('Апрель 2023 — Ноябрь 2025'));

    expect(ctx.profile().periods).toContainEqual(['Россети Цифра', '2023-04', '2025-10', false]);
  });
});
