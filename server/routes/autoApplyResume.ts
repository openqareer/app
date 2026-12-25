import type { AutoApplyResume } from '../../shared/autoApply';
import type { CandidateAutomationQueueItem } from '../candidate/sqliteCandidateAutomationRepository';
import { letterFactSource } from '../domain/letterFreshness';
import { documentLang, isTranslated } from '../domain/resumeTranslation';
import { tailorResumeSlice } from '../domain/resumeVacancyEdits';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { resolveRowVacancyCluster } from '../vacancies/poolVacancyCluster';
import type { ResumeEditChoices } from '../../shared/resumeVacancyEdits';
import type { RouteDeps } from './deps';
import { latestLetterApproval } from './letterApprovalRead';
import {
  attachApprovedResume,
  hasAttachableResume,
  ResumeSnapshotError,
  targetedSliceFor,
} from './letterApprovalResume';
import { readGeneralSnapshot } from './generalResume';
import { prepareVacancyLang, withVacancyLang } from './resumeDefaultLang';
import type { ResumeEditDeps } from './resumeEditRoutes';
import { currentMaster } from './resumeMaster';

/** Есть что приложить: без опыта работы в профиле автоотклик в LinkedIn не готовится. */
export function hasAutoApplyResume(deps: RouteDeps, candidateId: string): boolean {
  return hasAttachableResume(currentMaster(deps, candidateId).document);
}

/** Перевод резюме на язык вакансии собирается заранее: при выдаче задания модель не зовётся. */
export async function prepareAutoApplyResume(deps: ResumeEditDeps, candidateId: string, vacancyId: string): Promise<void> {
  const cluster = resolveRowVacancyCluster(deps.multiSourceEngine, vacancyId);
  if (cluster) await prepareVacancyLang(deps, candidateId, cluster);
}

/** Решения для сборки; `null` — резюме на языке вакансии ещё не готово. */
function readyChoices(deps: ResumeEditDeps, candidateId: string, cluster: VacancyCluster): ResumeEditChoices | null {
  const slice = targetedSliceFor(currentMaster(deps, candidateId), cluster);
  const choices = withVacancyLang(deps, deps.resumeEdits.read(candidateId, cluster.id), slice, cluster);
  const { lang, translations = {} } = choices;
  if (!lang || lang === documentLang(slice.document)) return choices;
  return isTranslated(tailorResumeSlice(slice, choices).document, lang, translations) ? choices : null;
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
  const facts = letterFactSource(deps.candidateStore.getSnapshot(candidateId));
  const approved = latestLetterApproval(deps, candidateId, payload.clusterId, facts)?.resume;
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
