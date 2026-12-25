import { useEffect, useState } from 'react';
import type { MoneyDisplay } from '../../../../shared/moneyDisplayFormat';
import { getCurrencyRates } from '../../coach/coachApi';
import { preferredMoneyCurrency } from './appPreferencesApi';
import { fallbackCurrency } from './fallbackCurrency';

export { currencyUnit } from '../../i18n/currencyUnit';

/** B935: валюта, выбранная в подборке, и курсы к ней; без курсов суммы не пересчитываются. */
export async function loadMoneyDisplay(): Promise<MoneyDisplay> {
  const [currency, rates] = await Promise.all([
    preferredMoneyCurrency().catch(() => null),
    // Через then: сбой чтения курсов не должен ронять экран, рубли показываются как есть.
    Promise.resolve()
      .then(() => getCurrencyRates())
      .catch(() => undefined),
  ]);
  return { currency: currency ?? fallbackCurrency(), ...(rates ? { rates } : {}) };
}

/** Выбранная в подборке валюта для новой записи: дожидается настройки, а не догадывается. */
export async function chosenCurrency(): Promise<string> {
  return (await preferredMoneyCurrency().catch(() => null)) ?? fallbackCurrency();
}

/** Валюта подписи поля ввода и валюта записи: `resolve` отдаёт её только прочитанной. */
export function useInputCurrency(stored: string | undefined): {
  readonly shown: string;
  readonly resolve: () => Promise<string>;
} {
  const [chosen, setChosen] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    void chosenCurrency().then((next) => alive && setChosen(next));
    return () => {
      alive = false;
    };
  }, []);
  return {
    shown: stored ?? chosen ?? fallbackCurrency(),
    resolve: () => (stored ? Promise.resolve(stored) : chosenCurrency()),
  };
}

export function useMoneyDisplay(): MoneyDisplay {
  const [money, setMoney] = useState<MoneyDisplay>(() => ({ currency: fallbackCurrency() }));
  useEffect(() => {
    let alive = true;
    void loadMoneyDisplay().then((next) => alive && setMoney(next));
    return () => {
      alive = false;
    };
  }, []);
  return money;
}
