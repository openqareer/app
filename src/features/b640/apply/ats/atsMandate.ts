import { MANUAL_APPLY_MANDATES, POLICY_MANDATES, TERMS_MANDATES } from '../../../legal/capabilityConsents';

/**
 * B787: принято ли поручение на отклик по нажатию; `accepted` — версии документов, принятые
 * кандидатом. Согласие на обработку данных в форме работодателя ставится только при нём.
 */
export function hasApplyMandate(accepted: readonly string[]): boolean {
  return MANUAL_APPLY_MANDATES.some((version) => accepted.includes(version));
}

/** Какие ещё галочки, кроме обработки данных, называет принятое поручение. */
export interface MandateScope {
  readonly policy: boolean;
  /** B1012: правила и условия, верность сведений. */
  readonly terms: boolean;
}

export const NO_SCOPE: MandateScope = { policy: false, terms: false };

export const mandateScope = (accepted: readonly string[]): MandateScope => ({
  policy: POLICY_MANDATES.some((version) => accepted.includes(version)),
  terms: TERMS_MANDATES.some((version) => accepted.includes(version)),
});
