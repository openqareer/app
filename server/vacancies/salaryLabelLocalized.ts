/**
 * B918: подпись зарплаты каталога лежит в базе по-русски («от 120 000 $ в год»). На другом языке
 * та же сумма в той же валюте: числа и порядок знака — по языку страницы.
 */
import { interfaceLocale, t } from '../../shared/i18n/t';

const AMOUNT = String.raw`\d[\d\s\u00a0\u202f]*`;
const LABEL = new RegExp(
  String.raw`^(?:(от|до)\s+)?(${AMOUNT}?)(?:\s*—\s*(${AMOUNT}?))?` +
    String.raw`(?:\s+(?!в\s)([^\d\s]+))?(?:\s+(в (?:час|месяц|год|день|неделю)))?$`,
  'u',
);

const CYRILLIC = /[\u0400-\u04FF]/u;
/** В этих языках знак валюты стоит перед суммой. */
const SIGN_FIRST = /^(?:en|pt)/u;
const SYMBOL = /^(?:[$€£₸₴₾₼]|R\$)$/u;

export function localizedAmount(value: number, sign: string): string {
  const locale = interfaceLocale();
  const number = value.toLocaleString(locale).replace(/\u202f/gu, '\u00a0');
  if (!sign) return number;
  if (!SIGN_FIRST.test(locale) || !SYMBOL.test(sign)) return `${number}\u00a0${sign}`;
  return locale.startsWith('en') ? `${sign}${number}` : `${sign}\u00a0${number}`;
}

/** «в год» на языке страницы. */
export function salaryPeriods(): Readonly<Record<string, string>> {
  return {
    'в час': t('в час'),
    'в месяц': t('в месяц'),
    'в год': t('в год'),
    'в день': t('в день'),
    'в неделю': t('в неделю'),
  };
}

export function localizedSalaryLabel(label: string): string | undefined {
  const found = LABEL.exec(label.trim());
  if (!found) return CYRILLIC.test(label) ? undefined : label;
  const [, bound, first, second, rawSign = '', period] = found;
  // Рубли в исходной подписи стоят знаком; кириллические сокращения валют не выводим.
  const sign = CYRILLIC.test(rawSign) ? '' : rawSign;
  const amount = (text: string) => localizedAmount(Number(text.replace(/\D/gu, '')), sign);
  const range = second ? `${amount(first!)} — ${amount(second)}` : amount(first!);
  const bounded =
    bound === 'от'
      ? t('от {amount}', { amount: range })
      : bound === 'до'
        ? t('до {amount}', { amount: range })
        : range;
  return period ? `${bounded} ${salaryPeriods()[period]}` : bounded;
}
