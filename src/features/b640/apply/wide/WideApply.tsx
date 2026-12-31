import { t } from '../../../../../shared/i18n/t';
import { useEffect, useRef, type ReactNode } from 'react';
import type { formatCompensationCompact } from '../../../vacancies/vacancyCompensation';
import { Button, Icon, Link, PrimaryDemoted, StatusLine } from '../../kit';
import { usePrimaryClass } from '../../kit/Button';
import { buildNodePath } from '../../routes';
import { ApplyHero } from '../ApplyHero';
import { InlineApply, WideApplyView, type WideApplyKind } from '../inlineApply';
import { manualApplyReasonText, type ManualApplyReason } from '../../../../../shared/manualApply';
import type { QuestionnaireState } from '../FormStep';
import { ContactList, SentResult, useClosing, useAnswers } from '../ManualSendStep';
import { formLetter } from '../linkedin/easyApplyModel';
import type { ApplyTarget } from '../../../../../shared/applyTarget';
import type { ShownResume } from '../useShownResume';
import { hasLeadPlace, pending, type MobileApplyProps } from '../MobileApply';
import { useOpened } from '../useOpened';
import { useShowApproval } from '../useShowApproval';
import type { ApplyHead, ApplyStep } from '../model/applyModel';
import type { ApplyApprovalState } from '../usePreviousLetter';
import './apply-wide.css';

export type WideApplyProps = MobileApplyProps & {
  readonly kind: WideApplyKind;
  /** Анкета не прочиталась: открытая «Отправка» говорит об этом сама. */
  readonly formFailed: boolean;
};

interface WideFrameProps {
  readonly head: ApplyHead;
  readonly vacancyId: string;
  readonly salary?: Parameters<typeof formatCompensationCompact>[0];
  readonly withText: boolean;
}

/** Крошка и шапка отклика; текст вакансии открывается здесь же. */
export function WideHead({ head, vacancyId, salary, withText }: WideFrameProps) {
  return (
    <>
      <Link className="ap-crumb" to={buildNodePath('v04', { vacancyId })}>
        <Icon name="left" />
        {t('Вакансия')}
      </Link>
      <ApplyHero head={head} salary={salary} withText={withText} />
    </>
  );
}

/** «К письму» и «К анкете» из отправки ведут к блоку на странице. */
function useScrollToBlock(step: ApplyStep) {
  const root = useRef<HTMLDivElement>(null);
  const shown = useRef(step);
  useEffect(() => {
    const from = shown.current;
    if (from === step) return;
    shown.current = step;
    // Одобренное резюме само меняет шаг: страницу не двигаем.
    if (step === 'send' || (from === 'resume' && step === 'letter')) return;
    const block = root.current?.querySelector<HTMLElement>(`[data-block="${step}"]`);
    block?.scrollIntoView?.({ block: 'start' });
    block?.focus({ preventScroll: true });
  }, [step]);
  return root;
}

