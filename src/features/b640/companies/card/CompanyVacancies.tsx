import { t } from '../../../../../shared/i18n/t';
import { rich } from '../../../i18n/rich';
import { pressApply } from '../../apply/applyIntent';
import { useEffect, type ReactNode } from 'react';
import type { ApplicationStage } from '../../../../../shared/applicationStage';
import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';
import { Button, Icon, InfoTip, Link, StatusLine } from '../../kit';
import { buildNodePath } from '../../routes';
import {
  rowMoneyView,
  rowDate,
  rowFormat,
  type MoneyCurrency,
  type MoneyView,
} from '../../vacancies/format';
import type { CurrencyRates } from '../../../../../shared/currencyRates';
import { useCurrencyRates } from '../../../vacancies/useCurrencyRates';
import { rememberClusters } from '../../shell/vacancyNames';
import { FitCell } from '../../vacancies/list/VacancyRow';
import { applicationTag, formatCount } from '../format';
import { fallbackCurrency } from '../../account/fallbackCurrency';
import { usePreferredMoneyCurrency } from '../../account/usePreferredMoneyCurrency';

export interface CompanyVacanciesProps {
  readonly vacancies: readonly MatchedVacancyItem[];
  readonly total: number;
  readonly others: readonly MatchedVacancyItem[];
  readonly othersTotal: number;
  /** Вакансия, с которой пришли: среди «Других» список сразу раскрыт. */
  readonly openedId?: string;
  readonly applications: Readonly<Record<string, ApplicationStage>>;
  readonly moreBusy: boolean;
  readonly moreFailed: boolean;
  readonly onMore: () => void;
}

const PAGE = 20;
const ENV = { currency: 'RUB', noRole: false } as const;

/** Деньги, формат и дата строки вакансии; пустая часть выпадает. */
function vacancyParts(
  item: MatchedVacancyItem,
  rates: CurrencyRates | undefined,
  currency: MoneyCurrency,
) {
  return {
    money: rowMoneyView(item, { currency, rates }),
    format: rowFormat(item).toLocaleLowerCase('ru-RU'),
    date: rowDate(item),
  };
}

/** Деньги строки в валюте кандидата, как в подборке; у оценки источник в title и скрытом тексте (B803). */
function Money({ money }: { readonly money: MoneyView }) {
  return (
    <span className="num" title={money.title}>
      {money.text}
      {money.estimate ? <span className="vh">, {money.title}</span> : null}
    </span>
  );
}

type RowProps = { readonly item: MatchedVacancyItem; readonly rates: CurrencyRates | undefined };

function useRowCurrency(): MoneyCurrency {
  return usePreferredMoneyCurrency() ?? fallbackCurrency();
}

/** «480–580 тыс. ₽ · гибрид · 11.11»: деньги и дата — числа, формат — обычный текст. */
function RoleSub({ item, rates }: RowProps) {
  const currency = useRowCurrency();
  const { money, format, date } = vacancyParts(item, rates, currency);
  const parts: ReactNode[] = [
    money.text ? <Money money={money} key="money" /> : null,
    format || null,
    date ? (
      <span className="num" key="date">
        {date}
      </span>
    ) : null,
  ].filter(Boolean);
  return (
    <div className="row-sub">
      {parts.flatMap((part, index) => (index ? [' · ', part] : [part]))}
    </div>
  );
}

/** «320–380 тыс. ₽ · 09.11» — другие вакансии: деньги и дата. */
function OthersSub({ item, rates }: RowProps) {
  const currency = useRowCurrency();
  const { money, date } = vacancyParts(item, rates, currency);
  const parts: ReactNode[] = [
    money.text ? <Money money={money} key="money" /> : null,
    date || null,
  ].filter(Boolean);
  return (
    <div className="row-sub num">
      {parts.flatMap((part, index) => (index ? [' · ', part] : [part]))}
    </div>
  );
}

function RoleRow({
  item,
  stage,
  rates,
}: RowProps & { readonly stage: ApplicationStage | undefined }) {
  const tag = applicationTag(stage);
  return (
    <li className="row co-vrow">
      <div className="co-vmain">
        <div className="row-title">{item.cluster.canonicalTitle}</div>
        <RoleSub item={item} rates={rates} />
      </div>
      <span className="co-vfit">
        <FitCell item={item} env={ENV} />
        <InfoTip
          label={t('Как посчитано')}
          text={t('Совпадение требований вакансии с подтверждённым опытом профиля.')}
        />
      </span>
      {tag ? (
        <span className="tag ok">{tag}</span>
      ) : (
        <Link
          className="btn"
          to={buildNodePath('o02', { responseId: item.cluster.id })}
          onClick={() => pressApply(item.cluster.id)}
        >
          <Icon name="responses" />
          {t('Откликнуться')}
        </Link>
      )}
    </li>
  );
}

export function OtherVacancies({
  others,
  total,
  rates,
  openedId,
}: {
  readonly others: readonly MatchedVacancyItem[];
  readonly total: number;
  readonly rates: CurrencyRates | undefined;
  readonly openedId?: string;
}) {
  if (total === 0) return null;
  const opened = others.some((item) => item.cluster.id === openedId);
  return (
    <details className="more-n" open={opened}>
      <summary>
        <Icon name="down" />
        {t('Другие вакансии компании · {total}', { total: formatCount(total) })}
      </summary>
      <ul className="rows">
        {others.map((item) => (
          <li className="row" key={item.cluster.id}>
            <div>
              <div className="row-title">{item.cluster.canonicalTitle}</div>
              <OthersSub item={item} rates={rates} />
            </div>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** «Вакансии по вашим ролям»: совпадение, деньги, формат, статус отклика; ниже — остальные вакансии. */
export function CompanyVacancies(props: CompanyVacanciesProps) {
  const { vacancies, total, applications, moreBusy, moreFailed, onMore } = props;
  // Отклик, открытый из строки, называет вакансию с первого кадра.
  useEffect(() => rememberClusters(vacancies), [vacancies]);
  const rates = useCurrencyRates();
  const left = total - vacancies.length;
  return (
    <section className="mod" aria-labelledby="co-vac">
      {/* tabIndex: сюда переводит фокус «Откликнуться на вакансию» из пустых «Людей компании». */}
      <h3 className="mod-title" id="co-vac" tabIndex={-1}>
        {rich(t('Вакансии по вашим ролям · <n>{total}</n>', { total: formatCount(total) }), {
          n: (text) => <span className="num">{text}</span>,
        })}
      </h3>
      {vacancies.length === 0 ? (
        <p className="row-sub" role="status">
          {t('Подходящих вакансий сейчас нет')}
        </p>
      ) : (
        <ul className="rows co-vlist">
          {vacancies.map((item) => (
            <RoleRow
              key={item.cluster.id}
              item={item}
              stage={applications[item.cluster.id]}
              rates={rates}
            />
          ))}
        </ul>
      )}
      {left > 0 ? (
        <div className="vl-foot">
          <Button icon="down" busy={moreBusy} onClick={onMore}>
            <span>{t('Показать ещё {step}', { step: Math.min(PAGE, left) })}</span>
          </Button>
        </div>
      ) : null}
      {moreFailed ? (
        <StatusLine state="err" text={t('Не удалось загрузить. Нажмите ещё раз.')} />
      ) : null}
      <OtherVacancies
        others={props.others}
        total={props.othersTotal}
        rates={rates}
        openedId={props.openedId}
      />
    </section>
  );
}
