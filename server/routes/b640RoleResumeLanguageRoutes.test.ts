import { afterEach, describe, expect, it } from 'vitest';
import { createB640Harness, type HarnessUser } from '../testHelpers/b640VacancyHarness';

const URL = '/api/v1/candidate/b640/role-resume-languages';
const closers: Array<() => Promise<void>> = [];
afterEach(async () => {
  for (const close of closers.splice(0)) await close();
});

async function setup() {
  const h = await createB640Harness({ pool: () => [] });
  closers.push(h.close);
  return (method: 'GET' | 'PUT', user?: HarnessUser, payload?: object) =>
    h.app.inject({
      method,
      url: URL,
      ...(payload ? { payload } : {}),
      headers: {
        ...(user ? { authorization: `Bearer ${h.tokens[user]}` } : {}),
        origin: 'http://localhost:3000',
      },
    });
}

describe('B854: языки резюме под роль', () => {
  it('без флага и без сессии — 404', async () => {
    const send = await setup();
    expect((await send('GET')).statusCode).toBe(404);
    expect((await send('GET', 'plain.test')).statusCode).toBe(404);
    expect((await send('PUT', 'plain.test', { title: 'CTO', languages: null })).statusCode).toBe(
      404,
    );
  });

  it('сохраняет свой список роли, чужому не виден, null возвращает «как в профиле»', async () => {
    const send = await setup();
    expect((await send('GET', 'flagged.test')).json().data).toEqual({ items: [] });
    const put = await send('PUT', 'flagged.test', { title: 'CTO', languages: ['Русский'] });
    expect(put.statusCode).toBe(200);
    expect(put.json().data.items).toEqual([{ title: 'CTO', languages: ['Русский'] }]);
    expect((await send('GET', 'other.test')).json().data?.items ?? []).toEqual([]);
    const reset = await send('PUT', 'flagged.test', { title: 'CTO', languages: null });
    expect(reset.json().data).toEqual({ items: [] });
  });

  it('плохое тело — 400', async () => {
    const send = await setup();
    expect((await send('PUT', 'flagged.test', { title: ' ', languages: [] })).statusCode).toBe(400);
    expect((await send('PUT', 'flagged.test', { title: 'CTO' })).statusCode).toBe(400);
    expect((await send('PUT', 'flagged.test', { title: 'CTO', languages: [] })).statusCode).toBe(
      400,
    );
    const many = Array.from({ length: 31 }, (_, index) => `язык ${index}`);
    expect((await send('PUT', 'flagged.test', { title: 'CTO', languages: many })).statusCode).toBe(
      400,
    );
  });
});
