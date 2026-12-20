import { Icon, InfoTip, Link, useIsMobile } from '../kit';
import { buildNodePath } from '../routes';
import { funnelSummary, type FunnelSummary, type ListedResponse } from './model/responseList';
import { t } from '../../../../shared/i18n/t';

/** Сколько названий компаний с отказом показать в полосе. */
const REJECTED_NAMES = 3;

export function Numbers({ summary }: { readonly summary: FunnelSummary }) {
  const numbers = [
    [t('Отправлено'), summary.sent],
    [t('Ответили'), summary.responded],
    [t('Интервью'), summary.interview],
    [
      t('{offer, plural, one {Оффер} few {Оффера} many {Офферов} other {Оффера}}', {
        offer: summary.offer,
      }),
      summary.offer,
    ],
  ] as const;
  return (
    <dl className="rw-fn-n">
      {numbers.map(([label, value]) => (
        <div key={label} className={value > 0 ? 'is-on' : undefined}>
          <dt>{label}</dt>
          <dd className="num">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const sourceColumns = () => [
  [t('Отправлено'), t('Отпр.')],
  [t('Ответили'), t('Отв.')],
  [t('Интервью'), t('Инт.')],
] as const;

interface SourcesProps {
  readonly summary: FunnelSummary;
  /** 390, первые дни: «По площадкам» — своя строка со значком (макет g20). */
  readonly icon?: boolean;
}

export function Sources({ summary, icon = false }: SourcesProps) {
  const mobile = useIsMobile();
  if (summary.sources.length === 0) return null;
  return (
    <details className="rw-fn-d">
      <summary>
        {icon ? <Icon name="chartbar" className="rw-fn-i" /> : null}
        {t('По площадкам')}
        {icon ? <Icon name="down" className="rw-fn-chev" /> : null}
      </summary>
      <div className="rw-fn-pop" role="group" aria-label={t('Отклики по площадкам')}>
        <table className="fv-table">
          <thead>
            <tr>
              <th scope="col">{t('Площадка')}</th>
              {sourceColumns().map(([full, short]) => (
                <th scope="col" key={full} aria-label={mobile ? full : undefined}>
                  {mobile ? short : full}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {summary.sources.map((source) => (
              <tr key={source.source}>
                <th scope="row">{source.sourceLabel}</th>
                <td className="num">{source.total}</td>
                <td className="num">{source.responded}</td>
                <td className="num">{source.interview}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function autoNote(summary: FunnelSummary): string {
  return t(
    'Автоотклики считаются отдельно: в эти числа не входят {sent, plural, one {# автоотклик} few {# автоотклика} many {# автооткликов} other {# автоотклика}} и {answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}} на них.',
    { sent: summary.auto, answers: summary.autoResponded },
  );
}

function RemindLink({ remind }: { readonly remind: readonly ListedResponse[] }) {
  if (remind.length === 0) return null;
  return (
    <Link
      className="btn is-line rw-fn-r"
      to={buildNodePath('o01c', { responseId: remind[0].row.id })}
    >
      {t(
        'Напомнить {count, plural, one {# компании} few {# компаниям} many {# компаниям} other {# компании}}',
        { count: remind.length },
      )}
    </Link>
  );
}

/**
 * Числа воронки над списком «Откликов» (v2 g20): «Воронка» больше не вкладка.
 * Пока ничего не отправлено, полосы нет: список говорит сам.
 */
export function FunnelStrip({ items }: { readonly items: readonly ListedResponse[] }) {
  const summary = funnelSummary(items);
  if (summary.sent === 0 && summary.auto === 0) return null;
  return (
    <section className="rw-fn" aria-label={t('Отклики в цифрах')}>
      <Numbers summary={summary} />
      {summary.auto > 0 ? <InfoTip label={t('Что не входит в числа')} text={autoNote(summary)} /> : null}
      <div className="rw-fn-a">
        <Sources summary={summary} />
        <RemindLink remind={summary.remind} />
      </div>
    </section>
  );
}

/** Полоса отказов: путь к «Разбору отказов», который больше не вкладка. */
export function RejectionStrip({ items }: { readonly items: readonly ListedResponse[] }) {
  const rejected = items.filter((item) => item.application.stage === 'rejected');
  if (rejected.length === 0) return null;
  const names = [...new Set(rejected.map((item) => item.row.company))].slice(0, REJECTED_NAMES);
  const title = t(
    '{count, plural, one {# отказ} few {# отказа} many {# отказов} other {# отказа}}: что поправить',
    { count: rejected.length },
  );
  return (
    <section className="rw-rj" aria-labelledby="rw-rj-t">
      <div className="rw-rj-t">
        <h2 id="rw-rj-t">{title}</h2>
        <span className="s">{names.join(', ')}</span>
      </div>
      <Link className="btn is-line" to={buildNodePath('o07')}>
        {t('Разобрать отказы')}
      </Link>
    </section>
  );
}
