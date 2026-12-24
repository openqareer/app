import { describe, expect, it } from 'vitest';
import type { ApplicationView } from './applicationDerivedFields';
import { hhStageBefore } from '../../shared/hhNegotiationStage';
import { silentToArchive } from './silentApplications';

function card(id: string, days: number, overrides: Partial<ApplicationView> = {}): ApplicationView {
  return {
    id,
    stage: 'applied',
    followUp: {
      urgency: 'stale',
      source: 'standard_schedule',
      dueAt: '2026-01-01T00:00:00.000Z',
      daysSinceContact: days,
    },
    nearestInterview: null,
    ...overrides,
  } as ApplicationView;
}

describe('silentToArchive (B942)', () => {
  it('picks only applications sent 30 or more days ago and left without reply', () => {
    const picked = silentToArchive(
      [
        card('fresh', 29),
        card('old', 30),
        card('answered', 90, { stage: 'responded' }),
        card('offer', 90, { stage: 'offer', followUp: null }),
        card('interview', 90, { nearestInterview: {} as ApplicationView['nearestInterview'] }),
      ],
      30,
    );
    expect(picked.map((item) => item.id)).toEqual(['old']);
  });

  it('lets a company answer bring a silent application back', () => {
    const archived = card('a', 40, {
      stage: 'archived',
      archiveReason: 'stale',
      archivePreviousStage: 'applied',
    });
    expect(hhStageBefore(archived)).toBe('applied');
    expect(hhStageBefore({ ...archived, archiveReason: 'candidate' })).toBe('archived');
  });
});
