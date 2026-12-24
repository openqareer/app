import type { InterfaceLanguage } from '../../shared/i18n/language';
import type { BillingStore } from './billingStore';
import type { BillingInvoice, BillingSubscription } from './sqliteBillingRepository';
import type { BillingRecurringChargeInput, RobokassaGateway } from './robokassaGateway';
import type { PriceQuote } from './regionalPricing';
import { TARIFF_PRICES, type PriceCurrency } from '../../shared/tariffPrices';
import { renewalPriceMinor } from './renewalPrice';

export interface RenewalReminderSenderInput {
  readonly email: string;
  readonly timezone: string | null;
  readonly username: string;
  readonly interfaceLanguage: InterfaceLanguage | null;
  readonly planId: 'basic' | 'pro' | 'max';
  readonly periodEnd: string;
  /** Цена в той валюте, в которой человек её видел; рубли по курсу он увидит только в чеке. */
  readonly currency: PriceCurrency;
  readonly priceMinor: number;
}

interface RenewalRunInput {
  repository: BillingStore;
  gateway: RobokassaGateway;
  now?: string;
  limit?: number;
  emailVerificationRequired?: boolean;
  sendReminder?: (input: RenewalReminderSenderInput) => Promise<void>;
  /** Сверка нашла оплату, которой подписка уже не ждала: сообщить владельцу. */
  onSecondPayment?: (invoiceId: number) => void;
  /** Сумма списания на дату; `null` — курса нет, списание ждёт. Без неё — рублёвая цена тарифа. */
  quote?: (
    planId: BillingSubscription['planId'],
    currency: PriceCurrency,
    now: string,
    priceMinor?: number,
  ) => PriceQuote | null;
  /** Почта для чека за списание; `null` — подтверждённой почты нет. */
  receiptEmail?: (userId: string) => Promise<string | null>;
}

/** Долларовое списание ждёт курс, но не бесконечно: позже этого деньги молча не снимаем. */
const MAX_LATE_DOLLAR_CHARGE_MS = 7 * 86_400_000;

interface RenewalRunReport {
  scanned: number;
  initiated: number;
  failed: number;
  outcomeUnknown: number;
  reconciled: number;
  remindersSent: number;
  reminderFailures: number;
}

export async function runDueBillingRenewals(input: RenewalRunInput): Promise<RenewalRunReport> {
  const now = input.now ?? new Date().toISOString();
  const reminders = input.sendReminder ? await sendDueReminders(input, now) : { sent: 0, failed: 0 };
  const reconciliation = await reconcileProcessingRenewals(input, now);
  const charges = await startDueRenewals(input, now);
  return {
    ...charges,
    outcomeUnknown: charges.outcomeUnknown + reconciliation.unknown,
    reconciled: reconciliation.reconciled,
    remindersSent: reminders.sent,
    reminderFailures: reminders.failed,
  };
}

async function reconcileProcessingRenewals(
  { repository, gateway, limit = 100, onSecondPayment }: RenewalRunInput,
  now: string,
): Promise<{ reconciled: number; unknown: number }> {
  const updatedBefore = new Date(Date.parse(now) - 5 * 60_000).toISOString();
  const invoices = await repository.listProcessingRenewals(updatedBefore, limit);
  let reconciled = 0;
  let unknown = 0;
  for (const invoice of invoices) {
    try {
      const status = await gateway.getRecurringChargeStatus({
        invoiceId: invoice.invoiceId,
        testMode: invoice.testMode,
      });
      if (status.state === 'paid') {
        if (status.amountKopecks !== invoice.amountKopecks) {
          await repository.markRenewalFailed(invoice.invoiceId, 'provider_amount_mismatch', now);
          reconciled += 1;
          continue;
        }
        const applied = await repository.applySuccessfulInvoice({
          invoiceId: invoice.invoiceId,
          paymentMethod: status.paymentMethod,
          paidAt: now,
        });
        if (applied === 'applied_overlap') onSecondPayment?.(invoice.invoiceId);
        reconciled += 1;
      } else if (status.state === 'failed') {
        await repository.markRenewalFailed(invoice.invoiceId, 'provider_charge_failed', now);
        reconciled += 1;
      } else if (status.state === 'unknown') {
        unknown += 1;
        await repository.markRenewalStatusChecked(invoice.invoiceId, now);
      } else {
        await repository.markRenewalStatusChecked(invoice.invoiceId, now);
      }
    } catch {
      unknown += 1;
      await repository.markRenewalStatusChecked(invoice.invoiceId, now);
    }
  }
  return { reconciled, unknown };
}

