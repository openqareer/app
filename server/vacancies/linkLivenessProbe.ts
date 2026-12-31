import { hrmosApplyClosed } from './hrmosClosed';
import { viaSmartRecruitersApi } from './smartRecruitersCard';
import {
  isPostingPage,
  closedTextRetires,
  namesClosed,
  platformCardHeaders,
  platformCardUrl,
  saraminCard,
  saysClosed as platformSaysClosed,
} from './platforms/cardProbe';
import { isPaycomRefusal } from './platforms/paycomRefusal';
import { askPage, isPinpointPosting, redirectsOffBoard } from './closedRedirect';
import { closedPagePlatform, hasClosedPageText, saysClosed, saysOpen } from './closedPageText';
import { guardWebFetch } from '../connectors/publicFetch';
import { logGoneEvidence } from './goneEvidence';
import { logRemovalTally, noteClosedTextAbsent } from './removalTally';
import { officialFeedAsker } from './listedInFeed';
import { holdCareerPlugRedirect, redirectTarget } from './redirectEvidence';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { mapWithConcurrency } from './boundedConcurrency';

/**
 * B200 срез 2 — открывается ли ещё ссылка объявления.
 *
 * Живость площадки срез 1 считал по улову: сколько записей свежее 30 / 90 /
 * 180 дней. Но лента может исправно отдавать свежие даты у объявлений, которых
 * на сайте уже нет. Единственное доказательство — сходить по ссылке.
 *
 * Замер учитывает явный ответ о снятии объявления и признаки закрытия
 * на HTML-странице ATS.
 * Стена антибота (`403`), защита частоты (`429`), отказ сервера (`5xx`) и
 * молчание сети не доказывают ничего и остаются «неизвестно»: похоронить живое
 * объявление хуже, чем не заметить мёртвое.
 */

/** Что дала одна проба: ответ сервера или причина, по которой ответа нет. */
export interface LinkProbeOutcome {
  readonly status?: number;
  readonly error?: string;
  readonly pageSignal?:
    'closed' | 'challenge' | 'different_posting' | 'feed_keeps' | 'no_posting' | 'unlisted';
  /** Страница отдала 200, а признаков вакансии на ней нет (сайт на скриптах). */
  readonly bare?: boolean;
  /** Куда отправляет ответ `3xx` (заголовок `Location`), если он есть. */
  readonly location?: string;
}

/**
 * B642: переход с объявления на корень сайта или на его родительский список —
 * это доска говорит «такой вакансии больше нет», а не «вот она».
 */
function redirectsToList(url: string, location: string): boolean {
  try {
    const from = new URL(url);
    const to = new URL(location, from);
    if (to.host !== from.host) return redirectsOffBoard(url, location);
    if (keepsPostingId(from, to)) return false;
    const target = to.pathname.replace(/\/+$/u, '');
    const origin = from.pathname.replace(/\/+$/u, '');
    // Catho закрытую уводит только на список вакансий: главная и вход — не закрытие.
    if (to.host === 'www.catho.com.br' && !target.startsWith('/vagas')) return false;
    return target === '' || (target.length < origin.length && origin.startsWith(`${target}/`));
  } catch {
    return false;
  }
}

/** B891: тот же id вакансии остался в адресе или в параметре — это всё та же страница. */
export function keepsPostingId(from: URL, to: URL): boolean {
  const id = postingId(from)?.toLowerCase();
  if (!id) return false;
  return [...to.searchParams.values(), ...to.pathname.split('/')].some(
    (part) => part.toLowerCase() === id,
  );
}

export type LinkProbe = (url: string) => Promise<LinkProbeOutcome>;

export type LinkVerdict = 'open' | 'gone' | 'unknown';

export interface LinkJudgement {
  readonly verdict: LinkVerdict;
  readonly reason: string;
  /** Снята по переходу: куда увели, только хост и путь. */
  readonly redirect?: string;
}

/** Приговор «снята» по переходу называет его адрес: без него ложное снятие не разобрать. */
function goneByRedirect(reason: string, url?: string, location?: string): LinkJudgement {
  const redirect = url ? redirectTarget(url, location) : undefined;
  return { verdict: 'gone', reason, ...(redirect ? { redirect } : {}) };
}

/**
 * Перепись обхода ссылок. Каждое число называет свой знаменатель (правило
 * B192): «открылось 18 из 20, выборка из 250» читается, «90 %» скрывает и
 * размер выборки, и размер ленты.
 */
