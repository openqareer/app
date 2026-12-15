// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import type { B640Node } from '../routes';
import { mount, type Mounted } from '../kit/testDom';
import { SourcesScreen } from './SourcesScreen';

const navigate = vi.hoisted(() => vi.fn());
const confirm = vi.hoisted(() => vi.fn());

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
  useLoad: () => ({
    state: 'ready',
    retry: vi.fn(),
    data: {
      connections: [
        { platform: 'linkedin', status: 'imported', importedAt: '2026-11-12T10:00:00.000Z' },
      ],
      rows: ['a', 'b'].map((id) => ({
        id,
        title: 'Директор',
        employer: 'Rekru',
        period: '2021 — 2023',
        team: null,
        confirmed: id === 'b',
        editPath: '/app/profile',
      })),
    },
  }),
}));

let view: Mounted | null = null;
afterEach(() => view?.unmount());

it('B811: «Дальше» на «Подключениях» подтверждает показанные места и ведёт к ролям', async () => {
  confirm.mockResolvedValue(undefined);
  view = mount(<SourcesScreen node={{ code: 'p04', section: 'profile' } as B640Node} />);
  const next = [...view.container.querySelectorAll('button')].find(
    (item) => item.textContent?.trim() === 'Дальше',
  );
  await act(async () => next!.click());
  expect(confirm.mock.calls.map(([id]) => id)).toEqual(['a']);
  expect(navigate).toHaveBeenCalledWith('/app/career/roles');
});
