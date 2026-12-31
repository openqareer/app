// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { bindSectionCacheOwner, clearSectionCache } from '../../shell/sectionCache';
import { mount } from '../kit/testDom';
import { noteSavedChange } from './savedChange';
import { useTabCounts } from './useTabCounts';

/** Сохранённых больше, чем видит экран: у него только первые 100 откликов. */
const SAVED = 120;

vi.mock('../vacancies/b640Api', () => ({ getFirstListPage: vi.fn(async () => ({ total: 200 })) }));
vi.mock('../../applications/applicationsApi', () => ({
  listApplicationsPool: vi.fn(async () => ({
    items: Array.from({ length: SAVED }, () => ({ stage: 'saved', starred: true })),
  })),
}));
vi.mock('../companies/companiesApi', () => ({
  getB640CompanyPage: vi.fn(async () => ({ total: 5 })),
}));

function Count() {
  return <b>{useTabCounts('vacancies', '/app/vacancies/saved').v06s}</b>;
}

beforeEach(() => bindSectionCacheOwner('candidate'));
afterEach(clearSectionCache);

it('прод 31.12: закладка сдвигает полное число сразу и остаётся после возврата', async () => {
  const view = mount(<Count />);
  await vi.waitFor(() => expect(view.container.textContent).toBe(`${SAVED}`));
  // Все числа прочитаны, и запись для возврата сделана.
  await act(async () => {
    await new Promise((done) => setTimeout(done, 50));
  });
  act(() => noteSavedChange(1));
  expect(view.container.textContent).toBe(`${SAVED + 1}`);
  view.unmount();
  const again = mount(<Count />);
  expect(again.container.textContent).toBe(`${SAVED + 1}`);
  act(() => noteSavedChange(-1));
  expect(again.container.textContent).toBe(`${SAVED}`);
  again.unmount();
});
