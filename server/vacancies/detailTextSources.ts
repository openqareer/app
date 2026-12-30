import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { decodeFeedEntities, htmlToFeedText } from '../connectors/feedText';
import { record, text } from './jsonVacancyRecord';
import { WORKDAY_SOURCE_PREFIX } from './workdayBoardSources';
import { freehireDetailTextSource } from './freehire/freehireFeeds';
import { stripControlChars } from './freehire/jsonLdPosting';
import {
  ADP_DETAIL,
  ADP_PREFIX,
  DAYFORCE_DETAIL,
  DAYFORCE_PREFIX,
  dayforceCardsEnabled,
  SUCCESSFACTORS_DETAIL,
  SUCCESSFACTORS_PREFIX,
} from './boardDetailSources';
import { BREEZY_PAGE, HIRECLICK_PAGE, PAYLOCITY_PAGE, type CardPage } from './publicCardPages';
import { TALEO_DETAIL, TALEO_SOURCE_PREFIX } from './taleoDetailText';
import { isAshbyBoardSite } from './ashbyBoardPage';
import { COMPANY_SITE_PAGE, COMPANY_SITE_PREFIX, isCompanySite } from './companySitePage';

/**
 * Площадки, чей список не отдаёт текст вакансии, а карточка — отдаёт (B535).
 * Каждая запись знает адрес карточки и как вынуть из ответа текст; адрес
 * строится только из публичной ссылки на хосте самой площадки, иначе чужая
 * запись увела бы запрос куда угодно. Замеры 20.10 с прод-VM:
 *
 * - SmartRecruiters: `/v1/companies/<board>/postings/<id>` → `jobAd.sections`;
 *   robots `api.smartrecruiters.com` разрешает `/v1/companies/`.
 * - Eightfold Microsoft и Qualcomm: `/api/pcsx/position_details` →
 *   `data.jobDescription`; Netflix: `/api/apply/v2/jobs/<id>` →
 *   `job_description`. robots всех трёх разрешает `/api/pcsx` и `/api/apply`.
 * - Habr Career и YC: публичная страница вакансии, `JobPosting` в JSON-LD;
 *   robots разрешает `/vacancies/<id>` и `/companies/<slug>/jobs/<slug>`.
 *
 * - LinkedIn: гостевая карточка `/jobs-guest/jobs/api/jobPosting/<id>`, текст
 *   в `show-more-less-html__markup`. robots запрещает `/jobs-guest/`; чтение
 *   карточек разрешил владелец 20.10 со случайным темпом 10–20 с между запросами (B535, к
 *   решению B218 о поиске). Учётки пула не участвуют: это гостевой GET.
 *
 * - Apple: страница вакансии, данные роутера (см. `apple`).
 *
 * Нет здесь: Himalayas (страница
 * отвечает 403 боту, а текст уже несёт JSON-источник `src-himalayas-api`),
 * hh (текст дочитывается по запросу, B304).
 */
/**
 * `page` — страница чужого сайта: публичный хост, robots.txt и каждый переход проверяются, а
 * разбор остаётся в потоке загрузки, и ответ несёт готовый текст.
 */
/** `public` — как `html`, но сайт чужой: хост и каждый переход проверяются на публичность. */
export type DetailFormat = 'json' | 'html' | 'page' | 'public';

/** B891: площадка отдаёт тексты списком — один запрос на пачку номеров вместо запроса на карточку. */
export interface BulkDetail {
  readonly size: number;
  /** `base` — общая часть адреса: в одну пачку идут только карточки с одинаковым. */
  key(vacancy: Pick<UnifiedVacancy, 'url'>): { base: string; id: string } | undefined;
  url(base: string, ids: readonly string[]): string;
  /** Что говорит одиночный ответ о карточке, пропавшей из списка; без него пропавшие только ждут. */
  verdict?(payload: unknown): 'closed' | 'open' | 'unknown';
  /** `undefined` — ответ не того вида. Номера, которого нет в `texts`, площадка не назвала. */
  read(
    payload: unknown,
  ): { texts: ReadonlyMap<string, () => string>; truncated: boolean } | undefined;
}

/** Общий темп досок одной площадки: досок за такт, одна доска хоста за раз. */
export interface BoardPace {
  readonly id: string;
  readonly perTick: number;
  /** B886: карточки всех досок лежат на одном хосте; без поля хост берётся из id доски. */
  readonly host?: string;
  /** B886: узел площадки по адресу доски, если предел запросов у неё общий на узел, а не на доску. */
  readonly nodeOf?: (boardUrl: string) => string | undefined;
}

