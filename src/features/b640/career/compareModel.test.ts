import { describe, expect, it } from 'vitest';
import { roleBadges } from './compareModel';
import type { RoleRow } from './rolesModel';

const row = (id: string, patch: Partial<RoleRow>): RoleRow =>
  ({ id, title: id, confirmedNames: [], vacancies: null, ...patch }) as unknown as RoleRow;

describe('career#rol-ne-vybrana: бейдж роли только по данным', () => {
  it('опыт, зарплата и вакансии достаются тем ролям, где это правда', () => {
    const badges = roleBadges([
      row('a', { confirmedNames: ['x'], vacancies: 64, wageMax: 520 }),
      row('b', { confirmedNames: ['x', 'y'], vacancies: 41, wageMax: 420 }),
      row('c', { vacancies: 31, wageMax: 750 }),
    ]);
    expect(badges).toEqual(['Больше вакансий', 'Ближе всего к вашему опыту', 'Выше зарплата']);
  });

  it('без подтверждений и без превосходства бейджей нет', () => {
    expect(roleBadges([row('a', {}), row('b', {})])).toEqual([null, null]);
  });

  it('у ближайшей роли нет вилки и числа вакансий — сравнивать не с чем', () => {
    const badges = roleBadges([
      row('a', { confirmedNames: ['x'] }),
      row('b', { vacancies: 41, wageMax: 420 }),
    ]);
    expect(badges).toEqual(['Ближе всего к вашему опыту', null]);
  });

  it('роль без вилки и числа вакансий бейджа сравнения не получает', () => {
    const badges = roleBadges([
      row('a', { confirmedNames: ['x'], vacancies: 5, wageMax: 100 }),
      row('b', {}),
    ]);
    expect(badges).toEqual(['Ближе всего к вашему опыту', null]);
  });
});
