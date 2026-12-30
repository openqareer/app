import {
  ashbyRequired,
  bambooRequired,
  greenhouseRequired,
  leverRequired,
  recruiteeRequired,
  teamtailorRequired,
  type RequiredFields,
  workableRequired,
} from '../domain/siteFormFields';
import { boardFormAddress, boardFormRef, type BoardFormRef } from './boardFormReader';
import { greenhouseJobApi, greenhouseUrlRef, type GreenhouseJobRef } from './greenhouseQuestions';
import { readLimited } from './limitedBody';
import { withRequestTimeout } from './requestTimeout';

/**
 * B922: обязательные поля формы до автоотклика — из открытых ответов площадок, только чтением.
 * `unreadable` — площадку не читаем или вакансия снята; `failed` — сбой, `paused` —
 * площадка отказала или молчит и не запрашивалась: повтор в следующий проход.
 */
export type SiteFormReading = RequiredFields | 'unreadable' | 'failed' | 'paused';

/** Почему форма не прочиталась: для журнала, без адреса вакансии и данных кандидата. */
export interface SiteFormProblem {
  readonly board: Board;
  readonly reason: 'timeout' | 'network' | 'status' | 'too_large' | 'not_parsed';
  readonly ms: number;
  readonly status?: number;
}

export type SiteFormReader = (url: string, report?: (problem: SiteFormProblem) => void) => Promise<SiteFormReading>;

type Board = 'greenhouse' | 'ashby' | 'lever' | 'bamboohr' | 'workable' | BoardFormRef['board'];

interface FormRequest {
  /** Отказ 403 или 429 останавливает чтение всей площадки. */
  readonly board: Board;
  readonly url: string;
  readonly init?: Pick<RequestInit, 'method' | 'body'>;
  readonly parse: (body: string) => RequiredFields | null;
}

const READ_TIMEOUT_MS = 8_000;
/** Страница формы Lever — около 750 КБ. */
const MAX_FORM_BYTES = 2_000_000;
const HTML_BOARDS: ReadonlySet<Board> = new Set<Board>(['lever', 'teamtailor']);
const REFUSAL_PAUSE_MS = 6 * 60 * 60_000;
const UUID = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
const LEVER_PATH = new RegExp(`^/([a-z0-9][a-z0-9._-]{0,100})/(${UUID})(?:/|$)`, 'iu');
const ASHBY_PATH = new RegExp(`^/([^/]{1,200})/(${UUID})(?:/|$)`, 'iu');
const WORKABLE_PATH = /^(?:\/[^/]{1,100})?\/j\/([A-Z0-9]{6,20})(?:\/|$)/u;
const BAMBOO_HOST = /^[a-z0-9][a-z0-9-]{0,62}\.bamboohr\.com$/u;
const BAMBOO_PATH = /^\/(?:careers|jobs)\/(\d{1,12})(?:\/|$)/u;

const ASHBY_API = 'https://jobs.ashbyhq.com/api/non-user-graphql?op=ApiJobPosting';
const ASHBY_FORM = 'sections { fieldEntries { ... on FormFieldEntry { field isRequired } } }';
const ASHBY_QUERY = `query ApiJobPosting($board: String!, $job: String!) {
  jobPosting(organizationHostedJobsPageName: $board, jobPostingId: $job) {
    applicationForm { ${ASHBY_FORM} }
    surveyForms { ${ASHBY_FORM} }
  }
}`;

/** Площадка молчит: после стольких сбоев подряд остальные её формы ждут следующего прохода. */
const MAX_FAILURES = 3;
const FAILURE_PAUSE_MS = 5 * 60_000;

const pausedUntil = new Map<Board, number>();
const failures = new Map<Board, number>();
const pause = (board: Board, ms: number) => pausedUntil.set(board, Date.now() + ms);

function failed(board: Board): 'failed' {
  const count = (failures.get(board) ?? 0) + 1;
  failures.set(board, count % MAX_FAILURES);
  if (count === MAX_FAILURES) pause(board, FAILURE_PAUSE_MS);
  return 'failed';
}

const json =
  (parse: (payload: unknown) => RequiredFields | null) =>
  (body: string): RequiredFields | null =>
    parse(JSON.parse(body) as unknown);

