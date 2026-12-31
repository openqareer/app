import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { t } from '../../shared/i18n/t';
import type { SqliteCandidateAutomationRepository } from '../candidate/sqliteCandidateAutomationRepository';
import type { SqliteHhSessionRepository } from '../candidate/sqliteHhSessionRepository';
import { CANDIDATE_AUTOMATION_PLATFORMS } from '../domain/candidateAutomation';
import { isAnswered, readVacancies } from './autoApplyFillJob';
import { autoApplyCandidateOf } from './autoApplyRoutes';
import type { RouteDeps } from './deps';
import { csrfError, hasSafeMutationOrigin, sendError, withDeps } from './helpers';

/**
 * B1012: сколько вакансий сейчас подходит под правило. Счёт тот же, что у прохода автооткликов: без
 * снятых, повторов карточки, стран без права на работу и вакансий, на которые кандидат уже откликнулся.
 */
const matchesSchema = z
  .object({
    roles: z.array(z.string().trim().min(1).max(120)).max(20),
    platforms: z.array(z.enum(CANDIDATE_AUTOMATION_PLATFORMS)).min(1).max(CANDIDATE_AUTOMATION_PLATFORMS.length),
  })
  .strict();

interface MatchDeps extends RouteDeps {
  readonly automation: SqliteCandidateAutomationRepository;
  readonly hh: SqliteHhSessionRepository;
}

const countMatches = async (deps: MatchDeps, request: FastifyRequest, reply: FastifyReply) => {
  if (!hasSafeMutationOrigin(request, deps.config)) return csrfError(request, reply);
  const who = await autoApplyCandidateOf(deps, request, reply);
  if (!who) return reply;
  const body = matchesSchema.safeParse(request.body);
  if (!body.success) return sendError(reply, request, 400, 'invalid_automation_rules', t('Проверьте роли, совпадение и площадки.'), false);
  const rules = { ...deps.automation.getSettings(who.candidateId).rules, ...body.data };
  const found = await readVacancies({ log: request.log }, deps, who.candidateId, rules, rules.platforms, false);
  const count = found.filter((vacancy) => !isAnswered({ deps, hh: deps.hh }, who.candidateId, vacancy)).length;
  return { data: { count }, meta: { requestId: request.id } };
};

export function registerAutoApplyMatches(app: FastifyInstance, deps: MatchDeps): void {
  const limit = { config: { rateLimit: { max: 20, timeWindow: '1 minute' } } };
  app.post('/api/v1/candidate/b640/auto-apply/matches', limit, withDeps(deps, countMatches));
}
