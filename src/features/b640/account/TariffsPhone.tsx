import { rich } from '../../i18n/rich';
import { t } from '../../../../shared/i18n/t';
import type { CandidateBillingSummary } from '../../shell/candidateBillingApi';
import { ActionDock, Icon, Link } from '../kit';
import { isPaidPlan, payUrl, planPrice } from './billingModel';
import { LiveConsultantRequest, useLiveConsultantPrice } from './LiveConsultant';
import {
  COMMON_FEATURES,
  renewNote,
  TARIFF_GRID,
  TARIFF_NOTE,
  TARIFF_TITLE,
  tierPrice,
  type TariffGridTier,
} from './tariffGrid';
import './tariffs-390.css';

const price = (summary: CandidateBillingSummary, tier: TariffGridTier): string =>
  planPrice(summary, tier.id) ?? tierPrice(tier, summary.priceCurrency);

type Mark = 'cur' | 'next' | '';

function mark(index: number, current: number): Mark {
  if (index === current) return 'cur';
  return index === current + 1 ? 'next' : '';
}

function Compare({
  summary,
  current,
}: {
  readonly summary: CandidateBillingSummary;
  readonly current: number;
}) {
  const labels = TARIFF_GRID[0].rows.map((row) => row.label);
  return (
    <table className="tfm-cmp">
      <caption className="vh">{t('Сравнение тарифов')}</caption>
      <thead>
        <tr>
          <td />
          {TARIFF_GRID.map((tier, index) => (
            <th key={tier.id} scope="col" className={mark(index, current)}>
              <b>{tier.name}</b>
              <small>{price(summary, tier)}</small>
              {index === current ? <em>{t('ваш')}</em> : null}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {labels.map((label, row) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            {TARIFF_GRID.map((tier, index) => (
              <td
                key={tier.id}
                className={[mark(index, current), tier.rows[row].none ? 'is-no' : '']
                  .filter(Boolean)
                  .join(' ')}
              >
                {tier.rows[row].value}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function OtherTiers({
  summary,
  current,
}: {
  readonly summary: CandidateBillingSummary;
  readonly current: number;
}) {
  const others = TARIFF_GRID.flatMap((tier, index) => {
    const id = tier.id;
    return index > current + 1 && isPaidPlan(id) ? [{ tier, id }] : [];
  });
  if (others.length === 0) return null;
  return (
    <ul className="tfm-others">
      {others.map(({ tier, id }) => (
        <li key={id}>
          <Link to={payUrl(id)}>
            <b>{t('Перейти на {name}', { name: tier.name })}</b>
            <span>{t('{price} в месяц', { price: price(summary, tier) })}</span>
            <Icon name="right" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function LiveCard() {
  const live = useLiveConsultantPrice();
  return (
    <section className="tfm-live" aria-labelledby="tfm-live">
      <h2 id="tfm-live">{t('Живой консультант')}</h2>
      {live ? (
        <span className="tfm-rate num">
          {live.rate} <small>{live.unit}</small>
        </span>
      ) : null}
      <LiveConsultantRequest />
    </section>
  );
}

/** t01 на 390 по макету g40: сравнение четырёх тарифов таблицей, кнопка следующего закреплена над меню. */
export function TariffsPhone({ summary }: { readonly summary: CandidateBillingSummary }) {
  const current = Math.max(
    TARIFF_GRID.findIndex((tier) => tier.id === summary.currentPlan),
    0,
  );
  const next = TARIFF_GRID[current + 1];
  const nextId = next && isPaidPlan(next.id) ? next.id : null;
  const renew = renewNote(summary);
  return (
    <div className="tfm">
      <h2 className="tfm-lead">{TARIFF_TITLE}</h2>
      <Compare summary={summary} current={current} />
      {renew ? (
        <p className="tfm-note renew">
          {rich(t('{note} Отключить в <a>Аккаунте</a>', { note: renew }), {
              a: (text) => <Link to="/app/account/billing">{text}</Link>,
            })}
        </p>
      ) : null}
      <OtherTiers summary={summary} current={current} />
      <section className="tfm-all" aria-labelledby="tfm-all">
        <h2 id="tfm-all">{t('Входит в любой тариф')}</h2>
        <ul>
          {COMMON_FEATURES.map((label) => (
            <li key={label}>{label}</li>
          ))}
        </ul>
      </section>
      <LiveCard />
      <p className="tfm-note">{TARIFF_NOTE}</p>
      {nextId ? (
        <ActionDock
          primary={
            <Link className="btn is-primary" to={payUrl(nextId)}>
              {t('Перейти на {name}', { name: next?.name })}
            </Link>
          }
        />
      ) : null}
    </div>
  );
}
