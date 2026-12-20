import { t } from '../../../../shared/i18n/t';
import { calculateOfferCompensation } from '../../applications/offerCompensation';
import type { ApplicationOfferTerms } from '../../../../server/data/sqliteApplicationOfferRepository';
import { useMockupLayout } from '../companies/useMockupLayout';
import { Icon, InfoTip } from '../kit';
import { formatFullMoney } from './model/offerModel';

const FORMULA =
  t('Год = оклад за год + бонус. Месяц = год ÷ 12. Если на испытательном другой оклад, он учтён за его месяцы. Пересчитывается, пока вы вносите числа.');

function probationNote(terms: ApplicationOfferTerms, currency: string): string | null {
  const months = Math.min(Math.max(terms.probationPeriodMonths ?? 0, 0), 12);
  if (months === 0 || terms.probationSalary === undefined || terms.baseSalary === undefined)
    return null;
  return t('{months} мес. по {probationPay} и {rest} мес. по {basePay}', {
    months,
    probationPay: formatFullMoney(terms.probationSalary, currency),
    rest: 12 - months,
    basePay: formatFullMoney(terms.baseSalary, currency),
  });
}

/** «Доход за год по формуле» (O6a): пересчитывается, пока кандидат вносит числа. */
export function OfferCalc({ terms }: { readonly terms: ApplicationOfferTerms }) {
  const narrow = useMockupLayout();
  const result = calculateOfferCompensation(terms);
  const note = result.hasProbationDiff ? probationNote(terms, result.currency) : null;
  return (
    <section className="mod of-calc" aria-labelledby="oc-t">
      {narrow ? null : (
        <div className="eyebrow">
          {t('Считаем по формуле')}
          <InfoTip label={t('Как посчитано')} text={FORMULA} />
        </div>
      )}
      <h2 className="mod-title" id="oc-t">
        {t('Доход за год по формуле')}
      </h2>
      <p className="of-total" aria-live="polite">
        <b className="num">{formatFullMoney(result.totalAnnualCompensation, result.currency)}</b>
        <span className="num">{t('в среднем {amount} в месяц', { amount: formatFullMoney(result.monthlyAverage, result.currency) })}</span>
      </p>
      <dl className="of-sum">
        <div>
          <dt>{t('Оклад за год')}</dt>
          <dd className="num">
            {formatFullMoney(result.annualBase, result.currency)}
            {note ? <small>{note}</small> : null}
          </dd>
        </div>
        <div>
          <dt>{t('Бонус')}</dt>
          <dd className="num">{formatFullMoney(result.annualBonus, result.currency)}</dd>
        </div>
      </dl>
      {narrow ? (
        <details className="of-how">
          <summary>
            {t('Как посчитано')}
            <Icon name="down" />
          </summary>
          <p>{FORMULA}</p>
        </details>
      ) : null}
    </section>
  );
}
