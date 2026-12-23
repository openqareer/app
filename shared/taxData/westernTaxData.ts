/**
 * B919: США, Испания, Бразилия и Франция, ставки 2026 года. Только официальные
 * источники; особенности расчёта — в `taxCalculators/westernPayroll.ts`.
 */
import { t } from '../i18n/t';
import { numbeoTerms } from './costOfLiving';
import type { CountryTaxData, TaxDataSource } from './types';

/** Цифры и ссылки сверены с официальными страницами. */
const retrievedAt = '2026-12-23';

const source = (title: () => string, url: string): TaxDataSource => ({
  get title() {
    return title();
  },
  url,
  dataYear: 2026,
  retrievedAt,
});

const noCostOfLiving = {
  monthlyRent: null,
  monthlyPrivateHealthInsurance: null,
  unavailableReason:
    'Нет проверенного открытого набора ежемесячной аренды. Коммерческие данные Numbeo не включены без лицензии.',
  licensingSource: numbeoTerms,
};

const usRates = source(
  () => t('IRS, Publication 505: ставки и стандартный вычет 2026 года'),
  'https://www.irs.gov/publications/p505',
);
const usFica = source(
  () => t('IRS, Tax Topic 751: взносы Social Security и Medicare'),
  'https://www.irs.gov/taxtopics/tc751',
);
const usExtraMedicare = source(
  () => t('IRS, Tax Topic 560: дополнительный взнос Medicare'),
  'https://www.irs.gov/taxtopics/tc560',
);

const esLaw = source(
  () => t('BOE, Ley 35/2006: налог на доходы физических лиц (IRPF)'),
  'https://www.boe.es/buscar/act.php?id=BOE-A-2006-20764',
);
const esContributions = source(
  () => t('BOE, Orden PJC/297/2026: взносы в социальное страхование 2026 года'),
  'https://www.boe.es/buscar/act.php?id=BOE-A-2026-7296',
);

const esLowPay = source(
  () => t('BOE, Real Decreto-ley 5/2026: вычет при низкой зарплате в 2026 году'),
  'https://www.boe.es/buscar/act.php?id=BOE-A-2026-3810',
);

const brReductionLaw = source(
  () => t('Planalto, Lei 15.270/2025: уменьшение налога на доходы'),
  'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15270.htm',
);
const brIrrf = source(
  () => t('Receita Federal: таблицы налога на доходы 2026 года'),
  'https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026',
);
const brInss = source(
  () => t('INSS: таблица взносов работника 2026 года'),
  'https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal',
);

const frRates = source(
  () => t('Service-public.fr: шкала налога на доходы 2026 года за 2025 год'),
  'https://www.service-public.gouv.fr/particuliers/vosdroits/F1419',
);
const frContributions = source(
  () => t('Service-public.fr: взносы из зарплаты в частном секторе'),
  'https://www.service-public.gouv.fr/particuliers/vosdroits/F2302',
);

const frDecote = source(
  () => t('Service-public.fr: décote и порог взимания налога'),
  'https://www.service-public.gouv.fr/particuliers/vosdroits/F34328',
);
const frExpenses = source(
  () => t('Service-public.fr: вычет 10 % профессиональных расходов'),
  'https://www.service-public.gouv.fr/particuliers/vosdroits/F1989',
);

/** Помесячный потолок соцстрахования Франции (PMSS) 2026 года. */
const FR_PMSS = 4_005;
/** Граница, выше которой CSG и CRDS берут со всей суммы, а не с 98,25 %. */
export const FR_CSG_ABATEMENT_LIMIT = 192_240;
const FR_CSG_BASE_SHARE = 0.9825;

const frRule = (name: string, rate: number, extra: object = {}) => ({
  name,
  rate,
  source: frContributions,
  ...extra,
});

const esRule = (name: string, rate: number, extra: object = {}) => ({
  name,
  rate,
  source: esContributions,
  monthlyCap: 5_101.2,
  ...extra,
});

