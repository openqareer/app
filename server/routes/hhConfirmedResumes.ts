import type { HhResumeSnapshot } from '../../shared/hhCandidateSession';
import type { CandidateAutomationQueueItem } from '../candidate/sqliteCandidateAutomationRepository';
import type { SqliteHhSessionRepository } from '../candidate/sqliteHhSessionRepository';
import { autoAttemptId } from '../domain/autoApply';
import {
  confirmedHhResumeIds,
  profileExperienceMark,
  type HhConfirmationInput,
} from '../domain/hhResumeConfirmation';
import type { RouteDeps } from './deps';
import { resumesForVacancy, withoutOtherCopies } from './hhVacancyResume';
import { currentMaster } from './resumeMaster';

export type HhConfirmationDeps = RouteDeps & { readonly hh: SqliteHhSessionRepository };

export function experienceMarkOf(deps: RouteDeps, candidateId: string): string {
  return profileExperienceMark(deps.config.dataEncryptionKey, currentMaster(deps, candidateId).document.experience);
}

export function hhConfirmationInput(
  deps: HhConfirmationDeps,
  candidateId: string,
  snapshot: HhResumeSnapshot,
): HhConfirmationInput {
  return {
    key: deps.config.dataEncryptionKey,
    snapshot,
    confirmations: deps.hh.resumeConfirmations(candidateId),
    experienceMark: () => experienceMarkOf(deps, candidateId),
  };
}

export function confirmedHhResumes(
  deps: HhConfirmationDeps,
  candidateId: string,
  snapshot: HhResumeSnapshot,
  experienceMark: () => string = () => experienceMarkOf(deps, candidateId),
): ReadonlySet<string> {
  return confirmedHhResumeIds({ ...hhConfirmationInput(deps, candidateId, snapshot), experienceMark });
}

/**
 * Одна выдача перебирает всю очередь без пауз, и профиль за это время не меняется: опыт читается один
 * раз. После любого ожидания он читается заново.
 */
export function experienceMarkPerPass(deps: RouteDeps): (candidateId: string) => string {
  const marks = new Map<string, string>();
  return (candidateId) => {
    const known = marks.get(candidateId);
    if (known !== undefined) return known;
    const mark = experienceMarkOf(deps, candidateId);
    marks.set(candidateId, mark);
    queueMicrotask(() => marks.delete(candidateId));
    return mark;
  };
}

/** Общий выбор кандидата; у копии под другую вакансию это её исходное резюме. */
function commonChoice({ selected, copies }: HhResumeSnapshot): string | undefined {
  const copy = Object.values(copies ?? {}).find(({ copyId }) => copyId !== undefined && copyId === selected?.id);
  return copy?.sourceId ?? selected?.id;
}

/** Выбранное кандидатом резюме не подтверждено: другим, хоть и подтверждённым, его не заменяем. */
export function isChoiceUnconfirmed(snapshot: HhResumeSnapshot, confirmed: ReadonlySet<string>): boolean {
  const chosen = commonChoice(snapshot);
  return chosen !== undefined && !confirmed.has(chosen) && snapshot.resumes.some(({ id }) => id === chosen);
}

/**
 * B982: снимок, где `selected` — лучшее для вакансии из подтверждённых резюме; `null` — отклик ждёт
 * кандидата. Список остаётся полным: по нему видно, что заголовок у резюме не единственный.
 */
export function confirmedResumeForVacancy(
  deps: Pick<RouteDeps, 'multiSourceEngine'>,
  snapshot: HhResumeSnapshot,
  confirmed: ReadonlySet<string>,
  vacancyId: string,
): HhResumeSnapshot | null {
  // Кандидат сам выбрал под эту вакансию другое резюме: подтверждённым его не подменяем.
  const chosen = snapshot.choices?.[vacancyId];
  if (chosen && !confirmed.has(chosen) && snapshot.resumes.some(({ id }) => id === chosen)) return null;
  if (!(chosen && confirmed.has(chosen)) && isChoiceUnconfirmed(snapshot, confirmed)) return null;
  const usable = withoutOtherCopies(
    {
      ...snapshot,
      resumes: snapshot.resumes.filter(({ id }) => confirmed.has(id)),
      selected: snapshot.selected && confirmed.has(snapshot.selected.id) ? snapshot.selected : null,
    },
    vacancyId,
  );
  const [first] = usable.resumes;
  if (!first) return null;
  const { selected } = resumesForVacancy(deps, usable, vacancyId, new Set());
  const isUsable = selected !== null && usable.resumes.some(({ id }) => id === selected.id);
  return { ...snapshot, selected: isUsable ? selected : { id: first.id, title: first.title, text: '' } };
}

/** Отклик уже у приложения: резюме, с которым его выдали, всё ещё подтверждено. */
export function isHhResumeTrue(deps: HhConfirmationDeps, { id, candidateId }: CandidateAutomationQueueItem): boolean {
  const attempt = deps.hh.getAttempt(candidateId, autoAttemptId(id));
  const snapshot = deps.hh.getSnapshot(candidateId);
  return attempt !== null && snapshot !== null && confirmedHhResumes(deps, candidateId, snapshot).has(attempt.resumeId);
}
