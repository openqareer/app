import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { AutoApplyPlatform, AutoApplyState, AutoApplyStop, AutoApplyWaiting } from '../../shared/autoApply';
import { HH_APPLY_OUTCOMES } from '../../shared/hhCandidateSession';
import { t } from '../../shared/i18n/t';
import { autoApplyEnabled } from '../auth/autoApplyAccess';
import { createAutoApplyService, type AutoApplyPorts, type AutoApplyService } from '../candidate/autoApplyDevice';
import { linkedinStepOf } from '../candidate/autoApplyLanes';
import type { SqliteCandidateAutomationRepository } from '../candidate/sqliteCandidateAutomationRepository';
import { unansweredAutoApplies } from '../domain/autoApply';
import { createAutoApplyPorts, openAutoApplyStores } from './autoApplyPorts';
import { sessionCandidate } from './b640VacancyContext';
import { requireCabinetB640 } from './cabinetB640Flag';
import type { RouteDeps } from './deps';
import { sendError, withDeps } from './helpers';

/**
 * B922: приложение кандидата берёт у сервера следующий автоотклик, отправляет его в окне площадки
 * и возвращает исход. Согласия, тариф, лимиты и паузы проверяет сервер при выдаче.
 */
type Bound = RouteDeps & { readonly autoApply: AutoApplyService };

const PLATFORMS = ['hh', 'linkedin', 'site'] as const satisfies readonly AutoApplyPlatform[];
/** Приложение называет площадки, на которые умеет отправлять; без списка — только hh.ru. */
const claimSchema = z.object({ platforms: z.array(z.enum(PLATFORMS)).min(1).max(PLATFORMS.length).optional() }).strict().nullish();
const taskParams = z.object({ taskId: z.string().uuid() });
const resultSchema = z
  .object({
    outcome: z.enum(HH_APPLY_OUTCOMES),
    failureCode: z.string().regex(/^[a-z][a-z0-9_]{0,63}$/u).optional(),
    submitted: z.literal(false).optional(),
    claimId: z.string().datetime().optional(),
  })
  .strict();
const takenSchema = z.object({ vacancyId: z.string().min(1).max(200) }).strict();
const checkSchema = z.object({ claimId: z.string().datetime() }).strict();

/** Кандидат, за которого приложение отправляет; без флага адреса как будто нет. */
async function candidateOf(deps: Bound, request: FastifyRequest, reply: FastifyReply): Promise<string | null> {
  const principal = await requireCabinetB640(request, reply, deps);
  if (!principal) return null;
  if (!autoApplyEnabled(deps.config, principal.username)) {
    reply.callNotFound();
    return null;
  }
  return sessionCandidate(request, reply, principal.candidate)?.id ?? null;
}

const claimTask = async (deps: Bound, request: FastifyRequest, reply: FastifyReply) => {
  const candidateId = await candidateOf(deps, request, reply);
  if (!candidateId) return reply;
  const body = claimSchema.safeParse(request.body);
  if (!body.success) {
    return sendError(reply, request, 400, 'invalid_auto_apply_claim', t('Неверный запрос.'), false);
  }
  const claim = await deps.autoApply.claim(candidateId, new Date(), body.data?.platforms);
  if (claim.task) request.log.info({ taskId: claim.task.taskId, platform: claim.task.platform }, 'auto-apply-claimed');
  return { data: claim, meta: { requestId: request.id } };
};

/** Форма заполнена, осталась отправка: сервер ещё раз сверяет согласие, паузу и правило. */
const checkTask = async (deps: Bound, request: FastifyRequest, reply: FastifyReply) => {
  const candidateId = await candidateOf(deps, request, reply);
  if (!candidateId) return reply;
  const params = taskParams.safeParse(request.params);
  const body = checkSchema.safeParse(request.body);
  if (!params.success || !body.success) {
    return sendError(reply, request, 400, 'invalid_auto_apply_check', t('Неверный запрос.'), false);
  }
  const send = await deps.autoApply.maySend(candidateId, params.data.taskId, body.data.claimId);
  return { data: { send }, meta: { requestId: request.id } };
};

const settleTask = async (deps: Bound, request: FastifyRequest, reply: FastifyReply) => {
  const candidateId = await candidateOf(deps, request, reply);
  if (!candidateId) return reply;
  const params = taskParams.safeParse(request.params);
  const body = resultSchema.safeParse(request.body);
  if (!params.success || !body.success) {
    return sendError(reply, request, 400, 'invalid_auto_apply_result', t('Исход отклика не записался.'), false);
  }
  const { taskId } = params.data;
  if (!deps.autoApply.settle(candidateId, taskId, body.data)) {
    return sendError(reply, request, 409, 'auto_apply_task_closed', t('Исход отклика уже записан.'), false);
  }
  request.log.info({ taskId, outcome: body.data.outcome, failureCode: body.data.failureCode ?? null }, 'auto-apply-settled');
  return { data: { recorded: true }, meta: { requestId: request.id } };
};