export interface DetailTextSource {
  readonly format: DetailFormat;
  readonly bulk?: BulkDetail;
  detailUrl(sourceId: string, vacancy: Pick<UnifiedVacancy, 'url'>): string | undefined;
  readText(payload: unknown): string;
  /** 200 с пустым списком: площадка забыла объявление, оно снято (Oracle не отвечает 404). */
  isGone?(payload: unknown): boolean;
  /** Не чаще одного запроса за столько мс; без поля — каждый такт воркера. */
  readonly intervalMs?: number;
  /** Случайная добавка к `intervalMs` (0…jitter), чтобы такт не был ровным. */
  readonly intervalJitterMs?: number;
  /** Пауза источника после 429: площадка просит остановиться. */
  readonly throttlePauseMs?: number;
  /**
   * B891: сотни досок одного семейства (Oracle ATS — 2 700) делят общий темп: за один такт
   * воркера спрашивается не больше `perTick` досок семейства, иначе все доски разом.
   */
  readonly family?: BoardPace;
  /**
   * B886: тот же темп для площадок, которые до потока загрузки обходились без него. Действует только
   * вместе с потоком: прежний путь у них не меняется.
   */
  readonly threadPace?: BoardPace;
  /** B891: 403 площадки — просьба отступить, как 429. */
  readonly backoffOn403?: boolean;
  /**
   * B886: тысячи разных сайтов, адрес карточки ведёт куда угодно. Работает только в потоке загрузки;
   * темп держит хост из адреса; снятой карточку делает только 410; пустая страница, запрет
   * robots.txt и 4xx отмечаются в `vacancy_text_absent`.
   */
  readonly anySite?: boolean;
}

const SMARTRECRUITERS_PREFIX = 'ats-smartrecruiters-';

function httpsUrl(raw: string, host?: string): URL | undefined {
  try {
    const url = new URL(raw);
    const sameHost = host === undefined || url.hostname === host;
    return url.protocol === 'https:' && sameHost ? url : undefined;
  } catch {
    return undefined;
  }
}

function htmlText(html: string): string {
  return html.trim() ? htmlToFeedText(html).trim() : '';
}

const workday: DetailTextSource = {
  format: 'json',
  threadPace: {
    id: 'ats-workday',
    perTick: 3,
    // Замер 22.12: 214 досок спрошены по разу, wd1, wd5 и wd103 отказали почти всем, wd12 и wd105 никому.
    nodeOf: (boardUrl) => /\.(wd\d+)\.myworkdayjobs\.com\//.exec(boardUrl)?.[1],
  },
  detailUrl: (sourceId, vacancy) => {
    const tenant = sourceId.slice(WORKDAY_SOURCE_PREFIX.length);
    let url: URL;
    try {
      url = new URL(vacancy.url);
    } catch {
      return undefined;
    }
    if (url.protocol !== 'https:' || !url.hostname.endsWith('.myworkdayjobs.com')) return undefined;
    const [site, ...rest] = url.pathname.split('/').filter(Boolean);
    if (!tenant || !site || rest.length === 0) return undefined;
    return `${url.origin}/wday/cxs/${tenant}/${site}/${rest.join('/')}`;
  },
  readText: (payload) => htmlText(text(record(record(payload).jobPostingInfo).jobDescription)),
};

const smartRecruiters: DetailTextSource = {
  format: 'json',
  threadPace: { id: 'ats-smartrecruiters', perTick: 1, host: 'api.smartrecruiters.com' },
  detailUrl: (sourceId, vacancy) => {
    const board = sourceId.slice(SMARTRECRUITERS_PREFIX.length);
    const url = httpsUrl(vacancy.url, 'jobs.smartrecruiters.com');
    const [pathBoard, id, ...rest] = url?.pathname.split('/').filter(Boolean) ?? [];
    if (!board || pathBoard !== board || !id || rest.length > 0 || !/^\d+$/.test(id))
      return undefined;
    return `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(board)}/postings/${id}`;
  },
  readText: (payload) => {
    const sections = record(record(record(payload).jobAd).sections);
    return ['companyDescription', 'jobDescription', 'qualifications', 'additionalInformation']
      .map((key) => record(sections[key]))
      .map((section) => {
        const body = htmlText(text(section.text));
        const title = text(section.title).trim();
        return body && title ? `${title}\n${body}` : body;
      })
      .filter(Boolean)
      .join('\n\n');
  },
};

