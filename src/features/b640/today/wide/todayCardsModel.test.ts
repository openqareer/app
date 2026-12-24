import { describe, expect, it } from 'vitest';
import { application } from '../../responses/model/testApplication';
import { isCompanyReminder, queueCardKey, silentSummary } from './todayCardsModel';

const follow = (urgency: 'due' | 'passed' | 'stale', daysSinceContact: number) => ({
  dueAt: '2026-11-09T10:00:00.000Z',
  reason: 'standard_schedule' as const,
  urgency,
  daysSinceContact,
});

const item = {
  kind: 'interview' as const,
  applicationId: 'a1',
  title: 'PM',
  company: 'Avito',
  eyebrow: null,
  dueAt: '2027-01-12T11:00:00.000Z',
  fit: null,
};

describe('silentSummary (B942)', () => {
  it('нет ни молчащих, ни тех, кому напомнить, — строки нет', () => {
    expect(silentSummary([application({ followUp: follow('passed', 10) })])).toBeNull();
  });

  it('считает молчащих и тех, кому пора напомнить', () => {
    const summary = silentSummary([
      application({ id: 'a1', followUp: follow('stale', 40) }),
      application({ id: 'a2', followUp: follow('due', 6) }),
      application({ id: 'a3', followUp: follow('passed', 10) }),
    ]);
    expect(summary?.silent).toBe(1);
    expect(summary?.remind.map((entry) => entry.id)).toEqual(['a2']);
  });

  it('новый молчащий отклик меняет ключ: скрытая строка вернётся', () => {
    const one = application({ id: 'a1', followUp: follow('stale', 40) });
    const two = application({ id: 'a2', followUp: follow('stale', 20) });
    expect(silentSummary([one])?.key).not.toBe(silentSummary([one, two])?.key);
    expect(silentSummary([one, two])?.key).toBe(silentSummary([two, one])?.key);
  });
});

describe('карточки «Сегодня» (B942)', () => {
  it('напоминание компании уходит в сводку, а после интервью остаётся', () => {
    expect(isCompanyReminder({ ...item, kind: 'follow_up' })).toBe(true);
    expect(isCompanyReminder({ ...item, kind: 'follow_up', afterInterview: true })).toBe(false);
    expect(isCompanyReminder(item)).toBe(false);
  });

  it('перенесённое интервью — другая карточка', () => {
    const moved = { ...item, dueAt: '2027-01-14T11:00:00.000Z' };
    expect(queueCardKey(item, [])).not.toBe(queueCardKey(moved, []));
  });
});
