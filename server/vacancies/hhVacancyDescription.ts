import { decodeFeedEntities, htmlToFeedText } from '../connectors/feedText';
import type { HhSearchTransport, HhSearchTransportResult } from './hhSearchFetcher';
import type { HhTextPauseStore } from './hhTextPause';
import type { HhTextRateController } from './hhTextRate';

/** Не чаще одного чтения карточки в секунду — медленнее обычного просмотра человеком. */
const DEFAULT_MIN_INTERVAL_MS = 1_000;
const DEFAULT_MAX_PENDING_REQUESTS = 40;
const DESCRIPTION_OPEN = /<(div|section|article)[^>]*data-qa=["']vacancy-description["'][^>]*>/i;

export interface HhVacancyDetails {
  readonly description?: string;
  readonly skills: readonly string[];
  /** Работодатель снял вакансию (статус в данных страницы) или удалил её (ответ 404). */
  readonly archived?: boolean;
  /**
   * Признак блокировки площадки (B535): `refused` — hh ответил 403/429/451,
   * `backoff` — загрузчик выжидает после такого отказа и запроса не делал.
   */
  readonly blocked?: 'refused' | 'backoff';
  /** 02.11: «работодатель ограничил доступ» — текста этой карточке не будет, это не сбой. */
  readonly restricted?: boolean;
}

/** Ответы, которыми hh отказывает нам, а не одной карточке. */
const REFUSAL_STATUSES = new Set([403, 429, 451]);
const BACKOFF: HhVacancyDetails = { blocked: 'backoff', skills: [] };

// Статус самой вакансии в данных страницы. Текст «Вакансия в архиве» не годится:
// он есть в словаре переводов каждой страницы hh и снимал живые вакансии (B312).
/**
 * 403 for one card: «Работодатель ограничил доступ». Not the i18n text (every page has it,
 * B312) but the page state. It fails that card only; a bare 403 is still a platform refusal.
 */
const FORBIDDEN_VACANCY_MARKER =
  /(?:&#34;|")forbidden(?:&#34;|"):true,(?:&#34;|")errorPage(?:&#34;|"):\{(?:&#34;|")isError(?:&#34;|"):true/u;
export function isForbiddenVacancyPage(body: string | undefined): boolean {
  return Boolean(body) && FORBIDDEN_VACANCY_MARKER.test(body!);
}
const ARCHIVED_MARKER = /(?:&#34;|")status(?:&#34;|"):\{(?:&#34;|")archived(?:&#34;|"):true/u;

/**
 * 01.11: hh отвечает 404 на удалённую вакансию — это статус ответа, не текст страницы.
 * 30.11: архивную отдаёт и за 403 «доступ ограничен» — она тоже снята (B797).
 */
function isGoneAnswer(status: number, body: string): boolean {
  if (status === 404) return true;
  return status === 403 && isForbiddenVacancyPage(body) && ARCHIVED_MARKER.test(body);
}

export interface HhVacancyDescriptionLoaderOptions {
  readonly transport: HhSearchTransport;
  readonly sleep: (ms: number) => Promise<void>;
  readonly now?: () => number;
  readonly minIntervalMs?: number;
  readonly failedCacheTtlMs?: number;
  readonly failedCacheJitterMs?: number;
  readonly random?: () => number;
  readonly maxPendingRequests?: number;
  /**
   * 03.11: запросов в полёте одновременно. Старты по-прежнему разнесены на
   * `minIntervalMs`, так что скорость не выше одного запроса в секунду; конвейер
   * лишь не ждёт ответа перед следующим стартом. По умолчанию 1 (как раньше).
   */
  readonly maxConcurrent?: number;
  /** 03.11: адаптивный темп (AIMD); если задан, он заменяет `minIntervalMs` и `maxConcurrent`. */
  readonly rate?: HhTextRateController;
  /** B901: пауза и счётчик отказов, переживающие перезапуск. */
  readonly pause?: HhTextPauseStore;
  /** B797: площадка отказала на запрос — вид ответа для журнала, без текста страницы. */
  readonly onRefusal?: (shape: HhRefusalShape) => void;
}

export interface HhRefusalShape {
  /** B901: капча видна в журнале без разбора остальных полей. */
  readonly reason: 'captcha' | 'refused';
  readonly vacancyId: string;
  /** Заголовок отказной страницы — без остального её текста. */
  readonly title: string;
  readonly code: number;
  readonly route: 'direct' | 'fallback';
  readonly captcha: boolean;
  /** На странице есть состояние вакансии: это карточка, а не заглушка. */
  readonly vacancyState: boolean;
  readonly length: number;
  readonly retryAfterMs?: number;
}

/**
 * Капчу узнаём по её заголовку и форме. Слово «captcha» есть на каждой странице hh (строка
 * перевода), и любая страница 200 без карточки считалась капчей (прод 22.12, B901).
 */
const CAPTCHA_PAGE_MARKER =
  /<title[^>]*>[^<]*не робот|(?:data-qa|id)=["']captcha["']|class=["'](?:[^"']*\s)?captcha(?:-container)?["'\s]/iu;
const CAPTCHA_WORD = /captcha/i;
/** Сколько символов заголовка страницы уходит в журнал отказа. */
const LOGGED_TITLE_CHARS = 120;

/** Состояние вакансии есть только на странице карточки. */
const VACANCY_STATUS_MARKER = /(?:&#34;|")status(?:&#34;|"):\{(?:&#34;|")archived(?:&#34;|"):/u;

function pathOf(url: string | undefined): string {
  if (!url) return '';
  try {
    return new URL(url).pathname;
  } catch {
    return '';
  }
}

function isCaptchaPage({ body, finalUrl }: HhSearchTransportResult): boolean {
  if (pathOf(finalUrl).startsWith('/account/captcha')) return true;
  return CAPTCHA_PAGE_MARKER.test(body) && !VACANCY_STATUS_MARKER.test(body);
}

/** Партнёрскую вакансию hh уводит на статью: карточки и текста у неё нет. */
function isArticleRedirect({ finalUrl }: HhSearchTransportResult): boolean {
  return pathOf(finalUrl).startsWith('/article/');
}

/** Пауза после отказа удваивается с каждым подряд идущим, но не дольше этого. */
const MAX_REFUSAL_BACKOFF_MS = 15 * 60 * 1_000;
/** B901: пока подряд идёт капча, частые повторы её только продлевают. */
const MAX_CAPTCHA_BACKOFF_MS = 2 * 60 * 60 * 1_000;
/** Столько подряд ответов 5xx/сбоев сети считаются сбоем площадки, а не карточки. */
const TRANSIENT_STREAK_TO_PAUSE = 3;

interface CachedHhVacancyDetails {
  readonly details?: HhVacancyDetails;
  readonly retryAt?: number;
  readonly failure?: string;
}

/** B929: почему из ответа не вышло текста — одним словом для журнала. */
function failureReason(response: HhSearchTransportResult | undefined, refused: boolean): string {
  if (!response) return 'network';
  if (refused) return 'refused';
  return response.status === 200 ? 'page_without_text' : `http_${response.status}`;
}

/** 403/429/451 без пометки «работодатель ограничил доступ» — отказ нам, а не карточке. */
function isBareRefusal({ status, body }: HhSearchTransportResult): boolean {
  return REFUSAL_STATUSES.has(status) && !FORBIDDEN_VACANCY_MARKER.test(body);
}

/** Ответ 200 без текста: капча — отказ нам, статья вместо вакансии — текста не будет. */
function pageWithoutText(response: HhSearchTransportResult) {
  const refused = isCaptchaPage(response);
  return { refused, restricted: !refused && isArticleRedirect(response) };
}

function refusalShape(response: HhSearchTransportResult, url: string): HhRefusalShape {
  return {
    reason: isCaptchaPage(response) ? 'captcha' : 'refused',
    vacancyId: pathOf(url).split('/').at(-1) ?? '',
    title: (/<title[^>]*>([^<]*)/i.exec(response.body)?.[1] ?? '')
      .trim()
      .slice(0, LOGGED_TITLE_CHARS),
    code: response.status,
    route: response.via ?? 'direct',
    captcha: CAPTCHA_WORD.test(response.body),
    vacancyState: VACANCY_STATUS_MARKER.test(response.body),
    length: response.body.length,
    ...(response.retryAfterMs !== undefined ? { retryAfterMs: response.retryAfterMs } : {}),
  };
}

function isHhVacancyUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' && (url.hostname === 'hh.ru' || url.hostname.endsWith('.hh.ru'))
    );
  } catch {
    return false;
  }
}

/** Содержимое блока до его собственного закрытия: заголовки внутри текста — тоже `div`. */
function descriptionHtml(page: string): string {
  const open = DESCRIPTION_OPEN.exec(page);
  if (!open) return '';
  const start = open.index + open[0].length;
  const tags = new RegExp(`<(/?)${open[1]}\\b[^>]*>`, 'gi');
  tags.lastIndex = start;
  let depth = 1;
  for (let tag = tags.exec(page); tag; tag = tags.exec(page)) {
    depth += tag[1] ? -1 : 1;
    if (depth === 0) return page.slice(start, tag.index);
  }
  return '';
}

function descriptionFromPage(page: string): string | undefined {
  const description = htmlToFeedText(descriptionHtml(page));
  return description || undefined;
}

function skillsFromPage(page: string): string[] {
  const pattern =
    /<(?:div|span|li)[^>]*data-qa=["'][^"']*skills-element[^"']*["'][^>]*>([\s\S]*?)<\/(?:div|span|li)>/gi;
  const skills: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(page)) !== null) {
    const raw = match[1].replace(/<[^>]+>/g, ' ');
    const text = decodeFeedEntities(raw).replace(/\s+/g, ' ').trim();
    if (text && !skills.includes(text)) {
      skills.push(text);
    }
  }
  if (skills.length > 0) return skills;

  const fallbackPattern =
    /<(?:div|span|li)[^>]*data-qa=["'][^"']*bloko-tag__text[^"']*["'][^>]*>([\s\S]*?)<\/(?:div|span|li)>/gi;
  while ((match = fallbackPattern.exec(page)) !== null) {
    const raw = match[1].replace(/<[^>]+>/g, ' ');
    const text = decodeFeedEntities(raw).replace(/\s+/g, ' ').trim();
    if (text && !skills.includes(text)) {
      skills.push(text);
    }
  }
  return skills;
}

function detailsFromPage(body: string): HhVacancyDetails | undefined {
  if (ARCHIVED_MARKER.test(body)) return { archived: true, skills: [] };
  const description = descriptionFromPage(body);
  const skills = skillsFromPage(body);
  return description || skills.length > 0 ? { description, skills } : undefined;
}

/**
 * Ленивый читатель одной карточки hh.ru. Успех кешируется, а отказ — только
 * на короткий TTL, чтобы временная ошибка не лишала вакансию требований навсегда.
 */
export class HhVacancyDescriptionLoader {
  private readonly cached = new Map<string, CachedHhVacancyDetails>();
  private readonly inFlight = new Map<string, Promise<HhVacancyDetails | undefined>>();
  private requestQueue: Promise<void> = Promise.resolve();
  private active = 0;
  private readonly slotWaiters: Array<() => void> = [];
  private refusalStreak = 0;
  private transientStreak = 0;
  private lastRequestAt = Number.NEGATIVE_INFINITY;
  private retryAfter = Number.NEGATIVE_INFINITY;

  constructor(private readonly options: HhVacancyDescriptionLoaderOptions) {}

  rateControl(): HhTextRateController | undefined {
    return this.options.rate;
  }

  isLoaded(url: string): boolean {
    const cached = this.cached.get(url);
    if (!cached) return false;
    if (cached.retryAt !== undefined && cached.retryAt <= (this.options.now ?? Date.now)()) {
      this.cached.delete(url);
      return false;
    }
    return true;
  }

  /** B797: сверка живости читает карточку заново, мимо памяти прочитанных. */
  recheck(url: string): Promise<HhVacancyDetails | undefined> {
    this.cached.delete(url);
    return this.load(url);
  }

  /** B929: чем кончилась последняя попытка, не давшая текста. */
  failureOf(url: string): string | undefined {
    return this.cached.get(url)?.failure;
  }

  load(url: string): Promise<HhVacancyDetails | undefined> {
    if (!isHhVacancyUrl(url)) return Promise.resolve(undefined);
    if (this.isLoaded(url)) return Promise.resolve(this.cached.get(url)?.details);
    const pending = this.inFlight.get(url);
    if (pending) return pending;
    this.restorePause();
    if (this.retryAfter > (this.options.now ?? Date.now)()) return Promise.resolve(BACKOFF);
    const maxPendingRequests = Math.max(
      1,
      Math.floor(this.options.maxPendingRequests ?? DEFAULT_MAX_PENDING_REQUESTS),
    );
    if (this.inFlight.size >= maxPendingRequests) return Promise.resolve(BACKOFF);

    // Очередь держит только старт запроса (слот и пауза), не ответ: так ответы перекрываются.
    const started = this.requestQueue.then(() => this.start(url));
    this.requestQueue = started.then(
      () => undefined,
      () => undefined,
    );
    const request = started.then((early) => (early.done ? early.details : this.finish(url)));
    this.inFlight.set(url, request);
    void request.then(
      () => this.inFlight.delete(url),
      () => this.inFlight.delete(url),
    );
    return request;
  }

  /** Пауза, записанная прошлым или соседним процессом. */
  private restorePause(): void {
    const saved = this.options.pause?.load();
    if (!saved) return;
    this.retryAfter = Math.max(this.retryAfter, saved.until);
    this.refusalStreak = saved.streak;
  }

  private resetStreaks(): void {
    if (this.refusalStreak > 0) this.options.pause?.save({ until: 0, streak: 0 });
    this.refusalStreak = 0;
    this.transientStreak = 0;
  }

  private async acquireSlot(): Promise<void> {
    const max = this.options.rate
      ? this.options.rate.maxInFlight()
      : Math.max(1, Math.floor(this.options.maxConcurrent ?? 1));
    while (this.active >= max) {
      await new Promise<void>((resolve) => this.slotWaiters.push(resolve));
    }
    this.active += 1;
  }

  private releaseSlot(): void {
    this.active -= 1;
    this.slotWaiters.shift()?.();
  }

  /** Ждёт слот и паузу между стартами; `done` — ответ уже известен без сети. */
  private async start(
    url: string,
  ): Promise<{ done: true; details: HhVacancyDetails | undefined } | { done: false }> {
    if (this.isLoaded(url)) return { done: true, details: this.cached.get(url)?.details };
    const now = this.options.now ?? Date.now;
    if (this.retryAfter > now()) return { done: true, details: BACKOFF };
    await this.acquireSlot();
    const delay = Math.max(
      0,
      (this.options.rate?.intervalMs() ?? this.options.minIntervalMs ?? DEFAULT_MIN_INTERVAL_MS) -
        (now() - this.lastRequestAt),
    );
    try {
      if (delay > 0) await this.options.sleep(delay);
    } catch (error) {
      this.releaseSlot();
      throw error;
    }
    this.lastRequestAt = now();
    return { done: false };
  }

  private async finish(url: string): Promise<HhVacancyDetails | undefined> {
    try {
      return await this.loadFromTransport(url);
    } finally {
      this.releaseSlot();
    }
  }

  /** 03.11: подряд идущие отказы удваивают паузу (60 с, 2, 4 ...); сбои 5xx — после серии. */
  private extendPause(
    refused: boolean,
    baseMs: number,
    jitterMs: number,
    nowMs: number,
    serverWaitMs = 0,
    capMs = MAX_REFUSAL_BACKOFF_MS,
  ): void {
    if (refused) {
      this.refusalStreak += 1;
      const grown = Math.min(baseMs * 2 ** (this.refusalStreak - 1), capMs);
      const waited = Math.max(grown + jitterMs, Math.min(serverWaitMs, capMs));
      this.retryAfter = Math.max(this.retryAfter, nowMs + waited);
      this.options.pause?.save({ until: this.retryAfter, streak: this.refusalStreak });
    } else if (this.transientStreak >= TRANSIENT_STREAK_TO_PAUSE) {
      const grown = Math.min(
        baseMs * 2 ** (this.transientStreak - TRANSIENT_STREAK_TO_PAUSE),
        MAX_REFUSAL_BACKOFF_MS,
      );
      this.retryAfter = Math.max(this.retryAfter, nowMs + grown);
    }
  }

  private jitterMs(): number {
    const bound = Math.max(0, this.options.failedCacheJitterMs ?? 5_000);
    const random = Math.max(0, Math.min(1, (this.options.random ?? Math.random)()));
    return Math.floor(random * bound);
  }

  /** Пишет вид отказа в журнал; отвечает, капча ли это. */
  private reportRefusal(response: HhSearchTransportResult, url: string): boolean {
    const shape = refusalShape(response, url);
    this.options.onRefusal?.(shape);
    return shape.reason === 'captcha';
  }

  private recordRate(refused: boolean, transient: boolean): void {
    this.options.rate?.record(refused ? 'refusal' : transient ? 'server_error' : 'ok');
  }

  private async loadFromTransport(url: string): Promise<HhVacancyDetails | undefined> {
    const now = this.options.now ?? Date.now;
    let details: HhVacancyDetails | undefined;
    let refused = false;
    let restricted = false;
    let captcha = false;
    let transient = false;
    let serverWaitMs = 0;
    let answer: HhSearchTransportResult | undefined;
    try {
      const response = (answer = await this.options.transport(url));
      transient = response.status === 429 || response.status >= 500;
      refused = isBareRefusal(response);
      restricted = response.status === 403 && FORBIDDEN_VACANCY_MARKER.test(response.body);
      serverWaitMs = response.retryAfterMs ?? 0;
      if (isGoneAnswer(response.status, response.body)) details = { archived: true, skills: [] };
      else if (response.status === 200) {
        details = detailsFromPage(response.body);
        if (!details) ({ refused, restricted } = pageWithoutText(response));
      }
      if (refused) captcha = this.reportRefusal(response, url);
    } catch {
      transient = true;
    }
    this.recordRate(refused, transient);
    if (details || restricted) {
      this.resetStreaks();
    } else if (transient && !refused) {
      this.transientStreak += 1;
    }
    if (details) {
      this.cached.set(url, { details });
      return details;
    }
    const failedCacheTtlMs = Math.max(0, this.options.failedCacheTtlMs ?? 60_000);
    if (failedCacheTtlMs > 0) {
      const retryAt = now() + failedCacheTtlMs + this.jitterMs();
      this.cached.set(url, { retryAt, failure: failureReason(answer, refused) });
      // Общая пауза — только когда hh отказывает нам; сбой одной карточки
      // (404, страница без описания, сеть) остальных не держит (прод 21.10).
      this.extendPause(
        refused,
        failedCacheTtlMs,
        retryAt - now() - failedCacheTtlMs,
        now(),
        serverWaitMs,
        captcha ? MAX_CAPTCHA_BACKOFF_MS : MAX_REFUSAL_BACKOFF_MS,
      );
    }
    if (refused) return { blocked: 'refused', skills: [] };
    // Не кешируется как ответ: повтор через отступ решает, скрыт ли текст насовсем.
    return restricted ? { restricted: true, skills: [] } : undefined;
  }
}
