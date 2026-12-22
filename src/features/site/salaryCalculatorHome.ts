/**
 * B919: страна калькулятора по языку страницы. Русская страница — про Россию, как была;
 * на других языках таблица сумм, шкала ставок и вопросы — про страну этого языка.
 * Все суммы считает сам калькулятор: руками числа не вписаны.
 */
import { t } from '../../../shared/i18n/t';
import {
  calcCountry,
  calculateSalary,
  formatCalcMoney,
  formatCalcPercent,
  type CalcCountry,
} from '../../../shared/salaryCalculator';
import type { SiteLanguageCode } from '../../../shared/siteLanguages';
import { getCountryTaxData } from '../../../shared/taxData';
import { calculateAnnualPayroll } from '../../../shared/taxCalculators';
import { pageSiteCode } from '../../../shared/publicSiteChrome';

/** Страны, для которых есть свои блоки под калькулятором на других языках. */
export type CalcHomeCountry = 'DE' | 'GB';

/**
 * Английская страница пока считает по Великобритании. У остальных языков без своей страницы
 * (кабинет на этом языке открывает русский адрес) — Германия.
 */
export function calcHome(code: SiteLanguageCode = pageSiteCode()): 'RU' | CalcHomeCountry {
  if (code === 'ru') return 'RU';
  return code === 'en' ? 'GB' : 'DE';
}

/** С чем сравниваем по умолчанию: другая страна, чем открытая. */
export const compareCountryFor = (home: CalcCountry): CalcCountry => (home === 'DE' ? 'GB' : 'DE');

export const CALC_HOME_AMOUNTS: readonly number[] = [2000, 3000, 4000, 5000, 6000, 8000, 10000];

export interface CalcBand {
  readonly rate: string;
  readonly range: string;
}

export interface CalcScale {
  readonly title: string;
  readonly lead: string;
  readonly bands: readonly CalcBand[];
  /** Номер ступени расчёта по умолчанию. */
  readonly current: number;
  readonly source: { readonly title: string; readonly url: string };
}

interface Scale {
  readonly rates: readonly (readonly number[])[];
  readonly edges: readonly number[];
  /** С чем сравнивают пороги: с налогооблагаемым доходом или с зарплатой до налогов. */
  readonly of: 'taxable' | 'gross';
}

/** Пороги годового дохода: § 32a EStG 2026 и GOV.UK 2026–27. */
const SCALES: Readonly<Record<CalcHomeCountry, Scale>> = {
  DE: {
    rates: [[0], [14, 24], [24, 42], [42], [45]],
    edges: [12_348, 17_799, 69_878, 277_825],
    of: 'taxable',
  },
  GB: { rates: [[0], [20], [40], [45]], edges: [12_570, 50_270, 125_140], of: 'gross' },
};

/** Ступень, в которую попадает расчёт по умолчанию: её подсвечиваем в шкале. */
function currentBand(country: CalcHomeCountry): number {
  const { edges, of } = SCALES[country];
  const gross = calcCountry(country)!.defaultGross * 12;
  const income =
    of === 'gross' ? gross : calculateAnnualPayroll(country, gross).incomeTax.taxableIncome;
  return edges.filter((edge) => income > edge).length;
}

function rateLabel(rates: readonly number[]): string {
  const [first = 0, last] = rates;
  return last === undefined ? formatCalcPercent(first) : `${first}–${formatCalcPercent(last)}`;
}

function bandsFor(country: CalcHomeCountry): readonly CalcBand[] {
  const { rates, edges } = SCALES[country];
  const money = (value: number) => formatCalcMoney(value, calcCountry(country)!);
  return rates.map((band, index) => ({
    rate: rateLabel(band),
    range:
      index === 0
        ? t('до {amount}', { amount: money(edges[0]!) })
        : index === rates.length - 1
          ? t('свыше {amount}', { amount: money(edges[index - 1]!) })
          : `${money(edges[index - 1]!)} – ${money(edges[index]!)}`,
  }));
}

