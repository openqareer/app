import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  AUTO_APPLY_OUTDATED,
  AUTO_APPLY_PROTOCOL,
  AUTO_CHECK_SEEN,
  SITE_CHECK,
  type AutoApplyAwaiting,
  type AutoApplyPlatform,
  type AutoApplyReport,
  type AutoApplyState,
  type AutoApplyStop,
  type AutoApplyWaiting,
} from '../../shared/autoApply';
import { HH_APPLY_OUTCOMES } from '../../shared/hhCandidateSession';
import { t } from '../../shared/i18n/t';
import { isValidTimezone } from '../../shared/timezoneUtils';
import { autoApplyEnabled } from '../auth/autoApplyAccess';
import { createAutoApplyService, type AutoApplyPorts, type AutoApplyService } from '../candidate/autoApplyDevice';
import { platformStopOf } from '../candidate/autoApplyStops';
import type { SqliteManualApplyRepository } from '../candidate/sqliteManualApplyRepository';
import type { CandidateAutomationQueuePayload, SqliteCandidateAutomationRepository } from '../candidate/sqliteCandidateAutomationRepository';
import { unansweredAutoApplies } from '../domain/autoApply';
import { letterTextHash } from '../domain/letterFactCheck';
import { hasConfirmedResume } from '../candidate/autoApplyLanes';
import { awaitingOf, recalledSms } from './autoApplyFormAnswers';
import { registerAutoApplyMatches } from './autoApplyMatches';
import { handToCandidate } from './autoApplyHandOver';
import { createAutoApplyPorts, openAutoApplyStores, vacancyFactsOf } from './autoApplyPorts';
import { sessionCandidate } from './b640VacancyContext';
import { requireCabinetB640 } from './cabinetB640Flag';
import { needsWorkCountries } from './autoApplyWorkRight';
import type { RouteDeps } from './deps';
import { isChoiceUnconfirmed } from './hhConfirmedResumes';
import { sendError, withDeps } from './helpers';

/**
 * B922: приложение кандидата берёт у сервера следующий автоотклик, отправляет его в окне площадки
 * и возвращает исход. Согласия, тариф, лимиты и паузы проверяет сервер при выдаче.
 */
type Bound = RouteDeps & {
  readonly autoApply: AutoApplyService;
  readonly automation: SqliteCandidateAutomationRepository;
  readonly manualQueue: SqliteManualApplyRepository;
};

const PLATFORMS = ['hh', 'linkedin', 'site'] as const satisfies readonly AutoApplyPlatform[];
/** Приложение называет площадки, на которые умеет отправлять, и версию обмена; без версии оно старое. */
const claimSchema = z
  .object({
    platforms: z.array(z.enum(PLATFORMS)).min(1).max(PLATFORMS.length).optional(),
    protocol: z.number().int().min(1).max(1_000).optional(),
  })
  .strict()
  .nullish();
const taskParams = z.object({ taskId: z.string().uuid() });
const resultSchema = z
  .object({
    outcome: z.enum(HH_APPLY_OUTCOMES),
    failureCode: z.string().regex(/^[a-z][a-z0-9_]{0,63}$/u).optional(),
    submitted: z.literal(false).optional(),
    claimId: z.string().datetime().optional(),
  })
  .strict();
const vacancyId = z.string().min(1).max(200);
/** `repeat` — кандидат подтвердил, что прежний отклик не ушёл. */
const takenSchema = z
  .object({
    vacancyId,
    repeat: z.literal(true).optional(),
    platform: z.enum(['linkedin', 'site']).optional(),
  })
  .strict();
const byHandSchema = z.object({ vacancyId, sent: z.boolean() }).strict();
const checkedSchema = z
  .object({
    checkId: z.string().datetime(),
    seen: z.enum(AUTO_CHECK_SEEN),
    failureCode: z.string().regex(/^[a-z][a-z0-9_]{0,63}$/u).optional(),
  })
  .strict();
const checkSchema = z.object({ claimId: z.string().datetime() }).strict();

interface Who {
  readonly candidateId: string;
  readonly userId: string;
}

