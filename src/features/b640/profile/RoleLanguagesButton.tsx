import { t } from '../../../../shared/i18n/t';
import { useState } from 'react';
import type { ResumeDraft } from '../../resume/resumeTypes';
import { Dialog, useToast } from '../kit';
import { languageRow } from './profileModel';
import { languagesToSave } from './roleLanguages';
import './role-languages.css';

const FAILED = t('Языки не сохранились. Повторите.');

interface Props {
  readonly title: string;
  readonly line: string;
  readonly draft: ResumeDraft;
  readonly chosen: readonly string[] | null;
  readonly onSave: (title: string, languages: readonly string[] | null) => Promise<void>;
}

function namesOf(draft: ResumeDraft) {
  return (draft.languages ?? []).flatMap((item) => {
    const row = languageRow(item);
    return row ? [{ value: (item.name ?? '').trim(), label: row.name }] : [];
  });
}

interface PickerProps {
  readonly title: string;
  readonly options: readonly { readonly value: string; readonly label: string }[];
  readonly picked: readonly string[];
  readonly busy: boolean;
  readonly onPick: (next: readonly string[]) => void;
  readonly onClose: () => void;
  readonly onSave: () => void;
}

function LanguagePicker({ title, options, picked, busy, onPick, onClose, onSave }: PickerProps) {
  const toggle = (value: string, on: boolean) =>
    onPick(
      options
        .map((option) => option.value)
        .filter((item) => (item === value ? on : picked.includes(item))),
    );
  return (
    <Dialog
      open
      onClose={onClose}
      title={t('Языки в резюме')}
      subtitle={title}
      footer={
        <button
          className="btn is-primary"
          type="button"
          disabled={busy || picked.length === 0}
          onClick={onSave}
        >
          {t('Сохранить')}
        </button>
      }
    >
      <ul className="rr-lang-list">
        {options.map(({ value, label }) => (
          <li key={value}>
            <label>
              <input
                type="checkbox"
                checked={picked.includes(value)}
                onChange={(event) => toggle(value, event.target.checked)}
              />
              {label}
            </label>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

/**
 * B854: языки резюме под роль. Строка выглядит как в макете, нажатие открывает выбор
 * из языков профиля; с одним языком выбирать нечего.
 */
export function RoleLanguagesButton({ title, line, draft, chosen, onSave }: Props) {
  const all = namesOf(draft);
  const [picked, setPicked] = useState<readonly string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  if (all.length < 2) return <>{line}</>;
  const values = all.map((item) => item.value);
  const kept = values.filter((value) => chosen?.includes(value));
  const start = kept.length > 0 ? kept : values;

  async function save(next: readonly string[]) {
    setBusy(true);
    try {
      await onSave(title, languagesToSave(values, next));
      setPicked(null);
    } catch {
      toast.show({ text: FAILED });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        className="rr-langs"
        type="button"
        aria-label={t('{line}: изменить языки резюме «{title}»', { line, title })}
        onClick={() => setPicked(start)}
      >
        {line}
      </button>
      {picked ? (
        <LanguagePicker
          title={title}
          options={all}
          picked={picked}
          busy={busy}
          onPick={setPicked}
          onClose={() => setPicked(null)}
          onSave={() => void save(picked)}
        />
      ) : null}
    </>
  );
}
