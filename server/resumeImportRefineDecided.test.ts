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

const PLACE_ONE = [
  'ООО «Северная Верфь», Мурманск — Руководитель проектов',
  'Март 2019 — настоящее время',
  'Вёл портфель из четырёх проектов модернизации.',
  // Правила не берут пункт без маркера не длиннее 20 знаков: его добавляет только модель.
  'Сократил простои.',
];
const PLACE_TWO = [
  'ЗАО «Полярный Дизайн», Архангельск — Инженер',
  'Июнь 2015 — Февраль 2019',
  'Проектировал узлы корпусов для заказчиков из Норвегии.',
];
const PLACE_NEW = [
  'ООО «Кольский Припой», Апатиты — Технолог',
  'Сентябрь 2023 — настоящее время',
  'Настроил линию пайки для двух цехов.',
  'Обучил смену из двенадцати человек.',
];
const TAIL = ['Образование', '2014 Северный технический университет, судостроение'];

const documentOf = (...places: string[][]) =>
  ['Тимофеев Денис', 'Опыт работы', ...places.flat(), ...TAIL].join('\n');
const DOCUMENT = documentOf(PLACE_ONE, PLACE_TWO);

const MISSED_BULLET = 'Сократил простои.';
const ORIGINAL_BULLET = 'Вёл портфель из четырёх проектов модернизации.';
const HUMAN_BULLET = 'Вёл портфель из четырёх проектов модернизации верфи и сдал их в срок.';

const apps: Array<Awaited<ReturnType<typeof buildApp>>> = [];
const stores: SqliteCandidateStore[] = [];

afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
  stores.splice(0).forEach((store) => store.close());
});

/** Каждый вызов модели ждёт своего ответа: тест решает, что и когда она «скажет». */
function queuedStructurer() {
  const waiting: Array<(value: ParsedResume | null) => void> = [];
  const structurer: ResumeStructurer = {
    provenance: { model: 'test:model', promptRevision: 'v1' },
    structure: () => new Promise((resolve) => waiting.push(resolve)),
  };
  return {
    structurer,
    answer: async (index: number, value: ParsedResume | null) => {
      for (let attempt = 0; attempt < 200 && !waiting[index]; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 5));
      }
      waiting[index]!(value);
    },
  };
}

async function createApp(resumeStructurer: ResumeStructurer) {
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
  return { app, headers: { authorization: `Bearer ${candidate.accessToken}` } };
}

type Session = Awaited<ReturnType<typeof createApp>>;

const get = (session: Session, url: string) => session.app.inject({ method: 'GET', url, headers: session.headers });

const importDocument = (session: Session, text: string) =>
  session.app.inject({
    method: 'POST',
    url: '/api/v1/candidate/resume/import',
    headers: session.headers,
    payload: { text, source: 'pdf', fileName: 'cv.pdf' },
  });

async function settled(session: Session) {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const { data } = (await get(session, '/api/v1/candidate/resume/import/refinement')).json();
    if (data.status !== 'pending') return data;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error('refinement did not settle');
}

interface Fact {
  readonly id: string;
  readonly domain: string;
  readonly statement: string;
  readonly status: string;
}

async function facts(session: Session): Promise<Fact[]> {
  return (await get(session, '/api/v1/candidate/me')).json().data.memory;
}

async function profile(session: Session) {
  const memory = await facts(session);
  const byId = new Map(memory.map((fact) => [fact.id, fact]));
  const draft = (await get(session, '/api/v1/candidate/resume')).json().data.draft;
  const places = (draft.experience as Array<{ employer?: string; chronologyMemoryId: string; bulletMemoryIds: string[] }>).map(
    (place) => ({
      employer: place.employer,
      bullets: place.bulletMemoryIds.map((id) => byId.get(id)?.statement ?? `?${id}`),
    }),
  );
  return { memory, byId, draft, places, bullets: places.flatMap((place) => place.bullets) };
}

const review = (session: Session, action: 'confirm' | 'delete', memoryIds: string[]) =>
  session.app.inject({
    method: 'POST',
    url: '/api/v1/candidate/memory/review',
    headers: session.headers,
    payload: { action, memoryIds },
  });

const correct = (session: Session, memoryId: string, statement: string) =>
  session.app.inject({
    method: 'PATCH',
    url: `/api/v1/candidate/memory/${memoryId}`,
    headers: session.headers,
    payload: { action: 'correct', statement },
  });

