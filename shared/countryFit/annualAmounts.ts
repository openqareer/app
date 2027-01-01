/**
 * Суммы, которые государство объявляет заново на каждый год. Год хранится рядом с суммой: расчёт
 * не подтверждает маршрут по прошлогодней, а `scripts/annual-amounts-issue.mjs` напоминает в декабре.
 * Файл без импортов: скрипт читает его напрямую, без сборки.
 */
export interface AnnualAmount {
  readonly name: string;
  readonly amount: number;
  readonly year: number;
  readonly source: string;
}

const BLUE_CARD_NOTICE_2027 =
  'https://www.bundesanzeiger.de/pub/publication/A27XnceQ8Ml0GZYYyQ9/content/A27XnceQ8Ml0GZYYyQ9/BAnz%20AT%2022.12.2026%20B2.pdf';

/** AufenthG § 18g (1) 1: 50 % of the pension contribution ceiling. */
export const BLUE_CARD_GENERAL: AnnualAmount = {
  name: 'EU Blue Card, общий порог (€ в год)',
  amount: 53_100,
  year: 2027,
  source: BLUE_CARD_NOTICE_2027,
};

/** AufenthG § 18g (1) 2 and (2): 45.3 % of the ceiling; also IT specialists without a degree. */
export const BLUE_CARD_REDUCED: AnnualAmount = {
  name: 'EU Blue Card, сниженный порог (€ в год)',
  amount: 48_108.6,
  year: 2027,
  source: BLUE_CARD_NOTICE_2027,
};

/** No official amount for 2027 was found on 2027-01-01; the last published one stays with its year. */
export const OPPORTUNITY_CARD_FUNDS: AnnualAmount = {
  name: 'Chancenkarte, средства на проживание (€ в месяц)',
  amount: 1_091,
  year: 2026,
  source: 'https://nairobi.diplo.de/ke-en/service/visa-entry/2660108-2660108',
};

export const ANNUAL_AMOUNTS: readonly AnnualAmount[] = [
  BLUE_CARD_GENERAL,
  BLUE_CARD_REDUCED,
  OPPORTUNITY_CARD_FUNDS,
];
