import type { AppMoneyCurrency } from '../../shared/b640AppPreferences';
import { MONEY_CURRENCIES } from '../../shared/b640AppPreferences';
import type { CandidateDecisionProfile } from '../../shared/workPreferences';

/** B880: страны еврозоны (с 2026 года вместе с Болгарией). */
const EUROZONE: ReadonlySet<string> = new Set([
  'AT',
  'BE',
  'BG',
  'CY',
  'DE',
  'EE',
  'ES',
  'FI',
  'FR',
  'GR',
  'HR',
  'IE',
  'IT',
  'LT',
  'LU',
  'LV',
  'MT',
  'NL',
  'PT',
  'SI',
  'SK',
]);

/** Страна по IP → валюта показа сумм; `ZZ` в базе стран — «неизвестно». */
export function currencyForCountry(country: string | null | undefined): AppMoneyCurrency | null {
  if (!country || country === 'ZZ') return null;
  if (country === 'RU') return 'RUB';
  if (country === 'AE') return 'AED';
  return EUROZONE.has(country) ? 'EUR' : 'USD';
}

/**
 * Валюта, которую человек сам назвал в условиях поиска. Рубль без суммы формы подставляют сами
 * (`DEFAULT_DECISION_PROFILE`), поэтому названным он считается только вместе с суммой.
 */
export function namedSearchCurrency(
  profile: Pick<CandidateDecisionProfile, 'salaryFloor' | 'salaryCurrency'> | null,
): AppMoneyCurrency | null {
  if (!profile) return null;
  const hasAmount = (profile.salaryFloor ?? 0) > 0;
  const code = (profile.salaryCurrency ?? (hasAmount ? 'RUB' : '')).toUpperCase();
  if (code === 'RUB' && !hasAmount) return null;
  return MONEY_CURRENCIES.find((value) => value === code) ?? null;
}

/**
 * Выбор человека → названное в условиях поиска → валюта страны. Без значения по стране (аккаунт
 * создан раньше или страна неизвестна) ответ прежний: только выбор.
 */
export function effectiveMoneyCurrency(
  chosen: AppMoneyCurrency | null,
  named: AppMoneyCurrency | null,
  byCountry: AppMoneyCurrency | null,
): AppMoneyCurrency | null {
  if (chosen) return chosen;
  return byCountry ? (named ?? byCountry) : null;
}
