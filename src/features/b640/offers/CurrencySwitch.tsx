import { useId } from 'react';
import type { CurrencyRates } from '../../../../shared/currencyRates';
import { InfoTip } from '../kit';
import type { CurrencyChoice } from './model/offerModel';

const CURRENCIES: readonly {
  readonly value: CurrencyChoice;
  readonly label: string;
  readonly name?: string;
}[] = [
  { value: 'RUB', label: '₽', name: 'рубли' },
  { value: 'USD', label: '$', name: 'доллары' },
  { value: 'EUR', label: '€', name: 'евро' },
  { value: 'ORIG', label: 'Как в вакансии' },
];

function rateNumber(value: number): string {
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(value);
}

function ratesTip(rates: CurrencyRates | null): string {
  const usd = rates?.rubPerUnit.USD;
  const eur = rates?.rubPerUnit.EUR;
  if (!rates || !usd || !eur) return 'Курса ЦБ пока нет — суммы показаны как в вакансии, без «≈».';
  const [, month, day] = rates.date.slice(0, 10).split('-');
  return `Курс ЦБ на ${day}.${month}: 1 $ = ${rateNumber(usd)} ₽, 1 € = ${rateNumber(eur)} ₽. Нет курса: исходная сумма без «≈»`;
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
        <span aria-hidden="true">Валюта денег</span>
        {tip}
      </div>
      <fieldset className="ccy">
        <legend className="vh">Валюта денег</legend>
        <div className="ccy-seg">
          {CURRENCIES.map((option) => (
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
