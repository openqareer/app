// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, type Mounted } from '../kit/testDom';
import { RoleTable } from './RoleTable';
import type { RoleRow } from './rolesModel';

const narrow = vi.hoisted(() => ({ value: true }));
vi.mock('./useNarrowScreen', () => ({ useNarrowScreen: () => narrow.value }));
vi.mock('../shell/ShellContext', () => ({
  useShell: () => ({ search: '', navigate: () => undefined }),
}));
vi.mock('./OwnRole', () => ({ OwnRole: () => <button type="button">Назвать свою роль</button> }));

const inSearch = { id: 'a', title: 'Архитектор', label: 'Архитектор', origin: 'search' };
let view: Mounted | null = null;
afterEach(() => view?.unmount());

const heading = (rows: readonly unknown[]) => {
  view = mount(<RoleTable rows={rows as readonly RoleRow[]} onOwnRoleAdded={() => undefined} />);
  return view.container.querySelector('h2')!.textContent;
};

describe('B799: счётчик ролей по опыту', () => {
  it('390: все роли уже в поиске — заголовок без нуля, кнопка остаётся', () => {
    narrow.value = true;
    expect(heading([inSearch])).toBe('Роли по вашему опыту');
    expect(view!.container.textContent).toContain('Назвать свою роль');
  });

  it('390: есть остальные роли — счётчик на месте', () => {
    narrow.value = true;
    expect(heading([inSearch, { ...inSearch, id: 'b', origin: 'history' }])).toBe(
      'Роли по вашему опыту · 1',
    );
  });

  it('1440: заголовок не меняется', () => {
    narrow.value = false;
    expect(heading([inSearch])).toBe('Роли по вашему опыту · 1');
  });
});