export const westernTaxData = {
  US: {
    code: 'US',
    name: 'США',
    currency: 'USD',
    taxYear: 2026,
    incomeTax: {
      kind: 'brackets',
      bands: [
        { upTo: 12_400, rate: 0.1 },
        { upTo: 50_400, rate: 0.12 },
        { upTo: 105_700, rate: 0.22 },
        { upTo: 201_775, rate: 0.24 },
        { upTo: 256_225, rate: 0.32 },
        { upTo: 640_600, rate: 0.35 },
        { upTo: null, rate: 0.37 },
      ],
      source: usRates,
    },
    employeeContributions: [
      {
        name: 'Social Security',
        rate: 0.062,
        annualCap: 184_500,
        source: usFica,
        capSource: usRates,
      },
      { name: 'Medicare', rate: 0.0145, source: usFica },
      {
        name: 'Additional Medicare',
        rate: 0.009,
        annualExemptUpTo: 200_000,
        source: usExtraMedicare,
      },
    ],
    costOfLiving: noCostOfLiving,
  },
  ES: {
    code: 'ES',
    name: 'Испания',
    currency: 'EUR',
    taxYear: 2026,
    incomeTax: {
      // Государственная шкала (ст. 63) плюс шкала ст. 65. Ст. 65 написана для резидентов за
      // рубежом; здесь она условно стоит вместо региональной, свои шкалы сообществ (ст. 74)
      // не считаются, и это сказано в допущениях.
      kind: 'brackets-minus-exempt-base',
      bands: [
        { upTo: 12_450, rate: 0.19 },
        { upTo: 20_200, rate: 0.24 },
        { upTo: 35_200, rate: 0.3 },
        { upTo: 60_000, rate: 0.37 },
        { upTo: 300_000, rate: 0.45 },
        { upTo: null, rate: 0.47 },
      ],
      // Личный минимум одинокого работника без детей.
      exemptAnnualBase: 5_550,
      source: esLaw,
    },
    additionalSources: [esLowPay],
    employeeContributions: [
      esRule('Общие случаи', 0.047),
      esRule('MEI', 0.0015),
      esRule('Профессиональное обучение', 0.001),
      esRule('Страхование от безработицы', 0.0155),
      esRule('Взнос солидарности, первая ступень', 0.0019, {
        monthlyExemptUpTo: 5_101.2,
        monthlyCap: 5_611.32,
      }),
      esRule('Взнос солидарности, вторая ступень', 0.0021, {
        monthlyExemptUpTo: 5_611.32,
        monthlyCap: 7_651.8,
      }),
      esRule('Взнос солидарности, третья ступень', 0.0024, {
        monthlyExemptUpTo: 7_651.8,
        monthlyCap: undefined,
      }),
    ],
    costOfLiving: noCostOfLiving,
  },
  BR: {
    code: 'BR',
    name: 'Бразилия',
    currency: 'BRL',
    taxYear: 2026,
    incomeTax: { kind: 'brazil-irrf-2026', source: brIrrf },
    additionalSources: [brReductionLaw],
    employeeContributions: [
      { name: 'INSS, первая ступень', rate: 0.075, monthlyCap: 1_621, source: brInss },
      {
        name: 'INSS, вторая ступень',
        rate: 0.09,
        monthlyExemptUpTo: 1_621,
        monthlyCap: 2_902.84,
        source: brInss,
      },
      {
        name: 'INSS, третья ступень',
        rate: 0.12,
        monthlyExemptUpTo: 2_902.84,
        monthlyCap: 4_354.27,
        source: brInss,
      },
      {
        name: 'INSS, четвёртая ступень',
        rate: 0.14,
        monthlyExemptUpTo: 4_354.27,
        monthlyCap: 8_475.55,
        source: brInss,
      },
    ],
    costOfLiving: noCostOfLiving,
  },
  FR: {
    code: 'FR',
    name: 'Франция',
    currency: 'EUR',
    taxYear: 2026,
    incomeTax: {
      kind: 'brackets',
      bands: [
        { upTo: 11_600, rate: 0 },
        { upTo: 29_579, rate: 0.11 },
        { upTo: 84_577, rate: 0.3 },
        { upTo: 181_917, rate: 0.41 },
        { upTo: null, rate: 0.45 },
      ],
      source: frRates,
    },
    additionalSources: [frDecote, frExpenses],
    employeeContributions: [
      frRule('Пенсия без потолка', 0.004),
      frRule('Пенсия до потолка', 0.069, { monthlyCap: FR_PMSS }),
      frRule('CSG', 0.092 * FR_CSG_BASE_SHARE, { annualCap: FR_CSG_ABATEMENT_LIMIT }),
      frRule('CSG сверх четырёх потолков', 0.092, { annualExemptUpTo: FR_CSG_ABATEMENT_LIMIT }),
      frRule('CRDS', 0.005 * FR_CSG_BASE_SHARE, { annualCap: FR_CSG_ABATEMENT_LIMIT }),
      frRule('CRDS сверх четырёх потолков', 0.005, { annualExemptUpTo: FR_CSG_ABATEMENT_LIMIT }),
      frRule('Agirc-Arrco T1', 0.0315, { monthlyCap: FR_PMSS }),
      frRule('Agirc-Arrco T2', 0.0864, { monthlyExemptUpTo: FR_PMSS, monthlyCap: 8 * FR_PMSS }),
      frRule('CEG T1', 0.0086, { monthlyCap: FR_PMSS }),
      frRule('CEG T2', 0.0108, { monthlyExemptUpTo: FR_PMSS, monthlyCap: 8 * FR_PMSS }),
      frRule('CET', 0.0014, { monthlyCap: 8 * FR_PMSS, monthlyThreshold: FR_PMSS }),
    ],
    costOfLiving: noCostOfLiving,
  },
} as const satisfies Record<'US' | 'ES' | 'BR' | 'FR', CountryTaxData>;
