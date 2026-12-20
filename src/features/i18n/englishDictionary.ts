import { messages } from '../../../shared/i18n/catalogs/en';
import { createTranslator, setTranslatorSource, t } from '../../../shared/i18n/t';
import { setApiMessages } from '../coach/apiMessages';

/** Отдельный кусок сборки: русскому интерфейсу он не грузится. */
export function activateEnglish(): void {
  const translator = createTranslator('en', messages);
  setTranslatorSource(() => translator);
  setApiMessages({
    network: t('Не удалось связаться с сервисом. Проверьте соединение и повторите.'),
    malformed: t('Сервис вернул ответ неожиданной формы. Повторите запрос.'),
    unavailable: t('Эта функция пока недоступна. Попробуйте позже.'),
    failed: t('Сервис не завершил действие. Попробуйте ещё раз.'),
  });
}
