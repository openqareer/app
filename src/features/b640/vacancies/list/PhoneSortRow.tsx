import { t } from '../../../../../shared/i18n/t';
import type { MoneyCurrency } from '../format';
import { currencyOptions } from './filterModel';
import { SORT_COLUMNS, type SortKey, type SortState } from './sortModel';

const ORDERS: ReadonlyArray<{ readonly key: SortKey; readonly label: string }> = [
  { key: 'fit', label: t('с большим совпадением') },
  { key: 'money', label: t('с большей зарплатой') },
  { key: 'date', label: t('новые') },
];

export interface PhoneSortRowProps {
  readonly sort: SortState;
  readonly onSetSort: (sort: SortState) => void;
  readonly currency: MoneyCurrency;
  readonly onCurrency: (currency: MoneyCurrency) => void;
}

/** B821 (g14 на 390): порядок и валюта строкой под чипами. Столбец, выбранный в листе, остаётся виден. */
export function PhoneSortRow({ sort, onSetSort, currency, onCurrency }: PhoneSortRowProps) {
  const known = ORDERS.some((order) => order.key === sort.key);
  const column = SORT_COLUMNS.find((entry) => entry.key === sort.key);
  const orders = known
    ? ORDERS
    : [
        ...ORDERS,
        { key: sort.key, label: t('по столбцу «{column}»', { column: column?.label ?? '' }) },
      ];
  return (
    <div className="vm-sort">
      <label>
        {t('Сначала')}
        <select
          value={sort.key}
          aria-label={t('Порядок')}
          onChange={(event) => onSetSort({ key: event.target.value as SortKey, dir: 'desc' })}
        >
          {orders.map((order) => (
            <option key={order.key} value={order.key}>
              {order.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t('Валюта')}
        <select
          value={currency}
          aria-label={t('Валюта денег')}
          onChange={(event) => onCurrency(event.target.value as MoneyCurrency)}
        >
          {currencyOptions(currency).map((option) => (
            <option key={option.code} value={option.code}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
