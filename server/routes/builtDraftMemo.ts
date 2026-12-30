import { createHash } from 'node:crypto';

/** Кандидатов и вакансий, у которых помнится последняя сборка; давние уходят первыми. */
const MAX_ENTRIES = 1_000;

/** Что собралось: черновик и прежние сборки, среди которых одобренной не нашлось. */
export interface BuiltDraft {
  readonly id: string;
  readonly past: readonly string[];
}

/**
 * B989: резюме под вакансию собирается сотни миллисекунд, и сервер в это время никому не отвечает.
 * Пока профиль, вакансия, её разбор и решения кандидата те же, соберётся та же версия: помнится её
 * номер, а текст читается из базы. В памяти только отпечатки и номера, личных данных в ней нет.
 */
export class BuiltDraftMemo {
  private readonly entries = new Map<string, BuiltDraft>();

  get(key: string): BuiltDraft | undefined {
    const found = this.entries.get(key);
    if (!found) return undefined;
    this.entries.delete(key);
    this.entries.set(key, found);
    return found;
  }

  set(key: string, built: BuiltDraft): void {
    this.entries.delete(key);
    this.entries.set(key, built);
    const [oldest] = this.entries.keys();
    if (this.entries.size > MAX_ENTRIES && oldest !== undefined) this.entries.delete(oldest);
  }
}

/** Отпечаток всего, из чего собирается версия. */
export const builtDraftKey = (inputs: readonly unknown[]): string =>
  createHash('sha256').update(JSON.stringify(inputs)).digest('base64url');
