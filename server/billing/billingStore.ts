import type { PriceCurrency } from '../../shared/tariffPrices';
import type { CandidateAccount } from './candidateAccount';
import type { ProTrialState } from './proTrial';
import type {
  ApplyPaymentResult,
  BillingInvoice,
  BillingRenewalReminder,
  BillingSubscription,
  ReserveCheckoutResult,
  ReserveRenewalResult,
  SqliteBillingRepository,
} from './sqliteBillingRepository';
import type { InvoicePrice, PriceQuote } from './regionalPricing';
import type { PaidPlanId } from './robokassaGateway';

export interface CheckoutInput {
  readonly userId: string;
  readonly planId: PaidPlanId;
  readonly amountKopecks: number;
  readonly idempotencyKey: string;
  readonly autoRenewOptIn: boolean;
  readonly testMode: boolean;
  readonly now: string;
  /** B881: что видел человек; без него — рубли, цена равна сумме счёта. */
  readonly price?: InvoicePrice;
  /** Правило по действующей подписке; проверяется там же, где создаётся счёт, чтобы оплата не вклинилась. */
  readonly refuses?: (subscription: BillingSubscription | null) => boolean;
}

/** `unresolved` — у пользователя уже есть неподтверждённый платёж: второй счёт не создаётся. */
export type CheckoutReservation =
  | ReserveCheckoutResult
  | { readonly kind: 'unresolved' }
  | { readonly kind: 'refused' };

export interface RenewalInput {
  readonly userId: string;
  readonly planId: PaidPlanId;
  readonly amountKopecks: number;
  readonly parentInvoiceId: number;
  readonly periodEnd: string;
  readonly testMode: boolean;
  readonly now: string;
  readonly price?: InvoicePrice;
}

export interface ReminderClaim {
  readonly now: string;
  readonly dueBefore: string;
  readonly limit: number;
  readonly emailVerificationRequired: boolean;
}

export interface ReminderOutcome {
  readonly userId: string;
  readonly periodEnd: string;
  readonly success: boolean;
  readonly errorCode?: string;
  readonly now: string;
}

export interface PaymentInput {
  readonly invoiceId: number;
  readonly paymentMethod: string | null;
  readonly paidAt: string;
}

/**
 * B859: деньги — счета, подписки, напоминания, журнал и пробный Pro. Живут там же, где пользователи:
 * SQLite или PostgreSQL. Квоты и расход остаются на SQLite и получают тариф значением.
 */
export interface BillingStore {
  reserveCheckout(input: CheckoutInput): Promise<CheckoutReservation>;
  setCheckoutUrl(invoiceId: number, paymentUrl: string, now: string): Promise<void>;
  markCheckoutFailed(invoiceId: number, now: string): Promise<void>;
  getInvoice(invoiceId: number): Promise<BillingInvoice | null>;
  getInvoiceForUser(userId: string, invoiceId: number): Promise<BillingInvoice | null>;
  hasCheckoutForIdempotencyKey(userId: string, idempotencyKey: string): Promise<boolean>;
  /** Платёж, рядом с которым новый счёт не создаётся (брошенный разовый — только 30 минут). */
  openPayment(userId: string, now: string): Promise<BillingInvoice | null>;
  findOpenCheckout(userId: string, planId: PaidPlanId, price: InvoicePrice, testMode: boolean): Promise<BillingInvoice | null>;
  checkoutPriceByKey(userId: string, idempotencyKey: string): Promise<PriceQuote | null>;
  paidTermCurrency(userId: string, now: string): Promise<PriceCurrency | null>;
  getSubscription(userId: string, now: string): Promise<BillingSubscription | null>;
  getEffectivePlan(userId: string, now: string): Promise<'free' | PaidPlanId>;
  getProTrial(userId: string, now: string): Promise<ProTrialState>;
  /** Аккаунт кандидата для квот и ворот модели; `null` — у кандидата нет аккаунта. */
  accountOfCandidate(candidateId: string, now: string): Promise<CandidateAccount | null>;
  /** `operatorId` — администратор, отключающий по обращению; без него это просьба самого человека. */
  cancelRenewal(userId: string, now: string, operatorId?: string): Promise<BillingSubscription | null>;
  listReceipts(userId: string, input: { cursor?: number; limit: number }): Promise<BillingInvoice[]>;
  listPaidInvoices(userId: string): Promise<BillingInvoice[]>;
  listDueSubscriptions(
    now: string,
    limit: number,
    options?: { readonly dollarsFrom?: string | null },
  ): Promise<BillingSubscription[]>;
  listProcessingRenewals(updatedBefore: string, limit: number): Promise<BillingInvoice[]>;
  markRenewalStatusChecked(invoiceId: number, now: string): Promise<void>;
  claimDueRenewalReminders(input: ReminderClaim): Promise<BillingRenewalReminder[]>;
  finishRenewalReminder(input: ReminderOutcome): Promise<void>;
  reserveRenewal(input: RenewalInput): Promise<ReserveRenewalResult>;
  markRenewalFailed(invoiceId: number, failureCode: string, now: string): Promise<void>;
  markRenewalProcessing(invoiceId: number, detailCode: string, now: string): Promise<void>;
  applySuccessfulInvoice(input: PaymentInput): Promise<ApplyPaymentResult>;
}

