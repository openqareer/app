import type { UnifiedVacancy } from '../domain/unifiedVacancy';

export type ResultKind = 'full' | 'partial' | 'error';

/** B934: что сбор прочитал с одного источника. Время — чтения, не приёма. */
export interface BufferedResult {
  readonly sourceId: string;
  readonly readAtMs: number;
  readonly kind: ResultKind;
  readonly error?: string;
  readonly vacancies: readonly UnifiedVacancy[];
}

export interface StoredResult extends BufferedResult {
  /** Номер результата внутри одного файла буфера (эпохи). */
  readonly seq: number;
  readonly attempts: number;
}

/** Результат, который приём не смог применить. */
export interface ParkedResult {
  readonly seq: number;
  readonly sourceId: string;
  readonly readAtMs: number;
  readonly kind: ResultKind;
  readonly reason: string;
}
