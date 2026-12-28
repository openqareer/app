import { useSyncExternalStore } from 'react';
import { t } from '../../../../shared/i18n/t';
import { desktopUpdater } from '../../appUpdate/useDesktopUpdater';
import { StatusLine } from '../kit/ResultLine';

/** Экран, где версия и перезапуск уже показаны на месте. */
const OWN_STATUS = 'n06';

/** B987: скачанная версия ждёт перезапуска. В браузере обновлений нет, полосы тоже. */
export function UpdateReadyBanner({ node }: { readonly node: string | null }) {
  const { state, errorMessage, isTextUnsaved } = useSyncExternalStore(
    desktopUpdater.subscribe,
    desktopUpdater.getStatus,
    desktopUpdater.getStatus,
  );
  if (state === 'busy_sending') {
    return (
      <div className="rimp">
        <StatusLine state="wait" text={t('Перезапустим, когда закончится отправка')} />
      </div>
    );
  }
  const isRestarting = state === 'restarting';
  if ((state !== 'ready' && !isRestarting) || (node === OWN_STATUS && !errorMessage)) return null;
  return (
    <div className="rimp">
      <StatusLine
        className="is-update"
        state={errorMessage ? 'err' : 'ok'}
        text={errorMessage ?? t('Обновление готово')}
        action={
          <button
            type="button"
            className="btn is-quiet"
            disabled={isRestarting}
            aria-busy={isRestarting || undefined}
            onClick={desktopUpdater.actions.onRestart}
          >
            {isTextUnsaved ? t('Перезапустить без сохранения') : t('Перезапустить')}
          </button>
        }
      />
    </div>
  );
}
