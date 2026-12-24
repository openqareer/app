import type { ApplicationView } from '../domain/applicationDerivedFields';
import { gateReminder } from '../domain/reminderAudience';
import { silentToArchive } from '../domain/silentApplications';
import { DEFAULT_APPLICATION_ARCHIVE_STALE_DAYS } from '../../shared/applicationArchive';
import { ApplicationVersionConflictError } from '../data/store/errors';
import type { ReadApplicationOptions } from '../data/store/applicationTrackerController';
import type { RouteDeps } from './deps';
import { readApplicationContacts } from './todayChangesRoutes';

/** B942: applications as the candidate sees them — a reminder only where it is worth sending. */
export function withReminderRule<View extends ApplicationView>(
  deps: RouteDeps,
  candidateId: string,
  applications: readonly View[],
): View[] {
  if (!applications.some((item) => item.followUp?.urgency === 'due')) return [...applications];
  const contacts = readApplicationContacts(deps, candidateId, applications);
  return applications.map((application) => {
    if (application.followUp?.urgency !== 'due') return application;
    return gateReminder(application, {
      hasContact: contacts.has(application.id),
      percent: application.clusterId
        ? (deps.vacancyMechanics?.fit.latestPercent(candidateId, application.clusterId) ?? null)
        : null,
    });
  });
}

/**
 * B942: moves applications without reply to the archive, when the switch is on. Reading the list
 * is the trigger, as for the legacy migration; a card changed in between is left for next time.
 */
function archiveSilentApplications(deps: RouteDeps, candidateId: string): void {
  if (!deps.config.silentArchive) return;
  const days = deps.config.applicationArchiveStaleDays ?? DEFAULT_APPLICATION_ARCHIVE_STALE_DAYS;
  for (const application of silentToArchive(
    deps.candidateStore.listApplications(candidateId),
    days,
  )) {
    try {
      deps.candidateStore.archiveSilentApplication(candidateId, application.id, days);
    } catch (error) {
      if (!(error instanceof ApplicationVersionConflictError)) throw error;
    }
  }
}

/** B942: the candidate's applications for a screen — silent ones archived, reminders filtered. */
export function readTrackedApplications(
  deps: RouteDeps,
  candidateId: string,
  options?: ReadApplicationOptions,
): ApplicationView[] {
  archiveSilentApplications(deps, candidateId);
  return withReminderRule(
    deps,
    candidateId,
    deps.candidateStore.listApplications(candidateId, options),
  );
}
