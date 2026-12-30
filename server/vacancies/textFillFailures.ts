/**
 * B891: почему дозаполнение текста не дошло до записи. В журнал идут только метка причины, id площадки
 * и счётчики: ни текста вакансии, ни адреса (в нём бывают параметры), ни строки пула.
 */
export type FailureReason =
  | 'no_url'
  | 'network'
  | 'timeout'
  | 'reset'
  | 'dns'
  | 'tls'
  /** Нет дороги до хоста. */
  | 'unreachable'
  /** Ответ не разобрался как HTTP. */
  | 'bad_http'
  | 'bad_body'
  | 'too_large'
  | 'not_listed'
  | 'http_4xx'
  | 'http_5xx'
  | 'http_other'
  | 'no_text'
  /** Проверка Cloudflare «вы не бот»: хост ждёт часы, карточка попытку не теряет. */
  | 'challenge'
  /** Правила обхода сайта запрещают страницу: запроса не было. */
  | 'robots'
  | 'write_failed'
  | 'scan_failed';

export interface WriteErrorNote {
  readonly name: string;
  readonly message: string;
}

export interface FailureReport {
  /** Причины по семействам: `{ 'ats-oracle': { no_text: 3 } }`. */
  readonly failedBy: Readonly<Record<string, Readonly<Partial<Record<FailureReason, number>>>>>;
  /** Площадки с наибольшим числом неудач за такт. */
  readonly worstSources: readonly { readonly sourceId: string; readonly failed: number }[];
  /** Ошибки записи в пул без повторов. */
  readonly writeErrors: readonly WriteErrorNote[];
}

const WORST_SOURCES = 5;
const WRITE_ERRORS = 3;
const MESSAGE_CHARS = 200;

export function reasonForStatus(status: number): FailureReason {
  if (status >= 500) return 'http_5xx';
  return status >= 400 ? 'http_4xx' : 'http_other';
}

const RESET_CODES = new Set([
  'ECONNRESET',
  'ECONNABORTED',
  'UND_ERR_SOCKET',
  'EPIPE',
  'ECONNREFUSED',
]);
const TIMEOUT_CODES = new Set([
  'ETIMEDOUT',
  'UND_ERR_CONNECT_TIMEOUT',
  'UND_ERR_HEADERS_TIMEOUT',
  'UND_ERR_BODY_TIMEOUT',
]);
const UNREACHABLE_CODES = new Set(['EHOSTUNREACH', 'ENETUNREACH']);
const DNS_CODES = new Set(['ENOTFOUND', 'EAI_AGAIN']);

/** Сетевые причины: карточка тут ни при чём, попытка ей не засчитывается. */
export const NETWORK_REASONS: ReadonlySet<FailureReason> = new Set([
  'network',
  'timeout',
  'reset',
  'dns',
  'tls',
  'unreachable',
  'bad_http',
]);

/**
 * B886: повтор ответа не изменит: вакансии на площадке нет, читать её нельзя или описания нет.
 * Просьба остановиться и сбой сети сюда не входят: карточка тут ни при чём.
 */
export const FINAL_REASONS: ReadonlySet<FailureReason> = new Set([
  'no_url',
  'not_listed',
  'http_4xx',
  'http_other',
  'no_text',
  'robots',
  'too_large',
]);

/** Причина исключения запроса по имени и коду ошибки; текст ошибки и адрес не читаются. */
export function reasonForError(error: unknown): FailureReason {
  const name = error instanceof Error ? error.name : '';
  if (name === 'TimeoutError' || name === 'AbortError') return 'timeout';
  if (name === 'SyntaxError') return 'bad_body';
  if (name === 'BodyTooLargeError') return 'too_large';
  const cause =
    error instanceof Error ? (error.cause as { code?: unknown } | undefined) : undefined;
  const code = typeof cause?.code === 'string' ? cause.code : '';
  if (RESET_CODES.has(code)) return 'reset';
  if (TIMEOUT_CODES.has(code)) return 'timeout';
  if (UNREACHABLE_CODES.has(code)) return 'unreachable';
  if (code.startsWith('HPE_')) return 'bad_http';
  if (DNS_CODES.has(code)) return 'dns';
  if (/^(ERR_TLS|ERR_SSL|CERT_|UNABLE_TO_|DEPTH_ZERO|SELF_SIGNED)/.test(code)) return 'tls';
  return 'network';
}

