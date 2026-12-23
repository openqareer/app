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
    unparsed: t('Ответ сервиса не разобран.'),
    unexpectedShape: t('Сервис вернул ответ неожиданной формы.'),
    deliveryIncomplete: t('Не удалось получить ответ полностью. Повторите попытку.'),
    stillRunning: t('Ответ ещё готовится. Откройте разговор чуть позже — генерация не повторится.'),
    twoFactorCode: t('Введите код из приложения-аутентификатора.'),
  });
}
