import { AUTO_APPLY_WITHOUT_LETTER, type HhAutoApplyTask } from '../../../../../shared/autoApply';
import { invokeDesktopCommand } from '../../../../services/desktop/desktopBridge';
import type { HhDesktopReport } from './hhDesktop';
import { hideHhWindow } from './hhPersonWindow';
import { ensureHhWindow } from './hhWindow';

/** `submitted: false` — страница вакансии не открывалась. */
export type HhAutoReport = HhDesktopReport & { readonly submitted?: false };

const NOT_STARTED: HhAutoReport = { outcome: 'failed', failureCode: 'not_started' };

/** Форма заполнена и ждёт отправки. */
type FilledReport = HhDesktopReport | { readonly outcome: 'ready' };

/**
 * B922: автоотклик hh.ru. Сервер сверяет согласие, паузу и правило дважды: перед «Откликнуться»,
 * потому что hh.ru иногда принимает отклик без формы, и перед отправкой заполненной формы. Нет
 * ответа сервера — нет и разрешения.
 */
export async function sendHhTask(
  { vacancyId, resumeId, resumeTitle, letter }: HhAutoApplyTask,
  maySend: () => Promise<boolean>,
): Promise<HhAutoReport> {
  if ((await ensureHhWindow()) === 'signed_out') {
    return { outcome: 'failed', failureCode: 'not_signed_in', submitted: false };
  }
  await hideHhWindow();
  const input = { vacancyId, resumeId, letter, ...(resumeTitle ? { uniqueResumeTitle: resumeTitle } : {}) };
  const run = async (phase: 'fill' | 'submit'): Promise<FilledReport> => {
    const report = await invokeDesktopCommand<FilledReport>('run_hh_apply', { request: { ...input, phase } });
    if (!report) throw new Error('desktop_unavailable');
    return report;
  };
  const isAllowed = () => maySend().catch(() => false);
  if (!(await isAllowed())) return NOT_STARTED;
  const filled = await run('fill');
  // Отклик ушёл уже при открытии: форму hh.ru показывает не всегда.
  if (filled.outcome === 'sent') return { ...filled, failureCode: AUTO_APPLY_WITHOUT_LETTER };
  if (filled.outcome !== 'ready') return filled;
  if (!(await isAllowed())) return NOT_STARTED;
  const sent = await run('submit');
  return sent.outcome === 'ready' ? { outcome: 'failed', failureCode: 'no_confirmation' } : sent;
}
