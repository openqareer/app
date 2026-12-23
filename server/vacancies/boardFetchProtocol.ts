import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import type { SourceReading } from './multiSourceVacancyEngine';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import type { RobotsPolicy } from './robotsPolicyLoader';
import type { AtsProvider } from './atsBoardAdapters';
import type { ChannelTime } from './syncStages';

/** B903: ошибка через границу потоков — только то, по чему движок судит о площадке. */
export interface WireError {
  readonly name: string;
  readonly message: string;
  readonly code?: string;
  readonly statusCode?: number;
  readonly retryAfter?: string;
}

export type BoardReading = UnifiedVacancy[] | SourceReading;

export type BoardRequest =
  | {
      readonly kind: 'board';
      readonly id: number;
      readonly source: VacancySourceConfig;
      readonly query?: string;
    }
  | { readonly kind: 'board-abort'; readonly id: number }
  /** Очередь площадки дошла: поток может слать запрос. */
  | { readonly kind: 'gate-go'; readonly gate: number }
  | { readonly kind: 'gate-refused'; readonly gate: number; readonly error: WireError }
  | { readonly kind: 'robots-answer'; readonly ask: number; readonly policy: RobotsPolicy }
  | { readonly kind: 'robots-failed'; readonly ask: number; readonly error: WireError };

export type BoardReply =
  | {
      readonly kind: 'board-done';
      readonly id: number;
      readonly reading: BoardReading;
      readonly time: ChannelTime;
    }
  | {
      readonly kind: 'board-failed';
      readonly id: number;
      readonly error: WireError;
      readonly time: ChannelTime;
    }
  /** Темп площадки и отдых после 429 живут только в главном потоке. */
  | {
      readonly kind: 'gate-acquire';
      readonly gate: number;
      readonly provider: AtsProvider;
      readonly robotsDelayMs: number;
    }
  | {
      readonly kind: 'gate-release';
      readonly gate: number;
      readonly provider: AtsProvider;
      /** Когда запрос ушёл на самом деле; нет — не уходил. */
      readonly startedAt?: number;
      readonly error?: WireError;
    }
  | { readonly kind: 'robots'; readonly ask: number; readonly url: string };

interface SourceError extends Error {
  statusCode?: number;
  headers?: { get(name: string): string | null };
}

export function wireError(error: unknown): WireError {
  if (!(error instanceof Error)) return { name: 'Error', message: String(error) };
  const { statusCode, headers } = error as SourceError;
  const code = (error.cause as { code?: unknown } | undefined)?.code;
  const retryAfter = headers?.get('retry-after');
  return {
    name: error.name,
    message: error.message,
    ...(typeof code === 'string' ? { code } : {}),
    ...(typeof statusCode === 'number' ? { statusCode } : {}),
    ...(retryAfter ? { retryAfter } : {}),
  };
}

export function errorFromWire(wire: WireError): Error {
  const error: SourceError = new Error(
    wire.message,
    wire.code ? { cause: { code: wire.code } } : undefined,
  );
  error.name = wire.name;
  if (wire.statusCode !== undefined) error.statusCode = wire.statusCode;
  if (wire.retryAfter) {
    const retryAfter = wire.retryAfter;
    error.headers = { get: (name) => (name.toLowerCase() === 'retry-after' ? retryAfter : null) };
  }
  return error;
}
