import React, { useState } from 'react';
import { CheckCircle, Clock, XCircle } from '@phosphor-icons/react';
import {
  RELOCATION_MAX_COUNTRIES,
  type RelocationAnswers,
  type RelocationCard,
  type RelocationMoney,
  type RequirementMark,
} from '../../../shared/countryFit/relocationEstimate';
import type { TaxDataSource } from '../../../shared/taxData/types';
import { t } from '../../../shared/i18n/t';
import {
  citizenshipLabel,
  destinationCountries,
  formatDate,
  formatMoney,
  relocationLocale,
} from './relocationLanguage';
import { FAMILY_LABELS, PROFESSION_LABELS, countryName } from './RelocationWizard';
import { hasTranslation, siteHref } from './siteHref';

function sourceHost(source: TaxDataSource): string {
  try {
    return new URL(source.url).hostname.replace(/^www\./u, '');
  } catch {
    return source.title;
  }
}

const MARK_ICON: Readonly<Record<RequirementMark, () => React.ReactNode>> = {
  ok: () => <CheckCircle size={16} weight="bold" aria-label={t('Выполнено')} />,
  check: () => <Clock size={16} weight="bold" aria-label={t('Нужно проверить')} />,
  barrier: () => <XCircle size={16} weight="bold" aria-label={t('Препятствие')} />,
};

/** Пока курса нет (и в статичной разметке), говорим только то, что верно и без него. */
function OtherCurrency({
  entered,
  needed,
  pending = false,
}: {
  readonly entered: string;
  readonly needed: string;
  readonly pending?: boolean;
}) {
  return (
    <div className="rl-money">
      <span>
        {pending
          ? t('Зарплата здесь считается в {needed}.', { needed })
          : t(
              'Сумма указана в {entered}, зарплата здесь в {needed}: курс без источника не берём.',
              {
                entered,
                needed,
              },
            )}
        {hasTranslation('/tools/salary-calculator') ? (
          <>
            {' '}
            <a href={siteHref('/tools/salary-calculator')}>
              {t('Посчитать в {needed}', { needed })}
            </a>
          </>
        ) : null}
      </span>
    </div>
  );
}

function MoneyRow({
  money,
  answers,
}: {
  readonly money: RelocationMoney;
  readonly answers: RelocationAnswers;
}) {
  if (money.kind === 'no_income_tax') {
    return (
      <div className="rl-money">
        <span>{t('Налога на доход нет: на руки')}</span>
        <b>{t('= до налогов')}</b>
      </div>
    );
  }
  if (money.kind === 'other_currency') {
    return (
      <OtherCurrency
        entered={answers.netCurrency}
        needed={money.currency}
        pending={money.pending}
      />
    );
  }
  return (
    <div className="rl-money">
      <span>
        {t('Чтобы {net} на руки, нужно до налогов в месяц (ставки {year})', {
          net: formatMoney(answers.netMonthly, answers.netCurrency),
          year: String(money.taxYear),
        })}
        {money.rateDate ? ` · ${t('Курс на {date}.', { date: formatDate(money.rateDate) })}` : null}
      </span>
      <b>≈ {formatMoney(money.grossMonthly, money.currency)}</b>
    </div>
  );
}

/** Источники с одной датой проверки стоят вместе: у суммы года своя дата. */
function Sources({ sources }: { readonly sources: readonly TaxDataSource[] }) {
  if (sources.length === 0) return null;
  const dates = [...new Set(sources.map(({ retrievedAt }) => retrievedAt))];
  return (
    <p className="rl-src">
      {t('Источник:')}{' '}
      {dates.map((date, group) => (
        <React.Fragment key={date}>
          {group > 0 && '; '}
          {sources
            .filter(({ retrievedAt }) => retrievedAt === date)
            .map((source, index) => (
              <React.Fragment key={source.url}>
                {index > 0 && ', '}
                <a href={source.url} target="_blank" rel="noopener noreferrer" title={source.title}>
                  {sourceHost(source)}
                </a>
              </React.Fragment>
            ))}
          {t(', проверено {date}', { date: formatDate(date) })}
        </React.Fragment>
      ))}
    </p>
  );
}

