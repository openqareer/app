import { t } from '../../../../../shared/i18n/t';
import { useState } from 'react';
import { isTauriEnvironment } from '../../../../services/desktop/desktopBridge';
import { Button, ResultLine, StatusLine } from '../../kit';
import type { ApprovedVacancyLetterResult } from '../../../vacancies/vacancyLetterApi';
import { loadAtsFacts, loadAtsResume } from '../ats/atsFacts';
import { runEasyApplyInSession, type EasyApplyReport } from './easyApplyDesktop';
import { useSentWatch } from './sentWatch';
import { linkedinJobId, type EasyApplyPayload } from './easyApplyModel';

export type EasyApplyState =
  | { readonly kind: 'idle' | 'filling' | 'sending' }
  | {
      readonly kind: 'done' | 'error';
      readonly text: string;
      readonly outcome?: EasyApplyReport['outcome'];
    };

/** Какой файл резюме уйдёт: наш одобренный или тот, что оставил LinkedIn. */
export function resumeNote(
  report: Pick<EasyApplyReport, 'resumeFile' | 'resumeOurs'>,
  approved: boolean,
): string {
  if (!report.resumeFile) return t('Какой файл резюме уйдёт, проверьте в окне LinkedIn');
  const file = report.resumeFile;
  if (report.resumeOurs) return t('Резюме в форме — «{file}», одобренное вами', { file });
  return approved
    ? t('LinkedIn приложит «{file}», а не одобренное вами резюме', { file })
    : t('Резюме под вакансию не одобрено: LinkedIn приложит «{file}»', { file });
}

/** Что текст говорит кандидату; `sending` — ответ на «Отправить в LinkedIn». */
export function easyApplyText(report: EasyApplyReport, sending = false, resume = ''): string {
  if (report.outcome === 'sent') return t('Отклик отправлен в LinkedIn');
  if (report.outcome === 'ready')
    return resume
      ? t(
          'Ответы в форме LinkedIn. {resume}. Проверьте всё в окне LinkedIn и нажмите «Отправить в LinkedIn»',
          { resume },
        )
      : t('Ответы в форме LinkedIn. Проверьте их в окне LinkedIn и нажмите «Отправить в LinkedIn»');
  if (report.outcome === 'needs_candidate') {
    return t(
      'Ответы в форме LinkedIn. Осталось {missing, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}} — ответьте в окне LinkedIn и отправьте',
      { missing: report.missing },
    );
  }
  return sending
    ? t('Отклик не отправился. Откройте вакансию и отправьте в ней')
    : t('Форма LinkedIn не заполнилась. Откройте вакансию и ответьте в ней');
}

/** Следующее действие: заполнить форму или, когда она готова, отправить её. */
export function easyApplyAction(state: EasyApplyState): 'fill' | 'send' {
  return state.kind === 'done' && state.outcome === 'ready' ? 'send' : 'fill';
}

/** Форма ждёт кандидата в окне: «Submit application» он может нажать прямо там. */
export function watchesWindow(state: EasyApplyState): boolean {
  return (
    state.kind === 'done' && (state.outcome === 'ready' || state.outcome === 'needs_candidate')
  );
}

export function EasyApplyLine({ state }: { readonly state: EasyApplyState }) {
  if (state.kind === 'done' && state.outcome !== 'sent') return <ResultLine text={state.text} />;
  if (state.kind === 'error') return <StatusLine state="err" text={state.text} />;
  return null;
}

/** Резюме, одобренное кандидатом вместе с письмом. */
export interface EasyApplyResumeSource {
  readonly vacancyId: string;
  readonly approved: ApprovedVacancyLetterResult['resume'] | null;
}

/** Одобренное резюме файлом; не собралось — отклик идёт без него, и кабинет скажет, что уйдёт. */
async function approvedFile({ vacancyId, approved }: EasyApplyResumeSource) {
  if (!approved) return null;
  try {
    const { fullName } = await loadAtsFacts();
    return await loadAtsResume(vacancyId, approved, fullName ?? '');
  } catch {
    return null;
  }
}

interface EasyApplyFillProps {
  readonly resume: EasyApplyResumeSource;
  readonly url: string | null;
  readonly payload: () => EasyApplyPayload;
  readonly primary: boolean;
  /** LinkedIn принял отклик: отметить его отправленным. */
  readonly onSent: (appliedAt?: string) => void;
  /** LinkedIn на странице вакансии пишет, что отклики не принимают. */
  readonly onClosed?: () => void;
}

const FAILED: EasyApplyReport = { outcome: 'failed', failureCode: null, missing: 0 };

/**
 * B641: «Ответить в LinkedIn» — в .app ответы попадают в форму Easy Apply; когда форма готова,
 * «Отправить в LinkedIn» нажимает в ней «Submit application» по подтверждению кандидата.
 */
export function useEasyApplyFill(props: EasyApplyFillProps) {
  const { url, payload, primary, onSent, onClosed, resume } = props;
  const [state, setState] = useState<EasyApplyState>({ kind: 'idle' });
  // Приложил ли LinkedIn наш файл при заполнении: только тогда отправка требует именно его.
  const [attached, setAttached] = useState(false);
  const jobId = isTauriEnvironment() ? linkedinJobId(url) : null;
  const action = easyApplyAction(state);
  function run(id: string, submit: boolean) {
    setState({ kind: submit ? 'sending' : 'filling' });
    const report = (value: EasyApplyReport) => {
      if (!submit) setAttached(Boolean(value.resumeOurs));
      setState({
        kind: value.outcome === 'failed' ? 'error' : 'done',
        outcome: value.outcome,
        text: easyApplyText(value, submit, resumeNote(value, Boolean(resume.approved))),
      });
      if (value.outcome === 'sent') onSent(value.appliedAt ?? undefined);
      if (value.failureCode === 'job_closed') onClosed?.();
    };
    const answers = payload();
    // При отправке прикладываем файл, только если кандидат видел его принятым.
    (submit && !attached ? Promise.resolve(null) : approvedFile(resume))
      .then((file) =>
        runEasyApplyInSession(id, { ...answers, submit, ...(file ? { resume: file } : {}) }),
      )
      .then(report)
      .catch(() => report(FAILED));
  }
  // «Submit application» есть и в самом окне LinkedIn: нажатое там тоже отмечаем.
  useSentWatch(watchesWindow(state) ? jobId : null, (appliedAt) => {
    setState({ kind: 'done', outcome: 'sent', text: t('Отклик отправлен в LinkedIn') });
    onSent(appliedAt);
  });
  const busy = state.kind === 'filling' || state.kind === 'sending';
  const button = jobId ? (
    <Button
      {...(primary || action === 'send' ? { variant: 'primary' as const } : {})}
      icon="out"
      busy={busy}
      disabled={busy}
      onClick={() => run(jobId, action === 'send')}
    >
      {action === 'send' ? t('Отправить в LinkedIn') : t('Ответить в LinkedIn')}
    </Button>
  ) : null;
  return { button, line: <EasyApplyLine state={state} /> };
}
