import { t } from '../../shared/i18n/t';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { RoleSkillAssessmentRun } from '../domain/roleSkillAssessment';
import { requireCabinetB640 } from './cabinetB640Flag';
import type { RouteDeps } from './deps';
import { sendError, withDeps } from './helpers';
import {
  checkReplay,
  conflict,
  releaseFlight,
  requestBase,
  requestDigest,
  saveRun,
} from './roleSkillAssessmentRouteSupport';

/**
 * B851: «Отозвать» пересмотр, пока итог не пришёл. Возвращается прежняя оценка; поздний ответ
 * модели не записывается, потому что ревизия прогона уже другая. Адрес за флагом B640.
 */
const paramsSchema = z.object({
  runId: z.string().uuid(),
  caseId: z.string().min(1).max(240),
});
// Ревизии здесь нет: кандидат не видел ревизию, которую создал отправленный пересмотр.
const withdrawSchema = z
  .object({ requestId: requestBase.shape.requestId, appealRequestId: z.string().uuid() })
  .strict();

export function registerRoleSkillCaseAppealWithdrawRoute(
  app: FastifyInstance,
  deps: RouteDeps,
): void {
  app.post(
    '/api/v1/candidate/role-skill-assessments/:runId/cases/:caseId/appeal/withdraw',
    { config: { rateLimit: { max: 20, timeWindow: '1 minute' } } },
    withDeps(deps, handleWithdraw),
  );
}

/** Пересмотр этого кейса отправлен этим запросом и итога ещё нет. */
function isPending(run: RoleSkillAssessmentRun, caseId: string, appealRequestId: string): boolean {
  return (
    run.status === 'model_error' &&
    run.modelError?.action === 'appeal' &&
    run.modelError.caseId === caseId &&
    run.lastRequest?.id === appealRequestId
  );
}

function withdrawnRun(
  run: RoleSkillAssessmentRun,
  caseId: string,
  lastRequest: { readonly id: string; readonly digest: string },
): RoleSkillAssessmentRun {
  return {
    ...run,
    revision: run.revision + 1,
    updatedAt: new Date().toISOString(),
    status: run.completedAt ? 'complete' : 'cases',
    modelError: null,
    cases: run.cases.map((item) =>
      item.assessmentCase.id === caseId ? { ...item, appealReason: null } : item,
    ),
    lastRequest,
  };
}

async function handleWithdraw(deps: RouteDeps, request: FastifyRequest, reply: FastifyReply) {
  const principal = await requireCabinetB640(request, reply, deps);
  if (!principal) return reply;
  const candidate = principal.candidate;
  if (!candidate)
    return sendError(
      reply,
      request,
      401,
      'unauthorized',
      t('Нужна действующая сессия кандидата.'),
      false,
    );
  const { runId, caseId } = paramsSchema.parse(request.params);
  const body = withdrawSchema.parse(request.body);
  const run = deps.candidateStore.roleSkillAssessments.get(candidate.id, runId);
  if (!run)
    return sendError(reply, request, 404, 'assessment_not_found', t('Проверка не найдена.'), false);
  const digest = requestDigest('appeal-withdraw', runId, { ...body, caseId });
  const replay = checkReplay(run, body.requestId, digest, request, reply);
  if (replay !== undefined) return replay;
  if (!isPending(run, caseId, body.appealRequestId)) return conflict(reply, request);
  if (!releaseFlight(deps, `${candidate.id}:${runId}`)) return conflict(reply, request);
  const next = withdrawnRun(run, caseId, { id: body.requestId, digest });
  return saveRun(deps, candidate.id, next, run.revision, reply, request);
}
