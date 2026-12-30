import { describe, expect, it } from 'vitest';
import type { AutoApplyDropReason } from '../../../../../shared/autoApplyDrop';
import { chipCounts, filterRows, funnelSummary } from './responseList';
import { buildResponseRow, type RowMarks } from './responseRow';
import { application } from './testApplication';

const NOW = new Date('2026-12-27T09:00:00.000Z');
const card = (id: string) =>
  application({ id, stage: 'saved', appliedAt: null, materials: { coverLetter: true, resume: true } });
const listed = (id: string, reason?: AutoApplyDropReason, marks: RowMarks = {}) => {
  const item = card(id);
  const drop = reason && { applicationId: id, reason, at: '2026-12-26T09:00:00.000Z' };
  return { application: item, row: buildResponseRow(item, NOW, { ...marks, drop }) };
};

describe('B997: автоотклик снят без отправки', () => {
  it.each([
    ['role_mismatch', 'Вакансия изменилась, отклик не отправлен'],
    ['place_mismatch', 'Вакансия изменилась, отклик не отправлен'],
    ['place_unknown', 'Не удалось определить город вакансии, отклик не отправлен'],
    ['work_right', 'Право на работу в этой стране не указано, отклик не отправлен'],
    ['external_apply', 'Откликнуться можно только на сайте компании'],
  ] as const)('%s: причина и «Откликнуться»', (reason, next) => {
    const { row } = listed('a', reason);
    expect(row).toMatchObject({ next, sent: '—', yours: true, tag: { tone: 'part', label: 'не отправлен' } });
    expect(row.action?.label).toBe('Откликнуться');
    expect(row.shelved).toBe(false);
  });

  it.each([
    ['vacancy_closed', 'вакансия закрыта', 'Вакансия закрыта, отклик не отправлен'],
    ['vacancy_not_found', 'не отправлен', 'Вакансия не найдена, отклик не отправлен'],
  ] as const)('%s: причина без кнопки, метка серая', (reason, label, next) => {
    expect(listed('a', reason).row).toMatchObject({ next, sent: '—', action: null, tag: { tone: 'idle', label } });
  });

  it('закрытые и ненайденные видны только в «Архиве», а отправленными не считаются никакие', () => {
    const items = [listed('a', 'vacancy_closed'), listed('b', 'vacancy_not_found'), listed('c', 'place_unknown'), listed('d')];
    const ids = (chips: Parameters<typeof filterRows>[1]) => filterRows(items, chips).map(({ row }) => row.id);
    expect(ids([])).toEqual(['c', 'd']);
    expect(ids(['active'])).toEqual(['c', 'd']);
    expect(ids(['archive'])).toEqual(['a', 'b']);
    expect(chipCounts(items)).toMatchObject({ active: 2, archive: 2 });
    expect(funnelSummary(items)).toMatchObject({ sent: 0, auto: 0 });
  });

  it('живую вакансию потом закрыли — откликаться не зовём; кандидат взялся сам — строка ручного отклика', () => {
    expect(listed('a', 'place_unknown', { vacancyClosed: true }).row.action).toBeNull();
    const plain = listed('a').row;
    expect(plain).toMatchObject({ sent: 'не отправлен', next: 'Отправьте отклик' });
  });
});
