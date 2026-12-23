/**
 * B919: база и вычеты из налога для США, Испании, Бразилии и Франции. Сценарий
 * один на всех: наёмный работник без детей, 12 выплат в год.
 */
import { FR_CSG_ABATEMENT_LIMIT } from '../taxData/westernTaxData';

export type WesternCountryCode = 'US' | 'ES' | 'BR' | 'FR';

export function isWesternCountry(countryCode: string): countryCode is WesternCountryCode {
  return ['US', 'ES', 'BR', 'FR'].includes(countryCode);
}

const clamp = (value: number, low: number, high: number): number =>
  Math.min(Math.max(value, low), high);
const roundToCents = (amount: number): number => Number(amount.toFixed(2));

const US_STANDARD_DEDUCTION = 16_100;

/** Ст. 20 Ley 35/2006: вычет при небольшом чистом трудовом доходе. */
function spanishLowIncomeReduction(netWorkIncome: number): number {
  if (netWorkIncome <= 14_852) return 7_302;
  if (netWorkIncome <= 17_673.52) return 7_302 - 1.75 * (netWorkIncome - 14_852);
  if (netWorkIncome < 19_747.5) return 2_364.34 - 1.14 * (netWorkIncome - 17_673.52);
  return 0;
}

/** Disposición adicional 61.ª: вычет из налога при зарплате около минимальной. */
function spanishLowPayCredit(gross: number): number {
  if (gross <= 17_094) return 590.89;
  if (gross < 20_048.45) return 590.89 - 0.2 * (gross - 17_094);
  return 0;
}

const BR_SIMPLIFIED_DISCOUNT = 607.2;
const BR_IRRF_TABLE = [
  { upTo: 2_428.8, rate: 0, deduction: 0 },
  { upTo: 2_826.65, rate: 0.075, deduction: 182.16 },
  { upTo: 3_751.05, rate: 0.15, deduction: 394.16 },
  { upTo: 4_664.68, rate: 0.225, deduction: 675.49 },
  { upTo: Number.POSITIVE_INFINITY, rate: 0.275, deduction: 908.73 },
] as const;

/** Месячный налог по таблице Receita Federal с базы после вычетов. */
export function brazilTableTax(monthlyBase: number): number {
  const row = BR_IRRF_TABLE.find(({ upTo }) => monthlyBase <= upTo) ?? BR_IRRF_TABLE[4];
  return roundToCents(Math.max(0, monthlyBase * row.rate - row.deduction));
}

/** Lei 15.270/2025: уменьшение налога по месячному доходу до вычетов. */
function brazilReduction(monthlyGross: number): number {
  if (monthlyGross <= 5_000) return 312.89;
  if (monthlyGross <= 7_350) return 978.62 - 0.133145 * monthlyGross;
  return 0;
}

const brazilMonthlyBase = (monthlyGross: number, monthlyInss: number): number =>
  Math.max(0, monthlyGross - Math.max(monthlyInss, BR_SIMPLIFIED_DISCOUNT));

/** Удержанный за месяц IRRF: таблица минус уменьшение, не ниже нуля. */
export function brazilMonthlyIrrf(monthlyGross: number, monthlyInss: number): number {
  const tableTax = brazilTableTax(brazilMonthlyBase(monthlyGross, monthlyInss));
  return roundToCents(Math.max(0, tableTax - brazilReduction(monthlyGross)));
}

/** CSG 2,4 % и CRDS 0,5 % не уменьшают налогооблагаемый доход. */
function frenchNonDeductible(gross: number): number {
  const reduced = Math.min(gross, FR_CSG_ABATEMENT_LIMIT) * 0.9825;
  return (reduced + Math.max(0, gross - FR_CSG_ABATEMENT_LIMIT)) * (0.024 + 0.005);
}

function frenchTaxBase(gross: number, contributions: number): number {
  const netTaxable = Math.max(0, gross - contributions + frenchNonDeductible(gross));
  const professional = Math.min(netTaxable, clamp(netTaxable * 0.1, 509, 14_555));
  return netTaxable - professional;
}

/** Décote одинокого налогоплательщика и порог, ниже которого налог не берут. */
export function frenchTaxAfterDecote(grossTax: number): number {
  const decote = grossTax <= 1_982 ? Math.max(0, 897 - 0.4525 * grossTax) : 0;
  const tax = Math.max(0, grossTax - decote);
  return tax < 61 ? 0 : roundToCents(tax);
}

export function westernTaxBase(
  countryCode: WesternCountryCode,
  gross: number,
  contributionsTotal: number,
): number {
  switch (countryCode) {
    case 'US':
      return roundToCents(Math.max(0, gross - US_STANDARD_DEDUCTION));
    case 'ES': {
      const netWorkIncome = Math.max(0, gross - contributionsTotal);
      const afterExpenses = Math.max(0, netWorkIncome - 2_000);
      return roundToCents(Math.max(0, afterExpenses - spanishLowIncomeReduction(netWorkIncome)));
    }
    case 'BR':
      return roundToCents(brazilMonthlyBase(gross / 12, contributionsTotal / 12) * 12);
    case 'FR':
      return roundToCents(frenchTaxBase(gross, contributionsTotal));
  }
}

/** Налог после вычетов, которые берутся из самой суммы налога или зависят от зарплаты. */
export function westernTaxDue(countryCode: WesternCountryCode, gross: number, tax: number): number {
  if (countryCode === 'ES') return roundToCents(Math.max(0, tax - spanishLowPayCredit(gross)));
  if (countryCode === 'BR')
    return roundToCents(Math.max(0, tax / 12 - brazilReduction(gross / 12)) * 12);
  if (countryCode === 'FR') return frenchTaxAfterDecote(tax);
  return tax;
}

const SCENARIOS: Readonly<Record<WesternCountryCode, readonly [string, readonly string[]]>> = {
  US: [
    'Только федеральный налог и FICA, налог штата не учтён; одинокий работник, стандартный вычет',
    [
      'Используется статус одинокого налогоплательщика и стандартный вычет 16 100 $; налог штата не учтён.',
    ],
  ],
  ES: [
    'Без детей, постоянный договор; региональная часть налога по одной условной шкале',
    [
      'У каждого автономного сообщества своя шкала IRPF. Для региональной части взяты ставки статьи 65, в вашем сообществе налог будет другим.',
    ],
  ],
  BR: [
    'Работник по CLT без иждивенцев, без тринадцатой зарплаты',
    ['Расчёт месячный: INSS и IRRF удерживаются с каждой из 12 зарплат; тринадцатая не учтена.'],
  ],
  FR: [
    'Без статуса cadre, один налоговый пай, ставки налога 2026 года за доходы 2025 года',
    [
      'Взнос на дополнительную медстраховку (mutuelle) не учтён: он зависит от работодателя.',
      'Налог на высокие доходы (CEHR), который берут при доходе от 250 000 € в год, не учтён.',
    ],
  ],
};

export const westernAssumptionSummary = (countryCode: WesternCountryCode): string =>
  SCENARIOS[countryCode][0];

export const westernAssumptions = (countryCode: WesternCountryCode): string[] => [
  'Расчёт относится к налоговому году 2026 и использует годовую зарплату, равномерно выплачиваемую 12 месяцев.',
  ...SCENARIOS[countryCode][1],
];