export interface LinkCheckCensus {
  readonly checkedAt: string;
  readonly open: number;
  readonly gone: number;
  readonly unknown: number;
  /** Сколько ссылок проверено. */
  readonly checked: number;
  /** Из скольких записей площадки взята выборка. */
  readonly sampledFrom: number;
}

/** Сколько ссылок проверяется за один обход площадки. */
export const DEFAULT_LINK_SAMPLE = 20;

/**
 * Сколько проб идёт одновременно. Двойка, а не залп: у площадки обычно один
 * хост, и обход её же объявлений не должен выглядеть для неё нагрузкой
 * (та же причина, что у волн опроса в `boundedConcurrency`).
 */
const DEFAULT_LINK_CONCURRENCY = 2;

const SAID_CLOSED = 'Площадка явно указала, что вакансия закрыта';

/** `…myworkdayjobs.com/job/…` без имени доски отвечает 404 на открытую вакансию. */
function isSitelessWorkdayUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return url.hostname.endsWith('.myworkdayjobs.com') && url.pathname.startsWith('/job/');
  } catch {
    return false;
  }
}

export function judgeLinkOutcome(outcome: LinkProbeOutcome, url?: string): LinkJudgement {
  const { status } = outcome;
  if (outcome.pageSignal === 'challenge') {
    return { verdict: 'unknown', reason: 'Площадка запросила проверку браузера' };
  }
  if (
    outcome.pageSignal === 'different_posting' ||
    (url &&
      outcome.location &&
      status &&
      status >= 300 &&
      status < 400 &&
      redirectsToAnotherPosting(url, outcome.location))
  ) {
    return { verdict: 'unknown', reason: 'Площадка открыла другое объявление' };
  }
  if (outcome.pageSignal === 'no_posting') {
    return { verdict: 'unknown', reason: 'Площадка не показала объявление' };
  }
  if (outcome.pageSignal === 'feed_keeps') {
    return { verdict: 'unknown', reason: 'Страница не открывается, а лента вакансию не сняла' };
  }
  if (outcome.pageSignal === 'unlisted') {
    return { verdict: 'unknown', reason: 'Площадка скрыла вакансию из списка' };
  }
  if (outcome.pageSignal === 'closed') {
    return goneByRedirect(SAID_CLOSED, url, outcome.location);
  }
  if (
    url &&
    outcome.location &&
    typeof status === 'number' &&
    status >= 300 &&
    status < 400 &&
    redirectsToList(url, outcome.location)
  ) {
    // Удержание стоит над всеми правилами перехода: и на список, и на чужой домен.
    return holdCareerPlugRedirect(url, outcome.location)
      ? { verdict: 'unknown', reason: 'Переход CareerPlug пока не считается закрытием' }
      : goneByRedirect(`Объявление снято: переход ${status} на список`, url, outcome.location);
  }
  return judgeStatus(outcome, url);
}

/** Приговор по одному коду ответа. */
function judgeStatus(outcome: LinkProbeOutcome, url: string | undefined): LinkJudgement {
  const { status } = outcome;
  if ((status === 404 || status === 410) && url && isSitelessWorkdayUrl(url)) {
    return {
      verdict: 'unknown',
      reason: 'Адрес Workday без имени доски: ответ 404 ничего не значит',
    };
  }
  // Saramin отвечает 404 и на отказ: снятой считается только явно названная закрытой.
  if ((status === 404 || status === 410) && url && saraminCard(url)) {
    return { verdict: 'unknown', reason: 'Saramin не отдал карточку' };
  }
  if (status === 404 || status === 410) {
    return { verdict: 'gone', reason: `Объявление снято: ответ ${status}` };
  }
  if (typeof status === 'number' && status >= 200 && status < 400) {
    return { verdict: 'open', reason: `Ссылка открывается: ответ ${status}` };
  }
  if (typeof status === 'number') {
    return { verdict: 'unknown', reason: `Ответ ${status} ничего не говорит о судьбе объявления` };
  }
  return {
    verdict: 'unknown',
    reason: `Ответа нет: ${outcome.error ?? 'причина не названа'}`,
  };
}

/**
 * Адреса, по которым продукт не ходит никогда. Ссылка приезжает с чужой
 * площадки, то есть управляется не нами: `http://169.254.169.254/` в поле
 * вакансии превратил бы обход ссылок в запрос к метаданным нашей же машины.
 */
