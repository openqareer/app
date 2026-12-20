import type { Messages } from '@lingui/core';
import type { TranslatedLanguage } from '../../../shared/i18n/language';
import { createTranslator, setTranslatorSource, t } from '../../../shared/i18n/t';
import { setApiMessages } from '../coach/apiMessages';

/** Отдельный кусок сборки: русскому интерфейсу он не грузится. */
export function activateDictionary(language: TranslatedLanguage, messages: Messages): void {
  const translator = createTranslator(language, messages);
  setTranslatorSource(() => translator);
  setApiMessages({
    network: t('Не удалось связаться с сервисом. Проверьте соединение и повторите.'),
    malformed: t('Сервис вернул ответ неожиданной формы. Повторите запрос.'),
    unavailable: t('Эта функция пока недоступна. Попробуйте позже.'),
    failed: t('Сервис не завершил действие. Попробуйте ещё раз.'),
  });
}
