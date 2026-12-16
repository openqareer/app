import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { LEGAL_PACK_VERSION_ID } from '../../shared/legalRegistry';
import { createApp, resources } from '../auth/authRoutesTestSupport';
import { installIpCountryResolver } from '../auth/userRegion/ipCountrySchedule';

const CLIENT_IP = '203.0.113.7';

afterEach(() => installIpCountryResolver(null));

async function register(headers: Record<string, string> = {}) {
  const app = await createApp();
  const response = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/register',
    headers: { origin: 'http://localhost:3000', ...headers },
    payload: {
      email: 'money@example.com',
      displayName: 'Мария Иванова',
      password: 'candidate-password-for-tests',
      legalConsent: { versionId: LEGAL_PACK_VERSION_ID },
    },
  });
  return { response, directory: resources.at(-1)!.directory };
}

function storedDefaults(directory: string): unknown[] {
  const database = new DatabaseSync(join(directory, 'app.db'));
  try {
    return database
      .prepare(
        'SELECT money_currency AS chosen, default_money_currency AS byCountry FROM candidate_app_preferences',
      )
      .all()
      .map((row) => ({ ...row }));
  } finally {
    database.close();
  }
}

describe('B880: регистрация запоминает валюту страны', () => {
  it('пишет только валюту по стране клиента, выбор остаётся пустым', async () => {
    installIpCountryResolver((ip) => (ip === CLIENT_IP ? 'US' : null));
    const { response, directory } = await register({ 'x-forwarded-for': CLIENT_IP });
    expect(response.statusCode).toBe(201);
    expect(storedDefaults(directory)).toEqual([{ chosen: null, byCountry: 'USD' }]);
  });

  it('адрес прокси не считается страной человека', async () => {
    installIpCountryResolver((ip) => (ip === '127.0.0.1' ? 'DE' : 'AE'));
    const { directory } = await register({ 'x-forwarded-for': CLIENT_IP });
    expect(storedDefaults(directory)).toEqual([{ chosen: null, byCountry: 'AED' }]);
  });

  it('неизвестная страна ничего не пишет', async () => {
    const { response, directory } = await register({ 'x-forwarded-for': CLIENT_IP });
    expect(response.statusCode).toBe(201);
    expect(storedDefaults(directory)).toEqual([]);
  });

  it('сбой базы IP не ломает регистрацию', async () => {
    installIpCountryResolver(() => {
      throw new Error('ip base broken');
    });
    const { response, directory } = await register({ 'x-forwarded-for': CLIENT_IP });
    expect(response.statusCode).toBe(201);
    expect(storedDefaults(directory)).toEqual([]);
  });
});