export class FailureLog {
  private readonly bySource = new Map<string, Map<FailureReason, number>>();
  private errors: WriteErrorNote[] = [];

  reset(): void {
    this.bySource.clear();
    this.errors = [];
  }

  add(sourceId: string, reason: FailureReason): void {
    const reasons = this.bySource.get(sourceId) ?? new Map<FailureReason, number>();
    reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
    this.bySource.set(sourceId, reasons);
  }

  has(sourceId: string, reason: FailureReason): boolean {
    return this.bySource.get(sourceId)?.has(reason) === true;
  }

  addWriteError(error: unknown): void {
    const note: WriteErrorNote =
      error instanceof Error
        ? { name: error.name, message: error.message.slice(0, MESSAGE_CHARS) }
        : { name: typeof error, message: '' };
    const seen = this.errors.some((e) => e.name === note.name && e.message === note.message);
    if (!seen && this.errors.length < WRITE_ERRORS) this.errors = [...this.errors, note];
  }

  report(familyOf: (sourceId: string) => string): FailureReport {
    const failedBy: Record<string, Partial<Record<FailureReason, number>>> = {};
    const totals: { sourceId: string; failed: number }[] = [];
    for (const [sourceId, reasons] of this.bySource) {
      const family = (failedBy[familyOf(sourceId)] ??= {});
      let failed = 0;
      for (const [reason, count] of reasons) {
        family[reason] = (family[reason] ?? 0) + count;
        failed += count;
      }
      totals.push({ sourceId, failed });
    }
    return {
      failedBy,
      worstSources: totals.sort((a, b) => b.failed - a.failed).slice(0, WORST_SOURCES),
      writeErrors: this.errors,
    };
  }
}

/**
 * Неудачи карточек внутри площадки: после `max` карточка не запрашивается до перезапуска.
 * B886: выборка читает строк на число исключений больше, поэтому чужие неудачи в неё не идут.
 */
export class AttemptLog {
  private readonly bySource = new Map<string, Map<string, number>>();

  constructor(private readonly max: number) {}

  /** Возвращает, кончились ли попытки. */
  add(sourceId: string, id: string, by: number): boolean {
    const tried = this.bySource.get(sourceId) ?? new Map<string, number>();
    const count = (tried.get(id) ?? 0) + by;
    this.bySource.set(sourceId, tried.set(id, count));
    return count >= this.max;
  }

  forget(sourceId: string, id: string): void {
    this.bySource.get(sourceId)?.delete(id);
  }

  exhausted(sourceId: string): string[] {
    const tried = this.bySource.get(sourceId) ?? [];
    return [...tried].filter(([, count]) => count >= this.max).map(([id]) => id);
  }
}

/** B886: столько пачек подряд без единого текста; на одиночном пути пачкой считаются пять карточек. */
const NO_TEXT_BATCHES = 5;
const NO_TEXT_SINGLE_BATCH = 5;

/** B891: ответы без текста подряд по площадке: дошла до предела — у неё текста нет, спрашивать незачем. */
export class NoTextStreak {
  private readonly bySource = new Map<string, number>();

  add(sourceId: string, count: number): void {
    this.bySource.set(sourceId, (this.bySource.get(sourceId) ?? 0) + count);
  }

  forget(sourceId: string): void {
    this.bySource.delete(sourceId);
  }

