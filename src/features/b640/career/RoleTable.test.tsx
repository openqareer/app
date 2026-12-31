// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../kit/testDom';
import { RoleTable } from './RoleTable';
import type { RoleRow } from './rolesModel';

const narrow = vi.hoisted(() => ({ value: true }));
vi.mock('./useNarrowScreen', () => ({ useNarrowScreen: () => narrow.value }));
vi.mock('../shell/ShellContext', () => ({
  useShell: () => ({ search: '', navigate: () => undefined }),
}));
vi.mock('./OwnRole', () => ({ OwnRole: () => <button type="button">Назвать свою роль</button> }));

const inSearch = { id: 'a', title: 'Архитектор', label: 'Архитектор', origin: 'search' };
const onPick = vi.fn();
let view: Mounted | null = null;
afterEach(() => view?.unmount());

const heading = (rows: readonly unknown[]) => {
  view = mount(
    <RoleTable
      rows={rows as readonly RoleRow[]}
      onPick={onPick}
      onOwnRoleAdded={() => undefined}
    />,
  );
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

describe('B1009: «Вакансии» у роли вне поиска', () => {
  const outside = { ...inSearch, id: 'b', title: 'CTO', label: 'CTO', origin: 'experience' };

  it.each([
    ['1440', false, '.cr-rt'],
    ['390', true, '.c9-accs'],
  ])('%s: зовёт выбор роли, а не подборку, которой нет', (_name, small, list) => {
    narrow.value = small;
    onPick.mockClear();
    heading([inSearch, outside]);
    const row = view!.container.querySelector(`${list} [aria-label="Вакансии по роли «CTO»"]`);
    expect(row?.tagName).toBe('BUTTON');
    click(row);
    expect(onPick).toHaveBeenCalledWith('CTO');
  });

  it('роль поиска по-прежнему ведёт к своим вакансиям', () => {
    narrow.value = false;
    heading([inSearch, outside]);
    const row = view!.container.querySelector(
      '.cr-rt [aria-label="Вакансии по роли «Архитектор»"]',
    );
    expect(row?.getAttribute('href')).toContain('/app/vacancies?role=');
  });
});
