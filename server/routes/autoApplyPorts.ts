import { isLetterConfirmed } from '../domain/letterFactCheck';
import { DatabaseSync } from 'node:sqlite';
import type { FastifyInstance } from 'fastify';
import { knownAtsForm, type AtsAddress } from '../../shared/atsForm';
import { hhVacancyIdFromUrl } from '../../shared/hhCandidateSession';
import { TARIFF_QUOTAS } from '../billing/tariffQuotas';
import { hasAutoApplyMandate } from '../candidate/applyMandate';
import type { AutoApplyPlan, AutoApplyPorts } from '../candidate/autoApplyDevice';
import {
  HH_DELIVERY_RECEIPT,
  LINKEDIN_DELIVERY_RECEIPT,
  SITE_DELIVERY_RECEIPT,
  markApplicationApplied,
} from '../candidate/candidateActionExecutor';
import type { SqliteCandidateActionRepository } from '../candidate/sqliteCandidateActionRepository';
import type {
  CandidateAutomationQueueItem,
  SqliteCandidateAutomationRepository,
} from '../candidate/sqliteCandidateAutomationRepository';
import { SqliteHhRaiseRepository } from '../candidate/sqliteHhRaiseRepository';
import { SqliteHhSessionRepository } from '../candidate/sqliteHhSessionRepository';
import { SqliteManualApplyRepository } from '../candidate/sqliteManualApplyRepository';
import { SqliteQuestionnaireRepository } from '../candidate/sqliteQuestionnaireRepository';
import { SqliteLetterTextRepository } from '../candidate/sqliteLetterTextRepository';
import { SqliteResumeEditChoicesRepository } from '../candidate/sqliteResumeEditChoicesRepository';
import { resolvePoolVacancyCluster, resolveRecordCluster } from '../vacancies/poolVacancyCluster';
import { resolveVacancyApplyTarget } from '../vacancies/vacancyApplyTarget';
import { sameVacancyTitle } from '../vacancies/vacancyIdentity';
import { itemMissing } from './autoApplyFormAnswers';
import { cardRowIds, queuedRecordProblem } from './autoApplyRecord';
import { autoApplyResume, isQueuedResumeTrue } from './autoApplyResume';
import { isHhResumeFresh } from '../domain/hhResumeRead';
import { hhSessionExpiry } from './b640HhSessionState';
import type { RouteDeps } from './deps';
import { billingFor, storedPlan } from './helpers';
import { isQueuedLetterTrue } from './letterVacancy';
import { confirmedHhResumes, confirmedResumeForVacancy, experienceMarkPerPass, isHhResumeTrue } from './hhConfirmedResumes';

const QUOTA = 'auto_applications';
const RECEIPTS = { hh: HH_DELIVERY_RECEIPT, linkedin: LINKEDIN_DELIVERY_RECEIPT, site: SITE_DELIVERY_RECEIPT } as const;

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
    charge: (unitKey) => void billing?.consumeQuota(candidateId, QUOTA, unitKey, now),
  };
}

function isOpenVacancy(deps: RouteDeps, { payload }: CandidateAutomationQueueItem): boolean {
  if (!resolvePoolVacancyCluster(deps.multiSourceEngine, payload.clusterId)) return false;
  const vacancyId = hhVacancyIdFromUrl(payload.targetUrl);
  const record = vacancyId ? deps.multiSourceEngine.getVacancy?.(`src-hh-search:${vacancyId}`) : undefined;
  // По этому адресу hh.ru теперь другая вакансия или прежняя закрыта.
  return !record || (record.status === 'active' && sameVacancyTitle(payload.title, record.title));
}

/** Запись по этому адресу hh.ru открыта, но вакансия в ней уже другая. */
function isOtherVacancy(deps: RouteDeps, { payload }: CandidateAutomationQueueItem): boolean {
  const vacancyId = hhVacancyIdFromUrl(payload.targetUrl);
  const record = vacancyId ? deps.multiSourceEngine.getVacancy?.(`src-hh-search:${vacancyId}`) : undefined;
  return record?.status === 'active' && !sameVacancyTitle(payload.title, record.title);
}

/** Форма работодателя, которую приложение заполнит само: узнанная площадка этой вакансии. */
export function siteFormOf(deps: RouteDeps, clusterId: string): AtsAddress | null {
  // Форма записи, на которую уходит отклик, а не главного города склейки.
  const cluster = resolveRecordCluster(deps.multiSourceEngine, clusterId);
  if (!cluster) return null;
  return knownAtsForm(resolveVacancyApplyTarget(deps.multiSourceEngine, cluster), cluster.primaryUrl);
}

/** Название, компания и все адреса вакансии: по ним узнаётся её двойник под другой карточкой. */
export function vacancyFactsOf(deps: Pick<RouteDeps, 'multiSourceEngine'>, clusterId: string) {
  const cluster = resolvePoolVacancyCluster(deps.multiSourceEngine, clusterId);
  if (!cluster) return { urls: [] };
  const urls = [cluster.primaryUrl, ...cluster.sources.map(({ sourceUrl }) => sourceUrl)];
  return { title: cluster.canonicalTitle, company: cluster.canonicalCompany, urls };
}