/** SQLite: та же логика, что и раньше, под асинхронным портом. */
export function sqliteBillingStore(repository: SqliteBillingRepository): BillingStore {
  return {
    // Проверка и вставка идут в одном синхронном проходе: между ними другой запрос не вклинится.
    reserveCheckout: async (input) => {
      if (!repository.hasCheckoutForIdempotencyKey(input.userId, input.idempotencyKey)) {
        if (input.refuses?.(repository.getSubscription(input.userId, input.now))) return { kind: 'refused' };
        if (repository.openPayment(input.userId, input.now)) return { kind: 'unresolved' };
      }
      return repository.reserveCheckout(input);
    },
    setCheckoutUrl: async (invoiceId, url, now) => repository.setCheckoutUrl(invoiceId, url, now),
    markCheckoutFailed: async (invoiceId, now) => repository.markCheckoutFailed(invoiceId, now),
    getInvoice: async (invoiceId) => repository.getInvoice(invoiceId),
    getInvoiceForUser: async (userId, invoiceId) => repository.getInvoiceForUser(userId, invoiceId),
    hasCheckoutForIdempotencyKey: async (userId, key) => repository.hasCheckoutForIdempotencyKey(userId, key),
    openPayment: async (userId, now) => repository.openPayment(userId, now),
    findOpenCheckout: async (userId, planId, price, testMode) =>
      repository.findOpenCheckout(userId, planId, price, testMode),
    checkoutPriceByKey: async (userId, key) => repository.checkoutPriceByKey(userId, key),
    getSubscription: async (userId, now) => repository.getSubscription(userId, now),
    paidTermCurrency: async (userId, now) => repository.paidTermCurrency(userId, now),
    getEffectivePlan: async (userId, now) => repository.getEffectivePlan(userId, now),
    getProTrial: async (userId, now) => repository.getProTrial(userId, now),
    accountOfCandidate: async (candidateId, now) => repository.candidateAccount(candidateId, now),
    cancelRenewal: async (userId, now, operatorId) => repository.cancelRenewal(userId, now, operatorId),
    listReceipts: async (userId, input) => repository.listReceipts(userId, input),
    listPaidInvoices: async (userId) => repository.listPaidInvoices(userId),
    listDueSubscriptions: async (now, limit, options) => repository.listDueSubscriptions(now, limit, options),
    listProcessingRenewals: async (before, limit) => repository.listProcessingRenewals(before, limit),
    markRenewalStatusChecked: async (invoiceId, now) => repository.markRenewalStatusChecked(invoiceId, now),
    claimDueRenewalReminders: async (input) => repository.claimDueRenewalReminders(input),
    finishRenewalReminder: async (input) => repository.finishRenewalReminder(input),
    reserveRenewal: async (input) => repository.reserveRenewal(input),
    markRenewalFailed: async (invoiceId, code, now) => repository.markRenewalFailed(invoiceId, code, now),
    markRenewalProcessing: async (invoiceId, code, now) => repository.markRenewalProcessing(invoiceId, code, now),
    applySuccessfulInvoice: async (input) => repository.applySuccessfulInvoice(input),
  };
}
