import { MANUAL_APPLY_MANDATES, POLICY_MANDATES } from '../../../legal/capabilityConsents';

/**
 * B787: принято ли поручение на отклик по нажатию; `accepted` — версии документов, принятые
 * кандидатом. Согласие на обработку данных в форме работодателя ставится только при нём.
 */
export function hasApplyMandate(accepted: readonly string[]): boolean {
  return MANUAL_APPLY_MANDATES.some((version) => accepted.includes(version));
}

/** Названа ли в принятом поручении политика конфиденциальности: только тогда приложение ставит её галочку. */
export function hasPolicyMandate(accepted: readonly string[]): boolean {
  return POLICY_MANDATES.some((version) => accepted.includes(version));
}
