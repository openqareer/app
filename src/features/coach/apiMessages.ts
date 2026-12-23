/**
 * Тексты клиента API. Он грузится на каждой странице сайта, поэтому переводчик сюда не тянем:
 * другой язык подставляет его словарь (`features/i18n/activateDictionary`, B845).
 */
const RUSSIAN = {
  network: 'Не удалось связаться с сервисом. Проверьте соединение и повторите.',
  malformed: 'Сервис вернул ответ неожиданной формы. Повторите запрос.',
  unavailable: 'Эта функция пока недоступна. Попробуйте позже.',
  failed: 'Сервис не завершил действие. Попробуйте ещё раз.',
  unparsed: 'Ответ сервиса не разобран.',
  unexpectedShape: 'Сервис вернул ответ неожиданной формы.',
  deliveryIncomplete: 'Не удалось получить ответ полностью. Повторите попытку.',
  stillRunning: 'Ответ ещё готовится. Откройте разговор чуть позже — генерация не повторится.',
  twoFactorCode: 'Введите код из приложения-аутентификатора.',
} as const;

export type ApiMessages = Readonly<Record<keyof typeof RUSSIAN, string>>;

let current: ApiMessages = RUSSIAN;

export function apiMessages(): ApiMessages {
  return current;
}

export function setApiMessages(messages: ApiMessages): void {
  current = messages;
}
