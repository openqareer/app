/**
 * B881: в какой валюте показывать цену. Публичную страницу сервер помечает атрибутом на
 * `<html>`, кабинет узнаёт валюту из ответа о тарифе; до ответа — по языку интерфейса (B971).
 */
import { useSyncExternalStore } from 'react';
import { isRussianInterface } from '../../../shared/i18n/dates';
import { formatTariffPrice, type PriceCurrency } from '../../../shared/tariffPrices';

const listeners = new Set<() => void>();

export function getDisplayCurrency(): PriceCurrency {
  if (typeof document === 'undefined') return 'RUB';
  const named = document.documentElement.dataset.priceCurrency;
  if (named === 'USD' || named === 'RUB') return named;
  return isRussianInterface() ? 'RUB' : 'USD';
}

export function setDisplayCurrency(currency: PriceCurrency): void {
  if (typeof document === 'undefined' || currency === getDisplayCurrency()) return;
  document.documentElement.dataset.priceCurrency = currency;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useDisplayCurrency(): PriceCurrency {
  return useSyncExternalStore(subscribe, getDisplayCurrency, getDisplayCurrency);
}

/** Цена тарифа или счёта из ответа сервера. */
export interface ServerPrice {
  readonly amountKopecks: number;
  readonly priceCurrency?: PriceCurrency;
  readonly priceMinor?: number;
}

/** `null` — цена рублёвая, и экран пишет её как прежде. */
export function foreignPrice(price: Partial<ServerPrice>): string | null {
  if (price.priceCurrency !== 'USD' || price.priceMinor === undefined) return null;
  return formatTariffPrice(price.priceMinor, price.priceCurrency);
}
