import { rich } from '../../i18n/rich';
import { t } from '../../../../shared/i18n/t';
import {
  getCandidateBillingSummary,
  type CandidateBillingSummary,
} from '../../shell/candidateBillingApi';
import type { B640Node } from '../routes';
import { useIsMobile } from '../kit';
import { Link } from '../shell/Link';
import { isPaidPlan, payUrl } from './billingModel';
import { LiveConsultantRequest, useLiveConsultantPrice } from './LiveConsultant';
import { ErrorLine, useLoad } from './parts';
import { TariffsPhone } from './TariffsPhone';
import {
  COMMON_FEATURES,
  renewNote,
  TARIFF_GRID,
  TARIFF_NOTE,
  TARIFF_TITLE,
  tierPrice,
  type TariffGridTier,
} from './tariffGrid';
import './tariffs.css';

type TierState = 'now' | 'next' | 'above' | 'below';

const ORDER = TARIFF_GRID.map((tier) => tier.id);

function tierState(tier: TariffGridTier, summary: CandidateBillingSummary): TierState {
  const current = ORDER.indexOf(summary.currentPlan);
  const own = ORDER.indexOf(tier.id);
  if (own === current) return 'now';
  if (own < current) return 'below';
  return own === current + 1 ? 'next' : 'above';
}

function Buy({
  tier,
  state,
  summary,
}: {
  readonly tier: TariffGridTier;
  readonly state: TierState;
  readonly summary: CandidateBillingSummary;
}) {
  if (state === 'now') {
    const note = renewNote(summary);
    return (
      <div className="buy">
        <span className="cur">{t('Ваш тариф')}</span>
        {note ? (
          <p className="renew">
            {rich(t('{note} Отключить в <a>Аккаунте</a>', { note }), {
              a: (text) => <Link to="/app/account/billing">{text}</Link>,
            })}
          </p>
        ) : null}
      </div>
    );
  }
  if ((state !== 'next' && state !== 'above') || !isPaidPlan(tier.id)) return null;
  return (
    <div className="buy">
      <Link className={state === 'next' ? 'btn is-primary' : 'btn'} to={payUrl(tier.id)}>
        {t('Перейти на {name}', { name: tier.name })}
      </Link>
    </div>
  );
}

function TierCard({
  tier,
  summary,
}: {
  readonly tier: TariffGridTier;
  readonly summary: CandidateBillingSummary;
}) {
  const state = tierState(tier, summary);
  const price = tierPrice(tier, summary.priceCurrency);
  const headingId = `b640-tier-${tier.id}`;
  const stateClass = state === 'now' || state === 'next' ? state : '';
  return (
    <article className={`tier ${stateClass}`.trim()} data-t={tier.id} aria-labelledby={headingId}>
      <h3 id={headingId}>{tier.name}</h3>
      <p className="tier-line">{tier.lead}</p>
      <div className="price num">
        {price}
        {tier.priceRub > 0 ? (
          <>
            {' '}
            <small>{t('в месяц')}</small>
          </>
        ) : null}
      </div>
      <ul className="q">
        {tier.rows.map((item) => (
          <li key={item.label} className={item.none ? 'is-no' : undefined}>
            <span>{item.label}</span>
            <b>{item.value}</b>
          </li>
        ))}
      </ul>
      <Buy tier={tier} state={state} summary={summary} />
    </article>
  );
}

function Tiers({ summary }: { readonly summary: CandidateBillingSummary }) {
  const live = useLiveConsultantPrice();
  return (
    <section className="lead tf-wrap" aria-labelledby="b640-tariffs-title">
      <h2 className="lead-title is-long" id="b640-tariffs-title">
        {TARIFF_TITLE}
      </h2>
      <div className="tiers">
        {TARIFF_GRID.map((tier) => (
          <TierCard key={tier.id} tier={tier} summary={summary} />
        ))}
      </div>
      <section className="tf-all" aria-labelledby="b640-common-title">
        <h2 id="b640-common-title">{t('Входит в любой тариф')}</h2>
        <ul className="tf-chips">
          {COMMON_FEATURES.map((label) => (
            <li key={label}>{label}</li>
          ))}
        </ul>
      </section>
      <section className="cons-card cons-slim" aria-labelledby="b640-live-title">
        <h2 id="b640-live-title">{t('Живой консультант')}</h2>
        {live ? (
          <div className="price num">
            {live.rate} <small>{live.unit}</small>
          </div>
        ) : null}
        <LiveConsultantRequest />
      </section>
      <p className="tf-note">{TARIFF_NOTE}</p>
    </section>
  );
}

/** t01 «Тарифы»: четыре тарифа по сетке B832 и заявка на живого консультанта. */
export function TariffsScreen({ node }: { readonly node: B640Node }) {
  const load = useLoad(getCandidateBillingSummary);
  const phone = useIsMobile();
  return (
    <div
      className="page"
      data-b640-node={node.code}
      data-b640-section={node.section}
      aria-busy={load.state === 'loading' || undefined}
    >
      {load.state === 'error' ? (
        <ErrorLine text={t('Тарифы не загрузились')} onRetry={load.retry} />
      ) : null}
      {load.state === 'ready' ? (
        phone ? (
          <TariffsPhone summary={load.data} />
        ) : (
          <Tiers summary={load.data} />
        )
      ) : null}
    </div>
  );
}
