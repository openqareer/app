import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { buildJsonVacancy, fromIso, fromLooseDate } from './jsonVacancyRecord';
import { workdayPublicUrl } from './jsonSourceAdapters';
import { workdaySiteExternalId } from './workdayExternalId';
import { parseDouCompanyVacanciesHtml } from './douVacanciesAdapter';
import { withRequestTimeout } from './requestTimeout';
// SSRF: адреса досок берутся со страницы сайта, поэтому каждый fetch модуля проверяемый.
import { publicFetch as fetch } from '../connectors/publicFetch';
import { fetchWithStealthFallback } from './jobspyAdapters';
import {
  IGNORE_TITLE_REGEX,
  cleanDescription,
  cleanText,
  extractComeetJobs,
  extractTildaCardJobs,
  resolveUrl,
  type ExtractedRawJob,
} from './corporateHtmlWidgets';
import {
  corporateQualityError,
  gateCorporateVacancies,
  type CorporateQualityVerdict,
} from './corporateSourceQuality';
import { readTeamtailorCard } from './teamtailorCards';
import { hasScriptPageSigns } from './scriptPageSigns';
import type { RenderScriptPage } from './scriptPageRenderer';
import { siteRobots } from './publicSiteFetch';
import { fetchCorporateHtml, readCorporateHtml } from './corporatePage';
import { markPartialReading } from './partialReading';
import {
  coveredByFeed,
  readTeamtailorFeed,
  teamtailorFeedUrl,
  type TeamtailorFeed,
} from './teamtailorFeed';

const CORPORATE_FETCH_TIMEOUT_MS = 15_000;
/** B761: срок на запрос вместе с телом; крупная доска или страница читается дольше заголовков. */
const CORPORATE_READ_TIMEOUT_MS = 45_000;

/** JSON доски под одним сроком на запрос и тело; отказ доски — ошибка, а не пустой список. */
function fetchAtsJson(url: string, init?: RequestInit): ReturnType<Response['json']> {
  return withRequestTimeout(CORPORATE_READ_TIMEOUT_MS, async (signal) => {
    const res = await fetch(url, { ...init, signal });
    if (!res.ok) throw new Error(`vacancy_source_unreachable: ${res.status}`);
    return res.json();
  });
}

function extractStringValue(val: unknown): string {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    return String(obj.rendered || obj.en || obj.name || obj.title || obj.text || '');
  }
  return String(val);
}

function parseJsonLdLocation(jobLocation: unknown): string {
  if (typeof jobLocation === 'object' && jobLocation !== null) {
    const loc = jobLocation as Record<string, unknown>;
    const address = (loc.address || {}) as Record<string, unknown>;
    return [address.addressLocality, address.addressRegion, address.addressCountry]
      .map((p) => (typeof p === 'string' ? p : ''))
      .filter(Boolean)
      .join(', ');
  }
  return typeof jobLocation === 'string' ? jobLocation : '';
}

function parseJsonLdJobItem(
  item: Record<string, unknown>,
  baseUrl: string,
): ExtractedRawJob | null {
  const type = String(item['@type'] || '');
  if (!/JobPosting/i.test(type)) return null;

  const title = cleanText(String(item.title || ''));
  if (!title || IGNORE_TITLE_REGEX.test(title)) return null;

  const url = String(item.url || item.sameAs || baseUrl);
  const resolved = resolveUrl(url, baseUrl);
  const location = parseJsonLdLocation(item.jobLocation);
  const isRemote =
    /remote/i.test(location) ||
    /remote/i.test(title) ||
    /telecommute/i.test(String(item.jobLocationType || ''));

  const desc = cleanDescription(String(item.description || title));
  const ident = item.identifier;
  const identValue =
    typeof ident === 'object' && ident !== null
      ? String((ident as Record<string, unknown>).value || '')
      : typeof ident === 'string'
        ? ident
        : '';
  const extId = identValue || resolved.replace(/[^a-zA-Z0-9_-]/g, '_').slice(-40);

  return {
    externalId: extId,
    title,
    url: resolved,
    location: location || undefined,
    isRemote,
    description: desc,
    publishedAt: item.datePosted ? String(item.datePosted) : undefined,
  };
}

/**
 * Стратегия 1: разбор Schema.org / JSON-LD JobPosting (Google Jobs standard).
 */
