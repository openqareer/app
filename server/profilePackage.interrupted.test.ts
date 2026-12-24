import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import type { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from './app';
import { config as baseConfig, noSessions, successProvider } from './appTestHarness';
import type { SessionAuth } from './auth/authService';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import type { CoachProvider } from './providers/coachProvider';
import type { ProfilePackageComposer } from './providers/profilePackageComposer';
import { sessionCookieName } from './routes/helpers';

/** Прод 23.12: выкат остановил слот посреди сборки. Два сервера здесь работают с одной базой. */
const STORY = 'Я старший кладовщик, у меня смена 9 человек. Перевёл склад на адресное хранение.';
const HEADERS = { cookie: `${sessionCookieName(false)}=ok`, origin: 'http://localhost:3000' };
const TICK_MS = 5_000;

type Composed = NonNullable<Awaited<ReturnType<ProfilePackageComposer['compose']>>>;
const composed = (text: string): Composed => ({
  content: {
    lines: [{ id: 'l1', kind: 'skill', group: '', text, sourceFactIds: [] }],
    droppedFactIds: [],
  },
  ...{ model: 'test', costUsd: 0, calls: 1, refused: 0 },
});

/** Ответ консультанта приходит позже реплики: при общем времени их порядок был бы случайным. */
const coachProvider: CoachProvider = {
  createTurn: async (...input) => {
    vi.setSystemTime(Date.now() + 1_000);
    return successProvider.createTurn(...input);
  },
};

interface Server {
  readonly app: FastifyInstance;
  readonly store: SqliteCandidateStore;
  readonly compose: ReturnType<typeof vi.fn<ProfilePackageComposer['compose']>>;
  /** Модель ответила на первый вызов этого сервера. */
  readonly answer: (text: string) => void;
}

let folder: string;
let candidateId = '';
let servers: Server[] = [];

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'package-interrupted-'));
  candidateId = '';
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(async () => {
  for (const server of servers) await stop(server);
  servers = [];
  vi.useRealTimers();
  vi.restoreAllMocks();
  rmSync(folder, { recursive: true, force: true });
});

async function stop({ app, store }: Server): Promise<void> {
  await app.close();
  store.close();
}

async function boot(): Promise<Server> {
  const databasePath = join(folder, 'app.db');
  const config = { ...baseConfig, databasePath, cabinetB640Usernames: ['a.test'] };
  const store = new SqliteCandidateStore({ databasePath, encryptionKey: config.dataEncryptionKey });
  const candidate = candidateId
    ? store.getSnapshot(candidateId).candidate
    : store.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
  candidateId = candidate.id;
  const principal = {
    ...{ userId: 'u', username: 'a.test', email: null, displayName: null, isTest: true },
    role: 'candidate' as const,
    candidate,
  };
  const authService: SessionAuth = {
    ...noSessions,
    authenticate: async (token: string) => (token === 'ok' ? principal : null),
  };
  let answer: (text: string) => void = () => undefined;
  const compose = vi.fn<ProfilePackageComposer['compose']>(
    () =>
      new Promise((resolve) => {
        answer = (text) => resolve(composed(text));
      }),
  );
  const app = await buildApp({
    ...{ config, candidateStore: store, authService, coachProvider },
    ...{ serveStatic: false, profilePackageComposer: { compose } },
  });
  const server = { app, store, compose, answer: (text: string) => answer(text) };
  servers = [...servers, server];
  return server;
}

/** Остановленный сервер: база у него закрыта, как после выхода процесса. */
async function shutDown(server: Server): Promise<void> {
  servers = servers.filter((other) => other !== server);
  await stop(server);
}

async function tell({ app, compose }: Server, content = STORY): Promise<void> {
  const calls = compose.mock.calls.length;
  const response = await app.inject({
    method: 'POST',
    url: '/api/v1/coach/turn',
    headers: { ...HEADERS, 'idempotency-key': randomUUID() },
    payload: { messageId: randomUUID(), content, stage: 'today', profilePackage: true },
  });
  expect(response.statusCode).toBe(200);
  expect(compose).toHaveBeenCalledTimes(calls + 1);
}