/** Окна отправки идут по часам кандидата: пояс берётся из его учётной записи. */
async function followTimezone(deps: Bound, { candidateId, userId }: Who): Promise<void> {
  const timezone = (await deps.authService.getUser?.(userId))?.timezone;
  const { schedulerRepository } = deps.automation;
  const schedule = schedulerRepository.getSchedule(candidateId);
  if (timezone && timezone !== schedule.timezone && isValidTimezone(timezone)) {
    schedulerRepository.saveSchedule(candidateId, { ...schedule, timezone });
  }
}

/** Кандидат, за которого приложение отправляет; без флага адреса как будто нет. */
export async function autoApplyCandidateOf(
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<Who | null> {
  const principal = await requireCabinetB640(request, reply, deps);
  if (!principal) return null;
  if (!autoApplyEnabled(deps.config, principal.username)) {
    reply.callNotFound();
    return null;
  }
  const candidateId = sessionCandidate(request, reply, principal.candidate)?.id;
  return candidateId ? { candidateId, userId: principal.userId } : null;
}

const claimTask = async (deps: Bound, request: FastifyRequest, reply: FastifyReply) => {
  const who = await autoApplyCandidateOf(deps, request, reply);
  if (!who) return reply;
  const body = claimSchema.safeParse(request.body);
  if (!body.success) {
    return sendError(reply, request, 400, 'invalid_auto_apply_claim', t('Неверный запрос.'), false);
  }
  await followTimezone(deps, who);
  const isOutdated = (body.data?.protocol ?? 1) < AUTO_APPLY_PROTOCOL;
  const claim = await deps.autoApply.claim(who.candidateId, new Date(), body.data?.platforms, isOutdated);
  if (claim.task) request.log.info({ taskId: claim.task.taskId, platform: claim.task.platform }, 'auto-apply-claimed');
  return { data: claim, meta: { requestId: request.id } };
};

/** Форма заполнена, осталась отправка: сервер ещё раз сверяет согласие, паузу и правило. */
const checkTask = async (deps: Bound, request: FastifyRequest, reply: FastifyReply) => {
  const who = await autoApplyCandidateOf(deps, request, reply);
  if (!who) return reply;
  const params = taskParams.safeParse(request.params);
  const body = checkSchema.safeParse(request.body);
  if (!params.success || !body.success) {
    return sendError(reply, request, 400, 'invalid_auto_apply_check', t('Неверный запрос.'), false);
  }
  const send = await deps.autoApply.maySend(who.candidateId, params.data.taskId, body.data.claimId);
  return { data: { send }, meta: { requestId: request.id } };
};

/**
 * Сайт попросил проверку до отправки: этот отклик кандидат закончит сам. Адрес читается до записи исхода —
 * закрытая задача его уже не хранит; сама передача идёт после записи, и её сбой исход не меняет.
 */
function checkHandOver(deps: Bound, request: FastifyRequest, candidateId: string, taskId: string, report: AutoApplyReport): () => void {
  if (report.failureCode !== SITE_CHECK || report.submitted !== false) return () => undefined;
  const item = deps.automation.getQueueItem(candidateId, taskId);
  const applicationId = item?.applicationId;
  if (!item || !applicationId || item.payload.platform !== 'site') return () => undefined;
  return () => {
    try {
      const handed = handToCandidate(deps, deps.manualQueue, candidateId, item.payload, applicationId, new Date());
      request.log.info({ taskId, handed }, 'auto-apply-handed-over');
    } catch (error) {
      request.log.error({ err: error, taskId }, 'auto-apply-hand-over-failed');
    }
  };
}

const settleTask = async (deps: Bound, request: FastifyRequest, reply: FastifyReply) => {
  const who = await autoApplyCandidateOf(deps, request, reply);
  if (!who) return reply;
  const params = taskParams.safeParse(request.params);
  const body = resultSchema.safeParse(request.body);
  if (!params.success || !body.success) {
    return sendError(reply, request, 400, 'invalid_auto_apply_result', t('Исход отклика не записался.'), false);
  }
  const { taskId } = params.data;
  const handOver = checkHandOver(deps, request, who.candidateId, taskId, body.data);
  if (!(await deps.autoApply.settle(who.candidateId, taskId, body.data))) {
    return sendError(reply, request, 409, 'auto_apply_task_closed', t('Исход отклика уже записан.'), false);
  }
  handOver();
  request.log.info({ taskId, outcome: body.data.outcome, failureCode: body.data.failureCode ?? null }, 'auto-apply-settled');
  return { data: { recorded: true }, meta: { requestId: request.id } };
};

/** Неясный отклик, который приложение проверит чтением; письма и резюме в ответе нет. */
const claimCheck = async (deps: Bound, request: FastifyRequest, reply: FastifyReply) => {
  const who = await autoApplyCandidateOf(deps, request, reply);
  if (!who) return reply;
  const check = deps.autoApply.claimCheck(who.candidateId);
  if (check) request.log.info({ taskId: check.taskId, platform: check.platform }, 'auto-apply-check-claimed');
  return { data: { check }, meta: { requestId: request.id } };
};

const settleCheck = async (deps: Bound, request: FastifyRequest, reply: FastifyReply) => {
  const who = await autoApplyCandidateOf(deps, request, reply);
  if (!who) return reply;
  const params = taskParams.safeParse(request.params);
  const body = checkedSchema.safeParse(request.body);
  if (!params.success || !body.success) {
    return sendError(reply, request, 400, 'invalid_auto_apply_check', t('Неверный запрос.'), false);
  }
  const { taskId } = params.data;
  const recorded = deps.autoApply.settleCheck(who.candidateId, taskId, body.data);
  const { seen, failureCode } = body.data;
  request.log.info({ taskId, seen, failureCode: failureCode ?? null, recorded }, 'auto-apply-checked');
  return { data: { recorded }, meta: { requestId: request.id } };
};

/** Кандидат прочитал строку о неподтверждённом отклике. */
const markSeen = async (deps: Bound, request: FastifyRequest, reply: FastifyReply) => {
  const who = await autoApplyCandidateOf(deps, request, reply);
  if (!who) return reply;
  const params = taskParams.safeParse(request.params);
  if (!params.success) {
    return sendError(reply, request, 400, 'invalid_auto_apply_check', t('Неверный запрос.'), false);
  }
  deps.autoApply.markSeen(who.candidateId, params.data.taskId);
  return { data: { recorded: true }, meta: { requestId: request.id } };
};

/** Кандидат отправляет форму работодателя сам: из очереди этот отклик второй раз не уйдёт. */
const takeByHand = async (deps: Bound, request: FastifyRequest, reply: FastifyReply) => {
  const who = await autoApplyCandidateOf(deps, request, reply);
  if (!who) return reply;
  const body = takenSchema.safeParse(request.body);
  if (!body.success) {
    return sendError(reply, request, 400, 'invalid_auto_apply_taken', t('Неверный запрос.'), false);
  }
  const { vacancyId: id, repeat, platform } = body.data;
  const take = deps.autoApply.takeByHand(who.candidateId, id, repeat, new Date(), {
    platform,
    ...vacancyFactsOf(deps, id),
  });
  if (take === 'unknown') {
    return sendError(reply, request, 409, 'auto_apply_unconfirmed', t('Отклик не подтверждён'), false);
  }
  if (take === 'sent') {
    return sendError(reply, request, 409, 'auto_apply_sent', t('Отклик отправлен'), false);
  }
  if (take === 'running') {
    return sendError(reply, request, 409, 'auto_apply_running', t('Отклик на эту вакансию уже отправляется.'), true);
  }
  return { data: { taken: true }, meta: { requestId: request.id } };
};

const settleByHand = async (deps: Bound, request: FastifyRequest, reply: FastifyReply) => {
  const who = await autoApplyCandidateOf(deps, request, reply);
  if (!who) return reply;
  const body = byHandSchema.safeParse(request.body);
  if (!body.success) {
    return sendError(reply, request, 400, 'invalid_auto_apply_taken', t('Неверный запрос.'), false);
  }
  deps.autoApply.settleByHand(who.candidateId, body.data.vacancyId, body.data.sent);
  return { data: { recorded: true }, meta: { requestId: request.id } };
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
  const stores = openAutoApplyStores(app, deps);
  const ports = createAutoApplyPorts(deps, repository, actions, stores);
  const service = createAutoApplyService(ports);
  const bound: Bound = { ...deps, autoApply: service, automation: repository, manualQueue: stores.manual };
  const base = '/api/v1/candidate/b640/auto-apply';
  // Приложение спрашивает раз в минуту; порог ловит только сбойный цикл.
  const limit = { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } };
  app.post(`${base}/claim`, limit, withDeps(bound, claimTask));
  app.post(`${base}/taken`, limit, withDeps(bound, takeByHand));
  app.post(`${base}/taken/result`, limit, withDeps(bound, settleByHand));
  app.post(`${base}/checks/claim`, limit, withDeps(bound, claimCheck));
  app.post(`${base}/checks/:taskId/result`, limit, withDeps(bound, settleCheck));
  app.post(`${base}/checks/:taskId/seen`, limit, withDeps(bound, markSeen));
  app.post(`${base}/:taskId/check`, limit, withDeps(bound, checkTask));
  app.post(`${base}/:taskId/result`, limit, withDeps(bound, settleTask));
  registerAutoApplyMatches(app, { ...deps, automation: repository, hh: stores.hh });
  const answers = { deps, repository, forms: stores.forms };
  return (candidateId, username) => {
    if (!autoApplyEnabled(deps.config, username)) return null;
    const isSmsSaved = repository.getSettings(candidateId).rules.formAnswers?.sms !== undefined;
    const sms = isSmsSaved ? null : recalledSms(stores.forms, candidateId);
    return {
      ...stateOf(ports, service, candidateId, awaitingOf(answers, candidateId)),
      ...(needsWorkCountries(deps, candidateId) ? { needsWorkCountries: true } : {}),
      ...(sms === null ? {} : { recalledSms: sms }),
    };
  };
}

