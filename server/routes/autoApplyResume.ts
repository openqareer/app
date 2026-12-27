import type { AutoApplyResume } from '../../shared/autoApply';
import type { CandidateAutomationQueueItem } from '../candidate/sqliteCandidateAutomationRepository';
import { letterFactSource } from '../domain/letterFreshness';
import { resolveRowVacancyCluster } from '../vacancies/poolVacancyCluster';
import type { RouteDeps } from './deps';
import { latestLetterApproval } from './letterApprovalRead';
import {
  attachApprovedResume,
  attachedGeneral,
  attachedVersion,
  hasAttachableResume,
  ResumeSnapshotError,
} from './letterApprovalResume';
import { readGeneralSnapshot } from './generalResume';
import { isComposedAfter, readyChoices } from './resumeComposed';
import { prepareVacancyLang } from './resumeDefaultLang';
import type { ResumeEditDeps } from './resumeEditRoutes';
import { currentMaster } from './resumeMaster';
import { isResumeOutdated } from './resumeOutdated';

/** Есть что приложить: без опыта работы в профиле автоотклик в LinkedIn не готовится. */
export function hasAutoApplyResume(deps: RouteDeps, candidateId: string): boolean {
  return hasAttachableResume(currentMaster(deps, candidateId).document);
}

/** Перевод резюме на язык вакансии собирается заранее: при выдаче задания модель не зовётся. */
export async function prepareAutoApplyResume(deps: ResumeEditDeps, candidateId: string, vacancyId: string): Promise<void> {
  const cluster = resolveRowVacancyCluster(deps.multiSourceEngine, vacancyId);
  if (cluster) await prepareVacancyLang(deps, candidateId, cluster);
}

function latestApproval(deps: RouteDeps, candidateId: string, vacancyId: string) {
  const facts = letterFactSource(deps.candidateStore.getSnapshot(candidateId));
  return latestLetterApproval(deps, candidateId, vacancyId, facts);
}

/** Письмо или резюме одобрили, когда отклик уже был у приложения: в форме стоит прежний файл. */
function isApprovedAfter(
  deps: RouteDeps,
  candidateId: string,
  approval: ReturnType<typeof latestApproval>,
  claimedAt: string,
): boolean {
  if (!approval) return false;
  const { documents } = deps.candidateStore.getSnapshot(candidateId);
  const resume = documents.find(({ id }) => id === approval.resume?.documentId);
  return approval.approvedAt > claimedAt || (resume?.createdAt ?? '') > claimedAt;
}

/**
 * B955: резюме, с которым уйдёт отклик, не расходится с профилем. На hh.ru уходит резюме hh.ru.
 * `claimedAt` — когда приложение получило файл: одобренное позже в форму уже не попадёт.
 */
export function isQueuedResumeTrue(
  deps: ResumeEditDeps,
  { candidateId, applicationId, payload }: CandidateAutomationQueueItem,
  claimedAt?: string,
): boolean {
  if (payload.platform === 'hh') return true;
  const approval = latestApproval(deps, candidateId, payload.clusterId);
  if (claimedAt && isApprovedAfter(deps, candidateId, approval, claimedAt)) return false;
  const attached = () =>
    applicationId ? (attachedVersion(deps, candidateId, applicationId) ?? attachedGeneral(deps, candidateId, applicationId)) : null;
  const resume = approval?.resume ?? attached();
  return !isResumeOutdated(deps, candidateId, resume) && !isComposedAfter(deps, candidateId, payload.clusterId, resume);
}

/**
 * B922: резюме автоотклика — одобренное кандидатом вместе с письмом, а у отклика, одобренного правилом,
 * собранное под вакансию так же, как при одобрении. Повтор возвращает тот же снимок. `null` — своего
 * резюме нет, и отклик не уходит: чужой файл из LinkedIn за кандидата не прикладываем.
 */
export function autoApplyResume(
  deps: ResumeEditDeps,
  { candidateId, applicationId, payload }: CandidateAutomationQueueItem,
  approvedAt: string,
): AutoApplyResume | null {
  const approved = latestApproval(deps, candidateId, payload.clusterId)?.resume;
  // Снимок пропал — отклик ждёт одобрения, а не уходит с другим резюме.
  if (approved?.kind === 'master' && !readGeneralSnapshot(deps, candidateId, approved.documentId)) return null;
  if (approved) return approved;
  const cluster = resolveRowVacancyCluster(deps.multiSourceEngine, payload.clusterId);
  if (!applicationId || !cluster) return null;
  try {
    const choices = readyChoices(deps, candidateId, cluster);
    return choices && attachApprovedResume(deps, candidateId, { applicationId, cluster, approvedAt, choices, resumeKind: 'targeted' });
  } catch (error) {
    if (error instanceof ResumeSnapshotError) return null;
    throw error;
  }
}
