/**
 * B881: цены тарифов по валютам, в минорных единицах (копейки, центы). Это отдельные цены,
 * а не пересчёт по курсу. Новая валюта добавляется здесь: код в тип и строка в каждый тариф.
 */
export type PriceCurrency = 'RUB' | 'USD';

export type PaidTariffId = 'basic' | 'pro' | 'max';

export const TARIFF_PRICES: Readonly<
  Record<PaidTariffId, Readonly<Record<PriceCurrency, number>>>
> = {
  basic: { RUB: 99_000, USD: 1_900 },
  pro: { RUB: 240_000, USD: 3_900 },
  max: { RUB: 590_000, USD: 7_900 },
};

/** Час живого консультанта. `null` — цену в этой валюте владелец не назвал: не показываем. */
export const LIVE_CONSULTANT_RATE: Readonly<Record<PriceCurrency, number | null>> = {
  RUB: 500_000,
  USD: 6_900,
};

const GROUPS = /\B(?=(\d{3})+(?!\d))/gu;

/** «2 400 ₽», «$79». Пробел обычный, как в утверждённой вёрстке тарифов. */
export function formatTariffPrice(minor: number, currency: PriceCurrency): string {
  const [whole = '0', fraction] = String(minor / 100).split('.');
  if (currency === 'USD') {
    const grouped = whole.replace(GROUPS, ',');
    return `$${fraction ? `${grouped}.${fraction}` : grouped}`;
  }
  const grouped = whole.replace(GROUPS, ' ');
  return `${fraction ? `${grouped},${fraction}` : grouped} ₽`;
}

/** B971: валюту задаёт язык сайта или кабинета — не адрес, не браузер и не cookie. */
export function currencyForLanguage(language: string): PriceCurrency {
  return language === 'ru' ? 'RUB' : 'USD';
}
