import { t } from '../../../../shared/i18n/t';
import { useState, type FormEvent } from 'react';
import { apiErrorMessage } from '../../coach/apiClient';
import { FACT_TEXT_MAX } from '../../../../shared/factCorrection';
import { saveResumeStudioDraft } from '../../resume/resumeApi';
import type { ResumeDraft } from '../../resume/resumeTypes';
import { Button, Icon, StatusLine, useToast } from '../kit';
import { freshDraft } from './ExperienceEditScreen';
import { useReturnFocus } from './useReturnFocus';
import { correctFact, revertFactCorrection } from './factCorrectionApi';
import { PROFILE_CHANGED } from './profileChanged';
import { aboutLines } from './profileModel';

const FAILED = t('Не удалось сохранить. Нажмите ещё раз.');

function announceChange(): void {
  window.dispatchEvent(new Event(PROFILE_CHANGED));
}

/** «О себе», которого не было, исправлять нечем: пишем черновик профиля целиком. */
async function writeAbout(about: string | undefined): Promise<void> {
  const draft = await freshDraft();
  // Связи прежнего текста (факт, автор) к новому не относятся.
  const {
    about: _about,
    aboutMemoryId: _fact,
    aboutOrigin: _origin,
    ...candidate
  } = draft.candidate as ResumeDraft['candidate'] & {
    readonly aboutMemoryId?: string;
    readonly aboutOrigin?: unknown;
  };
  await saveResumeStudioDraft({
    ...draft,
    candidate: about ? { ...candidate, about } : candidate,
  } as ResumeDraft);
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

  async function undo(id: string | null) {
    try {
      if (id === null) await writeAbout(undefined);
      else await revertFactCorrection(id);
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
      let id: string | null = null;
      if (about) id = (await correctFact({ target: { kind: 'about' }, before: about, after })).id;
      else await writeAbout(after);
      announceChange();
      toast.show({
        text: t('Сохранено'),
        undo: { label: t('Отменить'), onUndo: () => void undo(id) },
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
    <form
      className="pf-form mx-place mx-edit"
      aria-label={t('Правка: О себе')}
      noValidate
      onSubmit={submit}
    >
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

interface Props {
  readonly about?: string;
  /** 390: строки списком, как в остальных разделах профиля. */
  readonly list?: boolean;
}

function AboutView({
  about,
  list,
  onEdit,
}: Required<Pick<Props, 'about'>> & Props & { onEdit: () => void }) {
  const lines = aboutLines(about).map((line, index) => (
    <p className={list ? 'prec-about' : undefined} key={`${index}:${line}`}>
      {line}
    </p>
  ));
  const pencil = (
    <button
      className={list ? 'row-act' : 'ib'}
      data-opens="about"
      type="button"
      aria-label={t('Изменить: О себе')}
      onClick={onEdit}
    >
      <Icon name="edit" />
    </button>
  );
  if (list) {
    return (
      <ul className="psec-list">
        <li className="rec prec">
          <span className="rec-text">{lines}</span>
          {pencil}
        </li>
      </ul>
    );
  }
  return (
    <div className="entry">
      <div className="grow about">{lines}</div>
      {pencil}
    </div>
  );
}

/** Правка «О себе» на месте: сохраняется в профиль, запись попадает в «Историю». */
export function AboutEdit({ about, list = false }: Props) {
  const [editing, setEditing] = useState(false);
  const box = useReturnFocus<HTMLDivElement>(editing ? 'about' : null);
  const open = () => setEditing(true);
  return (
    <div ref={box}>
      {editing ? (
        <AboutForm about={about ?? ''} onClose={() => setEditing(false)} />
      ) : about ? (
        <AboutView about={about} list={list} onEdit={open} />
      ) : (
        <p className="rec">
          <span className="rec-text dim">{t('Не указано')}</span>
          <button className="row-act" data-opens="about" type="button" onClick={open}>
            {t('Добавить')}
          </button>
        </p>
      )}
    </div>
  );
}
