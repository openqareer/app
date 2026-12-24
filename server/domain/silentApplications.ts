import type { ApplicationView } from './applicationDerivedFields';

/** B942: sent `days` or more ago and never answered — ready for the archive. */
export function silentToArchive<View extends ApplicationView>(
  applications: readonly View[],
  days: number,
): View[] {
  return applications.filter(
    (application) =>
      application.stage === 'applied' &&
      application.followUp?.urgency === 'stale' &&
      application.followUp.daysSinceContact >= days &&
      !application.nearestInterview,
  );
}