  reached(sourceId: string, batch: number): boolean {
    const limit = NO_TEXT_BATCHES * Math.max(NO_TEXT_SINGLE_BATCH, batch);
    return (this.bySource.get(sourceId) ?? 0) >= limit;
  }
}

/** Через сколько спрашивать снова карточку, до которой не дотянулась сеть; дальше последнее. */
const NETWORK_RETRY_MS = [60 * 60_000, 6 * 60 * 60_000, 24 * 60 * 60_000] as const;
/** Столько отказов сети подряд, и карточка уступает место. */
const NETWORK_STREAK = 3;
/**
 * Когда не отвечает никто, отказ считается раз в столько. Иначе недоступные карточки, занявшие все
 * места, не уступили бы никогда: отвечать было бы некому.
 */
const NETWORK_ALONE_MS = 60 * 60_000;
/** Молчат больше площадок, чем мест в работе, — это сеть у нас: не считается ничего. */
const OUTAGE_SOURCES = 8;

interface NetworkCard {
  readonly streak: number;
  /** Сколько ответов было получено к этому отказу: без новых ответов сбой похож на наш. */
  readonly answersAt: number;
  readonly countedAtMs: number;
  readonly deferrals: number;
  readonly untilMs: number;
}

/**
 * B911: отказ сети не тратит попытку, и две карточки с недоступных сайтов держали 2 места из 8
 * сутки. Отказ считается сразу, если после прошлого кто-то другой ответил; при сбое у нас молчат
 * все, и тогда не чаще раза в час, а когда отказали больше восьми площадок, не считается вовсе. Память процесса, после перезапуска счёт с начала.
 */
export class NetworkBackoff {
  private answers = 0;
  /** Площадки с отказом после последнего ответа. */
  private readonly silent = new Set<string>();
  private readonly bySource = new Map<string, Map<string, NetworkCard>>();

  /** Площадка ответила чем угодно: сеть жива, а у этой карточки счёт с начала. */
  answered(sourceId: string, id: string): void {
    this.answers += 1;
    this.silent.clear();
    this.bySource.get(sourceId)?.delete(id);
  }

  /** `true` — карточка отложена этим отказом. */
  failed(sourceId: string, id: string, nowMs: number): boolean {
    const cards = this.bySource.get(sourceId) ?? new Map<string, NetworkCard>();
    const prior = cards.get(id);
    const alone = prior?.answersAt === this.answers;
    this.silent.add(sourceId);
    if (prior && alone) {
      if (this.silent.size > OUTAGE_SOURCES) return false;
      if (nowMs - prior.countedAtMs < NETWORK_ALONE_MS) return false;
    }
    const streak = (prior?.streak ?? 0) + 1;
    const deferrals = prior?.deferrals ?? 0;
    const defer = streak >= NETWORK_STREAK;
    const wait = NETWORK_RETRY_MS[Math.min(deferrals, NETWORK_RETRY_MS.length - 1)]!;
    this.bySource.set(
      sourceId,
      cards.set(id, {
        // После паузы хватает одного отказа, чтобы отложить на следующий срок.
        streak: defer ? NETWORK_STREAK - 1 : streak,
        answersAt: this.answers,
        countedAtMs: nowMs,
        deferrals: defer ? deferrals + 1 : deferrals,
        untilMs: defer ? nowMs + wait : 0,
      }),
    );
    return defer;
  }

  /** Человек снова открыл карточку площадки: пауза снимается, следующий отказ вернёт её. */
  reopen(sourceId: string): void {
    const cards = this.bySource.get(sourceId);
    cards?.forEach((card, id) => cards.set(id, { ...card, untilMs: 0 }));
  }

  /** Карточки площадки, которым ещё рано. */
  deferred(sourceId: string, nowMs: number): string[] {
    const cards = this.bySource.get(sourceId) ?? [];
    return [...cards].filter(([, card]) => card.untilMs > nowMs).map(([id]) => id);
  }
}
