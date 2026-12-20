import { t } from '../../shared/i18n/t';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { CandidateRegion } from '../../src/features/workspace/candidateRegions';
import { SAVED_VACANCY_STATES_LIMIT, savedVacancyStates } from '../vacancies/savedVacancyStates';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { withCardPlaceItems } from '../vacancies/clusterPlaces';
import { readCampaign } from './campaignContext';
import type { RouteDeps } from './deps';
import {
  authenticateCandidate,
  csrfError,
  hasSafeMutationOrigin,
  sendError,
  withDeps,
} from './helpers';
import { readTargetLevel } from './vacancyRoleContext';
import { estimateFor } from '../vacancies/marketSalary/attachMarketSalaryEstimates';
import type { MatchedVacancyItem } from '../vacancies/multiSourceVacancyEngine';

const bodySchema = z.object({
  items: z
    .array(
      z.object({
        clusterId: z.string().trim().min(1).max(120),
        url: z.string().trim().max(2000).optional(),
      }),
    )
    .max(SAVED_VACANCY_STATES_LIMIT),
});

/** B446-r: оценка рынка сохранённой — тем же чтением, что у строки подборки (B546). */
function marketSalaryReader(deps: RouteDeps) {
  const store = deps.marketSalaryEstimates;
  if (!store) return undefined;
  const readTitle = (key: string) => deps.titleParseStore.getByKey(key) ?? undefined;
  return (cluster: unknown) =>
    estimateFor({ cluster } as Pick<MatchedVacancyItem, 'cluster'>, { store, readTitle });
}

/** B879: «вне географии» у сохранённой — по всем городам вакансии, как в подборке. */
function sourceWithCities(
  engine: RouteDeps['multiSourceEngine'],
): Parameters<typeof savedVacancyStates>[0] {
  return {
    getActiveCluster: (id) => engine.getActiveCluster(id),
    getActiveClusterByMemberKey: (key) => engine.getActiveClusterByMemberKey(key),
    isKnownVacancyGone: (id) => engine.isKnownVacancyGone(id),
    getVacancy: (id) => engine.getVacancy(id),
    withCities: (clusters) =>
      withCardPlaceItems(
        engine,
        (clusters as readonly VacancyCluster[]).map((cluster) => ({ cluster })),
      ).map((item) => item.cluster),
  };
}

/** Тот же контекст, что у подборки: целевой уровень и рынки кампании кандидата. */
function matchContext(deps: RouteDeps, candidateId: string) {
  const campaign = readCampaign(deps.candidateStore, candidateId);
  return {
    candidateLevel: readTargetLevel(deps.candidateStore, candidateId, [...campaign.roles.value]),
    regions: [
      ...(campaign.regions.value as CandidateRegion[]),
      ...((campaign.suggestedRegions ?? []) as CandidateRegion[]),
    ],
    getTitleParse: (titleKey: string) => deps.titleParseStore.getByKey(titleKey),
    marketSalary: marketSalaryReader(deps),
  };
}

async function handleSavedVacancyStates(
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  if (!hasSafeMutationOrigin(request, deps.config)) return csrfError(request, reply);
  const candidate = await authenticateCandidate(
    request,
    reply,
    deps.candidateStore,
    deps.authService,
    deps.config,
  );
  if (!candidate) return undefined;
  const parsed = bodySchema.safeParse(request.body ?? {});
  if (!parsed.success) {
    return sendError(reply, request, 400, 'invalid_items', t('Список вакансий не распознан.'), false);
  }
  return {
    data: savedVacancyStates(
      sourceWithCities(deps.multiSourceEngine),
      parsed.data.items,
      matchContext(deps, candidate.id),
    ),
    meta: { requestId: request.id },
  };
}

/**
 * B550: деньги, закрытие, уровень и гео для вкладки «Сохранённые». POST, потому
 * что вместе с id идут URL вакансий; ничего не записывает.
 */
export function registerSavedVacancyStateRoutes(app: FastifyInstance, deps: RouteDeps): void {
  app.post(
    '/api/v1/candidate/saved-vacancy-states',
    { config: { rateLimit: { max: 240, timeWindow: '1 hour' } } },
    withDeps(deps, handleSavedVacancyStates),
  );
}
