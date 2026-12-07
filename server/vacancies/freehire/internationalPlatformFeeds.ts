import { asArray, fromIso, numeric, record, text } from '../jsonVacancyRecord';
import { feed, type FreehireFeed, type Row } from './feedKit';

const PAGE_SIZE = 100;
const MAX_PAGES = 1_500;
const MYCAREERSFUTURE_LIST = 'https://api.mycareersfuture.gov.sg/v2/jobs';
const items = (value: unknown): unknown[] => asArray(value) ?? [];

function salaryFor(row: Record<string, unknown>): Row['salary'] {
  const salary = record(row.salary);
  const type = text(record(salary.type).salaryType);
  const period = type === 'Monthly'
    ? 'month'
    : type === 'Annually' || type === 'Yearly'
      ? 'year'
      : type === 'Daily'
        ? 'day'
        : type === 'Hourly'
          ? 'hour'
          : undefined;
  const from = numeric(salary.minimum);
  const to = numeric(salary.maximum);
  if (!period || (from === undefined && to === undefined)) return undefined;
  return { from, to, currency: 'SGD', period };
}

/** MyCareersFuture's public list API includes the posting body and company inline. */
export const myCareersFutureFeed: FreehireFeed = feed(
  {
    id: 'mycareersfuture',
    name: 'MyCareersFuture',
    company: '',
    market: 'Singapore',
    homeUrl: 'https://www.mycareersfuture.gov.sg/',
    pageDelayMs: 1_000,
  },
  async (client, delayMs) => {
    const rows: Row[] = [];
    for (let page = 0; page < MAX_PAGES; page += 1) {
      if (page > 0) await client.pause(delayMs);
      let payload: Record<string, unknown>;
      try {
        payload = record(await client.getJson(`${MYCAREERSFUTURE_LIST}?limit=${PAGE_SIZE}&page=${page}`));
      } catch (error) {
        if (page === 0) throw error;
        // A later-page refusal is partial, never a complete empty slice that could close jobs.
        return { rows, partial: true };
      }
      const postings = items(payload.results).map(record);
      for (const posting of postings) {
        const uuid = text(posting.uuid);
        const title = text(posting.title);
        const company = text(record(posting.postedCompany).name);
        if (!uuid || !title || !company) continue;
        const address = record(posting.address);
        const location = address.isOverseas === true && text(address.overseasCountry)
          ? text(address.overseasCountry)
          : 'Singapore';
        rows.push({
          externalId: uuid,
          title,
          url: `https://www.mycareersfuture.gov.sg/job/${encodeURIComponent(uuid)}`,
          company,
          location,
          remote: /remote/i.test(title),
          description: text(posting.description),
          publishedAt: fromIso(text(record(posting.metadata).newPostingDate)),
          salary: salaryFor(posting),
        });
      }
      if (postings.length < PAGE_SIZE) return { rows, partial: false };
    }
    return { rows, partial: true };
  },
);

export const INTERNATIONAL_PLATFORM_FEEDS: readonly FreehireFeed[] = [myCareersFutureFeed];
