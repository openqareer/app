import {
  foreignPriceMark,
  PAYMENT_PLAN_TITLE,
  PAYMENT_PROBLEM_TEXT,
  type AdminPaymentsOverview,
} from '../../shared/adminPayments';
import { notifyOwner, type OwnerTelegramConfig, type OwnerTelegramOutcome } from '../notifications/ownerTelegram';
import { type PaymentAlert, type PaymentEvent, PaymentEventStore } from './paymentEventStore';

/** Текст владельцу: тариф, сумма, имя входа и номер счёта. Ни почты, ни карты, ни подписи. */
export function paymentAlertText(alert: PaymentAlert): string {
  if (alert.reason === 'bad_signature' && alert.invoiceId === null) {
    return `${PAYMENT_PROBLEM_TEXT.bad_signature}: ${alert.attempts} за 10 минут`;
  }
  const mark = foreignPriceMark(alert.priceCurrency, alert.priceMinor);
  const details = [
    alert.planId ? PAYMENT_PLAN_TITLE[alert.planId] : null,
    alert.amountKopecks === null ? null : `${alert.amountKopecks / 100} ₽${mark ? ` (${mark})` : ''}`,
    alert.username ?? 'аккаунт удалён',
    `счёт ${alert.invoiceId}`,
  ].filter(Boolean);
  if (alert.kind === 'paid') return `Оплата прошла: ${details.join(', ')}`;
  if (alert.reason === 'not_payable') return `${PAYMENT_PROBLEM_TEXT.not_payable} (${details.join(', ')})`;
  if (alert.kind === 'second_payment') return `${PAYMENT_PROBLEM_TEXT.second_payment} (${details.join(', ')})`;
  const problem = alert.kind === 'abandoned' ? 'abandoned' : (alert.reason ?? 'gateway_failed');
  return `Оплата не прошла: ${details.join(', ')}. ${PAYMENT_PROBLEM_TEXT[problem]}`;
}

export interface PaymentJournal {
  /** Никогда не бросает и не ждёт Telegram: ответ Робокассе от него не зависит. */
  record(event: PaymentEvent): void;
  /** Раз в минуту: брошенные счета и всё, что ещё не доставлено. */
  tick(): Promise<void>;
  overview(): AdminPaymentsOverview;
  /** Куда писать сбои журнала и отправки: приложение подключает свой лог после создания. */
  reportTo(onError: (error: unknown) => void): void;
  close(): void;
}

export interface PaymentJournalOptions {
  readonly databasePath: string;
  readonly telegram: OwnerTelegramConfig;
  readonly send?: (config: OwnerTelegramConfig, text: string) => Promise<OwnerTelegramOutcome>;
  readonly now?: () => Date;
  readonly onError?: (error: unknown) => void;
}

export function createPaymentJournal(options: PaymentJournalOptions): PaymentJournal {
  const store = new PaymentEventStore(options);
  const send = options.send ?? notifyOwner;
  const now = () => (options.now?.() ?? new Date()).toISOString();
  let report = options.onError ?? (() => undefined);
  let delivering: Promise<void> | null = null;
  let closed = false;

  async function deliver(): Promise<void> {
    for (const alert of store.claimDue(now())) {
      const outcome = await send(options.telegram, paymentAlertText(alert));
      if (closed) return;
      if (outcome.status === 'sent') store.markSent(alert.eventId, now());
      else if (outcome.status === 'failed') report(new Error(`owner_telegram_${outcome.reason}`));
    }
  }
  const deliverOnce = () => {
    delivering ??= deliver()
      .catch(report)
      .finally(() => {
        delivering = null;
      });
    return delivering;
  };
  return {
    record(event) {
      try {
        store.record(event, now());
        setImmediate(() => void (closed || deliverOnce()));
      } catch (error) {
        report(error);
      }
    },
    async tick() {
      try {
        store.recordAbandoned(now());
      } catch (error) {
        report(error);
      }
      await deliverOnce();
    },
    overview: () => store.overview(now()),
    reportTo(onError) {
      report = onError;
    },
    close() {
      closed = true;
      store.close();
    },
  };
}
