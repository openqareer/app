import type { FeedClient } from '../freehire/feedClient';
import type { PlatformRecord } from './build';
import { postingRecord } from './postingPage';
import { sitemapPlan, type SitemapEntry, type SitemapSpec } from './sitemapPlan';

/**
 * Площадки с job-sitemap и разметкой JobPosting (замер 24.12). Отклик у всех открывается на
 * странице вакансии (часть — после входа), отдельного адреса разметка не называет.
 */
const fromPage = async (
  client: FeedClient,
  entry: SitemapEntry,
  observedAt: string,
): Promise<PlatformRecord | undefined> =>
  postingRecord(await client.getText(entry.url), { id: entry.id, url: entry.url, observedAt });

export const SHINE: SitemapSpec = {
  roots: ['https://www.shine.com/index-all-sitemap.xml'],
  file: /\/sitemaps\/all_jd[_\d]*sitemap\.xml$/,
  vacancy: /^https:\/\/www\.shine\.com\/jobs\/[a-z][^?#]*\/(\d+)$/,
  datedEntries: true,
  pageDelayMs: 1_000,
  read: fromPage,
};

export const XING: SitemapSpec = {
  roots: ['https://www.xing.com/jobs/sitemap.xml.gz'],
  file: /\/jobs\/\d+-sitemap\.xml\.gz$/,
  vacancy: /^https:\/\/www\.xing\.com\/jobs\/[a-z0-9-]+-(\d+)$/,
  datedEntries: true,
  // Первый файл карты — вакансии прошлого декабря (замер 30.12).
  newestFirst: true,
  pageDelayMs: 1_000,
  // Вилка в разметке XING часто его собственная оценка («XING estimate»), а не работодателя.
  read: async (client, entry, observedAt) => {
    const row = await fromPage(client, entry, observedAt);
    return row && { ...row, salary: undefined };
  },
};

export const JOBSCH: SitemapSpec = {
  // Один язык: в двух других те же вакансии под теми же идентификаторами.
  roots: ['https://www.jobs.ch/sitemaps/jobs/en/job/sitemap.job-en.xml.gz'],
  file: /\/job\/sitemap\.job-en\.xml\.gz$/,
  vacancy: /^https:\/\/www\.jobs\.ch\/en\/vacancies\/detail\/([0-9a-f-]{36})\/$/,
  datedEntries: true,
  pageDelayMs: 1_000,
  read: fromPage,
};

export const shinePlan = sitemapPlan(SHINE);
export const xingPlan = sitemapPlan(XING);
export const jobschPlan = sitemapPlan(JOBSCH);
