import { interfaceLocale, t } from '../../../../shared/i18n/t';
import { useState, type FormEvent } from 'react';
import { Icon } from '../kit';
import { currencyUnit, useInputCurrency } from '../account/moneyDisplay';
import { withCurrencyUnit } from '../../i18n/currencyUnit';
import {
  incomeAmount,
  incomeCurrency,
  saveIncome,
  withCurrentIncome,
  type ProfileIncome,
} from './profileExtrasApi';

const RUBLES = new Intl.NumberFormat(interfaceLocale());

interface EditorProps {
  readonly income: ProfileIncome;
  readonly onClose: () => void;
  readonly onSaved: (income: ProfileIncome) => void;
}

interface FieldProps {
  readonly value: string;
  readonly unit: string;
  readonly invalid: boolean;
  readonly onChange: (value: string) => void;
}

function IncomeField({ value, unit, invalid, onChange }: FieldProps) {
  return (
    <>
      <div className="field">
        <label htmlFor="mx-inc">{t('Доход сейчас, {currency} в месяц', { currency: unit })}</label>
        <input
          className="input"
          id="mx-inc"
          inputMode="numeric"
          autoComplete="off"
          value={value}
          aria-invalid={invalid || undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
      <p className="mx-note">{t('Видите только вы.')}</p>
    </>
  );
}

/** Правка на месте. Ожидания здесь не правятся и уходят на сервер без изменений. */
function IncomeEditor({ income, onClose, onSaved }: EditorProps) {
  const [value, setValue] = useState(income.current === null ? '' : RUBLES.format(income.current));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const currency = useInputCurrency(incomeCurrency(income));

  async function submit(event: FormEvent) {
    event.preventDefault();
    const amount = incomeAmount(value, currency.shown);
    if (amount === 'invalid') {
      setError(t('Только число'));
      return;
    }
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      onSaved(await saveIncome(withCurrentIncome(income, amount, await currency.resolve())));
    } catch {
      setError(t('Не удалось сохранить. Нажмите ещё раз.'));
      setBusy(false);
    }
  }

  return (
    <form className="mx-edit" noValidate onSubmit={(event) => void submit(event)}>
      <IncomeField
        value={value}
        unit={currencyUnit(currency.shown)}
        invalid={error !== null}
        onChange={setValue}
      />
      {error ? (
        <p className="err" role="alert">
          <Icon name="warn" />
          {error}
        </p>
      ) : null}
      <div className="form-act">
        <button type="submit" className="btn is-line" disabled={busy}>
          {t('Сохранить')}
        </button>
        <button type="button" className="btn is-quiet" onClick={onClose}>
          {t('Отмена')}
        </button>
      </div>
    </form>
  );
}

function monthly(income: ProfileIncome): string {
  if (income.current === null) return t('Не указано');
  const amount = RUBLES.format(income.current);
  const currency = income.currentCurrency ?? 'RUB';
  return currency === 'RUB'
    ? t('{current} ₽ в месяц', { current: amount })
    : t('{amount} в месяц', { amount: withCurrencyUnit(amount, currency) });
}

/** «Доход сейчас» у нынешнего места работы: видит только кандидат. */
export function DesktopIncome({ initial }: { readonly initial: ProfileIncome }) {
  const [income, setIncome] = useState(initial);
  const [editing, setEditing] = useState(false);
  if (editing) {
    return (
      <IncomeEditor
        income={income}
        onClose={() => setEditing(false)}
        onSaved={(next) => {
          setIncome(next);
          setEditing(false);
        }}
      />
    );
  }
  return (
    <div className="inc">
      <span>{t('Доход сейчас')}</span>
      <b>{monthly(income)}</b>
      <span>{t('видно только вам')}</span>
      <button type="button" className="btn is-quiet" onClick={() => setEditing(true)}>
        {t('Изменить')}
      </button>
    </div>
  );
}
