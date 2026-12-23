/**
 * B919: страна калькулятора по языку страницы. Русская страница — про Россию, как была;
 * на других языках таблица сумм, шкала ставок и вопросы — про страну этого языка.
 * Все суммы считает сам калькулятор: руками числа не вписаны.
 */
import { interfaceLocale, t } from '../../../shared/i18n/t';
import {
  calcCountry,
  calculateSalary,
  formatCalcMoney,
  formatCalcPercent,
  type CalcCountry,
} from '../../../shared/salaryCalculator';
import type { SiteLanguageCode } from '../../../shared/siteLanguages';
import { getPayrollTaxData } from '../../../shared/taxData';
import { calculateSalaryPayroll } from '../../../shared/taxCalculators';
import { pageSiteCode } from '../../../shared/publicSiteChrome';

/** Страны, для которых есть свои блоки под калькулятором на других языках. */
export type CalcHomeCountry = 'US' | 'DE' | 'ES' | 'BR' | 'FR';

const HOME_BY_LANGUAGE: Readonly<Record<SiteLanguageCode, 'RU' | CalcHomeCountry>> = {
  ru: 'RU',
  en: 'US',
  de: 'DE',
  es: 'ES',
  'pt-br': 'BR',
  fr: 'FR',
};

export function calcHome(code: SiteLanguageCode = pageSiteCode()): 'RU' | CalcHomeCountry {
  return HOME_BY_LANGUAGE[code];
}

/** С чем сравниваем по умолчанию: другая страна, чем открытая. */
export const compareCountryFor = (home: CalcCountry): CalcCountry => (home === 'DE' ? 'US' : 'DE');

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
}

/** Ставки и пороги налога: годовые, а в Бразилии — из месячной таблицы. */
const SCALES: Readonly<Record<CalcHomeCountry, Scale>> = {
  US: {
    rates: [[10], [12], [22], [24], [32], [35], [37]],
    edges: [12_400, 50_400, 105_700, 201_775, 256_225, 640_600],
  },
  DE: { rates: [[0], [14, 24], [24, 42], [42], [45]], edges: [12_348, 17_799, 69_878, 277_825] },
  ES: {
    rates: [[19], [24], [30], [37], [45], [47]],
    edges: [12_450, 20_200, 35_200, 60_000, 300_000],
  },
  BR: {
    rates: [[0], [7.5], [15], [22.5], [27.5]],
    edges: [2_428.8, 2_826.65, 3_751.05, 4_664.68],
  },
  FR: { rates: [[0], [11], [30], [41], [45]], edges: [11_600, 29_579, 84_577, 181_917] },
};

/** Ступень, в которую попадает расчёт по умолчанию: её подсвечиваем в шкале. */
function currentBand(country: CalcHomeCountry): number {
  const gross = calcCountry(country)!.defaultGross * 12;
  const { taxableIncome } = calculateSalaryPayroll(country, gross).incomeTax;
  const income = country === 'BR' ? taxableIncome / 12 : taxableIncome;
  return SCALES[country].edges.filter((edge) => income > edge).length;
}

/** Порог из закона с копейками показываем с копейками, круглый — без них. */
function exactMoney(value: number, country: CalcHomeCountry): string {
  const info = calcCountry(country)!;
  if (Number.isInteger(value)) return formatCalcMoney(value, info);
  return new Intl.NumberFormat(interfaceLocale(), {
    style: 'currency',
    currency: info.currency,
  }).format(value);
}

function rateLabel(rates: readonly number[]): string {
  const [first = 0, last] = rates;
  return last === undefined ? formatCalcPercent(first) : `${first}–${formatCalcPercent(last)}`;
}

