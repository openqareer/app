import { htmlToFeedText } from '../../connectors/feedText';
import { platformVacancy, sections, silenceGuard } from './build';
import type { PlatformPlan } from './partitionReader';

/**
 * Saramin (Корея): список по 21 рубрике по 100 строк и тело вакансии из `view-detail`
 * (разбор как в saramin.go freehire). Страницу `relay/view` без Referer площадка подменяет чужой
 * вакансией — она не читается. Предел сайта 300 запросов в минуту; здесь не больше 120.
 */
const BASE = 'https://www.saramin.co.kr/zf_user/jobs';
const PAGE = 100;
const PAUSE_MS = 500;
/** Меньше — объявление целиком картинкой: текста у источника нет. */
const MIN_TEXT = 200;

export interface SaraminCard {
  readonly id: string;
  readonly title: string;
  readonly company: string;
  readonly place: string;
  readonly career: string;
  readonly education: string;
  readonly posted: string;
  readonly sectors: string;
}

const clean = (value: string): string => htmlToFeedText(value).replace(/\s+/g, ' ').trim();

const field = (block: string, pattern: RegExp): string => clean(pattern.exec(block)?.[1] ?? '');

export function readSaraminCards(page: string): SaraminCard[] {
  return page
    .split(/<div id="rec-(?=\d+" class="list_item)/)
    .slice(1)
    .map((block) => ({
      id: /^\d+/.exec(block)?.[0] ?? '',
      title: field(block, /id="rec_link_\d+"[^>]*?title="([^"]*)"/),
      company: field(block, /class="col company_nm">([\s\S]*?)<\/(?:a|span)>/),
      place: field(block, /class="work_place">([\s\S]*?)<\/p>/),
      career: field(block, /class="career">([\s\S]*?)<\/p>/),
      education: field(block, /class="education">([\s\S]*?)<\/p>/),
      posted: field(block, /class="deadlines">([\s\S]*?)<\/span>/),
      sectors: field(block, /class="job_sector">([\s\S]*?)<\/div>/),
    }));
}

/** `5일 전 등록` (дней назад), `3시간 전 등록`, `26/12/01 등록`. */
export function saraminDate(label: string, observedAt: string): string {
  const days = /(\d+)\s*일 전/.exec(label)?.[1];
  if (days) return new Date(Date.parse(observedAt) - Number(days) * 24 * 60 * 60_000).toISOString();
  const date = /(\d{2})\/(\d{2})\/(\d{2})/.exec(label);
  return date ? `20${date[1]}-${date[2]}-${date[3]}T00:00:00.000Z` : observedAt;
}

/** Тело объявления до первого скрипта страницы; короче порога — картинка без текста. */
export function saraminText(page: string): string {
  const start = page.indexOf('<div class="user_content"');
  if (start < 0) return '';
  const end = page.indexOf('<script', start);
  const body = htmlToFeedText(page.slice(start, end < 0 ? undefined : end)).trim();
  // Под картинкой площадка сама перечисляет отрасль, функции и адрес: это не текст объявления.
  const own = body.split(/(?:^|\n)업종\s/)[0] ?? '';
  return own.trim().length >= MIN_TEXT ? body : '';
}

const textless = new Set<string>();
const guard = silenceGuard();

export const saraminPlan: PlatformPlan<number, SaraminCard> = {
  // Отсутствие в рубрике не подтверждение: закрытие называет только карточка.
  dropsByWalk: false,
  roots: () => Array.from({ length: 21 }, (_, i) => 22 - i),
  maxPages: 1_000,
  pageDelayMs: PAUSE_MS,
  idOf: (card) => card.id,
  async readPage(client, category, page) {
    const html = await client.getText(
      `${BASE}/list/job-category?cat_mcls=${category}&page=${page + 1}&page_count=${PAGE}`,
    );
    if (!html.includes('default_list_wrap'))
      throw new Error('vacancy_source_payload_unreadable: saramin listing');
    const items = readSaraminCards(html);
    if (items.length === 0 && !html.includes('info_empty'))
      throw new Error('vacancy_source_payload_unreadable: saramin cards');
    const count = /class="total_count">\s*<em>([\d,]+)</.exec(html)?.[1];
    const total = Number(count?.replace(/,/g, '')) || undefined;
    return { items, total, more: items.length === PAGE };
  },
  async build(card, env) {
    if (!card.id || !card.title || !card.company || textless.has(card.id)) return undefined;
    const known = env.known(card.id);
    let full = known?.fullDescription;
    if (!full) {
      if (!env.takeDetail()) return 'defer';
      await env.client.pause(PAUSE_MS);
      try {
        const page = await env.client.getText(
          `${BASE}/relay/view-detail?rec_idx=${card.id}&rec_seq=0`,
        );
        full = saraminText(page) || undefined;
      } catch (error) {
        return guard.failed(error, env.detailFailed);
      }
      guard.answered();
      // Объявление картинкой: без текста не берётся и заново не открывается.
      if (!full) {
        textless.add(card.id);
        return undefined;
      }
    }
    return platformVacancy(env, {
      externalId: card.id,
      title: card.title,
      company: card.company,
      url: `${BASE}/relay/view?rec_idx=${card.id}`,
      location: [card.place, '대한민국'].filter(Boolean).join(', '),
      summary: sections([
        ['직무', card.sectors],
        ['경력', card.career],
        ['학력', card.education],
      ]),
      full,
      publishedAt: known?.publishedAt ?? saraminDate(card.posted, env.context.observedAt),
    });
  },
};
