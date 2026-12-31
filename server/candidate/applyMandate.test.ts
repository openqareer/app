import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import {
  CAPABILITY_CONSENT_CURRENT_VERSION,
  CAPABILITY_CONSENT_DOCUMENTS,
  capabilityConsentDocument,
} from '../../src/features/legal/capabilityConsents';
import { SqliteCapabilityConsentStore } from '../auth/capabilityConsentStore';
import { acceptedMandate, acceptedScope, hasActionsConsent, hasApplyMandate, hasAutoApplyMandate } from './applyMandate';

const V1 = 'actions_on_behalf-v1.0';
const V11 = 'actions_on_behalf-v1.1';
const V12 = 'actions_on_behalf-v1.2';
const V13 = 'actions_on_behalf-v1.3';
const V14 = 'actions_on_behalf-v1.4';

function setup() {
  const database = new DatabaseSync(':memory:');
  database.exec(
    "CREATE TABLE users (id TEXT PRIMARY KEY, candidate_id TEXT); INSERT INTO users VALUES ('usr-1', 'cand-1'), ('usr-2', 'cand-2')",
  );
  return new SqliteCapabilityConsentStore(database);
}

describe('B787: поручение на отклик', () => {
  it('B1012: v1.4 называет условия и верность сведений, а рассылки и передачу — нет', () => {
    expect(CAPABILITY_CONSENT_CURRENT_VERSION.actions_on_behalf).toBe(V14);
    expect(CAPABILITY_CONSENT_DOCUMENTS.actions_on_behalf.versionId).toBe(V14);
    const text = CAPABILITY_CONSENT_DOCUMENTS.actions_on_behalf.items.join(' ');
    expect(text).toContain('правилами и условиями сайта');
    expect(text).toContain('только если ответы взяты из моего профиля или даны мной');
    expect(text).toContain('рассылки, рекламу и передачу данных для чужой рекламы за меня не даются');
  });

  it('B1012: условия и верность сведений — только по действующей v1.4', () => {
    const store = setup();
    const grant = (versionId: string) => store.recordConsent({ userId: 'usr-1', capability: 'actions_on_behalf', versionId });
    grant(V13);
    expect(acceptedScope(store, 'cand-1')).toEqual({ policy: true, terms: false });
    expect(hasAutoApplyMandate(store, 'cand-1')).toBe(true);
    grant(V14);
    expect(acceptedScope(store, 'cand-1')).toEqual({ policy: true, terms: true });
    store.revokeConsent('usr-1', 'actions_on_behalf');
    expect(acceptedScope(store, 'cand-1')).toEqual({ policy: false, terms: false });
  });

  it('B922: v1.3 говорит об отправке без нажатия, галочке обработки данных и политике', () => {
    const [sending, checkbox] = capabilityConsentDocument('actions_on_behalf', V13).items;
    expect(sending).toContain('без моего нажатия на каждую вакансию');
    expect(checkbox).toContain('согласие с политикой конфиденциальности работодателя');
    expect(checkbox).toContain('такие обязательные галочки в форме работодателя');
    expect(checkbox).toContain('рассылки, рекламу и передачу данных третьим лицам за меня не даются');
  });

  it('принятые раньше тексты остаются в истории дословно', () => {
    expect(capabilityConsentDocument('actions_on_behalf', V11).items).toEqual([
      'Поручаю OpenQareer по моей команде направлять отклик выбранному работодателю и от моего имени подтверждать согласие на обработку моих данных для рассмотрения этого отклика на hh, LinkedIn и сайте работодателя; текст сохраняется и доступен мне.',
    ]);
    expect(capabilityConsentDocument('actions_on_behalf', V1).versionId).toBe(V1);
    expect(capabilityConsentDocument('actions_on_behalf', V1).items).toHaveLength(4);
    const v12 = capabilityConsentDocument('actions_on_behalf', V12);
    expect(v12.versionId).toBe(V12);
    expect(v12.items[1]).toBe(
      'Поручаю от моего имени подтверждать согласие на обработку моих данных для рассмотрения отклика и ставить такую обязательную галочку в форме работодателя. Согласия на рассылки, рекламу и передачу данных третьим лицам за меня не даются. Текст согласия сохраняется и доступен мне.',
    );
    expect(capabilityConsentDocument('actions_on_behalf', V13).versionId).toBe(V13);
  });

  it('B922: v1.1 разрешает отклик по нажатию, но не автоотправку', () => {
    const store = setup();
    const grant = (versionId: string) => store.recordConsent({ userId: 'usr-1', capability: 'actions_on_behalf', versionId });
    grant(V11);
    expect(acceptedMandate(store, 'cand-1')).toBe(V11);
    expect(hasAutoApplyMandate(store, 'cand-1')).toBe(false);
    grant(V12);
    expect(acceptedMandate(store, 'cand-1')).toBe(V12);
    expect(hasAutoApplyMandate(store, 'cand-1')).toBe(true);
    grant(V13);
    expect(acceptedMandate(store, 'cand-1')).toBe(V13);
    expect(hasAutoApplyMandate(store, 'cand-1')).toBe(true);
    store.revokeConsent('usr-1', 'actions_on_behalf');
    expect(hasAutoApplyMandate(store, 'cand-1')).toBe(false);
    expect(hasAutoApplyMandate(undefined, 'cand-1')).toBe(false);
  });

  it('отклику по нажатию хватает v1.1: ни v1.0, ни отозванное, ни чужое, ни отсутствие хранилища', () => {
    const store = setup();
    const grant = (versionId: string, userId = 'usr-1') =>
      store.recordConsent({ userId, capability: 'actions_on_behalf', versionId });
    expect(hasApplyMandate(store, 'cand-1')).toBe(false);
    grant(V1);
    expect(hasApplyMandate(store, 'cand-1')).toBe(false);
    grant(V11);
    expect(hasApplyMandate(store, 'cand-1')).toBe(true);
    expect(hasApplyMandate(store, 'cand-2')).toBe(false);
    expect(store.listConsents('usr-1').map((item) => item.versionId)).toEqual([V1, V11]);
    store.revokeConsent('usr-1', 'actions_on_behalf');
    expect(hasApplyMandate(store, 'cand-1')).toBe(false);
    expect(hasApplyMandate(undefined, 'cand-1')).toBe(false);
  });

  it('B922: v1.2 из старого приложения записывается, но v1.3 не отменяет; отменяет отзыв', () => {
    const store = setup();
    const grant = (versionId: string) => store.recordConsent({ userId: 'usr-1', capability: 'actions_on_behalf', versionId });
    const active = () =>
      store.listConsents('usr-1').filter((item) => item.revokedAt === null).map((item) => item.versionId);
    grant(V13);
    grant(V12);
    grant(V12);
    expect(active().sort()).toEqual([V12, V13]);
    expect(store.getActiveConsent('usr-1', 'actions_on_behalf')?.versionId).toBe(V13);
    expect(acceptedMandate(store, 'cand-1')).toBe(V13);
    expect(store.revokeConsent('usr-1', 'actions_on_behalf')?.versionId).toBe(V13);
    expect(active()).toEqual([]);
    expect(hasApplyMandate(store, 'cand-1')).toBe(false);
    grant(V12);
    grant(V13);
    expect(active()).toEqual([V13]);
  });

  it('подъём резюме остаётся у принявших v1.0; отклик в том же пакете требует v1.1', () => {
    const store = setup();
    const boost = { actionKind: 'hh_resume_boost' };
    expect(hasActionsConsent(store, 'cand-1', [boost])).toBe(false);
    store.recordConsent({ userId: 'usr-1', capability: 'actions_on_behalf', versionId: V1 });
    expect(hasActionsConsent(store, 'cand-1', [boost])).toBe(true);
    expect(hasActionsConsent(store, 'cand-1', [boost, { actionKind: 'hh_apply' }])).toBe(false);
    expect(hasActionsConsent(store, 'cand-1', [])).toBe(false);
  });
});
