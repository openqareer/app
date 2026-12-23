import type { FastifyInstance } from 'fastify';
import { hhVacancyIdFromUrl } from '../../shared/hhCandidateSession';
import { TARIFF_QUOTAS } from '../billing/tariffQuotas';
import { hasApplyMandate } from '../candidate/applyMandate';
import type { AutoApplyPlan, AutoApplyPorts } from '../candidate/autoApplyDevice';
import { HH_DELIVERY_RECEIPT, markApplicationApplied } from '../candidate/candidateActionExecutor';
import type { SqliteCandidateActionRepository } from '../candidate/sqliteCandidateActionRepository';
import type {
  CandidateAutomationQueueItem,
  SqliteCandidateAutomationRepository,
} from '../candidate/sqliteCandidateAutomationRepository';
import { SqliteHhRaiseRepository } from '../candidate/sqliteHhRaiseRepository';
import { SqliteHhSessionRepository } from '../candidate/sqliteHhSessionRepository';
import { resolvePoolVacancyCluster } from '../vacancies/poolVacancyCluster';
import { sameVacancyTitle } from '../vacancies/vacancyIdentity';
import { hhSessionExpiry } from './b640HhSessionState';
import type { RouteDeps } from './deps';
import { billingFor, storedPlan } from './helpers';
import { resumesForVacancy } from './hhVacancyResume';

const QUOTA = 'auto_applications';

/** B922: автоотклики — только на Max; тариф читается заново перед каждым откликом. */
export async function hasMaxPlan(deps: RouteDeps, candidateId: string): Promise<boolean> {
  return (await storedPlan(deps, candidateId)) === 'max';
}

/**
 * У Max письма и отклики без квот, но автооткликов в сетке тарифов — 2000 в месяц: их предел
 * сверяется здесь по списанным единицам.
 */
async function planOf(deps: RouteDeps, candidateId: string): Promise<AutoApplyPlan> {
  const now = new Date().toISOString();
  const billing = await billingFor(deps, candidateId, now);
  const allowed = await hasMaxPlan(deps, candidateId);
  return {
    allowed: allowed && billing !== undefined,
    spend: (unitKey) => {
      if (!billing) return false;
      const used = billing.getQuotaSummary(candidateId, now).quotas.find(({ key }) => key === QUOTA)?.used ?? 0;
      if (used >= (TARIFF_QUOTAS.max[QUOTA] ?? 0)) return false;
      return billing.consumeQuota(candidateId, QUOTA, unitKey, now).kind === 'allowed';
    },
  };
}

function isOpenVacancy(deps: RouteDeps, { payload }: CandidateAutomationQueueItem): boolean {
  if (!resolvePoolVacancyCluster(deps.multiSourceEngine, payload.clusterId)) return false;
  const vacancyId = hhVacancyIdFromUrl(payload.targetUrl);
  const record = vacancyId ? deps.multiSourceEngine.getVacancy?.(`src-hh-search:${vacancyId}`) : undefined;
  // По этому адресу hh.ru теперь другая вакансия или прежняя закрыта.
  return !record || (record.status === 'active' && sameVacancyTitle(payload.title, record.title));
}

export interface AutoApplyStores {
  readonly hh: SqliteHhSessionRepository;
  readonly raise: SqliteHhRaiseRepository;
}

export function openAutoApplyStores(app: FastifyInstance, deps: RouteDeps): AutoApplyStores {
  const options = { databasePath: deps.config.databasePath, encryptionKey: deps.config.dataEncryptionKey };
  const stores = { hh: new SqliteHhSessionRepository(options), raise: new SqliteHhRaiseRepository(options) };
  app.addHook('onClose', async () => {
    stores.hh.close();
    stores.raise.close();
  });
  return stores;
}

export function createAutoApplyPorts(
  deps: RouteDeps,
  repository: SqliteCandidateAutomationRepository,
  actions: SqliteCandidateActionRepository,
  { hh, raise }: AutoApplyStores,
): AutoApplyPorts {
  return {
    repository,
    actions,
    hh,
    plan: (candidateId) => planOf(deps, candidateId),
    refund: (candidateId, unitKey) => void deps.billingRepository?.releaseQuota(candidateId, QUOTA, unitKey),
    hasMandate: (candidateId) => hasApplyMandate(deps.capabilityConsentStore, candidateId),
    isSignedOut: (candidateId) => hhSessionExpiry(raise, hh, candidateId).expired,
    applications: (candidateId) => deps.candidateStore.listApplications(candidateId),
    alreadySent: (candidateId, { payload }) =>
      deps.candidateStore.findSentApplication(candidateId, {
        clusterId: payload.clusterId,
        title: payload.title,
        urls: [payload.targetUrl],
      }) !== null,
    isOpenVacancy: (item) => isOpenVacancy(deps, item),
    resumeFor: (snapshot, vacancyId) => resumesForVacancy(deps, snapshot, vacancyId),
    markApplied: (candidateId, applicationId, now) =>
      markApplicationApplied(deps.candidateStore, candidateId, applicationId, now.toISOString(), HH_DELIVERY_RECEIPT),
  };
}
