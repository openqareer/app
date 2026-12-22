import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import type { DetailTextSource } from './detailTextSources';
import { MIN_JOB_TEXT_CHARS, readJobPageText } from './jobPageText';

export const COMPANY_SITE_PREFIX = 'src-company-site-';

export const isCompanySite = (sourceId: string): boolean =>
  sourceId.startsWith(COMPANY_SITE_PREFIX);

/** Лента или разметка списка уже дала описание: страницу вакансии открывать незачем. */
export function siteTextKnown(vacancy: Pick<UnifiedVacancy, 'description'>): boolean {
  return (vacancy.description ?? '').trim().length >= MIN_JOB_TEXT_CHARS;
}

/**
 * Площадки со своим чтецом текста: у их хостов уже есть темп, и второй поток запросов дал бы 429
 * (замер 22.12: 6 из 21 на `myworkdayjobs.com`).
 */
const OWN_READER_HOSTS =
  /(?:^|\.)(?:myworkdayjobs\.com|smartrecruiters\.com|bamboohr\.com|paylocity\.com|paycomonline\.net|breezy\.hr|coveto\.de|hireclick\.com|join\.com|taleo\.net|oraclecloud\.com|linkedin\.com|habr\.com|ycombinator\.com)$/;

/** Файл вместо страницы: разметки вакансии в нём нет. */
const FILE_PATH = /\.(?:pdf|docx?|xlsx?|rtf|zip|png|jpe?g)$/i;

function pageUrl(raw: string): string | undefined {
  try {
    const url = new URL(raw.replace(/&amp;/g, '&'));
    if (!/^https?:$/.test(url.protocol) || url.pathname === '/') return undefined;
    if (OWN_READER_HOSTS.test(url.hostname) || FILE_PATH.test(url.pathname)) return undefined;
    url.hash = '';
    return url.href;
  } catch {
    return undefined;
  }
}

/**
 * B886: вакансия с сайта компании, чей список не несёт текста. Адрес даёт чужой сайт, поэтому
 * страница читается форматом `page`: только публичный хост, правила robots.txt, переходы по одному.
 */
export const COMPANY_SITE_PAGE: DetailTextSource = {
  format: 'page',
  detailUrl: (_sourceId, vacancy) => pageUrl(vacancy.url),
  readText: (payload) => (typeof payload === 'string' ? readJobPageText(payload) : ''),
  family: { id: 'src-company-site', perTick: 3 },
  intervalMs: 3_000,
  intervalJitterMs: 2_000,
  anySite: true,
};
