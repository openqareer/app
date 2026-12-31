import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_CANDIDATE_AUTOMATION_RULES } from './candidate/sqliteCandidateAutomationRepository';
import { buildApp } from './app';
import { config as baseConfig, successProvider } from './appTestHarness';
import { AuthService } from './auth/authService';
import { SqliteCapabilityConsentStore } from './auth/capabilityConsentStore';
import { SqliteCandidateAutomationRepository } from './candidate/sqliteCandidateAutomationRepository';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';

const CAPABILITY = 'actions_on_behalf';
const CURRENT = 'actions_on_behalf-v1.4';
const version = (short: string) => `${CAPABILITY}-${short}`;

describe('«Обновить согласие» на отклики', () => {
  let app: FastifyInstance;
  let consents: SqliteCapabilityConsentStore;
  let automation: SqliteCandidateAutomationRepository;
  let userId: string;
  let candidateId: string;
  let authorization: string;
  let cleanup: Array<() => void> = [];

  beforeEach(async () => {
    const directory = mkdtempSync(join(tmpdir(), 'openqareer-renew-'));
    const databasePath = join(directory, 'test.db');
    const encryptionKey = baseConfig.dataEncryptionKey;
    const candidateStore = new SqliteCandidateStore({ databasePath, encryptionKey });
    const authService = new AuthService({ databasePath, candidateStore });
    consents = new SqliteCapabilityConsentStore({ databasePath });
    automation = new SqliteCandidateAutomationRepository({ databasePath, encryptionKey });
    app = await buildApp({
      config: { ...baseConfig, databasePath },
      coachProvider: successProvider,
      candidateStore,
      authService,
      capabilityConsentStore: consents,
      serveStatic: false,
    });
    const account = await authService.register('renewing.user', 'valid-password-123', candidateStore);
    userId = account.principal.userId;
    candidateId = account.principal.candidate!.id;
    authorization = `Bearer ${account.sessionToken}`;
    cleanup = [
      () => automation.close(),
      () => authService.close(),
      () => candidateStore.close(),
      () => rmSync(directory, { recursive: true, force: true }),
    ];
  });
  afterEach(async () => {
    await app.close();
    for (const step of cleanup) step();
  });

  const accept = (short: string) =>
    consents.recordConsent({ userId, capability: CAPABILITY, versionId: version(short) });
  const autoApply = (enabled: boolean) =>
    automation.saveSettings(candidateId, {
      enabled,
      mode: 'automatic',
      rules: DEFAULT_CANDIDATE_AUTOMATION_RULES,
    });
  const post = (payload: object) =>
    app.inject({
      method: 'POST',
      url: `/api/v1/me/consents/${CAPABILITY}`,
      headers: { origin: 'http://localhost:3000', authorization },
      payload,
    });
  const renew = () => post({ versionId: CURRENT, renew: true });
  const active = () =>
    consents
      .listConsents(userId, CAPABILITY)
      .filter((item) => item.revokedAt === null)
      .map((item) => item.versionId);

  it.each(['v1.0', 'v1.1', 'v1.2', 'v1.3'])('%s заменяется действующей редакцией', async (short) => {
    accept(short);
    expect((await renew()).statusCode).toBe(200);
    expect(active()).toEqual([CURRENT]);
  });

  it('v1.4 остаётся одной записью', async () => {
    accept('v1.4');
    expect((await renew()).statusCode).toBe(200);
    expect(consents.listConsents(userId, CAPABILITY)).toHaveLength(1);
  });

  it('согласия не было: обновлять нечего', async () => {
    const response = await renew();
    expect(response.statusCode).toBe(409);
    expect(response.json().error.code).toBe('consent_not_active');
    expect(consents.listConsents(userId, CAPABILITY)).toHaveLength(0);
  });

  it('отозванное обновлением не возвращается, автоотклики не тронуты', async () => {
    accept('v1.1');
    consents.revokeConsent(userId, CAPABILITY);
    autoApply(true);
    expect((await renew()).statusCode).toBe(409);
    expect(active()).toEqual([]);
    expect(automation.getSettings(candidateId).enabled).toBe(true);
  });

  it.each(['v1.0', 'v1.1'])(
    '%s не разрешала автоотклики: ждавшие согласия сами не пойдут, их включает кандидат',
    async (short) => {
      accept(short);
      autoApply(true);
      expect((await renew()).statusCode).toBe(200);
      expect(automation.getSettings(candidateId)).toMatchObject({ enabled: false, mode: 'automatic' });
    },
  );

  it('v1.1 и отправка после одобрения: одобренное тоже само не уходит', async () => {
    accept('v1.1');
    automation.saveSettings(candidateId, {
      enabled: true,
      mode: 'approval_required',
      rules: DEFAULT_CANDIDATE_AUTOMATION_RULES,
    });
    await renew();
    expect(automation.getSettings(candidateId)).toMatchObject({ enabled: false, mode: 'approval_required' });
  });

  it.each([
    ['v1.2', true],
    ['v1.2', false],
    ['v1.3', true],
  ])('%s, автоотклики включены: %s — остаются как были', async (short, enabled) => {
    accept(short);
    const before = autoApply(enabled);
    expect((await renew()).statusCode).toBe(200);
    expect(automation.getSettings(candidateId)).toEqual(before);
  });

  it('v1.1 и выключенные автоотклики: настройки не переписываются', async () => {
    accept('v1.1');
    const before = autoApply(false);
    await renew();
    expect(automation.getSettings(candidateId)).toEqual(before);
  });

  it('обновляют только до действующей редакции', async () => {
    accept('v1.2');
    expect((await post({ versionId: version('v1.1'), renew: true })).statusCode).toBe(409);
    expect(active()).toEqual([version('v1.2')]);
  });

  it('обычное «Дать согласие» после отзыва работает и автоотклики не выключает', async () => {
    accept('v1.1');
    autoApply(true);
    consents.revokeConsent(userId, CAPABILITY);
    expect((await post({ versionId: CURRENT })).statusCode).toBe(200);
    expect(active()).toEqual([CURRENT]);
    expect(automation.getSettings(candidateId).enabled).toBe(true);
  });
});