/** Прежние приложения этот код знают: просят выбрать резюме hh.ru, а не пишут о сбое. */
const HH_RESUME_NEEDED = 'hh_resumes_not_read';

/** Причины, по которым отправка стоит до шага кандидата; ожидание срока сюда не входит. */
const STEP_CODES: ReadonlySet<string> = new Set([
  'automation_consent_required',
  'max_plan_required',
  'not_signed_in',
  'quota_exhausted',
  AUTO_APPLY_OUTDATED,
]);

const step = (code: string): AutoApplyStop => ({ code, company: null, applicationId: null });

/** Площадка, которая стоит; остальные идут дальше. Остановка на отклике видна и без площадки в правиле. */
function platformStop({ repository, actions }: AutoApplyPorts, candidateId: string): AutoApplyStop | null {
  const chosen = repository.getSettings(candidateId).rules.platforms;
  for (const platform of PLATFORMS) {
    const stop = platformStopOf(actions, candidateId, platform);
    if (!stop || (!stop.itemId && !chosen.includes(platform))) continue;
    const item = stop.itemId ? repository.getQueueItem(candidateId, stop.itemId) : null;
    return {
      code: stop.code,
      platform,
      company: item?.payload.company ?? null,
      applicationId: item?.applicationId ?? null,
    };
  }
  return null;
}

