import { MANUAL_APPLY_MANDATES } from '../../../legal/capabilityConsents';

/**
 * B787: принято ли поручение на отклик по нажатию; `accepted` — версии документов, принятые
 * кандидатом. Согласие на обработку данных в форме работодателя ставится только при нём.
 */
export function hasApplyMandate(accepted: readonly string[]): boolean {
  return MANUAL_APPLY_MANDATES.some((version) => accepted.includes(version));
}
