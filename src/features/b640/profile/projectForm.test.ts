import { expect, it } from 'vitest';
import type { ResumeDraft } from '../../resume/resumeTypes';
import {
  addProject,
  applyProject,
  EMPTY_PROJECT_FORM,
  projectFormOf,
  removeProject,
  restoreProject,
  validateProject,
} from './projectForm';

const ENTRY = {
  id: 'project-a1',
  evidenceMemoryId: 'm1',
  name: 'Шлюз',
  employer: 'Банк',
  startDate: '2022',
  endDate: '2023-11',
  skills: ['Kotlin'],
};
const draft = (projects = [ENTRY]) => ({ projects }) as unknown as ResumeDraft;

it('правка сохраняет навыки, факт и год без месяца, если даты не трогали', () => {
  const form = { ...projectFormOf(ENTRY), name: ' Новое имя ' };
  const [next] = applyProject(draft(), ENTRY.id, form).projects!;
  expect(next).toEqual({ ...ENTRY, name: 'Новое имя' });
});

it('стёртое поле уходит из записи, идущий проект — без окончания', () => {
  const form = { ...projectFormOf(ENTRY), employer: ' ', current: true };
  const [next] = applyProject(draft(), ENTRY.id, form).projects!;
  expect(next).not.toHaveProperty('employer');
  expect(next).not.toHaveProperty('endDate');
  expect(next!.current).toBe(true);
});

it('новый проект получает ключ `project-…` и ссылку с https', () => {
  const form = { ...EMPTY_PROJECT_FORM, name: 'Кошелёк', url: 'example.com/x' };
  const added = addProject(draft([]), 'project-0000ffff', form).projects!;
  expect(added).toEqual([
    { id: 'project-0000ffff', name: 'Кошелёк', url: 'https://example.com/x' },
  ]);
});

it('удалённый проект возвращается на прежнее место', () => {
  const other = { ...ENTRY, id: 'project-b2' };
  const removed = removeProject(draft([ENTRY, other]), ENTRY.id);
  expect(removed.projects).toEqual([other]);
  expect(restoreProject(removed, ENTRY, 0).projects).toEqual([ENTRY, other]);
});

it('проверка: имя, порядок дат, адрес не по https', () => {
  expect(validateProject(EMPTY_PROJECT_FORM).name).toBeTruthy();
  const base = { ...EMPTY_PROJECT_FORM, name: 'Х' };
  expect(validateProject({ ...base, start: '2024-02', end: '2024-01' }).period).toBeTruthy();
  expect(validateProject({ ...base, url: 'http://example.com' }).url).toBeTruthy();
  expect(validateProject({ ...base, url: 'example.com' })).toEqual({});
});

it('непотронутый импортный период «март 2020 — 2020» правке названия не мешает', () => {
  const initial = { ...EMPTY_PROJECT_FORM, name: 'А', start: '2020-03', end: '2020-01' };
  expect(validateProject({ ...initial, name: 'Б' }, initial)).toEqual({});
  expect(validateProject({ ...initial, end: '2019-01' }, initial).period).toBeTruthy();
});
