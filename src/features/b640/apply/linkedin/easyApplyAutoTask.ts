import type { AutoApplyResult, AutoApplyResume, LinkedinAutoApplyTask } from '../../../../../shared/autoApply';
import type { ApplicationQuestionnaire } from '../../../../../shared/applicationQuestionnaire';
import { loadAtsFacts, loadAtsResume } from '../ats/atsFacts';
import type { AtsFile } from '../ats/atsFormTypes';
import { getQuestionnaire } from '../data/questionnaireApi';
import { draftOf } from '../model/formModel';
import { sendEasyApplyInBackground } from './easyApplyAuto';
import { contactPayload, easyApplyPayload } from './easyApplyModel';

/** Откуда берутся ответы и резюме: те же источники, что у кнопки «Ответить в LinkedIn». */
export interface LinkedinTaskSources {
  readonly form: (vacancyId: string) => Promise<ApplicationQuestionnaire>;
  readonly resume: (vacancyId: string, approved: AutoApplyResume) => Promise<AtsFile | null>;
  readonly send: typeof sendEasyApplyInBackground;
}

const SOURCES: LinkedinTaskSources = {
  form: (vacancyId) => getQuestionnaire(vacancyId),
  async resume(vacancyId, approved) {
    const { fullName } = await loadAtsFacts();
    return loadAtsResume(vacancyId, approved, fullName ?? '');
  },
  send: (task) => sendEasyApplyInBackground(task),
};

/** Ответы и файл не загрузились: окно LinkedIn не открывалось, отклик повторится позже. */
const NOT_STARTED: AutoApplyResult = { outcome: 'failed', failureCode: 'not_started', submitted: false };

/**
 * B922: один автоотклик LinkedIn — контакты кандидата и его резюме. Вопрос работодателя
 * останавливает отклик и отдаёт его кандидату.
 */
export async function sendLinkedinTask(
  { jobId, vacancyId, resume }: LinkedinAutoApplyTask,
  maySend: () => Promise<boolean>,
  sources: LinkedinTaskSources = SOURCES,
): Promise<AutoApplyResult> {
  let form: ApplicationQuestionnaire;
  let file: AtsFile | null;
  try {
    form = await sources.form(vacancyId);
    file = await sources.resume(vacancyId, resume);
  } catch {
    return NOT_STARTED;
  }
  if (!file) return { outcome: 'failed', failureCode: 'resume_lost', submitted: false };
  const payload = contactPayload(easyApplyPayload(form.questions, draftOf(form)));
  return sources.send({ jobId, payload, resume: file, maySend });
}
