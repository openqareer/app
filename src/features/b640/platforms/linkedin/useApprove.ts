import { useState } from 'react';
import { t } from '../../../../../shared/i18n/t';
import type { Approve } from './feedDraft';
import { approveFeedPosts } from './linkedinQueueApi';

const reason = (code: string): string => {
  switch (code) {
    case 'not_found':
      return t('черновик не найден');
    case 'already_published':
      return t('уже опубликован');
    case 'already_queued':
      return t('уже в очереди');
    case 'no_slot':
      return t('нет свободного слота ритма');
    default:
      return code;
  }
};

/** «Одобрить» один или все: что не встало в очередь, называется причиной. */
export function useApprove(reload: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // «Повторить» повторяет ту же отправку, а не одобряет все черновики.
  const [last, setLast] = useState<Parameters<Approve>[0]>([]);
  const run: Approve = (ids) => {
    setLast(ids);
    setBusy(true);
    setError(null);
    approveFeedPosts(ids)
      .then(({ results }) => {
        const failed = results.flatMap((result) => (result.ok ? [] : [reason(result.reason)]));
        if (failed.length)
          setError(
            t('Не всё поставлено в очередь: {reasons}', {
              reasons: [...new Set(failed)].join(', '),
            }),
          );
        reload();
      })
      .catch(() => setError(t('Не удалось одобрить. Попробуйте ещё раз')))
      .finally(() => setBusy(false));
  };
  return { busy, error, run, retry: () => run(last) };
}
