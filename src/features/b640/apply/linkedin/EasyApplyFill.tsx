import { t } from '../../../../../shared/i18n/t';
import { useState } from 'react';
import { isTauriEnvironment } from '../../../../services/desktop/desktopBridge';
import { Button, ResultLine, StatusLine } from '../../kit';
import type { ApprovedVacancyLetterResult } from '../../../vacancies/vacancyLetterApi';
import { LoadFailed } from '../ApplyLoading';
import { AutoUnconfirmed, useRepeatAnswer } from '../ats/AtsAgain';
import { loadAtsFacts, loadAtsResume } from '../ats/atsFacts';
import type { ShownResume } from '../useShownResume';
import { settleByHand, takeLinkedinByHand } from '../data/autoApplyApi';
import { runEasyApplyInSession, type EasyApplyReport } from './easyApplyDesktop';
import { stopSentWatch, useSentWatch } from './sentWatch';
import {
  easyApplyErrorCode,
  easyApplyFailure,
  openEasyApplyWindow,
  type EasyApplyWay,
} from './easyApplyFailure';
import { logConnectorDiagnostic } from '../../../connections/connectorSession';
import { linkedinJobId, type EasyApplyPayload } from './easyApplyModel';

export type EasyApplyState =
  | { readonly kind: 'idle' | 'filling' | 'sending' }
  /** Автоотклик мог уйти: форма откроется, только если кандидат ответит, что он не ушёл. */
  | { readonly kind: 'unconfirmed' }
  | {
      readonly kind: 'done' | 'error';
      readonly text: string;
      readonly outcome?: EasyApplyReport['outcome'];
      /** Кнопка «Открыть LinkedIn» у отказа. */
      readonly open?: EasyApplyWay;
      /** Отказ, после которого форма осталась в окне LinkedIn. */
      readonly formOpen?: boolean;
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
  return easyApplyFailure(report.failureCode, sending).text;
}

/** Следующее действие: заполнить форму или, когда она готова, отправить её. */
export function easyApplyAction(state: EasyApplyState): 'fill' | 'send' {
  return state.kind === 'done' && state.outcome === 'ready' ? 'send' : 'fill';
}

/** Форма ждёт кандидата в окне: «Submit application» он может нажать прямо там. */
export function watchesWindow(state: EasyApplyState): boolean {
  if (state.kind === 'error') return state.formOpen === true;
  return (
    state.kind === 'done' && (state.outcome === 'ready' || state.outcome === 'needs_candidate')
  );
}

interface EasyApplyLineProps {
  readonly state: EasyApplyState;
  readonly onOpen?: (way: EasyApplyWay) => void;
}

export function EasyApplyLine({ state, onOpen }: EasyApplyLineProps) {
  if (state.kind === 'done' && state.outcome !== 'sent') return <ResultLine text={state.text} />;
  if (state.kind === 'error') {
    const { open } = state;
    const action =
      open && onOpen ? (
        <Button size="sm" onClick={() => onOpen(open)}>
          {t('Открыть LinkedIn')}
        </Button>
      ) : null;
    return <StatusLine state="err" text={state.text} action={action} />;
  }
  return null;
}

/** Резюме, одобренное кандидатом вместе с письмом. */
export interface EasyApplyResumeSource {
  readonly vacancyId: string;
  readonly approved: ApprovedVacancyLetterResult['resume'] | null;
  /** Резюме ещё проверяется или ждёт одобрения: форма LinkedIn без него не заполняется. */
  readonly gate?: ShownResume['gate'];
  readonly onRetry?: ShownResume['retry'];
}

