import React, { useEffect, useMemo, useState } from 'react';
import { PaperPlaneTilt } from '@phosphor-icons/react';
import {
  CALC_PATH,
  RU_HIGH_RATE_FROM,
  calcCatalogHref,
  calcCountries,
  primaryCountries,
  calcCountry,
  calcQueryString,
  calculateMonthlyBudget,
  calculateSalary,
  formatCalcMoney,
  formatCalcPercent,
  parseCalcQuery,
  type CalcCountry,
  type CalcMode,
  type CalcResult,
} from '../../../shared/salaryCalculator';
import { interfaceLocale, t } from '../../../shared/i18n/t';
import { saveCountryFitScenario } from './countryFitScenario';
import { SiteLink } from './SiteLink';
import { PublicFooter, PublicHeader } from './PublicSiteChrome';
import { ToolCrumbs } from './ToolCrumbs';
import {
  calcCountryCount,
  CALC_FAQ,
  CALC_SCALE,
  calcDescription,
  calcH1,
  calcNext,
  calcStructuredData,
  calcTitle,
} from './salaryCalculatorData';
import {
  calcHome,
  calcHomeFaq,
  calcHomeHeading,
  calcHomeScale,
  compareCountryFor,
  type CalcHomeCountry,
} from './salaryCalculatorHome';
import { hasTranslation, siteHref } from './siteHref';
import { MonthsTable, QuickTable } from './salaryCalculatorTables';

export { calcDescription, calcTitle };

interface PageProps {
  readonly onNavigate: (path: string) => void;
  readonly signedIn?: boolean;
  readonly isAdmin?: boolean;
}

const digits = (value: string) => Number.parseInt(value.replace(/\D/gu, ''), 10) || 0;
const group = (amount: number) => amount.toLocaleString(interfaceLocale());