function decoded(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

function ashbyRequest(path: string): FormRequest | null {
  const [, rawBoard = '', job = ''] = ASHBY_PATH.exec(path) ?? [];
  const board = decoded(rawBoard);
  if (!board || !job) return null;
  const body = JSON.stringify({ operationName: 'ApiJobPosting', variables: { board, job }, query: ASHBY_QUERY });
  return { board: 'ashby', url: ASHBY_API, init: { method: 'POST', body }, parse: json(ashbyRequired) };
}

/** Встроенная форма Greenhouse: `/embed/job_app?for=<доска>&token=<номер>`. */
function greenhouseRef(value: string): GreenhouseJobRef | null {
  if (!URL.canParse(value)) return null;
  const url = new URL(value);
  if (url.pathname !== '/embed/job_app') return greenhouseUrlRef(value);
  const [board, job] = ['for', 'token'].map((name) => encodeURIComponent(url.searchParams.get(name) ?? ''));
  return greenhouseUrlRef(`${url.origin}/${board}/jobs/${job}`);
}

function boardRequest(ref: BoardFormRef): FormRequest {
  const parse =
    ref.board === 'recruitee'
      ? json((payload) => recruiteeRequired(payload, ref.job))
      : (body: string) => teamtailorRequired(body, ref.job);
  return { board: ref.board, url: boardFormAddress(ref), parse };
}

/** Запрос собирается только из проверенных частей адреса на известном хосте; остальное — `null`. */
function formRequest(value: string): FormRequest | null {
  const greenhouse = greenhouseRef(value);
  if (greenhouse) return { board: 'greenhouse', url: greenhouseJobApi(greenhouse), parse: json(greenhouseRequired) };
  const board = boardFormRef(value);
  if (board) return boardRequest(board);
  if (!URL.canParse(value)) return null;
  const { protocol, port, username, password, hostname, pathname } = new URL(value);
  if (protocol !== 'https:' || port || username || password) return null;
  if (hostname === 'jobs.ashbyhq.com') return ashbyRequest(pathname);
  if (hostname === 'jobs.lever.co' || hostname === 'jobs.eu.lever.co') {
    const [, board, job] = LEVER_PATH.exec(pathname) ?? [];
    return board ? { board: 'lever', url: `https://${hostname}/${board}/${job}/apply`, parse: leverRequired } : null;
  }
  if (hostname === 'apply.workable.com') {
    const code = WORKABLE_PATH.exec(pathname)?.[1];
    return code ? { board: 'workable', url: `https://${hostname}/api/v1/jobs/${code}/form`, parse: json(workableRequired) } : null;
  }
  const job = BAMBOO_HOST.test(hostname) ? BAMBOO_PATH.exec(pathname)?.[1] : null;
  return job ? { board: 'bamboohr', url: `https://${hostname}/careers/${job}/detail`, parse: json(bambooRequired) } : null;
}

interface ReadContext {
  readonly fetchImpl: typeof fetch;
  readonly tell: (problem: Pick<SiteFormProblem, 'reason' | 'status'>) => void;
}

function refusedReading(board: Board, status: number): SiteFormReading {
  if (status === 403 || status === 429) {
    pause(board, REFUSAL_PAUSE_MS);
    return 'paused';
  }
  return status === 404 || status === 410 ? 'unreadable' : failed(board);
}

function parsedReading(body: string, parse: FormRequest['parse']): RequiredFields | null {
  try {
    return parse(body);
  } catch (error) {
    // Ответ пришёл, но это не JSON: форма не читается, а площадка работает.
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}

async function fetchForm({ board, url, init, parse }: FormRequest, { fetchImpl, tell }: ReadContext): Promise<SiteFormReading> {
  const deadline = Date.now() + READ_TIMEOUT_MS;
  try {
    return await withRequestTimeout(READ_TIMEOUT_MS, async (signal): Promise<SiteFormReading> => {
      const headers = {
        accept: HTML_BOARDS.has(board) ? 'text/html' : 'application/json',
        ...(init ? { 'content-type': 'application/json' } : {}),
      };
      const response = await fetchImpl(url, { ...init, signal, redirect: 'error', headers });
      if (!response.ok) {
        tell({ reason: 'status', status: response.status });
        return refusedReading(board, response.status);
      }
      const body = await readLimited(response, MAX_FORM_BYTES);
      failures.delete(board);
      const fields = body === null ? null : parsedReading(body, parse);
      if (!fields) tell({ reason: body === null ? 'too_large' : 'not_parsed', status: response.status });
      return fields ?? 'unreadable';
    });
  } catch {
    tell({ reason: Date.now() >= deadline ? 'timeout' : 'network' });
    return failed(board);
  }
}

const isPaused = (board: Board): boolean => (pausedUntil.get(board) ?? 0) > Date.now();

/** Площадка этой формы сейчас не читается: отказала или молчит. */
export function isSiteFormPaused(url: string): boolean {
  const request = formRequest(url);
  return request !== null && isPaused(request.board);
}

export async function readSiteForm(
  url: string,
  report: (problem: SiteFormProblem) => void = () => undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<SiteFormReading> {
  const request = formRequest(url);
  if (!request) return 'unreadable';
  const { board } = request;
  if (isPaused(board)) return 'paused';
  const startedAt = Date.now();
  return fetchForm(request, { fetchImpl, tell: (problem) => report({ board, ms: Date.now() - startedAt, ...problem }) });
}

/** Для тестов: забыть отказы и сбои площадок. */
export function resetSiteFormRefusals(): void {
  pausedUntil.clear();
  failures.clear();
}
