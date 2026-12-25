import { isBuiltVersion, type StoredResumeVersion } from './resumeVersions';

const targetOf = (version: StoredResumeVersion): string =>
  JSON.stringify([version.title, version.requirements]);

/**
 * B801: правка, язык или новое резюме дают новую версию для той же вакансии, и в «Профиле» вакансия
 * стояла несколько раз. Остаётся последняя одобренная, а пока её нет — последний собранный черновик
 * (B952); отправленные и черновики, созданные кандидатом, не сводятся.
 * Прежние версии не хранят вакансию: их цель — название и требования, снятые с неё дословно.
 * Список — от новых к старым.
 */
export function latestPerVacancy(
  versions: readonly StoredResumeVersion[],
): readonly StoredResumeVersion[] {
  const approved = versions.filter(({ status }) => status === 'approved');
  const approvedVacancies = new Set(approved.map(({ vacancyId }) => vacancyId));
  const legacyTargets = new Set(approved.filter(({ vacancyId }) => !vacancyId).map(targetOf));
  const seenVacancies = new Set<string>();
  const seenTargets = new Set<string>();
  return versions.filter((version) => {
    const builtDraft = version.status === 'draft' && isBuiltVersion(version);
    if (version.status !== 'approved' && !builtDraft) return true;
    const target = targetOf(version);
    if (builtDraft && (legacyTargets.has(target) || (version.vacancyId && approvedVacancies.has(version.vacancyId))))
      return false;
    const repeated = version.vacancyId
      ? seenVacancies.has(version.vacancyId)
      : seenTargets.has(target);
    if (version.vacancyId) seenVacancies.add(version.vacancyId);
    seenTargets.add(target);
    return !repeated;
  });
}
