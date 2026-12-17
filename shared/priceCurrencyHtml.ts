/**
 * B881: публичные страницы собраны с рублёвыми ценами. Гостю не из России сервер подменяет
 * только суммы тарифов — вёрстка и тексты остаются теми же.
 */
import { formatTariffPrice, TARIFF_PRICES, type PriceCurrency } from './tariffPrices';

/** Бесплатный тариф тоже показывается в валюте человека. */
const PRICES = [{ RUB: 0, USD: 0 }, ...Object.values(TARIFF_PRICES)];

const escaped = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');

/** Перед суммой не должно быть цифры, даже через пробел: «240 000 ₽» и «1 990 ₽» — чужие. */
const shownAmount = (rub: number) =>
  new RegExp(
    `(?<!\\d)(?<!\\d[ \\u00a0\\u202f])${escaped(formatTariffPrice(rub, 'RUB'))}`,
    'gu',
  );

/** В разметке для поисковиков цена записана и строкой, и числом. */
const rubleOffer = (rub: number) =>
  new RegExp(`"price":("?)${rub / 100}\\1,"priceCurrency":"RUB"`, 'gu');

export function applyPriceCurrency(html: string, currency: PriceCurrency): string {
  if (currency === 'RUB') return html;
  return PRICES.reduce(
    (page, price) =>
      page
        .replace(shownAmount(price.RUB), () => formatTariffPrice(price[currency], currency))
        .replace(
          rubleOffer(price.RUB),
          (_, quote: string) =>
            `"price":${quote}${price[currency] / 100}${quote},"priceCurrency":"${currency}"`,
        ),
    html,
  ).replace('<html', `<html data-price-currency="${currency}"`);
}