/** Кандидат отправляет форму работодателя сам: из очереди этот отклик второй раз не уйдёт. */
const takeByHand = async (deps: Bound, request: FastifyRequest, reply: FastifyReply) => {
  const candidateId = await candidateOf(deps, request, reply);
  if (!candidateId) return reply;
  const body = takenSchema.safeParse(request.body);
  if (!body.success) {
    return sendError(reply, request, 400, 'invalid_auto_apply_taken', t('Неверный запрос.'), false);
  }
  if (!deps.autoApply.takeByHand(candidateId, body.data.vacancyId)) {
    return sendError(reply, request, 409, 'auto_apply_running', t('Отклик на эту вакансию уже отправляется.'), true);
  }
  return { data: { taken: true }, meta: { requestId: request.id } };
};

/** Что показать в «Откликах»; `null` — автоотклики из приложения этому кандидату не включены. */
export type AutoApplyStateReader = (candidateId: string, username: string | null | undefined) => AutoApplyState | null;

export function registerAutoApplyRoutes(
  app: FastifyInstance,
  deps: RouteDeps,
  repository: SqliteCandidateAutomationRepository,
): AutoApplyStateReader {
  const actions = deps.candidateActionRepository;
  // Без имён в списке функции нет: ни маршрутов, ни открытых хранилищ.
  if (!actions || !deps.config.autoApplyUsernames?.length) return () => null;
  const ports = createAutoApplyPorts(deps, repository, actions, openAutoApplyStores(app, deps));
  const bound: Bound = { ...deps, autoApply: createAutoApplyService(ports) };
  const base = '/api/v1/candidate/b640/auto-apply';
  // Приложение спрашивает раз в минуту; порог ловит только сбойный цикл.
  const limit = { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } };
  app.post(`${base}/claim`, limit, withDeps(bound, claimTask));
  app.post(`${base}/taken`, limit, withDeps(bound, takeByHand));
  app.post(`${base}/:taskId/check`, limit, withDeps(bound, checkTask));
  app.post(`${base}/:taskId/result`, limit, withDeps(bound, settleTask));
  return (candidateId, username) =>
    autoApplyEnabled(deps.config, username) ? stateOf(ports, candidateId) : null;
}

/** Причины, по которым отправка стоит до шага кандидата; ожидание срока сюда не входит. */
const STEP_CODES: ReadonlySet<string> = new Set([
  'automation_consent_required',
  'max_plan_required',
  'not_signed_in',
  'quota_exhausted',
]);

const step = (code: string): AutoApplyStop => ({ code, company: null, applicationId: null });

/** Шаг, без которого LinkedIn не отправить; отклики hh.ru при нём идут дальше. */
function linkedinStep({ repository, actions }: AutoApplyPorts, candidateId: string): AutoApplyStop | null {
  if (!repository.getSettings(candidateId).rules.platforms.includes('linkedin')) return null;
  const code = linkedinStepOf(actions, candidateId);
  return code ? step(code) : null;
}

/** Чего не хватает для первого отклика: видно сразу, не дожидаясь, пока спросит приложение. */
function missingStep({ repository, hasMandate, hh }: AutoApplyPorts, candidateId: string): AutoApplyStop | null {
  const { enabled, rules } = repository.getSettings(candidateId);
  if (!enabled) return null;
  if (!hasMandate(candidateId)) return step('apply_mandate_required');
  if (!rules.platforms.includes('hh')) return null;
  return hh.getSnapshot(candidateId)?.resumes.length ? null : step('hh_resumes_not_read');
}

function stopOf(ports: AutoApplyPorts, candidateId: string): AutoApplyStop | null {
  const { repository } = ports;
  const missing = missingStep(ports, candidateId);
  if (missing) return missing;
  const { status, lastFailureCode } = repository.schedulerRepository.getRuntime(candidateId);
  if (lastFailureCode && status === 'paused' && STEP_CODES.has(lastFailureCode)) return step(lastFailureCode);
  if (!lastFailureCode || status !== 'error') return linkedinStep(ports, candidateId);
  const [failed] = repository.schedulerRepository.listJournal(candidateId, { result: 'error', limit: 1 });
  const item = failed?.queueItemId ? repository.getQueueItem(candidateId, failed.queueItemId) : null;
  return {
    code: lastFailureCode,
    company: failed?.company ?? null,
    applicationId: item?.applicationId ?? null,
    ...(item ? { platform: item.payload.platform } : {}),
  };
}

const SENT_SCAN_LIMIT = 500;

function waitingOf({ repository }: AutoApplyPorts, candidateId: string): AutoApplyWaiting | null {
  if (!repository.getSettings(candidateId).enabled) return null;
  const pending = repository
    .listQueue(candidateId, { status: 'pending_approval', limit: SENT_SCAN_LIMIT })
    .flatMap(({ applicationId, createdAt, payload }) =>
      applicationId ? [{ applicationId, createdAt, company: payload.company }] : [],
    )
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt));
  const [first] = pending;
  return first ? { count: pending.length, company: first.company, applicationId: first.applicationId } : null;
}

function stateOf(ports: AutoApplyPorts, candidateId: string): AutoApplyState {
  const sent = ports.repository.listQueue(candidateId, { status: 'sent', limit: SENT_SCAN_LIMIT });
  const autoIds = new Set(sent.flatMap(({ applicationId }) => applicationId ?? []));
  return {
    stop: stopOf(ports, candidateId),
    waiting: waitingOf(ports, candidateId),
    unanswered: autoIds.size === 0 ? 0 : unansweredAutoApplies(ports.applications(candidateId), autoIds),
  };
}
