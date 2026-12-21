/**
 * B906 PR3: значения, которые принимает сигнал открытия страницы. Всё, чего нет в списках, отбрасывается или
 * становится «прочим»: произвольный текст дальше этого файла не идёт.
 */
export const HIT_SECTIONS = ['home', 'blog', 'guides', 'tools', 'vacancies_list', 'vacancy_card', 'salaries', 'faq_support', 'legal', 'other'] as const;
export type HitSection = (typeof HIT_SECTIONS)[number];

/** Короткий список разрешённых меток utm_source; остальные метки не учитываются. */
export const UTM_SOURCES = [
  'google', 'yandex', 'bing', 'chatgpt', 'claude', 'perplexity', 'telegram', 'vk', 'linkedin', 'hh',
  'newsletter', 'email', 'habr', 'facebook', 'instagram', 'twitter', 'reddit', 'youtube',
] as const;
export type UtmSource = (typeof UTM_SOURCES)[number];

export const SOURCE_GROUPS = [
  'direct', 'google', 'yandex', 'search_other', 'ai_chatgpt', 'ai_claude', 'ai_perplexity', 'ai_other', 'social', 'site_other',
] as const;
export type SourceGroup = (typeof SOURCE_GROUPS)[number];

export const DEVICES = ['phone', 'tablet', 'desktop'] as const;
export type Device = (typeof DEVICES)[number];

const HOST = /^(?=.{3,100}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/u;
const OWN_HOST = /(?:^|\.)openqareer\.com$/u;

const MATCHERS: ReadonlyArray<readonly [SourceGroup, RegExp]> = [
  ['ai_chatgpt', /^(?:chatgpt\.com|chat\.openai\.com|openai\.com)$/u],
  ['ai_claude', /(?:^|\.)claude\.ai$/u],
  ['ai_perplexity', /(?:^|\.)perplexity\.ai$/u],
  ['ai_other', /^(?:gemini\.google\.com|copilot\.microsoft\.com|(?:www\.)?you\.com|phind\.com|poe\.com|(?:chat\.)?deepseek\.com|grok\.com|chat\.mistral\.ai|(?:www\.)?meta\.ai)$/u],
  ['google', /(?:^|\.)google\.[a-z]{2,3}(?:\.[a-z]{2})?$/u],
  ['yandex', /(?:^|\.)(?:yandex\.[a-z]{2,3}(?:\.[a-z]{2})?|ya\.ru)$/u],
  ['search_other', /(?:^|\.)(?:bing\.com|duckduckgo\.com|ecosia\.org|yahoo\.[a-z.]+|baidu\.com|search\.brave\.com|startpage\.com|go\.mail\.ru|rambler\.ru|seznam\.cz|qwant\.com|naver\.com|ask\.com)$/u],
  ['social', /(?:^|\.)(?:t\.me|telegram\.org|vk\.com|vk\.ru|facebook\.com|instagram\.com|linkedin\.com|lnkd\.in|x\.com|twitter\.com|t\.co|reddit\.com|youtube\.com|ok\.ru|threads\.net)$/u],
];

const SECOND_LEVEL = new Set(['co', 'com', 'org', 'net', 'gov', 'ac', 'edu']);

/** Домен без поддоменов (для «других сайтов»): последние два имени, три для co.uk и подобных. */
export function registrableDomain(host: string): string {
  const labels = host.split('.');
  const tail = labels.at(-1) ?? '';
  const take = tail.length === 2 && SECOND_LEVEL.has(labels.at(-2) ?? '') ? 3 : 2;
  return labels.slice(-take).join('.');
}

export interface ClassifiedSource {
  readonly group: SourceGroup;
  /** Только для «других сайтов»: домен без поддоменов. */
  readonly domain?: string;
}

/** `null` — переход изнутри сайта или имя хоста недопустимо. Пустой переход — прямой заход. */
export function classifyReferrerHost(rawHost: string | undefined): ClassifiedSource | null {
  if (!rawHost) return { group: 'direct' };
  const host = rawHost.toLowerCase();
  if (!HOST.test(host) || OWN_HOST.test(host)) return null;
  for (const [group, pattern] of MATCHERS) if (pattern.test(host)) return { group };
  return { group: 'site_other', domain: registrableDomain(host) };
}

export function sectionOrNull(value: unknown): HitSection | null {
  return typeof value === 'string' && (HIT_SECTIONS as readonly string[]).includes(value) ? (value as HitSection) : null;
}

export function utmOrNull(value: unknown): UtmSource | null {
  return typeof value === 'string' && (UTM_SOURCES as readonly string[]).includes(value) ? (value as UtmSource) : null;
}

export function deviceOf(userAgent: string): Device {
  if (/iPad|Tablet|Android(?!.*Mobile)/u.test(userAgent)) return 'tablet';
  return /Mobi|iPhone|iPod|Android/u.test(userAgent) ? 'phone' : 'desktop';
}
