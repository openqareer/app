import { formatTariffPrice } from './tariffPrices';

/** B875: раздел «Оплаты» админки. */
export type PaymentProblem =
  | 'gateway_failed'
  | 'second_payment'
  | 'abandoned'
  | 'bad_signature'
  | 'unknown_invoice'
  | 'amount_mismatch'
  | 'not_payable';

export interface AdminPaymentRow {
  readonly invoiceId: number;
  readonly createdAt: string;
  readonly username: string | null;
  /** B883: кому отключать автопродление; `null`, когда аккаунт удалён. */
  readonly userId: string | null;
  readonly autoRenew: boolean;
  readonly planId: 'basic' | 'pro' | 'max';
  readonly amountKopecks: number;
  /** B881: что видел человек; для долларовой цены админка показывает пометку рядом с рублями. */
  readonly priceCurrency?: 'RUB' | 'USD';
  readonly priceMinor?: number | null;
  readonly status: 'pending' | 'processing' | 'paid' | 'failed';
  readonly problem: PaymentProblem | null;
}

export interface AdminPaymentsOverview {
  readonly counts: {
    readonly created: number;
    readonly paid: number;
    readonly unpaid: number;
    readonly errors: number;
  };
  readonly items: readonly AdminPaymentRow[];
}

export const PAYMENT_PROBLEM_TEXT: Readonly<Record<PaymentProblem, string>> = {
  gateway_failed: 'Робокасса отклонила создание счёта или не ответила',
  abandoned: 'Счёт не оплачен дольше 30 минут: человек ушёл или банк отказал',
  bad_signature: 'Уведомление об оплате с неверной подписью или неизвестным счётом',
  unknown_invoice: 'Уведомление об оплате с неизвестным номером счёта',
  amount_mismatch: 'Сумма в уведомлении не совпала со счётом',
  not_payable: 'Деньги получены, тариф не включён: счёт уже не оплачивается или аккаунт удалён. Разобрать вручную',
  second_payment: 'Вторая оплата подряд: тариф не понижен, разобрать вручную (вернуть деньги, если оплата лишняя)',
};

export const PAYMENT_PLAN_TITLE: Readonly<Record<AdminPaymentRow['planId'], string>> = {
  basic: 'Standard',
  pro: 'Pro',
  max: 'Max',
};

/** «$19» рядом с рублёвой суммой; для рублёвой цены пометки нет. */
export function foreignPriceMark(
  currency: 'RUB' | 'USD' | null | undefined,
  priceMinor: number | null | undefined,
): string | null {
  return currency === 'USD' && priceMinor ? formatTariffPrice(priceMinor, currency) : null;
}
