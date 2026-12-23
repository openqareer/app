import { t } from '../../shared/i18n/t';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { ConsultationGateDecision, DialogTarget } from '../billing/consultationRepository';
import type { RouteDeps } from './deps';
import { gateAccess } from '../billing/gateBilling';
import { sendError } from './helpers';

type GateDeps = Partial<Pick<RouteDeps, 'config' | 'billingRepository'>>;

const DEFAULT_DIALOG_TURN_CEILING = 60;

function ceilingOf(deps: GateDeps): number {
  return deps.config?.coachDialogTurnCeiling ?? DEFAULT_DIALOG_TURN_CEILING;
}

/**
 * Перед ходом консультанта (решение владельца 06.12): новый диалог после исчерпания месячной квоты не
 * создаётся (402 `consultation_dialogs_exhausted` с `upgradePlan`); текущий диалог на потолке длины —
 * 409 `consultation_dialog_full` с предложением начать новый; суточный потолок и месячный предохранитель —
 * 429, запись в журнал защиты. Открытый посчитанный диалог дописывается. Повтор завершённого хода
 * отказа не получает. Без включённого биллинга ворота открыты. `false` — ответ уже отправлен.
 */
export function gateConsultationTurn(
  deps: GateDeps,
  request: FastifyRequest,
  reply: FastifyReply,
  candidateId: string,
  idempotencyKey: string,
  target: DialogTarget,
): boolean {
  const access = gateAccess(deps, candidateId, 'consultation_gate', request.log);
  if (access.kind === 'open') return true;
  if (access.kind === 'unavailable') return unavailable(reply, request);
  const now = new Date().toISOString();
  const ceiling = ceilingOf(deps);
  const decision = access.billing.consultation.gate(candidateId, idempotencyKey, target, now, ceiling);
  return decision.kind === 'ok' || refuse(reply, request, decision);
}

/** Тариф не прочитан (PostgreSQL недоступен): не Free и не разрешение, просьба повторить. */
function unavailable(reply: FastifyReply, request: FastifyRequest): false {
  sendError(reply, request, 503, 'billing_unavailable', t('Тариф сейчас не удалось проверить. Попробуйте ещё раз через минуту.'), true);
  return false;
}

type Refusal = Exclude<ConsultationGateDecision, { readonly kind: 'ok' }>;

/** Отправляет отказ ворот; всегда `false` («ответ уже отправлен»). */
function refuse(reply: FastifyReply, request: FastifyRequest, decision: Refusal): false {
  if (decision.kind === 'daily' || decision.kind === 'fuse') {
    request.log.warn(
      { guard: decision.kind === 'daily' ? 'coach_turns_per_day' : 'coach_turns_per_month' },
      'automation-guard',
    );
    sendError(
      reply,
      request,
      429,
      'too_many_requests',
      t('Слишком много запросов. Попробуйте позже.'),
      true,
    );
  } else if (decision.kind === 'dialogs_exhausted') {
    sendError(
      reply,
      request,
      402,
      'consultation_dialogs_exhausted',
      t('Диалоги этого месяца закончились.'),
      false,
      undefined,
      {
        ...decision.state,
        upgradePlan: decision.upgradePlan,
      },
    );
  } else {
    sendError(
      reply,
      request,
      409,
      'consultation_dialog_full',
      t('Диалог стал слишком длинным. Начните новый.'),
      false,
      undefined,
      {
        ...decision.state,
      },
    );
  }
  return false;
}

/** Добавляет состояние диалогов в `meta` ответа хода; чужие формы ответа не трогает. */
export function withConsultationMeta<T>(deps: GateDeps, candidateId: string, result: T): T {
  const access = gateAccess(deps, candidateId, 'consultation_meta');
  if (access.kind !== 'ready' || typeof result !== 'object' || result === null || !('meta' in result))
    return result;
  const meta = (result as { meta?: unknown }).meta;
  if (typeof meta !== 'object' || meta === null) return result;
  const consultation = access.billing.consultation.getState(
    candidateId,
    new Date().toISOString(),
    ceilingOf(deps),
  );
  return { ...result, meta: { ...meta, consultation } };
}