export function extractJsonLdJobs(html: string, baseUrl: string): ExtractedRawJob[] {
  const jobs: ExtractedRawJob[] = [];
  const scriptRegex =
    /<script\b[^>]*type=['"]application\/ld\+json['"][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;

  while ((match = scriptRegex.exec(html)) !== null) {
    const content = match[1]?.trim();
    if (!content) continue;

    try {
      const parsed = JSON.parse(content);
      const items = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed['@graph'])
          ? parsed['@graph']
          : [parsed];

      for (const item of items) {
        if (!item || typeof item !== 'object') continue;
        const job = parseJsonLdJobItem(item as Record<string, unknown>, baseUrl);
        if (job) jobs.push(job);
      }
    } catch {
      // Игнорируем невалидный JSON
    }
  }

  return jobs;
}

function parseNextDataItem(item: unknown, baseUrl: string): ExtractedRawJob | null {
  if (!item || typeof item !== 'object') return null;
  const rec = item as Record<string, unknown>;
  const rawTitle = extractStringValue(rec.title || rec.name || rec.jobTitle || '');
  const maybeTitle = cleanText(rawTitle);
  const maybeSlug = String(rec.slug || rec.url || rec.link || rec.id || '');
  if (
    !maybeTitle ||
    maybeTitle.includes('[object Object]') ||
    (!maybeSlug && !rec.id) ||
    IGNORE_TITLE_REGEX.test(maybeTitle)
  ) {
    return null;
  }
  const fullUrl = maybeSlug.startsWith('http')
    ? maybeSlug
    : resolveUrl(maybeSlug.startsWith('/') ? maybeSlug : `/jobs/${maybeSlug}`, baseUrl);
  const loc = String(rec.location || rec.city || rec.locationName || '');
  return {
    externalId: String(rec.id || rec.slug || fullUrl.slice(-32)),
    title: cleanText(maybeTitle),
    url: fullUrl,
    location: loc || undefined,
    isRemote: /remote/i.test(loc) || /remote/i.test(maybeTitle),
    description: cleanDescription(String(rec.description || rec.content || maybeTitle)),
  };
}

/**
 * Стратегия 2: разбор Next.js __NEXT_DATA__
 */
export function extractNextDataJobs(html: string, baseUrl: string): ExtractedRawJob[] {
  const match = /<script\b[^>]*id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i.exec(html);
  if (!match?.[1]) return [];

  try {
    const data = JSON.parse(match[1]);
    const props = data?.props?.pageProps;
    if (!props || typeof props !== 'object') return [];

    const jobs: ExtractedRawJob[] = [];
    const searchInObject = (obj: unknown, depth = 0) => {
      if (depth > 8 || !obj || typeof obj !== 'object') return;
      if (Array.isArray(obj)) {
        for (const item of obj) {
          const job = parseNextDataItem(item, baseUrl);
          if (job) jobs.push(job);
        }
        return;
      }
      for (const [key, val] of Object.entries(obj as Record<string, unknown>)) {
        if (/jobs|vacancies|openings|positions|dataMap|data|items/i.test(key)) {
          searchInObject(val, depth + 1);
        }
      }
    };

    searchInObject(props);
    return jobs;
  } catch {
    return [];
  }
}