/** Чтение моделью = чтение правил с поправками теста. */
function modelReading(
  text: string,
  change: (rules: ParsedResume) => Partial<ParsedResume> = () => ({}),
): ParsedResume {
  const rules = parseResumeContent(text);
  return { ...rules, ...change(rules), rawText: text };
}

const withBullet = (rules: ParsedResume, placeIndex: number, bullet: string): Partial<ParsedResume> => ({
  experience: rules.experience.map((place, index) =>
    index === placeIndex ? { ...place, responsibilities: [...place.responsibilities, bullet] } : place,
  ),
});

/** Первая загрузка прочитана правилами, подтверждены все факты; вторая идёт после. */
async function uploadedAndConfirmed(text: string, queue = queuedStructurer()) {
  const session = await createApp(queue.structurer);
  await importDocument(session, text);
  await queue.answer(0, null);
  expect((await settled(session)).status).toBe('kept');
  const ids = (await facts(session)).filter((fact) => fact.status === 'proposed').map((fact) => fact.id);
  expect((await review(session, 'confirm', ids)).statusCode).toBe(200);
  return { session, queue, confirmedIds: ids };
}

describe('B811: ответ модели после подтверждения фактов', () => {
  it('предпосылка: правила сами не читают пропущенный пункт', () => {
    expect(JSON.stringify(parseResumeContent(DOCUMENT).experience)).not.toContain(MISSED_BULLET);
  });

  it('повторная загрузка того же файла после подтверждения всех мест: модель дополняет, подтверждённое остаётся', async () => {
    const { session, queue, confirmedIds } = await uploadedAndConfirmed(DOCUMENT);
    const before = await profile(session);
    expect(before.bullets).not.toContain(MISSED_BULLET);

    await importDocument(session, DOCUMENT);
    await queue.answer(1, modelReading(DOCUMENT, (rules) => withBullet(rules, 0, MISSED_BULLET)));
    expect((await settled(session)).status).toBe('refined');

    const after = await profile(session);
    expect(after.places[0]!.bullets).toEqual([ORIGINAL_BULLET, MISSED_BULLET]);
    expect(new Set(after.bullets).size).toBe(after.bullets.length);
    for (const id of confirmedIds) expect(after.byId.get(id)?.status).toBe('confirmed');
    expect(after.draft.experience).toHaveLength(2);
  });

  it('обновлённое резюме с новым местом: место добавляется, подтверждённые места не двоятся', async () => {
    const { session, queue, confirmedIds } = await uploadedAndConfirmed(DOCUMENT);
    const updated = documentOf(PLACE_NEW, PLACE_ONE, PLACE_TWO);

    await importDocument(session, updated);
    await queue.answer(1, modelReading(updated));
    expect((await settled(session)).status).toBe('refined');

    const after = await profile(session);
    expect(after.places.map((place) => place.employer).sort()).toEqual([
      'ЗАО «Полярный Дизайн»',
      'ООО «Кольский Припой»',
      'ООО «Северная Верфь»',
    ]);
    expect(new Set(after.bullets).size).toBe(after.bullets.length);
    for (const id of confirmedIds) expect(after.byId.get(id)?.status).toBe('confirmed');
  });

  it('пункт, исправленный человеком, остаётся его текстом и статусом, а прежнее чтение модели не добавляется рядом', async () => {
    const { session, queue } = await uploadedAndConfirmed(DOCUMENT);
    const original = (await facts(session)).find((fact) => fact.statement === ORIGINAL_BULLET)!;
    expect((await correct(session, original.id, HUMAN_BULLET)).statusCode).toBe(200);

    await importDocument(session, DOCUMENT);
    await queue.answer(
      1,
      modelReading(DOCUMENT, (rules) => ({
        experience: rules.experience.map((place, index) =>
          index === 0 ? { ...place, employer: 'Северная Верфь' } : place,
        ),
      })),
    );
    expect((await settled(session)).status).toBe('refined');

    const after = await profile(session);
    expect(after.byId.get(original.id)).toMatchObject({ statement: HUMAN_BULLET, status: 'corrected' });
    expect(after.places[0]!.bullets).toEqual([HUMAN_BULLET]);
    expect(after.bullets).not.toContain(ORIGINAL_BULLET);
    expect(after.draft.experience).toHaveLength(2);
    expect(after.memory.some((fact) => fact.statement.includes('— Северная Верфь'))).toBe(false);
  });

  it('модель не назвала подтверждённое место: оно и его подтверждённый пункт остаются', async () => {
    const { session, queue, confirmedIds } = await uploadedAndConfirmed(DOCUMENT);

    await importDocument(session, DOCUMENT);
    await queue.answer(
      1,
      modelReading(DOCUMENT, (rules) => ({ ...withBullet(rules, 0, MISSED_BULLET), experience: [withBullet(rules, 0, MISSED_BULLET).experience![0]!] })),
    );
    expect((await settled(session)).status).toBe('refined');

    const after = await profile(session);
    expect(after.places.map((place) => place.employer)).toEqual(['ООО «Северная Верфь»', 'ЗАО «Полярный Дизайн»']);
    expect(after.places[1]!.bullets).toEqual(['Проектировал узлы корпусов для заказчиков из Норвегии.']);
    for (const id of confirmedIds) expect(after.byId.get(id)?.status).toBe('confirmed');
  });

  it('обычная загрузка другого файла по-прежнему заменяет профиль: чего нет в новом файле, того нет в черновике', async () => {
    const { session, queue } = await uploadedAndConfirmed(DOCUMENT);
    const other = documentOf(PLACE_NEW);

    await importDocument(session, other);
    await queue.answer(1, null);
    expect((await settled(session)).status).toBe('kept');

    const after = await profile(session);
    expect(after.places.map((place) => place.employer)).toEqual(['ООО «Кольский Припой»']);
  });

  it('отклонённый человеком пункт не возвращается ни правилами, ни ответом модели', async () => {
    const { session, queue } = await uploadedAndConfirmed(DOCUMENT);
    const rejected = (await facts(session)).find((fact) => fact.statement === ORIGINAL_BULLET)!;
    expect((await review(session, 'delete', [rejected.id])).statusCode).toBe(200);

    await importDocument(session, DOCUMENT);
    await queue.answer(1, modelReading(DOCUMENT, (rules) => withBullet(rules, 0, MISSED_BULLET)));
    expect((await settled(session)).status).toBe('refined');

    const after = await profile(session);
    expect(after.bullets).not.toContain(ORIGINAL_BULLET);
    expect(after.memory.map((fact) => fact.statement)).not.toContain(ORIGINAL_BULLET);
    expect(after.bullets).toContain(MISSED_BULLET);
  });

  it('правка человека между загрузкой и ответом модели сохраняется, ответ модели её не трогает', async () => {
    const queue = queuedStructurer();
    const session = await createApp(queue.structurer);
    await importDocument(session, DOCUMENT);
    const [first] = (await facts(session)).filter((fact) => fact.statement === ORIGINAL_BULLET);
    expect((await review(session, 'confirm', [first!.id])).statusCode).toBe(200);

    await queue.answer(0, modelReading(DOCUMENT, (rules) => withBullet(rules, 0, MISSED_BULLET)));
    expect((await settled(session)).status).toBe('kept');

    const after = await profile(session);
    expect(after.byId.get(first!.id)?.status).toBe('confirmed');
    expect(after.bullets).not.toContain(MISSED_BULLET);
    expect((await get(session, '/api/v1/candidate/resume')).json().data.reader.method).toBe('rules');
  });

  it('правка черновика (город) между загрузкой и ответом модели сохраняется', async () => {
    const queue = queuedStructurer();
    const session = await createApp(queue.structurer);
    await importDocument(session, DOCUMENT);
    const draft = (await get(session, '/api/v1/candidate/resume')).json().data.draft;
    await new Promise((resolve) => setTimeout(resolve, 5));
    const withCity = { ...draft, candidate: { ...draft.candidate, contact: { ...draft.candidate.contact, location: 'Мурманск' } } };
    expect(
      (await session.app.inject({ method: 'PUT', url: '/api/v1/candidate/resume', headers: session.headers, payload: withCity })).statusCode,
    ).toBe(200);

    await queue.answer(0, modelReading(DOCUMENT, (rules) => withBullet(rules, 0, MISSED_BULLET)));
    expect((await settled(session)).status).toBe('kept');
    const after = await profile(session);
    expect(after.draft.candidate.contact.location).toBe('Мурманск');
  });

  it('чистый профиль: ответ модели применяется, как прежде', async () => {
    const queue = queuedStructurer();
    const session = await createApp(queue.structurer);
    await importDocument(session, DOCUMENT);
    await queue.answer(0, modelReading(DOCUMENT, (rules) => withBullet(rules, 0, MISSED_BULLET)));
    expect((await settled(session)).status).toBe('refined');
    const after = await profile(session);
    expect(after.places[0]!.bullets).toEqual([ORIGINAL_BULLET, MISSED_BULLET]);
    expect(after.memory.every((fact) => fact.status === 'proposed')).toBe(true);
  });
});