/** Чего не хватает для первого отклика: видно сразу, не дожидаясь, пока спросит приложение. */
function missingStep({ repository, hasMandate }: AutoApplyPorts, candidateId: string): AutoApplyStop | null {
  const { enabled } = repository.getSettings(candidateId);
  if (!enabled) return null;
  return hasMandate(candidateId) ? null : step('apply_mandate_required');
}

/** hh.ru ждёт подтверждённого резюме: нет ни одного или под вакансию из очереди выбрано другое. */
function isResumeAwaited(ports: AutoApplyPorts, candidateId: string): boolean {
  const { repository, hh, confirmedResumes, resumeFor } = ports;
  const { enabled, rules } = repository.getSettings(candidateId);
  if (!enabled || !rules.platforms.includes('hh')) return false;
  const snapshot = hh.getSnapshot(candidateId);
  if (!snapshot || !hasConfirmedResume(ports, candidateId)) return true;
  const confirmed = confirmedResumes(candidateId, snapshot);
  if (isChoiceUnconfirmed(snapshot, confirmed)) return true;
  return repository
    .listApprovedQueue(candidateId)
    .some(({ payload }) => payload.platform === 'hh' && !resumeFor(snapshot, confirmed, payload.clusterId));
}

function stopOf(ports: AutoApplyPorts, candidateId: string): AutoApplyStop | null {
  const stop = missingStep(ports, candidateId) ?? platformStop(ports, candidateId);
  if (stop) return stop;
  const { status, lastFailureCode } = ports.repository.schedulerRepository.getRuntime(candidateId);
  if (lastFailureCode && status === 'paused' && STEP_CODES.has(lastFailureCode)) return step(lastFailureCode);
  // Последней: ждёт только hh.ru, и остановку другой площадки эта просьба не заслоняет.
  return isResumeAwaited(ports, candidateId) ? step(HH_RESUME_NEEDED) : null;
}

