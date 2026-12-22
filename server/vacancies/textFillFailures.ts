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

const RESET_CODES = new Set(['ECONNRESET', 'UND_ERR_SOCKET', 'EPIPE', 'ECONNREFUSED', 'ETIMEDOUT']);
const DNS_CODES = new Set(['ENOTFOUND', 'EAI_AGAIN']);

/** Сетевые причины: карточка тут ни при чём, попытка ей не засчитывается. */
export const NETWORK_REASONS: ReadonlySet<FailureReason> = new Set([
  'network',
  'timeout',
  'reset',
  'dns',
  'tls',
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
  if (RESET_CODES.has(code)) return code === 'ETIMEDOUT' ? 'timeout' : 'reset';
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
