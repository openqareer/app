import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from './app';
import type { SessionAuth } from './auth/authService';
import type { ServerConfig } from './config';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import type { CoachProvider } from './providers/coachProvider';
import type { ResumeStructurer } from './providers/resumeStructurer';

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

const FIRST = 'Вёл портфель из четырёх проектов модернизации.';
const SECOND = 'Сократил простой оборудования на треть.';
const THIRD = 'Ввёл еженедельный разбор отказов с мастерами смен.';
const DOCUMENT = [
  'Тимофеев Денис',
  'Опыт работы',
  'ООО «Северная Верфь», Мурманск — Руководитель проектов',
  'Март 2019 — настоящее время',
  FIRST,
  SECOND,
  THIRD,
  'ЗАО «Полярный Дизайн», Архангельск — Инженер',
  'Июнь 2015 — Февраль 2019',
  'Проектировал узлы корпусов для заказчиков из Норвегии.',
].join('\n');

const apps: Array<Awaited<ReturnType<typeof buildApp>>> = [];
const stores: SqliteCandidateStore[] = [];

afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
  stores.splice(0).forEach((store) => store.close());
});

async function importedSession() {
  const store = new SqliteCandidateStore({ databasePath: ':memory:', encryptionKey: config.dataEncryptionKey });
  const candidate = store.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
  const resumeStructurer: ResumeStructurer = {
    provenance: { model: 'test:model', promptRevision: 'v1' },
    structure: async () => null,
  };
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
  await app.inject({
    method: 'POST',
    url: '/api/v1/candidate/resume/import',
    headers,
    payload: { text: DOCUMENT, source: 'pdf', fileName: 'cv.pdf' },
  });
  const view = async () => (await app.inject({ method: 'GET', url: '/api/v1/candidate/resume', headers })).json().data;
  return { store, candidateId: candidate.id, view };
}

interface Statement {
  readonly memoryId: string;
  readonly statement: string;
}

const bulletsOf = (data: { draft: { experience: Array<{ bulletMemoryIds: string[] }> }; draftStatements?: Statement[] }) => {
  const text = new Map((data.draftStatements ?? []).map((item) => [item.memoryId, item.statement]));
  return data.draft.experience.flatMap((place) => place.bulletMemoryIds.map((id) => text.get(id) ?? null));
};

describe('B811: экран профиля видит все пункты черновика', () => {
  it('неподтверждённые пункты загрузки отдаются с текстом, в готовый документ они не идут', async () => {
    const { view } = await importedSession();
    const data = await view();

    const shown = bulletsOf(data);
    expect(shown.length).toBeGreaterThan(1);
    expect(shown).not.toContain(null);
    expect(shown).toContain(FIRST);
    const inDocument = new Set(data.projection.evidenceSnapshot.map((item: Statement) => item.memoryId));
    expect(data.draft.experience.flatMap((place: { bulletMemoryIds: string[] }) => place.bulletMemoryIds)
      .filter((id: string) => inDocument.has(id))).toEqual([]);
  });

  it('подтверждённый пункт показан один раз и не двоится в списке текстов', async () => {
    const { store, candidateId, view } = await importedSession();
    const before = await view();
    expect(bulletsOf(before)).not.toContain(null);
    const [confirmed] = before.draft.experience[0].bulletMemoryIds as string[];
    store.reviewMemories(candidateId, [confirmed!], 'confirm');

    const data = await view();

    expect(bulletsOf(data)).toEqual(bulletsOf(before));
    expect(bulletsOf(data)).not.toContain(null);
    expect((data.draftStatements as Statement[]).filter((item) => item.memoryId === confirmed)).toHaveLength(1);
  });

  it('отклонённый человеком пункт на экран не попадает, исправленный показан с его текстом', async () => {
    const { store, candidateId, view } = await importedSession();
    const before = await view();
    const [first, second] = before.draft.experience.flatMap((place: { bulletMemoryIds: string[] }) => place.bulletMemoryIds) as string[];
    store.reviewMemories(candidateId, [second!], 'delete');
    store.changeMemory(candidateId, first!, { action: 'correct', statement: 'Вёл портфель из пяти проектов.' });

    const data = await view();
    const text = new Map((data.draftStatements as Statement[]).map((item) => [item.memoryId, item.statement]));

    expect(text.get(first!)).toBe('Вёл портфель из пяти проектов.');
    expect(text.has(second!)).toBe(false);
    expect([...text.values()]).not.toContain('[deleted]');
  });
});
