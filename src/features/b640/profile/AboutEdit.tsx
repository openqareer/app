import { t } from '../../../../shared/i18n/t';
import { useState, type FormEvent } from 'react';
import { apiErrorMessage } from '../../coach/apiClient';
import { FACT_TEXT_MAX } from '../../../../shared/factCorrection';
import { Button, Icon, StatusLine, useToast } from '../kit';
import { correctFact, revertFactCorrection } from './factCorrectionApi';
import { PROFILE_CHANGED } from './profileChanged';
import { aboutLines } from './profileModel';

const FAILED = t('Не удалось сохранить. Нажмите ещё раз.');

function announceChange(): void {
  window.dispatchEvent(new Event(PROFILE_CHANGED));
}

interface SaveState {
  readonly busy: boolean;
  readonly error: string | null;
  readonly save: (after: string) => Promise<boolean>;
  readonly clearError: (text: string | null) => void;
}

function useAboutSave(about: string): SaveState {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  async function undo(id: string) {
    try {
      await revertFactCorrection(id);
      announceChange();
      toast.show({ text: t('Правка отменена') });
    } catch {
      toast.show({ text: t('Не удалось отменить правку') });
    }
  }

  async function save(after: string): Promise<boolean> {
    if (busy) return false;
    setBusy(true);
    setError(null);
    try {
      const outcome = await correctFact({ target: { kind: 'about' }, before: about, after });
      announceChange();
      toast.show({
        text: t('Сохранено'),
        undo: { label: t('Отменить'), onUndo: () => void undo(outcome.id) },
      });
      setBusy(false);
      return true;
    } catch (reason) {
      setError(apiErrorMessage(reason, FAILED));
      setBusy(false);
      return false;
    }
  }
  return { busy, error, save, clearError: setError };
}

interface FormProps {
  readonly about: string;
  readonly onClose: () => void;
}

function AboutForm({ about, onClose }: FormProps) {
  const [text, setText] = useState(about);
  const { busy, error, save, clearError } = useAboutSave(about);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const after = text.trim();
    if (after === about) return onClose();
    if (after === '') return clearError(t('Напишите хотя бы одну строку.'));
    if (await save(after)) onClose();
  }

  return (
    <form className="pf-form mx-edit" aria-label={t('Правка: О себе')} noValidate onSubmit={submit}>
      <div className="pf-f">
        <label htmlFor="mx-about">{t('О себе')}</label>
        <textarea
          id="mx-about"
          rows={5}
          maxLength={FACT_TEXT_MAX}
          value={text}
          aria-invalid={error ? true : undefined}
          onChange={(event) => setText(event.target.value)}
        />
      </div>
      {error ? <StatusLine state="err" text={error} /> : null}
      <div className="mx-place-acts">
        <Button type="submit" busy={busy}>
          {t('Сохранить')}
        </Button>
        <button className="btn is-quiet" type="button" onClick={onClose}>
          {t({ id: 'form.cancel', message: 'Отменить' })}
        </button>
      </div>
    </form>
  );
}

/** Правка «О себе» на месте: сохраняется в профиль, запись попадает в «Историю». */
export function AboutEdit({ about }: { readonly about: string }) {
  const [editing, setEditing] = useState(false);
  if (editing) return <AboutForm about={about} onClose={() => setEditing(false)} />;
  return (
    <div className="entry">
      <div className="grow about">
        {aboutLines(about).map((line, index) => (
          <p key={`${index}:${line}`}>{line}</p>
        ))}
      </div>
      <button
        className="ib"
        type="button"
        aria-label={t('Изменить: О себе')}
        onClick={() => setEditing(true)}
      >
        <Icon name="edit" />
      </button>
    </div>
  );
}