/** Кнопка «Показать ещё»: ведёт на продолжение списка, а не на вакансию. */
const MORE_BUTTON = /\/(?:show|load)[_-]more\/?(?:[?#]|$)/i;
const MORE_BUTTON_LINK = /href=['"][^"']*\/(?:show|load)[_-]more\/?(?:[?#][^"']*)?['"]/i;

/** iCIMS: поиск, вход и заставка лежат рядом с вакансиями (`/jobs/<номер>/…`), но это не они. */
const ICIMS_SERVICE_PAGE =
  /^https?:\/\/[^/]+\.icims\.com\/jobs\/(?:search|intro|login|dashboard)(?:[/?#]|$)/i;

const linkExternalId = (url: string): string => url.replace(/[^a-zA-Z0-9_-]/g, '_').slice(-40);

/**
 * Стратегия 3: Семантический разбор ссылок на вакансии в HTML
 */
export function extractSemanticHtmlJobs(html: string, baseUrl: string): ExtractedRawJob[] {
  const jobs: ExtractedRawJob[] = [];
  const seenUrls = new Set<string>();

  const linkRegex =
    /<a\b([^>]*href=['"]([^"']*(?:\/job\/|\/jobs\/|\/vacancy\/|\/vacancies\/|\/position\/|\/positions\/|\/opening\/|\/openings\/)[^"']*)['"][^>]*)>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;

  while ((match = linkRegex.exec(html)) !== null) {
    const href = match[2];
    const innerHtml = match[3];
    if (!href || !innerHtml) continue;

    const fullUrl = resolveUrl(href, baseUrl);
    if (seenUrls.has(fullUrl)) continue;

    if (MORE_BUTTON.test(fullUrl) || ICIMS_SERVICE_PAGE.test(fullUrl)) continue;
    if (/glassdoor\.com|indeed\.com|linkedin\.com|hh\.ru|superjob\.ru|habr\.com/i.test(fullUrl)) {
      continue;
    }

    const teamtailor = readTeamtailorCard(innerHtml);
    let title = teamtailor?.title ?? cleanText(innerHtml);
    const headingMatch = innerHtml.match(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i);
    if (!teamtailor && headingMatch?.[1]) {
      title = cleanText(headingMatch[1]);
    }

    if (!title || title.length < 3 || title.length > 120 || IGNORE_TITLE_REGEX.test(title)) {
      continue;
    }

    seenUrls.add(fullUrl);
    const extId = linkExternalId(fullUrl);

    jobs.push({
      externalId: extId,
      title,
      url: fullUrl,
      ...(teamtailor?.location ? { location: teamtailor.location } : {}),
      isRemote: teamtailor ? teamtailor.mode === 'remote' : /remote/i.test(title),
      description: title,
    });
  }

  if (jobs.length === 0) {
    const comeet = extractComeetJobs(html, baseUrl);
    if (comeet.length > 0) return comeet;
    const tilda = extractTildaCardJobs(html, baseUrl);
    if (tilda.length > 0) return tilda;
  }

  return jobs;
}

export function extractCareerPageLinks(html: string, baseUrl: string): string[] {
  let base: URL;
  try {
    base = new URL(baseUrl);
  } catch {
    return [];
  }
  const baseHost = base.hostname.toLowerCase().replace(/^www\./, '');
  const links = new Map<string, { url: string; rank: number }>();
  const anchor = /<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  for (const match of html.matchAll(anchor)) {
    const href = (match[1] ?? '').replace(/&amp;/g, '&').trim();
    const label = cleanText(match[2] ?? '');
    let url: URL;
    try {
      url = new URL(href, base);
    } catch {
      continue;
    }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') continue;
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    const sameSite =
      host === baseHost ||
      host.endsWith('.' + baseHost) ||
      baseHost.endsWith('.' + host);
    if (!sameSite) continue;
    const cue = url.pathname + ' ' + label;
    if (!/(?:career|jobs?|vacan(?:cy|cies)|employment|join[-\s]?us|work[-\s]?with[-\s]?us|opportunit(?:y|ies))/i.test(cue)) continue;
    url.search = '';
    url.hash = '';
    const path = url.pathname.toLowerCase();
    const rank = /jobs?/.test(path) ? 0 : /career/.test(path) ? 1 : 2;
    const resolved = url.toString();
    const prior = links.get(resolved);
    if (!prior || rank < prior.rank) links.set(resolved, { url: resolved, rank });
  }
  return [...links.values()]
    .sort((a, b) => a.rank - b.rank)
    .map((item) => item.url);
}

export {
  detectEmbeddedAts,
  type DetectedAts,
  type DetectedAtsProvider,
} from './embeddedAtsDetector';
import { detectEmbeddedAts, type DetectedAts } from './embeddedAtsDetector';
import { fetchPageText } from '../companyDirectory/curation/adminUrl';
import { fetchEmbeddedAtsBoard } from './embeddedAtsBoardFetch';
import { extractAshbyBoardJobs } from './ashbyBoardPage';

async function fetchWorkdayAts(
  ats: DetectedAts,
  source: VacancySourceConfig,
  observedAt: string,
): Promise<UnifiedVacancy[]> {
  const json = await fetchAtsJson(ats.endpointUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ appliedFacets: {}, limit: 20, offset: 0, searchText: '' }),
  });
  if (!json) return [];
  const postings = json.jobPostings || [];
  if (!Array.isArray(postings) || postings.length === 0) return [];
  // Берётся только первая страница из 20; `total` называет, сколько вакансий на доске.
  const truncated = Number(json.total) > postings.length;
  const vacancies = postings.map((job: Record<string, unknown>) => {
    const extId = workdaySiteExternalId(job);
    const title = String(job.title || 'Specialist');
    const relPath = String(job.externalPath || '');
    // B878: без имени доски адрес Workday всегда отвечает 404 (darktrace, accenture).
    const jobUrl = workdayPublicUrl(ats.endpointUrl, relPath);
    const location = Array.isArray(job.locationsText)
      ? job.locationsText.join(', ')
      : String(job.locationsText || '');

    return buildJsonVacancy({
      sourceId: source.id,
      context: { observedAt, sourceName: `${source.name} (Workday)`, sourceUrl: jobUrl },
      externalId: extId || jobUrl.slice(-32),
      title,
      company: source.name,
      location: location || undefined,
      isRemote: /remote/i.test(location) || /remote/i.test(title),
      description: title,
      skills: [],
      url: jobUrl,
      publishedAt: observedAt,
    });
  });
  if (truncated) markPartialReading(vacancies);
  return vacancies;
}

async function fetchGreenhouseAts(
  ats: DetectedAts,
  source: VacancySourceConfig,
  observedAt: string,
): Promise<UnifiedVacancy[]> {
  const ghUrl = ats.endpointUrl.includes('?') ? ats.endpointUrl : `${ats.endpointUrl}?content=true`;
  const json = await fetchAtsJson(ghUrl);
  if (!json) return [];
  const jobs = json.jobs || [];
  if (!Array.isArray(jobs) || jobs.length === 0) return [];
  return jobs.map((job: Record<string, unknown>) => {
    const title = cleanText(String(job.title || ''));
    const extId = String(job.id || '');
    const jobUrl = String(job.absolute_url || '');
    const loc =
      typeof job.location === 'object' && job.location !== null
        ? String((job.location as Record<string, unknown>).name || '')
        : '';
    const desc = cleanDescription(String(job.content || title));

    return buildJsonVacancy({
      sourceId: source.id,
      context: { observedAt, sourceName: `${source.name} (Greenhouse)`, sourceUrl: jobUrl },
      externalId: extId,
      title,
      company: source.name,
      location: loc || undefined,
      isRemote: /remote/i.test(loc) || /remote/i.test(title),
      description: desc,
      skills: [],
      url: jobUrl,
      publishedAt: String(job.updated_at || observedAt),
    });
  });
}

async function fetchAshbyAts(
  ats: DetectedAts,
  source: VacancySourceConfig,
  observedAt: string,
): Promise<UnifiedVacancy[]> {
  const json = await fetchAtsJson(ats.endpointUrl);
  if (!json) return [];
  const jobs = json.jobs || [];
  if (!Array.isArray(jobs) || jobs.length === 0) return [];
  return jobs.map((job: Record<string, unknown>) => {
    const title = cleanText(String(job.title || ''));
    const extId = String(job.id || '');
    const jobUrl = String(job.jobUrl || job.applyUrl || `${source.targetUrl}#${extId}`);
    const loc = String(job.location || '');
    const isRemote = Boolean(job.isRemote) || /remote/i.test(loc) || /remote/i.test(title);
    const desc = cleanDescription(String(job.descriptionPlain || job.descriptionHtml || title));

    return buildJsonVacancy({
      sourceId: source.id,
      context: { observedAt, sourceName: `${source.name} (Ashby)`, sourceUrl: jobUrl },
      externalId: extId,
      title,
      company: source.name,
      location: loc || undefined,
      isRemote,
      description: desc,
      skills: [],
      url: jobUrl,
      publishedAt: String(job.publishedAt || observedAt),
    });
  });
}

async function fetchLeverAts(
  ats: DetectedAts,
  source: VacancySourceConfig,
  observedAt: string,
): Promise<UnifiedVacancy[]> {
  const jobs = await fetchAtsJson(ats.endpointUrl);
  if (!Array.isArray(jobs) || jobs.length === 0) return [];
  return jobs.map((job: Record<string, unknown>) => {
    const title = cleanText(String(job.text || ''));
    const extId = String(job.id || '');
    const jobUrl = String(job.hostedUrl || job.applyUrl || `${source.targetUrl}#${extId}`);
    const cats =
      job.categories && typeof job.categories === 'object'
        ? (job.categories as Record<string, unknown>)
        : {};
    const loc = String(cats.location || '');
    const isRemote = /remote/i.test(loc) || /remote/i.test(title);
    const descBody = String(job.descriptionPlain || job.description || '');
    const lists = Array.isArray(job.lists)
      ? job.lists
          .map(
            (l: Record<string, unknown>) =>
              `${cleanText(String(l.text || ''))}:\n${cleanDescription(String(l.content || ''))}`,
          )
          .join('\n\n')
      : '';
    const fullDesc = [descBody, lists].filter(Boolean).join('\n\n') || title;
    const desc = cleanDescription(fullDesc);

    return buildJsonVacancy({
      sourceId: source.id,
      context: { observedAt, sourceName: `${source.name} (Lever)`, sourceUrl: jobUrl },
      externalId: extId,
      title,
      company: source.name,
      location: loc || undefined,
      isRemote,
      description: desc,
      skills: [],
      url: jobUrl,
      publishedAt: job.createdAt ? fromLooseDate(job.createdAt) : observedAt,
    });
  });
}

async function fetchWorkableAts(
  ats: DetectedAts,
  source: VacancySourceConfig,
  observedAt: string,
): Promise<UnifiedVacancy[]> {
  const json = await fetchAtsJson(ats.endpointUrl);
  if (!json) return [];
  const jobs = json.jobs || [];
  if (!Array.isArray(jobs) || jobs.length === 0) return [];
  return jobs.map((job: Record<string, unknown>) => {
    const title = cleanText(String(job.title || ''));
    const extId = String(job.shortcode || job.id || '');
    const jobUrl = String(job.url || job.shortlink || `${source.targetUrl}#${extId}`);
    const loc = [job.city, job.region, job.country].filter(Boolean).join(', ');
    const isRemote = Boolean(job.telecommuting) || /remote/i.test(loc) || /remote/i.test(title);
    const descParts = [job.description, job.requirements, job.benefits].filter(Boolean).map(String);
    const desc = cleanDescription(descParts.join('\n\n') || title);

    return buildJsonVacancy({
      sourceId: source.id,
      context: { observedAt, sourceName: `${source.name} (Workable)`, sourceUrl: jobUrl },
      externalId: extId,
      title,
      company: source.name,
      location: loc || undefined,
      isRemote,
      description: desc,
      skills: [],
      url: jobUrl,
      publishedAt: String(job.published_on || job.created_at || observedAt),
    });
  });
}

async function fetchRecruiteeAts(
  ats: DetectedAts,
  source: VacancySourceConfig,
  observedAt: string,
): Promise<UnifiedVacancy[]> {
  const json = await fetchAtsJson(ats.endpointUrl);
  if (!json) return [];
  const offers = json.offers || [];
  if (!Array.isArray(offers) || offers.length === 0) return [];
  return offers.map((job: Record<string, unknown>) => {
    const title = cleanText(String(job.title || ''));
    const extId = String(job.id || job.slug || '');
    const jobUrl = String(
      job.careers_url || job.careers_apply_url || `${source.targetUrl}#${extId}`,
    );
    const loc = String(job.location || job.city || '');
    const isRemote = Boolean(job.remote) || /remote/i.test(loc) || /remote/i.test(title);
    const descParts = [job.description, job.requirements].filter(Boolean).map(String);
    const desc = cleanDescription(descParts.join('\n\n') || title);

    return buildJsonVacancy({
      sourceId: source.id,
      context: { observedAt, sourceName: `${source.name} (Recruitee)`, sourceUrl: jobUrl },
      externalId: extId,
      title,
      company: source.name,
      location: loc || undefined,
      isRemote,
      description: desc,
      skills: [],
      url: jobUrl,
      publishedAt: job.published_at ? fromLooseDate(String(job.published_at)) : observedAt,
    });
  });
}

async function fetchSmartRecruitersDetail(orgId: string, extId: string): Promise<string> {
  try {
    const json = await fetchAtsJson(
      `https://api.smartrecruiters.com/v1/companies/${orgId}/postings/${extId}`,
    );
    if (!json) return '';
    const sections =
      json.jobAd && typeof json.jobAd === 'object'
        ? (json.jobAd.sections as Record<string, unknown>)
        : {};
    return ['companyDescription', 'jobDescription', 'qualifications', 'additionalInformation']
      .map((k) => {
        const sec = sections[k] as Record<string, unknown> | undefined;
        if (!sec?.text) return '';
        const body = cleanDescription(String(sec.text));
        const head = cleanText(String(sec.title || ''));
        return head && body ? `${head}\n${body}` : body;
      })
      .filter(Boolean)
      .join('\n\n');
  } catch {
    return '';
  }
}

async function fetchSmartRecruitersAts(
  ats: DetectedAts,
  source: VacancySourceConfig,
  observedAt: string,
): Promise<UnifiedVacancy[]> {
  const json = await fetchAtsJson(ats.endpointUrl);
  if (!json) return [];
  const content = json.content || [];
  if (!Array.isArray(content) || content.length === 0) return [];
  const results: UnifiedVacancy[] = [];
  for (const job of content) {
    const title = cleanText(String(job.name || ''));
    const extId = String(job.id || '');
    const jobUrl = `https://jobs.smartrecruiters.com/${ats.orgId}/${extId}`;
    const locObj =
      job.location && typeof job.location === 'object'
        ? (job.location as Record<string, unknown>)
        : {};
    const loc = [locObj.city, locObj.region, locObj.country].filter(Boolean).join(', ');
    const isRemote = Boolean(locObj.remote) || /remote/i.test(loc) || /remote/i.test(title);
    let desc = title;
    if (ats.orgId && extId) {
      const detail = await fetchSmartRecruitersDetail(ats.orgId, extId);
      if (detail) desc = detail;
    }
    results.push(
      buildJsonVacancy({
        sourceId: source.id,
        context: { observedAt, sourceName: `${source.name} (SmartRecruiters)`, sourceUrl: jobUrl },
        externalId: extId,
        title,
        company: source.name,
        location: loc || undefined,
        isRemote,
        description: desc,
        skills: [],
        url: jobUrl,
        publishedAt: String(job.releasedDate || observedAt),
      }),
    );
  }
  return results;
}

async function fetchFromAtsProvider(
  ats: DetectedAts,
  source: VacancySourceConfig,
  observedAt: string,
  html?: string,
): Promise<UnifiedVacancy[]> {
  switch (ats.provider) {
    case 'workday':
      return fetchWorkdayAts(ats, source, observedAt);
    case 'greenhouse':
      return fetchGreenhouseAts(ats, source, observedAt);
    case 'ashby':
      return fetchAshbyAts(ats, source, observedAt);
    case 'lever':
      return fetchLeverAts(ats, source, observedAt);
    case 'workable':
      return fetchWorkableAts(ats, source, observedAt);
    case 'smartrecruiters':
      return fetchSmartRecruitersAts(ats, source, observedAt);
    case 'recruitee':
      return fetchRecruiteeAts(ats, source, observedAt);
    case 'bamboohr':
    case 'teamtailor':
    case 'personio':
    case 'pinpoint':
      return ats.orgId ? fetchEmbeddedAtsBoard(ats.provider, ats.orgId, source, observedAt) : [];
    case 'dou':
      if (html) {
        return parseDouCompanyVacanciesHtml(html, {
          company: source.name,
          companySlug: ats.orgId || 'company',
          sourceUrl: source.targetUrl,
          observedAt,
        });
      }
      return [];
    default:
      return [];
  }
}

/** B817: an address typed by an admin is re-checked on every read (public hosts on every hop, no stealth fallback). */
async function fetchAdminAddress(targetUrl: string): Promise<string> {
  try {
    const page = await withRequestTimeout(CORPORATE_FETCH_TIMEOUT_MS, (signal) =>
      fetchPageText(new URL(targetUrl), { signal }),
    );
    return 'html' in page && page.status < 400 ? page.html : '';
  } catch {
    return '';
  }
}


/** At most this many same-site career subpages are read per company site pass. */
const MAX_CAREER_SUBPAGES = 5;

async function readCareerSubpage(
  careerUrl: string,
  source: VacancySourceConfig,
  observedAt: string,
  fetchHtml: ((url: string) => Promise<string>) | undefined,
  fetchStealth: typeof fetchWithStealthFallback | undefined,
  renderPage: RenderScriptPage | undefined,
  feeds: FeedReads,
): Promise<readonly UnifiedVacancy[]> {
  const pageHtml = fetchHtml ? await fetchHtml(careerUrl) : await readCorporateHtml(careerUrl, fetchStealth);
  if (!pageHtml) return [];
  const careerSource = { ...source, targetUrl: careerUrl };
  const jobs = await readVacanciesFromHtml(pageHtml, careerSource, observedAt, feeds);
  if (jobs.length > 0 || !renderPage || !hasScriptPageSigns(pageHtml)) return jobs;
  const rendered = await renderPage(careerUrl);
  if (!rendered) throw new Error('company_site_page_not_rendered');
  return readVacanciesFromHtml(rendered, careerSource, observedAt, feeds);
}

export function mapRawJobsToUnified(
  rawJobs: ExtractedRawJob[],
  source: Pick<VacancySourceConfig, 'id' | 'name'>,
  observedAt: string,
): UnifiedVacancy[] {
  return rawJobs.map((raw) =>
    buildJsonVacancy({
      sourceId: source.id,
      context: {
        observedAt,
        sourceName: `${source.name} Careers`,
        sourceUrl: raw.url,
      },
      externalId: raw.externalId,
      title: raw.title,
      company: source.name,
      location: raw.location,
      isRemote: raw.isRemote ?? /remote/i.test(raw.location ?? ''),
      description: cleanDescription(raw.description || raw.title),
      skills: [],
      url: raw.url,
      publishedAt: raw.publishedAt ? fromIso(raw.publishedAt) : observedAt,
    }),
  );
}

/**
 * Универсальный коннектор к корпоративным сайтам (Generic Corporate Site Adapter).
 * Автоматически парсит вакансии с любого корпоративного сайта через 4 каскадные стратегии.
 */
export async function fetchGenericCorporateVacancies(
  source: VacancySourceConfig,
  fetchStealth?: typeof fetchWithStealthFallback,
  renderPage?: RenderScriptPage,
): Promise<UnifiedVacancy[]> {
  const read = await readGenericCorporateVacancies(source, fetchStealth, renderPage);
  const verdict = gateCorporateVacancies(read, [source.targetUrl], source.name);
  if (!verdict.passed) throw corporateQualityError(verdict);
  return [...verdict.kept];
}

/**
 * B817: «Проверить сейчас» читает адрес администратора тем же разбором, но без
 * записи в пул и со своей загрузкой страницы (проверенной на публичность).
 */
export async function checkGenericCorporateSite(
  source: VacancySourceConfig,
  fetchHtml: (url: string) => Promise<string>,
): Promise<{ vacancies: UnifiedVacancy[]; quality: CorporateQualityVerdict; scriptPage: boolean }> {
  let page = '';
  const read = await readGenericCorporateVacancies(source, undefined, undefined, async (url) => {
    page = await fetchHtml(url);
    return page;
  });
  return {
    vacancies: read,
    quality: gateCorporateVacancies(read, [source.targetUrl], source.name),
    scriptPage: page !== '' && hasScriptPageSigns(page),
  };
}

/** Адрес источника — сама доска ATS. При ошибке её API пробуется загрузить HTML. */
async function readDirectAts(
  source: VacancySourceConfig,
  observedAt: string,
): Promise<UnifiedVacancy[]> {
  const direct = detectEmbeddedAts(source.targetUrl);
  if (!direct || direct.provider === 'dou') return [];
  return fetchFromAtsProvider(direct, source, observedAt);
}

/** Страница списка; не прочитана — ошибка (B985: прежде выходил пустой список). */
async function readListPage(
  source: VacancySourceConfig,
  fetchStealth?: typeof fetchWithStealthFallback,
  fetchHtml?: (url: string) => Promise<string>,
): Promise<string> {
  const { id, targetUrl } = source;
  const html = fetchHtml
    ? await fetchHtml(targetUrl)
    : id.startsWith('src-admin-')
      ? await fetchAdminAddress(targetUrl)
      : await readCorporateHtml(targetUrl, fetchStealth);
  if (!html) throw new Error('company_site_page_unreadable: gone');
  return html;
}

async function readGenericCorporateVacancies(
  source: VacancySourceConfig,
  fetchStealth?: typeof fetchWithStealthFallback,
  renderPage?: RenderScriptPage,
  fetchHtml?: (url: string) => Promise<string>,
): Promise<UnifiedVacancy[]> {
  const targetUrl = source.targetUrl;
  const observedAt = new Date().toISOString();

  // B985: отказ доски не теряется: без единой вакансии из других мест чтение — ошибка.
  const failures: unknown[] = [];
  const atsJobs = await readDirectAts(source, observedAt).catch((error: unknown) => {
    failures.push(error);
    return [];
  });
  if (atsJobs.length > 0) return atsJobs;

  const html = await readListPage(source, fetchStealth, fetchHtml);

  let discoveredHtml = html;
  let missedPage = false;
  const feeds: FeedReads = new Map();
  const discovered = new Map<string, UnifiedVacancy>();
  for (const job of await readVacanciesFromHtml(html, source, observedAt, feeds, failures)) {
    discovered.set(job.id, job);
  }
  if (discovered.size === 0 && renderPage && hasScriptPageSigns(html)) {
    // B643: список рисует скрипт — один рендер в браузере и тот же каскад по его HTML.
    const rendered = await renderPage(targetUrl);
    missedPage = !rendered;
    if (rendered) {
      discoveredHtml = rendered;
      for (const job of await readVacanciesFromHtml(rendered, source, observedAt, feeds, failures)) {
        discovered.set(job.id, job);
      }
    }
  }

  const careerPages = extractCareerPageLinks(discoveredHtml, targetUrl).slice(0, MAX_CAREER_SUBPAGES);
  for (const careerUrl of careerPages) {
    const read = [...feeds].filter(([, feed]) => feed).map(([url]) => url);
    if (coveredByFeed(careerUrl, read)) continue;
    // A failed subpage is skipped: it never discards vacancies already found.
    const jobs = await readCareerSubpage(careerUrl, source, observedAt, fetchHtml, fetchStealth, renderPage, feeds).catch(
      () => {
        missedPage = true;
        return [] as UnifiedVacancy[];
      },
    );
    for (const job of jobs) discovered.set(job.id, job);
  }
  const vacancies = [...discovered.values()];
  if (vacancies.length === 0 && failures.length > 0) throw failures[0];
  // B886: вакансии непрочитанной страницы не сняты — чтение только дополняет срез.
  if (missedPage) markPartialReading(vacancies);
  return vacancies;
}

async function readVacanciesFromHtml(
  html: string,
  source: VacancySourceConfig,
  observedAt: string,
  feeds: FeedReads,
  failures: unknown[] = [],
): Promise<readonly UnifiedVacancy[]> {
  const targetUrl = source.targetUrl;
  const embeddedAts = detectEmbeddedAts(targetUrl + '\n' + html);
  if (embeddedAts) {
    try {
      const atsJobs = await fetchFromAtsProvider(embeddedAts, source, observedAt, html);
      if (atsJobs.length > 0) return atsJobs;
    } catch (error: unknown) {
      // Переходим к следующим стратегиям разбора HTML
      failures.push(error);
    }
  }

  const boardJobs = extractAshbyBoardJobs(html, targetUrl);
  if (boardJobs.length > 0) return mapRawJobsToUnified(boardJobs, source, observedAt);

  const jsonLdJobs = extractJsonLdJobs(html, targetUrl);
  if (jsonLdJobs.length > 0) return mapRawJobsToUnified(jsonLdJobs, source, observedAt);

  const nextDataJobs = extractNextDataJobs(html, targetUrl);
  if (nextDataJobs.length > 0) return mapRawJobsToUnified(nextDataJobs, source, observedAt);

  const semanticJobs = extractSemanticHtmlJobs(html, targetUrl);
  if (semanticJobs.length === 0) return [];
  const feed = await teamtailorFeedOf(html, semanticJobs, source, observedAt, feeds);
  if (feed) return feed.partial ? markPartialReading(feed.vacancies) : feed.vacancies;
  const listed = mapRawJobsToUnified(semanticJobs, source, observedAt);
  return MORE_BUTTON_LINK.test(html) ? markPartialReading(listed) : listed;
}

/** Ленты, прочитанные за один обход сайта: одна лента не запрашивается дважды. */
type FeedReads = Map<string, TeamtailorFeed | null>;

async function teamtailorFeedOf(
  html: string,
  jobs: readonly ExtractedRawJob[],
  source: VacancySourceConfig,
  observedAt: string,
  feeds: FeedReads,
): Promise<TeamtailorFeed | null> {
  const feedUrl = teamtailorFeedUrl(html, jobs);
  if (!feedUrl) return null;
  const known = feeds.get(feedUrl);
  if (known !== undefined) return known;
  const feed = await readTeamtailorFeed(feedUrl, source, observedAt, linkExternalId, {
    get: (url) => fetchCorporateHtml(url),
    robots: (url) => siteRobots.policyFor(url, Date.now(), 'openqareer'),
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  }).catch(() => null);
  feeds.set(feedUrl, feed);
  return feed;
}
