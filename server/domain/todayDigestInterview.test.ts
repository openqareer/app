import { describe, expect, it } from 'vitest';
import type { ApplicationView } from './applicationDerivedFields';
import { buildTodaySnapshot } from './todayDigest';

const at = '2026-12-26T11:00:00.000Z';

function application(overrides: Partial<ApplicationView>): ApplicationView {
  return {
    id: 'i',
    stage: 'interview',
    whoseTurn: 'candidate',
    stageChangedAt: '2026-12-20T10:00:00.000Z',
    updatedAt: '2026-12-20T10:00:00.000Z',
    materials: { coverLetter: false, resume: false },
    followUp: null,
    nearestInterview: null,
    ...overrides,
  } as ApplicationView;
}

const queueOf = (item: ApplicationView) =>
  buildTodaySnapshot({
    applications: [item],
    newVacancies: [],
    since: null,
    closedVacanciesSinceVisit: 0,
    campaignRole: null,
    companyEventsSinceVisit: 0,
  }).queue;

describe('B961: время интервью в строке очереди', () => {
  it('строка интервью несёт время интервью, а не срок напоминания', () => {
    const [row] = queueOf(
      application({
        nearestInterview: { id: 'iv', scheduledAt: at, round: 1 } as never,
        interviewScheduledAt: [at],
        followUp: { urgency: 'upcoming', dueAt: '2027-01-05T00:00:00.000Z' } as never,
      }),
    );
    expect(row).toMatchObject({ kind: 'interview', interviewAt: at });
  });

  it('у остальных строк поля нет', () => {
    const [row] = queueOf(
      application({ stage: 'applied', materials: { coverLetter: true, resume: false } }),
    );
    expect(row).not.toHaveProperty('interviewAt');
  });
});
