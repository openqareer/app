import { interfaceLocale, t } from '../../../../shared/i18n/t';
import { useCallback, useState } from 'react';
import { apiErrorMessage } from '../../coach/apiClient';
import { Icon } from '../kit';
import { useLoad } from '../today/useLoad';
import { currencyUnit, useInputCurrency } from '../account/moneyDisplay';
import {
  getIncome,
  incomeAmount,
  incomeCurrency,
  saveIncome,
  withCurrentIncome,
} from './profileExtrasApi';

const RUBLES = new Intl.NumberFormat(interfaceLocale());

/**
 * «Доход сейчас» на 390 — поле формы нынешнего места (на обзоре по макету B821 его нет).
 * Сохраняется вместе с местом; «Ожидания» уходят на сервер без изменений.
 */
export function useCurrentIncome(enabled: boolean) {
  const read = useCallback(
    (signal: AbortSignal) => (enabled ? getIncome(signal) : Promise.resolve(null)),
    [enabled],
  );
  const load = useLoad(read);
  const stored = load.state === 'ready' ? load.data : null;
  const [typed, setTyped] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const currency = useInputCurrency(incomeCurrency(stored));
  const initial = stored && stored.current !== null ? RUBLES.format(stored.current) : '';

  function change(value: string) {
    setTyped(value);
    setInvalid(false);
    setError(null);
  }

  /** `false` — место пока не сохраняем: в поле не число или доход не записался. */
  async function commit(): Promise<boolean> {
    if (!stored || typed === null) return true;
    const amount = incomeAmount(typed, currency.shown);
    if (amount === 'invalid') {
      setInvalid(true);
      return false;
    }
    if (amount === stored.current) return true;
    setBusy(true);
    try {
      await saveIncome(withCurrentIncome(stored, amount, await currency.resolve()));
      return true;
    } catch (reason) {
      setError(apiErrorMessage(reason, t('Не удалось сохранить. Нажмите ещё раз.')));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return {
    shown: stored !== null,
    currency: currency.shown,
    value: typed ?? initial,
    invalid,
    busy,
    error,
    change,
    commit,
  };
}

export function IncomeField({ income }: { readonly income: ReturnType<typeof useCurrentIncome> }) {
  if (!income.shown) return null;
  return (
    <div className="pf-f">
      <label htmlFor="inc-now">
        {t('Доход сейчас, {currency} в месяц на руки', {
          currency: currencyUnit(income.currency),
        })}
      </label>
      <input
        id="inc-now"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={income.value}
        aria-invalid={income.invalid || undefined}
        aria-describedby={income.invalid ? 'inc-now-e' : undefined}
        onChange={(event) => income.change(event.target.value)}
      />
      {income.invalid ? (
        <small className="is-err" id="inc-now-e">
          <Icon name="warn" />
          {t('Только число')}
        </small>
      ) : null}
    </div>
  );
}