const PRIVATE_HOST_PATTERNS = [
  /^localhost$/iu,
  /^127\./u,
  /^10\./u,
  /^192\.168\./u,
  /^169\.254\./u,
  /^172\.(1[6-9]|2\d|3[01])\./u,
  /^0\./u,
  /^\[?::1\]?$/u,
  /^\[?f[cd][0-9a-f]{2}:/iu,
  /\.local$/iu,
  /\.internal$/iu,
];

/** Ссылка, по которой можно спросить чужой сервер и только его. */
export function isPublicHttpUrl(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
  const host = url.hostname;
  if (host.length === 0) return false;
  // Имя без точки — это имя внутри нашей же сети, а не адрес в интернете.
  if (!host.includes('.') && !host.includes(':')) return false;
  return !PRIVATE_HOST_PATTERNS.some((pattern) => pattern.test(host));
}

/** Обходу нужны только идентификатор и адрес; остальная запись в куче не нужна (B221). */
export type ProbeableVacancy = Pick<UnifiedVacancy, 'id' | 'url'>;

function hasProbableLink(vacancy: ProbeableVacancy): boolean {
  return isPublicHttpUrl(vacancy.url?.trim() ?? '');
}

/**
 * Выборка идёт ровным шагом по всей ленте, а не первыми записями подряд:
 * начало ленты — самые свежие объявления, и по ним доля открывающихся ссылок
 * всегда была бы выше, чем по площадке в целом.
 */
export function sampleForLinkCheck<T extends ProbeableVacancy>(
  vacancies: readonly T[],
  size: number,
): T[] {
  const withLink = vacancies.filter(hasProbableLink);
  const wanted = Math.max(0, Math.floor(size));
  if (wanted === 0) return [];
  if (withLink.length <= wanted) return [...withLink];

  const step = Math.floor(withLink.length / wanted);
  const sample: T[] = [];
  for (let index = 0; index < withLink.length && sample.length < wanted; index += step) {
    sample.push(withLink[index]!);
  }
  return sample;
}

export interface LinkProbeOptions {
  readonly sample?: number;
  readonly concurrency?: number;
  readonly nowMs?: number;
  /** B878: открывшиеся ссылки пачки — называются до решения о снятых. */
  readonly opened?: (ids: readonly string[]) => void;
  /** B878: `false` — «снята» по этой ссылке сейчас не принимается, ответ «неизвестно». */
  readonly mayRetire?: (id: string) => boolean;
  /** Вид проверки в журнале; `relist` — проверка возврата: она ничего не снимает. */
  readonly check?: 'relist';
}

export interface LinkProbeReport {
  readonly census: LinkCheckCensus;
  /** Записи, чей адрес сервер сам объявил несуществующим. */
  readonly goneVacancyIds: readonly string[];
  /** Записи, чья ссылка открылась (B642: виденные вновь). */
  readonly openVacancyIds: readonly string[];
}

async function judgeLink(
  vacancy: ProbeableVacancy,
  probe: LinkProbe,
): Promise<ReturnType<typeof judgeLinkOutcome>> {
  const url = vacancy.url!.trim();
  // Исключение самой пробы — это тоже «ответа нет», а не приговор объявлению: обход обязан
  // дойти до конца и назвать причину.
  let outcome: LinkProbeOutcome;
  try {
    outcome = await probe(url);
  } catch (error) {
    outcome = { error: error instanceof Error ? error.message : String(error) };
  }
  return judgeLinkOutcome(outcome, url);
}

interface JudgedLink {
  readonly vacancy: ProbeableVacancy;
  readonly judgement: ReturnType<typeof judgeLinkOutcome>;
}

/** B985: ссылки площадок с надписью «закрыто» — снятые по ней и оставленные. */
function tallyClosedText(judged: readonly JudgedLink[], goneIds: readonly string[]): void {
  const gone = new Set(goneIds);
  const onPlatforms = judged.filter(({ vacancy }) => hasClosedPageText(vacancy.url!.trim()));
  logRemovalTally({
    path: 'closed_text',
    via: 'link_probe',
    removed: onPlatforms.filter(
      ({ vacancy, judgement }) => gone.has(vacancy.id) && judgement.reason === SAID_CLOSED,
    ).length,
    kept: onPlatforms.filter(({ vacancy }) => !gone.has(vacancy.id)).length,
  });
}

/**
 * Раскладывает ответы пачки по исходам. Открытые называются первыми: открытая страница
 * соседней вакансии подтверждает, что площадка жива, и тогда «снята» принимается (B878).
 */
function settleJudged(
  judged: readonly JudgedLink[],
  options: LinkProbeOptions,
): { readonly goneVacancyIds: string[]; readonly openVacancyIds: string[] } {
  const openVacancyIds = judged
    .filter(({ judgement }) => judgement.verdict === 'open')
    .map(({ vacancy }) => vacancy.id);
  options.opened?.(openVacancyIds);
  const goneVacancyIds: string[] = [];
  for (const { vacancy, judgement } of judged) {
    if (judgement.verdict !== 'gone' || options.mayRetire?.(vacancy.id) === false) continue;
    goneVacancyIds.push(vacancy.id);
    const check = options.check ?? 'link_probe';
    logGoneEvidence(check, { id: vacancy.id, url: vacancy.url, ...judgement });
  }
  tallyClosedText(judged, goneVacancyIds);
  return { goneVacancyIds, openVacancyIds };
}

/** Обходит выборку ссылок площадки и считает, сколько из них ещё открывается. */
export async function probeVacancyLinks(
  vacancies: readonly ProbeableVacancy[],
  probe: LinkProbe,
  options: LinkProbeOptions = {},
): Promise<LinkProbeReport> {
  const nowMs = options.nowMs ?? Date.now();
  const sample = sampleForLinkCheck(vacancies, options.sample ?? DEFAULT_LINK_SAMPLE);

  const judged = await mapWithConcurrency(
    sample,
    options.concurrency ?? DEFAULT_LINK_CONCURRENCY,
    async (vacancy) => ({ vacancy, judgement: await judgeLink(vacancy, probe) }),
  );

  const { goneVacancyIds, openVacancyIds } = settleJudged(judged, options);

  return {
    census: {
      checkedAt: new Date(nowMs).toISOString(),
      open: openVacancyIds.length,
      gone: goneVacancyIds.length,
      unknown: judged.length - openVacancyIds.length - goneVacancyIds.length,
      checked: judged.length,
      sampledFrom: vacancies.length,
    },
    goneVacancyIds,
    openVacancyIds,
  };
}

/**
 * Сколько ждём ответа по ссылке. Проверка живости объявления не стоит того,
 * чтобы держать соединение дольше самого опроса площадки (`8_000` там же).
 */
const LINK_PROBE_TIMEOUT_MS = 8_000;

/** Ответы, которыми площадка говорит «этот метод я не принимаю». */
const HEAD_NOT_SUPPORTED = new Set([405, 501]);
/** 404/410 на HEAD — ещё не «снято»: часть площадок отдаёт так открытую вакансию. */
const HEAD_NEEDS_PAGE = new Set([...HEAD_NOT_SUPPORTED, 404, 410]);

export interface HttpLinkProbeOptions {
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
  /** B891: сразу страница, без HEAD: закрывать карточку можно только по ответу на GET. */
  readonly getOnly?: boolean;
}

// These hosts are ATS surfaces where HTTP 200 commonly serves an HTML job page.
const ATS_PAGE_HOST =
  /(?:^|\.)(?:greenhouse\.io|lever\.co|ashbyhq\.com|myworkdayjobs\.com|myworkdaysite\.com)$/iu;
const PAGE_PREFIX_LIMIT = 64 * 1024;
/** B985: у площадок с признаком в разметке он стоит дальше 64 КБ (Gupy, SmartRecruiters). */
const LONG_PAGE_PREFIX_LIMIT = 256 * 1024;
const WHOLE_PAGE_LIMIT = 4 * 1024 * 1024;
const PAGE_TITLE = /<title\b[^>]*>([^<]*)<\/title>/iu;
const CLOSED_HEADING =
  /^(?:job (?:not found|no longer available)|this (?:job|position|role) (?:is |has )?(?:closed|expired|been filled|no longer available)|vacancy not found)[.!]?$/iu;

function postingId(url: URL): string | null {
  return (
    url.searchParams.get('gh_jid') ??
    /(?:\/jobs?\/(?:[^/]+\/)?)?(?:^|\/|_)(\d{5,}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}|R[-_]?\d{4,})\/?$/iu.exec(
      url.pathname,
    )?.[1] ??
    null
  );
}

