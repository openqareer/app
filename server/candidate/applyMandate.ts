import {
  AUTO_APPLY_MANDATES,
  CAPABILITY_CONSENT_CURRENT_VERSION,
  MANUAL_APPLY_MANDATES,
} from '../../src/features/legal/capabilityConsents';
import { mandateScope, type MandateScope } from '../../src/features/b640/apply/ats/atsMandate';
import type { SqliteCapabilityConsentStore } from '../auth/capabilityConsentStore';

/** Действующая версия поручения: её принимают сейчас. */
export const APPLY_MANDATE_VERSION = CAPABILITY_CONSENT_CURRENT_VERSION.actions_on_behalf;

/** Первая версия, разрешившая отклик: на неё ссылается журнал, когда поручение отозвали до исхода. */
export const FIRST_APPLY_MANDATE = 'actions_on_behalf-v1.1';

export const APPLY_MANDATE_REQUIRED = 'apply_mandate_required';

type ConsentVersions = Pick<SqliteCapabilityConsentStore, 'hasConsentVersion'> | undefined;

/** Поручение, по которому уходит отклик после нажатия кандидата; `null` — не принято. */
export function acceptedMandate(store: ConsentVersions, candidateId: string): string | null {
  const isAccepted = (version: string) => store?.hasConsentVersion(candidateId, 'actions_on_behalf', version) ?? false;
  return MANUAL_APPLY_MANDATES.find(isAccepted) ?? null;
}

/**
 * B787: принял ли кандидат поручение на отклик по его нажатию. Одна проверка для откликов hh, движка
 * форм и действий от имени кандидата; нет хранилища — считается, что не принял.
 */
export function hasApplyMandate(store: ConsentVersions, candidateId: string): boolean {
  return acceptedMandate(store, candidateId) !== null;
}

/** B1012: какие обязательные галочки названы в принятом поручении. */
export const acceptedScope = (store: ConsentVersions, candidateId: string): MandateScope =>
  mandateScope(
    MANUAL_APPLY_MANDATES.filter((version) => store?.hasConsentVersion(candidateId, 'actions_on_behalf', version)),
  );

/** B922: отправка без нажатия — с v1.2: прежние говорят «по моей команде». */
export function hasAutoApplyMandate(store: ConsentVersions, candidateId: string): boolean {
  return AUTO_APPLY_MANDATES.some(
    (version) => store?.hasConsentVersion(candidateId, 'actions_on_behalf', version) ?? false,
  );
}

/**
 * Согласие на пакет действий. Подъём резюме в поручение не входит: для него хватает любого
 * действующего согласия, в том числе v1.0; отклику нужно поручение.
 */
export function hasActionsConsent(
  store: ConsentVersions,
  candidateId: string,
  actions: readonly { readonly actionKind: string }[],
): boolean {
  return actions.length > 0 && actions.every((action) => action.actionKind === 'hh_resume_boost')
    ? (store?.hasConsentVersion(candidateId, 'actions_on_behalf', null) ?? false)
    : hasApplyMandate(store, candidateId);
}
