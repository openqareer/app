import { describe, expect, it } from 'vitest';
import {
  REGION_RULE_VERSION,
  decideRegionChange,
  scoreUserRegion,
  type RegionSignals,
} from './userRegionScale';

const none: RegionSignals = {};
const T0 = '2026-12-15T00:00:00.000Z';
const day = (n: number) => new Date(Date.parse(T0) + n * 86_400_000).toISOString();

describe('scoreUserRegion', () => {
  it('без признаков — ru, причин нет', () => {
    const result = scoreUserRegion(none);
    expect(result.region).toBe('ru');
    expect(result.fired).toEqual([]);
    expect(result.ruleVersion).toBe(REGION_RULE_VERSION);
    expect(result.contested).toBe(false);
  });

  it('русский язык, ip РФ и домен .ru дают ru с высокой вероятностью', () => {
    const result = scoreUserRegion({ language: 'ru', ipCountry: 'RU', emailDomain: 'mail.ru' });
    expect(result.region).toBe('ru');
    expect(result.probabilityRu).toBeGreaterThanOrEqual(95);
    expect(result.fired).toEqual(expect.arrayContaining(['language:ru', 'ip:ru', 'email:ru-domain']));
  });

  it('только слабые признаки не уводят в eu, даже все сразу', () => {
    const result = scoreUserRegion({
      language: 'en',
      locale: 'en-GB',
      ipCountry: 'DE',
      emailDomain: 'web.de',
    });
    expect(result.region).toBe('ru');
    expect(result.probabilityRu).toBeGreaterThan(15);
  });

  it('город профиля в ЕС плюс слабые признаки дают eu', () => {
    const result = scoreUserRegion({ language: 'en', ipCountry: 'DE', profileCountry: 'DE' });
    expect(result.region).toBe('eu');
    expect(result.fired).toContain('profile:non-ru');
  });

  it('город профиля в РФ перевешивает IP за границей', () => {
    const result = scoreUserRegion({ ipCountry: 'DE', language: 'en', profileCountry: 'RU' });
    expect(result.region).toBe('ru');
  });

  it('валюта выбранных вакансий учитывается от двух вакансий и перевеса', () => {
    expect(scoreUserRegion({ vacancyCurrencies: { EUR: 1 } }).fired).toEqual([]);
    expect(scoreUserRegion({ vacancyCurrencies: { EUR: 4, RUB: 1 } }).fired).toContain('currency:non-ru');
    expect(scoreUserRegion({ vacancyCurrencies: { EUR: 2, RUB: 2 } }).fired).toEqual([]);
    expect(scoreUserRegion({ vacancyCurrencies: { RUB: 3 } }).fired).toContain('currency:ru');
  });

  it('перечень причин не содержит сырых значений', () => {
    const result = scoreUserRegion({
      ipCountry: 'DE',
      emailDomain: 'secret-company.de',
      profileCountry: 'DE',
      locale: 'de-DE',
      language: 'de',
    });
    const text = JSON.stringify(result.fired);
    for (const raw of ['DE', 'secret-company', 'de-DE']) expect(text).not.toContain(raw);
  });

  it('спорная — вероятность между порогами', () => {
    const result = scoreUserRegion({ language: 'en', ipCountry: 'DE', emailDomain: 'web.de' });
    expect(result.contested).toBe(true);
  });
});

const eu = scoreUserRegion({ profileCountry: 'DE', ipCountry: 'DE', language: 'en' });
const ru = scoreUserRegion({ language: 'ru', ipCountry: 'RU' });

describe('первое определение по слабым признакам', () => {
  const weakEu = { language: 'de', locale: 'de-DE', ipCountry: 'DE', emailDomain: 'web.de' };

  it('IP и два слабых признака против РФ без признаков за дают eu сразу', () => {
    const score = scoreUserRegion(weakEu);
    expect(score.region).toBe('ru');
    expect(score.weakConsensusEu).toBe(true);
    expect(decideRegionChange(null, score, T0).region).toBe('eu');
  });

  it('без IP, при одном слабом признаке за РФ или при двух слабых вместе с IP — ru', () => {
    expect(scoreUserRegion({ language: 'de', locale: 'de-DE', emailDomain: 'web.de' }).weakConsensusEu).toBe(false);
    expect(scoreUserRegion({ ...weakEu, language: 'ru' }).weakConsensusEu).toBe(false);
    expect(scoreUserRegion({ ipCountry: 'DE', language: 'de' }).weakConsensusEu).toBe(false);
  });

  it('смена уже назначенного ru→eu по слабым признакам по-прежнему невозможна', () => {
    let state = decideRegionChange(null, scoreUserRegion({ language: 'ru', ipCountry: 'RU' }), T0);
    for (const d of [1, 4, 9, 20]) state = decideRegionChange(state, scoreUserRegion(weakEu), day(d));
    expect(state.region).toBe('ru');
  });
});

describe('decideRegionChange', () => {
  it('первое определение принимается сразу', () => {
    expect(decideRegionChange(null, eu, T0).region).toBe('eu');
    expect(decideRegionChange(null, ru, T0).region).toBe('ru');
  });

  it('смена ru→eu требует трёх подтверждений за семь дней', () => {
    let state = decideRegionChange(null, ru, T0);
    state = decideRegionChange(state, eu, day(1));
    expect(state.region).toBe('ru');
    state = decideRegionChange(state, eu, day(3));
    expect(state.region).toBe('ru');
    state = decideRegionChange(state, eu, day(8));
    expect(state.region).toBe('eu');
  });

  it('один расчёт в пользу ru сбрасывает накопленное ожидание', () => {
    let state = decideRegionChange(null, ru, T0);
    state = decideRegionChange(state, eu, day(1));
    state = decideRegionChange(state, ru, day(2));
    state = decideRegionChange(state, eu, day(9));
    expect(state.region).toBe('ru');
  });

  it('eu→ru быстрее: два подтверждения за трое суток', () => {
    let state = decideRegionChange(null, eu, T0);
    state = decideRegionChange(state, ru, day(1));
    expect(state.region).toBe('eu');
    state = decideRegionChange(state, ru, day(4));
    expect(state.region).toBe('ru');
  });

  it('повторные расчёты в один день не накапливают подтверждений', () => {
    let state = decideRegionChange(null, ru, T0);
    for (let i = 0; i < 5; i += 1) state = decideRegionChange(state, eu, day(1));
    expect(state.region).toBe('ru');
  });

  it('слабые признаки не запускают смену ru→eu', () => {
    const weak = scoreUserRegion({ language: 'en', ipCountry: 'DE', emailDomain: 'web.de' });
    let state = decideRegionChange(null, ru, T0);
    for (const d of [1, 4, 9, 20]) state = decideRegionChange(state, weak, day(d));
    expect(state.region).toBe('ru');
  });
});