function redirectsToAnotherPosting(url: string, location: string): boolean {
  try {
    const original = new URL(url);
    const target = new URL(location, original);
    if (target.host !== original.host) return false;
    const before = postingId(original);
    const after = postingId(target);
    return Boolean(before && after && before.toLowerCase() !== after.toLowerCase());
  } catch {
    return false;
  }
}

/** Начало ответа: по умолчанию 64 КБ. */
export async function pagePrefix(
  response: Response,
  limit: number = PAGE_PREFIX_LIMIT,
): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder();
  let remaining = limit;
  let html = '';
  try {
    while (remaining > 0) {
      const chunk = await reader.read();
      if (chunk.done) break;
      html += decoder.decode(chunk.value.subarray(0, remaining), { stream: true });
      remaining -= chunk.value.length;
    }
    return html + decoder.decode();
  } finally {
    await reader.cancel().catch(() => {});
  }
}

function htmlPageSignal(html: string, url: string): LinkProbeOutcome['pageSignal'] {
  const title = PAGE_TITLE.exec(html)?.[1]?.trim() ?? '';
  if (
    /^(?:just a moment|attention required|access denied|verify (?:you are human|your browser))/iu.test(
      title,
    ) ||
    /<script\b[^>]+src=["'][^"']*\/cdn-cgi\/challenge-platform\//iu.test(html) ||
    isPaycomRefusal(html)
  ) {
    return 'challenge';
  }
  if (saysClosed(url, html)) return 'closed';
  const canonical = /<link\b[^>]*\brel=["']canonical["'][^>]*\bhref=["']([^"']+)["']/iu.exec(
    html,
  )?.[1];
  if (canonical && redirectsToAnotherPosting(url, canonical)) return 'different_posting';
  const heading = /<h1\b[^>]*>([^<]*)<\/h1>/iu.exec(html)?.[1]?.trim() ?? '';
  if (CLOSED_HEADING.test(title) || CLOSED_HEADING.test(heading)) return 'closed';
  if (hrmosApplyClosed(url, html)) return 'closed';
  return undefined;
}

const VACANCY_MARK = /JobPosting|<h1\b[^>]*>(?:\s|<[^>]+>)*[^<\s]/iu;

function withPage(outcome: LinkProbeOutcome, html: string, url: string): LinkProbeOutcome {
  if (namesClosed(url)) {
    if (!platformSaysClosed(url, html)) return outcome;
    return { ...outcome, pageSignal: closedTextRetires(url) ? 'closed' : 'no_posting' };
  }
  const pageSignal = htmlPageSignal(html, url);
  if (pageSignal) return { ...outcome, pageSignal };
  // Paycom отдаёт 200 и по снятой вакансии; у открытых разметка стоит в первых 2 КБ (замер 25.12).
  // Без неё не «открыта»; и не «снята»: такая страница бывает и у вакансии из списка доски.
  if (new URL(url).hostname === 'www.paycomonline.net' && !html.includes('JobPosting'))
    return { ...outcome, pageSignal: 'no_posting' };
  return VACANCY_MARK.test(html) || saysOpen(html) ? outcome : { ...outcome, bare: true };
}

function outcomeOf(response: Response): LinkProbeOutcome {
  const location = response.headers.get('location');
  return location ? { status: response.status, location } : { status: response.status };
}

/** Этим адресам HEAD не отвечает о вакансии: читается сразу страница. */
function needsGet(url: string): boolean {
  const { hostname } = new URL(url);
  // Paycom отвечает 200 и на отказ по месту запроса: по HEAD его не отличить.
  const pageOnly = hostname === 'apply.workable.com' || hostname === 'www.paycomonline.net';
  const card =
    Boolean(platformCardUrl(url)) || isPostingPage(url) || saraminCard(url) !== undefined;
  return pageOnly || card || isPinpointPosting(url) || hasClosedPageText(url);
}

function noteOpenWithoutClosedText(url: string, outcome: LinkProbeOutcome): void {
  if (outcome.status !== 200 || outcome.pageSignal !== undefined) return;
  const platform = closedPagePlatform(url);
  if (platform) noteClosedTextAbsent(platform, url);
}

/** Карточка InHire отвечает 200 и на вакансию, убранную из списка. */
async function isUnlistedCard(url: string, page: Response): Promise<boolean> {
  if (!platformCardHeaders(url)['X-Tenant'] || !page.ok) return false;
  return /"status"\s*:\s*"unlisted"/u.test(await pagePrefix(page));
}

async function htmlOf(url: string, page: Response): Promise<string | undefined> {
  if (!page.ok || !page.headers.get('content-type')?.includes('text/html')) return undefined;
  // Saramin и JobKorea пишут «закрыто» не в начале страницы.
  if (namesClosed(url)) return pagePrefix(page, WHOLE_PAGE_LIMIT);
  return pagePrefix(page, hasClosedPageText(url) ? LONG_PAGE_PREFIX_LIMIT : undefined);
}

const probeHeaders = (url: string): Record<string, string> => ({
  'User-Agent': 'openqareer/1.0 (support@openqareer.com)',
  ...platformCardHeaders(url),
  ...(saraminCard(url) ? { Referer: saraminCard(url)!.referer } : {}),
});

export function createHttpLinkProbe(options: HttpLinkProbeOptions = {}): LinkProbe {
  // Адрес приходит из чужой ленты: имя и ответ DNS проверяются при соединении.
  const fetchImpl = guardWebFetch(options.fetchImpl ?? fetch);
  const timeoutMs = options.timeoutMs ?? LINK_PROBE_TIMEOUT_MS;

  async function ask(url: string, method: 'HEAD' | 'GET'): Promise<Response> {
    const saramin = saraminCard(url);
    return fetchImpl(saramin?.url ?? platformCardUrl(url) ?? url, {
      method,
      // Переход не выполняется: адрес назначения выбирает чужая площадка, и
      // следовать за ним — значит снова открыть тот же путь во внутреннюю сеть.
      // Сверяем адрес из Location без нового запроса.
      redirect: 'manual',
      headers: probeHeaders(url),
      signal: AbortSignal.timeout(timeoutMs),
    });
  }

  const askFeed = officialFeedAsker((feedUrl) => ask(feedUrl, 'GET'));

  /** 404 по ссылке снимает вакансию, только когда её нет и в официальной ленте (B891). */
  async function againstFeed(url: string, outcome: LinkProbeOutcome): Promise<LinkProbeOutcome> {
    if (outcome.status !== 404 && outcome.status !== 410) return outcome;
    const answer = await askFeed(url);
    return answer === 'listed' || answer === 'unread'
      ? { ...outcome, pageSignal: 'feed_keeps' }
      : outcome;
  }

  const probeAddress = async (url: string): Promise<LinkProbeOutcome> => {
    try {
      // Карточка площадки на HEAD отвечает 405: сразу GET.
      let refused: Response | undefined;
      const headWorks = !options.getOnly && !needsGet(url);
      if (headWorks && !ATS_PAGE_HOST.test(new URL(url).hostname)) {
        const head = await ask(url, 'HEAD');
        if (!HEAD_NEEDS_PAGE.has(head.status)) return outcomeOf(head);
        if (!HEAD_NOT_SUPPORTED.has(head.status)) refused = head;
      }
      const { page, closed } = await askPage(url, (target) => ask(target, 'GET'));
      if (closed) return closed;
      // Отказ HEAD отменяет только сама страница: переход (на «не найдено») его не отменяет.
      if (refused && page.status >= 300 && page.status < 400)
        return againstFeed(url, outcomeOf(refused));
      const outcome = await againstFeed(url, outcomeOf(page));
      try {
        if (await isUnlistedCard(url, page)) return { ...outcome, pageSignal: 'unlisted' };
        const html = await htmlOf(url, page);
        if (html === undefined) return outcome;
        const read = withPage(outcome, html, url);
        noteOpenWithoutClosedText(url, read);
        return read;
      } finally {
        if (page.body && !page.body.locked) await page.body.cancel().catch(() => {});
      }
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  };

  return followingHttps(viaSmartRecruitersApi(probeAddress, (target) => ask(target, 'GET')));
}

/** Переход с http на тот же адрес по https не говорит о вакансии ничего: спрашиваем https. */
function followingHttps(probe: LinkProbe): LinkProbe {
  return async (url) => {
    const outcome = await probe(url);
    const secure = httpsUpgrade(url, outcome);
    return secure ? probe(secure) : outcome;
  };
}

function httpsUpgrade(url: string, { status, location }: LinkProbeOutcome): string | undefined {
  if (!location || !status || status < 300 || status >= 400) return undefined;
  const from = new URL(url);
  if (from.protocol !== 'http:') return undefined;
  from.protocol = 'https:';
  return new URL(location, url).href === from.href ? from.href : undefined;
}
