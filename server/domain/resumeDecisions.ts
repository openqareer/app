import { createHash } from 'node:crypto';
import type { ResumeEditChoices } from '../../shared/resumeVacancyEdits';

const sorted = (record: Readonly<Record<string, string>> | undefined) =>
  Object.entries(record ?? {}).sort(([left], [right]) => (left < right ? -1 : 1));

/**
 * B990: что кандидат решил по этому резюме: правки, тексты, состав, названия проектов. Шаблон и переводы
 * сюда не входят, язык сверяется по самому файлу.
 */
export function decisionsMark(choices: ResumeEditChoices): string {
  const { cancelled, texts, composition, projectNames } = choices;
  const decisions = [[...cancelled].sort(), sorted(texts), composition ?? null, sorted(projectNames)];
  return createHash('sha256').update(JSON.stringify(decisions)).digest('base64url');
}

/** Решений нет и не было: версия, собранная до отметок, отвечает им. */
export const isUndecided = (choices: ResumeEditChoices): boolean =>
  !choices.composedAt &&
  !choices.composition &&
  choices.cancelled.length === 0 &&
  sorted(choices.texts).length === 0 &&
  sorted(choices.projectNames).length === 0;
