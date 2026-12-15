import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { createUserRegionService } from './userRegionService';
import { ensureUserRegionSchema, SqliteUserRegionStore } from './userRegionStore';
import { writeCityTable } from '../../vacancies/vacancyCountry/bundledCities';
import { createCities } from '../../vacancies/vacancyCountry/cityCountry';
import { sqliteCities } from '../../vacancies/vacancyCountry/sqliteCities';
import { signalsFromRequest, profileCountryOf, emailDomainOf } from './userRegionSignals';

function setup() {
  const database = new DatabaseSync(':memory:');
  database.exec('PRAGMA foreign_keys = ON; CREATE TABLE candidates (id TEXT PRIMARY KEY);');
  database.prepare('INSERT INTO candidates (id) VALUES (?)').run('c1');
  ensureUserRegionSchema(database);
  return { database, store: new SqliteUserRegionStore(database) };
}

const T0 = '2026-12-15T10:00:00.000Z';
const plusHours = (h: number) => new Date(Date.parse(T0) + h * 3_600_000).toISOString();

describe('signalsFromRequest', () => {
  it('берёт язык и локаль из Accept-Language, страну по IP из резолвера, домен из почты', () => {
    const signals = signalsFromRequest({
      acceptLanguage: 'de-DE,de;q=0.9,en;q=0.5',
      ip: '203.0.113.7',
      email: 'Ivan@Web.DE',
      ipCountryOf: (ip) => (ip === '203.0.113.7' ? 'DE' : null),
    });
    expect(signals).toMatchObject({ language: 'de', locale: 'de-DE', ipCountry: 'DE', emailDomain: 'web.de' });
  });

  it('без базы стран по IP признак отсутствует', () => {
    expect(signalsFromRequest({ ip: '203.0.113.7' }).ipCountry).toBeNull();
  });

  it('ломаные заголовки и почта не бросают', () => {
    expect(() => signalsFromRequest({ acceptLanguage: ';;;', email: 'нет-собаки' })).not.toThrow();
    expect(emailDomainOf('нет-собаки')).toBeNull();
  });
});

describe('profileCountryOf', () => {
  it('находит страну по городу из профиля', () => {
    const database = new DatabaseSync(':memory:');
    writeCityTable(database); // как у обслуживания: словарь городов лежит в таблице базы
    const cities = createCities(sqliteCities(database));
    expect(profileCountryOf('Berlin, Germany', cities)).toBe('DE');
    expect(profileCountryOf('Москва', cities)).toBe('RU');
    expect(profileCountryOf('Москва')).toBeNull(); // без таблицы городов — только названия стран
    expect(profileCountryOf('Berlin, Germany')).toBe('DE');
    expect(profileCountryOf('')).toBeNull();
    expect(profileCountryOf(null)).toBeNull();
  });
});

describe('userRegionService', () => {
  it('сохраняет регион, версию правила и причины без сырых значений', async () => {
    const { database, store } = setup();
    const service = createUserRegionService({ store });
    await service.evaluate('c1', { language: 'de', ipCountry: 'DE', profileCountry: 'DE' }, T0);
    const row = database.prepare('SELECT * FROM user_region_assessments').get() as Record<string, unknown>;
    expect(row.region).toBe('eu');
    expect(row.rule_version).toBe('r1');
    expect(row.evaluated_at).toBe(T0);
    const stored = JSON.stringify(row);
    expect(stored).not.toMatch(/"DE"|198|203\.0/);
    expect(JSON.parse(String(row.fired))).toContain('profile:non-ru');
  });

  it('не пересчитывает чаще раза в сутки, но по требованию (force) считает', async () => {
    const { store } = setup();
    const service = createUserRegionService({ store });
    await service.evaluate('c1', { language: 'ru', ipCountry: 'RU' }, T0);
    const skipped = await service.evaluate('c1', { profileCountry: 'DE' }, plusHours(3));
    expect(skipped.evaluated).toBe(false);
    const after = await service.evaluate('c1', { profileCountry: 'DE' }, plusHours(25));
    expect(after.evaluated).toBe(true);
    const forced = await service.evaluate('c1', { profileCountry: 'DE' }, plusHours(26), { force: true });
    expect(forced.evaluated).toBe(true);
  });

  it('смена региона применяется только после подтверждений', async () => {
    const { store } = setup();
    const service = createUserRegionService({ store });
    await service.evaluate('c1', { language: 'ru', ipCountry: 'RU' }, T0);
    const strong = { profileCountry: 'DE', ipCountry: 'DE', language: 'en' };
    await service.evaluate('c1', strong, plusHours(24));
    expect(store.read('c1')?.region).toBe('ru');
    await service.evaluate('c1', strong, plusHours(24 * 3));
    await service.evaluate('c1', strong, plusHours(24 * 8));
    expect(store.read('c1')?.region).toBe('eu');
  });

  it('ошибка хранилища не ломает вызывающего', async () => {
    const { database, store } = setup();
    database.exec('DROP TABLE user_region_assessments');
    const service = createUserRegionService({ store, onError: () => undefined });
    await expect(service.evaluate('c1', {}, T0)).resolves.toMatchObject({ evaluated: false });
  });

  it('удаляется вместе с кандидатом', () => {
    const { database, store } = setup();
    store.write('c1', {
      region: 'ru', probabilityRu: 80, ruleVersion: 'r1', fired: [], contested: false, evaluatedAt: T0,
      state: { region: 'ru', since: T0, pendingRegion: null, pendingSince: null, pendingCount: 0, pendingLastDay: null },
    });
    database.prepare('DELETE FROM candidates WHERE id = ?').run('c1');
    expect(store.read('c1')).toBeNull();
  });

  it('сводка: числа по регионам и спорным, без идентификаторов', () => {
    const { database, store } = setup();
    for (const id of ['c2', 'c3']) database.prepare('INSERT INTO candidates (id) VALUES (?)').run(id);
    const base = { probabilityRu: 90, ruleVersion: 'r1', fired: [], evaluatedAt: T0 };
    const state = (region: 'ru' | 'eu') => ({ region, since: T0, pendingRegion: null, pendingSince: null, pendingCount: 0, pendingLastDay: null });
    store.write('c1', { ...base, region: 'ru', contested: false, state: state('ru') });
    store.write('c2', { ...base, region: 'eu', probabilityRu: 5, contested: false, state: state('eu') });
    store.write('c3', { ...base, region: 'ru', probabilityRu: 30, contested: true, state: state('ru') });
    expect(store.summary()).toEqual({ ru: 2, eu: 1, contested: 1, total: 3 });
  });
});
