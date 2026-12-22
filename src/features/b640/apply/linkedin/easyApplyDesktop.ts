import { invokeDesktopCommand } from '../../../../services/desktop/desktopBridge';
import type { AtsFile } from '../ats/atsFormTypes';
import { withLinkedInRoute } from '../../../connections/linkedinProtectedRoute';
import type { EasyApplyPayload } from './easyApplyModel';

export interface EasyApplyReport {
  /**
   * `ready` — форма заполнена до «Submit application»; `sent` — LinkedIn принял отклик после
   * подтверждения кандидата; `needs_candidate` — остались вопросы.
   */
  readonly outcome: 'ready' | 'sent' | 'needs_candidate' | 'failed';
  readonly failureCode: string | null;
  readonly missing: number;
  /** Файл резюме, который форма показывает выбранным. */
  readonly resumeFile?: string | null;
  /** Это одобренный кандидатом файл, загруженный в форму сейчас. */
  readonly resumeOurs?: boolean;
  /** Дата отправки по LinkedIn, когда отклик там уже есть. */
  readonly appliedAt?: string | null;
}

/** Ответы в форме Easy Apply в окне LinkedIn приложения; `submit` — только по нажатию кандидата. */
export async function runEasyApplyInSession(
  jobId: string,
  payload: EasyApplyPayload & {
    readonly submit: boolean;
    readonly resume?: AtsFile;
    /** B922: автоотклик — окно LinkedIn на экран не выводится. */
    readonly background?: boolean;
  },
): Promise<EasyApplyReport> {
  const report = await withLinkedInRoute(() =>
    invokeDesktopCommand<EasyApplyReport>('run_linkedin_easy_apply', {
      request: { jobId, ...payload },
    }),
  );
  if (!report) throw new Error('desktop_unavailable');
  return report;
}

/**
 * Только смотрит в открытое окно: ушёл ли отклик. Ничего не заполняет, не нажимает и не
 * поднимает канал — без окна отвечает `failed`.
 */
export async function checkEasyApplySent(jobId: string): Promise<EasyApplyReport> {
  const report = await invokeDesktopCommand<EasyApplyReport>('run_linkedin_easy_apply', {
    request: { jobId, fields: [], answers: [], watch: true },
  });
  if (!report) throw new Error('desktop_unavailable');
  return report;
}
