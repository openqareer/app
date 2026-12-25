import React from 'react';
import type {
  ForeignHubView,
  ForeignRoleRow,
  ForeignRoleView,
} from '../../../shared/foreignSalaryViews';
import { t } from '../../../shared/i18n/t';
import { Arrow, Crumbs, Faq } from './SalaryPublicPages';

/** B921: хаб и профессия на языке страницы; вид и классы те же, что у русских страниц. */

function RowTable({
  title,
  first,
  rows,
}: {
  readonly title: string;
  readonly first: string;
  readonly rows: readonly ForeignRoleRow[];
}) {
  if (!rows.length) return null;
  return (
    <section className="sp-s" aria-label={title}>
      <h2 className="sp-h3">{title}</h2>
      <div className="sp-card">
        <table className="sp-table sp-table-wrap">
          <thead>
            <tr>
              <th>{first}</th>
              <th className="n">{t('Зарплата в вакансиях')}</th>
              <th className="n">{t('Выборка')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.href}>
                <td>
                  <a className="sp-link" href={row.href}>
                    {row.label}
                  </a>
                </td>
                <td className="n" data-l={t('Зарплата в вакансиях')}>
                  {row.pay || '—'}
                </td>
                <td className="n" data-l={t('Выборка')}>
                  {row.sample || '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function SalaryForeignHub({ view }: { readonly view: ForeignHubView }) {
  return (
    <main className="sp" id="main">
      <Crumbs items={view.crumbs} label={t('Хлебные крошки')} />
      <section className="sp-hero">
        <span className="sp-eyebrow">{t('Зарплаты')}</span>
        <h1>{view.heading}</h1>
        <p className="sp-answer sp-callout">{view.intro}</p>
      </section>
      <RowTable title={t('По странам')} first={t('Страна')} rows={view.countries} />
      <RowTable title={t('Профессии в США')} first={t('Профессия')} rows={view.roles} />
    </main>
  );
}

function Grades({ view }: { readonly view: ForeignRoleView }) {
  return (
    <section className="sp-s" aria-labelledby="sp-grades">
      <h2 className="sp-h3" id="sp-grades">
        {t('Вилки по уровням')}
      </h2>
      <div className="sp-card">
        <table className="sp-table">
          <thead>
            <tr>
              <th>{t('Уровень')}</th>
              <th className="n">{t('Медиана нижней границы')}</th>
              <th className="n">{t('Медиана верхней границы')}</th>
              <th className="n">{t('Выборка')}</th>
            </tr>
          </thead>
          <tbody>
            {view.figures.map((row) => (
              <tr key={row.grade}>
                <td>{row.grade}</td>
                <td className="n" data-l={t('Медиана нижней границы')}>
                  {row.lower}
                </td>
                <td className="n" data-l={t('Медиана верхней границы')}>
                  {row.upper}
                </td>
                <td className="n" data-l={t('Выборка')}>
                  {row.sample}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="sp-card-f sp-small">
          {t('Годовые суммы в долларах США, {basis}.', { basis: view.basis })}
        </div>
      </div>
    </section>
  );
}

function NextLinks({ view }: { readonly view: ForeignRoleView }) {
  return (
    <section className="sp-s" aria-labelledby="sp-next">
      <h2 id="sp-next" className="sp-h3">
        {t('Что дальше')}
      </h2>
      <div className="sp-links">
        {view.links.map((link) => (
          <a key={link.href} className="sp-link" href={link.href}>
            {link.label} <Arrow />
          </a>
        ))}
      </div>
    </section>
  );
}

export function SalaryForeignRole({ view }: { readonly view: ForeignRoleView }) {
  const lead = view.figures[0]!;
  return (
    <main className="sp" id="main">
      <Crumbs items={view.crumbs} label={t('Хлебные крошки')} />
      <section className="sp-hero">
        <span className="sp-eyebrow">{view.eyebrow}</span>
        <h1>{view.heading}</h1>
        <p className="sp-answer sp-callout">
          <b>{t('Коротко:')}</b> {view.answer}
        </p>
        <div className="sp-kpi sp-kpi-joined sp-kpi-stack">
          <div className="sp-kpi-lead">
            <span>{t('Медиана вилок')}</span>
            <b>
              {lead.lower} – {lead.upper}
            </b>
            <small>{t('в год')}</small>
          </div>
          <div>
            <span>{t('Половина вакансий')}</span>
            <b>{lead.range}</b>
            <small>{view.basis}</small>
          </div>
          <div>
            <span>{t('Выборка')}</span>
            <b>{lead.sample}</b>
            <small>{t('вакансий с вилкой')}</small>
          </div>
        </div>
        <div className="sp-stamp">
          {view.stamp.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </div>
      </section>
      <Grades view={view} />
      <NextLinks view={view} />
      <Faq title={t('Частые вопросы')} faqs={view.faqs} label={t('Вопросы')} />
    </main>
  );
}
