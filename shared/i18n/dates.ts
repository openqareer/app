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

/** «09:05» по-русски и «9:05 AM» по-английски: там час пишут без нуля впереди. */
export function clockTime(date: Date, timeZone?: string): string {
  const locale = interfaceLocale();
  const hour = locale.startsWith('en') ? 'numeric' : '2-digit';
  return new Intl.DateTimeFormat(locale, { hour, minute: '2-digit', timeZone }).format(date);
}
