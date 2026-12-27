import type { BuilderResume } from '../../shared/resumeBuilder/model';
import { builderResumeText } from '../../shared/resumeBuilder/text';
import { afterEach, expect } from 'vitest';
import { buildApp } from '../app';
import type { SessionAuth } from '../auth/authService';
import type { ServerConfig } from '../config';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import type { ResumeDraft } from '../domain/resumeDraft';
import type { CoachProvider } from '../providers/coachProvider';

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

export const LINE = 'Leads the platform organisation.';
export const EXTRA = 'Runs the on-call rota for six services.';
export const NEW_LINE = 'Opened an engineering hub in Lisbon.';
export const place = {
  title: 'VP of Technology',
  employer: 'Northwind Labs',
  startDate: '2021-03',
  current: true,
  responsibilities: [LINE, EXTRA],
  achievements: [] as string[],
};
export const older = {
  title: 'Engineering Manager',
  employer: 'Contoso',
  startDate: '2016-01',
  endDate: '2021-02',
  current: false,
  responsibilities: ['Managed two delivery teams.'],
  achievements: [] as string[],
};
export const project = { name: 'Atlas', description: 'Moved billing to the cloud.' };
export const profile = {
  fullName: 'Jordan Rivers',
  headline: 'VP of Technology',
  about: 'About text from LinkedIn.',
  contact: { links: [] },
  experience: [place, older],
  projects: [project],
  skills: ['Docker', 'Kafka'],
  education: [],
  courses: [],
  tests: [],
  recommendations: [],
  languages: [],
};

const apps: Awaited<ReturnType<typeof buildApp>>[] = [];
const stores: SqliteCandidateStore[] = [];

afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
  stores.splice(0).forEach((store) => store.close());
});

async function openCandidate() {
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
  const send = async (method: 'POST' | 'PUT', url: string, payload: object) => {
    const response = await app.inject({
      method,
      url,
      headers: { authorization: `Bearer ${candidate.accessToken}` },
      payload,
    });
    expect(response.statusCode, response.body).toBe(200);
  };
  return { store, candidate, send };
}

type Send = Awaited<ReturnType<typeof openCandidate>>['send'];

const receipt = (platform: 'linkedin' | 'hh', sourceUrl: string) => ({
  platform,
  accessMode: 'native_session_snapshot',
  sourceUrl,
  capturedAt: '2026-09-23T12:00:00.000Z',
});

const importsBy = (send: Send) => ({
  linkedin: (overrides: object = {}, importMode?: 'replace_profile') =>
    send('POST', '/api/v1/candidate/resume/import/structured', {
      schemaVersion: 2,
      source: 'linkedin',
      extractorVersion: 'li-sdui-1',
      ...(importMode ? { importMode } : {}),
      sourceReceipt: receipt('linkedin', 'https://www.linkedin.com/in/synthetic-candidate-949/'),
      profile: { ...profile, ...overrides },
    }),
  hh: (text: string) =>
    send('POST', '/api/v1/candidate/resume/import', {
      text,
      source: 'hh',
      sourceReceipt: receipt('hh', 'https://hh.ru/resume/synthetic949'),
    }),
  builder: (builder: BuilderResume) =>
    send('POST', '/api/v1/candidate/resume/import', {
      text: builderResumeText(builder),
      source: 'builder',
      builder,
    }),
  file: (text: string) =>
    send('POST', '/api/v1/candidate/resume/import', { text, source: 'pdf', fileName: 'resume.pdf' }),
});

export async function setup() {
  const { store, candidate, send } = await openCandidate();
  const snapshot = () => store.getSnapshot(candidate.id);
  const draft = () => snapshot().resume!.draft;
  const edit = (change: (current: ResumeDraft) => ResumeDraft) =>
    send('PUT', '/api/v1/candidate/resume', change(draft()));
  const facts = () => snapshot().memory.map((fact) => fact.statement);
  const lines = (employer: string) => {
    const byId = new Map(snapshot().memory.map((fact) => [fact.id, fact.statement]));
    const found = draft().experience.find((entry) => entry.employer === employer);
    return found?.bulletMemoryIds.map((id) => byId.get(id) ?? `?${id}`);
  };
  const factId = (statement: string) =>
    snapshot().memory.find((fact) => fact.statement === statement)!.id;
  const change = (statement: string, next: { action: 'delete' } | { action: 'correct'; statement: string }) =>
    store.changeMemory(candidate.id, factId(statement), next);
  /** Черновик мимо «Истории»: так выглядят записи, вернувшиеся в профиль до неё. */
  const settle = (next: (current: ResumeDraft) => ResumeDraft) =>
    store.saveResumeDraft(candidate.id, next(draft()), snapshot().resume!.evidenceSnapshot);
  return { store, id: candidate.id, ...importsBy(send), settle, edit, draft, facts, lines, factId, change };
}

export const editPlace = (employer: string, patch: object) => (current: ResumeDraft) => ({
  ...current,
  experience: current.experience.map((entry) =>
    entry.employer === employer ? { ...entry, ...patch } : entry,
  ),
});
export const CHANGED = { headline: 'SVP Technology', about: 'Newer about text from LinkedIn.' };
