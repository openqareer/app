import type { AdminVacancySource } from './adminApi';

/**
 * B207 — состояние списка площадок в суперадминке.
 *
 * До этого экран держал только `sources` и `loading`, а любая ошибка загрузки
 * глушилась пустым `catch`. Из-за этого провал маршрута — `401`, `429`, `500`,
 * обрыв сети — выглядел ровно так же, как честный ответ «источников нет»:
 * администратор видел пустую сетку и не знал, что запрос вообще не дошёл.
 *
 * Форма повторяет `DirectoryState` из того же экрана: отказ обязан быть назван,
 * а не забыт (B161).
 */
export interface SourcesReadyState {
  readonly status: 'ready';
  /** Только загруженные страницы. */
  readonly sources: readonly AdminVacancySource[];
  /** Сколько подходит под поиск и фильтр во всём реестре. */
  readonly total: number;
  readonly registryTotal: number;
  readonly nextOffset: number | null;
  readonly hasHh: boolean;
  readonly loadingMore: boolean;
}

export type VacancySourcesState =
  | { readonly status: 'loading' }
  | SourcesReadyState
  | { readonly status: 'failed'; readonly message: string };

/** Что говорит экран, когда причина отказа нечитаема. */
const UNREADABLE_FAILURE = 'Не удалось загрузить список площадок.';

export function sourcesLoading(): VacancySourcesState {
  return { status: 'loading' };
}

export function sourcesLoaded(
  sources: readonly AdminVacancySource[],
  page: Partial<Omit<SourcesReadyState, 'status' | 'sources'>> = {},
): SourcesReadyState {
  const total = page.total ?? sources.length;
  return {
    status: 'ready',
    sources,
    total,
    registryTotal: page.registryTotal ?? total,
    nextOffset: page.nextOffset ?? null,
    hasHh: page.hasHh ?? sources.some((source) => source.id === 'hh' || source.type === 'hh'),
    loadingMore: page.loadingMore ?? false,
  };
}

/**
 * Превращает причину в состояние отказа — либо сообщает, что показывать нечего.
 *
 * Отменённый запрос отказом не является: экран сам обрывает свою же загрузку
 * при размонтировании, и это не событие сервера. Показать администратору такой
 * обрыв значило бы обвинить продукт в том, чего он не делал.
 */
export function sourcesFailure(reason: unknown): VacancySourcesState | null {
  if (isAbort(reason)) return null;
  const message =
    reason instanceof Error && reason.message.trim() ? reason.message : UNREADABLE_FAILURE;
  return { status: 'failed', message };
}

function isAbort(reason: unknown): boolean {
  if (typeof DOMException !== 'undefined' && reason instanceof DOMException) {
    return reason.name === 'AbortError';
  }
  return reason instanceof Error && reason.name === 'AbortError';
}
