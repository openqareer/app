import { StatusLine } from '../kit';
import { t } from '../../../../shared/i18n/t';

/** Ошибка на месте действия с «Повторить». */
export function PlatformRetry({ text, onRetry }: { readonly text: string; readonly onRetry: () => void }) {
  return (
    <StatusLine
      state="err"
      text={text}
      action={
        <button className="btn is-sm" type="button" onClick={onRetry}>
          {t('Повторить')}
        </button>
      }
    />
  );
}
