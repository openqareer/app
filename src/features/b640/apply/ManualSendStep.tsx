import { t } from '../../../../shared/i18n/t';
import { answerLabel } from './model/phoneTexts';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import type { ApplyTarget } from '../../../../shared/applyTarget';
import type { QuestionnaireQuestion } from '../../../../shared/applicationQuestionnaire';
import { manualApplyReasonText, manualApplyUrl } from '../../../../shared/manualApply';
import { contactOf } from './model/applyContact';
import { apiErrorMessage } from '../../coach/apiClient';
import type { ApprovedVacancyLetterResult } from '../../vacancies/vacancyLetterApi';
import { loadLetterResumePreview } from '../../vacancies/vacancyLetterResumePreview';
import { Button, Icon, Link, ResultLine, StatusLine } from '../kit';
import { useAsync } from '../responses/data/useAsync';
import { buildNodePath } from '../routes';
import { useShell } from '../shell/ShellContext';
import { closeManualApply } from './data/manualApplyApi';
import type { QuestionnaireState } from './FormStep';
import type { ApplyStep } from './model/applyModel';
import { answerOf, readiness } from './model/formModel';
import { downloadApprovedResume, downloadUnapprovedResume } from './model/approvedResumeFileApi';
import type { ExportFormat } from '../../site/resumeBuilder/resumeBuilderStorage';
import { DownloadMenu } from './ResumeBar';
import { CopyItem } from './SendStep';
import type { ManualApplyFlow } from './useManualApply';
import { easyApplyPayload } from './linkedin/easyApplyModel';
import { useEasyApplyFill, type EasyApplyResumeSource } from './linkedin/EasyApplyFill';
import { useStateCopy } from './wide/useStateCopy';
import { shownQuestionText } from './model/standardQuestion';

type Closing =
  | { readonly kind: 'idle' | 'sending' | 'skipping' | 'sent' }
  | { readonly kind: 'error'; readonly how: 'sent' | 'skip'; readonly text: string };

export interface ManualSendStepProps {
  readonly manual: ManualApplyFlow;
  readonly letterText: string;
  /** Факты профиля опровергли число письма: такой текст не копируют. */
  readonly letterStale: boolean;
  readonly letterLoading: boolean;
  readonly resume: ApprovedVacancyLetterResult['resume'] | null;
  readonly questionnaire: QuestionnaireState;
  /** Цель отклика: из неё берётся почта или контакт. */
  readonly destination?: ApplyTarget | null;
  readonly onStep: (step: ApplyStep) => void;
}

/** Резюме под вакансию файлом: PDF и DOCX. */
export function ResumeItem({
  vacancyId,
  resume,
}: { readonly vacancyId: string } & Pick<ManualSendStepProps, 'resume'>) {
  const load = useCallback(
    (signal: AbortSignal) => loadLetterResumePreview(vacancyId, resume ?? null, signal),
    [vacancyId, resume],
  );
  const { state, reload } = useAsync(load, t('Резюме не собралось.'));
  const document = state.data?.document;
  const download = async (format: ExportFormat) => {
    if (resume) return downloadApprovedResume(resume.documentId, format);
    if (document) await downloadUnapprovedResume(vacancyId, document, format);
  };
  if (state.status === 'error') {
    return (
      <li className="cb-item">
        <StatusLine
          state="err"
          text={state.error}
          action={
            <Button size="sm" onClick={reload}>
              {t('Повторить')}
            </Button>
          }
        />
      </li>
    );
  }
  if (state.status === 'ready' && !document) return null;
  return (
    <li className="cb-item">
      <div className="cb-main">
        <p className="cb-l">{t('Резюме')}</p>
        <p className="cb-t">{document ? t('PDF или DOCX') : t('Готовим резюме…')}</p>
      </div>
      {document ? <DownloadMenu onDownload={download} /> : null}
    </li>
  );
}

