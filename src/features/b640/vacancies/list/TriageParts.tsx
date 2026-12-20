import { t } from '../../../../../shared/i18n/t';
import { useEffect, useRef } from 'react';
import { Icon, Link } from '../../kit';
import { buildNodePath } from '../../routes';
import { rich } from '../../../i18n/rich';
import type { CurrentQuestion } from './triageModel';
import { useWideList } from './useWideList';

const NUM = { n: (text: string) => <span className="num">{text}</span> };

/** Признак режима «Помочь выбрать» в адресе подборки (v09 — состояние s07). */
export const REVIEW_PARAM = 'mode=review';

function reviewPath(): string {
  return `${buildNodePath('s07')}?${REVIEW_PARAM}`;
}

/** Переход по ссылке «Помочь выбрать» (v09) включает режим, как только подборка прочитана. */
export function useReviewDeepLink(rows: number, start: () => void): void {
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || rows === 0) return;
    if (!window.location.search.includes(REVIEW_PARAM)) return;
    opened.current = true;
    start();
  }, [rows, start]);
}

/** «Помочь выбрать»: ссылка на режим списка v09 (состояние узла s07); нажатие включает режим на месте. */
export function ReviewButton({ active, onClick }: { active: boolean; onClick: () => void }) {
  const wide = useWideList();
  return (
    <Link
      className={wide ? 'btn is-quiet va-review' : 'btn va-review'}
      to={reviewPath()}
      aria-current={active ? 'true' : undefined}
      onClick={(event) => {
        event.preventDefault();
        onClick();
      }}
    >
      {wide ? null : <Icon name="chat" />}
      {t('Помочь выбрать')}
    </Link>
  );
}

/** Один вопрос разбора: «k из N», текст, «Да» и «Нет». */
export function TriageQuestion({ question, onAnswer }: { question: CurrentQuestion; onAnswer: (value: boolean) => void }) {
  return (
    <div className="vz-q1" role="group" aria-labelledby="vz-q1-t">
      <p className="vz-q1-t" id="vz-q1-t">
        <span className="vz-q1-n num">
          {t('{number} из {total}', { number: question.number, total: question.total })}
        </span>
        {question.text}
      </p>
      <div className="vz-q1-a">
        <button className="btn is-sm" type="button" onClick={() => onAnswer(true)}>
          {t('Да')}
        </button>
        <button className="btn is-sm" type="button" onClick={() => onAnswer(false)}>
          {t('Нет')}
        </button>
      </div>
    </div>
  );
}

/** Полоса режима: «Скрыть выбранные · N» и «Отмена». На 390 стили макета закрепляют её внизу. */
export function TriageBar({
  count,
  busy,
  loading = false,
  onHide,
  onCancel,
}: {
  count: number;
  busy: boolean;
  /** Идёт повторный разбор: число и отметки ещё прежние, скрывать по ним нельзя. */
  loading?: boolean;
  onHide: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="vz-bar" role="group" aria-label={t('Помочь выбрать')}>
      {count > 0 ? (
        <button
          className="btn is-primary"
          type="button"
          disabled={busy || loading}
          aria-busy={busy || undefined}
          onClick={onHide}
        >
          {rich(t('Скрыть выбранные · <n>{count}</n>', { count }), NUM)}
        </button>
      ) : null}
      <button className="btn" type="button" disabled={busy} onClick={onCancel}>
        {t('Отмена')}
      </button>
    </div>
  );
}

export type TriageStatusProps =
  | { readonly kind: 'loading'; readonly total: number }
  | { readonly kind: 'weak'; readonly keep: number; readonly total: number }
  /** Итог разбора, в котором скрывать нечего: режим уже закрыт, строка стоит на его месте. */
  | { readonly kind: 'nothing'; readonly total: number; readonly pool?: number }
  /** Подборка больше потолка разбора: разобраны первые `total` из `pool`. */
  | { readonly kind: 'capped'; readonly total: number; readonly pool: number };

/** Итог, в котором скрывать нечего, и итог по первым `total` строкам подборки. */
function doneText(props: Extract<TriageStatusProps, { kind: 'nothing' | 'capped' }>): string {
  const { kind, total, pool } = props;
  if (kind === 'capped') {
    return t(
      'Разобраны первые <n>{total}</n> из <n>{pool}</n> {pool, plural, one {вакансии} other {вакансий}}',
      { total, pool },
    );
  }
  if (pool !== undefined) {
    return t(
      'Скрывать нечего: разобраны первые <n>{total}</n> из <n>{pool}</n> {pool, plural, one {вакансии} other {вакансий}}',
      { total, pool },
    );
  }
  if (total === 1) return t('Скрывать нечего: вакансия подходит');
  return t(
    'Скрывать нечего: все <n>{total}</n> {total, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}} подходят',
    { total },
  );
}

export function TriageStatus(props: TriageStatusProps) {
  if (props.kind === 'loading') {
    return (
      <p className="vz-st" role="status" aria-busy="true">
        <Icon name="hourglass" />
        {rich(
          t(
            'Разбираем <n>{total}</n> {total, plural, one {вакансию} few {вакансии} many {вакансий} other {вакансии}}…',
            { total: props.total },
          ),
          NUM,
        )}
      </p>
    );
  }
  const text =
    props.kind === 'weak'
      ? t('Подборка слабо совпадает · подходит <n>{keep}</n> из <n>{total}</n>', {
          keep: props.keep,
          total: props.total,
        })
      : doneText(props);
  return (
    <p className="vz-st" role="status">
      {rich(text, NUM)}
    </p>
  );
}

/** Сбой разбора или скрытия: строка с «Повторить» на месте, режим остаётся открытым. */
export function TriageError({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <div className="vl-err" role="alert">
      <Icon name="warn" />
      <span>{text}</span>
      <button className="row-act" type="button" onClick={onRetry}>
        <Icon name="refresh" />
        {t('Повторить')}
      </button>
    </div>
  );
}