function Segmented<T extends string>({
  labelId,
  items,
  value,
  onPick,
}: {
  readonly labelId: string;
  readonly items: readonly { readonly id: T; readonly label: string }[];
  readonly value: T;
  readonly onPick: (id: T) => void;
}) {
  return (
    <div className="sc-seg" role="group" aria-labelledby={labelId}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-pressed={item.id === value}
          onClick={() => onPick(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

const modes = (): readonly { id: CalcMode; label: string }[] => [
  { id: 'gross', label: t('Зарплата до налогов') },
  { id: 'net', label: t('Сумма на руки') },
];

function OutputRows({ result }: { readonly result: CalcResult }) {
  const { country } = result;
  const ru = country.code === 'RU';
  return (
    <>
      <div className="sc-r2">
        <span>
          {ru ? t('НДФЛ за год') : t('Налоги и взносы за год')} (
          {formatCalcPercent(result.taxRatePct)})
        </span>
        <b>{formatCalcMoney(result.annualTax, country)}</b>
      </div>
      {result.contributions > 0 ? (
        <div className="sc-r2 sc-hide-m">
          <span>{t('Из них социальные взносы')}</span>
          <b>{formatCalcMoney(result.contributions, country)}</b>
        </div>
      ) : null}
      <div className="sc-r2 sc-hide-m">
        <span>{t('На руки за год')}</span>
        <b>{formatCalcMoney(result.netYear, country)}</b>
      </div>
      {ru ? (
        <div className="sc-r2">
          <span>{t('Ставка 15 % с месяца')}</span>
          <b>{result.raisedFrom ?? t('не выросла')}</b>
        </div>
      ) : null}
    </>
  );
}

function outputLabel(mode: CalcMode, ru: boolean): string {
  if (mode === 'net') return t('Зарплата до налогов в месяц');
  return ru ? t('На руки в месяц, в среднем за год') : t('На руки в месяц');
}

/** Каталог на языке страницы, а пока его нет — регистрация: на русский с языковой не ведём. */
function jobsAction(): { readonly href: string; readonly label: string } {
  return hasTranslation(calcCatalogHref())
    ? { href: siteHref(calcCatalogHref()), label: t('Смотреть вакансии') }
    : { href: siteHref('/signup?from=calc'), label: t('Найти подходящие вакансии') };
}

function Output({
  result,
  mode,
  onNavigate,
  onShare,
  copied,
}: {
  readonly result: CalcResult;
  readonly mode: CalcMode;
  readonly onNavigate: (path: string) => void;
  readonly onShare: () => void;
  readonly copied: boolean;
}) {
  const { country } = result;
  const ru = country.code === 'RU';
  const label = copied ? t('Ссылка скопирована') : t('Скопировать ссылку на расчёт');
  const big =
    mode === 'net'
      ? formatCalcMoney(result.gross, country)
      : formatCalcMoney(result.netMonthly, country);
  const bigLabel = outputLabel(mode, ru);
  const jobs = jobsAction();
  return (
    <div className="sc-out" aria-live="polite">
      <span className="sc-label">{bigLabel}</span>
      <span className="sc-big">{big}</span>
      <OutputRows result={result} />
      <div className="sc-act">
        <SiteLink to={jobs.href} onNavigate={onNavigate} className="sc-btn is-primary">
          {jobs.label}
        </SiteLink>
        <button
          type="button"
          className="sc-btn sc-share"
          aria-label={label}
          title={label}
          onClick={onShare}
        >
          <PaperPlaneTilt size={16} weight="regular" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function writeCalcUrl(next: { country: CalcCountry; mode: CalcMode; amount: number }) {
  const path = siteHref(CALC_PATH);
  window.history.replaceState(window.history.state, '', `${path}${calcQueryString(next)}`);
}

function useCalcQuerySync(
  home: CalcCountry,
  setCountry: (c: CalcCountry) => void,
  setMode: (m: CalcMode) => void,
  setAmount: (n: number) => void,
  setShowAllCountries: (b: boolean) => void,
) {
  useEffect(() => {
    const query = parseCalcQuery(window.location.search, calcCountries(home));
    if (query.country) {
      setCountry(query.country);
      if (!primaryCountries(home).some((c) => c.code === query.country)) setShowAllCountries(true);
    }
    if (query.mode) setMode(query.mode);
    setAmount(query.amount ?? calcCountry(query.country ?? home)!.defaultGross);
  }, [home, setCountry, setMode, setAmount, setShowAllCountries]);
}

function copyShareUrl(
  next: { country: CalcCountry; mode: CalcMode; amount: number },
  setCopied: (b: boolean) => void,
) {
  writeCalcUrl(next);
  const done = () => {
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };
  if (navigator.clipboard) navigator.clipboard.writeText(window.location.href).then(done, done);
  else done();
}

function useBudgetAndCompare(netMonthly: number, home: CalcCountry) {
  const [expenses, setExpenses] = useState<readonly string[]>(['', '', '']);
  const [compareCountry, setCompareCountry] = useState<CalcCountry>(() => compareCountryFor(home));
  const [compareAmount, setCompareAmount] = useState(
    () => calcCountry(compareCountryFor(home))!.defaultGross,
  );
  const compareResult = useMemo(
    () => calculateSalary(compareCountry, compareAmount, 'gross'),
    [compareCountry, compareAmount],
  );
  const budget = useMemo(
    () =>
      calculateMonthlyBudget(
        netMonthly,
        expenses.map((v) => digits(v)),
      ),
    [netMonthly, expenses],
  );
  return {
    expenses,
    budget,
    compareCountry,
    compareAmount,
    setCompareAmount,
    compareResult,
    resetExpenses: () => setExpenses(['', '', '']),
    setExpenseAt: (i: number, value: string) =>
      setExpenses((prev) => prev.map((item, at) => (at === i ? value : item))),
    pickCompareCountry: (next: CalcCountry) => {
      setCompareCountry(next);
      setCompareAmount(calcCountry(next)!.defaultGross);
    },
  };
}

function useCalculator() {
  const [home] = useState<CalcCountry>(() => calcHome());
  const [country, setCountry] = useState<CalcCountry>(home);
  const [mode, setMode] = useState<CalcMode>('gross');
  const [amount, setAmount] = useState(() => calcCountry(home)!.defaultGross);
  const [showAllCountries, setShowAllCountries] = useState(false);
  const [copied, setCopied] = useState(false);
  useCalcQuerySync(home, setCountry, setMode, setAmount, setShowAllCountries);
  const result = useMemo(() => calculateSalary(country, amount, mode), [country, amount, mode]);
  const side = useBudgetAndCompare(result.netMonthly, home);
  return {
    ...side,
    home,
    country,
    mode,
    amount,
    showAllCountries,
    setShowAllCountries,
    result,
    copied,
    pickCountry: (next: CalcCountry) => {
      const value = calcCountry(next)!.defaultGross;
      setCountry(next);
      setAmount(value);
      side.resetExpenses();
      writeCalcUrl({ country: next, mode, amount: value });
    },
    pickMode: (next: CalcMode) => {
      setMode(next);
      writeCalcUrl({ country, mode: next, amount });
    },
    typeAmount: (value: string) => {
      const next = digits(value);
      setAmount(next);
      writeCalcUrl({ country, mode, amount: next });
    },
    share: () => copyShareUrl({ country, mode, amount }, setCopied),
  };
}

function CountryPickerField({ calc }: { readonly calc: ReturnType<typeof useCalculator> }) {
  const { home, country, showAllCountries, setShowAllCountries, pickCountry } = calc;
  const all = calcCountries(home);
  const primary = primaryCountries(home);
  const countries = showAllCountries ? all : primary;
  return (
    <div className="sc-field">
      <div className="sc-field-head">
        <span className="sc-lab" id="sc-cc">
          {t('Страна')}
        </span>
        <button
          type="button"
          className="sc-toggle-countries"
          aria-expanded={showAllCountries}
          onClick={() => setShowAllCountries(!showAllCountries)}
        >
          {showAllCountries
            ? t('Основные {count}', { count: primary.length })
            : t(
                'Все {count, plural, one {# страна} few {# страны} many {# стран} other {# страны}}',
                { count: all.length },
              )}
        </button>
      </div>
      <Segmented
        labelId="sc-cc"
        items={countries.map((c) => ({ id: c.code, label: c.label }))}
        value={country}
        onPick={pickCountry}
      />
    </div>
  );
}

function CalcForm({ calc }: { readonly calc: ReturnType<typeof useCalculator> }) {
  const { mode } = calc;
  return (
    <form className="sc-in" onSubmit={(event) => event.preventDefault()}>
      <CountryPickerField calc={calc} />
      <div className="sc-field">
        <span className="sc-lab" id="sc-dir">
          {t('Считать от')}
        </span>
        <Segmented labelId="sc-dir" items={modes()} value={mode} onPick={calc.pickMode} />
      </div>
      <div className="sc-field">
        <label htmlFor="sc-g">
          {mode === 'gross' ? t('Зарплата до налогов в месяц') : t('Сумма на руки в месяц')}
        </label>
        <div className="sc-money">
          <input
            className="sc-input"
            id="sc-g"
            inputMode="numeric"
            value={group(calc.amount)}
            onChange={(event) => calc.typeAmount(event.target.value)}
          />
          <span>{calc.result.country.symbol}</span>
        </div>
      </div>
      <p className="sc-small">{calc.result.country.note}</p>
    </form>
  );
}

function UnderLinks({ result }: { readonly result: CalcResult }) {
  const source = result.sources[0];
  return (
    <div className="sc-under">
      <p className="sc-small">
        {source
          ? t('Источник: {source}. Расчёт для найма, без ИП и digital nomad.', {
              source: source.title,
            })
          : t('Расчёт для найма.')}
      </p>
    </div>
  );
}

function PersonalBudgetCard({
  calc,
  onSave,
}: {
  readonly calc: ReturnType<typeof useCalculator>;
  readonly onSave: () => void;
}) {
  const { result, expenses, setExpenseAt, budget } = calc;
  const sym = result.country.symbol;
  return (
    <div className="sc-card sc-extra-panel">
      <div className="sc-extra-head">
        <h2 id="sc-budget-title" className="sc-h3">
          {t('Личные расходы и остаток')}
        </h2>
        <span className="sc-budget-total">
          {t('Остаток:')} <b>{formatCalcMoney(Math.max(0, budget.remainder), result.country)}</b>
          {budget.remainder < 0 ? ` (${t('дефицит')})` : ''}
        </span>
      </div>
      <div className="sc-budget-inputs">
        {[t('Аренда'), t('Страховка'), t('Прочее')].map((label, index) => (
          <label key={label} className="sc-mini-field">
            <span>
              {label}, {sym}
            </span>
            <input
              className="sc-mini-input"
              inputMode="numeric"
              placeholder="0"
              value={expenses[index]}
              onChange={(event) => setExpenseAt(index, event.target.value)}
            />
          </label>
        ))}
      </div>
      <div className="sc-card-f sc-extra-foot">
        <button type="button" className="sc-link-btn" onClick={onSave}>
          {t('Сохранить страну для подбора вакансий')}
        </button>
      </div>
    </div>
  );
}

function CountrySourcesList({ result }: { readonly result: CalcResult }) {
  return (
    <div className="sc-sources-list">
      <span className="sc-lab">
        {t('Источники для страны «{country}»', { country: result.country.label })}
      </span>
      <ul>
        {result.sources.map((src) => (
          <li key={src.url}>
            <a href={src.url} target="_blank" rel="noopener noreferrer">
              {src.title}
            </a>{' '}
            ({t('{year}, проверено {date}', { year: String(src.dataYear), date: src.retrievedAt })})
          </li>
        ))}
      </ul>
    </div>
  );
}

function CountryCompareDetails({ calc }: { readonly calc: ReturnType<typeof useCalculator> }) {
  const { home, result, compareCountry, compareAmount, compareResult } = calc;
  return (
    <details className="sc-card sc-extra-details">
      <summary>{t('Сравнение и источники ставок')}</summary>
      <div className="sc-compare-body">
        <div className="sc-field">
          <span className="sc-lab" id="sc-cc2">
            {t('Вторая страна')}
          </span>
          <Segmented
            labelId="sc-cc2"
            items={calcCountries(home).map((c) => ({ id: c.code, label: c.label }))}
            value={compareCountry}
            onPick={calc.pickCompareCountry}
          />
        </div>
        <div className="sc-compare-row">
          <label className="sc-mini-field" htmlFor="sc-g2">
            <span>
              {t('Зарплата до налогов, {symbol}/мес', { symbol: compareResult.country.symbol })}
            </span>
            <input
              id="sc-g2"
              className="sc-mini-input"
              inputMode="numeric"
              value={group(compareAmount)}
              onChange={(event) => calc.setCompareAmount(digits(event.target.value))}
            />
          </label>
          <div className="sc-compare-stat">
            <span>{t('На руки в месяц')}</span>
            <b>{formatCalcMoney(compareResult.netMonthly, compareResult.country)}</b>
            <small>
              {t('Нагрузка: {rate}', { rate: formatCalcPercent(compareResult.taxRatePct, ' ') })}
            </small>
          </div>
        </div>
        {home === 'RU' ? null : <p className="sc-small">{compareResult.country.note}</p>}
        <CountrySourcesList result={result} />
      </div>
    </details>
  );
}

function BudgetAndCompareSection({
  calc,
  signedIn,
  onNavigate,
}: {
  readonly calc: ReturnType<typeof useCalculator>;
  readonly signedIn: boolean;
  readonly onNavigate: (path: string) => void;
}) {
  const saveAndContinue = () => {
    saveCountryFitScenario({
      countryCode: calc.result.country.code,
      grossAnnualIncome: calc.result.gross * 12,
      currency: calc.result.country.currency,
    });
    onNavigate(signedIn ? '/app' : siteHref('/signup?from=calc'));
  };
  return (
    <section className="sc-s" aria-labelledby="sc-budget-title">
      <div className="sc-wrap">
        <div className="sc-extras-grid">
          <PersonalBudgetCard calc={calc} onSave={saveAndContinue} />
          <CountryCompareDetails calc={calc} />
        </div>
      </div>
    </section>
  );
}

function Calculator({
  onNavigate,
  signedIn,
}: {
  readonly onNavigate: (path: string) => void;
  readonly signedIn: boolean;
}) {
  const calc = useCalculator();
  const { result, mode, country } = calc;
  return (
    <>
      <section className="sc-calc">
        <div className="sc-wrap">
          <div className="sc-box">
            <CalcForm calc={calc} />
            <Output
              result={result}
              mode={mode}
              onNavigate={onNavigate}
              onShare={calc.share}
              copied={calc.copied}
            />
          </div>
          <UnderLinks result={result} />
        </div>
      </section>
      {country === 'RU' ? (
        <section className="sc-s">
          <div className="sc-wrap">
            <div className="sc-months" id="months">
              <h2 className="sc-h3">{t('По месяцам')}</h2>
              <MonthsTable result={result} />
            </div>
          </div>
        </section>
      ) : null}
      <BudgetAndCompareSection calc={calc} signedIn={signedIn} onNavigate={onNavigate} />
    </>
  );
}

function Sh({
  title,
  text,
  one = false,
}: {
  readonly title: string;
  readonly text?: string;
  readonly one?: boolean;
}) {
  return (
    <div className={`sc-sh${one ? ' is-one' : ''}`}>
      <div>
        <h2>{title}</h2>
      </div>
      {text ? <p>{text}</p> : null}
    </div>
  );
}

/** Шкала ставок страны языка; у России своя, с разбором примера. */
function HomeScaleSection({ country }: { readonly country: CalcHomeCountry }) {
  const scale = calcHomeScale(country);
  return (
    <section className="sc-s">
      <div className="sc-wrap">
        <Sh title={scale.title} text={scale.lead} />
        <div className="sc-scale">
          {scale.bands.map((band, index) => (
            <div key={band.rate} className={index === scale.current ? 'me' : undefined}>
              <b>{band.rate}</b>
              <span>{band.range}</span>
            </div>
          ))}
        </div>
        <p className="sc-src">
          {t('Источник:')}{' '}
          <a href={scale.source.url} rel="noopener">
            {scale.source.title}
          </a>
          .
        </p>
      </div>
    </section>
  );
}

function ScaleSection() {
  return (
    <section className="sc-s">
      <div className="sc-wrap">
        <Sh
          title="Ставки НДФЛ 2026, таблица"
          text={`Прогрессивная ставка НДФЛ в 2026 году растёт с доходом за год. При 3 млн ₽ 13 % берут с первых ${(RU_HIGH_RATE_FROM / 1e6).toLocaleString('ru-RU')} млн ₽, а 15 % с оставшихся ${((3_000_000 - RU_HIGH_RATE_FROM) / 1e3).toLocaleString('ru-RU')} тыс. ₽.`}
        />
        <div className="sc-scale">
          {CALC_SCALE.map((band, index) => (
            <div key={band.rate} className={index === 0 ? 'me' : undefined}>
              <b>{band.rate}</b>
              <span>{band.range}</span>
            </div>
          ))}
        </div>
        <p className="sc-src">
          Источник:{' '}
          <a href="https://www.nalog.gov.ru/rn26/news/activities_fts/16653428/" rel="noopener">
            ФНС России, ставки НДФЛ по основной налоговой базе в 2026 году
          </a>
          .
        </p>
      </div>
    </section>
  );
}

function NextSection({ onNavigate }: { readonly onNavigate: (path: string) => void }) {
  return (
    <section className="sc-s">
      <div className="sc-wrap">
        <Sh title={t('Что дальше')} one />
        <div className="sc-hint">
          {calcNext().map((item) => (
            <SiteLink key={item.href} to={item.href} onNavigate={onNavigate}>
              <b>{item.title}</b>
              <span>{item.text}</span>
            </SiteLink>
          ))}
        </div>
      </div>
    </section>
  );
}

function FaqSection() {
  const home = calcHome();
  const faq = home === 'RU' ? CALC_FAQ : calcHomeFaq(home);
  return (
    <section className="sc-s">
      <div className="sc-wrap">
        <Sh title={t('Вопросы о расчёте зарплаты')} one />
        <div className="sc-faq">
          {[faq.slice(0, 3), faq.slice(3)].map((column) => (
            <div key={column[0].q}>
              {column.map((item) => (
                <details key={item.q} className="sc-q" open={item === faq[0]}>
                  <summary>{item.q}</summary>
                  <div className="sc-a">{item.a}</div>
                </details>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Lower({ onNavigate }: { readonly onNavigate: (path: string) => void }) {
  const home = calcHome();
  return (
    <>
      <section className="sc-s">
        <div className="sc-wrap">
          {home === 'RU' ? (
            <Sh
              title="Зарплата на руки в России"
              text="Налоговый резидент РФ, без вычетов, ставки 2026 года."
            />
          ) : (
            <Sh title={calcHomeHeading(home)} text={calcCountry(home)!.note} />
          )}
          <QuickTable country={home} />
        </div>
      </section>
      {home === 'RU' ? <ScaleSection /> : <HomeScaleSection country={home} />}
      <NextSection onNavigate={onNavigate} />
      <FaqSection />
    </>
  );
}

function heroLead(): string {
  if (calcHome() === 'RU') {
    return t(
      'Расчёт зарплаты на руки в {count, plural, one {# стране} other {# странах}}. НДФЛ России по месяцам и ещё {rest, plural, one {# страна} few {# страны} many {# стран} other {# страны}} по ставкам 2026 года. Выбираете страну для работы?',
      { count: calcCountryCount(), rest: calcCountryCount() - 1 },
    );
  }
  return t(
    'Расчёт зарплаты на руки в {count, plural, one {# стране} other {# странах}} по ставкам 2026 года.',
    { count: calcCountryCount() },
  );
}

function Hero({ onNavigate }: { readonly onNavigate: (path: string) => void }) {
  return (
    <section className="sc-hero">
      <div className="sc-wrap">
        <h1>{calcH1()}</h1>
        <p className="sc-lead">
          {heroLead()}
          {hasTranslation('/tools/relocation') ? (
            <>
              {calcHome() === 'RU' ? ' ' : ` ${t('Выбираете страну для работы?')} `}
              <SiteLink to={siteHref('/tools/relocation')} onNavigate={onNavigate}>
                {t('Оцените пути переезда')}
              </SiteLink>
              .
            </>
          ) : null}
        </p>
      </div>
    </section>
  );
}

export function SalaryCalculatorPage({ onNavigate, signedIn = false, isAdmin = false }: PageProps) {
  useEffect(() => {
    document.title = calcTitle();
  }, []);
  return (
    <div className="ps sc-page">
      <a className="ps-skip" href="#main">
        {t('К содержимому')}
      </a>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(calcStructuredData()).replace(/</gu, '\\u003c'),
        }}
      />
      <PublicHeader
        onNavigate={onNavigate}
        onLanding={false}
        signedIn={signedIn}
        isAdmin={isAdmin}
        current="tools"
      />
      <main id="main">
        <ToolCrumbs trail={[{ label: t('Калькулятор зарплаты на руки') }]} />
        <Hero onNavigate={onNavigate} />
        <Calculator onNavigate={onNavigate} signedIn={signedIn} />
        <Lower onNavigate={onNavigate} />
      </main>
      <PublicFooter onNavigate={onNavigate} onLanding={false} signedIn={signedIn} planBar />
    </div>
  );
}