function ResultCard({
  card,
  rank,
  answers,
}: {
  readonly card: RelocationCard;
  readonly rank: number;
  readonly answers: RelocationAnswers;
}) {
  const top = rank === 0 && card.kind === 'path';
  return (
    <article className={top ? 'rl-card is-top' : 'rl-card'}>
      <div className="rl-rt">
        <span className="rl-rk">
          {rank + 1}
          {top ? t(' · лучше всего подходит') : ''}
        </span>
        <h3>{card.countryName}</h3>
        <span className="rl-way">
          {card.kind === 'path' ? card.pathLabel : t('Проверенного пути нет')}
        </span>
        {card.scenarioLabel && <span className="rl-scn">{card.scenarioLabel}</span>}
      </div>
      {card.kind === 'path' ? (
        <ul>
          {card.requirements.map((line) => (
            <li key={line.text} className={`is-${line.mark}`}>
              {MARK_ICON[line.mark]()}
              <span>{line.text}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rl-none">{card.reason}</p>
      )}
      <Sources sources={card.sources} />
      <MoneyRow money={card.money} answers={answers} />
    </article>
  );
}

export function answersSummary(answers: RelocationAnswers): string {
  const experience =
    answers.experienceYears >= 10
      ? t('10+ лет опыта')
      : t(
          '{years, plural, one {# лет опыта} few {# лет опыта} many {# лет опыта} other {# лет опыта}}',
          {
            years: answers.experienceYears,
          },
        );
  const family = FAMILY_LABELS[answers.family];
  return [
    citizenshipLabel(answers.citizenship),
    `${PROFESSION_LABELS[answers.profession]}, ${experience}, ${answers.hasDegree ? t('с дипломом') : t('без диплома')}`,
    answers.english === 'none'
      ? t('без английского')
      : t('английский {level}', { level: answers.english }),
    // В других языках строчная буква ломает существительные (немецкий).
    relocationLocale().lowercaseInSummary ? family.toLowerCase() : family,
    t('хочу {amount} на руки', {
      amount: formatMoney(answers.netMonthly, answers.netCurrency),
    }),
    answers.countries.map(countryName).join(', '),
  ].join(' · ');
}

function CopyLinkButton({ href }: { readonly href: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(new URL(href, window.location.origin).toString());
      setState('done');
    } catch {
      setState('failed');
    }
    window.setTimeout(() => setState('idle'), 2_500);
  };
  return (
    <button type="button" className="ps-btn is-lg rl-copy" onClick={() => void copy()}>
      {state === 'done'
        ? t('Ссылка скопирована')
        : state === 'failed'
          ? t('Скопируйте адрес страницы')
          : t('Скопировать ссылку')}
    </button>
  );
}

function SaveEstimate({ shareHref }: { readonly shareHref: string }) {
  return (
    <>
      <div className="rl-notcount">
        <p>
          <b>{t('Что ещё не учтено.')}</b>{' '}
          {t(
            'признание диплома, документы для партнёра, вакансии в стране под вашу профессию и сколько стоит жизнь. Это следующий шаг — ваши 6 ответов перенесутся в полную анкету.',
          )}
        </p>
        <div className="rl-save">
          <a className="ps-btn is-primary is-lg" href={siteHref('/signup?from=relocation')}>
            {t('Загрузить резюме')}
          </a>
          <CopyLinkButton href={shareHref} />
        </div>
      </div>
      <p className="rl-pro">
        {t('Полная оценка переезда с документами и ограничениями профиля доступна в Pro.')}{' '}
        <a href={siteHref('/signup?plan=pro&from=relocation')}>{t('Полная оценка в Pro')}</a>
      </p>
    </>
  );
}

function CountryPicker({
  countries,
  citizenship,
  onChange,
}: {
  readonly countries: readonly string[];
  readonly citizenship: string;
  readonly onChange: (countries: readonly string[]) => void;
}) {
  const full = countries.length >= RELOCATION_MAX_COUNTRIES;
  return (
    <div className="rl-cpick" role="group" aria-label={t('Страны для сравнения')}>
      <span className="rl-small">{t('Сравнить страны:')}</span>
      {countries.map((code) => (
        <button
          key={code}
          type="button"
          className="ps-chip is-blue rl-cchip"
          aria-label={t('Убрать {country}', { country: countryName(code) })}
          disabled={countries.length === 1}
          onClick={() => onChange(countries.filter((item) => item !== code))}
        >
          {countryName(code)} ×
        </button>
      ))}
      {full ? (
        <span className="rl-small">{t('Можно сравнить до трёх стран')}</span>
      ) : (
        <select
          className="rl-cadd"
          aria-label={t('Добавить страну')}
          value=""
          onChange={(event) => event.target.value && onChange([...countries, event.target.value])}
        >
          <option value="">{t('+ Добавить страну')}</option>
          {destinationCountries(citizenship)
            .filter((code) => !countries.includes(code))
            .map((code) => (
              <option key={code} value={code}>
                {countryName(code)}
              </option>
            ))}
        </select>
      )}
    </div>
  );
}

const PATHS_HEADING: Readonly<Record<number, () => string>> = {
  1: () => t('Путь, который вам открыт'),
  2: () => t('Два пути, которые вам открыты'),
  3: () => t('Три пути, которые вам открыты'),
};

interface RelocationResultsProps {
  readonly answers: RelocationAnswers;
  readonly cards: readonly RelocationCard[];
  readonly isExample: boolean;
  readonly shareHref: string;
  readonly onCountriesChange: (countries: readonly string[]) => void;
}

export function RelocationResults({
  answers,
  cards,
  isExample,
  shareHref,
  onCountriesChange,
}: RelocationResultsProps) {
  const count = cards.length;
  return (
    <section className="rl-s" id="result" aria-labelledby="rl-result-h">
      <div className="ps-wrap">
        <div className="rl-res-h">
          <div>
            <span className="ps-label">
              {isExample ? t('Пример результата') : t('Ваш результат')}
            </span>
            <h2 id="rl-result-h">{(PATHS_HEADING[count] ?? PATHS_HEADING[3]!)()}</h2>
          </div>
          <span className="ps-chip is-warn">
            <Clock size={14} weight="bold" aria-hidden="true" />
            {t('Предварительная оценка по 6 ответам')}
          </span>
        </div>
        <CountryPicker
          countries={answers.countries}
          citizenship={answers.citizenship}
          onChange={onCountriesChange}
        />
        <p className="rl-sum">{t('Ответы: {summary}.', { summary: answersSummary(answers) })}</p>
        <div className="rl-rc">
          {cards.map((card, index) => (
            <ResultCard key={card.countryCode} card={card} rank={index} answers={answers} />
          ))}
        </div>
        <SaveEstimate shareHref={shareHref} />
      </div>
    </section>
  );
}
