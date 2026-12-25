import { t } from '../../../../../shared/i18n/t';
import { useId } from 'react';
import { monthlySalary } from '../../../../../shared/monthlyRubSalary';
import type { CurrencyRates } from '../../../../../shared/currencyRates';
import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';
import type { CampaignMetaView } from '../../../coach/matchedVacancyApi';
import { BarPart } from '../Bar';
import { usePreferredMoneyCurrency } from '../../account/usePreferredMoneyCurrency';
import {
  moneyLines,
  scaleLabel,
  shownExpectation,
  targetMoneyCurrency,
  withDisplayMarket,
} from './moneyLines';
import { moneyScale, type Expectation, type MoneyScale } from './moneyScale';
import { SrcTip } from './SrcTip';

export interface MoneyBlockProps {
  readonly item: MatchedVacancyItem;
  readonly rates: CurrencyRates | undefined;
  readonly campaign: CampaignMetaView | undefined;
  /** Ожидания кандидата из профиля («Зарплата от»). */
  readonly expectation?: Expectation | undefined;
}

/** Валюта показа сумм: выбор в «Приложении», иначе валюта условий кандидата, иначе рубли. */
export function useTargetCurrency(campaign: CampaignMetaView | undefined) {
  return targetMoneyCurrency(usePreferredMoneyCurrency(), campaign?.salaryCurrency);
}

const VERDICTS = {
  fork: {
    below: t('Ваши ожидания ниже вилки'),
    inside: t('Ваши ожидания внутри вилки'),
    above: t('Ваши ожидания выше вилки'),
  },
  market: {
    below: t('Ваши ожидания ниже оценки рынка'),
    inside: t('Ваши ожидания внутри оценки рынка'),
    above: t('Ваши ожидания выше оценки рынка'),
  },
} as const;

function verdictText(scale: MoneyScale): string {
  return VERDICTS[scale.verdictAgainst === 'fork' ? 'fork' : 'market'][scale.verdict ?? 'inside'];
}

function Scale({ scale, label }: { readonly scale: MoneyScale; readonly label: string }) {
  return (
    <>
      <div className="vg-scale" role="img" aria-label={label}>
        {scale.market ? (
          <BarPart className="vg-mk" start={scale.market.start} size={scale.market.size} />
        ) : null}
        {scale.fork ? (
          <BarPart className="vg-fork" start={scale.fork.start} size={scale.fork.size} />
        ) : null}
        {scale.me !== undefined ? <BarPart className="vg-me" start={scale.me} /> : null}
      </div>
      <p className="vg-sub vg-leg">
        {scale.fork ? (
          <span className="vg-kw">
            <span className="vg-k is-fork" />
            {t('вилка')}
          </span>
        ) : null}
        {scale.market && !scale.fork ? (
          <span className="vg-kw">
            <span className="vg-k is-mk" />
            {t('рынок')}
          </span>
        ) : null}
        {scale.me !== undefined ? (
          <span className="vg-kw">
            <span className="vg-k is-me" />
            {t('ваши ожидания')}
          </span>
        ) : null}
      </p>
    </>
  );
}

/** «Деньги»: сумма, при пересчёте — исходная и курс; шкала рынка и вилки, если есть оценка рынка. */
export function MoneyBlock({ item, rates, campaign, expectation }: MoneyBlockProps) {
  const titleId = useId();
  const currency = useTargetCurrency(campaign);
  const lines = moneyLines(item, rates, currency, expectation);
  if (!lines) return null;
  const shown = withDisplayMarket(item, currency, rates);
  const market = shown.explanation.marketSalary;
  const scale = moneyScale(market, monthlySalary(item.cluster.salary, rates), rates, expectation);
  return (
    <section className="mod v4-money" aria-labelledby={titleId}>
      <h3 className="mod-title" id={titleId}>
        {t('Деньги')}
        <SrcTip label={t('Откуда это число')} text={lines.tip} />
      </h3>
      <div className="vg-b vg-money">
        <p className="vg-big num">
          {lines.big}
          <small>{lines.small}</small>
        </p>
        {lines.converted ? <p className="vg-sub num">{lines.converted}</p> : null}
        {scale?.verdict ? (
          <p className="vg-sub num">
            <b>{verdictText(scale)}</b>
          </p>
        ) : null}
        {scale ? (
          <Scale
            scale={scale}
            label={scaleLabel(
              shown,
              { fork: Boolean(scale.fork), me: scale.me !== undefined },
              shownExpectation(expectation, currency, rates),
            )}
          />
        ) : null}
      </div>
    </section>
  );
}
