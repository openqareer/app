import { t } from '../../../../../shared/i18n/t';
import { pressApply } from '../../apply/applyIntent';
import { applyPath, useApplyTarget } from './useApplyTarget';
import { useEffect, useId, useState } from 'react';
import { vacancyFitMark } from '../../../vacancies/vacancyFitModel';
import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';
import { sameCurrency } from '../../../../../shared/currencyRates';
import { monthlySalary } from '../../../../../shared/monthlyRubSalary';
import { formatCompensationCompact } from '../../../vacancies/vacancyCompensation';
import { getVacancyConnectionCircles } from '../../../vacancies/vacancyLetterApi';
import { Icon, Link } from '../../kit';
import { buildNodePath } from '../../routes';
import { BarPart } from '../Bar';
import { BriefBlock } from './BriefBlock';
import { AppliedLink } from '../card/AppliedLink';
import { detailMoneyNote, detailMoneyText, expectationCaption, expectationMark } from './detailMoney';
import { useDetailCompany, useExpectation } from './useDetailFacts';
import { useWideList } from './useWideList';
import { WideDetail } from './WideDetail';
import { CompanyName, type RowEnv } from './VacancyRow';
import type { RowMenuActions } from './RowMenu';

function SourceTip({ label, text }: { label: string; text: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <span className="v4-src">
      <button className="icon-btn info" type="button" aria-label={label} aria-expanded={open} aria-controls={id} onClick={() => setOpen((value) => !value)}>
        <Icon name="info" />
      </button>
      <span className="v4-pop" id={id} role="note" hidden={!open}>
        {text}
      </span>
    </span>
  );
}

/** Знакомый из первого круга; сбой запроса — без строки. */
function useFriend(clusterId: string): string | null {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    getVacancyConnectionCircles(clusterId)
      .then((result) => {
        const first = result.circles.find((circle) => circle.circle === 1 && circle.state === 'available');
        const known = first?.paths.find((path) => path.source !== 'cold');
        const person = known?.recipient.fullName?.trim();
        if (alive) setName(person || null);
      })
      .catch(() => {
        if (alive) setName(null);
      });
    return () => {
      alive = false;
    };
  }, [clusterId]);
  return name;
}

interface Fork {
  readonly start: number;
  readonly size: number;
  readonly caption: string;
  /** Конец оси полосы и её валюта. */
  readonly top: number;
  readonly currency: string;
}

function marketRange(item: MatchedVacancyItem) {
  return item.explanation.marketSalary;
}

/** Вилка на шкале рынка; считается только при оценке рынка в той же валюте. */
export function forkOf(item: MatchedVacancyItem, rates: RowEnv['rates']): Fork | undefined {
  const market = marketRange(item);
  if (!market) return undefined;
  const salary = monthlySalary(item.cluster.salary, rates);
  const same = salary?.currency && sameCurrency(salary.currency, market.currency);
  const from = same ? (salary.from ?? salary.to ?? market.low) : market.low;
  const to = same ? (salary.to ?? salary.from ?? market.high) : market.high;
  const top = Math.max(to, market.high) * 1.25;
  if (!(top > 0)) return undefined;
  const start = (from / top) * 100;
  return {
    start,
    size: Math.max(((to - from) / top) * 100, 2),
    top,
    currency: market.currency,
    caption: formatCompensationCompact({ from, to, currency: market.currency }),
  };
}

function FitScale({ item }: { item: MatchedVacancyItem }) {
  const mark = vacancyFitMark(item.explanation.fitView);
  if (mark.kind !== 'number') return null;
  const tone = `is-${mark.tier}`;
  return (
    <div className="vs-sc">
      <span className="vs-k">{t('Совпадение')}</span>
      <span className={`vs-v vt-tone ${tone} num`}>{mark.percent} %</span>
      <span
        className="vs-bar"
        role="img"
        aria-label={t('Совпадение {percent} %', { percent: mark.percent })}
      >
        <BarPart className={tone} size={mark.percent} />
      </span>
      <SourceTip
        label={t('Откуда это число')}
        text={t(
          'Требования из текста вакансии сверены с опытом в профиле: есть в профиле — целиком, частично — наполовину.',
        )}
      />
    </div>
  );
}

