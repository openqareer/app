import { t } from '../../../../shared/i18n/t';
import { StatusLine } from '../kit';

/** Ошибка на месте действия с «Повторить». */
export function RetryLine({
  text,
  onRetry,
  line = false,
}: {
  readonly text: string;
  readonly onRetry: () => void;
  /** Карточка компании по макету: обведённая кнопка в полный рост вместо маленькой. */
  readonly line?: boolean;
}) {
  return (
    <StatusLine
      state="err"
      text={text}
      action={
        <button className={line ? 'btn is-line' : 'btn is-sm'} type="button" onClick={onRetry}>
          {t('Повторить')}
        </button>
      }
    />
  );
}
