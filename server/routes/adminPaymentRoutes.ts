import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { requireAdmin, requireAdminMutation } from './adminAuth';
import type { RouteDeps } from './deps';
import { sendError, withDeps } from './helpers';

/** B875: кто и что оплатил и где сорвалось. */
async function handleOverview(deps: RouteDeps, request: FastifyRequest, reply: FastifyReply) {
  if (!(await requireAdmin(deps, request, reply))) return;
  if (!deps.paymentJournal) {
    return sendError(reply, request, 503, 'billing_unavailable', 'Журнал оплат недоступен.', true);
  }
  reply.header('Cache-Control', 'no-store');
  return { data: deps.paymentJournal.overview(), meta: { requestId: request.id } };
}

const cancelParams = z.object({ userId: z.string().min(1).max(128) });

/** B883: отказ из письма в поддержку или после возврата; ст. 16.1 ЗоЗПП обязывает принять и такой. */
async function handleCancelRenewal(deps: RouteDeps, request: FastifyRequest, reply: FastifyReply) {
  const principal = await requireAdminMutation(deps, request, reply);
  if (!principal) return;
  if (!deps.billingStore) {
    return sendError(reply, request, 503, 'billing_unavailable', 'Управление подпиской недоступно.', true);
  }
  const { userId } = cancelParams.parse(request.params);
  const subscription = await deps.billingStore.cancelRenewal(userId, new Date().toISOString(), principal.userId);
  if (!subscription) {
    return sendError(reply, request, 404, 'billing_subscription_not_found', 'Подписка не найдена.', false);
  }
  await deps.authService.recordAdminAction?.({
    actor: principal,
    action: 'billing.cancel_renewal',
    subjectUserId: userId,
    subjectUsername: (await deps.authService.getUser?.(userId))?.username ?? null,
  });
  return { data: { autoRenew: subscription.autoRenew }, meta: { requestId: request.id } };
}

export function registerAdminPaymentRoutes(app: FastifyInstance, deps: RouteDeps): void {
  const config = { rateLimit: { max: 30, timeWindow: '1 minute' } };
  app.get('/api/v1/admin/payments', { config }, withDeps(deps, handleOverview));
  app.post('/api/v1/admin/payments/:userId/cancel-renewal', { config }, withDeps(deps, handleCancelRenewal));
}
