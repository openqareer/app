import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from './app';
import type { SessionAuth } from './auth/authService';
import type { ServerConfig } from './config';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import type { CoachProvider } from './providers/coachProvider';
import type { ResumeStructurer } from './providers/resumeStructurer';
import { parseResumeContent, type ParsedResume } from '../src/features/workspace/resumeParser';

/**
 * B811: the owner's PDF was read by the rules after 45 seconds, the model answered after 59 and
 * 168 seconds, and the answer went nowhere: the rules did not read the places, so the import waited
 * for the model, gave up at the budget and kept no refinement. A late answer must still arrive.
 */
const config = {
  host: '127.0.0.1',
  port: 3210,
  previewToken: 'preview-token-that-is-at-least-thirty-two-characters',
  dataEncryptionKey: Buffer.alloc(32, 5),
  databasePath: ':memory:',
  model: 'gpt-5.6-sol',
  staticRoot: '/tmp/not-used',
  release: 'test-release',
} as unknown as ServerConfig;

// Places without a company: the rules do not read them, so the import waits for the model.
const DOCUMENT =
  'Иванов Иван\n\nОпыт работы\n\n2016 – 2017 Руководитель программ\n\nОбразование\n\n2000\nМосковский университет';

const apps: Array<Awaited<ReturnType<typeof buildApp>>> = [];
const stores: SqliteCandidateStore[] = [];
const previousBudget = process.env.OPENQAREER_RESUME_STRUCTURING_BUDGET_MS;

beforeEach(() => {
  process.env.OPENQAREER_RESUME_STRUCTURING_BUDGET_MS = '30';
});

afterEach(async () => {
  if (previousBudget === undefined) delete process.env.OPENQAREER_RESUME_STRUCTURING_BUDGET_MS;
  else process.env.OPENQAREER_RESUME_STRUCTURING_BUDGET_MS = previousBudget;
  await Promise.all(apps.splice(0).map((app) => app.close()));
  stores.splice(0).forEach((store) => store.close());
});

async function createApp(resumeStructurer: ResumeStructurer) {
  const store = new SqliteCandidateStore({
    databasePath: ':memory:',
    encryptionKey: config.dataEncryptionKey,
  });
  const candidate = store.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
  const app = await buildApp({
    config,
    coachProvider: {} as unknown as CoachProvider,
    candidateStore: store,
    authService: { authenticate: () => null } as unknown as SessionAuth,
    serveStatic: false,
    resumeStructurer,
  });
  apps.push(app);
  stores.push(store);
  return { app, authorization: `Bearer ${candidate.accessToken}` };
}

type App = Awaited<ReturnType<typeof createApp>>['app'];
const read = (app: App, authorization: string, url: string) =>
  app.inject({ method: 'GET', url, headers: { authorization } });

function modelReading(): ParsedResume {
  const rules = parseResumeContent(DOCUMENT);
  return {
    ...rules,
    experience: [{ ...rules.experience[0]!, employer: 'Прочитала модель' }],
    rawText: DOCUMENT,
  };
}

async function settled(app: App, authorization: string) {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const { data } = (
      await read(app, authorization, '/api/v1/candidate/resume/import/refinement')
    ).json();
    if (data.status !== 'pending') return data;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error('refinement did not settle');
}

describe('B811: ответ модели после бюджета ожидания не теряется', () => {
  it('отвечает правилами по бюджету, а тот же вызов модели доходит до профиля, один раз', async () => {
    let calls = 0;
    let release: (value: ParsedResume | null) => void = () => undefined;
    const { app, authorization } = await createApp({
      provenance: { model: 'test:model', promptRevision: 'v1' },
      structure: () => {
        calls += 1;
        return new Promise((resolve) => {
          release = resolve;
        });
      },
    });
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/candidate/resume/import',
      headers: { authorization },
      payload: { text: DOCUMENT, source: 'pdf', fileName: 'cv.pdf' },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().data).toMatchObject({ structuredBy: 'rules', refinement: 'pending' });

    release(modelReading());
    expect((await settled(app, authorization)).status).toBe('refined');
    expect(calls).toBe(1);
    const resume = (await read(app, authorization, '/api/v1/candidate/resume')).json().data;
    expect(resume.draft.experience[0].employer).toBe('Прочитала модель');
    expect(resume.reader).toMatchObject({ method: 'model' });
  });

  it('модель без ответа оставляет разбор правил и не молчит об этом', async () => {
    const { app, authorization } = await createApp({ structure: async () => null });
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/candidate/resume/import',
      headers: { authorization },
      payload: { text: DOCUMENT, source: 'pdf', fileName: 'cv.pdf' },
    });
    expect(response.json().data).toMatchObject({ structuredBy: 'rules' });
    expect((await settled(app, authorization)).status).toBe('kept');
  });

  it('подтверждённое кандидатом не меняется, когда модель отвечает позже: «Выбрать роль» во время чтения', async () => {
    let release: (value: ParsedResume | null) => void = () => undefined;
    const { app, authorization } = await createApp({
      provenance: { model: 'test:model', promptRevision: 'v1' },
      structure: () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    });
    await app.inject({
      method: 'POST',
      url: '/api/v1/candidate/resume/import',
      headers: { authorization },
      payload: { text: DOCUMENT, source: 'pdf', fileName: 'cv.pdf' },
    });
    const before = (await read(app, authorization, '/api/v1/candidate/resume')).json().data.draft;
    const confirmed = await app.inject({
      method: 'POST',
      url: `/api/v1/candidate/profile/experience/${before.experience[0].id}/confirm`,
      headers: { authorization },
      payload: {},
    });
    expect(confirmed.statusCode).toBe(200);
    const factsBefore = (await read(app, authorization, '/api/v1/candidate/me')).json().data.memory;
    expect(factsBefore.some((fact: { status: string }) => fact.status === 'confirmed')).toBe(true);

    release(modelReading());
    expect((await settled(app, authorization)).status).toBe('kept');
    const after = (await read(app, authorization, '/api/v1/candidate/resume')).json().data;
    expect(after.draft.experience[0].employer).not.toBe('Прочитала модель');
    expect(after.reader).toMatchObject({ method: 'rules' });
    const factsAfter = (await read(app, authorization, '/api/v1/candidate/me')).json().data.memory;
    expect(factsAfter).toEqual(factsBefore);
  });
});
