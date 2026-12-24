/**
 * B911: карточки SuccessFactors, ADP и Dayforce — там, где список доски отдаёт не весь текст.
 * Адрес строится только из публичной ссылки на хосте самой доски.
 */
import { htmlToFeedText } from '../connectors/feedText';
import type { DetailTextSource } from './detailTextSources';
import { readJobPostingMicrodata } from './freehire/jsonLdPosting';
import { record, text } from './jsonVacancyRecord';

export const SUCCESSFACTORS_PREFIX = 'ats-successfactors-';
export const ADP_PREFIX = 'ats-adp-';
export const DAYFORCE_PREFIX = 'ats-dayforce-';

function htmlText(html: string): string {
  return html.trim() ? htmlToFeedText(html).trim() : '';
}

function httpsOn(raw: string, host: string): URL | undefined {
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' && url.hostname === host && !url.port ? url : undefined;
  } catch {
    return undefined;
  }
}

/** Хост доски и есть имя доски; каждая стоит на своём сайте, поэтому общий предел — только счёт мест. */
export const SUCCESSFACTORS_DETAIL: DetailTextSource = {
  format: 'public',
  detailUrl: (sourceId, vacancy) => {
    const host = sourceId.slice(SUCCESSFACTORS_PREFIX.length).split('/')[0]!.toLowerCase();
    const url = host.includes('.') ? httpsOn(vacancy.url, host) : undefined;
    return url && /\/job\/.+\/\d+(?:-[^/]+)?\/?$/.test(url.pathname)
      ? `${url.origin}${url.pathname}`
      : undefined;
  },
  readText: (payload) => {
    const [posting] = typeof payload === 'string' ? readJobPostingMicrodata(payload) : [];
    // Без текста разбор подставляет название.
    return posting && posting.description !== posting.title ? posting.description : '';
  },
  family: { id: 'ats-successfactors', perTick: 3 },
  intervalMs: 3_000,
  intervalJitterMs: 2_000,
  backoffOn403: true,
};

const ADP_HOST = 'workforcenow.adp.com';
const ADP_REQUISITIONS = `https://${ADP_HOST}/mascsr/default/careercenter/public/events/staffing/v1/job-requisitions`;

export const ADP_DETAIL: DetailTextSource = {
  format: 'json',
  detailUrl: (sourceId, vacancy) => {
    const [cid, ccId] = sourceId.slice(ADP_PREFIX.length).split(':');
    const params = httpsOn(vacancy.url, ADP_HOST)?.searchParams;
    const jobId = params?.get('jobId');
    if (!cid || !ccId || params?.get('cid') !== cid || params.get('ccId') !== ccId) return;
    if (!jobId || !/^[\w-]+$/.test(jobId)) return;
    const query = new URLSearchParams({ cid, ccId, lang: 'en_US', locale: 'en_US' });
    return `${ADP_REQUISITIONS}/${jobId}?${query.toString()}`;
  },
  readText: (payload) => htmlText(text(record(payload).requisitionDescription)),
  family: { id: 'ats-adp', perTick: 1, host: ADP_HOST },
  intervalMs: 3_000,
  intervalJitterMs: 2_000,
  backoffOn403: true,
};

const DAYFORCE_HOST = 'jobs.dayforcehcm.com';
const NEXT_DATA = /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/;
const DAYFORCE_PARTS = ['jobDescriptionHeader', 'jobDescription', 'jobDescriptionFooter'] as const;

function dayforceText(payload: unknown): string {
  const json = typeof payload === 'string' ? NEXT_DATA.exec(payload)?.[1] : undefined;
  if (!json) return '';
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return '';
  }
  const job = record(record(record(record(data).props).pageProps).jobData);
  const content = record(job.jobPostingContent);
  return DAYFORCE_PARTS.map((key) => htmlText(text(content[key])))
    .filter(Boolean)
    .join('\n\n');
}

export const DAYFORCE_DETAIL: DetailTextSource = {
  format: 'html',
  detailUrl: (sourceId, vacancy) => {
    const [tenant, site] = sourceId.slice(DAYFORCE_PREFIX.length).split('/');
    const url = httpsOn(vacancy.url, DAYFORCE_HOST);
    const [, , pathTenant, pathSite, jobs, id, ...rest] = url?.pathname.split('/') ?? [];
    if (!tenant || !site || jobs !== 'jobs' || rest.length > 0) return;
    if (pathTenant !== encodeURIComponent(tenant) || pathSite !== encodeURIComponent(site)) return;
    return id && /^\d+$/.test(id) ? `${url!.origin}${url!.pathname}` : undefined;
  },
  readText: dayforceText,
  family: { id: 'ats-dayforce', perTick: 1, host: DAYFORCE_HOST },
  intervalMs: 3_000,
  intervalJitterMs: 2_000,
  backoffOn403: true,
};

/**
 * Dayforce выключен, пока не названа цена: шапку и подвал отдаёт только страница вакансии,
 * это запрос на каждую из ~120 тыс. карточек. Включает `OPENQAREER_DAYFORCE_CARDS=1`.
 */
export function dayforceCardsEnabled(): boolean {
  return process.env.OPENQAREER_DAYFORCE_CARDS === '1';
}