async function sendDueReminders(
  input: RenewalRunInput,
  now: string,
): Promise<{ sent: number; failed: number }> {
  const reminders = await input.repository.claimDueRenewalReminders({
    now,
    dueBefore: new Date(Date.parse(now) + 2 * 24 * 60 * 60 * 1_000).toISOString(),
    limit: input.limit ?? 100,
    emailVerificationRequired: input.emailVerificationRequired ?? false,
  });
  let sent = 0;
  let failed = 0;
  for (const reminder of reminders) {
    const success = await deliverReminder(input, reminder);
    await input.repository.finishRenewalReminder({
      userId: reminder.userId,
      periodEnd: reminder.periodEnd,
      success,
      ...(success ? {} : { errorCode: 'delivery_failed' }),
      now: new Date().toISOString(),
    });
    if (success) sent += 1;
    else failed += 1;
  }
  return { sent, failed };
}

async function deliverReminder(
  input: RenewalRunInput,
  reminder: RenewalReminderSenderInput & { userId: string },
): Promise<boolean> {
  try {
    await input.sendReminder?.(reminder);
    return true;
  } catch {
    return false;
  }
}

async function startDueRenewals(input: RenewalRunInput, now: string): Promise<{
  scanned: number;
  initiated: number;
  failed: number;
  outcomeUnknown: number;
}> {
  const subscriptions = await input.repository.listDueSubscriptions(now, input.limit ?? 100, {
    dollarsFrom: input.quote?.('basic', 'USD', now)
      ? new Date(Date.parse(now) - MAX_LATE_DOLLAR_CHARGE_MS).toISOString()
      : null,
  });
  let initiated = 0;
  let failed = 0;
  let outcomeUnknown = 0;
  for (const subscription of subscriptions) {
    const outcome = await startOneRenewal(input, subscription, now);
    if (outcome === 'initiated') initiated += 1;
    if (outcome === 'failed') failed += 1;
    if (outcome === 'outcome_unknown') outcomeUnknown += 1;
  }
  return { scanned: subscriptions.length, initiated, failed, outcomeUnknown };
}

async function renewalPrice(
  { repository, quote }: RenewalRunInput,
  subscription: BillingSubscription,
  now: string,
): Promise<PriceQuote | null> {
  // Цену и валюту человек согласовал в первом счёте.
  const agreed = await repository.getInvoice(subscription.parentInvoiceId);
  const currency = agreed?.priceCurrency ?? 'RUB';
  const priceMinor = agreed
    ? renewalPriceMinor(subscription.planId, currency, agreed.priceMinor)
    : TARIFF_PRICES[subscription.planId].RUB;
  if (quote) return quote(subscription.planId, currency, now, priceMinor);
  if (currency !== 'RUB') return null;
  return { currency, priceMinor, amountKopecks: priceMinor, fxRate: null, fxRateDate: null };
}

function chargeOf(
  subscription: BillingSubscription,
  invoice: BillingInvoice,
  userEmail: string | null,
): BillingRecurringChargeInput {
  return {
    invoiceId: invoice.invoiceId,
    previousInvoiceId: subscription.parentInvoiceId,
    userId: subscription.userId,
    userEmail,
    planId: subscription.planId,
    amountKopecks: invoice.amountKopecks,
  };
}

async function startOneRenewal(
  input: RenewalRunInput,
  subscription: BillingSubscription,
  now: string,
): Promise<'initiated' | 'failed' | 'outcome_unknown' | 'skipped'> {
  const { repository, gateway } = input;
  const price = await renewalPrice(input, subscription, now);
  if (!price) return 'skipped';
  const userEmail = (await input.receiptEmail?.(subscription.userId)) ?? null;
  const reserved = await repository.reserveRenewal({
    userId: subscription.userId,
    planId: subscription.planId,
    amountKopecks: price.amountKopecks,
    price,
    parentInvoiceId: subscription.parentInvoiceId,
    periodEnd: subscription.currentPeriodEndsAt,
    testMode: gateway.testMode,
    now,
  });
  if (reserved.kind !== 'created') return 'skipped';
  try {
    const response = await gateway.createRecurringCharge(chargeOf(subscription, reserved.invoice, userEmail));
    if (!response.accepted) {
      await repository.markRenewalFailed(
        reserved.invoice.invoiceId, 'provider_rejected', new Date().toISOString(),
      );
      return 'failed';
    }
    if (response.invoiceId !== reserved.invoice.invoiceId) {
      await repository.markRenewalProcessing(
        reserved.invoice.invoiceId, 'provider_outcome_unknown', new Date().toISOString(),
      );
      return 'outcome_unknown';
    }
    await repository.markRenewalProcessing(
      reserved.invoice.invoiceId, 'provider_operation_created', new Date().toISOString(),
    );
    return 'initiated';
  } catch {
    await repository.markRenewalProcessing(
      reserved.invoice.invoiceId, 'provider_outcome_unknown', new Date().toISOString(),
    );
    return 'outcome_unknown';
  }
}
