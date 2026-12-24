import { stripControlChars } from '../freehire/jsonLdPosting';
import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import { asArray, fromIso, record, text, type JsonRecord } from '../jsonVacancyRecord';
import { sections, type PlatformRecord } from './build';

/** Страница вакансии с разметкой schema.org JobPosting: общий разбор Shine и XING. */
const SCRIPT = /<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;

function postingNode(value: unknown): JsonRecord | undefined {
  if (Array.isArray(value)) return value.map(postingNode).find(Boolean);
  if (!value || typeof value !== 'object') return undefined;
  const node = value as JsonRecord;
  return node['@type'] === 'JobPosting' ? node : postingNode(Object.values(node));
}

export function readPostingNode(html: string): JsonRecord | undefined {
  for (const match of html.matchAll(SCRIPT)) {
    try {
      const found = postingNode(JSON.parse(stripControlChars((match[1] ?? '').trim())));
      if (found) return found;
    } catch {
      // Битый блок разметки — читаются остальные.
    }
  }
  return undefined;
}

/** Описание длиннее этого — не объявление. */
const MAX_DESCRIPTION = 200_000;

/** Shine дописывает в конец текста `null`: снимается без регулярки с возвратами. */
function withoutTrailingNull(value: string): string {
  let out = value.slice(0, MAX_DESCRIPTION).trimEnd();
  while (out.endsWith('null') && !/\w/.test(out.charAt(out.length - 5))) {
    out = out.slice(0, -4).trimEnd();
  }
  return out;
}

export function postingSalary(node: JsonRecord): UnifiedVacancy['salary'] {
  const base = record(node.baseSalary);
  const value = record(base.value);
  const from = Number(value.minValue ?? base.minValue) || undefined;
  const to = Number(value.maxValue ?? base.maxValue) || undefined;
  const currency = text(base.currency);
  if (!currency || (!from && !to)) return undefined;
  const unit = text(value.unitText).toUpperCase();
  const period = ({ HOUR: 'hour', MONTH: 'month', YEAR: 'year' } as const)[unit as 'HOUR'];
  return {
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
    currency,
    ...(period ? { period } : {}),
  };
}

const place = (value: unknown): string => {
  const address = record(record(value).address);
  return [text(address.addressLocality), text(address.addressRegion), text(address.addressCountry)]
    .filter(Boolean)
    .join(', ');
};

const DAY_MS = 24 * 60 * 60_000;

/**
 * Дата без времени действует до конца дня в любом часовом поясе: истекшей считается через сутки
 * после конца этих суток по UTC.
 */
export function validThroughExpired(value: unknown, nowMs: number): boolean {
  const raw = text(value);
  const start = Date.parse(raw);
  if (!Number.isFinite(start)) return false;
  return (/^\d{4}-\d{2}-\d{2}$/.test(raw) ? start + 2 * DAY_MS : start) < nowMs;
}

export function postingRecord(
  html: string,
  input: { id: string; url: string; observedAt: string },
): PlatformRecord | undefined {
  const node = readPostingNode(html);
  if (!node) return undefined;
  if (validThroughExpired(node.validThrough, Date.parse(input.observedAt))) return undefined;
  const description = withoutTrailingNull(text(node.description));
  const full = sections([
    ['', description],
    ['Responsibilities', text(node.responsibilities)],
    ['Benefits', text(node.jobBenefits)],
  ]);
  const posted = text(node.datePosted);
  return {
    externalId: input.id,
    title: text(node.title),
    company: text(record(node.hiringOrganization).name),
    url: input.url,
    location: (asArray(node.jobLocation) ?? [node.jobLocation])
      .map(place)
      .filter(Boolean)
      .join('; '),
    remote: /telecommute/i.test(text(node.jobLocationType)) || undefined,
    summary: text(node.title),
    full: full || undefined,
    publishedAt: posted ? fromIso(posted) : input.observedAt,
    salary: postingSalary(node),
    employmentType:
      (asArray(node.employmentType) ?? [node.employmentType])
        .map(text)
        .filter(Boolean)
        .join(', ') || undefined,
  };
}
