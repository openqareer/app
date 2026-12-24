/**
 * B891: у этих работодателей страница вакансий на площадке выключена, а вакансии открыты на их
 * сайте. Сверено с сайтами 24.12.2026; кандидат идёт туда. Новую доску добавляем после сверки.
 */
interface EmployerBoard {
  /** Сверенные страницы по номеру объявления. */
  readonly postings?: Readonly<Record<string, string>>;
  /**
   * Остальные объявления доски; только когда список на сайте показывает всю ленту. Ссылка у
   * каждого своя: по ней склеиваются карточки, общая свела бы всю доску в одну.
   */
  readonly rest?: (id: string) => string;
}

const at = (base: string, pages: Readonly<Record<string, string>>): Record<string, string> =>
  Object.fromEntries(Object.entries(pages).map(([id, path]) => [id, base + path]));

/** Список вакансий с номером после решётки: страница та же, а ссылка своя. */
const listed =
  (list: string) =>
  (id: string): string =>
    `${list}#${encodeURIComponent(id)}`;

const LEMONADE = 'https://makers.lemonade.com/';
const GENUINE = 'https://join.com/companies/genuine-commercecom';
const SEG = 'https://www.seg-wiesbaden.de/';
const WIBAU = 'https://www.wibau-wiesbaden.de/bewerberformular_initiativbewerber';

export const EMPLOYER_BOARDS: Readonly<Record<string, EmployerBoard>> = {
  'personio:aobis': {
    postings: at('https://www.aobis.de/job/', {
      '2759657': 'anwendungsentwicklerin-m-w-div-ki-microsoft-365/',
      '632069': 'auszubildender-zum-zur-fachinformatikerin-systemintegration-m-w-div/',
      '745491': 'auszubildender-zum-zur-it-systemelektronikerin-m-w-div/',
      '707266': 'fachinformatikerin-fuer-systemintegration-m-w-div/',
      '1547566': 'finance-managerin-m-w-div-in-teil-oder-vollzeit/',
      '1060562': 'it-systemelektronikerin-m-w-div/',
      '2578854': 'service-desk-engineer-m-w-div/',
    }),
    rest: listed('https://www.aobis.de/karriere/aobis-jobs/'),
  },
  'ashby:lemonade': {
    postings: at(`${LEMONADE}role/`, {
      '8fbb803d-fd4d-4472-b8e4-a4af6e0cd037': 'data-warehouse-tech-lead-tel-aviv-israel-8fbb803d',
      'e0559560-e074-4993-9f2d-65d706708f28':
        'senior-car-insurance-pricing-expert-tel-aviv-israel-e0559560',
    }),
    rest: listed(LEMONADE),
  },
  // На сайте Genki встроена та же лента Ashby: вакансию открывает её номер.
  'ashby:genki': { rest: (id) => `https://genki.com/jobs?ashby_jid=${encodeURIComponent(id)}` },
  'personio:genuine': {
    postings: at(`${GENUINE}/`, {
      '2801715': '17049112-shop-manager-tiktok-shop-dach-m-f-d',
      '2868357': '17049910-werkstudent-marketing-m-w-d',
      '2816946': '17043703-growth-manager-tiktok-shop-dach-m-f-d',
      '2810614': '17035223-marketing-und-sales-manager-m-w-d',
      '2944847': '17058244-finance-and-operations-manager',
    }),
    rest: listed(GENUINE),
  },
  'personio:nbrx': {
    postings: { '433014': 'https://nbrx.com/career/433014-initiativbewerbung' },
  },
  'personio:opus': {
    postings: at('https://www.opus-marketing.de/career/', {
      '1483994': '1483994/',
      '2800991': '2800991/',
      '2937403': '2937403/',
    }),
  },
  'personio:seg-wiesbaden': {
    postings: {
      ...at(SEG, {
        '2942570': 'karriere/immobilienmanager-m-w-d/',
        '2614997': 'karriere/projektleiter-verkehr-m-w-d/',
        '2852495': 'initiativbewerbung-formular/',
        '2909956': 'bewerberformular_initiativbewerbung_werkstudenten_praktikanten/',
      }),
      '2892514': `${WIBAU}/`,
      '2909967': `${WIBAU}_werkstudenten_praktikanten/`,
    },
  },
  // Berater M&A из ленты на сайте не показан, поэтому остальные не подменяются.
  'personio:borchers-und-kollegen-managementberatung': {
    postings: { '2077137': 'https://www.borchers-kollegen.de/karriere/praktikanten/' },
  },
};

export function employerPageUrl(
  provider: 'personio' | 'ashby',
  board: string,
  id: string,
): string | undefined {
  const key = `${provider}:${board.toLowerCase()}`;
  if (!id || !Object.hasOwn(EMPLOYER_BOARDS, key)) return undefined;
  const { postings, rest } = EMPLOYER_BOARDS[key]!;
  return postings && Object.hasOwn(postings, id) ? postings[id] : rest?.(id);
}