export interface AutoApplyStores {
  readonly hh: SqliteHhSessionRepository;
  readonly raise: SqliteHhRaiseRepository;
  readonly resumeEdits: SqliteResumeEditChoicesRepository;
  readonly letterTexts: SqliteLetterTextRepository;
  /** Очередь откликов, которые кандидат отправляет сам. */
  readonly manual: SqliteManualApplyRepository;
  readonly forms: SqliteQuestionnaireRepository;
}

export function openAutoApplyStores(app: FastifyInstance, deps: RouteDeps): AutoApplyStores {
  const options = { databasePath: deps.config.databasePath, encryptionKey: deps.config.dataEncryptionKey };
  const database = new DatabaseSync(deps.config.databasePath);
  const stores = {
    hh: new SqliteHhSessionRepository(options),
    raise: new SqliteHhRaiseRepository(options),
    resumeEdits: new SqliteResumeEditChoicesRepository(database, deps.config.dataEncryptionKey),
    letterTexts: new SqliteLetterTextRepository(database, deps.config.dataEncryptionKey),
    manual: new SqliteManualApplyRepository(database, deps.config.dataEncryptionKey),
    forms: new SqliteQuestionnaireRepository(database, deps.config.dataEncryptionKey),
  };
  app.addHook('onClose', async () => {
    stores.hh.close();
    stores.raise.close();
    database.close();
  });
  return stores;
}

export function createAutoApplyPorts(
  deps: RouteDeps,
  repository: SqliteCandidateAutomationRepository,
  actions: SqliteCandidateActionRepository,
  { hh, raise, resumeEdits, letterTexts, forms }: AutoApplyStores,
): AutoApplyPorts {
  const experienceMark = experienceMarkPerPass(deps);
  return {
    repository,
    actions,
    hh,
    plan: (candidateId) => planOf(deps, candidateId),
    refund: (candidateId, unitKey) => void deps.billingRepository?.releaseQuota(candidateId, QUOTA, unitKey),
    // B1012: без сверки с профилем письмо по правилу не уходит, откуда бы оно ни взялось.
    isLetterTrue: ({ candidateId, payload }) =>
      isLetterConfirmed(payload.letterText, payload.letterFacts) &&
      isQueuedLetterTrue({ ...deps, letterTexts }, candidateId, payload.clusterId, payload.letterText),
    // hh.ru: выдача и так берёт только подтверждённое; у приложения сверяется то, с которым выдали.
    isResumeTrue: (item, claimedAt) =>
      item.payload.platform === 'hh' ? claimedAt === undefined || isHhResumeTrue({ ...deps, hh }, item) : isQueuedResumeTrue({ ...deps, resumeEdits }, item, claimedAt),
    hasMandate: (candidateId) => hasAutoApplyMandate(deps.capabilityConsentStore, candidateId),
    isSignedOut: (candidateId) => hhSessionExpiry(raise, hh, candidateId).expired,
    applications: (candidateId) => deps.candidateStore.listApplications(candidateId),
    alreadySent: (candidateId, { payload }) =>
      deps.candidateStore.findSentApplication(candidateId, {
        clusterId: payload.clusterId,
        title: payload.title,
        urls: [payload.targetUrl],
      }) !== null,
    vacancyUrls: ({ payload }) => vacancyFactsOf(deps, payload.clusterId).urls,
    cardIds: ({ payload }) => {
      const cluster = resolvePoolVacancyCluster(deps.multiSourceEngine, payload.clusterId);
      return cluster ? cardRowIds(cluster) : [];
    },
    isOpenVacancy: (item) => isOpenVacancy(deps, item),
    isOtherVacancy: (item) => isOtherVacancy(deps, item),
    recordProblem: (item) => queuedRecordProblem(deps, item, repository.getSettings(item.candidateId).rules.roles),
    siteForm: ({ payload }) => siteFormOf(deps, payload.clusterId)?.url ?? null,
    awaitsAnswers: (item) => itemMissing({ deps, repository, forms }, item).length > 0,
    confirmedResumes: (candidateId, snapshot) => confirmedHhResumes({ ...deps, hh }, candidateId, snapshot, () => experienceMark(candidateId)),
    isResumeFresh: isHhResumeFresh,
    resumeFor: (snapshot, confirmed, vacancyId) => confirmedResumeForVacancy(deps, snapshot, confirmed, vacancyId),
    ownResume: (item, now) => autoApplyResume({ ...deps, resumeEdits }, item, now.toISOString()),
    markApplied: (candidateId, { applicationId, payload }, now) => {
      if (!applicationId) return;
      markApplicationApplied(deps.candidateStore, candidateId, applicationId, now.toISOString(), RECEIPTS[payload.platform]);
    },
  };
}
