import React from 'react';
import type {
  ForeignReportView,
  ReportBar,
  ReportMarketView,
} from '../../../shared/foreignReportViews';
import { t } from '../../../shared/i18n/t';
import { Arrow, Crumbs } from './SalaryPublicPages';

/** B921: отчёт о рынке на языке; вид и классы те же, что у русской страницы `/reports`. */

/** Ширина полосы шагом 5 %: класс, потому что CSP страницы не пускает inline-стиль. */
function fillClass(value: number, max: number): string {
  const step = Math.min(20, Math.max(1, Math.round((value / Math.max(1, max)) * 20)));
  return `mr-fill mr-w-${step * 5}`;
}

function Bars({
  id,
  title,
  bars,
  span,
}: {
  readonly id: string;
  readonly title: string;
  readonly bars: readonly ReportBar[];
  readonly span: string;
}) {
  if (!bars.length) return null;
  const max = Math.max(...bars.map((bar) => bar.count));
  return (
    <section className={`mr-panel ${span}`} aria-labelledby={id}>
      <div className="mr-panel-head">
        <h2 id={id}>{title}</h2>
      </div>
      <ul className="mr-bars">
        {bars.map((bar) => (
          <li key={bar.label}>
            <div className="mr-bars-top">
              <span>{bar.label}</span>
              <span className="mr-bars-num">{bar.value}</span>
            </div>
            <div className="mr-track">
              <div className={fillClass(bar.count, max)} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Открытые вакансии и доля удалённых. */
function Stock({ market }: { readonly market: ReportMarketView }) {
  const id = (part: string) => `h-${market.code}-${part}`;
  return (
    <>
      <section className="mr-panel is-dark mr-span-8" aria-labelledby={id('open')}>
        <div className="mr-panel-head">
          <h2 id={id('open')}>{t('Открытые вакансии')}</h2>
        </div>
        <div className="mr-kpi-row">
          <span className="mr-kpi-big">{market.openings}</span>
          <span className="mr-kpi-sub">{market.openingsNote}</span>
        </div>
        <ul className="mr-hero-stats">
          <li>{market.companies}</li>
        </ul>
      </section>
      <section className="mr-panel mr-span-4" aria-labelledby={id('remote')}>
        <div className="mr-panel-head">
          <h2 id={id('remote')}>{t('Удалённая работа')}</h2>
        </div>
        <div className="mr-kpi-row">
          <span className="mr-kpi-big">{market.remote.value}</span>
        </div>
        <p className="mr-meta">{market.remote.note}</p>
      </section>
    </>
  );
}

function Market({
  market,
  titled,
}: {
  readonly market: ReportMarketView;
  readonly titled: boolean;
}) {
  const id = (part: string) => `h-${market.code}-${part}`;
  return (
    <section className="mr-market" aria-label={market.name}>
      {titled ? <h2 className="mr-market-name">{market.name}</h2> : null}
      <div className="mr-grid">
        <Stock market={market} />
        {market.pay ? (
          <section className="mr-panel mr-span-12" aria-labelledby={id('pay')}>
            <div className="mr-panel-head">
              <h2 id={id('pay')}>{t('Зарплаты в вакансиях')}</h2>
            </div>
            <div className="mr-kpi-row">
              <span className="mr-kpi-big">{market.pay.median}</span>
              <span className="mr-lead">{market.pay.text}</span>
            </div>
            <p className="mr-meta">{market.pay.note}</p>
          </section>
        ) : null}
        <Bars
          id={id('cities')}
          title={t('Вакансии по городам')}
          bars={market.cities}
          span={market.roles.length ? 'mr-span-5' : 'mr-span-12'}
        />
        <Bars
          id={id('roles')}
          title={t('Востребованные роли')}
          bars={market.roles}
          span="mr-span-7"
        />
      </div>
      <p className="mr-meta">{market.note}</p>
      <div className="sp-links">
        {market.links.map((link) => (
          <a key={link.href} className="sp-link" href={link.href}>
            {link.label} <Arrow />
          </a>
        ))}
      </div>
    </section>
  );
}

export function ForeignReportPage({ view }: { readonly view: ForeignReportView }) {
  return (
    <main id="main" tabIndex={-1} className="ps-wrap ps-page mr-dash">
      <Crumbs items={view.crumbs} label={t('Хлебные крошки')} />
      <header className="mr-head">
        <div>
          <h1>{view.heading}</h1>
          <p className="mr-lead">{view.lead}</p>
        </div>
        <span className="mr-meta">{view.updated}</span>
      </header>
      {view.markets.map((market) => (
        <Market key={market.code} market={market} titled={view.markets.length > 1} />
      ))}
    </main>
  );
}
