import type { RouteDeps } from './deps';

type Store = RouteDeps['candidateStore'];

/** Дольше этого числа кандидатов отметки списка в памяти не держим. */
const KEPT_CANDIDATES = 50;

/**
 * B989: что список «Откликов» узнал при прошлом открытии. Здесь только номера и ответы «разошлось или
 * нет»: текстов писем и резюме в памяти не остаётся. Ключ меняется вместе с тем, от чего ответ зависит,
 * и хранится только последнее чтение: лишнее уходит со следующим.
 */
export class LastRead<Value> {
  private readonly byStore = new WeakMap<Store, Map<string, ReadonlyMap<string, Value>>>();

  /** Чтение списка: известное берётся из прошлого раза, остальное считает `load`. */
  open(store: Store, candidateId: string) {
    const kept = this.byStore.get(store) ?? new Map<string, ReadonlyMap<string, Value>>();
    this.byStore.set(store, kept);
    const before = kept.get(candidateId);
    const now = new Map<string, Value>();
    return {
      read: (key: string, load: () => Value): Value => {
        const value = now.has(key) ? now.get(key)! : before?.has(key) ? before.get(key)! : load();
        now.set(key, value);
        return value;
      },
      keep: (): void => {
        kept.delete(candidateId);
        kept.set(candidateId, now);
        const [oldest] = kept.keys();
        if (kept.size > KEPT_CANDIDATES && oldest !== undefined) kept.delete(oldest);
      },
    };
  }
}
