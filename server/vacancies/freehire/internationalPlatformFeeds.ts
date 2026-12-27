import { htmlToFeedText } from '../../connectors/feedText';
import { asArray, fromLooseDate, numeric, record, text } from '../jsonVacancyRecord';
import { feed, type FreehireFeed, type Row } from './feedKit';
import { myCareersFutureFeed } from './myCareersFutureFeed';

const JOBINDEX_HOME = 'https://www.jobindex.dk/jobsoegning?sort=date';
const JOBINDEX_PAGE = 'https://www.jobindex.dk/jobsoegning';
const JOBINDEX_STASH_MARKER = 'var Stash = ';
const JOBINDEX_MAX_PAGES = 60;
const JOBINDEX_CATEGORY_WORKERS = 4;
const JOBINDEX_PAGE_DELAY_MS = 250;
const JOBINDEX_HEADERS = {
  Accept: 'text/html',
  'User-Agent': 'openqareer/1.0 (+https://openqareer.com)',
};

interface JobIndexPage {
  readonly results: readonly Record<string, unknown>[];
  readonly totalPages: number;
  readonly maxPage: number;
  readonly categories: readonly number[];
}

/** Decode the server-rendered Stash object without evaluating page JavaScript. */
function jobIndexStash(html: string): Record<string, unknown> {
  const marker = html.indexOf(JOBINDEX_STASH_MARKER);
  if (marker < 0) throw new Error('jobindex: Stash marker missing');
  const start = html.indexOf('{', marker + JOBINDEX_STASH_MARKER.length);
  if (start < 0) throw new Error('jobindex: Stash object missing');
  let depth = 0;
  let quoted = false;
  let escaped = false;
  for (let i = start; i < html.length; i += 1) {
    const ch = html[i]!;
    if (quoted) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') quoted = false;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === '{') depth += 1;
    else if (ch === '}' && --depth === 0) return record(JSON.parse(html.slice(start, i + 1)));
  }
  throw new Error('jobindex: unclosed Stash object');
}

async function jobIndexPage(
  client: Parameters<FreehireFeed['list']>[0],
  url: string,
): Promise<JobIndexPage> {
  const stash = jobIndexStash(await client.getText(url, { headers: JOBINDEX_HEADERS }));
  const list = record(stash['jobsearch/result_app/list']);
  const storeData = record(list.storeData);
  const search = record(storeData.searchResponse);
  const categories = new Set<number>();
  const legacyGroups = asArray(storeData.subjobcategory_list);
  if (legacyGroups) {
    for (const rawGroup of legacyGroups) {
      const group = asArray(rawGroup);
      for (const rawSubcategory of asArray(group?.[1]) ?? []) {
        const pair = asArray(rawSubcategory);
        const id = numeric(pair?.[1]);
        if (id !== undefined && Number.isInteger(id) && id > 0) categories.add(id);
      }
    }
  } else {
    // The live page replaced subjobcategory_list's tuple format with jobcategoryGroups.
    for (const rawGroup of asArray(storeData.jobcategoryGroups) ?? []) {
      for (const rawSubcategory of asArray(record(rawGroup).subcategories) ?? []) {
        const id = numeric(record(rawSubcategory).id);
        if (id !== undefined && Number.isInteger(id) && id > 0) categories.add(id);
      }
    }
  }
  return {
    results: (asArray(search.results) ?? []).map(record),
    totalPages: numeric(search.total_pages) ?? 0,
    maxPage: numeric(search.max_page) ?? 0,
    categories: [...categories],
  };
}

function jobIndexRow(raw: Record<string, unknown>): Row | null {
  const externalId = text(raw.tid);
  const title = htmlToFeedText(text(raw.headline)).trim();
  const companyData = record(raw.company);
  const company = htmlToFeedText(text(companyData.name) || text(raw.companytext)).trim();
  if (raw.is_archived === true || !externalId || !title || !company) return null;
  const html = text(raw.html);
  const description = htmlToFeedText(html).trim();
  return {
    externalId,
    title,
    company,
    url: text(raw.share_url) || `https://www.jobindex.dk/vis-job/${encodeURIComponent(externalId)}`,
    location: [text(raw.area).trim(), 'Danmark'].filter(Boolean).join(', '),
    description,
    publishedAt: fromLooseDate(text(raw.firstdate)),
  };
}

async function collectJobIndexCategory(
  client: Parameters<FreehireFeed['list']>[0],
  category: number,
  rowsById: Map<string, Row>,
): Promise<boolean> {
  let totalPages = 1;
  let maxPage = 0;
  let partial = false;
  for (let page = 1; page <= Math.min(totalPages, JOBINDEX_MAX_PAGES); page += 1) {
    if (page > 1) await client.pause(JOBINDEX_PAGE_DELAY_MS);
    try {
      const result = await jobIndexPage(
        client,
        `${JOBINDEX_PAGE}?subid=${category}&sort=date&page=${page}`,
      );
      if (page === 1) {
        totalPages = result.totalPages || 1;
        maxPage = result.maxPage;
      }
      if (maxPage > 0 && maxPage < totalPages) partial = true;
      for (const raw of result.results) {
        const row = jobIndexRow(raw);
        if (row && !rowsById.has(row.externalId)) rowsById.set(row.externalId, row);
      }
      if (result.results.length === 0) break;
    } catch {
      partial = true;
      break;
    }
  }
  if (totalPages > JOBINDEX_MAX_PAGES) partial = true;
  return partial;
}

/** Boardless aggregator: discover subcategories from Jobindex and rotate through their pages. */
export const jobIndexFeed: FreehireFeed = feed(
  {
    id: 'jobindex',
    name: 'Jobindex',
    company: '',
    market: 'Denmark',
    homeUrl: JOBINDEX_HOME,
    pageDelayMs: JOBINDEX_PAGE_DELAY_MS,
  },
  async (client) => {
    const first = await jobIndexPage(client, JOBINDEX_HOME);
    if (first.categories.length === 0) throw new Error('jobindex: category list is empty');
    const rowsById = new Map<string, Row>();
    let nextCategory = 0;
    let partial = false;
    const worker = async () => {
      while (nextCategory < first.categories.length) {
        const category = first.categories[nextCategory++]!;
        partial = (await collectJobIndexCategory(client, category, rowsById)) || partial;
      }
    };
    await Promise.all(
      Array.from({ length: Math.min(JOBINDEX_CATEGORY_WORKERS, first.categories.length) }, worker),
    );
    return { rows: [...rowsById.values()], partial };
  },
);

export const INTERNATIONAL_PLATFORM_FEEDS: readonly FreehireFeed[] = [
  myCareersFutureFeed,
  jobIndexFeed,
];
