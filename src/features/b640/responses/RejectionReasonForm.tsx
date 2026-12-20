import { t } from '../../../../shared/i18n/t';
import { useCallback, useId, useState } from 'react';
import {
  REJECTION_NOTE_MAX_LENGTH,
  REJECTION_REASONS,
  rejectionReasonLabels,
  type RejectionReason,
  type RejectionReviewItem,
} from '../../../../shared/rejectionReview';
import { apiErrorMessage } from '../../coach/apiClient';
import { ActionDock, Button, Link, ResultLine, StatusLine, useIsMobile } from '../kit';
import { buildNodePath } from '../routes';
import { getRejectionReview, saveRejectionReason } from './data/rejectionReviewApi';
import { useAsync } from './data/useAsync';
import { guessLine } from './model/reviewText';

type Saving =
  { readonly kind: 'idle' | 'busy' | 'done' } | { readonly kind: 'error'; readonly text: string };

interface ChipsProps {
  readonly labelId: string;
  readonly reason: RejectionReason | null;
  readonly onPick: (reason: RejectionReason) => void;
}

function ReasonChips({ labelId, reason, onPick }: ChipsProps) {
  const labels = rejectionReasonLabels();
  return (
    <div className="chips" role="group" aria-labelledby={labelId}>
      {REJECTION_REASONS.map((value) => (
        <button
          className="chip"
          type="button"
          key={value}
          aria-pressed={reason === value}
          onClick={() => onPick(value)}
        >
          {labels[value]}
        </button>
      ))}
    </div>
  );
}

interface FormProps {
  readonly labelId: string;
  readonly applicationId: string;
  readonly item: RejectionReviewItem | null;
  /** g22o: отметка — главное действие экрана, на 390 закреплена над меню. */
  readonly focus?: boolean;
}

interface NoteFieldProps {
  readonly id: string;
  readonly note: string;
  readonly onChange: (value: string) => void;
}

function NoteField({ id, note, onChange }: NoteFieldProps) {
  return (
    <div className="field">
      <label htmlFor={id}>
        {t('Что написали')} <span className="au3-opt">{t('необязательно')}</span>
      </label>
      <textarea
        id={id}
        value={note}
        maxLength={REJECTION_NOTE_MAX_LENGTH}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
    </div>
  );
}

interface SaveButtonProps {
  readonly focus: boolean;
  readonly busy: boolean;
  readonly onSave: () => void;
}

/** «Что исправить» ведёт в разбор; на 1440 отдельного экрана (g22o) стоит в строке с кнопкой. */
function ReviewLink({ focus }: { readonly focus: boolean }) {
  return (
    <Link className={focus ? 'btn is-quiet rv-fix' : 'row-act'} to={buildNodePath('o07')}>
      {t('Что исправить')}
    </Link>
  );
}

function SaveButton({ focus, busy, onSave }: SaveButtonProps) {
  const mobile = useIsMobile();
  const button = (
    <Button
      variant={focus ? 'primary' : undefined}
      icon={focus ? undefined : 'check'}
      busy={busy}
      onClick={onSave}
    >
      {t('Отметить, чего не хватило')}
    </Button>
  );
  if (focus && mobile) return <ActionDock kind="auto" primary={button} />;
  return (
    <div className="actions">
      {button}
      {focus ? <ReviewLink focus /> : null}
    </div>
  );
}

/** Выбор причины, пояснение и сохранение отметки. */
function useReasonDraft(applicationId: string, item: FormProps['item']) {
  const [reason, setReason] = useState<RejectionReason | null>(
    item?.candidateReason?.reason ?? null,
  );
  const [note, setNote] = useState(item?.candidateReason?.note ?? '');
  const [saving, setSaving] = useState<Saving>({ kind: 'idle' });

  function save() {
    if (!reason) {
      setSaving({ kind: 'error', text: t('Выберите, чего не хватило.') });
      return;
    }
    setSaving({ kind: 'busy' });
    saveRejectionReason(applicationId, reason, note.trim() || null)
      .then(() => setSaving({ kind: 'done' }))
      .catch((error: unknown) =>
        setSaving({
          kind: 'error',
          text: apiErrorMessage(error, t('Не получилось сохранить. Повторите.')),
        }),
      );
  }

  const pick = (value: RejectionReason) => {
    setReason(value);
    setSaving({ kind: 'idle' });
  };
  const write = (value: string) => {
    setNote(value);
    setSaving({ kind: 'idle' });
  };
  return { reason, note, saving, save, pick, write };
}

function ReasonFields({ labelId, applicationId, item, focus = false }: FormProps) {
  const id = useId();
  const mobile = useIsMobile();
  const { reason, note, saving, save, pick, write } = useReasonDraft(applicationId, item);

  return (
    <>
      <ReasonChips labelId={labelId} reason={reason} onPick={pick} />
      <NoteField id={`${id}-note`} note={note} onChange={write} />
      <SaveButton focus={focus} busy={saving.kind === 'busy'} onSave={save} />
      {saving.kind === 'done' ? <ResultLine text={t('Отмечено')} /> : null}
      {saving.kind === 'error' ? (
        <StatusLine
          state="err"
          text={saving.text}
          action={reason ? <Button onClick={save}>{t('Повторить')}</Button> : undefined}
        />
      ) : null}
      {focus && !mobile ? null : <ReviewLink focus={false} />}
    </>
  );
}

/**
 * Отказ в раскрытом отклике (O5): догадка «вероятно, не хватило» и отметка кандидата.
 * Догадка не загрузилась — отметить причину всё равно можно.
 */
export function RejectionReasonForm({
  applicationId,
  focus,
}: {
  readonly applicationId: string;
  readonly focus?: boolean;
}) {
  const labelId = useId();
  const load = useCallback((signal: AbortSignal) => getRejectionReview(signal), []);
  const { state } = useAsync(load, t('Разбор не загрузился.'));
  if (state.status === 'loading' && !state.data) {
    return (
      <p className="ls-state" role="status">
        {t('Загружаем разбор…')}
      </p>
    );
  }
  const item =
    state.data?.rejections.find((entry) => entry.applicationId === applicationId) ?? null;
  return (
    <div className="od-was">
      {focus ? (
        <h3 className="rv-ask" id={labelId}>
          {t('Как думаете, чего не хватило?')}
        </h3>
      ) : (
        <h4 id={labelId}>{t('Как думаете, чего не хватило?')}</h4>
      )}
      {item?.guess ? <p>{guessLine(item.guess)}</p> : null}
      <ReasonFields labelId={labelId} applicationId={applicationId} item={item} focus={focus} />
    </div>
  );
}
