import { isRussianInterface } from '../../../shared/i18n/dates';
import { interfaceLocale } from '../../../shared/i18n/t';
import { formatTariffPrice, type PriceCurrency } from '../../../shared/tariffPrices';
import type { ServerPrice } from '../tariffs/priceCurrency';

/** B845: сумма тарифа в записи языка кабинета: «2 400 ₽» и «₽2,400». Русский вид — как на сайте. */
export function priceLabel(minor: number, currency: PriceCurrency): string {
  if (isRussianInterface()) return formatTariffPrice(minor, currency);
  return new Intl.NumberFormat(interfaceLocale(), {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: minor % 100 === 0 ? 0 : 2,
  }).format(minor / 100);
}

/** Цена в иностранной валюте из ответа сервера; `null` — цена рублёвая. */
export function foreignPriceLabel(price: Pick<ServerPrice, 'priceCurrency' | 'priceMinor'>): string | null {
  if (price.priceCurrency !== 'USD' || price.priceMinor === undefined) return null;
  return priceLabel(price.priceMinor, price.priceCurrency);
}
