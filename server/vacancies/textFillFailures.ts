/**
 * B891: почему дозаполнение текста не дошло до записи. В журнал идут только метка причины, id площадки
 * и счётчики: ни текста вакансии, ни адреса (в нём бывают параметры), ни строки пула.
 */
export type FailureReason =
  | 'no_url'
  | 'network'
  | 'http_4xx'
  | 'http_5xx'
  | 'http_other'
  | 'no_text'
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
