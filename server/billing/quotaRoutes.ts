import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { FREE_SELECTION_FIT_LIMIT } from '../routes/fitSelectionSweep';
import type { RouteDeps } from '../routes/deps';
import { authenticateCandidate, billingFor, withDeps } from '../routes/helpers';
import { readCampaign } from '../routes/campaignContext';
import { calendarMonthPeriod } from './tariffQuotas';

/** Без включённого биллинга квот нет: `unlimited`, как и доступ к ИИ. */
function unlimitedQuotas(applicationPeriod: unknown) {
  return {
    plan: null,
    unlimited: true,
    period: null,
    quotas: [],
    fitPercentLimit: null,
    ladder: null,
    consultation: null,
    applicationPeriod,
  };
}

/**
 * B579: остаток квот за текущий период — для экрана «Тарифы» и мест, где квота
 * тратится. Без включённого биллинга квот нет: `unlimited`, как и доступ к ИИ.
 */
async function handleGetQuotas(deps: RouteDeps, request: FastifyRequest, reply: FastifyReply) {
  const { candidateStore, authService, config } = deps;
  const candidate = await authenticateCandidate(
    request,
    reply,
    candidateStore,
    authService,
    config,
  );
  if (!candidate) return undefined;
  reply.header('Cache-Control', 'no-store');
  const now = new Date().toISOString();
  // Репозитория нет только у базы `:memory:` (тесты): событий откликов там не читаем.
  const billing = await billingFor(deps, candidate.id, now);
  const applicationPeriod = billing?.getApplicationPeriod(candidate.id, now) ?? {
    ...calendarMonthPeriod(now),
    calendarMonth: true,
    sent: 0,
    invited: 0,
  };
  if (config.billingEnforcement !== true || !billing) {
    return { data: unlimitedQuotas(applicationPeriod), meta: { requestId: request.id } };
  }
  const summary = billing.getQuotaSummary(candidate.id, now);
  const selected = readCampaign(candidateStore, candidate.id).roles.value.length;
  return {
    data: {
      ...summary,
      applicationPeriod,
      ladder: billing.ladder.getState(candidate.id, selected, now),
      consultation: billing.consultation.getState(
        candidate.id,
        now,
        config.coachDialogTurnCeiling ?? 60,
      ),
      fitPercentLimit: summary.plan === 'free' ? FREE_SELECTION_FIT_LIMIT : null,
    },
    meta: { requestId: request.id },
  };
}

export function registerQuotaRoutes(app: FastifyInstance, deps: RouteDeps): void {
  app.get('/api/v1/candidate/billing/quotas', withDeps(deps, handleGetQuotas));
}