export function LetterItem({
  text,
  stale,
  pending,
  onLetter,
}: {
  readonly text: string;
  readonly stale: boolean;
  readonly pending: boolean;
  readonly onLetter: () => void;
}) {
  if (text && !stale) return <CopyItem label={t('Сопроводительное письмо')} text={text} />;
  return (
    <li className="cb-item">
      <div className="cb-main">
        <p className="cb-l">{t('Сопроводительное письмо')}</p>
        {stale ? (
          <StatusLine state="err" text={t('Факты профиля изменились')} />
        ) : (
          <p className="cb-t">{pending ? t('Готовим письмо…') : t('Письмо не собралось')}</p>
        )}
      </div>
      {pending && !stale ? null : (
        <Button size="sm" onClick={onLetter}>
          {t('К письму')}
        </Button>
      )}
    </li>
  );
}

/** Куда отправлять, когда это не страница вакансии: почта или контакт в Telegram. */
export function ContactItem({
  destination,
  title,
}: {
  readonly destination: ApplyTarget | null;
  readonly title: string;
}) {
  const contact = contactOf(destination, title);
  if (!contact) return null;
  const write = (
    <a
      className="icon-btn cb-copy"
      aria-label={t('Написать')}
      href={contact.href}
      target="_blank"
      rel="noopener noreferrer"
    >
      <Icon name="out" />
    </a>
  );
  return <CopyItem label={contact.label} text={contact.text} action={write} />;
}

/** Список из одной строки контакта; без почты и контакта не рисуется. */
export function ContactList(props: Parameters<typeof ContactItem>[0]) {
  if (!contactOf(props.destination, props.title)) return null;
  return (
    <ul className="cb-list" aria-label={t('Куда отправить')}>
      <ContactItem {...props} />
    </ul>
  );
}

interface FooterProps {
  readonly closing: Closing;
  readonly missing: number;
  /** B641: «Ответить в LinkedIn» в .app — первым действием. */
  readonly fillAction?: ReactNode;
  readonly onForm: () => void;
  readonly onClose: (how: 'sent' | 'skip') => void;
}

function Footer({ closing, missing, fillAction, onForm, onClose }: FooterProps) {
  const busy = closing.kind === 'sending' || closing.kind === 'skipping';
  const mobile = useStateCopy();
  return (
    <div className="actions ap-state">
      {fillAction}
      {missing > 0 ? (
        <Button variant="primary" icon="edit" onClick={onForm}>
          {answerLabel(missing)}
        </Button>
      ) : null}
      <Button
        {...(missing > 0 || fillAction ? {} : { variant: 'primary' as const })}
        icon="checkc"
        busy={closing.kind === 'sending'}
        disabled={busy}
        onClick={() => onClose('sent')}
      >
        {mobile ? t('Отправил') : t('Отправлено')}
      </Button>
      <Button
        variant="quiet"
        busy={closing.kind === 'skipping'}
        disabled={busy}
        onClick={() => onClose('skip')}
      >
        {t('Не откликаюсь')}
      </Button>
    </div>
  );
}

/** «Отправлено» и «Не откликаюсь». */
export function useClosing(vacancyId: string) {
  const { navigate } = useShell();
  const [closing, setClosing] = useState<Closing>({ kind: 'idle' });
  function close(how: 'sent' | 'skip', appliedAt?: string) {
    setClosing({ kind: how === 'sent' ? 'sending' : 'skipping' });
    closeManualApply(vacancyId, how, appliedAt)
      .then(() => {
        if (how === 'skip') navigate(buildNodePath('o01'));
        else setClosing({ kind: 'sent' });
      })
      .catch((reason: unknown) =>
        setClosing({
          kind: 'error',
          how,
          text: apiErrorMessage(reason, t('Отметка не сохранилась. Повторите.')),
        }),
      );
  }
  return { closing, close };
}

export function SentResult({ applicationId }: { readonly applicationId: string }) {
  return (
    <>
      <ResultLine text={t('Отклик отмечен как отправленный')} />
      <div className="actions">
        <Link className="btn is-primary" to={buildNodePath('o01c', { responseId: applicationId })}>
          <Icon name="right" />
          {t('К отклику')}
        </Link>
      </div>
    </>
  );
}

