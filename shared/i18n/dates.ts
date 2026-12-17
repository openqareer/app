import { interfaceLocale } from './t';

/** B845: «14 ноября» и «November 14»: порядок слов задаёт язык интерфейса. */
export function dayMonth(date: Date, month: 'long' | 'short' = 'long', timeZone?: string): string {
  return new Intl.DateTimeFormat(interfaceLocale(), { day: 'numeric', month, timeZone }).format(
    date,
  );
}

/** Русский вид даты («3.11») на других языках читается двояко: там месяц пишется словом. */
export function isRussianInterface(): boolean {
  return interfaceLocale() === 'ru-RU';
}