/** Приложение спрашивает не реже раза в 10 минут; молчит дольше — оно закрыто или компьютер спит. */
const APP_SILENT_MS = 30 * 60_000;

function waitingForApp({ repository, awaitsAnswers }: AutoApplyPorts, candidateId: string, now: Date): number {
  const { enabled, rules } = repository.getSettings(candidateId);
  const { updatedAt } = repository.schedulerRepository.getRuntime(candidateId);
  if (!enabled || (updatedAt && now.getTime() - Date.parse(updatedAt) < APP_SILENT_MS)) return 0;
  return repository.listApprovedQueue(candidateId).filter(({ payload }) => rules.platforms.includes(payload.platform)).filter((item) => !awaitsAnswers?.(item)).length;
}

const SENT_SCAN_LIMIT = 500;

/** Фраза письма без опоры в профиле; письмо с тех пор переписали — её больше нет. */
const missingFactOf = ({ letterText, letterFacts }: CandidateAutomationQueuePayload): string | undefined =>
  letterFacts?.text === letterTextHash(letterText) ? letterFacts.missing?.[0] : undefined;

function waitingOf({ repository }: AutoApplyPorts, candidateId: string): AutoApplyWaiting | null {
  if (!repository.getSettings(candidateId).enabled) return null;
  const pending = repository
    .listQueue(candidateId, { status: 'pending_approval', limit: SENT_SCAN_LIMIT })
    .flatMap(({ applicationId, createdAt, payload }) =>
      applicationId ? [{ applicationId, createdAt, company: payload.company, missingFact: missingFactOf(payload) }] : [],
    )
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt));
  const [first] = pending;
  if (!first) return null;
  const { company, applicationId, missingFact } = first;
  return { count: pending.length, company, applicationId, ...(missingFact ? { missingFact } : {}) };
}

function stateOf(ports: AutoApplyPorts, service: AutoApplyService, candidateId: string, awaiting: AutoApplyAwaiting | null): AutoApplyState {
  const now = new Date();
  // Приложение закрыли посреди отклика и больше не открывали: неясный исход виден и без него.
  service.closeAbandoned(candidateId, now);
  const sent = ports.repository.listQueue(candidateId, { status: 'sent', limit: SENT_SCAN_LIMIT });
  const autoIds = new Set(sent.flatMap(({ applicationId }) => applicationId ?? []));
  return {
    stop: stopOf(ports, candidateId),
    unconfirmed: service.unconfirmed(candidateId, now),
    waiting: waitingOf(ports, candidateId),
    unanswered: autoIds.size === 0 ? 0 : unansweredAutoApplies(ports.applications(candidateId), autoIds),
    waitingForApp: waitingForApp(ports, candidateId, now),
    ...(awaiting ? { awaiting } : {}),
  };
}
