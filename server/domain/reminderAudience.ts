import { computeApplicationTurn } from '../../shared/applicationTurn';
import type { ApplicationView } from './applicationDerivedFields';

/** B942: the «good» fit tier and above (shared/vacancyFitPercent). */
export const REMINDER_MIN_FIT_PERCENT = 60;

export interface ReminderAudience {
  /** A person named on the application or found on the vacancy. */
  readonly hasContact: boolean;
  /** Match percent of the vacancy; `null` when it was never counted. */
  readonly percent: number | null;
}

/**
 * B942: a reminder is asked for only when there is someone to write to and the application is worth
 * it — a favourite or a good match. A date the company promised is left alone. Otherwise the view
 * just waits (`passed`).
 */
export function gateReminder<View extends ApplicationView>(
  application: View,
  audience: ReminderAudience,
): View {
  const { followUp } = application;
  if (followUp?.urgency !== 'due' || followUp.source !== 'standard_schedule') return application;
  // A company that already replied can be written to in the same thread.
  const reachable = audience.hasContact || application.stage === 'responded';
  const valuable =
    application.favorite === true || (audience.percent ?? 0) >= REMINDER_MIN_FIT_PERCENT;
  if (reachable && valuable) return application;
  return {
    ...application,
    followUp: { ...followUp, urgency: 'passed' },
    whoseTurn: computeApplicationTurn({
      stage: application.stage,
      followUpUrgency: 'passed',
      hasMaterials: application.materials.coverLetter || application.materials.resume,
      upcomingInterviewNeedsPrep: false,
    }),
  };
}
