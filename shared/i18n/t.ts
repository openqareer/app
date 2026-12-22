import { setupI18n, type I18n, type Messages } from '@lingui/core';
import { compileMessage } from '@lingui/message-utils/compileMessage';
import { SOURCE_LANGUAGE, type InterfaceLanguage } from './language';

/** Омонимам нужен свой ключ: «Отклик» — и заявка, и действие. */
export interface KeyedMessage {
  readonly id: string;
  readonly message: string;
}

export type MessageValues = Readonly<Record<string, unknown>>;

export function createTranslator(language: InterfaceLanguage, messages: Messages = {}): I18n {
  const translator = setupI18n({ locale: language, messages: { [language]: messages } });
  // Русский источник собирается на ходу: ему словарь не нужен.
  translator.setMessagesCompiler(compileMessage);
  return translator;
}

const source = createTranslator(SOURCE_LANGUAGE);
let currentTranslator: () => I18n = () => source;

/** Кто отвечает за язык: в браузере он один на страницу, на сервере — свой у каждого запроса. */
export function setTranslatorSource(resolve: (() => I18n) | null): void {
  currentTranslator = resolve ?? (() => source);
}

const LOCALES: Readonly<Record<InterfaceLanguage, string>> = {
  ru: 'ru-RU',
  en: 'en-US',
  de: 'de-DE',
  es: 'es-ES',
  'pt-BR': 'pt-BR',
  fr: 'fr-FR',
};

/** Язык, на котором сейчас отвечает `t()`. */
export function interfaceLanguage(): InterfaceLanguage {
  return currentTranslator().locale as InterfaceLanguage;
}

/**
 * Синхронный рендер на заданном языке: сборка страниц делает их на нескольких языках в одном
 * процессе. На сервере язык запроса задаёт `inLanguage`, в браузере — словарь страницы.
 */
export function withTranslator<T>(translator: I18n, render: () => T): T {
  const previous = currentTranslator;
  currentTranslator = () => translator;
  try {
    return render();
  } finally {
    currentTranslator = previous;
  }
}

/** Запись чисел и дат на языке интерфейса: для `Intl`. */
export function interfaceLocale(): string {
  return LOCALES[currentTranslator().locale as InterfaceLanguage];
}

/**
 * B845: текст интерфейса. Русская строка — и источник, и ключ словаря; числа — по ICU:
 * `t('{count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}}', { count })`.
 * Первый аргумент — только литерал: его читает `npm run i18n:extract`.
 */
export function t(message: string | KeyedMessage, values?: MessageValues): string {
  const { id, message: text } = typeof message === 'string' ? { id: message, message } : message;
  return currentTranslator()._(id, values, { message: text });
}
