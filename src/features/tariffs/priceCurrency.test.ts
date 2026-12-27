// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { renewNote, tierPrice, TARIFF_GRID } from '../b640/account/tariffGrid';
import { planPrice, receiptLine } from '../b640/account/billingModel';
import { createTranslator, setTranslatorSource } from '../../../shared/i18n/t';
import { foreignPrice, getDisplayCurrency, setDisplayCurrency } from './priceCurrency';
import { TARIFF_LEVELS } from './tariffsData';

// B881: кабинет показывает одну цену — в валюте, которую назвал сервер.
const summary = {
  currentPlan: 'basic' as const,
  priceCurrency: 'USD' as const,
  subscription: {
    status: 'active' as const,
    currentPeriodEndsAt: '2027-01-17T10:00:00.000Z',
    nextChargeAt: '2027-01-17T10:00:00.000Z',
    autoRenew: true,
  },
  plans: [
    {
      id: 'basic' as const,
      name: 'Standard',
      amountKopecks: 99_000,
      currency: 'RUB' as const,
      priceCurrency: 'USD' as const,
      priceMinor: 1_900,
      interval: 'month' as const,
    },
  ],
};

afterEach(() => setDisplayCurrency('RUB'));

describe('B881: цена в кабинете', () => {
  it('тарифы, подписка и история — в долларах, без рублей рядом', () => {
    expect(TARIFF_GRID.map((tier) => tierPrice(tier, 'USD'))).toEqual(['$0', '$19', '$39', '$79']);
    expect(renewNote(summary)).toContain('$19.');
    expect(planPrice(summary, 'basic')).toBe('$19');
    expect(planPrice(summary, 'free')).toBe('$0');
    const line = receiptLine({
      planId: 'basic',
      amountKopecks: 158_384,
      priceCurrency: 'USD',
      priceMinor: 1_900,
      paidAt: '2026-12-17T10:00:00.000Z',
    });
    expect(line.value).toContain('$19');
    expect(line.value).not.toContain('₽');
  });

  it('рубли и ответ без валюты показываются как раньше', () => {
    expect(foreignPrice({ amountKopecks: 99_000 })).toBeNull();
    expect(
      foreignPrice({ amountKopecks: 99_000, priceCurrency: 'RUB', priceMinor: 99_000 }),
    ).toBeNull();
    expect(tierPrice(TARIFF_GRID[1]!, 'RUB')).toMatch(/990\s₽/u);
  });

  it('таблица тарифов старого кабинета следует за валютой', () => {
    expect(TARIFF_LEVELS.map((level) => level.price)).toEqual([
      '0 ₽',
      '990 ₽',
      '2 400 ₽',
      '5 900 ₽',
    ]);
    setDisplayCurrency('USD');
    expect(TARIFF_LEVELS.map((level) => level.price)).toEqual(['$0', '$19', '$39', '$79']);
  });
});

describe('B971: пока сервер не назвал валюту, кабинет берёт её из языка интерфейса', () => {
  afterEach(() => {
    delete document.documentElement.dataset.priceCurrency;
    setTranslatorSource(null);
  });

  it('не русский язык — доллары, русский — рубли, ответ сервера главнее', () => {
    delete document.documentElement.dataset.priceCurrency;
    expect(getDisplayCurrency()).toBe('RUB');
    const english = createTranslator('en');
    setTranslatorSource(() => english);
    expect(getDisplayCurrency()).toBe('USD');
    setDisplayCurrency('RUB');
    expect(getDisplayCurrency()).toBe('RUB');
  });
});
