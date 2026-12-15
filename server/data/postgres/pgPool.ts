/**
 * Тонкий слой над драйвером PostgreSQL (B859). Остальной код видит только этот интерфейс,
 * поэтому драйвер заменяется без правок хранилищ, а общие правила — сроки, уничтожение
 * соединения после таймаута, неизвестный исход COMMIT — заданы здесь один раз.
 */
export type PgParam = string | number | boolean | null | Date | Buffer;

export interface PgSession {
  query<T extends object = Record<string, unknown>>(
    text: string,
    params?: readonly PgParam[],
  ): Promise<readonly T[]>;
}

export interface PgPool extends PgSession {
  /** Одна транзакция на одном соединении. Повторять тело автоматически нельзя. */
  transaction<T>(body: (tx: PgSession) => Promise<T>): Promise<T>;
  end(): Promise<void>;
}

export interface PgPoolOptions {
  /** Один адрес или несколько узлов: подходит только основной (не в режиме восстановления). */
  readonly urls: readonly string[];
  readonly max: number;
  readonly connectTimeoutMs: number;
  /** Серверные пределы: передаются параметрами соединения. */
  readonly statementTimeoutMs: number;
  readonly lockTimeoutMs: number;
  readonly idleInTransactionTimeoutMs: number;
  /** Собственный предел клиента вокруг запроса; по его истечении соединение уничтожается. */
  readonly queryDeadlineMs: number;
  readonly applicationName: string;
}

export const DEFAULT_PG_LIMITS = {
  max: 10,
  connectTimeoutMs: 5_000,
  statementTimeoutMs: 10_000,
  lockTimeoutMs: 5_000,
  idleInTransactionTimeoutMs: 15_000,
  queryDeadlineMs: 12_000,
  applicationName: 'openqareer',
} as const;

/** Запрос не уложился в срок; соединение уничтожено и в пул не вернулось. */
export class PgDeadlineError extends Error {
  constructor(readonly afterMs: number) {
    super(`postgres query exceeded ${afterMs} ms`);
    this.name = 'PgDeadlineError';
  }
}

/** Не удалось получить соединение с основным узлом. Запрос не отправлялся. */
export class PgUnavailableError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'PgUnavailableError';
  }
}

/**
 * COMMIT отправлен, но ответа нет: транзакция могла примениться, а могла нет. Автоматически
 * не повторять: проверять по ключу операции или показать ошибку пользователю.
 */
export class PgCommitOutcomeUnknownError extends Error {
  constructor(options?: { cause?: unknown }) {
    super('postgres commit outcome is unknown', options);
    this.name = 'PgCommitOutcomeUnknownError';
  }
}

/** Транзакция откатилась, хотя тело вернуло результат (ошибка SQL проглочена): запись не сохранена. */
export class PgTransactionRolledBackError extends Error {
  constructor(readonly command: string) {
    super(`postgres transaction ended with ${command}, not COMMIT: its writes were rolled back`);
    this.name = 'PgTransactionRolledBackError';
  }
}

/** Ошибка SQL с кодом SQLSTATE; драйвер-независимая. */
export class PgSqlError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly constraint: string | null,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = 'PgSqlError';
  }
}

export const SQLSTATE_UNIQUE_VIOLATION = '23505';
/** Запись на узле в режиме восстановления: узел перестал быть основным. */
export const SQLSTATE_READ_ONLY = '25006';

export function uniqueViolationOf(error: unknown): { constraint: string | null } | null {
  return error instanceof PgSqlError && error.code === SQLSTATE_UNIQUE_VIOLATION
    ? { constraint: error.constraint }
    : null;
}

/** Ошибка, после которой соединение нельзя возвращать в пул. */
export function poisonsConnection(error: unknown): boolean {
  if (error instanceof PgDeadlineError || error instanceof PgCommitOutcomeUnknownError) return true;
  if (error instanceof PgSqlError) {
    return error.code === SQLSTATE_READ_ONLY || error.code.startsWith('08') || error.code.startsWith('57P');
  }
  // Сетевой сбой драйвера (ECONNRESET, CONNECT_TIMEOUT, ...) несёт строковый код; ошибка тела
  // транзакции (своя логика) — нет, там достаточно ROLLBACK.
  return typeof (error as { code?: unknown } | null)?.code === 'string';
}

export async function withDeadline<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new PgDeadlineError(ms)), ms);
  });
  try {
    return await Promise.race([work, expired]);
  } finally {
    clearTimeout(timer);
    // Отставший результат не должен стать необработанным отказом.
    work.catch(() => undefined);
  }
}
