import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from './app';
import type { SessionAuth } from './auth/authService';
import type { ServerConfig } from './config';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import type { CoachProvider } from './providers/coachProvider';
import type { ResumeStructurer } from './providers/resumeStructurer';
import { parseResumeContent, type ParsedResume } from '../src/features/workspace/resumeParser';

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

const DOCUMENT = [
  'Тимофеев Денис',
  'Опыт работы',
  'ООО «Северная Верфь», Мурманск — Руководитель проектов',
  'Март 2019 — настоящее время',
  'Вёл портфель из четырёх проектов модернизации.',
  'Сократил простой оборудования на треть.',
  'Ввёл еженедельный разбор отказов с мастерами смен.',
].join('\n');

const apps: Array<Awaited<ReturnType<typeof buildApp>>> = [];
const stores: SqliteCandidateStore[] = [];

afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
  stores.splice(0).forEach((store) => store.close());
});

/** Каждый вызов модели ждёт своего ответа: тест решает, когда она «скажет». */
function queuedStructurer() {
  const waiting: Array<(value: ParsedResume | null) => void> = [];
  const structurer: ResumeStructurer = {
    provenance: { model: 'test:model', promptRevision: 'v1' },
    structure: () => new Promise((resolve) => waiting.push(resolve)),
  };
  const answer = async (index: number, value: ParsedResume | null) => {
    for (let attempt = 0; attempt < 200 && !waiting[index]; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    waiting[index]!(value);
  };
  return { structurer, answer };
}

async function createSession(resumeStructurer: ResumeStructurer) {
  const store = new SqliteCandidateStore({ databasePath: ':memory:', encryptionKey: config.dataEncryptionKey });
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
  const headers = { authorization: `Bearer ${candidate.accessToken}` };
  return {
    store,
    candidateId: candidate.id,
    confirmPlace: (placeId: string) =>
      app.inject({ method: 'POST', url: `/api/v1/candidate/profile/experience/${placeId}/confirm`, headers }),
    importFile: () =>
      app.inject({
        method: 'POST',
        url: '/api/v1/candidate/resume/import',
        headers,
        payload: { text: DOCUMENT, source: 'pdf', fileName: 'cv.pdf' },
      }),
    hide: (hidden: boolean) =>
      app.inject({ method: 'PUT', url: '/api/v1/candidate/resume/import/review-hidden', headers, payload: { hidden } }),
    resume: async () => (await app.inject({ method: 'GET', url: '/api/v1/candidate/resume', headers })).json().data,
    refinement: async () =>
      (await app.inject({ method: 'GET', url: '/api/v1/candidate/resume/import/refinement', headers })).json().data,
  };
}

const rulesOnly: ResumeStructurer = {
  provenance: { model: 'test:model', promptRevision: 'v1' },
  structure: async () => null,
};

describe('B811: закрытая плашка проверки хранится на сервере', () => {
  it('без загруженного файла закрывать нечего', async () => {
    const session = await createSession(rulesOnly);

    expect((await session.hide(true)).statusCode).toBe(409);
  });

  it('закрытие запоминается в данных разбора и не меняет версию черновика', async () => {
    const session = await createSession(rulesOnly);
    await session.importFile();
    const before = await session.resume();
    expect(before.importReview.hidden).toBe(false);

    expect((await session.hide(true)).statusCode).toBe(200);
    const hidden = await session.resume();

    expect(hidden.importReview.hidden).toBe(true);
    expect(hidden.savedAt.updatedAt).toBe(before.savedAt.updatedAt);
    expect(hidden.draft).toEqual(before.draft);
  });

  it('«Показать» возвращает плашку', async () => {
    const session = await createSession(rulesOnly);
    await session.importFile();
    await session.hide(true);

    await session.hide(false);

    expect((await session.resume()).importReview.hidden).toBe(false);
  });

  it('новая загрузка снова открывает плашку', async () => {
    const session = await createSession(rulesOnly);
    await session.importFile();
    await session.hide(true);

    await session.importFile();

    expect((await session.resume()).importReview.hidden).toBe(false);
  });

  it('ответ модели после закрытия плашки не открывает её снова и не отбрасывается', async () => {
    const { structurer, answer } = queuedStructurer();
    const session = await createSession(structurer);
    await session.importFile();
    await session.hide(true);

    await answer(0, parseResumeContent(DOCUMENT));
    for (let attempt = 0; attempt < 200 && (await session.refinement()).status === 'pending'; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }

    expect((await session.refinement()).status).toBe('refined');
    expect((await session.resume()).importReview.hidden).toBe(true);
  });

  it('после загрузки файла места с непринятыми фактами ждут проверки', async () => {
    const session = await createSession(rulesOnly);
    await session.importFile();

    const { importReview } = await session.resume();

    expect(importReview.pending).toBeGreaterThan(0);
    expect(importReview.hidden).toBe(false);
  });

  it('когда всё подтверждено, ждать нечего', async () => {
    const session = await createSession(rulesOnly);
    await session.importFile();
    const { draft } = await session.resume();
    for (const place of draft.experience) {
      expect((await session.confirmPlace(place.id)).statusCode).toBeLessThan(300);
    }

    expect((await session.resume()).importReview.pending).toBe(0);
  });

  it('удалённые факты ждать не заставляют', async () => {
    const session = await createSession(rulesOnly);
    await session.importFile();
    const facts = session.store.getSnapshot(session.candidateId).memory.filter((fact) => fact.kind === 'fact');
    session.store.reviewMemories(session.candidateId, facts.map((fact) => fact.id), 'delete');

    expect((await session.resume()).importReview.pending).toBe(0);
  });

  it('ручное резюме без файла плашки не имеет', async () => {
    const session = await createSession(rulesOnly);

    expect((await session.resume()).importReview).toBeNull();
  });
});
