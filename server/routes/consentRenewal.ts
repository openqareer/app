import {
  AUTO_APPLY_MANDATES,
  CAPABILITY_CONSENT_CURRENT_VERSION,
  type CandidateCapability,
} from '../../src/features/legal/capabilityConsents';
import type {
  CapabilityConsentRecord,
  SqliteCapabilityConsentStore,
} from '../auth/capabilityConsentStore';
import { SqliteCandidateAutomationRepository } from '../candidate/sqliteCandidateAutomationRepository';
import type { RouteDeps } from './deps';

/**
 * Прежнее поручение отправку без нажатия не разрешало, а кандидат обновляет только согласие:
 * ждавшие его автоотклики сами не пойдут, их включают отдельно в «Откликах».
 */
function keepAutoApplyOff(config: RouteDeps['config'], candidateId: string): void {
  const repository = new SqliteCandidateAutomationRepository({
    databasePath: config.databasePath,
    encryptionKey: config.dataEncryptionKey,
  });
  try {
    const settings = repository.getSettings(candidateId);
    if (settings.enabled) repository.saveSettings(candidateId, { ...settings, enabled: false });
  } finally {
    repository.close();
  }
}

/** «Обновить согласие»: действующее заменяется новой редакцией. `null` — действующего нет. */
export function renewConsent(
  config: RouteDeps['config'],
  store: SqliteCapabilityConsentStore,
  input: {
    readonly userId: string;
    readonly candidateId: string | undefined;
    readonly capability: CandidateCapability;
  },
): CapabilityConsentRecord | null {
  const { userId, candidateId, capability } = input;
  const active = store.getActiveConsent(userId, capability);
  if (!active) return null;
  if (
    capability === 'actions_on_behalf' &&
    candidateId &&
    !AUTO_APPLY_MANDATES.includes(active.versionId)
  ) {
    keepAutoApplyOff(config, candidateId);
  }
  return store.recordConsent({
    userId,
    capability,
    versionId: CAPABILITY_CONSENT_CURRENT_VERSION[capability],
  });
}
