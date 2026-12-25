import { describe, expect, it } from 'vitest';
import { LEGAL_PACK_VERSION_ID } from '../../shared/legalRegistry';
import { createApp, login } from './authRoutesTestSupport';

const PASSWORD = 'candidate-password-for-tests';
const ORIGIN = 'http://localhost:3000';

type App = Awaited<ReturnType<typeof createApp>>;

function appWith(options: { english?: readonly string[]; cabinet?: readonly string[] }) {
  return createApp(
    undefined,
    undefined,
    undefined,
    {},
    {
      cabinetB640Usernames: options.cabinet ?? ['*'],
      ...(options.english ? { englishUsernames: options.english } : {}),
    },
  );
}

async function me(app: App, cookie: string) {
  return (await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: { cookie } })).json()
    .data;
}

function save(app: App, cookie: string, payload: unknown, origin = ORIGIN) {
  return app.inject({
    method: 'PUT',
    url: '/api/v1/account/interface-language',
    headers: { cookie, origin, 'content-type': 'application/json' },
    payload: JSON.stringify(payload),
  });
}

describe('B845: язык интерфейса аккаунта', () => {
  it('без флага поля в ответе нет и маршрут закрыт', async () => {
    const app = await appWith({});
    const { cookie } = await login(app, 'candidate.test', PASSWORD);
    expect(await me(app, cookie)).not.toHaveProperty('interfaceLanguage');
    expect((await save(app, cookie, { language: 'en' })).statusCode).toBe(404);
  });

  it('без нового кабинета английский не включается', async () => {
    const app = await appWith({ english: ['*'], cabinet: [] });
    const { cookie } = await login(app, 'candidate.test', PASSWORD);
    expect(await me(app, cookie)).not.toHaveProperty('interfaceLanguage');
  });

  it('прежний аккаунт остаётся русским, пока человек не выберет; выбор переживает новый вход', async () => {
    const app = await appWith({ english: ['candidate.test'] });
    const { cookie } = await login(app, 'candidate.test', PASSWORD);
    expect((await me(app, cookie)).interfaceLanguage).toBe('ru');
    const saved = await save(app, cookie, { language: 'en' });
    expect(saved.statusCode).toBe(200);
    expect(saved.json().data).toEqual({ language: 'en' });
    const again = await login(app, 'candidate.test', PASSWORD);
    expect((await me(app, again.cookie)).interfaceLanguage).toBe('en');
  });

  it('названному по имени открыты все языки кабинета, и ответ входа их перечисляет', async () => {
    const app = await appWith({ english: ['candidate.test'] });
    const { cookie } = await login(app, 'candidate.test', PASSWORD);
    expect((await me(app, cookie)).interfaceLanguages).toContain('de');
    expect((await save(app, cookie, { language: 'de' })).statusCode).toBe(200);
    expect((await me(app, cookie)).interfaceLanguage).toBe('de');
  });

  it('отклоняет незнакомый язык, чужой источник и гостя', async () => {
    const app = await appWith({ english: ['*'] });
    const { cookie } = await login(app, 'candidate.test', PASSWORD);
    expect((await save(app, cookie, { language: 'kk' })).statusCode).toBe(400);
    // B874: кабинет на этом языке ещё не выпущен.
    expect((await save(app, cookie, { language: 'de' })).statusCode).toBe(400);
    expect((await save(app, cookie, { language: 'en' }, 'https://evil.example')).statusCode).toBe(
      403,
    );
    expect((await save(app, '', { language: 'en' })).statusCode).toBe(401);
    expect((await me(app, cookie)).interfaceLanguage).toBe('ru');
  });

  it.each([
    ['en-US,en;q=0.9', undefined, undefined, 'en'],
    ['ru-RU,ru;q=0.9', undefined, undefined, 'ru'],
    ['en-US', 'oq_lang=ru', undefined, 'ru'],
    [undefined, undefined, undefined, 'ru'],
    [undefined, undefined, 'kk-KZ,ru-KZ,en-KZ', 'ru'],
    [undefined, undefined, 'de-DE,en-DE,ru-DE', 'en'],
    // B874: сайт открыт на шести языках, кабинет выпущен на русском и английском.
    ['de-DE,de;q=0.9', 'oq_lang=de', undefined, 'en'],
    ['es-ES', 'oq_lang=es', undefined, 'en'],
    ['pt-BR', 'oq_lang=pt-BR', undefined, 'en'],
    ['fr-FR', 'oq_lang=fr', undefined, 'en'],
    ['ru-RU', 'oq_lang=fr', undefined, 'en'],
    ['de-DE', undefined, undefined, 'en'],
    [undefined, undefined, 'it-IT,en-IT,ru-IT', 'en'],
  ])(
    'новый аккаунт: браузер %s, выбор гостя %s, .app %s → %s',
    async (accept, cookie, system, expected) => {
      const app = await appWith({ english: ['*'] });
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register',
        headers: {
          origin: ORIGIN,
          ...(accept ? { 'accept-language': accept } : {}),
          ...(cookie ? { cookie } : {}),
          ...(system ? { 'x-openqareer-languages': system } : {}),
        },
        payload: {
          email: 'new.person@example.com',
          password: 'new-person-password-1',
          displayName: 'Новый Человек',
          legalConsent: { versionId: LEGAL_PACK_VERSION_ID },
        },
      });
      expect(response.statusCode).toBe(201);
      expect(response.json().data.interfaceLanguage).toBe(expected);
      const session = response.cookies.map((item) => `${item.name}=${item.value}`).join('; ');
      expect((await me(app, session)).interfaceLanguage).toBe(expected);
    },
  );
});
