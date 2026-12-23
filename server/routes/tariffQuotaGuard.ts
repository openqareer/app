import { t } from '../../shared/i18n/t';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { FEATURE_PLAN_NAMES, TARIFF_FEATURES, featureLockedMessage, tariffFeatureLabel } from '../billing/tariffFeatures';
import type { AccountBoundBilling } from '../billing/accountBoundBilling';
import { quotaExhaustedMessage, type QuotaKey } from '../billing/tariffQuotas';
import type { RouteDeps } from './deps';
import { billingFor, moneyStore, sendError } from './helpers';

/** Тариф уже прочитан; `consume` списывает синхронно, без `await` между проверками и записью вызывающего. */
export interface TariffQuotaTicket {
  consume(request: FastifyRequest, reply: FastifyReply, key: QuotaKey, unitKey: string): boolean;
}

const OPEN_TICKET: TariffQuotaTicket = { consume: () => true };

/**
 * Читает тариф один раз (асинхронно: он может лежать в PostgreSQL). Вызывать ДО проверок, от которых
 * зависит запись: между `consume` и записью `await` не будет, и два одновременных запроса не пройдут
 * одну устаревшую проверку.
 */
export async function prepareTariffQuota(
  deps: Partial<Pick<RouteDeps, 'config' | 'billingRepository' | 'billingStore'>>,
  candidateId: string,
): Promise<TariffQuotaTicket> {
  if (deps.config?.billingEnforcement !== true || !deps.billingRepository) return OPEN_TICKET;
  const billing = await billingFor(deps, candidateId, new Date().toISOString());
  return { consume: (request, reply, key, unitKey) => consumeTariffQuota(billing, request, reply, candidateId, key, unitKey) };
}

/**
 * B579: списывает единицу квоты до вызова модели. Исчерпанная квота — 402
 * `quota_exhausted` с названием квоты и тарифом, где её больше; это не 429:
 * частоту запросов вошедших не ограничиваем (B557).
 */
export async function requireTariffQuota(
  deps: Partial<Pick<RouteDeps, 'config' | 'billingRepository' | 'billingStore'>>,
  request: FastifyRequest,
  reply: FastifyReply,
  candidateId: string,
  key: QuotaKey,
  unitKey: string,
): Promise<boolean> {
  return (await prepareTariffQuota(deps, candidateId)).consume(request, reply, key, unitKey);
}

function consumeTariffQuota(
  billing: AccountBoundBilling | undefined,
  request: FastifyRequest,
  reply: FastifyReply,
  candidateId: string,
  key: QuotaKey,
  unitKey: string,
): boolean {
  const now = new Date().toISOString();
  if (!billing) {
    sendError(reply, request, 503, 'billing_unavailable', t('Тариф сейчас не удалось проверить. Попробуйте ещё раз через минуту.'), true);
    return false;
  }
  if (key === 'applications' && billing.ladder.applicationsGuarded(candidateId, unitKey, now)) {
    request.log.warn({ guard: 'applications_per_day' }, 'automation-guard');
    sendError(reply, request, 429, 'too_many_requests', t('Слишком много откликов за сутки. Попробуйте завтра.'), true);
    return false;
  }
  const result = billing.consumeQuota(candidateId, key, unitKey, now);
  if (result.kind === 'allowed') return true;
  const { status } = result;
  sendError(
    reply,
    request,
    402,
    'quota_exhausted',
    quotaExhaustedMessage(status),
    false,
    undefined,
    {
      quota: status.key,
      label: status.label,
      limit: status.limit,
      used: status.used,
      plan: result.plan,
      upgradePlan: status.upgradePlan,
    },
  );
  return false;
}

/** Возвращает единицу квоты, если модель не дала результат. */
export function releaseTariffQuota(
  deps: Partial<Pick<RouteDeps, 'config' | 'billingRepository'>>,
  candidateId: string,
  key: QuotaKey,
  unitKey: string,
  request?: { readonly log: { warn(fields: object, message: string): void } },
): boolean {
  if (deps.config?.billingEnforcement !== true || !deps.billingRepository) return true;
  const released = deps.billingRepository.releaseQuota(candidateId, key, unitKey);
  if (!released) request?.log.warn({ guard: 'release_failed', quota: key }, 'quota-unit-not-released');
  return released;
}

/**
 * LinkedIn — только на Max (решение владельца 06.12, сетка лендинга): черновики, разбор профиля, очередь постов,
 * стратегия. Без включённого биллинга и для аккаунтов без квот ворота открыты. Отказ тот же, что у общей
 * таблицы функций (B836): 402 `feature_locked`.
 */
export async function requireLinkedinPlan(
  deps: Partial<Pick<RouteDeps, 'config' | 'billingRepository' | 'billingStore'>>,
  request: FastifyRequest,
  reply: FastifyReply,
  candidateId: string,
): Promise<boolean> {
  if (deps.config?.billingEnforcement !== true || !deps.billingRepository) return true;
  const account = await moneyStore(deps)?.accountOfCandidate(candidateId, new Date().toISOString());
  const plan = account?.plan ?? 'free';
  if (account?.unlimited || plan === 'max') return true;
  const { minPlan } = TARIFF_FEATURES.linkedin_management;
  sendError(reply, request, 402, 'feature_locked', featureLockedMessage('linkedin_management'), false, undefined, {
    feature: 'linkedin_management',
    label: tariffFeatureLabel('linkedin_management'),
    plan,
    requiredPlan: minPlan,
    requiredPlanName: FEATURE_PLAN_NAMES[minPlan],
  });
  return false;
}
