import { t } from '../../../../shared/i18n/t';
import { Icon } from '../kit/Icon';
import { useUpdateView } from './updateView';

/** B987, макеты a06–a09: плашка обновления на «Сегодня»; на других экранах — значок в рейке. */
export function UpdatePlate() {
  const view = useUpdateView();
  if (!view) return null;
  const { kind, icon, text, button, percent, isBusy, onPress } = view;
  const isDownloading = kind === 'downloading';
  return (
    // Проценты меняются часто: пока идёт загрузка, вслух их не читаем.
    <section
      className={`upd-plate is-${kind}`}
      role={isDownloading ? undefined : 'status'}
      aria-label={t('Обновление приложения')}
    >
      <Icon name={icon} />
      <div className="upd-plate-t">
        <b>{text}</b>
        {isDownloading ? (
          <progress className="upd-bar" value={percent} max={100} aria-label={t('Загрузка обновления')} />
        ) : null}
      </div>
      {button ? (
        <button
          type="button"
          className={kind === 'ready' ? 'btn is-primary' : 'btn'}
          disabled={isBusy}
          aria-busy={isBusy || undefined}
          onClick={onPress}
        >
          {button}
        </button>
      ) : null}
    </section>
  );
}
