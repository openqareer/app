export interface LimitRule {
  readonly max: number;
  readonly windowMs: number;
}

export interface WindowHit {
  readonly count: number;
  /** Сколько миллисекунд осталось до конца окна. */
  readonly resetInMs: number;
}

/**
 * Счётчики лимитов до входа (B859): входят в базу, а не в память процесса, чтобы переживать
 * перезапуск и считаться общими между узлами приложения. Каждый метод — одна атомарная операция.
 */
export interface LimitStore {
  /**
   * Скользящее окно по нескольким ключам сразу: если хотя бы у одного ключа уже `max` событий
   * за окно, ничего не записывается и возвращается пауза в секундах (наибольшая по ключам);
   * иначе событие `now` записывается на каждый ключ и возвращается `null`.
   */
  checkAndRecord(keys: readonly string[], rule: LimitRule, now: number): Promise<number | null>;
  /**
   * Фиксированное окно со счётчиком для маршрутных лимитов `@fastify/rate-limit`. Когда счётчик
   * уже перешёл `max`, он не растёт и ничего не пишется: поток запросов сверх лимита не нагружает базу.
   */
  hit(key: string, windowMs: number, now: number, max: number): Promise<WindowHit>;
  /** Только для тестов. */
  clear(): Promise<void>;
}

export function retryAfterSeconds(oldestAt: number, windowMs: number, now: number): number {
  return Math.max(1, Math.ceil((oldestAt + windowMs - now) / 1_000));
}
