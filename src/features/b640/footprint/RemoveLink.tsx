import { t } from '../../../../shared/i18n/t';
import { useState } from 'react';
import { useToast } from '../kit/Toast';
import { removeLink, saveLink } from './profileLinks';
import { reportFailure } from './reportFailure';

/** «Убрать» у ссылки в «Данных для поиска»; тост даёт вернуть её (B668). */
export function RemoveLink({
  link,
  named = false,
}: {
  readonly link: string;
  /** v2: тост называет убранную ссылку. */
  readonly named?: boolean;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function restore() {
    try {
      if ((await saveLink(link)) === 'full') toast.show({ text: t('В профиле уже 20 ссылок') });
    } catch (reason) {
      reportFailure('restoreLink', reason);
      toast.show({ text: t('Ссылка не вернулась') });
    }
  }

  async function remove() {
    if (busy) return;
    setBusy(true);
    try {
      await removeLink(link);
      toast.show({
        text: named ? t('Ссылка {link} убрана', { link }) : t('Ссылка убрана'),
        undo: { label: t('Отменить'), onUndo: () => void restore() },
      });
    } catch (reason) {
      reportFailure('removeLink', reason);
      toast.show({ text: t('Ссылка не убрана') });
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      className="row-act"
      type="button"
      disabled={busy}
      aria-label={t('Убрать {link}', { link })}
      onClick={() => void remove()}
    >
      {t('Убрать')}
    </button>
  );
}
