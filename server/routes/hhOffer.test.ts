import { describe, expect, it } from 'vitest';
import { createApp, login } from '../auth/authRoutesTestSupport';

const PASSWORD = 'candidate-password-for-tests';
const ORIGIN = 'http://localhost:3000';

async function candidateApp() {
  const app = await createApp(
    undefined,
    undefined,
    undefined,
    {},
    {
      cabinetB640Usernames: ['*'],
      englishUsernames: ['*'],
    },
  );
  const { cookie } = await login(app, 'candidate.test', PASSWORD);
  const headers = { cookie, origin: ORIGIN };
  const speak = (language: string) =>
    app.inject({
      method: 'PUT',
      url: '/api/v1/account/interface-language',
      headers,
      payload: { language },
    });
  const searchIn = (regions: readonly string[]) =>
    app.inject({
      method: 'POST',
      url: '/api/v1/candidate/campaign',
      headers,
      payload: { roles: ['Procurement Manager'], regions, remoteOnly: false },
    });
  const hh = async () => {
    const response = await app.inject({ url: '/api/v1/candidate/connections', headers });
    return (response.json().data as { platform: string; offered?: boolean }[]).find(
      (view) => view.platform === 'hh',
    );
  };
  return { speak, searchIn, hh };
}

describe('B845: hh.ru для тех, кто ищет вне России и СНГ', () => {
  it('не предлагается при нерусском языке и поиске только за пределами России и СНГ', async () => {
    const { speak, searchIn, hh } = await candidateApp();
    expect((await speak('en')).statusCode).toBe(200);
    expect((await searchIn(['eu', 'us'])).statusCode).toBe(200);

    expect((await hh())?.offered).toBe(false);
  });

  it.each([['ru'], ['eu', 'cis']])('остаётся, когда в поиске есть %s', async (...regions) => {
    const { speak, searchIn, hh } = await candidateApp();
    await speak('en');
    await searchIn(regions);

    expect(await hh()).not.toHaveProperty('offered');
  });

  it('при русском интерфейсе остаётся даже с поиском за рубежом', async () => {
    const { searchIn, hh } = await candidateApp();
    await searchIn(['eu']);

    expect(await hh()).not.toHaveProperty('offered');
  });

  it('не предлагается и пока страны поиска не названы: России и СНГ среди них нет', async () => {
    const { speak, hh } = await candidateApp();
    await speak('en');

    expect((await hh())?.offered).toBe(false);
  });
});
