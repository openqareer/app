import type { AutoApplyResult } from '../../../../../shared/autoApply';
import type { AtsFile } from '../ats/atsFormTypes';
import { runEasyApplyInSession, type EasyApplyReport } from './easyApplyDesktop';
import { easyApplyErrorCode } from './easyApplyFailure';
import type { EasyApplyPayload } from './easyApplyModel';

export interface EasyApplyAutoTask {
  readonly jobId: string;
  readonly payload: EasyApplyPayload;
  /** Резюме кандидата под эту вакансию: с другим файлом отклик не уходит. */
  readonly resume: AtsFile;
  /** Сервер ещё раз разрешает отправку: согласие, пауза и правило могли измениться. */
  readonly maySend: () => Promise<boolean>;
}

/** Исход, при котором «Submit application» уже могли нажать: сам такой отклик не повторяется. */
const UNKNOWN: AutoApplyResult = { outcome: 'failed', failureCode: 'no_confirmation' };
/** «Submit application» точно не нажимали. */
const failed = (failureCode: string): AutoApplyResult => ({ outcome: 'failed', failureCode, submitted: false });

/** Коды команды приложения → общие коды автоотклика. */
const COMMON_CODES: Readonly<Record<string, string>> = {
  job_closed: 'vacancy_closed',
  already_sent: 'already_applied',
  signed_out: 'not_signed_in',
  // Окно открыл сам кандидат: отклик подождёт своей очереди.
  session_window_in_use: 'apply_running',
  form_timeout: 'form_incomplete',
  too_many_steps: 'form_incomplete',
  // LinkedIn не открылся или страниц за день открыто достаточно: отклик подождёт.
  session_window_not_opened: 'not_started',
  session_window_missing: 'not_started',
  navigate_failed: 'not_started',
  tunnel_start_failed: 'not_started',
  bootstrap_unavailable: 'not_started',
  bootstrap_invalid: 'not_started',
  session_expired: 'not_started',
  desktop_command_failed: 'not_started',
  linkedin_job_budget_exhausted: 'not_started',
  linkedin_detail_budget_exhausted: 'not_started',
  linkedin_read_budget_exhausted: 'not_started',
};

/** Команда отказала до «Submit application», хотя её просили отправить. */
const REFUSED_BEFORE_SUBMIT: ReadonlySet<string> = new Set([
  'apply_running',
  'resume_lost',
  'session_window_in_use',
]);

const commonCode = (code: string | null): string => {
  const known = code ?? 'form_incomplete';
  return Object.hasOwn(COMMON_CODES, known) ? COMMON_CODES[known]! : known;
};

/** Форма только заполнялась: что бы ни случилось, отклик не ушёл. */
function notFilled(report: EasyApplyReport): AutoApplyResult {
  if (report.outcome === 'sent') return failed('already_applied');
  if (report.outcome === 'needs_candidate') return failed('questionnaire_required');
  return failed(commonCode(report.failureCode));
}

function submitted(report: EasyApplyReport): AutoApplyResult {
  if (report.outcome === 'sent') return { outcome: 'sent' };
  // Форма изменилась, и приложение её снова только показало.
  if (report.outcome === 'ready') return failed('form_incomplete');
  // Вопрос появился уже после заполнения. После нажатия приложение так не отвечает.
  if (report.outcome === 'needs_candidate') return failed('questionnaire_required');
  const code = report.failureCode ?? '';
  return REFUSED_BEFORE_SUBMIT.has(code) ? failed(commonCode(code)) : UNKNOWN;
}

/**
 * B922: отклик Easy Apply без окна на экране — те же два шага, что и по нажатию кандидата: сначала
 * форма заполняется до «Submit application», потом эта же форма отправляется.
 */
export async function sendEasyApplyInBackground(
  { jobId, payload, resume, maySend }: EasyApplyAutoTask,
  run: typeof runEasyApplyInSession = runEasyApplyInSession,
): Promise<AutoApplyResult> {
  const request = { ...payload, background: true, resume };
  const isAllowed = () => maySend().catch(() => false);
  // LinkedIn забирает файл уже при заполнении: разрешение нужно и до него.
  if (!(await isAllowed())) return failed('not_started');
  let filled: EasyApplyReport;
  try {
    filled = await run(jobId, { ...request, submit: false });
  } catch (error: unknown) {
    return failed(commonCode(easyApplyErrorCode(error)));
  }
  if (filled.outcome !== 'ready') return notFilled(filled);
  // Форма взяла другой файл: с чужим резюме отклик сам не уходит.
  if (!filled.resumeOurs) return failed('resume_lost');
  // Нет ответа — нет и разрешения: отклик вернётся в очередь.
  if (!(await isAllowed())) return failed('not_started');
  try {
    return submitted(await run(jobId, { ...request, submit: true }));
  } catch {
    return UNKNOWN;
  }
}