/** Одобренное резюме файлом; `lost` — не прочиталось, и отклик без него не идёт. */
async function approvedFile({ vacancyId, approved }: EasyApplyResumeSource) {
  if (!approved) return null;
  try {
    const { fullName } = await loadAtsFacts();
    return await loadAtsResume(vacancyId, approved, fullName ?? '');
  } catch {
    return 'lost';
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

/** Канал или команда приложения отказали до формы: причина остаётся в журнале приложения. */
function notStarted(reason: unknown): EasyApplyReport {
  const failureCode = easyApplyErrorCode(reason);
  logConnectorDiagnostic('linkedin-easy-apply', 'not_started', failureCode);
  return { outcome: 'failed', failureCode, missing: 0 };
}

/** Форму кандидат может отправить и в самом окне: автоотклик снимается ещё до заполнения. */
async function startByHand(
  jobId: string,
  request: EasyApplyPayload & { readonly submit: boolean },
  source: EasyApplyResumeSource | null,
  { vacancyId, isRepeat }: { readonly vacancyId: string; readonly isRepeat: boolean },
): Promise<EasyApplyReport | 'unconfirmed'> {
  const file = source && (await approvedFile(source));
  if (file === 'lost') return { outcome: 'failed', failureCode: 'resume_unavailable', missing: 0 };
  const taken = await takeLinkedinByHand(vacancyId, isRepeat);
  if (taken === 'unknown') return 'unconfirmed';
  if (taken === 'running') return { outcome: 'failed', failureCode: 'apply_running', missing: 0 };
  return runEasyApplyInSession(jobId, { ...request, ...(file ? { resume: file } : {}) });
}

function reportState(value: EasyApplyReport, sending: boolean, approved: boolean): EasyApplyState {
  if (value.outcome === 'failed')
    return {
      kind: 'error',
      outcome: 'failed',
      ...easyApplyFailure(value.failureCode, sending),
    };
  return {
    kind: 'done',
    outcome: value.outcome,
    text: easyApplyText(value, sending, resumeNote(value, approved)),
  };
}

interface FillButtonProps {
  readonly action: 'fill' | 'send';
  readonly primary: boolean;
  readonly busy: boolean;
  readonly held: boolean;
  readonly onRun: () => void;
}

function FillButton({ action, primary, busy, held, onRun }: FillButtonProps) {
  return (
    <Button
      {...(primary || action === 'send' ? { variant: 'primary' as const } : {})}
      icon="out"
      busy={busy}
      disabled={busy || held}
      onClick={onRun}
    >
      {action === 'send' ? t('Отправить в LinkedIn') : t('Ответить в LinkedIn')}
    </Button>
  );
}

/**
 * B641: «Ответить в LinkedIn» — в .app ответы попадают в форму Easy Apply; когда форма готова,
 * «Отправить в LinkedIn» нажимает в ней «Submit application» по подтверждению кандидата.
 */
export function useEasyApplyFill(props: EasyApplyFillProps) {
  const { url, payload, primary, onSent, onClosed, resume } = props;
  const [state, setState] = useState<EasyApplyState>({ kind: 'idle' });
  // Приложил ли LinkedIn наш файл при заполнении: только тогда отправка требует именно его.
  const [attached, setAttached] = useState(false);
  const repeat = useRepeatAnswer(resume.vacancyId);
  const jobId = isTauriEnvironment() ? linkedinJobId(url) : null;
  const action = easyApplyAction(state);
  const sent = (appliedAt?: string) => {
    void settleByHand(resume.vacancyId, true);
    onSent(appliedAt);
  };
  function run(id: string, submit: boolean) {
    stopSentWatch();
    setState({ kind: submit ? 'sending' : 'filling' });
    const report = (value: EasyApplyReport | 'unconfirmed') => {
      if (value === 'unconfirmed') return setState({ kind: 'unconfirmed' });
      // Форма, открытая заново, возвращается на проверку: файл в ней — тоже новый ответ.
      if (!submit || value.outcome === 'ready') setAttached(Boolean(value.resumeOurs));
      setState(reportState(value, submit, Boolean(resume.approved)));
      if (value.outcome === 'sent') sent(value.appliedAt ?? undefined);
      if (value.failureCode === 'job_closed') onClosed?.();
    };
    // При отправке прикладываем файл, только если кандидат видел его принятым.
    startByHand(id, { ...payload(), submit }, submit && !attached ? null : resume, {
      vacancyId: resume.vacancyId,
      isRepeat: repeat.isRepeat(),
    })
      .then(report)
      .catch((reason: unknown) => report(notStarted(reason)));
  }
  // «Submit application» есть и в самом окне LinkedIn: нажатое там тоже отмечаем.
  useSentWatch(jobId, watchesWindow(state), (appliedAt) => {
    setState({ kind: 'done', outcome: 'sent', text: t('Отклик отправлен в LinkedIn') });
    sent(appliedAt);
  });
  if (state.kind === 'unconfirmed' && jobId) {
    const again = () => {
      repeat.allow();
      run(jobId, false);
    };
    return { button: null, line: <AutoUnconfirmed host="LinkedIn" onAgain={again} /> };
  }
  if (!jobId) return { button: null, line: <EasyApplyLine state={state} onOpen={() => undefined} /> };
  return fillParts({ jobId, state, action, primary, resume, onRun: run });
}

interface FillParts extends Pick<FillButtonProps, 'action' | 'primary'> {
  readonly jobId: string;
  readonly state: EasyApplyState;
  readonly resume: Pick<EasyApplyResumeSource, 'gate' | 'onRetry'>;
  readonly onRun: (id: string, submit: boolean) => void;
}

/** Кнопка и строка под ней: пока резюме не одобрено, форму не заполнить. */
function fillParts({ jobId, state, action, primary, resume, onRun }: FillParts) {
  const { gate, onRetry } = resume;
  const button = (
    <FillButton
      action={action}
      primary={primary}
      busy={state.kind === 'filling' || state.kind === 'sending'}
      held={gate !== undefined && gate !== 'open'}
      onRun={() => onRun(jobId, action === 'send')}
    />
  );
  if (gate === 'failed' && onRetry) {
    return { button, line: <LoadFailed text={t('Резюме не собралось.')} onRetry={onRetry} /> };
  }
  if (gate === 'changed') {
    return { button, line: <StatusLine state="err" text={t('Сначала одобрите резюме')} /> };
  }
  const line = (
    <EasyApplyLine state={state} onOpen={(way) => void openEasyApplyWindow(way, jobId)} />
  );
  return { button, line };
}
