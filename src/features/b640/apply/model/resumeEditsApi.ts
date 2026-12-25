import type { ResumeTemplate } from '../../../../../shared/resumeBuilder/model';
import type {
  ResumeEditDecision,
  ResumeEditsState,
} from '../../../../../shared/resumeVacancyEdits';
import { apiFetch, readDataObject } from '../../../coach/apiClient';

const pathOf = (vacancyId: string) =>
  `/api/v1/candidate/vacancies/${encodeURIComponent(vacancyId)}/resume-edits`;

/** Правки резюме под вакансию с решениями кандидата (B785). */
export async function getResumeEdits(
  vacancyId: string,
  signal?: AbortSignal,
): Promise<ResumeEditsState> {
  return readDataObject<ResumeEditsState>(await apiFetch(pathOf(vacancyId), { signal }));
}

export async function decideResumeEdit(
  vacancyId: string,
  decision: ResumeEditDecision,
): Promise<ResumeEditsState> {
  const response = await apiFetch(pathOf(vacancyId), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(decision),
  });
  return readDataObject<ResumeEditsState>(response);
}

let saving: Promise<unknown> = Promise.resolve();

/** Шаблоны сохраняются по очереди: останется последний выбранный (B975). */
export function saveResumeTemplate(vacancyId: string, template: ResumeTemplate): Promise<void> {
  const saved = saving.then(async () => {
    await decideResumeEdit(vacancyId, { action: 'template', template });
  });
  saving = saved.catch(() => undefined);
  return saved;
}

/** Файл отклика просят после того, как выбор шаблона дошёл до сервера. */
export async function templateSaved(): Promise<void> {
  await saving;
}
