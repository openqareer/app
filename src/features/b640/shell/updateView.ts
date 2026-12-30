import { useSyncExternalStore } from 'react';
import { t } from '../../../../shared/i18n/t';
import type { AppUpdateStatusData } from '../../appUpdate/appUpdateTypes';
import { desktopUpdater } from '../../appUpdate/useDesktopUpdater';
import type { IconName } from '../kit/Icon';

/** Обновление глазами кандидата: значок в рейке и плашка на «Сегодня» (макеты a06–a09). */
export interface UpdateView {
  readonly kind: 'available' | 'downloading' | 'ready' | 'error';
  readonly icon: IconName;
  /** Подсказка значка и его подпись для экранного диктора. */
  readonly tip: string;
  readonly label: string;
  /** Строка и кнопка плашки. */
  readonly text: string;
  readonly button: string | null;
  readonly percent: number;
  readonly isBusy: boolean;
  /** Речь о перезапуске скачанной версии, а не о её загрузке. */
  readonly isRestart: boolean;
  readonly onPress: () => void;
  /** Значок без видимой подписи не перезапускает поверх несохранённого текста. */
  readonly isIconActive: boolean;
}

type ReadyView = Pick<UpdateView, 'tip' | 'label' | 'text' | 'button'>;

const READY = (): ReadyView => ({
  tip: t('Новая версия готова — применится при перезапуске'),
  label: t('Новая версия готова и применится при перезапуске. Нажмите, чтобы перезапустить сейчас'),
  text: t('Обновление готово'),
  button: t('Перезапустить'),
});

function sameText(text: string, button: string | null): ReadyView {
  return { tip: text, label: text, text, button };
}

function readyView(status: AppUpdateStatusData): UpdateView {
  const { state, errorMessage, isTextUnsaved = false } = status;
  const isSending = state === 'busy_sending';
  const isBusy = isSending || state === 'restarting';
  const base = {
    percent: 0,
    isBusy,
    isRestart: true,
    onPress: desktopUpdater.actions.onRestart,
    isIconActive: !isBusy && !isTextUnsaved,
  };
  if (errorMessage) {
    const button = isTextUnsaved ? t('Перезапустить без сохранения') : t('Перезапустить');
    return { ...base, ...sameText(errorMessage, button), kind: 'error', icon: 'warn' };
  }
  const words = isSending ? sameText(t('Перезапустим, когда закончится отправка'), null) : READY();
  return { ...base, ...words, kind: 'ready', icon: 'refresh' };
}

export function updateView(status: AppUpdateStatusData): UpdateView | null {
  const { actions } = desktopUpdater;
  const base = { percent: 0, isBusy: false, isRestart: false, isIconActive: true };
  switch (status.state) {
    case 'available':
      return {
        ...base,
        kind: 'available',
        icon: 'download',
        tip: t('Доступна новая версия'),
        label: t('Доступна новая версия. Нажмите, чтобы загрузить'),
        text: t('Доступно обновление'),
        button: t('Загрузить'),
        onPress: actions.onInstall,
      };
    case 'downloading': {
      const percent = status.info.progressPercent ?? 0;
      return {
        ...base,
        kind: 'downloading',
        icon: 'download',
        percent,
        tip: t('Загружается: {percent} %', { percent }),
        label: t('Загружается новая версия: {percent} %', { percent }),
        text: t('Загружаем обновление · {percent} %', { percent }),
        button: null,
        onPress: () => undefined,
        isIconActive: false,
      };
    }
    case 'error':
      return {
        ...base,
        kind: 'error',
        icon: 'warn',
        tip: t('Не загрузилось — нажмите, чтобы повторить'),
        label: t('Не удалось загрузить новую версию. Нажмите, чтобы повторить'),
        text: t('Не удалось загрузить обновление'),
        button: t('Повторить'),
        onPress: actions.onRetryNow,
      };
    case 'ready':
    case 'restarting':
    case 'busy_sending':
      return readyView(status);
    default:
      return null;
  }
}

/** В браузере обновлений нет: состояние всегда `idle`, вид — `null`. */
export function useUpdateView(): UpdateView | null {
  return updateView(
    useSyncExternalStore(
      desktopUpdater.subscribe,
      desktopUpdater.getStatus,
      desktopUpdater.getStatus,
    ),
  );
}

const isRestartOffered = (): boolean => {
  const { state, errorMessage } = desktopUpdater.getStatus();
  return state === 'ready' && !errorMessage;
};

/** Макет a08: залита «Перезапустить» в плашке, поэтому дело дня на «Сегодня» отдаёт заливку. */
export function useRestartOffered(): boolean {
  return useSyncExternalStore(desktopUpdater.subscribe, isRestartOffered, isRestartOffered);
}