const BAMBOOHR_PREFIX = 'ats-bamboohr-';

/**
 * BambooHR: текст приходит вместе с опросом доски (`bamboohrBoardFetch`). Чтец нужен там, где
 * карточка при опросе не ответила, и чтобы такой опрос не стёр уже прочитанный текст.
 */
const bamboohr: DetailTextSource = {
  format: 'json',
  detailUrl: (sourceId, vacancy) => {
    const board = sourceId.slice(BAMBOOHR_PREFIX.length);
    if (!/^[a-z0-9][a-z0-9-]*$/i.test(board)) return undefined;
    const url = httpsUrl(vacancy.url, `${board.toLowerCase()}.bamboohr.com`);
    return url && /^\/careers\/\d+$/.test(url.pathname)
      ? `${url.origin}${url.pathname}/detail`
      : undefined;
  },
  readText: (payload) =>
    htmlText(text(record(record(record(payload).result).jobOpening).description)),
  family: { id: 'ats-bamboohr', perTick: 2 },
  intervalMs: 3_000,
  intervalJitterMs: 2_000,
  backoffOn403: true,
};

/** Id позиции Eightfold живёт в публичной ссылке `/careers/job/<id>`. */
function eightfoldPositionId(
  vacancy: Pick<UnifiedVacancy, 'url'>,
  host: string,
): string | undefined {
  const match = httpsUrl(vacancy.url, host)?.pathname.match(/^\/careers\/job\/(\d+)\/?$/);
  return match?.[1];
}

function eightfoldPcsx(host: string, domain: string): DetailTextSource {
  return {
    format: 'json',
    detailUrl: (_sourceId, vacancy) => {
      const id = eightfoldPositionId(vacancy, host);
      return id
        ? `https://${host}/api/pcsx/position_details?position_id=${id}&domain=${domain}&hl=en`
        : undefined;
    },
    readText: (payload) => htmlText(text(record(record(payload).data).jobDescription)),
  };
}

const netflix: DetailTextSource = {
  format: 'json',
  detailUrl: (_sourceId, vacancy) => {
    const id = eightfoldPositionId(vacancy, 'explore.jobs.netflix.net');
    return id
      ? `https://explore.jobs.netflix.net/api/apply/v2/jobs/${id}?domain=netflix.com`
      : undefined;
  },
  readText: (payload) => htmlText(text(record(payload).job_description)),
};

function isJobPosting(value: unknown): boolean {
  const type = record(value)['@type'];
  return type === 'JobPosting' || (Array.isArray(type) && type.includes('JobPosting'));
}

/** Текст `JobPosting.description` из JSON-LD страницы; битые блоки пропускаются. */
export function readJsonLdJobPosting(html: string): string {
  const blocks = html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi);
  for (const [, body] of blocks) {
    let parsed: unknown;
    try {
      // HireClick ставит в разметку переводы строк как есть; без замены она не разбирается.
      parsed = JSON.parse(stripControlChars(body ?? ''));
    } catch {
      continue;
    }
    const candidates = [
      parsed,
      ...(Array.isArray(parsed) ? parsed : []),
      ...[record(parsed)['@graph']].flat(),
    ];
    const posting = candidates.find(isJobPosting);
    const description = text(record(posting).description);
    if (description.trim()) return htmlText(decodeFeedEntities(description));
  }
  return '';
}

function jsonLdPage(host: string, path: RegExp): DetailTextSource {
  return {
    format: 'html',
    detailUrl: (_sourceId, vacancy) => {
      const url = httpsUrl(vacancy.url, host);
      return url && path.test(url.pathname) ? `${url.origin}${url.pathname}` : undefined;
    },
    readText: (payload) => (typeof payload === 'string' ? readJsonLdJobPosting(payload) : ''),
  };
}

/**
 * B886: доска отдаёт список без текста, а публичная карточка несёт `JobPosting` со всем текстом.
 * robots.txt проверены 22.12: площадки карточки разрешают, HireClick просит 10 с между запросами;
 * у Paylocity файла robots.txt нет (404), Paycom разрешает только `/v4/ats/web.php/portal/`.
 */
