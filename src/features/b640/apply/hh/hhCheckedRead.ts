import type { HhConfirmableResume, HhResumeContent, HhResumeSummary, HhResumeVisibility } from '../../../../../shared/hhCandidateSession';
import { invokeDesktopCommand } from '../../../../services/desktop/desktopBridge';
import type { HhResumeItem } from '../../../connections/hhSessionPoll';
import { readHhResumeContent, summaryOf } from './hhDesktop';
import { saveHhReading } from './hhSessionApi';

async function readVisibility(resumeId: string): Promise<HhResumeVisibility> {
  const visibility = await invokeDesktopCommand<string>('read_hh_resume_visibility', { resumeId });
  if (visibility !== 'visible' && visibility !== 'hidden') throw new Error('hh_resume_not_read');
  return visibility;
}

/**
 * Выбранное для ручного отклика: видимость сохраняется вместе с уже прочитанным текстом. `false` —
 * не вышло (в прежней сборке приложения этой команды нет): отклик идёт с одним текстом, как раньше.
 */
export function saveWithVisibility(resume: HhResumeContent): Promise<boolean> {
  return readVisibility(resume.id)
    .then((visibility) => saveHhReading({ resume, visibility }))
    .then(
      () => true,
      () => false,
    );
}

/**
 * B982: резюме для автооткликов — текст и видимость, прочитанные в окне hh.ru подряд. Не прочиталось
 * что-то одно — сервер не получает ничего, и отклик ждёт.
 */
export async function readResumeForAutoApply(
  item: Omit<HhResumeItem, 'url'>,
  listed?: readonly HhResumeItem[],
): Promise<readonly HhConfirmableResume[]> {
  const resume = await readHhResumeContent({ ...item, url: `https://hh.ru/resume/${item.id}` });
  const visibility = await readVisibility(item.id);
  return saveHhReading({ resume, visibility, ...(listed ? { resumes: listed.map(summaryOf) } : {}) });
}

/** Сервер ждёт свежего чтения этого резюме; `false` — не вышло, спросим в обычный срок. */
export function rereadForAutoApply(resume: HhResumeSummary): Promise<boolean> {
  return readResumeForAutoApply(resume).then(
    () => true,
    () => false,
  );
}
