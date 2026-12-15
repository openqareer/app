// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import type { B640Node } from '../routes';
import { mount, type Mounted } from '../kit/testDom';
import type { RolesData } from './careerApi';
import { CompareView } from './CompareView';

vi.mock('../shell/ShellContext', async (original) => ({
  ...(await original<object>()),
  useShell: () => ({ navigate: vi.fn(), search: '' }),
}));
vi.mock('../kit', async (original) => ({
  ...(await original<object>()),
  Link: (props: { readonly to: string; readonly children?: React.ReactNode }) => (
    <a href={props.to}>{props.children}</a>
  ),
  useToast: () => vi.fn(),
}));
vi.mock('../today/useLoad', () => ({ useLoad: () => ({ state: 'loading', retry: vi.fn() }) }));

const data = (emptyCause?: RolesData['emptyCause']): RolesData => ({
  rows: [],
  searchTitles: [],
  campaign: {
    roles: { value: [], origin: 'default' },
    regions: { value: [], origin: 'default' },
  } as unknown as RolesData['campaign'],
  emptyCause,
});

let view: Mounted | null = null;
afterEach(() => view?.unmount());
const open = (cause?: RolesData['emptyCause']) => {
  view = mount(
    <CompareView
      node={{ code: 's10', section: 'career' } as B640Node}
      data={data(cause)}
      reload={vi.fn()}
    />,
  );
  return view.container;
};

it('B811: места не подтверждены — сказано что не так и одно действие', () => {
  const page = open('unconfirmed');
  expect(page.textContent).toContain('Ролей пока нет');
  expect(page.textContent).toContain('не подтвердили');
  expect(page.querySelector('a[href="/app/profile/review"]')?.textContent).toBe('Проверить профиль');
  expect(page.textContent).not.toContain('Смотреть вакансии');
});

it('B811: по опыту ролей не нашлось — предлагаем назвать свою', () => {
  const page = open('no_match');
  expect(page.textContent).toContain('По вашему опыту роли не нашлись');
  expect(page.textContent).toContain('Назвать роль');
  expect(page.textContent).not.toContain('Смотреть вакансии');
});
