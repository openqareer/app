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
  dataEncryptionKey: Buffer.alloc(32, 5),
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

const resume = (places: readonly (readonly [string, string, string])[], note = '') =>
  [
    'СМИРНОВА ОЛЬГА',
    '',
    'Опыт работы',
    '',
    ...places.flatMap(([company, period, title]) => [company, title, period, `- Работа в ${company}.`, '']),
    'Образование',
    '1993 Государственный университет',
    note,
  ].join('\n');

const OLD = [['ООО Пример', 'Январь 2019 — Март 2021', 'Менеджер продукта']] as const;
const NEW = [['ООО Ромашка', 'Апрель 2022 — настоящее время', 'Директор по развитию']] as const;

const apps: Awaited<ReturnType<typeof buildApp>>[] = [];
const stores: SqliteCandidateStore[] = [];

afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
  stores.splice(0).forEach((store) => store.close());
});

async function setup() {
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
  const headers = { authorization: `Bearer ${candidate.accessToken}` };
  const post = async (payload: Record<string, unknown>) => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/candidate/resume/import',
      headers,
      payload,
    });
    expect(response.statusCode).toBe(200);
  };
  const upload = (text: string, source = 'pdf') => post({ text, source, fileName: 'resume.pdf' });
  const connectLinkedIn = () =>
    post({
      text: resume(OLD),
      source: 'linkedin',
      importMode: 'connect_only',
      sourceReceipt: {
        platform: 'linkedin',
        accessMode: 'native_session_snapshot',
        sourceUrl: 'https://www.linkedin.com/in/synthetic-candidate-811/',
        capturedAt: '2026-08-24T12:00:00.000Z',
      },
    });
  const snapshot = () => store.getSnapshot(candidate.id);
  const confirmAll = async () => {
    for (const entry of snapshot().resume!.draft.experience) {
      const response = await app.inject({
        method: 'POST',
        url: `/api/v1/candidate/profile/experience/${entry.id}/confirm`,
        headers,
        payload: {},
      });
      expect(response.statusCode).toBe(200);
    }
  };
  const roles = async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/candidate/campaign',
      headers,
    });
    return response.json().data.roles.value as string[];
  };
  const statements = () => snapshot().memory.map((fact) => fact.statement);
  return { app, headers, store, candidateId: candidate.id, upload, connectLinkedIn, snapshot, confirmAll, roles, statements };
}

describe('B811: новое резюме заменяет факты прошлого', () => {
  it('подтверждённая старая должность уходит, даже прочитанная из двух файлов', async () => {
    const t = await setup();
    await t.upload(resume(OLD));
    await t.confirmAll();
    await t.upload(resume(OLD, 'Вторая версия файла'));
    await t.upload(resume(NEW));
    await t.confirmAll();

    expect(t.statements().join('\n')).not.toContain('Менеджер продукта');
    expect(t.statements().join('\n')).not.toContain('ООО Пример');
    expect(await t.roles()).toEqual(['Директор по развитию']);
  });

  it('вписанное кандидатом остаётся в профиле, а роли считаются по местам нового резюме', async () => {
    const t = await setup();
    await t.upload(resume(OLD));
    const draft = t.snapshot().resume!.draft;
    const edited = await t.app.inject({
      method: 'PUT',
      url: '/api/v1/candidate/resume',
      headers: t.headers,
      payload: {
        ...draft,
        experience: draft.experience.map((entry) => ({ ...entry, title: 'Исправленная должность' })),
      },
    });
    expect(edited.statusCode).toBe(200);
    expect(await t.roles()).toEqual(['Исправленная должность']);
    // Факт из другого источника остаётся в профиле, но ролью по местам не становится.
    t.store.importResumeEvidence(t.candidateId, {
      platform: 'footprint',
      sourceLabel: 'Публикации',
      entries: [{ memoryId: 'footprint-1', domain: 'role-evidence', statement: 'Спикер конференции' }],
    });
    t.store.changeMemory(t.candidateId, 'footprint-1', { action: 'confirm' });
    await t.upload(resume(NEW));
    await t.confirmAll();

    expect(t.statements().join('\n')).toContain('Спикер конференции');
    expect(t.statements().join('\n')).toContain('Исправленная должность');
    expect(await t.roles()).toEqual(['Директор по развитию']);
  });

  it('PDF из hh, загруженный файлом, — прошлое резюме и заменяется', async () => {
    const t = await setup();
    await t.upload(resume(OLD), 'hh');
    await t.confirmAll();
    await t.upload(resume(NEW));

    expect(t.statements().join('\n')).not.toContain('ООО Пример');
  });

  it('факт из прошлой синхронизации подключённого LinkedIn переживает новый файл', async () => {
    const t = await setup();
    await t.connectLinkedIn();
    t.store.importResumeEvidence(t.candidateId, {
      platform: 'linkedin',
      sourceLabel: 'LinkedIn',
      entries: [{ memoryId: 'impaaaaaaaaaa-exp-9', domain: 'role-evidence', statement: 'Ментор — Клуб' }],
    });
    t.store.changeMemory(t.candidateId, 'impaaaaaaaaaa-exp-9', { action: 'confirm' });
    await t.upload(resume(NEW));

    expect(t.statements()).toContain('Ментор — Клуб');
  });
});
