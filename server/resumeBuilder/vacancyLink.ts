import { knownAtsAddress } from '../../shared/atsForm';
import { parseVacancyPath } from '../../shared/vacancyCatalogRoutes';
import { atsAddress } from '../domain/applyTarget/applyAddress';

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

interface BoardPattern {
  readonly prefix: string;
  /** Matched against `host/path`; groups are the board name and the vacancy number. */
  readonly address: RegExp;
}

/** Boards whose links vary (title tail, language) while the board and the number stay. */
const BOARDS: readonly BoardPattern[] = [
  {
    prefix: 'ats-smartrecruiters-',
    address: /^jobs\.smartrecruiters\.com\/([\w-]+)\/(\d{6,})(?:-[^/]*)?\/?$/iu,
  },
  {
    prefix: 'ats-dayforce-',
    address:
      /^jobs\.dayforcehcm\.com\/(?:[a-z]{2}-[a-z]{2}\/)?([\w-]+\/[\w-]+)\/jobs\/(\d+)(?:\/|$)/iu,
  },
  { prefix: 'ats-breezy-', address: /^([\w-]+)\.breezy\.hr\/p\/([0-9a-f]{12})(?:[-/]|$)/iu },
  {
    prefix: 'ats-workable-',
    address: /^apply\.workable\.com\/([\w-]+)\/j\/([0-9A-Z]{10})(?:\/|$)/iu,
  },
  {
    prefix: 'ats-zohorecruit-',
    address: /^([\w-]+\.zohorecruit\.[a-z.]+)\/jobs\/Careers\/(\d+)(?:\/|$)/iu,
  },
];

/**
 * B1018: pool ids of a vacancy whose link carries the board and the number, so the lookup is by
 * primary key. The board name is typed in any case, the pool keeps the one it was added with.
 */
export function boardIdsFromVacancyLink(raw: string): readonly string[] {
  const url = httpUrl(raw);
  if (!url) return [];
  for (const { prefix, address } of BOARDS) {
    const match = address.exec(`${url.hostname}${url.pathname}`);
    if (!match) continue;
    const [board, job] = [match[1]!, match[2]!];
    return [...new Set([board, board.toLowerCase()])].map((name) => `${prefix}${name}:${job}`);
  }
  return [];
}

/**
 * B1018: addresses under which the catalogue may hold a vacancy of a known platform. A cluster
 * keeps each address of its records as an indexed key, so no platform needs its own parsing here.
 */
export function catalogAddressesFromLink(raw: string): readonly string[] {
  const known = knownAtsAddress(raw.trim());
  if (!known) return [];
  const url = new URL(known.url);
  const paylocity =
    url.hostname === 'recruiting.paylocity.com' &&
    /^\/recruiting\/jobs\/(?:details|apply)\/(\d+)/iu.exec(url.pathname);
  if (paylocity) return [`${url.origin}/Recruiting/Jobs/Details/${paylocity[1]}`];
  // A board's own page is not a vacancy.
  if (url.pathname.split('/').filter(Boolean).length < 2) return [];
  const plain = `${url.origin}${url.pathname.replace(/\/$/u, '')}`;
  const posting = atsAddress(raw.trim())?.url;
  return [...new Set([plain, `${plain}/`, ...(posting ? [posting] : [])])];
}
