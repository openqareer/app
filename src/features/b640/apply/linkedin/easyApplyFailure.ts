import { t } from '../../../../../shared/i18n/t';
import {
  logConnectorDiagnostic,
  openConnectorSession,
  showConnectorSession,
} from '../../../connections/connectorSession';
import {
  ProtectedRouteError,
  withLinkedInRoute,
} from '../../../connections/linkedinProtectedRoute';

/** Куда ведёт «Открыть LinkedIn»: вход, выбор языка или окно с вакансией как есть. */
export type EasyApplyWay = 'login' | 'language' | 'window';

export interface EasyApplyFailure {
  readonly text: string;
  readonly open?: EasyApplyWay;
  /** Форма осталась в окне: кандидат может отправить её там, и это нужно заметить. */
  readonly formOpen?: boolean;
}

const LOGIN_URL = 'https://www.linkedin.com/login';
const LANGUAGE_URL = 'https://www.linkedin.com/mypreferences/d/language';

/** Код отказа для исключения: канал не поднялся или команда приложения не ответила. */
export function easyApplyErrorCode(reason: unknown): string {
  return reason instanceof ProtectedRouteError ? reason.code : 'desktop_command_failed';
}

/** Отказ, после которого форма осталась открытой в окне LinkedIn. */
function openFormFailure(code: string | null, sending: boolean): EasyApplyFailure | null {
  switch (code) {
    case 'resume_lost':
      return {
        text: t(
          'Отклик не отправлен: в форме другое резюме. Выберите своё и отправьте в окне LinkedIn',
        ),
        open: 'window',
        formOpen: true,
      };
    case 'form_timeout':
    case 'too_many_steps':
      return {
        text: sending
          ? t('Не удалось убедиться, что отклик отправлен. Проверьте в окне LinkedIn')
          : t('Форма заполнена не до конца. Проверьте ответы в окне LinkedIn и отправьте там'),
        open: 'window',
        formOpen: true,
      };
    default:
      return null;
  }
}

/** Отказ до вакансии: окно LinkedIn занято, не открылось или открывать его пока нельзя. */
function notOpenedFailure(code: string | null): EasyApplyFailure | null {
  switch (code) {
    case 'apply_running':
      return { text: t('Предыдущий отклик в LinkedIn ещё заполняется. Подождите минуту') };
    case 'linkedin_job_budget_exhausted':
    case 'linkedin_detail_budget_exhausted':
    case 'linkedin_read_budget_exhausted':
      return {
        text: t(
          'Сегодня уже открыто много страниц LinkedIn. Откройте вакансию и отправьте отклик в ней',
        ),
      };
    case 'session_expired':
      return { text: t('Войдите в OpenQareer заново и повторите') };
    case 'bootstrap_unavailable':
    case 'bootstrap_invalid':
    case 'tunnel_start_failed':
    case 'navigate_failed':
    case 'session_window_missing':
    case 'session_window_not_opened':
      return {
        text: t('LinkedIn не открылся. Проверьте интернет и нажмите «Ответить в LinkedIn» ещё раз'),
      };
    default:
      return null;
  }
}

/** Что показать кандидату; `sending` — отказ после «Отправить в LinkedIn». */
export function easyApplyFailure(code: string | null, sending = false): EasyApplyFailure {
  const known = openFormFailure(code, sending) ?? notOpenedFailure(code);
  if (known) return known;
  switch (code) {
    case 'signed_out':
      return {
        text: t('Войдите в LinkedIn и нажмите «Ответить в LinkedIn» ещё раз'),
        open: 'login',
      };
    case 'captcha':
      return {
        text: t('LinkedIn просит проверку. Пройдите её и нажмите «Ответить в LinkedIn» ещё раз'),
        open: 'window',
      };
    case 'not_english':
      return {
        text: t('Выберите в LinkedIn английский язык и нажмите «Ответить в LinkedIn» ещё раз'),
        open: 'language',
      };
    case 'external_apply':
      return {
        text: t(
          'На эту вакансию откликаются на сайте компании. Откройте вакансию и отправьте отклик там',
        ),
      };
    case 'resume_unavailable':
      return { text: t('Не удалось собрать резюме. Попробуйте ещё раз.') };
    case 'job_closed':
      return { text: t('Вакансия в LinkedIn закрыта и больше не принимает отклики') };
    default:
      return {
        text: sending
          ? t('Отклик не отправился. Откройте вакансию и отправьте в ней')
          : t('Форма LinkedIn не заполнилась. Откройте вакансию и ответьте в ней'),
      };
  }
}

/** Окно LinkedIn по нажатию кандидата; открытую форму не перезагружает. Без вакансии и окна — вход. */
export async function openEasyApplyWindow(way: EasyApplyWay, jobId: string | null): Promise<void> {
  if (way === 'window' && (await showConnectorSession('linkedin'))) return;
  const url =
    way === 'login' || (way === 'window' && jobId === null)
      ? LOGIN_URL
      : way === 'language'
        ? LANGUAGE_URL
        : `https://www.linkedin.com/jobs/view/${jobId}/`;
  try {
    await withLinkedInRoute(() => openConnectorSession('linkedin', url));
  } catch {
    // Окно не открылось: строка с причиной и кнопкой остаётся на экране.
    logConnectorDiagnostic('linkedin-easy-apply', 'window_not_opened');
  }
}
