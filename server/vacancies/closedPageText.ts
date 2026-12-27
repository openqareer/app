/**
 * B985: эти площадки о закрытой вакансии отвечают 200. Признак — их собственная разметка
 * (замер 27.12 по снятым и открытым страницам): та же фраза в словарях скриптов открытой
 * страницы не считается.
 */
const CLOSED_PAGES: ReadonlyArray<{ readonly page: RegExp; readonly closed: RegExp }> = [
  { page: /^https:\/\/[\w-]+\.gupy\.io\//iu, closed: />Candidaturas encerradas<\/span>/u },
  { page: /^https:\/\/[\w-]+\.ultipro\.com\//iu, closed: /"OpportunityIsClosed":true/u },
  { page: /^https:\/\/jobs\.smartrecruiters\.com\//iu, closed: /<h2[^>]*>This job has expired</u },
  { page: /^https:\/\/[\w-]+\.taleo\.net\//iu, closed: /'The job is no longer available\.'/u },
  {
    page: /^https:\/\/[\w-]+\.keka\.com\//iu,
    closed: />The Job posting is not available anymore</u,
  },
  {
    page: /^https:\/\/[\w-]+\.applicantstack\.com\//iu,
    closed: /class="errormsg">This opening is closed/u,
  },
  { page: /^https:\/\/jobs\.gohire\.io\//iu, closed: /class="careers-job-closed-title"/u },
  // SuccessFactors живёт на доменах работодателей: узнаётся по пути объявления.
  {
    page: /^https:\/\/[^/]+\/job\/[^/]+\/\d+\/?$/iu,
    closed:
      /<strong>Sorry, (?:this position has been filled|we are no longer accepting applications for this position)\.<\/strong>/u,
  },
];

/** Заголовок закрытой страницы уже понимает проба; этим адресам нужна сама страница, не HEAD. */
const TITLE_SAYS_CLOSED = /^https:\/\/(?:jobs\.deel\.com|recruiterflow\.com)\//iu;

/** UltiPro сам называет вакансию открытой: такая страница не пустая. */
const SAYS_OPEN = /"OpportunityIsClosed":false/u;

export const hasClosedPageText = (url: string): boolean =>
  TITLE_SAYS_CLOSED.test(url) || CLOSED_PAGES.some(({ page }) => page.test(url));

export const saysClosed = (url: string, html: string): boolean =>
  CLOSED_PAGES.some(({ page, closed }) => page.test(url) && closed.test(html));

export const saysOpen = (html: string): boolean => SAYS_OPEN.test(html);
