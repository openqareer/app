import type { AutoApplyCheckResult, AutoApplyCheckTask } from '../../../../shared/autoApply';
import { HH_VPN_CHECK, isHhVpnCheck } from '../../../../shared/hhVpnCheck';
import { invokeDesktopCommand } from '../../../services/desktop/desktopBridge';
import { readSessionPage } from '../../connections/connectorSession';
import { noteHhFailure } from '../../connections/hhVpn';
import { withLinkedInRoute } from '../../connections/linkedinProtectedRoute';
import { NEGOTIATIONS_URL } from './hh/hhChatReading';
import { respondedVacancies } from './hh/hhChatParse';
import { ensureHhWindow } from './hh/hhWindow';

/** Чтение страниц площадок; отправить или нажать отсюда нечем. Подменяется в тестах. */
export interface CheckSources {
  hhWindow(): Promise<'ready' | 'signed_out'>;
  /** Что показывает страница вакансии hh.ru: код команды `look_hh_response`. */
  hhVacancy(vacancyId: string): Promise<string | null>;
  hhResponses(): Promise<string | null>;
  linkedinJob(jobId: string): Promise<string | null>;
}

const SOURCES: CheckSources = {
  hhWindow: ensureHhWindow,
  hhVacancy: (vacancyId) => invokeDesktopCommand<string>('look_hh_response', { vacancyId }),
  hhResponses: async () => {
    const page = await readSessionPage('hh', NEGOTIATIONS_URL);
    return page.ok && page.body ? page.body : null;
  },
  linkedinJob: (jobId) =>
    withLinkedInRoute(() => invokeDesktopCommand<string>('look_linkedin_application', { jobId })),
};

const unclear = (failureCode: string): AutoApplyCheckResult => ({ seen: 'unclear', failureCode });

/** Площадку не открывали: окно занято или страниц за день открыто достаточно. */
const isBusy = (code: string): boolean =>
  code === 'apply_running' || code === 'session_window_in_use' || code.endsWith('_budget_exhausted');

/** Площадка ждёт кандидата: отвечать «отклика нет» по такой странице нельзя. */
const STEPS: Readonly<Record<string, string>> = {
  captcha: 'captcha',
  not_signed_in: 'not_signed_in',
  signed_out: 'not_signed_in',
  not_english: 'not_english',
};

function undecided(code: string | null): AutoApplyCheckResult {
  if (!code) return unclear('look_failed');
  if (isBusy(code)) return { seen: 'busy' };
  return unclear(Object.hasOwn(STEPS, code) ? STEPS[code]! : code);
}

/**
 * Сначала страница вакансии, потом список откликов. «Не отправлен» — только когда кнопка
 * «Откликнуться» живая у вошедшего кандидата и в прочитанном списке этой вакансии тоже нет.
 */
async function checkHh(vacancyId: string, sources: CheckSources): Promise<AutoApplyCheckResult> {
  if ((await sources.hhWindow()) === 'signed_out') return unclear('not_signed_in');
  const code = await sources.hhVacancy(vacancyId);
  if (code === 'already_applied') return { seen: 'sent' };
  const verdict = undecided(code);
  if (verdict.seen === 'busy' || (code && Object.hasOwn(STEPS, code))) return verdict;
  const list = await sources.hhResponses();
  const responded = list ? respondedVacancies(list) : null;
  if (responded?.has(vacancyId)) return { seen: 'sent' };
  return code === 'can_open' && responded ? { seen: 'not_sent' } : verdict;
}

async function checkLinkedin(jobId: string, sources: CheckSources): Promise<AutoApplyCheckResult> {
  const code = await sources.linkedinJob(jobId);
  if (code === 'applied_before' || code === 'already_sent') return { seen: 'sent' };
  return code === 'not_applied' ? { seen: 'not_sent' } : undecided(code);
}

/** B922: есть ли отклик на площадке. Только читает; любой сбой — «неясно», а не «не отправлен». */
export async function checkAutoApply(
  { platform, postingId }: AutoApplyCheckTask,
  sources: CheckSources = SOURCES,
): Promise<AutoApplyCheckResult> {
  try {
    return await (platform === 'hh' ? checkHh(postingId, sources) : checkLinkedin(postingId, sources));
  } catch (reason: unknown) {
    if (!isHhVpnCheck(reason)) return unclear('look_failed');
    // Проверку VPN не обходим: hh.ru ждёт, пока кандидат выключит VPN.
    noteHhFailure(reason);
    return unclear(HH_VPN_CHECK);
  }
}
