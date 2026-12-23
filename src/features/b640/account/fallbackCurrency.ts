import { isRussianInterface } from '../../../../shared/i18n/dates';

/** B845: валюта, пока кандидат не выбирал и страна неизвестна: рубли только в русском интерфейсе. */
export function fallbackCurrency(): 'RUB' | 'USD' {
  return isRussianInterface() ? 'RUB' : 'USD';
}

/** B845: ₽ в переключателях вне русского интерфейса — только если его уже выбрали. */
export function showsCurrency(code: string, current: string): boolean {
  return code !== 'RUB' || current === 'RUB' || isRussianInterface();
}
