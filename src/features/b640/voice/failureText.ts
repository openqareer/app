import { t } from '../../../../shared/i18n/t';
import type { DictationFailure } from '../consultant/useDictation';

/**
 * Строка об отказе голосового ввода: нет доступа, запись не началась, не распознано.
 * Читается при отрисовке: язык интерфейса известен не при загрузке модуля.
 */
export const VOICE_FAILURE_TEXT: Record<NonNullable<DictationFailure>, string> = {
  get mic() {
    return t('Нет доступа к микрофону');
  },
  get record() {
    return t('Запись не началась');
  },
  get speech() {
    return t('Не удалось распознать запись');
  },
};
