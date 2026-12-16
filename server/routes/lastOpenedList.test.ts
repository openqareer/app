import { describe, expect, it } from 'vitest';
import {
  OPENED_LISTS_MAX,
  OPENED_LIST_MAX_AGE_MS,
  forgetOpenedListsForTests,
  openedListQuery,
  rememberOpenedList,
} from './lastOpenedList';

const filters = (role: string) => ({ role: [role], region: [], level: [], source: [], place: [], where: [] });

describe('B702: the list a candidate opened last is the one that is kept warm', () => {
  it('remembers the filters of the last opened list without the sort and the page', () => {
    forgetOpenedListsForTests();
    rememberOpenedList('c1', { ...filters('COO'), offset: 40, sort: 'money', dir: 'asc' }, 1_000);

    const query = openedListQuery('c1', 2_000);

    expect(query).toEqual(filters('COO'));
    expect(query).not.toHaveProperty('sort');
    expect(query).not.toHaveProperty('offset');
  });

  it('the later list replaces the earlier one for the same candidate', () => {
    forgetOpenedListsForTests();
    rememberOpenedList('c1', { ...filters('COO'), offset: 0 }, 1_000);
    rememberOpenedList('c1', { ...filters('CTO'), offset: 0 }, 2_000);

    expect(openedListQuery('c1', 3_000)?.role).toEqual(['CTO']);
  });

  it('forgets a list nobody opened for a day, so the pass goes back to the default list', () => {
    forgetOpenedListsForTests();
    rememberOpenedList('c1', { ...filters('COO'), offset: 0 }, 1_000);

    expect(openedListQuery('c1', 1_000 + OPENED_LIST_MAX_AGE_MS - 1)).toBeDefined();
    expect(openedListQuery('c1', 1_000 + OPENED_LIST_MAX_AGE_MS)).toBeUndefined();
  });

  it('holds a bounded number of candidates: the one opened longest ago goes first', () => {
    forgetOpenedListsForTests();
    for (let index = 0; index <= OPENED_LISTS_MAX; index += 1) {
      rememberOpenedList(`c${index}`, { ...filters('COO'), offset: 0 }, 1_000 + index);
    }

    expect(openedListQuery('c0', 2_000)).toBeUndefined();
    expect(openedListQuery(`c${OPENED_LISTS_MAX}`, 2_000)).toBeDefined();
  });
});
