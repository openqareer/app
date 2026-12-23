import { t } from '../../../../shared/i18n/t';
import { useEffect, useId, useRef, useState } from 'react';
import type { ApplicationNote } from '../../../../shared/applicationNote';
import { APPLICATION_NOTE_MAX } from '../../../../shared/applicationNote';
import { apiErrorMessage } from '../../coach/apiClient';
import { Button, Icon, StatusLine, useToast } from '../kit';
import { shortDate } from './model/responseRow';
import type { ApplicationNotes } from './data/notesApi';

interface Failure {
  readonly text: string;
  readonly retry: () => void;
}

/** Запись на сервер: одна за раз, ошибка остаётся у поля и повторяется той же кнопкой. */
function useNoteWrite(done: () => void) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  function run(write: () => Promise<void>, ok: string, fail: string) {
    setBusy(true);
    setFailure(null);
    write()
      .then(() => {
        toast.show({ text: ok });
        done();
      })
      .catch((reason: unknown) =>
        setFailure({ text: apiErrorMessage(reason, fail), retry: () => run(write, ok, fail) }),
      )
      .finally(() => setBusy(false));
  }
  return { busy, failure, run };
}

interface EditorProps {
  readonly applicationId: string;
  /** Нет — это новая заметка. */
  readonly note: ApplicationNote | null;
  readonly notes: ApplicationNotes;
  readonly onClose: () => void;
}

function NoteEditor({ applicationId, note, notes, onClose }: EditorProps) {
  const fieldId = useId();
  const [draft, setDraft] = useState(note?.body ?? '');
  const field = useRef<HTMLTextAreaElement>(null);
  const { busy, failure, run } = useNoteWrite(onClose);
  useEffect(() => field.current?.focus(), []);
  const value = draft.trim();
  const save = () =>
    run(
      () => (note ? notes.update(note.id, value) : notes.add(applicationId, value)),
      t('Заметка сохранена'),
      t('Заметка не сохранилась.'),
    );
  const remove = () =>
    run(() => notes.remove(note!.id), t('Заметка удалена'), t('Заметка не удалилась.'));
  return (
    <div className="rw-nt-edit">
      <label className="vh" htmlFor={fieldId}>
        {t('Заметка')}
      </label>
      <textarea
        id={fieldId}
        ref={field}
        value={draft}
        maxLength={APPLICATION_NOTE_MAX}
        onChange={(event) => setDraft(event.currentTarget.value)}
      />
      {failure ? (
        <StatusLine
          state="err"
          text={failure.text}
          action={
            <Button size="sm" onClick={failure.retry}>
              {t('Повторить')}
            </Button>
          }
        />
      ) : null}
      <EditorActions
        disabled={busy || !value}
        busy={busy}
        onSave={save}
        onClose={onClose}
        onRemove={note ? remove : null}
      />
    </div>
  );
}

interface ActionsProps {
  readonly disabled: boolean;
  readonly busy: boolean;
  readonly onSave: () => void;
  readonly onClose: () => void;
  /** Нет — удалять нечего: заметка новая. */
  readonly onRemove: (() => void) | null;
}

/** Удаление в два нажатия: вернуть удалённую заметку нельзя. */
function EditorActions({ disabled, busy, onSave, onClose, onRemove }: ActionsProps) {
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="rw-nt-acts">
      <Button size="sm" disabled={disabled} onClick={onSave}>
        {t('Сохранить')}
      </Button>
      <button className="row-act" type="button" onClick={onClose}>
        {t('Отмена')}
      </button>
      {onRemove ? (
        <button
          className="row-act"
          type="button"
          disabled={busy}
          onClick={confirming ? onRemove : () => setConfirming(true)}
        >
          {confirming ? t('Удалить навсегда') : t('Удалить')}
        </button>
      ) : null}
    </div>
  );
}

interface NoteCardProps {
  readonly note: ApplicationNote;
  readonly onEdit: () => void;
}

function NoteCard({ note, onEdit }: NoteCardProps) {
  return (
    <>
      <div className="rw-rd">
        <b className="num">{shortDate(note.notedAt)}</b>
        {note.afterInterview ? <span>{t('после интервью')}</span> : null}
      </div>
      <button
        className="rw-nt-text"
        type="button"
        aria-label={t('Изменить заметку: {body}', { body: note.body })}
        onClick={onEdit}
      >
        {note.body}
      </button>
    </>
  );
}

export interface ResponseNotesProps {
  readonly applicationId: string;
  readonly notes: ApplicationNotes;
}

/** «Заметки» раскрытого отклика (g20n). */
export function ResponseNotes({ applicationId, notes }: ResponseNotesProps) {
  const headId = useId();
  /** Id правимой заметки или `new`. */
  const [editing, setEditing] = useState<string | null>(null);
  const close = () => setEditing(null);
  const own = (notes.items ?? []).filter((note) => note.applicationId === applicationId);
  return (
    <section className="rw-notes-block" aria-labelledby={headId}>
      <h3 className="od-head" id={headId}>
        {t('Заметки')}
      </h3>
      {notes.error ? (
        <StatusLine
          state="err"
          text={notes.error}
          action={
            <Button size="sm" onClick={notes.reload}>
              {t('Повторить')}
            </Button>
          }
        />
      ) : null}
      {own.length > 0 ? (
        <ul className="rw-notes" aria-labelledby={headId}>
          {own.map((note) => (
            <li key={note.id}>
              {editing === note.id ? (
                <NoteEditor
                  applicationId={applicationId}
                  note={note}
                  notes={notes}
                  onClose={close}
                />
              ) : (
                <NoteCard note={note} onEdit={() => setEditing(note.id)} />
              )}
            </li>
          ))}
        </ul>
      ) : null}
      {editing === 'new' ? (
        <NoteEditor applicationId={applicationId} note={null} notes={notes} onClose={close} />
      ) : (
        <button className="row-act rw-nt-add" type="button" onClick={() => setEditing('new')}>
          <Icon name="plus" /> {t('Добавить заметку')}
        </button>
      )}
    </section>
  );
}
