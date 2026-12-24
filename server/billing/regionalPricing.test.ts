import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { AuthService } from '../auth/authService';
import { ensureUserRegionSchema } from '../auth/userRegion/userRegionStore';
import { writeCurrencyRates } from '../currency/cbrRates';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { RegionalPricing } from './regionalPricing';
import { SqliteBillingRepository } from './sqliteBillingRepository';

const NOW = '2026-12-17T10:00:00.000Z';
const daysLater = (days: number) => new Date(Date.parse(NOW) + days * 86_400_000).toISOString();

const cleanups: Array<() => void> = [];
afterEach(() =>
  cleanups
    .splice(0)
    .reverse()
    .forEach((cleanup) => cleanup()),
);

function setup(options: { enabled?: boolean; country?: (ip: string) => string | null } = {}) {
  const directory = mkdtempSync(join(tmpdir(), 'oq-regional-'));
  const databasePath = join(directory, 'billing.db');
  const candidates = new SqliteCandidateStore({ databasePath, encryptionKey: Buffer.alloc(32, 8) });
  const auth = new AuthService({ databasePath });
  const repository = new SqliteBillingRepository({ databasePath });
  const database = new DatabaseSync(databasePath);
  const pricing = new RegionalPricing({
    databasePath,
    enabled: options.enabled ?? true,
    ipCountryOf: options.country ?? (() => null),
  });
  cleanups.push(
    () => rmSync(directory, { recursive: true, force: true }),
    () => candidates.close(),
    () => auth.close(),
    () => repository.close(),
    () => database.close(),
    () => pricing.close(),
  );
  const candidate = candidates.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
  database
    .prepare(
      `INSERT INTO users (id, username, role, password_salt, password_hash, candidate_id, is_test, created_at, updated_at)
       VALUES ('u1', 'u1', 'candidate', 's', 'h', ?, 0, 'now', 'now')`,
    )
    .run(candidate.id);
  const rate = (usd: number, at = NOW, date = at.slice(0, 10)) =>
    writeCurrencyRates(database, { date, rubPerUnit: { USD: usd } }, new Date(at));
  const region = (value: 'ru' | 'eu', fired: readonly string[] = []) => {
    ensureUserRegionSchema(database);
    database
      .prepare(
        `INSERT OR REPLACE INTO user_region_assessments
           (candidate_id, region, probability_ru, rule_version, evaluated_at, region_since, fired, contested)
         VALUES (?, ?, 50, 1, ?, ?, ?, 0)`,
      )
      .run(candidate.id, value, NOW, NOW, JSON.stringify(fired));
  };
  const account = { userId: 'u1', candidateId: candidate.id };
  return { pricing, repository, database, rate, region, account };
}

