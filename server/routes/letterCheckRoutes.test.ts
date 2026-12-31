import Fastify from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RouteDeps } from './deps';
import type { ShownLetterCheck } from './shownLetterCheck';
import { registerLetterCheckRoute } from './letterCheckRoutes';

const URL = '/api/v1/candidate/letter-check';
const deps = {
  config: { allowedOrigins: ['https://openqareer.com'] },
  candidateStore: { authenticate: (token: string) => (token === 'ok' ? { id: 'cand-1' } : null) },
  authService: { authenticate: async () => null },
} as unknown as RouteDeps;

let app = Fastify();
afterEach(() => app.close());

async function ask(mark: ShownLetterCheck, payload: object, token = 'ok') {
  app = Fastify();
  registerLetterCheckRoute(app, deps, mark);
  return app.inject({
    method: 'POST',
    url: URL,
    payload,
    headers: { authorization: `Bearer ${token}` },
  });
}

describe('B1012: сверка письма, которое кандидат одобряет сам', () => {
  it('отдаёт фразы, которых нет в профиле этого кандидата', async () => {
    const mark = vi.fn<ShownLetterCheck>(async () => ['Отвечала за бюджет']);
    const response = await ask(mark, { body: ' Отвечала за бюджет. ' });
    expect(response.json().data).toEqual({ missing: ['Отвечала за бюджет'] });
    expect(mark).toHaveBeenCalledExactlyOnceWith('cand-1', 'Отвечала за бюджет.');
  });

  it('запрос с чужого сайта по входу в браузере не проходит', async () => {
    const mark = vi.fn<ShownLetterCheck>();
    app = Fastify();
    registerLetterCheckRoute(app, deps, mark);
    const response = await app.inject({ method: 'POST', url: URL, payload: { body: 'Письмо.' }, headers: { origin: 'https://evil.example' } });
    expect(response.statusCode).toBe(403);
    expect(mark).not.toHaveBeenCalled();
  });

  it.each([
    ['пустое письмо', { body: '  ' }, 'ok', 400],
    ['слишком длинное', { body: 'а'.repeat(12_001) }, 'ok', 400],
    ['чужой токен', { body: 'Письмо.' }, 'no', 401],
  ])('%s модели не отправляется', async (_name, payload, token, status) => {
    const mark = vi.fn<ShownLetterCheck>();
    expect((await ask(mark, payload, token)).statusCode).toBe(status);
    expect(mark).not.toHaveBeenCalled();
  });
});