function SendButton({ props }: { readonly props: WideApplyProps }) {
  const lead = usePrimaryClass();
  if (props.sentNote) return <p role="status">{props.sentNote}</p>;
  if (props.siteUrl) {
    return (
      <a
        className={`${lead} is-lg`}
        href={props.siteUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={props.onApply}
      >
        <Icon name="out" />
        {t('Откликнуться')}
      </a>
    );
  }
  const site = props.kind === 'site';
  const { approval, draft } = props.letter;
  // B1015: письма ещё нет — нажатие заказывает его, отправка после одобрения.
  const prepare = () => (draft.order?.(), props.setStep('letter'));
  // Пока возвращается прежнее письмо, отклик не уходит.
  const restoring = (approval as ApplyApprovalState).previous?.busy === true;
  return (
    <Button
      variant="primary"
      icon={site ? 'out' : 'send'}
      disabled={Boolean(props.hold) || (!site && !draft.unordered && (!approval.saved || restoring))}
      onClick={draft.unordered ? prepare : props.onApply}
    >
      {t('Откликнуться')}
    </Button>
  );
}

type Closing = ReturnType<typeof useClosing>;

function SkipButton({ closing: { closing, close } }: { readonly closing: Closing }) {
  return (
    <Button
      variant="quiet"
      busy={closing.kind === 'skipping'}
      disabled={closing.kind === 'sending' || closing.kind === 'skipping'}
      onClick={() => close('skip')}
    >
      {t('Не откликаюсь')}
    </Button>
  );
}

/** Почему отправляет сам кандидат и куда: причина и почта или контакт (B787-4). */
export function SiteWhere({ sent }: { readonly sent: SiteSent }) {
  return (
    <>
      {sent.reason !== 'other' ? (
        <p className="ap-w-note">
          <span>{manualApplyReasonText(sent.reason, sent.host)}</span>
        </p>
      ) : null}
      <ContactList destination={sent.destination} title={sent.title} />
    </>
  );
}

/** «Не откликаюсь» под блоками страницы и ошибка этой отметки. */
export function SkipRow({ closing }: { readonly closing: Closing }) {
  if (closing.closing.kind === 'sent') return null;
  return (
    <div className="ap-w-skip">
      <SkipButton closing={closing} />
      {closing.closing.kind === 'error' && closing.closing.how === 'skip' ? (
        <StatusLine state="err" text={closing.closing.text} />
      ) : null}
    </div>
  );
}

/** g06s: форму отправили на сайте — отклик отмечается одним нажатием. */
export function MarkSent({
  sent,
  questionnaire,
  shared,
  resume,
  letter,
}: {
  readonly sent: SiteSent;
  /** Письмо для формы LinkedIn; пустая строка — нечего вставлять. */
  readonly letter: string;
  /** Одобренное резюме: его прикладывает форма LinkedIn. */
  readonly resume: Pick<ShownResume, 'attached' | 'gate' | 'retry'>;
  readonly questionnaire: QuestionnaireState;
  /** «Не откликаюсь» стоит под блоками страницы: отметка у них общая. */
  readonly shared?: Closing;
}) {
  const own = useClosing(sent.vacancyId);
  const { closing, close } = shared ?? own;
  // B641: «Ответить в LinkedIn» в .app остаётся действием очереди.
  const source = { approved: resume.attached, gate: resume.gate, onRetry: resume.retry };
  const { easy } = useAnswers(sent, questionnaire, close, source, letter);
  if (closing.kind === 'sent') return <SentResult applicationId={sent.applicationId} />;
  const busy = closing.kind === 'sending' || closing.kind === 'skipping';
  return (
    <>
      <div className="ap-w-acts">
        {easy.button}
        <Button
          variant="quiet"
          busy={closing.kind === 'sending'}
          disabled={busy}
          onClick={() => close('sent')}
        >
          {t('Отметить отправленным')}
        </Button>
        {shared ? null : <SkipButton closing={own} />}
      </div>
      {easy.line}
      {closing.kind === 'error' && !(shared && closing.how === 'skip') ? (
        <StatusLine state="err" text={closing.text} />
      ) : null}
    </>
  );
}

export interface SiteSent {
  readonly vacancyId: string;
  readonly applicationId: string;
  readonly url: string | null;
  readonly reason: ManualApplyReason;
  readonly host: string;
  readonly title: string;
  /** Цель отклика: из неё берётся почта или контакт (B787-4). */
  readonly destination: ApplyTarget | null;
}

/** Карточка отправки до нажатия: кнопка и чего не хватает. */
function SendCard({
  props,
  sent,
  shared,
}: {
  readonly props: WideApplyProps;
  readonly sent: SiteSent | null;
  readonly shared: Closing;
}) {
  const note = pending({ ...props, inline: false, onSite: props.kind === 'site' });
  return (
    <section
      className={props.hold ? 'ap-w-card ap-w-send is-held' : 'ap-w-card ap-w-send'}
      aria-label={t('Отправка')}
      data-block="send"
    >
      {hasLeadPlace(props) ? <div className="ap-w-lead" ref={props.approveSlot} /> : null}
      <SendButton props={props} />
      {props.hold}
      {note ? (
        <p className={note.warn ? 'ap-w-note is-warn' : 'ap-w-note'}>
          {note.warn ? <Icon name="warn" /> : null}
          <span>{note.text}</span>
        </p>
      ) : null}
      {sent ? (
        <>
          <SiteWhere sent={sent} />
          <MarkSent
            sent={sent}
            questionnaire={props.questionnaire}
            shared={shared}
            resume={props.resume}
            letter={formLetter(props.letter)}
          />
        </>
      ) : null}
    </section>
  );
}

/** Ход отправки после нажатия — на всю ширину над колонками: у его состояний свои ряды кнопок. */
function Sending({ children }: { readonly children: ReactNode }) {
  const card = useRef<HTMLElement>(null);
  useEffect(() => {
    card.current?.scrollIntoView?.({ block: 'nearest' });
  }, []);
  return (
    <section
      className="ap-w-card ap-w-send is-open"
      aria-label={t('Отправка')}
      data-block="send"
      ref={card}
    >
      {children}
    </section>
  );
}

function Block({ step, children }: { readonly step: ApplyStep; readonly children: ReactNode }) {
  return (
    <div className="ap-w-card" data-block={step} tabIndex={-1}>
      {children}
    </div>
  );
}

/**
 * Отклик одной страницей (g06, g06s): слева факты, письмо и вопросы, справа отправка и
 * резюме. Блоки — те же, что на 390; отправка идёт своими шагами, как на 390.
 */
export function WideApply({
  props,
  sent,
}: {
  readonly props: WideApplyProps;
  readonly sent: SiteSent | null;
}) {
  const root = useScrollToBlock(props.step);
  const closing = useClosing(sent?.vacancyId ?? '');
  // Отправляет сам кандидат (g06s) — одна страница. Отправка приложением (ATS) открывает свой шаг:
  // в ней пункта очереди нет, и `sent` пуст.
  const sending = useOpened(props.step === 'send' && sent === null);
  // B955: сначала одобряют новое резюме, отправка остаётся второй.
  const resumeLeads = Boolean(props.approveSlot);
  useShowApproval(root, props.step, resumeLeads, { block: 'send', position: 'nearest' });
  const send = sending ? (
    <Sending>{props.sendBody}</Sending>
  ) : (
    <SendCard props={props} sent={sent} shared={closing} />
  );
  const sendCard = (
    <PrimaryDemoted.Provider value={hasLeadPlace(props)}>{send}</PrimaryDemoted.Provider>
  );
  return (
    <InlineApply.Provider value>
      <WideApplyView.Provider value={props.kind}>
        {sending ? sendCard : null}
        <div className="ap-w-grid" ref={root}>
          <PrimaryDemoted.Provider value>
            <div className="ap-w-col">
              {props.facts}
              <Block step="letter">{props.letterBody}</Block>
              {props.hasForm && !(sending && props.formFailed) ? <Block step="form">{props.formBody}</Block> : null}
            </div>
          </PrimaryDemoted.Provider>
          <div className="ap-w-col is-side">
            {sending ? null : sendCard}
            <PrimaryDemoted.Provider value={!resumeLeads}>
              <Block step="resume">{props.resumeBody}</Block>
            </PrimaryDemoted.Provider>
            {sent ? <SkipRow closing={closing} /> : null}
          </div>
        </div>
      </WideApplyView.Provider>
    </InlineApply.Provider>
  );
}