export function calcHomeScale(country: CalcHomeCountry): CalcScale {
  const { source } = getCountryTaxData(country).incomeTax;
  const bands = bandsFor(country);
  return country === 'DE'
    ? {
        title: t('Ставки налога на доходы в Германии 2026'),
        lead: t(
          'Ставка применяется к годовому налогооблагаемому доходу после вычетов, а не к зарплате до налогов.',
        ),
        bands,
        current: currentBand(country),
        source,
      }
    : {
        title: t('Ставки налога на доходы в Великобритании 2026–27'),
        lead: t(
          'Пороги для Англии, Уэльса и Северной Ирландии. С дохода выше £100 000 необлагаемый минимум уменьшается.',
        ),
        bands,
        current: currentBand(country),
        source,
      };
}

export const calcHomeHeading = (country: CalcHomeCountry): string =>
  country === 'DE'
    ? t('Германия: сколько остаётся на руки')
    : t('Великобритания: сколько остаётся на руки');

interface Question {
  readonly q: string;
  readonly a: string;
}

function exampleQuestion(country: CalcHomeCountry): Question {
  const gross = 3000;
  const result = calculateSalary(country, gross, 'gross');
  const money = (value: number) => formatCalcMoney(value, result.country);
  return {
    q: t('Сколько будет на руки со {amount}?', { amount: money(gross) }),
    a: t('{net} в месяц на руки, налоги и взносы — {tax}.', {
      net: money(result.netMonthly),
      tax: money(gross - result.netMonthly),
    }),
  };
}

function countryQuestions(country: CalcHomeCountry): readonly Question[] {
  const money = (value: number) => formatCalcMoney(value, calcCountry(country)!);
  if (country === 'DE') {
    return [
      {
        q: t('Почему в Германии на руки меньше, чем «минус налог»?'),
        a: t(
          'Из зарплаты удерживаются ещё пенсионный взнос, медстраховка, страхование по безработице и уходу. Калькулятор считает их по ставкам 2026 года для I налогового класса.',
        ),
      },
      {
        q: t('Учитываются ли вычеты?'),
        a: t(
          'Только стандартные суммы I налогового класса. Личные вычеты не считаются: с ними на руки может быть больше.',
        ),
      },
      {
        q: t('С какой суммы ставка 42 %?'),
        a: t('С {amount} налогооблагаемого дохода в год. Он меньше зарплаты до налогов.', {
          amount: money(69_878),
        }),
      },
    ];
  }
  return [
    {
      q: t('Почему на руки меньше, чем «минус налог»?'),
      a: t(
        'Кроме налога на доходы удерживается National Insurance: 8 % с дохода от £12 570 до £50 270 в год и 2 % сверх этого.',
      ),
    },
    {
      q: t('Учитываются ли вычеты?'),
      a: t(
        'Только необлагаемый минимум £12 570; с дохода выше £100 000 он уменьшается. Личные льготы не считаются.',
      ),
    },
    {
      q: t('С какой суммы ставка 40 %?'),
      a: t('С {amount} дохода в год.', { amount: money(50_270) }),
    },
  ];
}

export function calcHomeFaq(country: CalcHomeCountry): readonly Question[] {
  return [
    {
      q: t('Как рассчитать зарплату на руки после вычета налогов?'),
      a: t(
        'Выберите страну, укажите сумму до налогов или нужную на руки. Калькулятор покажет налоги и взносы по ставкам 2026 года и зарплату на руки в месяц.',
      ),
    },
    exampleQuestion(country),
    ...countryQuestions(country),
    {
      q: t('Откуда берутся расходы на жильё и жизнь?'),
      a: t(
        'Суммы аренды, страховки и прочих расходов вы задаёте сами. Расчёт подходит для зарплаты по найму, не для самозанятых.',
      ),
    },
  ];
}
