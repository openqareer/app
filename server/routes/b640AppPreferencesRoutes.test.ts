import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_DECISION_PROFILE } from '../../shared/workPreferences';
import { SqliteAppPreferencesStore } from '../candidate/sqliteAppPreferencesStore';
import { exportAccount } from '../data/accountExport';
import { createB640Harness } from '../testHelpers/b640VacancyHarness';

const URL = '/api/v1/candidate/b640/app-preferences';
type User = 'flagged.test' | 'other.test' | 'plain.test';
const closers: Array<() => Promise<void>> = [];
afterEach(async () => {
  for (const close of closers.splice(0)) await close();
});

async function setup() {
  const harness = await createB640Harness({ pool: () => [] });
  closers.push(harness.close);
  const put = (payload: unknown, user?: User) =>
    harness.app.inject({
      method: 'PUT',
      url: URL,
      payload: payload as object,
      headers: user ? { authorization: `Bearer ${harness.tokens[user]}` } : {},
    });
  return { ...harness, put };
}

describe('B593: настройки приложения кабинета', () => {
  it('answers 404 without a session or the flag', async () => {
    const { get, put } = await setup();
    expect((await get(URL)).statusCode).toBe(404);
    expect((await get(URL, 'plain.test')).statusCode).toBe(404);
    expect((await put({ theme: 'dark' }, 'plain.test')).statusCode).toBe(404);
  });

  it('is empty until chosen', async () => {
    const { get } = await setup();
    expect((await get(URL, 'flagged.test')).json().data).toEqual({ theme: null, moneyCurrency: null, linkedinImportProfile: true });
  });

  it('saves theme and money currency separately, scoped to the session candidate', async () => {
    const { get, put } = await setup();
    expect((await put({ theme: 'dark' }, 'flagged.test')).json().data).toEqual({ theme: 'dark', moneyCurrency: null, linkedinImportProfile: true });
    expect((await put({ moneyCurrency: 'USD' }, 'flagged.test')).json().data).toEqual({ theme: 'dark', moneyCurrency: 'USD', linkedinImportProfile: true });
    expect((await get(URL, 'flagged.test')).json().data).toEqual({ theme: 'dark', moneyCurrency: 'USD', linkedinImportProfile: true });
    expect((await get(URL, 'other.test')).json().data).toEqual({ theme: null, moneyCurrency: null, linkedinImportProfile: true });
  });

  it('erasing the candidate removes the row', async () => {
    const { put, candidates, candidateIds, databasePath } = await setup();
    await put({ moneyCurrency: 'EUR' }, 'flagged.test');
    expect(candidates.deleteCandidate(candidateIds['flagged.test'])).toBe(true);
    const db = new DatabaseSync(databasePath);
    const left = db.prepare('SELECT COUNT(*) AS n FROM candidate_app_preferences').get() as { n: number };
    db.close();
    expect(left.n).toBe(0);
  });

  describe('B880: валюта по умолчанию', () => {
    async function withDefault(currency: 'USD' | 'EUR') {
      const env = await setup();
      const id = env.candidateIds['flagged.test'];
      const store = new SqliteAppPreferencesStore({ databasePath: env.databasePath });
      store.setDefaultMoneyCurrency(id, currency, new Date().toISOString());
      store.close();
      const conditions = (salaryCurrency: string, salaryFloor?: number) =>
        env.candidates.decisionProfileRepo.put(
          id,
          { ...DEFAULT_DECISION_PROFILE, salaryCurrency, ...(salaryFloor ? { salaryFloor } : {}) },
          new Date().toISOString(),
        );
      const shown = async () => (await env.get(URL, 'flagged.test')).json().data.moneyCurrency;
      return { ...env, id, conditions, shown };
    }

    it('показывает валюту страны, а названную в условиях поиска — раньше неё', async () => {
      const { conditions, shown } = await withDefault('USD');
      expect(await shown()).toBe('USD');
      conditions('RUB');
      expect(await shown()).toBe('USD');
      conditions('RUB', 250_000);
      expect(await shown()).toBe('RUB');
    });

    it('выбор человека главнее и не перезаписывает значение по стране', async () => {
      const { put, conditions, shown, id, databasePath } = await withDefault('USD');
      conditions('EUR', 4_000);
      expect((await put({ moneyCurrency: 'RUB' }, 'flagged.test')).json().data.moneyCurrency).toBe('RUB');
      expect(await shown()).toBe('RUB');
      const db = new DatabaseSync(databasePath);
      const row = db
        .prepare('SELECT money_currency AS chosen, default_money_currency AS byCountry FROM candidate_app_preferences WHERE candidate_id = ?')
        .get(id);
      db.close();
      expect({ ...row }).toEqual({ chosen: 'RUB', byCountry: 'USD' });
    });

    it('сохранение темы отвечает той же валютой, что и чтение', async () => {
      const { put } = await withDefault('EUR');
      expect((await put({ theme: 'dark' }, 'flagged.test')).json().data.moneyCurrency).toBe('EUR');
    });

    it('старый аккаунт без значения отвечает как раньше, даже с валютой в условиях', async () => {
      const { get, candidates, candidateIds } = await setup();
      candidates.decisionProfileRepo.put(
        candidateIds['flagged.test'],
        { ...DEFAULT_DECISION_PROFILE, salaryCurrency: 'EUR', salaryFloor: 4_000 },
        new Date().toISOString(),
      );
      expect((await get(URL, 'flagged.test')).json().data.moneyCurrency).toBeNull();
    });

    it('значение по стране пишется один раз', async () => {
      const { id, databasePath, shown } = await withDefault('USD');
      const store = new SqliteAppPreferencesStore({ databasePath });
      store.setDefaultMoneyCurrency(id, 'EUR', new Date().toISOString());
      store.close();
      expect(await shown()).toBe('USD');
    });

    it('попадает в выгрузку и уходит вместе с аккаунтом', async () => {
      const { id, candidates, databasePath } = await withDefault('USD');
      const db = new DatabaseSync(databasePath);
      const exported = exportAccount(
        { store: candidates, database: db, encryptionKey: Buffer.alloc(32, 8) },
        id,
        null,
      );
      expect(exported.appPreferences).toMatchObject({ defaultMoneyCurrency: 'USD' });
      candidates.deleteCandidate(id);
      const left = db.prepare('SELECT COUNT(*) AS n FROM candidate_app_preferences').get() as { n: number };
      db.close();
      expect(left.n).toBe(0);
    });
  });

  it('refuses unknown values and fields', async () => {
    const { put } = await setup();
    expect((await put({ moneyCurrency: 'AED' }, 'flagged.test')).json().data.moneyCurrency).toBe('AED');
    for (const body of [{ theme: 'neon' }, { moneyCurrency: 'GBP' }, { theme: 'dark', candidateId: 'x' }, {}]) {
      expect((await put(body, 'flagged.test')).statusCode).toBe(400);
    }
  });
});