describe('B881: рублёвая сумма долларовой цены', () => {
  it('счёт в рублях по курсу ЦБ, долларовая цена и курс сохраняются', () => {
    const { pricing, rate } = setup();
    rate(83.36);
    expect(pricing.quote('basic', 'USD', NOW)).toEqual({
      currency: 'USD',
      priceMinor: 1_900,
      amountKopecks: 158_384,
      fxRate: 83.36,
      fxRateDate: '2026-12-17',
    });
  });

  it('рублёвая цена не зависит от курса', () => {
    const { pricing } = setup();
    expect(pricing.quote('pro', 'RUB', NOW)).toEqual({
      currency: 'RUB',
      priceMinor: 240_000,
      amountKopecks: 240_000,
      fxRate: null,
      fxRateDate: null,
    });
  });

  it('курса нет или он старый — цены нет', () => {
    const { pricing, rate } = setup();
    expect(pricing.quote('basic', 'USD', NOW)).toBeNull();
    rate(83.36, NOW);
    expect(pricing.quote('basic', 'USD', daysLater(4))).toBeNull();
    // Курс забрали сегодня, но сама дата ЦБ старше 16 дней.
    rate(83.36, NOW, '2026-11-25');
    expect(pricing.quote('basic', 'USD', NOW)).toBeNull();
  });

  it('новогодние каникулы: дата курса 12 дней назад, а забран он сегодня', () => {
    const { pricing, rate } = setup();
    rate(83.36, NOW, '2026-12-05');
    expect(pricing.quote('basic', 'USD', NOW)?.amountKopecks).toBe(158_384);
  });

  it('скачок больше 20 % за день: счёта нет, сообщение владельцу одно', () => {
    const { pricing, rate } = setup();
    rate(83.36);
    pricing.quote('basic', 'USD', NOW);
    rate(50, daysLater(1));
    expect(pricing.quote('basic', 'USD', daysLater(1))).toBeNull();
    expect(pricing.quote('basic', 'USD', daysLater(1))).toBeNull();
    const [alert] = pricing.pendingAlerts(daysLater(1));
    expect(alert?.text).toContain('курс доллара');
    alert?.sent();
    expect(pricing.pendingAlerts(daysLater(1))).toEqual([]);
    // Курс вернулся — снова продаём.
    rate(84, daysLater(2));
    expect(pricing.quote('basic', 'USD', daysLater(2))).not.toBeNull();
  });

  it('после скачка ждать бесполезно: через несколько дней тот же курс не проходит', () => {
    const { pricing, rate } = setup();
    rate(83.36);
    pricing.quote('basic', 'USD', NOW);
    for (const day of [1, 2, 5]) {
      rate(110, daysLater(day));
      expect(pricing.quote('basic', 'USD', daysLater(day))).toBeNull();
    }
  });

  it('невозможный курс не принимается, даже если он первый', () => {
    const { pricing, rate } = setup();
    for (const wrong of [8.3, 8336]) {
      rate(wrong);
      expect(pricing.quote('basic', 'USD', NOW)).toBeNull();
    }
  });

  it('курс перестал обновляться — владельцу одно сообщение, после обновления снова можно', () => {
    const { pricing, rate } = setup();
    rate(83.36);
    pricing.quote('basic', 'USD', NOW);
    const [alert] = pricing.pendingAlerts(daysLater(4));
    expect(alert?.text).toContain('не обновляется');
    alert?.sent();
    expect(pricing.pendingAlerts(daysLater(5))).toEqual([]);
    rate(84, daysLater(6));
    expect(pricing.pendingAlerts(daysLater(6))).toEqual([]);
    expect(pricing.pendingAlerts(daysLater(11))).toHaveLength(1);
  });

  it('доллар в рублях ниже российской цены: одно сообщение, пока не вернётся', () => {
    const { pricing, rate } = setup();
    rate(70); // $79 × 70 = 5 530 ₽ < 5 900 ₽
    const [alert] = pricing.pendingAlerts(NOW);
    expect(alert?.text).toContain('ниже российской');
    alert?.sent();
    expect(pricing.pendingAlerts(NOW)).toEqual([]);
    rate(80, daysLater(1));
    expect(pricing.pendingAlerts(daysLater(1))).toEqual([]);
    rate(70, daysLater(2));
    expect(pricing.pendingAlerts(daysLater(2))).toHaveLength(1);
  });
});

describe('B881: в какой валюте цена у аккаунта', () => {
  const usa = () => 'US';

  it('пока показ выключен, всегда рубли', () => {
    const { pricing, region, account } = setup({ enabled: false, country: usa });
    region('eu');
    expect(pricing.currencyFor(account, '8.8.8.8', NOW)).toBe('RUB');
  });

  it('регион аккаунта: вне России — доллары', () => {
    const { pricing, region, account } = setup();
    region('eu');
    expect(pricing.currencyFor(account, null, NOW)).toBe('USD');
  });

  it('региона нет — по IP, и поездка валюту не меняет', () => {
    let country = 'US';
    const { pricing, account } = setup({ country: () => country });
    expect(pricing.currencyFor(account, '1.1.1.1', NOW)).toBe('USD');
    country = 'RU';
    expect(pricing.currencyFor(account, '2.2.2.2', NOW)).toBe('USD');
  });

  it('определившийся позже регион главнее запомненного по IP', () => {
    const { pricing, region, account } = setup({ country: usa });
    expect(pricing.currencyFor(account, '1.1.1.1', NOW)).toBe('USD');
    region('ru');
    expect(pricing.currencyFor(account, '1.1.1.1', NOW)).toBe('RUB');
  });

  it('админ под чужим входом не закрепляет человеку свою валюту', () => {
    let country = 'US';
    const { pricing, account } = setup({ country: () => country });
    expect(pricing.currencyFor({ ...account, readOnly: true }, '1.1.1.1', NOW)).toBe('USD');
    country = 'RU';
    expect(pricing.currencyFor(account, '2.2.2.2', NOW)).toBe('RUB');
  });

  it('ничего не известно — рубли и ничего не запоминаем', () => {
    let country: string | null = null;
    const { pricing, account } = setup({ country: () => country });
    expect(pricing.currencyFor(account, '1.1.1.1', NOW)).toBe('RUB');
    country = 'US';
    expect(pricing.currencyFor(account, '1.1.1.1', NOW)).toBe('USD');
  });

  it('оплаченный срок держит валюту счёта, даже если регион другой', () => {
    const { pricing, repository, region, account } = setup();
    const reserved = repository.reserveCheckout({
      userId: 'u1',
      planId: 'basic',
      amountKopecks: 158_384,
      price: { currency: 'USD', priceMinor: 1_900, fxRate: 83.36, fxRateDate: '2026-12-17' },
      idempotencyKey: 'usd-key-1',
      autoRenewOptIn: false,
      testMode: true,
      now: NOW,
    });
    if (reserved.kind !== 'created') throw new Error(reserved.kind);
    repository.applySuccessfulInvoice({
      invoiceId: reserved.invoice.invoiceId,
      paymentMethod: null,
      paidAt: NOW,
    });
    region('ru');
    expect(pricing.currencyFor(account, null, NOW)).toBe('USD');
    expect(pricing.currencyFor(account, null, daysLater(60))).toBe('RUB');
  });
});

