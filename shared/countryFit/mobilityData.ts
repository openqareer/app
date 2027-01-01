import { t } from '../i18n/t';
import type { TaxDataSource } from '../taxData/types';
import { BLUE_CARD_GENERAL, BLUE_CARD_REDUCED, OPPORTUNITY_CARD_FUNDS } from './annualAmounts';
import { isVerifiableSource, sources } from './mobilitySources';
import {
  domesticScenario,
  noDataScenario,
  noDataScenarios,
  path,
  regionalScenario,
  scenario,
} from './mobilityScenarioBuilders';
import * as routes from './mobilityRoutes';
import * as waveOne from './mobilityRoutesWaveOne';
import {
  MOBILITY_SCENARIO_IDS,
  type CountryMobilityData,
  type MobilityRequirement,
  type MobilityScenarioId,
} from './types';

const eaeuMembers = ['AM', 'BY', 'KG', 'KZ', 'RU'] as const;
const euMembers = [
  'AT',
  'BE',
  'BG',
  'HR',
  'CY',
  'CZ',
  'DK',
  'EE',
  'FI',
  'FR',
  'DE',
  'GR',
  'HU',
  'IE',
  'IT',
  'LV',
  'LT',
  'LU',
  'MT',
  'NL',
  'PL',
  'PT',
  'RO',
  'SK',
  'SI',
  'ES',
  'SE',
] as const;

export const isEuMember = (countryCode: string): boolean =>
  (euMembers as readonly string[]).includes(countryCode);

const countryNames: Readonly<Record<string, string>> = {
  get AE() {
    return t('ОАЭ');
  },
  get AM() {
    return t('Армения');
  },
  get BY() {
    return t('Беларусь');
  },
  get CA() {
    return t('Канада');
  },
  get CY() {
    return t('Кипр');
  },
  get DE() {
    return t('Германия');
  },
  get ES() {
    return t('Испания');
  },
  get GB() {
    return t('Великобритания');
  },
  get GE() {
    return t('Грузия');
  },
  get KG() {
    return t('Кыргызстан');
  },
  get KZ() {
    return t('Казахстан');
  },
  get ME() {
    return t('Черногория');
  },
  get PT() {
    return t('Португалия');
  },
  get RS() {
    return t('Сербия');
  },
  get RU() {
    return t('Россия');
  },
  get SG() {
    return t('Сингапур');
  },
  get TR() {
    return t('Турция');
  },
  get US() {
    return t('США');
  },
  get UZ() {
    return t('Узбекистан');
  },
};