const only = ({ store }: Server) => {
  const items = store.profilePackages.list(candidateId);
  expect(items).toHaveLength(1);
  return items[0]!;
};
const settled = (server: Server, status: string) =>
  vi.waitFor(() => expect(only(server).status).toBe(status));
const databaseOf = ({ store }: Server) => (store as unknown as { database: DatabaseSync }).database;
const pass = (ms: number) => vi.advanceTimersByTime(ms);

describe('сборка пакета, оборванная остановкой сервера', () => {
  it('второй сервер на той же базе доводит пакет до карточки сам', async () => {
    const old = await boot();
    await tell(old);
    const { id, messageId } = only(old);
    const next = await boot();
    pass(TICK_MS);
    expect(next.compose).not.toHaveBeenCalled();
    await shutDown(old);
    pass(TICK_MS);
    expect(next.compose).toHaveBeenCalledTimes(1);
    // Модель читает ровно то же, что в первый раз.
    expect(JSON.stringify(next.compose.mock.calls)).toBe(JSON.stringify(old.compose.mock.calls));
    next.answer('Адресное хранение');
    await settled(next, 'proposed');
    expect(only(next)).toMatchObject({ id, messageId, content: { messageIds: [messageId] } });
    pass(10 * TICK_MS);
    expect(next.compose).toHaveBeenCalledTimes(1);
  });

  it('пока старый слот работает, пакет собирает он один, и долгая сборка не отнимается', async () => {
    const old = await boot();
    await tell(old);
    const next = await boot();
    for (let passed = 0; passed < 15 * 60_000; passed += TICK_MS) pass(TICK_MS);
    expect(next.compose).not.toHaveBeenCalled();
    // Обе стороны видят «готовлю», а «Повторить» второй раз сборку не оплачивает.
    for (const { app } of [old, next]) {
      const url = `/api/v1/candidate/consultant/packages/${only(old).id}`;
      const shown = await app.inject({ method: 'GET', url, headers: HEADERS });
      expect(shown.json().data.status).toBe('preparing');
      const again = { method: 'POST', url: `${url}/retry`, headers: HEADERS, payload: {} } as const;
      expect((await app.inject(again)).statusCode).toBe(409);
    }
    expect(old.compose).toHaveBeenCalledTimes(1);
    // Зависшая сборка не держит кандидата вечно.
    for (let passed = 0; passed < 16 * 60_000; passed += TICK_MS) pass(TICK_MS);
    const url = `/api/v1/candidate/consultant/packages/${only(old).id}`;
    const hung = await old.app.inject({ method: 'GET', url, headers: HEADERS });
    expect(hung.json().data.status).toBe('failed');
    old.answer('Адресное хранение');
    await settled(old, 'proposed');
  });

  it('слот упал без прощания: сборку забирают через минуту, опоздавший ответ отброшен', async () => {
    const old = await boot();
    const next = await boot();
    const third = await boot();
    await tell(old);
    // Процесс замер: владение не продлевает и не отдаёт.
    vi.spyOn(old.store.profilePackages, 'keepAlive').mockImplementation(() => undefined);
    vi.spyOn(old.store.profilePackages, 'claimAbandoned').mockReturnValue([]);
    for (let passed = 0; passed < 50_000; passed += TICK_MS) pass(TICK_MS);
    expect(next.compose).not.toHaveBeenCalled();
    for (let passed = 0; passed < 20_000; passed += TICK_MS) pass(TICK_MS);
    // Берёт кто-то один из двух живых.
    expect(next.compose.mock.calls.length + third.compose.mock.calls.length).toBe(1);
    const winner = next.compose.mock.calls.length ? next : third;
    old.answer('Опоздавший навык');
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(only(winner).status).toBe('preparing');
    winner.answer('Адресное хранение');
    await settled(winner, 'proposed');
    expect(only(winner).content.lines[0]!.text).toBe('Адресное хранение');
  });

  it('второй обрыв подряд: обычный отказ, «Повторить» собирает заново', async () => {
    const first = await boot();
    await tell(first);
    const second = await boot();
    await shutDown(first);
    pass(TICK_MS);
    expect(second.compose).toHaveBeenCalledTimes(1);
    const third = await boot();
    await shutDown(second);
    pass(TICK_MS);
    expect(third.compose).not.toHaveBeenCalled();
    expect(only(third).status).toBe('failed');
    const response = await third.app.inject({
      method: 'POST',
      url: `/api/v1/candidate/consultant/packages/${only(third).id}/retry`,
      headers: HEADERS,
      payload: {},
    });
    expect(response.statusCode).toBe(202);
    third.answer('Адресное хранение');
    await settled(third, 'proposed');
  });

  it('рассказ, пришедший к останавливающемуся серверу, собирает следующий', async () => {
    const old = await boot();
    const next = await boot();
    old.store.profilePackages.handOver();
    const response = await old.app.inject({
      method: 'POST',
      url: '/api/v1/coach/turn',
      headers: { ...HEADERS, 'idempotency-key': randomUUID() },
      payload: { messageId: randomUUID(), content: STORY, stage: 'today', profilePackage: true },
    });
    expect(response.statusCode).toBe(200);
    expect(old.compose).not.toHaveBeenCalled();
    pass(TICK_MS);
    expect(next.compose).toHaveBeenCalledTimes(1);
  });

  it('два рассказа подряд оборваны: остаётся один пакет с обоими', async () => {
    const old = await boot();
    await tell(old);
    await tell(old, 'Ещё я обучил 4 новых кладовщиков за год.');
    const next = await boot();
    await shutDown(old);
    const answers: Array<() => void> = [];
    next.compose.mockImplementation(
      (request) =>
        new Promise((resolve) => {
          answers.push(() => resolve(composed(`строк ${JSON.stringify(request).length}`)));
        }),
    );
    pass(TICK_MS);
    expect(answers).toHaveLength(2);
    answers.forEach((answer) => answer());
    await vi.waitFor(() => {
      const items = next.store.profilePackages.list(candidateId);
      expect(items.map(({ status }) => status)).toEqual(['proposed']);
      expect(items[0]!.content.messageIds).toHaveLength(2);
    });
  });

  it('сбой при подхвате не оставляет пакет за сервером навсегда', async () => {
    const old = await boot();
    await tell(old);
    const next = await boot();
    await shutDown(old);
    const broken = vi.spyOn(next.store, 'getMessages').mockImplementation(() => {
      throw new Error('database is locked');
    });
    pass(TICK_MS);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(only(next).status).toBe('preparing');
    broken.mockRestore();
    for (let passed = 0; passed < 70_000; passed += TICK_MS) pass(TICK_MS);
    expect(only(next).status).toBe('failed');
  });

  it('карточку, которую успел собрать прежний выпуск, пустой ответ нового не стирает', async () => {
    const old = await boot();
    await tell(old);
    const next = await boot();
    await shutDown(old);
    next.compose.mockImplementation(async () => {
      databaseOf(next).exec("UPDATE profile_packages SET status = 'proposed'");
      return { ...composed(''), content: { lines: [], droppedFactIds: [] } };
    });
    pass(TICK_MS);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(only(next).status).toBe('proposed');
  });

  it.each([
    ['недавний ждёт две минуты: его слот мог ещё работать', 0, 'preparing', 1],
    ['давно брошенный не оживает', 2 * 60 * 60_000, 'failed', 0],
  ])('пакет прежнего выпуска без владельца — %s', async (_name, age, status, calls) => {
    const old = await boot();
    await tell(old);
    const at = new Date(Date.now() - age).toISOString();
    databaseOf(old).exec('DELETE FROM profile_package_runs');
    databaseOf(old)
      .prepare('UPDATE profile_packages SET created_at = ?, updated_at = ?')
      .run(at, at);
    await shutDown(old);
    const next = await boot();
    if (age === 0) {
      pass(TICK_MS);
      expect(next.compose).not.toHaveBeenCalled();
      pass(120_000);
    } else pass(TICK_MS);
    expect(next.compose).toHaveBeenCalledTimes(calls);
    expect(only(next).status).toBe(status);
  });
});
