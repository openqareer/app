import { describe, expect, it } from 'vitest';
import { BILLING_PLANS } from '../server/billing/billingPlans';
import { TARIFF_GRID, tierPrice } from '../src/features/b640/account/tariffGrid';
import { TARIFF_LEVELS } from '../src/features/tariffs/tariffsData';
import { formatTariffPrice, TARIFF_PRICES } from './tariffPrices';

const PAID = [
  ['basic', 'go'],
  ['pro', 'pro'],
  ['max', 'max'],
] as const;

describe('B881: цены тарифов по валютам', () => {
  it('держит утверждённые цены в копейках и центах', () => {
    expect(TARIFF_PRICES).toEqual({
      basic: { RUB: 99_000, USD: 1_900 },
      pro: { RUB: 240_000, USD: 3_900 },
      max: { RUB: 590_000, USD: 7_900 },
    });
  });

  it('пишет цену со знаком своей валюты', () => {
    expect(formatTariffPrice(240_000, 'RUB')).toBe('2 400 ₽');
    expect(formatTariffPrice(0, 'RUB')).toBe('0 ₽');
    expect(formatTariffPrice(7_900, 'USD')).toBe('$79');
  });

  it.each(PAID)('тариф %s: счёт, кабинет и сайт берут одну рублёвую цену', (planId, levelId) => {
    const rub = TARIFF_PRICES[planId].RUB;
    expect(BILLING_PLANS[planId].amountKopecks).toBe(rub);
    const tier = TARIFF_GRID.find((item) => item.id === planId);
    expect(tier && tierPrice(tier)).toBe(`${new Intl.NumberFormat('ru-RU').format(rub / 100)} ₽`);
    const level = TARIFF_LEVELS.find((item) => item.id === levelId);
    expect(level?.price).toBe(formatTariffPrice(rub, 'RUB'));
  });
});