const countries: Readonly<Record<string, CountryMobilityData>> = {
  RU: {
    countryCode: 'RU',
    get name() {
      return t('Россия');
    },
    scenarios: [
      domesticScenario('RU'),
      routes.russiaEmployer,
      routes.russiaJobSeeker,
      routes.russiaRemote,
      regionalScenario('RU', eaeuMembers, sources.eaeu, () =>
        t('Работа для граждан государств ЕАЭС'),
      ),
    ],
  },
  KZ: {
    countryCode: 'KZ',
    get name() {
      return t('Казахстан');
    },
    scenarios: [
      domesticScenario('KZ'),
      waveOne.kazakhstanEmployer,
      waveOne.kazakhstanJobSeeker,
      waveOne.kazakhstanRemote,
      regionalScenario('KZ', eaeuMembers, sources.eaeu, () =>
        t('Работа для граждан государств ЕАЭС'),
      ),
    ],
  },
  AM: {
    countryCode: 'AM',
    get name() {
      return t('Армения');
    },
    scenarios: [
      domesticScenario('AM'),
      waveOne.armeniaEmployer,
      waveOne.armeniaJobSeeker,
      waveOne.armeniaRemote,
      regionalScenario('AM', eaeuMembers, sources.eaeu, () =>
        t('Работа для граждан государств ЕАЭС'),
      ),
    ],
  },
  BY: {
    countryCode: 'BY',
    get name() {
      return t('Беларусь');
    },
    scenarios: [
      domesticScenario('BY'),
      waveOne.belarusEmployer,
      waveOne.belarusJobSeeker,
      waveOne.belarusRemote,
      regionalScenario('BY', eaeuMembers, sources.eaeu, () =>
        t('Работа для граждан государств ЕАЭС'),
      ),
    ],
  },
  TR: {
    countryCode: 'TR',
    get name() {
      return t('Турция');
    },
    scenarios: [
      domesticScenario('TR'),
      waveOne.turkeyEmployer,
      waveOne.turkeyJobSeeker,
      waveOne.turkeyRemote,
      waveOne.turkeyLocalWork,
    ],
  },
  UZ: {
    countryCode: 'UZ',
    get name() {
      return t('Узбекистан');
    },
    scenarios: [
      domesticScenario('UZ'),
      waveOne.uzbekistanEmployer,
      waveOne.uzbekistanJobSeeker,
      waveOne.uzbekistanRemote,
      waveOne.uzbekistanLocalWork,
    ],
  },
  ME: {
    countryCode: 'ME',
    get name() {
      return t('Черногория');
    },
    scenarios: [
      domesticScenario('ME'),
      waveOne.montenegroEmployer,
      waveOne.montenegroJobSeeker,
      waveOne.montenegroRemote,
      waveOne.montenegroLocalWork,
    ],
  },
  RS: {
    countryCode: 'RS',
    get name() {
      return t('Сербия');
    },
    scenarios: [
      domesticScenario('RS'),
      scenario('employer_sponsorship', [
        path('single-residence-and-work-permit', () => t('Единый ВНЖ и разрешение на работу'), [
          {
            kind: 'job_offer',
            source: sources.serbiaWork,
            explanation: () =>
              t(
                'Для местной работы иностранцу требуется оформленный единый ВНЖ и разрешение на работу.',
              ),
          },
        ]),
      ]),
      routes.serbiaJobSeeker,
      routes.serbiaRemote,
      scenario('simple_mobility', [
        path(
          'visa-free-entry-needs-work-check',
          () => t('Безвизовый въезд не равен общему праву на работу'),
          [
            {
              kind: 'work_authorization',
              shortTermExceptionMaximumDays: 90,
              source: sources.serbiaWork,
              explanation: () =>
                t(
                  'Сербия не входит в ЕАЭС. Для местной работы нужно подтвердить единый ВНЖ/разрешение или конкретное краткосрочное исключение по виду работы и сроку пребывания.',
                ),
            },
          ],
        ),
      ]),
    ],
  },
  AE: {
    countryCode: 'AE',
    get name() {
      return t('ОАЭ');
    },
    scenarios: [
      domesticScenario('AE'),
      scenario('employer_sponsorship', [
        path('employer-work-permit', () => t('Рабочее разрешение по предложению работодателя'), [
          {
            kind: 'job_offer',
            source: sources.uaeEmployment,
            explanation: () =>
              t(
                'Работодатель подаёт заявление на разрешение на работу после оформленного предложения.',
              ),
          },
          {
            kind: 'manual_check',
            source: sources.uaeEmployment,
            explanation: () =>
              t(
                'После подписания договора работодатель оформляет разрешение на работу, затем рабочую визу.',
              ),
          },
        ]),
      ]),
      scenario('job_seeker_visa', [
        path(
          'skilled-worker-search-visa',
          () => t('Виза для поиска работы: квалифицированный специалист'),
          [
            {
              kind: 'job_seeker_category',
              source: sources.uaeJobSeeker,
              explanation: () =>
                t('Нужно соответствовать профессиональному уровню 1–3 по классификации MOHRE.'),
            },
            {
              kind: 'bachelor_degree',
              source: sources.uaeJobSeeker,
              explanation: () => t('Требуется степень бакалавра или эквивалент.'),
            },
            {
              kind: 'financial_guarantee',
              source: sources.uaeJobSeeker,
              explanation: () =>
                t('Нужно выполнить установленное требование к финансовой гарантии.'),
            },
          ],
        ),
        path(
          'recent-top-university-graduate',
          () => t('Виза для поиска работы: недавний выпускник рейтингового университета'),
          [
            {
              kind: 'recent_top_university_graduate',
              amount: 2,
              source: sources.uaeJobSeeker,
              explanation: () =>
                t(
                  'Выпуск не более двух лет назад из университета из утверждённого списка 500 лучших.',
                ),
            },
            {
              kind: 'bachelor_degree',
              source: sources.uaeJobSeeker,
              explanation: () => t('Требуется степень бакалавра или эквивалент.'),
            },
            {
              kind: 'financial_guarantee',
              source: sources.uaeJobSeeker,
              explanation: () =>
                t('Нужно выполнить установленное требование к финансовой гарантии.'),
            },
          ],
        ),
      ]),
      scenario('digital_nomad', [
        path(
          'virtual-work-residence',
          () => t('Годовая виртуальная резиденция для удалённой работы'),
          [
            {
              kind: 'foreign_remote_employment',
              source: sources.uaeRemoteWork,
              explanation: () => t('Работа должна выполняться для компании за пределами ОАЭ.'),
            },
            {
              kind: 'minimum_remote_income',
              amount: 3_500,
              currency: 'USD',
              incomeBasis: 'unspecified',
              source: sources.uaeRemoteWork,
              explanation: () => t('Нужно подтвердить доход не ниже $3 500 в месяц.'),
            },
            {
              kind: 'private_health_insurance',
              source: sources.uaeRemoteWork,
              explanation: () => t('Требуется медицинская страховка.'),
            },
          ],
        ),
      ]),
      routes.uaeLocalWork,
    ],
  },
  DE: {
    countryCode: 'DE',
    get name() {
      return t('Германия');
    },
    scenarios: [
      domesticScenario('DE'),
      scenario('employer_sponsorship', [
        path('eu-blue-card-standard', () => t('EU Blue Card: общий порог'), [
          {
            kind: 'job_offer',
            source: sources.germanBlueCard,
            explanation: () =>
              t('Нужно предложение квалифицированной работы не менее чем на шесть месяцев.'),
          },
          {
            kind: 'recognized_degree',
            source: sources.germanBlueCard,
            explanation: () =>
              t('Нужна сопоставимая квалификация; работа должна соответствовать квалификации.'),
          },
          {
            kind: 'minimum_annual_salary',
            amount: BLUE_CARD_GENERAL.amount,
            validForYear: BLUE_CARD_GENERAL.year,
            currency: 'EUR',
            source: sources.germanBlueCardSalary,
            explanation: () =>
              t('Общий порог валовой годовой зарплаты на {year} год.', {
                year: String(BLUE_CARD_GENERAL.year),
              }),
          },
        ]),
        path(
          'eu-blue-card-reduced-threshold',
          () => t('EU Blue Card: сниженный порог по предусмотренному основанию'),
          [
            {
              kind: 'job_offer',
              source: sources.germanBlueCard,
              explanation: () =>
                t('Нужно предложение квалифицированной работы не менее чем на шесть месяцев.'),
            },
            {
              kind: 'recognized_degree',
              source: sources.germanBlueCard,
              explanation: () =>
                t('Нужна сопоставимая квалификация; работа должна соответствовать квалификации.'),
            },
            {
              kind: 'blue_card_exception_eligible',
              source: sources.germanBlueCard,
              explanation: () =>
                t('Сниженный порог применяется только к предусмотренным категориям.'),
            },
            {
              kind: 'minimum_annual_salary',
              amount: BLUE_CARD_REDUCED.amount,
              validForYear: BLUE_CARD_REDUCED.year,
              currency: 'EUR',
              source: sources.germanBlueCardSalary,
              explanation: () =>
                t('Сниженный валовой годовой порог Blue Card на {year} год.', {
                  year: String(BLUE_CARD_REDUCED.year),
                }),
            },
          ],
        ),
        path('eu-blue-card-it-experience', () => t('EU Blue Card для IT-специалиста без диплома'), [
          {
            kind: 'job_offer',
            source: sources.germanBlueCard,
            explanation: () => t('Нужно предложение работы в IT не менее чем на шесть месяцев.'),
          },
          {
            kind: 'it_professional',
            source: sources.germanBlueCard,
            explanation: () =>
              t(
                'Маршрут действует для IT-профессии, требующей навыков уровня высшего образования.',
              ),
          },
          {
            kind: 'minimum_experience_years',
            amount: 3,
            withinYears: 7,
            source: sources.germanBlueCard,
            explanation: () =>
              t('Нужно не менее трёх лет релевантного IT-опыта за последние семь лет.'),
          },
          {
            kind: 'minimum_annual_salary',
            amount: BLUE_CARD_REDUCED.amount,
            validForYear: BLUE_CARD_REDUCED.year,
            currency: 'EUR',
            source: sources.germanBlueCardSalary,
            explanation: () =>
              t('Сниженный валовой годовой порог Blue Card на {year} год.', {
                year: String(BLUE_CARD_REDUCED.year),
              }),
          },
        ]),
      ]),
      scenario('job_seeker_visa', [
        path(
          'opportunity-card-recognized-qualification',
          () => t('Chancenkarte: признанная квалификация'),
          [
            {
              kind: 'recognized_degree',
              source: sources.germanOpportunityCard,
              explanation: () =>
                t('Нужна полностью признанная профессиональная или академическая квалификация.'),
            },
            {
              kind: 'minimum_monthly_funds',
              amount: OPPORTUNITY_CARD_FUNDS.amount,
              validForYear: OPPORTUNITY_CARD_FUNDS.year,
              currency: 'EUR',
              source: sources.germanOpportunityCardFunds,
              explanation: () =>
                t('Минимум средств на проживание за месяц в {year} году.', {
                  year: String(OPPORTUNITY_CARD_FUNDS.year),
                }),
            },
          ],
        ),
        path('opportunity-card-points', () => t('Chancenkarte: балльная система'), [
          {
            kind: 'completed_qualification',
            source: sources.germanOpportunityCard,
            explanation: () => t('Нужно завершённое профессиональное или академическое обучение.'),
          },
          {
            kind: 'meets_language_requirements',
            source: sources.germanOpportunityCard,
            explanation: () => t('Для балльного маршрута нужен немецкий A1 или английский B2.'),
          },
          {
            kind: 'minimum_job_seeker_points',
            amount: 6,
            source: sources.germanOpportunityCard,
            explanation: () => t('Минимум шесть баллов по официальной системе.'),
          },
          {
            kind: 'minimum_monthly_funds',
            amount: OPPORTUNITY_CARD_FUNDS.amount,
            validForYear: OPPORTUNITY_CARD_FUNDS.year,
            currency: 'EUR',
            source: sources.germanOpportunityCardFunds,
            explanation: () =>
              t('Минимум средств на проживание за месяц в {year} году.', {
                year: String(OPPORTUNITY_CARD_FUNDS.year),
              }),
          },
        ]),
      ]),
      routes.germanyRemote,
      regionalScenario('DE', euMembers, sources.euFreeMovement, () =>
        t('Свободное передвижение граждан ЕС'),
      ),
    ],
  },
  GB: {
    countryCode: 'GB',
    get name() {
      return t('Великобритания');
    },
    scenarios: [
      domesticScenario('GB'),
      scenario('employer_sponsorship', [
        path('skilled-worker-standard', () => t('Skilled Worker: общий маршрут'), [
          {
            kind: 'job_offer',
            source: sources.ukSkilledWorker,
            explanation: () => t('Нужно предложение работы от одобренного работодателя.'),
          },
          {
            kind: 'approved_sponsor',
            source: sources.ukSkilledWorker,
            explanation: () =>
              t('Работодатель должен иметь разрешение Home Office на спонсорство.'),
          },
          {
            kind: 'occupation_eligible',
            source: sources.ukSkilledWorker,
            explanation: () => t('Код профессии должен подходить для Skilled Worker.'),
          },
          {
            kind: 'minimum_annual_salary',
            amount: 41_700,
            currency: 'GBP',
            source: sources.ukSkilledWorker,
            explanation: () =>
              t(
                'Обычно нужна зарплата не ниже £41 700 и ставки для конкретной профессии — применяется большая из них.',
              ),
          },
          {
            kind: 'going_rate_met',
            source: sources.ukSkilledWorker,
            explanation: () => t('Зарплата должна также достигать going rate по коду профессии.'),
          },
        ]),
      ]),
      routes.ukJobSeeker,
      routes.ukRemote,
      routes.ukLocalWork,
    ],
  },
  US: {
    countryCode: 'US',
    get name() {
      return t('США');
    },
    scenarios: [
      domesticScenario('US'),
      noDataScenario('employer_sponsorship'),
      noDataScenario('job_seeker_visa'),
      noDataScenario('digital_nomad'),
      noDataScenario('simple_mobility'),
    ],
  },
  CY: {
    countryCode: 'CY',
    get name() {
      return t('Кипр');
    },
    scenarios: [
      domesticScenario('CY'),
      routes.cyprusEmployer,
      routes.cyprusJobSeeker,
      routes.cyprusRemote,
      regionalScenario('CY', euMembers, sources.euFreeMovement, () =>
        t('Свободное передвижение граждан ЕС'),
      ),
    ],
  },
  GE: {
    countryCode: 'GE',
    get name() {
      return t('Грузия');
    },
    scenarios: [
      domesticScenario('GE'),
      routes.georgiaEmployer,
      routes.georgiaJobSeeker,
      routes.georgiaRemote,
      routes.georgiaLocalWork,
    ],
  },
};

