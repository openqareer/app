/** Таблицы калькулятора зарплаты: по месяцам и по суммам. */
import React, { useState } from 'react';
import {
  CALC_QUICK_AMOUNTS,
  calculateSalary,
  formatCalcMoney,
  formatCalcPercent,
  type CalcCountry,
  type CalcResult,
} from '../../../shared/salaryCalculator';
import { t } from '../../../shared/i18n/t';
import { CALC_HOME_AMOUNTS, calcHomeScale, type CalcHomeCountry } from './salaryCalculatorHome';

/** Rows past `keep` hide behind one button; `phoneOnly` folds just on phones. */
function FoldTable({
  keep,
  label,
  phoneOnly = false,
  stack = false,
  head,
  rows,
  footer,
}: {
  readonly keep: number;
  readonly label: string;
  readonly phoneOnly?: boolean;
  readonly stack?: boolean;
  readonly head: React.ReactNode;
  readonly rows: readonly React.ReactNode[];
  readonly footer?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const folds = rows.length > keep;
  const hidden = folds && !open ? (phoneOnly ? 'sc-fx-m' : 'sc-fx') : '';
  return (
    <>
      <div className="sc-card">
        <table className={`sc-dt${stack ? ' is-stack' : ''}`}>
          <thead>{head}</thead>
          <tbody className={hidden}>{rows}</tbody>
        </table>
        {footer}
      </div>
      {folds ? (
        <button
          type="button"
          className={`sc-btn sc-fold${phoneOnly ? ' is-phone' : ''}`}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? t('Свернуть') : label}
        </button>
      ) : null}
    </>
  );
}

export function MonthsTable({ result }: { readonly result: CalcResult }) {
  const money = (value: number) => formatCalcMoney(value, result.country);
  return (
    <FoldTable
      keep={3}
      label={t('Все 12 месяцев')}
      head={
        <tr>
          <th>{t('Месяц')}</th>
          <th className="n">{t('Доход с начала года')}</th>
          <th className="n">{t('Ставка')}</th>
          <th className="n">{t('НДФЛ')}</th>
          <th className="n">{t('На руки')}</th>
        </tr>
      }
      rows={result.months.map((row) => (
        <tr key={row.month}>
          <td>{row.month}</td>
          <td className="n">{money(row.cumulative)}</td>
          <td className={`n${row.raised ? ' hl' : ''}`}>{formatCalcPercent(row.rate)}</td>
          <td className="n">{money(row.tax)}</td>
          <td className="n">{money(row.net)}</td>
        </tr>
      ))}
    />
  );
}

export function QuickTable({ country }: { readonly country: CalcCountry }) {
  const russian = country === 'RU';
  // В России из зарплаты вычитают только НДФЛ; в других странах в сумму входят и взносы.
  const taxShort = russian ? t('НДФЛ') : t('Налоги и взносы');
  const taxColumn = russian
    ? t('НДФЛ в месяц, в среднем')
    : t('Налоги и взносы в месяц, в среднем');
  const rows = (russian ? CALC_QUICK_AMOUNTS : CALC_HOME_AMOUNTS).map((amount) => {
    const r = calculateSalary(country, amount, 'gross');
    const money = (value: number) => formatCalcMoney(value, r.country);
    return (
      <tr key={amount}>
        <td>{money(amount)}</td>
        <td className="n" data-l={taxShort}>
          {money(r.annualTax / 12)}
        </td>
        <td className="n" data-l={t('На руки')}>
          <b>{money(r.netMonthly)}</b>
        </td>
      </tr>
    );
  });
  return (
    <FoldTable
      keep={3}
      phoneOnly
      stack
      label={t('Все суммы')}
      head={
        <tr>
          <th>{t('До налогов в месяц')}</th>
          <th className="n">{taxColumn}</th>
          <th className="n">{t('На руки в месяц, в среднем')}</th>
        </tr>
      }
      rows={rows}
      footer={
        <div className="sc-card-f">
          {russian
            ? t(
                'При зарплате выше 200 000 ₽ в месяц доход за год превышает 2,4 млн ₽, и с превышения берут 15 %. Источник ставок: ФНС России.',
              )
            : t('Источник ставок: {source}.', {
                source: calcHomeScale(country as CalcHomeCountry).source.title,
              })}
        </div>
      }
    />
  );
}