function publicCard(
  prefix: string,
  options: {
    readonly host: (board: string) => string;
    readonly path: (board: string) => RegExp;
    readonly family: NonNullable<DetailTextSource['family']>;
    readonly intervalMs: number;
    /** Чтение самой страницы: разметки нет или она несёт не всё. */
    readonly page?: CardPage;
    /** Лента называет страницу на домене работодателя; тот же путь открыт на хосте доски. */
    readonly anyListedHost?: boolean;
  },
): DetailTextSource {
  return {
    format: 'html',
    detailUrl: (sourceId, vacancy) => {
      const board = sourceId.slice(prefix.length);
      if (!/^[a-z0-9][a-z0-9-]*$/i.test(board)) return undefined;
      const host = options.host(board.toLowerCase());
      // Запрос всегда уходит на хост своей доски, какой бы домен ни назвала лента.
      const url = httpsUrl(vacancy.url, options.anyListedHost ? undefined : host);
      return url && options.path(board).test(url.pathname)
        ? `https://${host}${url.pathname}`
        : undefined;
    },
    readText: (payload) => {
      if (typeof payload !== 'string') return '';
      const markup = readJsonLdJobPosting(payload);
      return options.page ? options.page.text(payload, markup) : markup;
    },
    isGone: (payload) => typeof payload === 'string' && options.page?.isGone?.(payload) === true,
    family: options.family,
    intervalMs: options.intervalMs,
    intervalJitterMs: 2_000,
    backoffOn403: true,
  };
}

const PAYLOCITY_HOST = 'recruiting.paylocity.com';

const PUBLIC_CARDS: Readonly<Record<string, DetailTextSource>> = {
  'ats-coveto-': publicCard('ats-coveto-', {
    host: (board) => `${board}.coveto.de`,
    path: () => /^\/job-[^/]+-\d+\.html$/,
    anyListedHost: true,
    family: { id: 'ats-coveto', perTick: 2 },
    intervalMs: 3_000,
  }),
  'ats-hireclick-': publicCard('ats-hireclick-', {
    host: (board) => `${board}.hireclick.com`,
    path: () => /^\/jb\/[^/]+\/view\/\d+$/,
    family: { id: 'ats-hireclick', perTick: 2 },
    intervalMs: 10_000,
    page: HIRECLICK_PAGE,
  }),
  // Доски Paylocity, Join и Paycom стоят на одном хосте площадки: за такт читается одна карточка.
  'ats-paylocity-': publicCard('ats-paylocity-', {
    host: () => PAYLOCITY_HOST,
    path: () => /^\/Recruiting\/Jobs\/Details\/\d+$/i,
    family: { id: 'ats-paylocity', perTick: 1, host: PAYLOCITY_HOST },
    intervalMs: 3_000,
    page: PAYLOCITY_PAGE,
  }),
  'ats-join-': publicCard('ats-join-', {
    host: () => 'join.com',
    path: (board) => new RegExp(`^/companies/${board}/\\d+-[^/]+$`),
    family: { id: 'ats-join', perTick: 1, host: 'join.com' },
    intervalMs: 3_000,
  }),
  'ats-paycom-': publicCard('ats-paycom-', {
    host: () => 'www.paycomonline.net',
    path: (board) => new RegExp(`^/v4/ats/web\\.php/portal/${board}/jobs/\\d+$`),
    family: { id: 'ats-paycom', perTick: 1, host: 'www.paycomonline.net' },
    intervalMs: 3_000,
  }),
  'ats-breezy-': publicCard('ats-breezy-', {
    host: (board) => `${board}.breezy.hr`,
    path: () => /^\/p\/[a-z0-9-]+$/i,
    family: { id: 'ats-breezy', perTick: 2 },
    intervalMs: 3_000,
    page: BREEZY_PAGE,
  }),
};

/**
 * Площадки, чтец которых появился позже начала общего прохода по очереди: их уже пройденные
 * строки ставит отдельный проход (`textNeedFamilyFill`). Новая площадка добавляется сюда же.
 */
export function lateTextFamilies(): readonly string[] {
  return [
    ...Object.keys(PUBLIC_CARDS),
    BAMBOOHR_PREFIX,
    COMPANY_SITE_PREFIX,
    SUCCESSFACTORS_PREFIX,
    ADP_PREFIX,
    ...(dayforceCardsEnabled() ? [DAYFORCE_PREFIX] : []),
  ];
}

function publicCardFor(sourceId: string): DetailTextSource | undefined {
  const prefix = /^ats-[a-z]+-/.exec(sourceId)?.[0];
  return prefix ? PUBLIC_CARDS[prefix] : undefined;
}

const LINKEDIN_MARKUP =
  /show-more-less-html__markup[^>]*>([\s\S]*?)(?:<button[^>]*show-more-less-html__button|<\/section>)/;