function bandsFor(country: CalcHomeCountry): readonly CalcBand[] {
  const { rates, edges } = SCALES[country];
  const money = (value: number) => exactMoney(value, country);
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

const SCALE_TEXTS: Readonly<Record<CalcHomeCountry, () => { title: string; lead: string }>> = {
  US: () => ({
    title: t('Ставки федерального налога на доходы в США 2026'),
    lead: t('Для одинокого налогоплательщика, после стандартного вычета. Налог штата не учтён.'),
  }),
  DE: () => ({
    title: t('Ставки налога на доходы в Германии 2026'),
    lead: t(
      'Ставка применяется к годовому налогооблагаемому доходу после вычетов, а не к зарплате до налогов.',
    ),
  }),
  ES: () => ({
    title: t('Ставки налога на доходы в Испании 2026'),
    lead: t(
      'Государственная часть вместе с условной региональной: у каждого сообщества свои ставки. Применяются к годовому доходу после вычетов.',
    ),
  }),
  BR: () => ({
    title: t('Ставки налога на доходы в Бразилии 2026'),
    lead: t(
      'Месячная таблица IRRF. Применяется к зарплате после взноса INSS или упрощённого вычета.',
    ),
  }),
  FR: () => ({
    title: t('Ставки налога на доходы во Франции 2026'),
    lead: t(
      'Ставки для доходов 2025 года, по ним платят налог в 2026 году. Применяются после вычета 10 % расходов.',
    ),
  }),
};

export function calcHomeScale(country: CalcHomeCountry): CalcScale {
  const { source } = getPayrollTaxData(country).incomeTax;
  return {
    ...SCALE_TEXTS[country](),
    bands: bandsFor(country),
    current: currentBand(country),
    source,
  };
}

const HEADINGS: Readonly<Record<CalcHomeCountry, () => string>> = {
  US: () => t('США: сколько остаётся на руки'),
  DE: () => t('Германия: сколько остаётся на руки'),
  ES: () => t('Испания: сколько остаётся на руки'),
  BR: () => t('Бразилия: сколько остаётся на руки'),
  FR: () => t('Франция: сколько остаётся на руки'),
};

export const calcHomeHeading = (country: CalcHomeCountry): string => HEADINGS[country]();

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

type MoneyText = (value: number) => string;

const lessThanTaxQuestion = (question: string, answer: string): Question => ({
  q: question,
  a: answer,
});

const COUNTRY_QUESTIONS: Readonly<
  Record<CalcHomeCountry, (money: MoneyText) => readonly Question[]>
> = {
  US: (money) => [
    lessThanTaxQuestion(
      t('Почему на руки меньше, чем «минус налог»?'),
      t(
        'Кроме федерального налога удерживаются Social Security — 6,2 % с дохода до {cap} в год — и Medicare 1,45 %. Налог штата не учтён.',
        { cap: money(184_500) },
      ),
    ),
    {
      q: t('Учитываются ли вычеты?'),
      a: t(
        'Только стандартный вычет {amount} для одинокого налогоплательщика. Другие вычеты и налоговые кредиты не считаются.',
        { amount: money(16_100) },
      ),
    },
    {
      q: t('С какой суммы ставка 22 %?'),
      a: t('С {amount} дохода после вычета в год.', { amount: money(50_400) }),
    },
  ],
  DE: (money) => [
    lessThanTaxQuestion(
      t('Почему в Германии на руки меньше, чем «минус налог»?'),
      t(
        'Из зарплаты удерживаются ещё пенсионный взнос, медстраховка, страхование по безработице и уходу. Калькулятор считает их по ставкам 2026 года для I налогового класса.',
      ),
    ),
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
  ],
  ES: (money) => [
    lessThanTaxQuestion(
      t('Почему на руки меньше, чем «минус налог»?'),
      t(
        'Кроме IRPF из зарплаты удерживают взносы в социальное страхование: 6,5 % при постоянном договоре с суммы до {cap} в месяц, сверх неё — небольшой взнос солидарности.',
        { cap: money(5_101.2) },
      ),
    ),
    {
      q: t('Учитываются ли вычеты?'),
      a: t(
        'Расходы {expenses} в год, личный минимум {minimum} и вычеты для небольших зарплат. Семейные и региональные вычеты не считаются.',
        { expenses: money(2_000), minimum: money(5_550) },
      ),
    },
    {
      q: t('С какой суммы ставка 37 %?'),
      a: t('С {amount} налогооблагаемого дохода в год.', { amount: money(35_200) }),
    },
  ],
  BR: (money) => [
    lessThanTaxQuestion(
      t('Почему на руки меньше, чем «минус налог»?'),
      t(
        'Кроме IRRF удерживают взнос INSS по ступеням от 7,5 % до 14 %, но не больше чем с {cap} в месяц.',
        { cap: money(8_475.55) },
      ),
    ),
    {
      q: t('Учитываются ли вычеты?'),
      a: t(
        'Берётся взнос INSS или упрощённый вычет {amount} в месяц — что выгоднее. Иждивенцы и тринадцатая зарплата не учитываются.',
        { amount: money(607.2) },
      ),
    },
    {
      q: t('С какой зарплаты начинается налог?'),
      a: t('До {amount} в месяц налог не удерживают: его отменяет скидка по закону 15.270/2025.', {
        amount: money(5_000),
      }),
    },
  ],
  FR: (money) => [
    lessThanTaxQuestion(
      t('Почему на руки меньше, чем «минус налог»?'),
      t(
        'Кроме налога из зарплаты удерживают пенсионные взносы, CSG и CRDS — в сумме около пятой части зарплаты.',
      ),
    ),
    {
      q: t('Учитываются ли вычеты?'),
      a: t('Вычет 10 % расходов и décote для одного человека. Семья и другие вычеты не считаются.'),
    },
    {
      q: t('С какой суммы ставка 30 %?'),
      a: t('С {amount} налогооблагаемого дохода в год.', { amount: money(29_579) }),
    },
  ],
};

function countryQuestions(country: CalcHomeCountry): readonly Question[] {
  return COUNTRY_QUESTIONS[country]((value) => exactMoney(value, country));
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
