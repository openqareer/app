import { dayMonth, isRussianInterface } from '../../../../shared/i18n/dates';
import { interfaceLocale, t } from '../../../../shared/i18n/t';
import { useId } from 'react';
import type { CurrencyRates } from '../../../../shared/currencyRates';
import { InfoTip } from '../kit';
import type { CurrencyChoice } from './model/offerModel';
import { showsCurrency } from '../account/fallbackCurrency';

const CURRENCIES: readonly {
  readonly value: CurrencyChoice;
  readonly label: string;
  readonly name?: string;
}[] = [
  { value: 'RUB', label: '₽', name: t('рубли') },
  { value: 'USD', label: '$', name: t('доллары') },
  { value: 'EUR', label: '€', name: t('евро') },
  { value: 'ORIG', label: t('Как в вакансии') },
];

function rateNumber(value: number): string {
  return new Intl.NumberFormat(interfaceLocale(), { maximumFractionDigits: 1 }).format(value);
}

function ratesTip(rates: CurrencyRates | null): string {
  const usd = rates?.rubPerUnit.USD;
  const eur = rates?.rubPerUnit.EUR;
  if (!rates || !usd || !eur) return t('Курса ЦБ нет. Суммы показаны в исходной валюте, без «≈».');
  const iso = rates.date.slice(0, 10);
  const [, month, day] = iso.split('-');
  return t('Курс ЦБ на {day}: 1 $ = {usd} ₽, 1 € = {eur} ₽. Нет курса: исходная сумма без «≈»', {
    day: isRussianInterface() ? `${day}.${month}` : dayMonth(new Date(iso), 'short', 'UTC'),
    usd: rateNumber(usd),
    eur: rateNumber(eur),
  });
}

export function CurrencySwitch(props: {
  readonly value: CurrencyChoice;
  readonly rates: CurrencyRates | null;
  readonly onChange: (value: CurrencyChoice) => void;
}) {
  const name = useId();
  const tip = <InfoTip label={ratesTip(props.rates)} text={ratesTip(props.rates)} />;
  return (
    <div className="cmp-ccy">
      <div className="of-ccy-l">
        <span aria-hidden="true">{t('Валюта денег')}</span>
        {tip}
      </div>
      <fieldset className="ccy">
        <legend className="vh">{t('Валюта денег')}</legend>
        <div className="ccy-seg">
          {CURRENCIES.filter((option) => showsCurrency(option.value, props.value)).map((option) => (
            <label key={option.value}>
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={props.value === option.value}
                onChange={() => props.onChange(option.value)}
              />
              <span aria-label={option.name}>{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
