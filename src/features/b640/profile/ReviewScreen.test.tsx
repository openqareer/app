// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { B640Node } from '../routes';
import { mount, type Mounted } from '../kit/testDom';
import { ReviewScreen } from './ReviewScreen';

const navigate = vi.hoisted(() => vi.fn());
const confirm = vi.hoisted(() => vi.fn());
const rows = vi.hoisted(() => ({ current: [] as unknown[], state: 'ready' }));

vi.mock('../shell/ShellContext', async (original) => ({
  ...(await original<object>()),
  useShell: () => ({ navigate, search: '' }),
}));
vi.mock('../kit', async (original) => ({
  ...(await original<object>()),
  Link: (props: { readonly children?: React.ReactNode }) => <span>{props.children}</span>,
}));
vi.mock('../../resume/profileHistoryApi', () => ({ confirmProfileExperience: confirm }));
vi.mock('../today/useLoad', () => ({
  useLoad: (load: { readonly name: string }) =>
    load.name === 'loadReview'
      ? { state: rows.state, data: rows.current, retry: vi.fn() }
      : { state: 'loading', retry: vi.fn() },
}));

const row = (id: string, title: string, confirmed = false) => ({
  id,
  title,
  employer: 'Rekru',
  period: '2021 — 2023',
  team: null,
  confirmed,
  editPath: '/app/profile',
});

let view: Mounted | null = null;
beforeEach(() => {
  navigate.mockReset();
  rows.state = 'ready';
  confirm.mockReset().mockResolvedValue(undefined);
});
afterEach(() => view?.unmount());

const press = async (name: string) => {
  const button = [...view!.container.querySelectorAll('button')].find(
    (item) => item.textContent?.trim() === name,
  );
  await act(async () => button!.click());
};
const open = () => {
  view = mount(<ReviewScreen node={{ code: 'p06', section: 'profile' } as B640Node} />);
};

it('B811: «Выбрать роль» подтверждает все места и ведёт к ролям', async () => {
  rows.current = [row('a', 'Директор'), row('b', 'Аналитик', true), row('c', 'Менеджер')];
  open();
  await press('Выбрать роль');
  expect(confirm.mock.calls.map(([id]) => id)).toEqual(['a', 'c']);
  expect(navigate).toHaveBeenCalledWith('/app/career/roles');
});

it('B811: «Дальше» тоже подтверждает', async () => {
  rows.current = [row('a', 'Директор')];
  open();
  await press('Дальше');
  expect(confirm).toHaveBeenCalledWith('a');
  expect(navigate).toHaveBeenCalledWith('/app/profile');
});

it('B811: не подтвердилось — остаёмся на экране и говорим об этом', async () => {
  rows.current = [row('a', 'Директор'), row('c', 'Менеджер')];
  confirm.mockRejectedValue(new Error('сеть'));
  open();
  await press('Выбрать роль');
  expect(navigate).not.toHaveBeenCalled();
  expect(view!.container.textContent).toContain('Не удалось подтвердить');
});

it('B811: пока записи читаются, уйти дальше нельзя', () => {
  rows.state = 'loading';
  open();
  const next = [...view!.container.querySelectorAll('button')].find(
    (item) => item.textContent?.trim() === 'Дальше',
  );
  expect(next?.disabled).toBe(true);
});
