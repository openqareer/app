import { describe, expect, it } from 'vitest';
import {
  addBusinessDays,
  businessDaysBetween,
  computeFollowUpStatus,
  type FollowUpInput,
} from './followUpPolicy';

// 2024-01-01 is a Monday; 01-06/01-07 and 01-13/01-14 are the surrounding
// weekends used across this table (architecture.md §6 QA: business-day table
// with weekends and overnight timezone crossings).
describe('businessDaysBetween / addBusinessDays', () => {
  it('skips weekends when counting business days', () => {
    expect(businessDaysBetween('2024-01-01T09:00:00Z', '2024-01-08T09:00:00Z')).toBe(5);
    expect(businessDaysBetween('2024-01-01T09:00:00Z', '2024-01-06T09:00:00Z')).toBe(4);
    expect(businessDaysBetween('2024-01-01T09:00:00Z', '2024-01-07T09:00:00Z')).toBe(4);
  });

  it('lands the 5th/8th/10th business day on the matching weekday, at local midnight', () => {
    expect(addBusinessDays('2024-01-01T09:00:00Z', 5)).toBe('2024-01-08T00:00:00.000Z');
    expect(addBusinessDays('2024-01-01T09:00:00Z', 8)).toBe('2024-01-11T00:00:00.000Z');
    expect(addBusinessDays('2024-01-01T09:00:00Z', 10)).toBe('2024-01-15T00:00:00.000Z');
  });

  it('shifts the local calendar day across midnight for a non-UTC timezone', () => {
    // 23:00 UTC Sunday is already 02:00 Monday in UTC+3: the anchor day
    // itself differs, so the next business day differs too.
    const contact = '2024-01-07T23:00:00Z';
    expect(addBusinessDays(contact, 1, 0)).toBe('2024-01-08T00:00:00.000Z');
    expect(addBusinessDays(contact, 1, 180)).toBe('2024-01-08T21:00:00.000Z');
  });
});

describe('computeFollowUpStatus — application follow-up schedule', () => {
  const appliedAt = '2024-01-01T09:00:00Z';

  it('is upcoming before calendar day 5 and exposes the UTC deadline', () => {
    const status = computeFollowUpStatus({
      processProfile: 'standard',
      appliedAt,
      lastContactAt: appliedAt,
      now: '2024-01-05T23:59:59Z',
    });
    expect(status.urgency).toBe('upcoming');
    expect(status.source).toBe('standard_schedule');
    expect(status.dueAt).toBe('2024-01-06T00:00:00.000Z');
    expect(status.daysSinceContact).toBe(4);
  });

  const at = (now: string, extra: Partial<FollowUpInput> = {}) =>
    computeFollowUpStatus({
      processProfile: 'standard',
      appliedAt,
      lastContactAt: appliedAt,
      now,
      ...extra,
    }).urgency;

  it('asks for one reminder only on calendar days 5 to 8 (B942)', () => {
    expect(at('2024-01-06T00:00:00Z')).toBe('due');
    expect(at('2024-01-09T23:59:59Z')).toBe('due');
    expect(at('2024-01-10T00:00:00Z')).toBe('passed');
    expect(at('2024-01-14T23:59:59Z')).toBe('passed');
  });

  it('never asks a second time once one reminder is sent (B942)', () => {
    const sent = { remindersSent: 1, lastContactAt: '2024-01-06T10:00:00Z' };
    expect(at('2024-01-08T12:00:00Z', sent)).toBe('sent');
    expect(at('2024-01-15T00:00:00Z', sent)).toBe('stale');
  });

  it('is without reply from day 14, also 85 days later (B942)', () => {
    expect(at('2024-01-15T00:00:00Z')).toBe('stale');
    expect(at('2024-03-26T00:00:00Z')).toBe('stale');
  });

  it('counts the silence from the latest company reply', () => {
    const replied = { silentSince: '2024-01-20T09:00:00Z' };
    expect(at('2024-01-22T00:00:00Z', replied)).toBe('upcoming');
    expect(at('2024-01-25T00:00:00Z', replied)).toBe('due');
  });
});

describe('computeFollowUpStatus — executive profile', () => {
  const lastContactAt = '2024-01-01T09:00:00Z';

  it('uses the same 5/8/14 calendar schedule for the sent stage', () => {
    const beforeWindow = computeFollowUpStatus({
      processProfile: 'executive',
      appliedAt: lastContactAt,
      lastContactAt,
      now: '2024-01-05T09:00:00Z',
    });
    expect(beforeWindow.urgency).toBe('upcoming');

    const afterWindow = computeFollowUpStatus({
      processProfile: 'executive',
      appliedAt: lastContactAt,
      lastContactAt,
      now: '2024-01-15T00:00:00Z',
    });
    expect(afterWindow.urgency).toBe('stale');
  });
});

describe('computeFollowUpStatus — company deadline', () => {
  it('overrides the standard schedule even while it would otherwise be upcoming', () => {
    const status = computeFollowUpStatus({
      processProfile: 'standard',
      appliedAt: '2024-01-01T09:00:00Z',
      lastContactAt: '2024-01-01T09:00:00Z',
      companyDueAt: '2024-01-03T00:00:00Z',
      now: '2024-01-02T09:00:00Z',
    });
    expect(status.source).toBe('company_deadline');
    expect(status.urgency).toBe('upcoming');
    expect(status.dueAt).toBe('2024-01-03T00:00:00Z');
  });

  it('overrides the executive window and reports overdue once it has passed', () => {
    const status = computeFollowUpStatus({
      processProfile: 'executive',
      appliedAt: '2024-01-01T09:00:00Z',
      lastContactAt: '2024-01-01T09:00:00Z',
      companyDueAt: '2024-01-02T00:00:00Z',
      now: '2024-01-05T09:00:00Z',
    });
    expect(status.source).toBe('company_deadline');
    expect(status.urgency).toBe('overdue');
  });

  it('stops asking two weeks after the promised date passed (B942)', () => {
    const status = computeFollowUpStatus({
      processProfile: 'standard',
      appliedAt: '2024-01-01T09:00:00Z',
      lastContactAt: '2024-01-01T09:00:00Z',
      companyDueAt: '2024-01-02T00:00:00Z',
      now: '2024-01-16T09:00:00Z',
    });
    expect(status.urgency).toBe('stale');
  });
});
