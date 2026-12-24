import { describe, expect, it } from 'vitest';
import type { ApplicationView } from './applicationDerivedFields';
import { gateReminder, REMINDER_MIN_FIT_PERCENT } from './reminderAudience';

function card(overrides: Partial<ApplicationView> = {}): ApplicationView {
  return {
    id: 'app-1',
    candidateId: 'cand-1',
    clusterId: 'cluster-1',
    stage: 'applied',
    followUp: {
      urgency: 'due',
      source: 'standard_schedule',
      dueAt: '2026-10-06T00:00:00.000Z',
      daysSinceContact: 5,
    },
    whoseTurn: 'candidate',
    materials: { coverLetter: false, resume: false },
    nearestInterview: null,
    favorite: false,
    ...overrides,
  } as ApplicationView;
}

const audience = (contact: boolean, percent: number | null) => ({
  hasContact: contact,
  percent,
});

describe('gateReminder (B942)', () => {
  it('keeps the reminder for a strong vacancy with a person to write to', () => {
    const view = card();
    expect(gateReminder(view, audience(true, REMINDER_MIN_FIT_PERCENT))).toBe(view);
  });

  it('keeps the reminder for a favourite even without a percent', () => {
    expect(gateReminder(card({ favorite: true }), audience(true, null)).followUp?.urgency).toBe(
      'due',
    );
  });

  it('drops the reminder when there is nobody to write to', () => {
    const gated = gateReminder(card({ favorite: true }), audience(false, 95));
    expect(gated.followUp?.urgency).toBe('passed');
    expect(gated.whoseTurn).toBe('company');
  });

  it('drops the reminder for a weak vacancy that was never a favourite', () => {
    const gated = gateReminder(card(), audience(true, REMINDER_MIN_FIT_PERCENT - 1));
    expect(gated.followUp?.urgency).toBe('passed');
    expect(gateReminder(card(), audience(true, null)).followUp?.urgency).toBe('passed');
  });

  it('treats a company that already replied as someone to write to', () => {
    const view = card({ stage: 'responded', favorite: true });
    expect(gateReminder(view, audience(false, null))).toBe(view);
  });

  it('leaves a date the company itself promised alone', () => {
    const view = card({
      followUp: {
        urgency: 'due',
        source: 'company_deadline',
        dueAt: '2026-10-06',
        daysSinceContact: 5,
      },
    });
    expect(gateReminder(view, audience(false, null))).toBe(view);
  });
});
