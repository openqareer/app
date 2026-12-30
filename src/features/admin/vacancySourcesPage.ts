import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_SOURCE_QUERY,
  getAdminVacancySources,
  syncAdminVacancySource,
  type AdminVacancySourcePage,
  type AdminVacancySourceQuery,
} from './adminApi';
import {
  sourcesFailure,
  sourcesLoaded,
  sourcesLoading,
  type SourcesReadyState,
  type VacancySourcesState,
} from './vacancySourcesState';

/** Пауза перед запросом, пока человек печатает в поиске. */
const SEARCH_DEBOUNCE_MS = 300;

type VisibilitySource = Pick<
  Document,
  'visibilityState' | 'addEventListener' | 'removeEventListener'
>;

/** B970: скрытая или забытая вкладка сервер не спрашивает — запрос ждёт, пока её откроют. */
export function whenVisible(doc: VisibilitySource, signal: AbortSignal): Promise<void> {
  if (doc.visibilityState !== 'hidden') return Promise.resolve();
  return new Promise((resolve, reject) => {
    const stop = () => {
      doc.removeEventListener('visibilitychange', onChange);
      signal.removeEventListener('abort', onAbort);
    };
    const onChange = () => {
      if (doc.visibilityState === 'hidden') return;
      stop();
      resolve();
    };
    const onAbort = () => {
      stop();
      reject(new DOMException('Запрос отменён', 'AbortError'));
    };
    doc.addEventListener('visibilitychange', onChange);
    signal.addEventListener('abort', onAbort);
  });
}

export async function loadSourcesPage(
  query: AdminVacancySourceQuery,
  offset: number,
  signal: AbortSignal,
  doc: VisibilitySource = document,
): Promise<AdminVacancySourcePage> {
  await whenVisible(doc, signal);
  return getAdminVacancySources(query, offset, signal);
}

function toState(page: AdminVacancySourcePage, previous?: SourcesReadyState): SourcesReadyState {
  const known = new Set(previous?.sources.map((source) => source.id));
  const added = page.items.filter((source) => !known.has(source.id));
  return sourcesLoaded([...(previous?.sources ?? []), ...added], {
    total: page.total,
    registryTotal: page.registryTotal,
    nextOffset: page.nextOffset,
    hasHh: page.hasHh,
  });
}

function markQueued(state: VacancySourcesState, sourceId: string): VacancySourcesState {
  if (state.status !== 'ready') return state;
  const sources = state.sources.map((source) =>
    source.id === sourceId ? { ...source, manualSync: { status: 'queued' as const } } : source,
  );
  return { ...state, sources };
}

export function useVacancySourcesPage() {
  const [state, setState] = useState<VacancySourcesState>(sourcesLoading);
  const [query, setQuery] = useState<AdminVacancySourceQuery>(DEFAULT_SOURCE_QUERY);
  const [reload, setReload] = useState(0);
  const request = useRef<AbortController | null>(null);
  const loaded = useRef(query);

  const load = useCallback(
    async (offset: number, previous?: SourcesReadyState) => {
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      try {
        const page = await loadSourcesPage(query, offset, controller.signal);
        if (controller.signal.aborted) return;
        loaded.current = query;
        setState(toState(page, previous));
      } catch (reason: unknown) {
        if (controller.signal.aborted) return;
        // Отказ маршрута выглядел ровно как честный пустой список (B207).
        const failure = sourcesFailure(reason);
        if (failure) setState(failure);
      }
    },
    [query],
  );

  useEffect(() => {
    const timer = setTimeout(() => void load(0), query.q ? SEARCH_DEBOUNCE_MS : 0);
    return () => {
      clearTimeout(timer);
      request.current?.abort();
    };
  }, [load, query.q, reload]);

  const loadMore = () => {
    if (state.status !== 'ready' || state.nextOffset === null || state.loadingMore) return;
    // Новый поиск ещё не пришёл: смещение принадлежит прежней выборке.
    if (loaded.current !== query) return;
    setState({ ...state, loadingMore: true });
    void load(state.nextOffset, state);
  };

  const refresh = () => {
    setState(sourcesLoading());
    setReload((value) => value + 1);
  };

  // Без перезагрузки списка: она свернула бы открытые страницы до первой.
  const sync = useCallback(async (sourceId: string) => {
    await syncAdminVacancySource(sourceId);
    setState((current) => markQueued(current, sourceId));
  }, []);

  return { state, query, setQuery, loadMore, refresh, sync };
}
