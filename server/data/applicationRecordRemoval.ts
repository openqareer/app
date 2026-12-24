import type { ApplicationTrackerController } from './store/applicationTrackerController';

/**
 * Кандидат убирает запись, внесённую по ошибке или для проверки: оффер, интервью или весь отклик.
 * Чужой или несуществующий отклик — `ApplicationNotFoundError`, как и у правки записи.
 */
export interface ApplicationRecordRemovalMethods {
  /** B943: только отклик, внесённый вручную, вместе с историей. */
  deleteApplication(candidateId: string, applicationId: string): void;
  /** `false`, если такого интервью в отклике нет. */
  deleteApplicationInterview(candidateId: string, applicationId: string, interviewId: string): boolean;
  /** `false`, если оффера у отклика нет. */
  deleteApplicationOffer(candidateId: string, applicationId: string): boolean;
}

export function createRecordRemoval(
  tracker: Pick<ApplicationTrackerController, 'delete' | 'deleteInterview' | 'deleteOffer'>,
  requireCandidate: (candidateId: string) => void,
): ApplicationRecordRemovalMethods {
  return {
    deleteApplication(candidateId, applicationId) {
      requireCandidate(candidateId);
      tracker.delete(candidateId, applicationId);
    },
    deleteApplicationInterview(candidateId, applicationId, interviewId) {
      requireCandidate(candidateId);
      return tracker.deleteInterview(candidateId, applicationId, interviewId);
    },
    deleteApplicationOffer(candidateId, applicationId) {
      requireCandidate(candidateId);
      return tracker.deleteOffer(candidateId, applicationId);
    },
  };
}
