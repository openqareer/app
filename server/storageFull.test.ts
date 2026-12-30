import { DatabaseSync, StatementSync } from 'node:sqlite';
import Fastify from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, login } from './auth/authRoutesTestSupport';
import { isStorageFull } from './data/sqliteStorageFull';
import { registerErrorHandler } from './routes/runtime';

const ORIGIN = 'http://localhost:3000';
const TEXT = 'Не получилось сохранить. Попробуйте ещё раз через несколько минут.';

/** Прод-подобный отказ: записи падают SQLITE_FULL, а SQLite сам откатывает транзакцию. */
function fillDisk() {
  const writers: DatabaseSync[] = [];
  const exec = DatabaseSync.prototype.exec;
  vi.spyOn(DatabaseSync.prototype, 'exec').mockImplementation(function (this: DatabaseSync, sql) {
    if (sql.startsWith('BEGIN')) writers.push(this);
    return exec.call(this, sql);
  });
  vi.spyOn(StatementSync.prototype, 'run').mockImplementation(() => {
    const writer = writers.at(-1);
    if (writer?.isTransaction) exec.call(writer, 'ROLLBACK');
    throw Object.assign(new Error('database or disk is full'), {
      code: 'ERR_SQLITE_ERROR',
      errcode: 13,
    });
  });
}

const freeDisk = () => vi.restoreAllMocks();

afterEach(freeDisk);

async function expectRefusedThenSaved(
  send: () => Promise<{ statusCode: number; json(): unknown }>,
) {
  fillDisk();
  const refused = await send();
  expect(refused.statusCode).toBe(507);
  expect(refused.json()).toMatchObject({
    error: { code: 'storage_full', message: TEXT, retryable: true },
  });
  freeDisk();
  expect((await send()).statusCode).toBe(200);
}

describe('B972: запись отклонена из-за места', () => {
  it('вход: понятная ошибка, повтор после освобождения места проходит', async () => {
    const app = await createApp();
    await expectRefusedThenSaved(
      async () => (await login(app, 'candidate.test', 'candidate-password-for-tests')).response,
    );
  });

  it.each([
    [
      'отклик',
      'POST',
      '/api/v1/candidate/applications',
      {
        stage: 'saved',
        manualVacancy: { title: 'Инженер данных', company: 'Пример', source: 'other' },
      },
    ],
    ['правка профиля', 'PATCH', '/api/v1/account/profile', { displayName: 'Анна Смирнова' }],
  ] as const)('%s: понятная ошибка, повтор проходит', async (_name, method, url, payload) => {
    const app = await createApp();
    const { cookie } = await login(app, 'candidate.test', 'candidate-password-for-tests');
    await expectRefusedThenSaved(() =>
      app.inject({ method, url, payload, headers: { origin: ORIGIN, cookie } }),
    );
  });

  it('пока места нет, открытая сессия по-прежнему читает свой аккаунт', async () => {
    const app = await createApp();
    const { cookie } = await login(app, 'candidate.test', 'candidate-password-for-tests');
    fillDisk();
    const read = await app.inject({ method: 'GET', url: '/api/v1/account', headers: { cookie } });
    expect(read.statusCode).toBe(200);
  });

  it('настоящий SQLITE_FULL из node:sqlite узнаётся по коду', () => {
    const database = new DatabaseSync(':memory:');
    database.exec('CREATE TABLE t (x BLOB); PRAGMA max_page_count = 2');
    let thrown: unknown;
    try {
      database.prepare('INSERT INTO t VALUES (zeroblob(100000))').run();
    } catch (error) {
      thrown = error;
    }
    database.close();
    expect(isStorageFull(thrown)).toBe(true);
  });

  it('узнаёт расширенный код и ENOSPC, а занятую базу — нет', () => {
    const sqlite = (errcode: number) => Object.assign(new Error('x'), { errcode });
    expect(isStorageFull(sqlite(13 | (1 << 8)))).toBe(true);
    expect(isStorageFull(Object.assign(new Error('write'), { code: 'ENOSPC' }))).toBe(true);
    expect(isStorageFull(new Error('database or disk is full'))).toBe(true);
    expect(isStorageFull(sqlite(5))).toBe(false);
    expect(isStorageFull(undefined)).toBe(false);
  });

  it('обработчик ошибок сообщает об отказе записи', async () => {
    const onStorageFull = vi.fn();
    const app = Fastify();
    registerErrorHandler(app, onStorageFull);
    app.get('/x', async () => {
      throw Object.assign(new Error('full'), { code: 'ENOSPC' });
    });
    expect((await app.inject({ method: 'GET', url: '/x' })).statusCode).toBe(507);
    expect(onStorageFull).toHaveBeenCalledOnce();
    await app.close();
  });
});
