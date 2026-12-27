import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from 'react';
import type { B640CompanyCity, B640CompanyItem, B640CompanyPage } from '../../../../../shared/b640Companies';
import type { CandidateCompanyFilter, CandidateCompanySort } from '../../../../../shared/candidateCompany';
import { useWantChanges } from '../useCompanyWant';
import { getB640CompanyPage } from '../companiesApi';
import { appendPage, withWant, withWantCount } from './listModel';

const SEARCH_DELAY_MS = 300;
/** B939: прежняя подборка на экране, новая считается: спрашиваем снова, но не дольше трёх минут. */
const REFRESH_MS = 5_000;
const MAX_REFRESHES = 36;

export type ListLoad = 'loading' | 'ready' | 'error';

export interface CompanyListQuery {
  readonly search: string;
  readonly sort: CandidateCompanySort;
  readonly filter: CandidateCompanyFilter;
  readonly relocation: boolean;
  readonly city: string | null;
}

export type CompanyCounts = B640CompanyPage['filterCounts'];

export interface CompanyList {
  readonly load: ListLoad;
  readonly items: readonly B640CompanyItem[];
  readonly total: number;
  readonly counts: CompanyCounts | undefined;
  readonly cities: readonly B640CompanyCity[];
  readonly query: CompanyListQuery;
  readonly moreBusy: boolean;
  readonly moreFailed: boolean;
  readonly setSearch: (search: string) => void;
  readonly setSort: (sort: CandidateCompanySort) => void;
  readonly setFilter: (filter: CandidateCompanyFilter) => void;
  readonly setPlace: (place: Pick<CompanyListQuery, 'relocation' | 'city'>) => void;
  readonly retry: () => void;
  readonly loadMore: () => Promise<void>;
  readonly markWant: (key: string, want: boolean) => void;
}

interface Loaded {
  readonly items: readonly B640CompanyItem[];
  readonly total: number;
  readonly counts: CompanyCounts | undefined;
  readonly cities: readonly B640CompanyCity[];
}

const EMPTY: Loaded = { items: [], total: 0, counts: undefined, cities: [] };
const START: CompanyListQuery = { search: '', sort: 'default', filter: 'all', relocation: false, city: null };

/** Запрос, который уходит на сервер: поиск — с задержкой ввода, остальное — сразу. */
function useAskedQuery(query: CompanyListQuery): CompanyListQuery {
  const [asked, setAsked] = useState(query);
  useEffect(() => {
    const timer = setTimeout(() => setAsked(query), query.search === asked.search ? 0 : SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [query, asked.search]);
  return asked;
}

interface FirstPage {
  readonly loaded: Loaded;
  readonly setLoaded: Dispatch<SetStateAction<Loaded>>;
  readonly load: ListLoad;
  readonly generation: MutableRefObject<number>;
  /** Растёт, когда человек меняет показанный список: долистал или отметил «Хочу». */
  readonly touched: MutableRefObject<number>;
  readonly retry: () => void;
}

const loadedPage = (page: B640CompanyPage): Loaded => ({
  items: page.items,
  total: page.total,
  counts: page.filterCounts,
  cities: page.cities,
});

/** Новый список на ту же длину, что уже показана: человек не теряет место, до которого долистал. */
async function readShown(
  asked: CompanyListQuery,
  shown: number,
  signal: AbortSignal,
): Promise<B640CompanyPage> {
  let page = await getB640CompanyPage({ offset: 0, ...asked }, signal);
  while (page.items.length < Math.min(shown, page.total)) {
    const next = await getB640CompanyPage({ offset: page.items.length, ...asked }, signal);
    if (next.items.length === 0) break;
    page = {
      ...next,
      items: [...page.items, ...next.items],
      refreshing: Boolean(page.refreshing || next.refreshing),
    };
  }
  return page;
}

/** Первая порция под текущий запрос; ответ устаревшего запроса не применяется. */
function useFirstPage(asked: CompanyListQuery): FirstPage {
  const [loaded, setLoaded] = useState<Loaded>(EMPTY);
  const [load, setLoad] = useState<ListLoad>('loading');
  const [attempt, setAttempt] = useState(0);
  const generation = useRef(0);
  const touched = useRef(0);
  const shown = useRef(0);
  shown.current = loaded.items.length;
  useEffect(() => {
    const current = ++generation.current;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const isCurrent = () => !controller.signal.aborted && current === generation.current;
    const read = async (refreshes: number) => {
      const seen = touched.current;
      const page = await readShown(asked, refreshes > 0 ? shown.current : 0, controller.signal);
      if (!isCurrent()) return;
      // За время тихого чтения человек долистал список или отметил «Хочу»: ответ уже старый.
      if (refreshes > 0 && seen !== touched.current) return readLater(refreshes + 1);
      setLoaded(loadedPage(page));
      setLoad('ready');
      if (page.refreshing) readLater(refreshes + 1);
    };
    // Сбой тихого перечитывания не меняет экран: прежний список остаётся, спрашиваем дальше.
    const readLater = (refreshes: number): void => {
      if (refreshes > MAX_REFRESHES || !isCurrent()) return;
      timer = setTimeout(
        () => void read(refreshes).catch(() => readLater(refreshes + 1)),
        REFRESH_MS,
      );
    };
    setLoad('loading');
    read(0).catch(() => {
      if (isCurrent()) setLoad('error');
    });
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [asked, attempt]);
  return { loaded, setLoaded, load, generation, touched, retry: () => setAttempt((value) => value + 1) };
}

/** Компании подборки порциями по 20: поиск, сортировка и быстрый фильтр читаются сервером. */
export function useCompanyList(): CompanyList {
  const [query, setQuery] = useState<CompanyListQuery>(START);
  const asked = useAskedQuery(query);
  const first = useFirstPage(asked);
  const { loaded, setLoaded, generation, touched } = first;
  const [moreBusy, setMoreBusy] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);

  const loadMore = useCallback(async () => {
    const current = generation.current;
    setMoreBusy(true);
    setMoreFailed(false);
    try {
      const page = await getB640CompanyPage({ offset: loaded.items.length, ...asked });
      if (current !== generation.current) return;
      touched.current += 1;
      setLoaded((before) => ({ ...before, items: appendPage(before.items, page.items), total: page.total }));
    } catch {
      setMoreFailed(true);
    } finally {
      setMoreBusy(false);
    }
  }, [asked, generation, loaded.items.length, setLoaded, touched]);

  const markWant = useCallback(
    (key: string, want: boolean) => {
      touched.current += 1;
      setLoaded((before) => markedWant(before, key, want));
    },
    [setLoaded, touched],
  );
  useWantChanges(markWant);

  return {
    load: first.load,
    items: loaded.items,
    total: loaded.total,
    counts: loaded.counts,
    cities: loaded.cities,
    query,
    moreBusy,
    moreFailed,
    setSearch: (search) => setQuery((before) => ({ ...before, search })),
    setSort: (sort) => setQuery((before) => ({ ...before, sort })),
    setFilter: (filter) => setQuery((before) => ({ ...before, filter })),
    setPlace: (place) => setQuery((before) => ({ ...before, ...place })),
    retry: first.retry,
    loadMore,
    markWant,
  };
}

function markedWant(before: Loaded, key: string, want: boolean): Loaded {
  // Строка уже с этой отметкой: число «Хочу» второй раз не меняем.
  if (before.items.some((item) => item.key === key && item.want === want)) return before;
  return {
    ...before,
    items: withWant(before.items, key, want),
    counts: before.counts ? withWantCount(before.counts, want ? 1 : -1) : before.counts,
  };
}
