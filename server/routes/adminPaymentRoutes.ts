import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { requireAdmin } from './adminAuth';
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

export function registerAdminPaymentRoutes(app: FastifyInstance, deps: RouteDeps): void {
  const config = { rateLimit: { max: 30, timeWindow: '1 minute' } };
  app.get('/api/v1/admin/payments', { config }, withDeps(deps, handleOverview));
}
