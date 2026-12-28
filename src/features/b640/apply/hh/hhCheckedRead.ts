import type { HhConfirmableResume, HhResumeSummary } from '../../../../../shared/hhCandidateSession';
import { invokeDesktopCommand } from '../../../../services/desktop/desktopBridge';
import type { HhResumeItem } from '../../../connections/hhSessionPoll';
import { readHhResumeContent, summaryOf } from './hhDesktop';
import { saveHhReading } from './hhSessionApi';

/**
 * B982: резюме для автооткликов — текст и видимость, прочитанные в окне hh.ru подряд. Не прочиталось
 * что-то одно — сервер не получает ничего, и отклик ждёт.
 */
export async function readResumeForAutoApply(
  item: Omit<HhResumeItem, 'url'>,
  listed?: readonly HhResumeItem[],
): Promise<readonly HhConfirmableResume[]> {
  const resume = await readHhResumeContent({ ...item, url: `https://hh.ru/resume/${item.id}` });
  const visibility = await invokeDesktopCommand<string>('read_hh_resume_visibility', { resumeId: item.id });
  if (visibility !== 'visible' && visibility !== 'hidden') throw new Error('hh_resume_not_read');
  return saveHhReading({ resume, visibility, ...(listed ? { resumes: listed.map(summaryOf) } : {}) });
}

/** Сервер ждёт свежего чтения этого резюме; `false` — не вышло, спросим в обычный срок. */
export function rereadForAutoApply(resume: HhResumeSummary): Promise<boolean> {
  return readResumeForAutoApply(resume).then(
    () => true,
    () => false,
  );
}
