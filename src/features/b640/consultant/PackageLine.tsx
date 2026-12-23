import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import type { ProfilePackageLineView } from '../../../../shared/profilePackage';
import { t } from '../../../../shared/i18n/t';
import { Icon } from '../kit/Icon';
import { yearsRange } from '../profile/profileModel';
import { canSave, lineText } from './packageModel';

interface EditProps {
  readonly line: ProfilePackageLineView;
  readonly text: string;
  /** Каждое изменение: «Внести в профиль» берёт то, что кандидат видит в поле. */
  readonly onChange: (text: string) => void;
  readonly onSave: () => void;
  readonly onCancel: () => void;
}

/** Правка строки на её месте: в профиль уйдёт этот текст. */
function LineEdit({ line, text, onChange, onSave, onCancel }: EditProps) {
  const fieldId = useId();
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    // Поле и «Сохранить» целиком над закреплёнными кнопками пакета.
    form.current?.querySelector('textarea')?.focus({ preventScroll: true });
    form.current?.scrollIntoView?.({ block: 'nearest' });
  }, []);
  const ready = canSave(line.kind, text);
  function save(event: FormEvent) {
    event.preventDefault();
    if (ready) onSave();
  }
  return (
    <form className="pk-edit" ref={form} onSubmit={save}>
      <label className="vh" htmlFor={fieldId}>
        {t('Текст правки')}
      </label>
      <textarea
        id={fieldId}
        value={text}
        onChange={(event) => onChange(event.target.value)}
      />
      <div className="msg-acts act-row">
        <button className="btn is-sm is-write" type="submit" disabled={!ready}>
          {t('Сохранить')}
        </button>
        <button className="btn is-sm is-line" type="button" onClick={onCancel}>
          {t('Отмена')}
        </button>
      </div>
    </form>
  );
}

/** Что стоит в профиле сейчас: раскрывается под новой строкой. */
function Previous({ kind, previous }: Pick<ProfilePackageLineView, 'kind' | 'previous'>) {
  if (!previous || kind === 'remove') return null;
  return (
    <details className="pk-was">
      <summary>
        <Icon name="down" />
        {t('Показать, что было')}
      </summary>
      <p>{lineText(kind, previous)}</p>
    </details>
  );
}

export interface PackageLineProps {
  readonly line: ProfilePackageLineView;
  /** Поправленный кандидатом текст. */
  readonly edited?: string;
  readonly off: boolean;
  readonly busy: boolean;
  readonly onToggle: () => void;
  /** `undefined` возвращает текст консультанта. */
  readonly onEdit: (text: string | undefined) => void;
}

/** Правка строки: что стояло до неё, и возврат фокуса на «Исправить». */
function useEditing() {
  const pencil = useRef<HTMLButtonElement>(null);
  // Текст до правки: «Отмена» возвращает его. `null` — строка не правится.
  const [before, setBefore] = useState<{ readonly text?: string } | null>(null);
  const [closed, setClosed] = useState(0);
  useEffect(() => {
    if (closed > 0) pencil.current?.focus();
  }, [closed]);
  function close() {
    setBefore(null);
    setClosed((count) => count + 1);
  }
  return { pencil, before, setBefore, close };
}

/** Строка пакета: внести или нет, поправить, посмотреть, что стоит сейчас. */
export function PackageLine({ line, edited, off, busy, onToggle, onEdit }: PackageLineProps) {
  const boxId = useId();
  const { pencil, before, setBefore, close } = useEditing();
  const removed = line.kind === 'remove';
  const text = removed ? (line.previous ?? '') : (edited ?? line.text);
  if (before) {
    return (
      <li className="pk-i">
        <LineEdit
          line={line}
          text={text}
          onChange={onEdit}
          onSave={close}
          onCancel={() => {
            onEdit(before.text);
            close();
          }}
        />
      </li>
    );
  }
  const { startDate, endDate, current } = line.period ?? {};
  const period = yearsRange(startDate, endDate, current ?? false);
  return (
    <li className={off ? 'pk-i is-off' : 'pk-i'}>
      <input id={boxId} type="checkbox" checked={!off} disabled={busy} onChange={onToggle} />
      <label className="pk-t" htmlFor={boxId}>
        {line.kind === 'project' ? <b>{line.group}</b> : null}
        {lineText(line.kind, text)}
        {period ? <span className="pk-when">{period}</span> : null}
      </label>
      {removed ? null : (
        <button
          className="icon-btn"
          type="button"
          ref={pencil}
          disabled={busy}
          aria-label={t('Исправить: {text}', { text: text.slice(0, 60) })}
          onClick={() => setBefore({ text: edited })}
        >
          <Icon name="edit" />
        </button>
      )}
      <Previous kind={line.kind} previous={line.previous} />
    </li>
  );
}
