import { describe, expect, it } from 'vitest';
import { createApp } from '../auth/authRoutesTestSupport';

const ORIGIN = 'http://localhost:3000';
const CYRILLIC = /[А-Яа-яЁё]/u;
const LANGUAGES = ['en', 'de', 'es', 'fr', 'pt-BR'] as const;
const CREDENTIALS = { username: 'candidate.test', password: 'candidate-password-for-tests' };

function guest(language: string) {
  return { origin: ORIGIN, 'x-openqareer-page-language': language };
}

describe('B874: общие отказы сервера на входе приходят на языке страницы', () => {
  it.each(LANGUAGES)('неверно заполненные поля: %s', async (language) => {
    const app = await createApp();
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      headers: guest(language),
      payload: { username: 'a', password: '' },
    });
    expect(response.json().error.code).toBe('validation_failed');
    expect(response.json().error.message).not.toMatch(CYRILLIC);
  });

  it('вход после запроса на удаление: сообщение и дата на языке страницы', async () => {
    const app = await createApp(
      undefined,
      undefined,
      undefined,
      {},
      { cabinetB640Usernames: ['candidate.test'] },
    );
    const login = () =>
      app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        headers: guest('en'),
        payload: CREDENTIALS,
      });
    const token = (await login()).json().data.sessionToken as string;
    await app.inject({
      method: 'POST',
      url: '/api/v1/candidate/account/deletion',
      headers: { authorization: `Bearer ${token}`, origin: ORIGIN },
    });

    const refused = await login();

    expect(refused.json().error.code).toBe('account_deletion_requested');
    expect(refused.json().error.message).not.toMatch(CYRILLIC);
    expect(refused.json().error.message).toContain('privacy@openqareer.com');
  });
});