export function getCountryMobilityData(countryCode: string): CountryMobilityData {
  const code = countryCode.trim().toUpperCase();
  const existing = countries[code];
  if (existing) return existing;

  const name = countryNames[code] ?? code;
  const eaeu = (eaeuMembers as readonly string[]).includes(code);
  const eu = isEuMember(code);
  const scenarios = noDataScenarios();
  scenarios[0] = domesticScenario(code);
  if (eaeu)
    scenarios[4] = regionalScenario(code, eaeuMembers, sources.eaeu, () =>
      t('Работа для граждан государств ЕАЭС'),
    );
  if (eu)
    scenarios[4] = regionalScenario(code, euMembers, sources.euFreeMovement, () =>
      t('Свободное передвижение граждан ЕС'),
    );
  return { countryCode: code, name, scenarios };
}

export const COUNTRY_FIT_DISCLAIMER =
  'Справочная информация по открытым источникам, не юридическая консультация. Пороги и правила меняются: перед решением проверьте на официальном портале страны.';

export function isNumberRequirement(
  requirement: MobilityRequirement,
): requirement is Extract<MobilityRequirement, { readonly amount: number }> {
  return 'amount' in requirement;
}

export function getVisibleThresholdSource(requirement: MobilityRequirement): TaxDataSource | null {
  if (!isNumberRequirement(requirement)) return null;
  const candidate = requirement as MobilityRequirement & { readonly source?: TaxDataSource };
  return isVerifiableSource(candidate.source) ? candidate.source : null;
}

export { isVerifiableSource } from './mobilitySources';

export function getCountryMobilityScenarioIds(): readonly MobilityScenarioId[] {
  return MOBILITY_SCENARIO_IDS;
}