export function OpenVacancy({ url }: { readonly url: string | null }) {
  const href = manualApplyUrl(url);
  if (!href) return null;
  return (
    <div className="actions cb-top">
      <a
        className="btn m-ico"
        aria-label={t('Открыть вакансию')}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
      >
        <Icon name="out" />
        {t('Открыть вакансию')}
      </a>
    </div>
  );
}

/** Ответы анкеты, их готовность и «Ответить в LinkedIn» в .app (B641). */
export function useAnswers(
  target: { readonly url: string | null; readonly vacancyId: string },
  questionnaire: QuestionnaireState,
  close: (how: 'sent', appliedAt?: string) => void,
  resume: Omit<EasyApplyResumeSource, 'vacancyId'>,
  /** Пустая строка — письма нет, оно ещё пишется или устарело. */
  letter: string,
) {
  const questions = questionnaire.form?.questions ?? [];
  const ready = readiness(questions, questionnaire.draft);
  const easy = useEasyApplyFill({
    url: target.url,
    payload: () => easyApplyPayload(questions, questionnaire.draft, letter),
    primary: ready.missingRequired === 0,
    onSent: (appliedAt) => close('sent', appliedAt),
    // Строка причины остаётся на экране, отклик уходит в архив «вакансия закрыта».
    onClosed: () => void closeManualApply(target.vacancyId, 'closed').catch(() => undefined),
    resume: { vacancyId: target.vacancyId, ...resume },
  });
  return { questions, ready, easy };
}

type ReadyListProps = ManualSendStepProps & {
  readonly questions: readonly QuestionnaireQuestion[];
};

/** Всё, что остаётся вставить: контакт, резюме, письмо и ответы. */
function ReadyList(props: ReadyListProps) {
  const { destination = null, resume, letterText, letterStale, letterLoading, onStep } = props;
  const { item } = props.manual;
  return (
    <ul className="cb-list" aria-label={t('Резюме, письмо и ответы')}>
      <ContactItem destination={destination} title={item.title} />
      <ResumeItem vacancyId={item.vacancyId} resume={resume} />
      <LetterItem
        text={letterText || item.letter || ''}
        stale={letterStale}
        pending={item.preparing || letterLoading}
        onLetter={() => onStep('letter')}
      />
      {props.questions.map((question) => {
        const text = answerOf(props.questionnaire.draft, question.id).trim();
        return text ? (
          <CopyItem key={question.id} label={shownQuestionText(question)} text={text} />
        ) : null;
      })}
    </ul>
  );
}

/** Шаг «Отправка» у отклика, который кандидат отправляет сам (B787): всё собрано, остаётся вставить. */
export function ManualSendStep(props: ManualSendStepProps) {
  const { manual, letterText, letterStale, resume, questionnaire, onStep } = props;
  const { item, refresh } = manual;
  const { closing, close } = useClosing(item.vacancyId);
  const letter = letterStale || props.letterLoading ? '' : letterText || item.letter || '';
  const source = { approved: resume };
  const { questions, ready, easy } = useAnswers(item, questionnaire, close, source, letter);
  // Вернулись с ответов: состояние очереди на сервере уже другое.
  useEffect(refresh, [refresh]);

  return (
    <section className="lead" aria-labelledby="w-title">
      <h2 className="lead-title is-long" id="w-title">
        {manualApplyReasonText(item.reason, item.host)}
      </h2>
      <OpenVacancy url={item.url} />
      <ReadyList {...props} questions={questions} />
      {closing.kind === 'sent' ? (
        <SentResult applicationId={item.applicationId} />
      ) : (
        <Footer
          closing={closing}
          missing={ready.missingRequired}
          {...(easy.button ? { fillAction: easy.button } : {})}
          onForm={() => onStep('form')}
          onClose={close}
        />
      )}
      {easy.line}
      {closing.kind === 'error' ? <StatusLine state="err" text={closing.text} /> : null}
    </section>
  );
}
