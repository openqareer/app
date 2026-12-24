import { TARIFF_PRICES, type PriceCurrency } from '../../shared/tariffPrices';
import type { PaidPlanId } from './robokassaGateway';

/**
 * Согласие дано на цену первого счёта: продление не дороже её, даже если тариф подорожал.
 * Тариф подешевел — списываем новую, меньшую цену.
 */
export function renewalPriceMinor(planId: PaidPlanId, currency: PriceCurrency, agreedMinor: number): number {
  return Math.min(agreedMinor, TARIFF_PRICES[planId][currency]);
}
