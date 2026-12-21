import {
  invokeDesktopCommand,
  isTauriEnvironment,
} from '../../../../services/desktop/desktopBridge';
import { getConnections } from '../../../coach/coachApi';
import {
  logConnectorDiagnostic,
  openConnectorSession,
} from '../../../connections/connectorSession';
import { withLinkedInRoute } from '../../../connections/linkedinProtectedRoute';
import { t } from '../../../../../shared/i18n/t';

/**
 * B802: «Применить» в приложении. Пишет приложение, в окне LinkedIn кандидата и только по его
 * нажатию; на сайте этого нет. Пока — только «О себе» (другие формы правки LinkedIn не изучены).
 */
export interface LinkedinApplyTarget {
  /** `<slug>` профиля из импорта: другой аккаунт приложение не правит. */
  readonly profile: string;
}

const LOGIN_URL = 'https://www.linkedin.com/login';
const FEED_URL = 'https://www.linkedin.com/feed/';
const ACCOUNT = /^linkedin\.com\/in\/([^/?#]+)/u;

/** `null` — кнопки «Применить» нет: сайт, приложение не умеет или неизвестно, чей это профиль. */
export async function readLinkedinApplyTarget(): Promise<LinkedinApplyTarget | null> {
  if (!isTauriEnvironment()) return null;
  try {
    const sections = await invokeDesktopCommand<readonly string[]>('linkedin_edit_sections');
    if (!sections?.includes('about')) return null;
    const connections = await getConnections();
    const account = connections.find(
      (item) => item.platform === 'linkedin' && item.status === 'connected',
    );
    const profile =
      account && 'account' in account ? ACCOUNT.exec(account.account ?? '')?.[1] : null;
    return profile ? { profile } : null;
  } catch {
    // Старое приложение без этой команды или сбой чтения: остаются «Скопировать» и «Выполнено».
    return null;
  }
}

interface EditReport {
  readonly outcome: 'applied' | 'failed';
  readonly failureCode?: string | null;
}

/** Код отказа; `null` — LinkedIn принял текст, и приложение прочитало его обратно. */
export async function applyLinkedinAbout(input: {
  readonly profile: string;
  readonly text: string;
  /** «О себе», как его прочитал импорт: другой текст в LinkedIn не заменяется. */
  readonly was: string;
}): Promise<string | null> {
  try {
    const report = await withLinkedInRoute(() =>
      invokeDesktopCommand<EditReport>('run_linkedin_edit', {
        request: { section: 'about', ...input },
      }),
    );
    if (!report) return 'desktop_unavailable';
    return report.outcome === 'applied' ? null : (report.failureCode ?? 'unknown');
  } catch {
    return 'unknown';
  }
}

export interface ApplyFailure {
  readonly text: string;
  /** `login` и `open` — окно LinkedIn, `import` — повторный импорт профиля. */
  readonly next: 'login' | 'open' | 'import';
}

export function applyFailure(code: string): ApplyFailure {
  switch (code) {
    case 'not_signed_in':
      return { text: t('Войдите в LinkedIn и нажмите «Применить» ещё раз'), next: 'login' };
    case 'captcha':
      return {
        text: t('LinkedIn просит проверку. Пройдите её и нажмите «Применить» ещё раз'),
        next: 'open',
      };
    case 'account_mismatch':
      return {
        text: t('В LinkedIn открыт другой профиль, не тот, что в вашем импорте'),
        next: 'open',
      };
    case 'changed_since_import':
      return {
        text: t('В LinkedIn этот раздел уже другой. Импортируйте профиль заново'),
        next: 'import',
      };
    case 'linkedin_window_open':
      return { text: t('Закройте окно LinkedIn и нажмите «Применить» ещё раз'), next: 'open' };
    case 'linkedin_busy':
      return {
        text: t('LinkedIn сейчас занят. Нажмите «Применить» ещё раз чуть позже'),
        next: 'open',
      };
    case 'check_pause':
      return {
        text: t('После проверки LinkedIn подождите до завтра или вставьте текст сами'),
        next: 'open',
      };
    case 'edit_limit':
      return { text: t('Изменений за сегодня достаточно. Продолжите позже'), next: 'open' };
    case 'text_too_long':
      return { text: t('Текст длиннее, чем принимает LinkedIn'), next: 'open' };
    case 'saved_unconfirmed':
    case 'no_confirmation':
    case 'not_kept':
      return {
        text: t('Не удалось убедиться, что текст сохранился. Проверьте раздел в LinkedIn'),
        next: 'open',
      };
    default:
      return {
        text: t('Не получилось внести текст. Скопируйте его и вставьте в LinkedIn'),
        next: 'open',
      };
  }
}

/** Окно LinkedIn по нажатию кандидата: вход и проверки проходит он сам. */
export async function showLinkedinToCandidate(next: 'login' | 'open'): Promise<void> {
  try {
    await withLinkedInRoute(() =>
      openConnectorSession('linkedin', next === 'login' ? LOGIN_URL : FEED_URL),
    );
  } catch {
    // No empty window: the failure line with its way forward stays on screen.
    logConnectorDiagnostic('linkedin-edit', 'window_not_opened');
  }
}
