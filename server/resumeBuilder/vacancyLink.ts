import { parseVacancyPath } from '../../shared/vacancyCatalogRoutes';

/**
 * B567: the pool id a vacancy link maps to without reading the pool. hh.ru
 * and LinkedIn records are keyed by the platform's own vacancy number (≈71 %
 * of the pool on 27.10.2026), so the lookup is one primary-key read. Other
 * links are not searched: a URL scan of the 1.1 M-row index takes ~0.6 s of
 * the event loop on prod.
 */
export function poolIdFromVacancyLink(raw: string): string | undefined {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return undefined;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined;
  const host = url.hostname.toLowerCase();
  if (host === 'hh.ru' || host.endsWith('.hh.ru')) {
    const match = /^\/vacancy\/(\d{4,12})\/?$/u.exec(url.pathname);
    return match ? `src-hh-search:${match[1]}` : undefined;
  }
  if (host === 'linkedin.com' || host.endsWith('.linkedin.com')) {
    const view = /^\/jobs\/view\/(?:[^/]*-)?(\d{6,14})\/?$/u.exec(url.pathname);
    const current = url.searchParams.get('currentJobId');
    const id = view?.[1] ?? (current && /^\d{6,14}$/u.test(current) ? current : undefined);
    return id ? `src-linkedin-guest:${id}` : undefined;
  }
  return undefined;
}

function httpUrl(raw: string): URL | undefined {
  try {
    const url = new URL(raw.trim());
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : undefined;
  } catch {
    return undefined;
  }
}

/** B1018: the key of our own public card, in any language of the site (`/de/vacancies/job/…`). */
export function catalogKeyFromLink(raw: string): string | undefined {
  const url = httpUrl(raw);
  const host = url?.hostname.toLowerCase();
  if (!url || (host !== 'openqareer.com' && host !== 'www.openqareer.com')) return undefined;
  const path = url.pathname.replace(/^\/[a-z]{2}(?:-[a-z]{2})?(?=\/)/iu, '');
  return parseVacancyPath(path)?.toLowerCase() ?? undefined;
}

/** The board name is typed in any case, the pool keeps the one it was added with. */
function boardRecordIds(prefix: string, board: string, job: string): readonly string[] {
  return [...new Set([board, board.toLowerCase()])].map((name) => `${prefix}${name}:${job}`);
}

/**
 * B1018: pool ids of a SmartRecruiters or Dayforce vacancy. Both carry the board and the vacancy
 * number in the address, so the lookup is by primary key; an unknown one is read as a page.
 */
export function boardIdsFromVacancyLink(raw: string): readonly string[] {
  const url = httpUrl(raw);
  if (!url) return [];
  const host = url.hostname.toLowerCase();
  if (host === 'jobs.smartrecruiters.com') {
    const match = /^\/([\w-]+)\/(\d{6,})(?:-[^/]*)?\/?$/u.exec(url.pathname);
    return match ? boardRecordIds('ats-smartrecruiters-', match[1]!, match[2]!) : [];
  }
  if (host === 'jobs.dayforcehcm.com') {
    const match = /^\/(?:[a-z]{2}-[a-z]{2}\/)?([\w-]+\/[\w-]+)\/jobs\/(\d+)\/?$/iu.exec(
      url.pathname,
    );
    return match ? boardRecordIds('ats-dayforce-', match[1]!, match[2]!) : [];
  }
  return [];
}
