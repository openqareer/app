// @vitest-environment jsdom
import { act } from 'react';
import { expect, it, vi } from 'vitest';
import { mount } from '../kit/testDom';
import { noteSavedTotal } from './listTotal';
import { useTabCounts } from './useTabCounts';

vi.mock('../vacancies/b640Api', () => ({ getFirstListPage: vi.fn(async () => ({ total: 200 })) }));
vi.mock('../../applications/applicationsApi', () => ({
  listApplicationsPool: vi.fn(async () => ({
    items: [
      { stage: 'saved', starred: true },
      { stage: 'saved', starred: true },
    ],
  })),
}));
vi.mock('../companies/companiesApi', () => ({
  getB640CompanyPage: vi.fn(async () => ({ total: 5 })),
}));

function Count() {
  return <b>{useTabCounts('vacancies', '/app/vacancies/saved').v06s}</b>;
}

it('прод 31.12: новая закладка меняет число вкладки сразу, без нового чтения', async () => {
  const view = mount(<Count />);
  await vi.waitFor(() => expect(view.container.textContent).toBe('2'));
  act(() => noteSavedTotal(3));
  expect(view.container.textContent).toBe('3');
  view.unmount();
});
