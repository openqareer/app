import { useEffect, useRef, useState } from 'react';
import { t } from '../../../../../../shared/i18n/t';
import { Icon, Link } from '../../../kit';
import { buildNodePath } from '../../../routes';
import {
  applyFailure,
  applyLinkedinAbout,
  readLinkedinApplyTarget,
  showLinkedinToCandidate,
  type ApplyFailure,
  type LinkedinApplyTarget,
} from '../linkedinApply';

export function useLinkedinApplyTarget(): LinkedinApplyTarget | null {
  const [target, setTarget] = useState<LinkedinApplyTarget | null>(null);
  useEffect(() => {
    let live = true;
    void readLinkedinApplyTarget().then((found) => {
      if (live) setTarget(found);
    });
    return () => {
      live = false;
    };
  }, []);
  return target;
}

export type ApplyState =
  | { readonly kind: 'idle' | 'busy' | 'applied' }
  | { readonly kind: 'failed'; readonly failure: ApplyFailure };

/** Одна запись по нажатию. `onApplied` отмечает предложение выполненным на сервере. */
export function useApply(onApplied: () => void) {
  const [state, setState] = useState<ApplyState>({ kind: 'idle' });
  const running = useRef(false);
  async function apply(input: Parameters<typeof applyLinkedinAbout>[0]) {
    if (running.current) return;
    running.current = true;
    setState({ kind: 'busy' });
    const code = await applyLinkedinAbout(input);
    running.current = false;
    if (code === null) {
      setState({ kind: 'applied' });
      onApplied();
    } else setState({ kind: 'failed', failure: applyFailure(code) });
  }
  return { state, apply };
}

export function ApplyControl({
  state,
  label,
  textId,
  onApply,
}: {
  readonly state: ApplyState;
  readonly label: string;
  readonly textId: string;
  readonly onApply: () => void;
}) {
  const status = useRef<HTMLSpanElement>(null);
  // Фокус с исчезнувшей кнопки — на отметку, а не в начало страницы.
  useEffect(() => {
    if (state.kind === 'applied') status.current?.focus();
  }, [state.kind]);
  if (state.kind === 'applied') {
    return (
      <span className="li-done" role="status" tabIndex={-1} ref={status}>
        <Icon name="check" />
        {t('Обновлено в LinkedIn')}
      </span>
    );
  }
  const busy = state.kind === 'busy';
  return (
    <button
      className="btn is-sm"
      type="button"
      aria-label={t('Применить: {label}', { label })}
      aria-describedby={textId}
      aria-busy={busy || undefined}
      disabled={busy}
      onClick={onApply}
    >
      <Icon name="check" />
      {t({ id: 'linkedin.apply', message: 'Применить' })}
    </button>
  );
}

/** Что идёт сейчас или что не вышло — под предложением; из отказа всегда есть ход дальше. */
export function ApplyNote({ state }: { readonly state: ApplyState }) {
  if (state.kind === 'busy') {
    return (
      <p className="b6-now" role="status">
        {t('Вносим текст в LinkedIn, это займёт до минуты')}
      </p>
    );
  }
  if (state.kind !== 'failed') return null;
  const { text, next } = state.failure;
  return (
    <p className="b6-erow" role="alert">
      <Icon name="warn" />
      <span>{text}</span>
      {next === 'import' ? (
        <Link className="btn is-line" to={buildNodePath('n03')}>
          {t('Обновить импорт')}
        </Link>
      ) : (
        <button
          className="btn is-line"
          type="button"
          onClick={() => void showLinkedinToCandidate(next)}
        >
          {t('Открыть LinkedIn')}
        </button>
      )}
    </p>
  );
}
