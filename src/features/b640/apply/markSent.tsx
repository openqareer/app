import { t } from '../../../../shared/i18n/t';
import { useCallback, useState } from 'react';
import { CoachApiError } from '../../coach/apiClient';
import { StatusLine } from '../kit';

const RETRY_PAUSES_MS = [1_000, 4_000] as const;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * B870: отклик уже ушёл на площадку, поэтому повторяется только запись о нём. Повтор, не нашедший
 * строку очереди, значит: прежняя попытка её закрыла, а ответ потерялся.
 */
export async function deliverMark(write: () => Promise<unknown>, pause = wait): Promise<void> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      await write();
      return;
    } catch (reason) {
      const refusal = reason instanceof CoachApiError ? reason : null;
      if (attempt > 0 && refusal?.code === 'manual_application_not_found') return;
      const delay = RETRY_PAUSES_MS[attempt];
      if (!refusal?.retryable || delay === undefined) throw reason;
      await pause(delay);
    }
  }
}

export interface KeptMark {
  /** Отметка отклика; отказ запоминается и возвращается вызвавшему. */
  readonly run: () => Promise<void>;
  readonly failed: boolean;
}

export function useKeptMark(mark: () => Promise<void>): KeptMark {
  const [failed, setFailed] = useState(false);
  const run = useCallback(async () => {
    try {
      await mark();
      setFailed(false);
    } catch (reason) {
      setFailed(true);
      throw reason;
    }
  }, [mark]);
  return { run, failed };
}

/** B870: отклик из приложения ушёл, а отметка не прошла. «Повторить» пишет только отметку. */
export function UnsavedMark({ mark }: { readonly mark: KeptMark }) {
  if (!mark.failed) return null;
  return (
    <StatusLine
      state="err"
      text={t('Отметка не сохранилась. Повторите.')}
      action={
        <button
          className="row-act"
          type="button"
          onClick={() => void mark.run().catch(() => undefined)}
        >
          {t('Повторить')}
        </button>
      }
    />
  );
}
