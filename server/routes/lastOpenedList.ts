import type { MatchedVacancyFilters } from '../vacancies/matchedVacancyFilters';

/**
 * B702 (prod 16.12): the pass warmed the default list (635 rows, 3.4-7 s every 5 min) while the
 * candidate opened another one (14 roles, 504 rows) that nobody warmed. Now the pass builds the
 * list a candidate opened last, in place of the default one. Memory: at most OPENED_LISTS_MAX
 * entries of a few hundred bytes (the filters only), dropped after a day without an open.
 */
export const OPENED_LISTS_MAX = 200;
export const OPENED_LIST_MAX_AGE_MS = 24 * 60 * 60_000;

type OpenedFilters = Omit<MatchedVacancyFilters, 'offset' | 'sort' | 'dir'>;
const opened = new Map<string, { readonly filters: OpenedFilters; readonly at: number }>();

export function rememberOpenedList(
  candidateId: string,
  filters: MatchedVacancyFilters,
  now: number = Date.now(),
): void {
  const { offset: _offset, sort: _sort, dir: _dir, ...rest } = filters;
  // Re-inserted last: the Map order is the order of opening, the oldest goes first.
  opened.delete(candidateId);
  opened.set(candidateId, { filters: rest, at: now });
  while (opened.size > OPENED_LISTS_MAX) opened.delete(opened.keys().next().value as string);
}

/** The filters of the list the candidate opened last, or nothing when it is old or none was opened. */
export function openedListQuery(candidateId: string, now: number = Date.now()): OpenedFilters | undefined {
  const entry = opened.get(candidateId);
  if (!entry) return undefined;
  if (now - entry.at >= OPENED_LIST_MAX_AGE_MS) {
    opened.delete(candidateId);
    return undefined;
  }
  return entry.filters;
}

export function forgetOpenedListsForTests(): void {
  opened.clear();
}
