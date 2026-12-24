import type { DeliveryReceipt } from './applicationStage';
import { hhVacancyIdFromUrl } from './hhCandidateSession';

/** Источники формы «добавить отклик»: такую запись кандидат внёс сам. */
const MANUAL_SOURCES: ReadonlySet<string> = new Set(['recruiter', 'other']);

export interface ManualFacts {
  readonly clusterId?: string | null;
  readonly vacancy?: { readonly source?: string | null; readonly url?: string | null } | null;
  readonly deliveryReceipt?: DeliveryReceipt | null;
}

/**
 * B943: можно ли удалить отклик. Только внесённый руками: не из подбора, не на hh.ru
 * и без квитанции отправки из приложения.
 */
export function isManualApplication(application: ManualFacts): boolean {
  if (application.clusterId || application.deliveryReceipt) return false;
  const { vacancy } = application;
  if (!vacancy || !MANUAL_SOURCES.has(vacancy.source ?? '')) return false;
  return hhVacancyIdFromUrl(vacancy.url) === null;
}