describe('B881: зарубежный гость, чей браузер шлёт язык без страны', () => {
  it.each([
    ['DE', 'de', 'USD'],
    ['DE', 'en', 'USD'],
    ['DE', 'de-DE,de;q=0.9', 'USD'],
    ['DE', null, 'USD'],
    ['DE', 'ru', 'RUB'],
    ['DE', 'ru-RU', 'RUB'],
    ['DE', 'en-RU', 'RUB'],
    ['RU', 'en', 'RUB'],
    ['RU', 'en-US', 'RUB'],
    ['RU', null, 'RUB'],
    [null, 'de', null],
  ])('адрес %s, язык %s: %s', (country, language, currency) => {
    const { pricing } = setup({ country: () => country });
    expect(pricing.guestCurrency('8.8.8.8', language)).toBe(currency);
  });

  const abroad = ['language:non-ru', 'ip:non-ru'];

  it('после регистрации остаётся в долларах и без cookie, и в поездке в Россию', () => {
    const { pricing, region, account } = setup();
    region('ru', abroad);
    expect(pricing.currencyFor(account, null, NOW, 'USD', 'de')).toBe('USD');
    expect(pricing.currencyFor(account, null, NOW)).toBe('USD');
    region('ru', ['language:non-ru', 'ip:ru']);
    expect(pricing.currencyFor(account, null, NOW)).toBe('USD');
  });

  it.each(['language:ru', 'locale:ru', 'email:ru-domain', 'profile:ru', 'currency:ru'])(
    'признак России %s возвращает рубли',
    (sign) => {
      const { pricing, region, account } = setup();
      region('ru', [...abroad.filter((key) => sign !== 'language:ru' || key !== 'language:non-ru'), sign]);
      expect(pricing.currencyFor(account, null, NOW, 'USD', 'de')).toBe('RUB');
    },
  );

  it('россиянин с английским браузером за границей остаётся в рублях', () => {
    const { pricing, region, account } = setup({ country: () => 'TR' });
    region('ru', abroad);
    expect(pricing.currencyFor(account, '1.1.1.1', NOW, 'RUB', 'en')).toBe('RUB');
    expect(pricing.currencyFor(account, '1.1.1.1', NOW, null, 'en')).toBe('RUB');
  });

  it('признак России закрепляет рубли, даже если следующая оценка его не видит', () => {
    const { pricing, region, account } = setup();
    region('ru', [...abroad, 'email:ru-domain']);
    expect(pricing.currencyFor(account, null, NOW, 'USD', 'de')).toBe('RUB');
    region('ru', abroad);
    expect(pricing.currencyFor(account, null, NOW, 'USD', 'de')).toBe('RUB');
  });

  it('закреплённые доллары сменяются рублями один раз и обратно не возвращаются', () => {
    const { pricing, region, account } = setup();
    const seen = [abroad, ['language:ru', 'ip:non-ru'], abroad].map((fired) => {
      region('ru', fired);
      return pricing.currencyFor(account, null, NOW, 'USD', 'de');
    });
    expect(seen).toEqual(['USD', 'RUB', 'RUB']);
  });

  it('увидевший рубли в кабинете не получает доллары после захода гостем', () => {
    const { pricing, region, account } = setup();
    region('ru', abroad);
    expect(pricing.currencyFor(account, null, NOW)).toBe('RUB');
    expect(pricing.currencyFor(account, null, NOW, 'USD', 'de')).toBe('RUB');
  });

  it('с российского адреса долларовая cookie из поездки в кабинет не переносится', () => {
    const { pricing, region, account } = setup();
    region('ru', ['language:non-ru', 'ip:ru']);
    expect(pricing.currencyFor(account, null, NOW, 'USD', 'en')).toBe('RUB');
  });

  it('cookie администратора под чужим входом валюту человека не меняет', () => {
    const { pricing, region, account } = setup();
    region('ru', abroad);
    expect(pricing.currencyFor({ ...account, readOnly: true }, null, NOW, 'USD', 'de')).toBe('RUB');
    expect(pricing.currencyFor(account, null, NOW)).toBe('RUB');
  });
});
