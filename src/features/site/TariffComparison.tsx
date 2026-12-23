import React from 'react';
import { Check } from '@phosphor-icons/react';
import { compareRows, planCards, type CompareRow } from './tariffsPageContent';
import { t } from '../../../shared/i18n/t';
import { pageHref } from './pageHref';

/** Колонка Pro: первая колонка таблицы — название строки. */
const PRO_COLUMN = 3;

function cellClass(column: number, tab: number): string | undefined {
  const names = [column === PRO_COLUMN ? 'is-hl' : '', column === tab ? 'is-on' : ''].filter(
    Boolean,
  );
  return names.length > 0 ? names.join(' ') : undefined;
}

function Row({ row, tab }: Readonly<{ row: CompareRow; tab: number }>) {
  if ('group' in row) {
    return (
      <tr className="is-grp">
        <td colSpan={planCards().length + 1}>{row.group}</td>
      </tr>
    );
  }
  const href = row.href ? pageHref(row.href) : null;
  return (
    <tr>
      <td>
        {href ? (
          <a className="pg-link" href={href}>
            {row.label}
          </a>
        ) : (
          row.label
        )}
      </td>
      {row.cells.map((cell, index) => (
        <td key={index} className={cellClass(index + 1, tab)}>
          {cell === 'y' ? (
            <Check size={16} className="pg-icon pg-yes" aria-label={t('Входит')} />
          ) : cell === 'n' ? (
            <span className="pg-no" aria-label={t('Не входит')}>
              —
            </span>
          ) : (
            <span className="pg-val">{cell}</span>
          )}
        </td>
      ))}
    </tr>
  );
}

function CompareTable({ rows, tab }: Readonly<{ rows: readonly CompareRow[]; tab: number }>) {
  return (
    <div className="pg-card pg-cmp-wrap">
      <table className="pg-cmp" id="cmp">
        <thead>
          <tr>
            <th>{t('Что умеет OpenQareer')}</th>
            {planCards().map((card, index) => (
              <th key={card.id} className={cellClass(index + 1, tab)}>
                {card.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <Row key={'group' in row ? row.group : row.label} row={row} tab={tab} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TariffComparison() {
  const [tab, setTab] = React.useState(PRO_COLUMN);
  return (
    <section className="pg-sec">
      <div className="ps-wrap">
        <div className="pg-sh is-one">
          <div>
            <span className="pg-label">{t('Сравнение')}</span>
            <h2>{t('Что входит в каждый тариф')}</h2>
          </div>
          <p>
            {t(
              'Роли, резюме и отклик в одно нажатие есть на всех тарифах. Standard добавляет тренировки и «Хочу в компанию», Pro все роли и подготовку к собеседованиям. Max снимает лимит на резюме, письма и тренировки, ведёт LinkedIn, разбирает интервью и помогает торговаться за оффер.',
            )}
          </p>
        </div>
        <div className="pg-tabs" role="group" aria-label={t('Тариф для сравнения')}>
          {planCards().map((card, index) => (
            <button
              key={card.id}
              type="button"
              aria-pressed={index + 1 === tab}
              onClick={() => setTab(index + 1)}
            >
              {card.name}
            </button>
          ))}
        </div>
        <CompareTable rows={compareRows()} tab={tab} />
        <p className="pg-small pg-doubt">
          {t('Не уверены, что нужно платить?')}{' '}
          <a
            className="pg-link"
            href={pageHref('/signup?from=tariffs-doubt') ?? '/signup?from=tariffs-doubt'}
          >
            {t('Начните с Free')}
          </a>
          {t(': оценка профиля и ролей, подбор вакансий и 2 отклика в месяц без срока.')}
        </p>
      </div>
    </section>
  );
}
