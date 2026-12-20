import { useCallback, useEffect, useState } from 'react';
import { CaretDown } from '@phosphor-icons/react';
import {
  foreignPriceMark,
  PAYMENT_PLAN_TITLE,
  PAYMENT_PROBLEM_TEXT,
  type AdminPaymentRow,
  type AdminPaymentsOverview,
} from '../../../shared/adminPayments';
import { apiFetch, readData } from '../coach/apiClient';

/** B875: кто и что оплатил и где сорвалось. */
const STATE_TEXT: Readonly<Record<AdminPaymentRow['status'], string>> = {
  pending: 'Не оплачен',
  processing: 'Ждём банк',
  paid: 'Оплачен',
  failed: 'Не прошёл',
};

const rubles = (kopecks: number) => `${(kopecks / 100).toLocaleString('ru-RU')} ₽`;

function usePayments() {
  const [data, setData] = useState<AdminPaymentsOverview | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback((signal?: AbortSignal) => {
    setFailed(false);
    apiFetch('/api/v1/admin/payments', signal ? { signal } : {})
      .then(readData<AdminPaymentsOverview>)
      .then((value) => {
        if (!signal?.aborted) setData(value);
      })
      .catch(() => {
        if (!signal?.aborted) setFailed(true);
      });
  }, []);
  useEffect(() => {
    const abort = new AbortController();
    load(abort.signal);
    return () => abort.abort();
  }, [load]);
  return { data, failed, retry: () => load() };
}

function Counters({ counts }: { readonly counts: AdminPaymentsOverview['counts'] }) {
  const cards = [
    ['Создано', counts.created],
    ['Оплачено', counts.paid],
    ['Не оплачено', counts.unpaid],
    ['Ошибок', counts.errors],
  ] as const;
  return (
    <div className="admin-stats-grid">
      {cards.map(([label, value]) => (
        <div className="admin-stat-card" key={label}>
          <span className="admin-stat-card__value">{value}</span>
          <span className="admin-stat-card__label">{label}</span>
        </div>
      ))}
    </div>
  );
}

function PaymentRow({ row }: { readonly row: AdminPaymentRow }) {
  const who = row.username ? `@${row.username}` : 'Аккаунт удалён';
  return (
    <details className="admin-audit-row">
      <summary>
        <span className="admin-audit-row__date">{new Date(row.createdAt).toLocaleString('ru-RU')}</span>
        <span className="admin-audit-row__action">{STATE_TEXT[row.status]}</span>
        <span className="admin-audit-row__people">
          {who} · {PAYMENT_PLAN_TITLE[row.planId]} · {rubles(row.amountKopecks)}
          {foreignPriceMark(row.priceCurrency, row.priceMinor)
            ? ` (${foreignPriceMark(row.priceCurrency, row.priceMinor)})`
            : null}
        </span>
        <CaretDown size={18} aria-hidden="true" />
      </summary>
      <div className="admin-audit-row__detail">
        <p>Счёт {row.invoiceId}</p>
        <p>{row.problem ? PAYMENT_PROBLEM_TEXT[row.problem] : 'Ошибок нет'}</p>
      </div>
    </details>
  );
}

export function AdminPaymentsView() {
  const { data, failed, retry } = usePayments();
  return (
    <div className="admin-audit-view">
      <div className="admin-section-header">
        <div>
          <h1 className="admin-section-title">Оплаты</h1>
          <p className="admin-section-subtitle">Счётчики за 30 дней и последние 100 счетов.</p>
        </div>
      </div>
      {failed ? (
        <div className="admin-alert admin-alert--error" role="alert">
          Не удалось загрузить оплаты.{' '}
          <button className="admin-btn is-secondary" type="button" onClick={retry}>
            Повторить
          </button>
        </div>
      ) : null}
      {data ? (
        <>
          <Counters counts={data.counts} />
          {data.items.length > 0 ? (
            <div className="admin-audit-list">
              {data.items.map((row) => (
                <PaymentRow key={row.invoiceId} row={row} />
              ))}
            </div>
          ) : (
            <div className="admin-empty-state">Счетов пока нет.</div>
          )}
        </>
      ) : failed ? null : (
        <div className="admin-loading-state">Загрузка оплат...</div>
      )}
    </div>
  );
}
