import type { ResumeEditChoices } from '../../shared/resumeVacancyEdits';
import { documentLang, isTranslated } from '../domain/resumeTranslation';
import { tailorResumeSlice } from '../domain/resumeVacancyEdits';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { resolveRowVacancyCluster } from '../vacancies/poolVacancyCluster';
import { shownResume, targetedSliceFor, vacancyLifting, type AttachedResume } from './letterApprovalResume';
import { withVacancyLang } from './resumeDefaultLang';
import type { ResumeEditDeps } from './resumeEditRoutes';
import { currentMaster } from './resumeMaster';

/** Решения для сборки; `null` — резюме на языке вакансии ещё не готово. */
export function readyChoices(
  deps: ResumeEditDeps,
  candidateId: string,
  cluster: VacancyCluster,
): ResumeEditChoices | null {
  const slice = targetedSliceFor(currentMaster(deps, candidateId), cluster);
  const stored = deps.resumeEdits.read(candidateId, cluster.id);
  const choices = withVacancyLang(deps, stored, slice, cluster);
  const { lang, translations = {} } = choices;
  if (!lang || lang === documentLang(slice.document)) return choices;
  return isTranslated(tailorResumeSlice(slice, choices, vacancyLifting(deps, candidateId, cluster, slice, choices)).document, lang, translations)
    ? choices
    : null;
}

/** Состав менял кандидат, а показанная ему версия собрана в другом: одобрить её нельзя. */
export function isOtherComposition(
  deps: ResumeEditDeps,
  candidateId: string,
  cluster: VacancyCluster,
  versionId: string,
  choices: ResumeEditChoices,
): boolean {
  if (!choices.composedAt) return false;
  const master = currentMaster(deps, candidateId);
  return shownResume(deps, candidateId, master, cluster, choices).id !== versionId;
}

/** После одобрения кандидат изменил состав: уйдёт только то, что он одобрит заново. */
export function isComposedAfter(
  deps: ResumeEditDeps,
  candidateId: string,
  vacancyId: string,
  resume: Pick<AttachedResume, 'kind' | 'versionId' | 'documentId'> | null | undefined,
): boolean {
  if (resume?.kind !== 'targeted' || !resume.versionId) return false;
  const cluster = resolveRowVacancyCluster(deps.multiSourceEngine, vacancyId);
  const composedAt = cluster && deps.resumeEdits.read(candidateId, cluster.id).composedAt;
  if (!composedAt) return false;
  const { documents } = deps.candidateStore.getSnapshot(candidateId);
  const approvedAt = documents.find(({ id }) => id === resume.documentId)?.createdAt ?? '';
  // Одобрить другой состав сервер не даёт: одобренное позже решения ему и отвечает.
  if (approvedAt > composedAt) return false;
  const choices = readyChoices(deps, candidateId, cluster);
  return !choices || isOtherComposition(deps, candidateId, cluster, resume.versionId, choices);
}
