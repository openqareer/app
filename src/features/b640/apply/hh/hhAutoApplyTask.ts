import { AUTO_APPLY_NOT_SENT, AUTO_APPLY_WITHOUT_LETTER, type HhAutoApplyTask } from '../../../../../shared/autoApply';
import { HH_VPN_CHECK, isHhVpnCheck } from '../../../../../shared/hhVpnCheck';
import { invokeDesktopCommand } from '../../../../services/desktop/desktopBridge';
import { noteHhFailure, noteHhRead } from '../../../connections/hhVpn';
import type { HhDesktopReport } from './hhDesktop';
import { hideHhWindow } from './hhPersonWindow';
import { noteVpnOnScreen } from './hhVpnScreen';
import { ensureHhWindow } from './hhWindow';

/** `submitted: false` — страница вакансии не открывалась. */
export type HhAutoReport = HhDesktopReport & { readonly submitted?: false };

const NOT_STARTED: HhAutoReport = { outcome: 'failed', failureCode: 'not_started' };

/** Форма заполнена и ждёт отправки. */
type FilledReport = HhDesktopReport | { readonly outcome: 'ready' };

const VPN_NOT_SENT: HhAutoReport = { outcome: 'failed', failureCode: HH_VPN_CHECK, submitted: false };

/** Проверка VPN до нажатия отправки: на hh.ru ничего не ушло. */
function vpnBeforeSubmit(reason: unknown): HhAutoReport {
  if (!isHhVpnCheck(reason)) throw reason;
  return VPN_NOT_SENT;
}

/**
 * Окно осталось на проверке, а команда ничего не нажимала: отклик ждёт кандидата, а не повторяется
 * сам. Где исход неизвестен, он таким и остаётся.
 */
async function checkedByScreen<Report extends FilledReport>(report: Report): Promise<Report | HhAutoReport> {
  if (report.outcome !== 'failed' || !(await noteVpnOnScreen())) return report;
  const code = report.failureCode ?? '';
  return code === 'apply_running' || AUTO_APPLY_NOT_SENT.has(code) ? VPN_NOT_SENT : report;
}

/** После нажатия отправки проверка VPN не отменяет отклик: он мог дойти. */
function vpnAfterSubmit(reason: unknown): FilledReport {
  if (!isHhVpnCheck(reason)) throw reason;
  return { outcome: 'failed', failureCode: 'no_confirmation' };
}

/**
 * B922: автоотклик hh.ru. Сервер сверяет согласие, паузу и правило дважды: перед «Откликнуться»,
 * потому что hh.ru иногда принимает отклик без формы, и перед отправкой заполненной формы. Нет
 * ответа сервера — нет и разрешения.
 */
export async function sendHhTask(
  { vacancyId, resumeId, resumeTitle, letter }: HhAutoApplyTask,
  maySend: () => Promise<boolean>,
): Promise<HhAutoReport> {
  const input = { vacancyId, resumeId, letter, ...(resumeTitle ? { uniqueResumeTitle: resumeTitle } : {}) };
  const run = async (phase: 'fill' | 'submit'): Promise<FilledReport> => {
    const report = await invokeDesktopCommand<FilledReport>('run_hh_apply', { request: { ...input, phase } }).catch(
      (reason: unknown) => {
        noteHhFailure(reason);
        throw reason;
      },
    );
    if (!report) throw new Error('desktop_unavailable');
    return report;
  };
  const isAllowed = () => maySend().catch(() => false);
  let filled: FilledReport;
  try {
    if ((await ensureHhWindow()) === 'signed_out') {
      return { outcome: 'failed', failureCode: 'not_signed_in', submitted: false };
    }
    await hideHhWindow();
    if (!(await isAllowed())) return NOT_STARTED;
    filled = await run('fill');
  } catch (reason: unknown) {
    return vpnBeforeSubmit(reason);
  }
  // Заполнил или отправил — значит hh.ru открылся.
  if (filled.outcome !== 'failed') noteHhRead();
  // Отклик ушёл уже при открытии: форму hh.ru показывает не всегда.
  if (filled.outcome === 'sent') return { ...filled, failureCode: AUTO_APPLY_WITHOUT_LETTER };
  if (filled.outcome !== 'ready') return checkedByScreen(filled);
  if (!(await isAllowed())) return NOT_STARTED;
  const sent = await checkedByScreen(await run('submit').catch(vpnAfterSubmit));
  return sent.outcome === 'ready' ? { outcome: 'failed', failureCode: 'no_confirmation' } : sent;
}