function MoneyScale({ item, env }: { item: MatchedVacancyItem; env: RowEnv }) {
  const expectation = useExpectation();
  const compare = expectationCaption(item, env.rates, expectation);
  const fork = forkOf(item, env.rates);
  const me = fork ? expectationMark(fork, env.rates, expectation) : undefined;
  return (
    <div className="vs-sc">
      <span className="vs-k">{t('Деньги')}</span>
      <span className="vs-v num">
        {detailMoneyText(item, { currency: env.currency, rates: env.rates })}
      </span>
      {fork ? (
        <span
          className="vs-bar is-money"
          role="img"
          aria-label={t('Вилка {caption}', { caption: fork.caption })}
        >
          <BarPart className="vs-fork" start={fork.start} size={fork.size} />
          {me === undefined ? null : <BarPart className="vs-me" start={me} />}
        </span>
      ) : null}
      {compare ? <span className="vs-k vs-cmp">{compare}</span> : null}
      <SourceTip
        label={t('Откуда это число')}
        text={detailMoneyNote(item, expectation, { currency: env.currency, rates: env.rates })}
      />
    </div>
  );
}

/** Макет v06b (M9-2): «Откликнуться» и «Открыть» в самой раскрытой строке на всех ширинах. */
function RowActions({ cluster, responseId }: { cluster: MatchedVacancyItem['cluster']; responseId?: string | undefined }) {
  const vacancyId = cluster.id;
  const applyId = useApplyTarget(cluster);
  const apply = (
    <Link className="btn is-primary" to={applyPath(cluster, applyId)} onClick={() => applyId && pressApply(applyId)}>
      <Icon name="responses" />
      {t('Откликнуться')}
    </Link>
  );
  const primary = responseId ? <AppliedLink responseId={responseId} className="btn is-primary" /> : apply;
  return (
    <div className="actions vd-actions vs-acts">
      {primary}
      <Link
        className="row-act vs-open"
        to={buildNodePath('v04', { vacancyId })}
        aria-label={t('Открыть полностью')}
      >
        <Icon name="out" />
        <span className="vs-open-t">{t('Открыть полностью')}</span>
      </Link>
    </div>
  );
}

export interface DetailRowProps {
  readonly item: MatchedVacancyItem;
  readonly env: RowEnv;
  /** Отклик уже отправлен. */
  readonly responseId?: string | undefined;
  /** «Не подходит» в раскрытой строке широкого экрана. */
  readonly actions?: RowMenuActions | undefined;
}

/** Раскрытая строка: широкий экран — макет g14, уже — сводка v06b. */
export function DetailRow(props: DetailRowProps) {
  const wide = useWideList();
  if (!wide) return <SummaryRow {...props} />;
  return (
    <tr className="vt-detail-row is-next">
      <td colSpan={8}>
        <WideDetail {...props} />
      </td>
    </tr>
  );
}

/** Сводка раскрытой строки (v06b): шкалы, компания, знакомый, «Откликнуться». */
function SummaryRow({ item, env, responseId }: DetailRowProps) {
  const { cluster } = item;
  const friend = useFriend(cluster.id);
  const company = cluster.canonicalCompany ?? '';
  const card = useDetailCompany(company)?.company;
  const industry = card?.industry || cluster.companyFeatures?.industry;
  return (
    <tr className="vt-detail-row">
      <td colSpan={8}>
        <section
          className="vd vs"
          id={`vacancy-details-${cluster.id}`}
          aria-label={t('Сводка: {canonicalTitle} · {company}', {
            canonicalTitle: cluster.canonicalTitle,
            company,
          })}
        >
          <div className="vs-scales">
            <FitScale item={item} />
            <MoneyScale item={item} env={env} />
          </div>
          <BriefBlock clusterId={cluster.id} />
          <p className="vs-co">
            <Icon name="building" />
            <span>
              <CompanyName name={company} vacancyId={cluster.id} />
              {industry ? (
                <>
                  {' '}
                  · <span className="vs-co-t">{industry}</span>
                </>
              ) : null}
            </span>
          </p>
          {friend ? (
            <p className="vs-fr">
              <Icon name="users" />
              {t('Знакомый: {friend}', { friend })}
            </p>
          ) : null}
          <RowActions cluster={cluster} responseId={responseId} />
        </section>
      </td>
    </tr>
  );
}
