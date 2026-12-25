import { htmlToFeedText } from '../../connectors/feedText';
import { fromLooseDate, numeric } from '../jsonVacancyRecord';
import { isCancelled, platformVacancy, sections, worthDetail } from './build';
import type { PlatformPlan } from './partitionReader';

/**
 * Job Bank (Канада, jobbank.gc.ca): открытого API с текстом нет, читаются выдача и страница вакансии.
 * robots.txt: только `Crawl-delay: 5` — клиент лент держит эту паузу сам.
 * Адрес отклика площадка раскрывает лишь отправкой формы, поэтому отклик ведёт на страницу вакансии.
 */
const BASE = 'https://www.jobbank.gc.ca';

export interface JobBankCard {
  readonly id: string;
  readonly title: string;
  readonly company: string;
  readonly location: string;
  readonly date: string;
}

const clean = (value: string): string => htmlToFeedText(value).replace(/\s+/g, ' ').trim();

const field = (block: string, pattern: RegExp): string => clean(pattern.exec(block)?.[1] ?? '');

export function readJobBankCards(page: string): JobBankCard[] {
  const out: JobBankCard[] = [];
  for (const block of page.split(/<article\b/i).slice(1)) {
    const id = /\/jobsearch\/jobposting\/(\d+)/.exec(block)?.[1];
    if (!id) continue;
    out.push({
      id,
      title: field(block, /class="noctitle"[^>]*>([\s\S]*?)<\/span>/i),
      company: field(block, /class="business"[^>]*>([\s\S]*?)<\/li>/i),
      location: field(block, /class="location"[^>]*>([\s\S]*?)<\/li>/i).replace(
        /^Location\s*/i,
        '',
      ),
      date: field(block, /class="date"[^>]*>([\s\S]*?)<\/li>/i),
    });
  }
  return out;
}

/**
 * Перепечатки с чужих сайтов: у площадки только обрезанный текст и ссылка на оригинал. Без полного
 * текста такая вакансия не берётся; номер помнится, чтобы не открывать страницу каждый обход.
 */
const external = new Set<string>();

/** Весь блок JobPosting от «Job details» до «Advertised until»: все разделы без служебного меню. */
export function readJobBankDetail(page: string): {
  full: string;
  salary?: { from: number; to?: number; period?: 'hour' | 'year' };
} {
  const start = page.indexOf('typeof="JobPosting"');
  if (start < 0) return { full: '' };
  // Блок отклика с формой; перед ним «Who can apply» — он нужен.
  const end = page.indexOf('id="applynow"', start);
  const from = page.lastIndexOf('<h2 class="subtitle">', end < 0 ? page.length : end);
  const body = page.slice(
    from > start ? from : start,
    end < 0 ? undefined : page.lastIndexOf('<div', end),
  );
  const deadline = /property="validThrough">\s*([\d-]+)/.exec(page)?.[1];
  const min = numeric(/property="minValue" content="([\d.]+)"/.exec(page)?.[1]);
  const max = numeric(/property="maxValue" content="([\d.]+)"/.exec(page)?.[1]);
  const unit = /property="unitText"[^>]*>\s*(HOUR|YEAR)/.exec(page)?.[1];
  return {
    full: sections([
      ['', body.replace(/<span class="hidden" property="description">[\s\S]*?<\/span>/, '')],
      ['Advertised until', deadline],
    ]),
    ...(min === undefined
      ? {}
      : {
          salary: {
            from: min,
            ...(max ? { to: max } : {}),
            ...(unit ? { period: unit === 'HOUR' ? ('hour' as const) : ('year' as const) } : {}),
          },
        }),
  };
}

export const jobBankPlan: PlatformPlan<'all', JobBankCard> = {
  // Список не сверяется с закрытием: вакансию снимает только ответ её страницы.
  dropsByWalk: false,
  roots: () => ['all'],
  maxPages: 3_000,
  idOf: (card) => card.id,
  pageDelayMs: 5_000,
  async readPage(client, _partition, page) {
    const html = await client.getText(`${BASE}/jobsearch/jobsearch?sort=D&page=${page + 1}`);
    const items = readJobBankCards(html);
    if (items.length === 0 && page === 0)
      throw new Error('vacancy_source_payload_unreadable: jobbank results');
    const count = /id="results-count">\s*([\d,]+)/.exec(html)?.[1];
    return { items, total: numeric(count?.replace(/,/g, '')), more: items.length > 0 };
  },
  async build(card, env) {
    if (external.has(card.id)) return undefined;
    const published = fromLooseDate(card.date);
    const url = `${BASE}/jobsearch/jobposting/${card.id}`;
    let full = env.known(card.id)?.fullDescription;
    let salary = env.known(card.id)?.salary;
    if (!full && worthDetail(published)) {
      if (!env.takeDetail()) return 'defer';
      try {
        const html = await env.client.getText(url);
        if (html.includes('id="externalJobLink"')) {
          external.add(card.id);
          return undefined;
        }
        const detail = readJobBankDetail(html);
        full = detail.full || undefined;
        salary = detail.salary ? { ...detail.salary, currency: 'CAD' } : salary;
      } catch (error) {
        if (isCancelled(error)) throw error;
        // Страница не открылась: следующий обход.
        env.detailFailed();
      }
    }
    return platformVacancy(env, {
      externalId: card.id,
      title: card.title,
      company: card.company,
      url,
      location: [card.location, 'Canada'].filter(Boolean).join(', '),
      summary: card.title,
      full,
      publishedAt: published,
      salary,
    });
  },
};