const linkedin: DetailTextSource = {
  format: 'html',
  intervalMs: 10_000,
  intervalJitterMs: 10_000,
  throttlePauseMs: 60 * 60_000,
  detailUrl: (_sourceId, vacancy) => {
    const match = httpsUrl(vacancy.url, 'www.linkedin.com')?.pathname.match(
      /^\/jobs\/view\/(\d+)\/?$/,
    );
    return match
      ? `https://www.linkedin.com/jobs-guest/jobs/api/jobPosting/${match[1]}`
      : undefined;
  },
  readText: (payload) => {
    const markup = typeof payload === 'string' ? payload.match(LINKEDIN_MARKUP)?.[1] : undefined;
    return markup ? htmlText(markup.replace(/<\/div>\s*$/, '')) : '';
  },
};

const APPLE_DATA = /__staticRouterHydrationData\s*=\s*JSON\.parse\(("(?:[^"\\]|\\.)*")\)/;
const APPLE_PARTS = [
  'jobSummary',
  'description',
  'responsibilities',
  'minimumQualifications',
  'preferredQualifications',
] as const;

/**
 * Apple: список отдаёт только `jobSummary`; страница вакансии несёт весь текст
 * в данных роутера `loaderData.jobDetails.jobsData`. robots.txt у
 * jobs.apple.com нет (замер 20.10).
 */
const apple: DetailTextSource = {
  format: 'html',
  detailUrl: (_sourceId, vacancy) => {
    const url = httpsUrl(vacancy.url, 'jobs.apple.com');
    return url && /^\/[a-z]{2}-[a-z]{2}\/details\/[A-Za-z0-9-]+(\/[^/]*)?$/.test(url.pathname)
      ? `${url.origin}${url.pathname}`
      : undefined;
  },
  readText: (payload) => {
    const literal = typeof payload === 'string' ? payload.match(APPLE_DATA)?.[1] : undefined;
    if (!literal) return '';
    let data: unknown;
    try {
      data = JSON.parse(JSON.parse(literal) as string);
    } catch {
      return '';
    }
    const job = record(record(record(record(data).loaderData).jobDetails).jobsData);
    return APPLE_PARTS.map((key) => htmlText(text(job[key])))
      .filter(Boolean)
      .join('\n\n');
  },
};

const BY_ID: Readonly<Record<string, DetailTextSource>> = {
  'src-microsoft-careers': eightfoldPcsx('apply.careers.microsoft.com', 'microsoft.com'),
  'src-qualcomm-careers': eightfoldPcsx('careers.qualcomm.com', 'qualcomm.com'),
  'src-netflix': netflix,
  'src-apple-jobs': apple,
  'src-linkedin-guest': linkedin,
  // Карточки пула: тот же LinkedIn id, тот же гостевой jobPosting (подкачка текста).
  'src-linkedin-crawler': linkedin,
  'src-habr-career': jsonLdPage('career.habr.com', /^\/vacancies\/\d+\/?$/),
  'src-yc-work-at-startup': jsonLdPage(
    'www.ycombinator.com',
    /^\/companies\/[^/]+\/jobs\/[^/]+\/?$/,
  ),
};

export function detailTextSourceFor(sourceId: string): DetailTextSource | undefined {
  if (sourceId.startsWith(WORKDAY_SOURCE_PREFIX)) return workday;
  if (sourceId.startsWith(SMARTRECRUITERS_PREFIX)) return smartRecruiters;
  if (sourceId.startsWith(TALEO_SOURCE_PREFIX)) return TALEO_DETAIL;
  if (sourceId.startsWith(BAMBOOHR_PREFIX)) return bamboohr;
  if (isCompanySite(sourceId) || isAshbyBoardSite(sourceId)) return COMPANY_SITE_PAGE;
  if (sourceId.startsWith(SUCCESSFACTORS_PREFIX)) return SUCCESSFACTORS_DETAIL;
  if (sourceId.startsWith(ADP_PREFIX)) return ADP_DETAIL;
  if (sourceId.startsWith(DAYFORCE_PREFIX) && dayforceCardsEnabled()) return DAYFORCE_DETAIL;
  return BY_ID[sourceId] ?? publicCardFor(sourceId) ?? freehireDetailTextSource(sourceId);
}

/** Источник, чей текст дочитывает воркер и чей дочитанный текст сохраняет повторная запись. */
export function isDetailTextSource(sourceId: string): boolean {
  return detailTextSourceFor(sourceId) !== undefined;
}
