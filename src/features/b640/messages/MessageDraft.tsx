import { t } from '../../../../shared/i18n/t';
import { useId } from 'react';
import { VariantButton, VariantSwitch } from '../apply/VariantControls';
import { Button, StatusLine } from '../kit';
import type { B640ContactMessageKind, B640MessageTarget } from './contactMessageApi';
import { ConnectionDraftHead, ConnectionSend, type ConnectionContext } from './ConnectionSend';
import { ResumePdfButton } from './ResumePdfButton';
import { useContactMessage } from './useContactMessage';

export interface MessageDraftProps {
  /** Кому: знакомый из сети (`contactId`) или рекрутёр вакансии (`recruiterId` и `vacancyId`). */
  readonly target: B640MessageTarget;
  readonly kind: B640ContactMessageKind;
  readonly recipientName: string;
  /** Отмечено «Отправил»: время отправки с сервера; строка контакта берёт его для метки «писали». */
  readonly onSent: (sentAt: string, messageId: string) => void;
  /** «Не отправлять»: черновик убран, родитель убирает панель. */
  readonly onClose: () => void;
  /** Карточка компании на широком экране (g19): поле без подписи и свои названия кнопок. */
  readonly card?: {
    readonly sentLabel: string;
    /** «Мои связи» (g08c): шапка «о чём письмо» и своя раскладка отправки. */
    readonly connection?: ConnectionContext;
  };
  /** Вакансия, под роль которой отдаётся резюме PDF (связи: g08c). */
  readonly resumeVacancyId?: string;
}

type DraftState = ReturnType<typeof useContactMessage>;

function Notes({ state }: { readonly state: DraftState }) {
  const { failure, pending, message, notice } = state;
  return (
    <>
      {pending && !message ? <StatusLine state="wait" text={t('Готовим черновик…')} /> : null}
      {failure ? (
        <StatusLine
          state="err"
          text={failure.text}
          action={
            <button className="btn is-sm" type="button" onClick={failure.retry}>
              {t('Повторить')}
            </button>
          }
        />
      ) : null}
      {notice ? (
        <p className="row-sub" role="status">
          {notice}
        </p>
      ) : null}
    </>
  );
}

interface ActionsProps {
  readonly state: DraftState;
  readonly resumeVacancyId?: string;
}

function Actions({ state, resumeVacancyId }: ActionsProps) {
  const { message, pending } = state;
  const approved = state.step === 'approved';
  return (
    <div className="actions">
      {approved ? (
        <Button variant="primary" icon="check" busy={pending} onClick={state.markSent}>
          {t('Отправил')}
        </Button>
      ) : (
        <Button
          variant="primary"
          icon="check"
          disabled={!message || !state.text.trim() || state.variants.busy}
          busy={pending}
          onClick={state.approve}
        >
          {t('Одобрить и отправить')}
        </Button>
      )}
      {message && !approved ? <VariantButton variants={state.variants} /> : null}
      <Button variant="quiet" onClick={state.discard}>
        {t('Не отправлять')}
      </Button>
      {resumeVacancyId ? <ResumePdfButton vacancyId={resumeVacancyId} /> : null}
    </div>
  );
}

interface CardActionsProps {
  readonly state: DraftState;
  readonly resumeVacancyId?: string;
  readonly sentLabel: string;
  /** Свернуть, не убирая черновик: он продолжится по той же кнопке. */
  readonly onCollapse: () => void;
}

function CardActions({ state, sentLabel, onCollapse, resumeVacancyId }: CardActionsProps) {
  const { message, pending } = state;
  const ready = Boolean(message && state.text.trim() && !state.variants.busy);
  return (
    <div className="actions">
      <Button icon="copy" disabled={!ready} busy={pending} onClick={state.approve}>
        {t('Скопировать и открыть LinkedIn')}
      </Button>
      <Button variant="quiet" disabled={!ready || pending} onClick={state.markWritten}>
        {sentLabel}
      </Button>
      {resumeVacancyId ? <ResumePdfButton vacancyId={resumeVacancyId} /> : null}
      <span className="msg-extra">
        {message && state.step === 'draft' ? (
          <>
            <VariantSwitch variants={state.variants} label={t('Варианты сообщения')} />
            <VariantButton variants={state.variants} />
          </>
        ) : null}
        <Button variant="quiet" onClick={onCollapse}>
          {t('Свернуть')}
        </Button>
        <Button variant="quiet" onClick={state.discard}>
          {t('Не отправлять')}
        </Button>
      </span>
    </div>
  );
}

/** Кнопки под письмом: связи (g08c), карточка компании (g19) или обычный черновик. */
function Footer({
  state,
  card,
  onClose,
  resumeVacancyId,
}: ActionsProps & Pick<MessageDraftProps, 'card' | 'onClose'>) {
  if (card?.connection) {
    return (
      <ConnectionSend state={state} sentLabel={card.sentLabel} resumeVacancyId={resumeVacancyId} />
    );
  }
  if (!card) return <Actions state={state} resumeVacancyId={resumeVacancyId} />;
  return (
    <CardActions
      state={state}
      sentLabel={card.sentLabel}
      onCollapse={onClose}
      resumeVacancyId={resumeVacancyId}
    />
  );
}

/**
 * Панель черновика сообщения (a02d): текст правит и одобряет кандидат, платформа ничего не отправляет.
 * «Одобрить и отправить» копирует текст и открывает профиль получателя, «Отправил» отмечает отправку.
 *
 * @example
 * <MessageDraft target={{ contactId: person.id }} kind="known_contact" recipientName={person.name}
 *   onSent={(at) => markWritten(person.id, at)} onClose={() => setOpen(false)} />
 */
export function MessageDraft(props: MessageDraftProps) {
  // Другой получатель — другой черновик со своими вариантами.
  return <Draft key={JSON.stringify(props.target)} {...props} />;
}

function Draft({
  target,
  kind,
  recipientName,
  onSent,
  onClose,
  card,
  resumeVacancyId,
}: MessageDraftProps) {
  const fieldId = useId();
  const state = useContactMessage({ target, kind, recipientName, onSent, onClose });
  return (
    <div
      className={card?.connection ? 'lk-inline ln-draft' : 'lk-inline'}
      role="group"
      aria-labelledby={`${fieldId}-l`}
    >
      {card?.connection ? (
        <ConnectionDraftHead
          context={card.connection}
          intro={kind === 'ask_introduction'}
          onClose={onClose}
        />
      ) : null}
      <div className={card ? 'vh' : 'lk-dr-top'}>
        <label className="lk-lbl" id={`${fieldId}-l`} htmlFor={fieldId}>
          {card ? t('Письмо: {recipientName}', { recipientName }) : t('Черновик')}
        </label>
        {!card && state.step === 'draft' ? (
          <VariantSwitch variants={state.variants} label={t('Варианты сообщения')} />
        ) : null}
      </div>
      {state.message ? (
        <textarea
          className="lk-draft lk-edit"
          id={fieldId}
          rows={card ? 3 : 5}
          value={state.text}
          disabled={state.pending || state.variants.busy}
          onChange={(event) => state.setText(event.currentTarget.value)}
        />
      ) : null}
      <Notes state={state} />
      <Footer state={state} card={card} onClose={onClose} resumeVacancyId={resumeVacancyId} />
    </div>
  );
}
