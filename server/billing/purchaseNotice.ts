import { DatabaseSync } from 'node:sqlite';
import type { FastifyRequest } from 'fastify';
import { userDirectoryFor } from '../auth/userDirectory';
import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';
import type { RouteDeps } from '../routes/deps';
import { notificationRepositoryFor } from '../routes/notificationRepositoryAccess';
import type { BillingInvoice } from './sqliteBillingRepository';

/**
 * B967: «Подписка подключена» — одно уведомление на счёт первой оплаты. Ключ по номеру счёта:
 * повтор Робокассы дубля не создаёт, а потерянное досоздаёт. Списание автопродления — не покупка.
 * Сбой не меняет ответ Робокассе: тариф уже включён.
 */
export async function notifyPurchase(
  deps: RouteDeps,
  request: FastifyRequest,
  invoice: BillingInvoice,
): Promise<void> {
  const { invoiceId, userId, planId } = invoice;
  if (invoice.recurringParentInvoiceId !== null || userId === null || !deps.billingStore) return;
  try {
    const now = new Date().toISOString();
    // Вторая оплата дешевле действующего тарифа его не включает: «подключена» было бы неправдой.
    const subscription = await deps.billingStore.getSubscription(userId, now);
    if (subscription?.planId !== planId) return;
    const candidateId = await candidateOf(deps, userId);
    if (!candidateId) return;
    notificationRepositoryFor(deps).recordEvent(candidateId, {
      kind: 'subscription_activated',
      sourceType: 'billing_plan',
      sourceId: planId,
      idempotencyKey: `billing-purchase:${invoiceId}`,
      // Время оплаты: запоздалый повтор по старому счёту не вернёт давно истёкшее уведомление.
      createdAt: invoice.paidAt ?? now,
    });
  } catch (error) {
    request.log.error(
      { invoiceId, failureType: error instanceof Error ? error.name : 'UnknownError' },
      'billing_purchase_notice_failed',
    );
  }
}

async function candidateOf(deps: RouteDeps, userId: string): Promise<string | undefined> {
  const database = new DatabaseSync(deps.config.databasePath, { readOnly: true });
  try {
    applySqliteBusyTimeout(database);
    return await userDirectoryFor(deps.config, database).candidateIdOfUser(userId);
  } finally {
    database.close();
  }
}
