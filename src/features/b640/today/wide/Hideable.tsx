import { useState, type ReactNode } from 'react';
import { t } from '../../../../../shared/i18n/t';
import { saveTodayDismissal } from '../../../today/todayApi';
import { Button, StatusLine } from '../../kit';

/** Что скрыто крестиком: пришедшее с сервера плюс нажатое на этом экране. */
export interface Dismissals {
  readonly hidden: (key: string) => boolean;
  /** Скрыто только что: на месте карточки стоит «Вернуть». */
  readonly justHidden: readonly string[];
  readonly failed: boolean;
  readonly set: (key: string, hidden: boolean) => void;
}

export function useDismissals(saved: readonly string[] | undefined): Dismissals {
  const [local, setLocal] = useState<Readonly<Record<string, boolean>>>({});
  const [failed, setFailed] = useState(false);
  const set = (key: string, hidden: boolean) => {
    setFailed(false);
    setLocal((current) => ({ ...current, [key]: hidden }));
    saveTodayDismissal(key, hidden).catch(() => {
      // Не сохранилось — возвращаем как было и говорим об этом.
      setLocal((current) => ({ ...current, [key]: !hidden }));
      setFailed(true);
    });
  };
  return {
    hidden: (key) => local[key] ?? saved?.includes(key) ?? false,
    justHidden: Object.keys(local).filter((key) => local[key]),
    failed,
    set,
  };
}

export function UndoLine({
  text,
  onUndo,
  busy = false,
}: {
  readonly text: string;
  readonly onUndo: () => void;
  readonly busy?: boolean;
}) {
  return (
    <div className="td-undo" role="status">
      <span>{text}</span>
      <Button variant="quiet" busy={busy} onClick={onUndo}>
        {t('Вернуть')}
      </Button>
    </div>
  );
}

/** Маленький серый крестик в углу карточки; область нажатия 44×44. */
export function HideButton({ onHide }: { readonly onHide: () => void }) {
  return (
    <button type="button" className="td-hide" aria-label={t('Скрыть')} onClick={onHide}>
      <span aria-hidden="true">×</span>
    </button>
  );
}

/** Карточка с крестиком; скрытая прежде не рисуется вовсе. */
export function Hideable({
  cardKey,
  dismissals,
  children,
}: {
  readonly cardKey: string;
  readonly dismissals: Dismissals;
  readonly children: ReactNode;
}) {
  if (dismissals.hidden(cardKey)) return null;
  return (
    <div className="td-hideable">
      {children}
      <HideButton onHide={() => dismissals.set(cardKey, true)} />
    </div>
  );
}

export function DismissalLines({ dismissals }: { readonly dismissals: Dismissals }) {
  return (
    <>
      {dismissals.failed ? (
        <StatusLine state="err" text={t('Не получилось сохранить. Повторите.')} />
      ) : null}
      {dismissals.justHidden.map((key) => (
        <UndoLine
          key={key}
          text={key.startsWith('silent:') ? t('Строка скрыта') : t('Скрыто')}
          onUndo={() => dismissals.set(key, false)}
        />
      ))}
    </>
  );
}
