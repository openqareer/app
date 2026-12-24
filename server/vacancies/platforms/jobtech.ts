import { asArray, fromIso, record, text } from '../jsonVacancyRecord';
import { mailto, platformVacancy, sections } from './build';
import type { PlatformPlan } from './partitionReader';
import { isoSeconds, splitWindow, type TimeWindow } from './timeWindows';

/**
 * JobTech (Arbetsförmedlingen, Platsbanken): открытый API `jobsearch.api.jobtechdev.se`, ключ не нужен.
 * `offset` не больше 2000, поэтому выдача режется отрезками даты публикации.
 */
const SEARCH = 'https://jobsearch.api.jobtechdev.se/search';
const PAGE = 100;
const MAX_OFFSET = 2_000;
const HISTORY_FROM = '2015-01-01T00:00:00Z';

const labels = (value: unknown): string =>
  (asArray(value) ?? []).map((item) => `- ${text(record(item).label)}`).join('\n');

/** `must_have`/`nice_to_have` — отдельные от текста списки требований. */
function requirements(value: unknown): string {
  const group = record(value);
  return ['skills', 'languages', 'work_experiences', 'education', 'education_level']
    .map((key) => labels(group[key]))
    .filter(Boolean)
    .join('\n');
}

function applyUrlOf(details: Record<string, unknown>): string | undefined {
  const url = text(details.url).trim();
  return /^https?:\/\//i.test(url) ? url : mailto(text(details.email));
}

export const jobtechPlan: PlatformPlan<TimeWindow, unknown> = {
  // Замер 24.12: выдача меняется во время чтения, поэтому снимает только карточка с 404.
  dropsByWalk: false,
  roots: (nowMs) => [{ from: HISTORY_FROM, to: isoSeconds(nowMs + 24 * 60 * 60_000) }],
  maxPerPartition: MAX_OFFSET + PAGE,
  split: splitWindow,
  losslessSplit: true,
  idOf: (item) => text(record(item).id),
  maxPages: MAX_OFFSET / PAGE + 1,
  pageDelayMs: 500,
  async readPage(client, window, page) {
    const url = new URL(SEARCH);
    // API принимает время без зоны (местное шведское).
    url.searchParams.set('published-after', window.from.replace('Z', ''));
    url.searchParams.set('published-before', window.to.replace('Z', ''));
    url.searchParams.set('limit', String(PAGE));
    url.searchParams.set('offset', String(page * PAGE));
    url.searchParams.set('sort', 'pubdate-desc');
    const payload = record(await client.getJson(url.toString()));
    const hits = asArray(payload.hits);
    if (!hits) throw new Error('vacancy_source_payload_unreadable: jobtech hits');
    return {
      items: hits,
      total: Number(record(payload.total).value) || 0,
      more: hits.length === PAGE && page * PAGE < MAX_OFFSET,
    };
  },
  async build(item, env) {
    const ad = record(item);
    const address = record(ad.workplace_address);
    const description = record(ad.description);
    const full = sections([
      ['', text(description.text_formatted) || text(description.text)],
      ['Arbetsgivaren', text(description.company_information)],
      ['Behov', text(description.needs)],
      ['Krav', text(description.requirements)],
      ['Villkor', text(description.conditions)],
      ['Måste ha', requirements(ad.must_have)],
      ['Meriterande', requirements(ad.nice_to_have)],
      ['Anställningsform', text(record(ad.employment_type).label)],
      ['Varaktighet', text(record(ad.duration).label)],
      ['Arbetstid', text(record(ad.working_hours_type).label)],
      ['Lön', text(ad.salary_description)],
      ['Sista ansökningsdag', text(ad.application_deadline).slice(0, 10)],
    ]);
    return platformVacancy(env, {
      externalId: text(ad.id),
      title: text(ad.headline),
      company: text(record(ad.employer).name),
      url: text(ad.webpage_url),
      location: [text(address.municipality), text(address.region), text(address.country)]
        .filter(Boolean)
        .join(', '),
      remote: /distans|remote/i.test(text(record(ad.workplace_model).label)),
      summary: full,
      full,
      publishedAt: fromIso(text(ad.publication_date)),
      employmentType: text(record(ad.employment_type).label) || undefined,
      applyUrl: applyUrlOf(record(ad.application_details)),
    });
  },
};
