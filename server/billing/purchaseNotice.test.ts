import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../app';
import { AuthService } from '../auth/authService';
import type { ServerConfig } from '../config';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { NotificationDeliveryProcessor } from '../notifications/notificationDelivery';
import type { CoachProvider } from '../providers/coachProvider';
import { sqliteBillingStore } from './billingStore';
import { notifyPurchase } from './purchaseNotice';
import { runDueBillingRenewals } from './renewalRunner';
import type { RobokassaGateway } from './robokassaGateway';
import { SqliteBillingRepository } from './sqliteBillingRepository';

const cleanups: Array<() => Promise<void> | void> = [];
afterEach(async () => {
  vi.restoreAllMocks();
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

const coachProvider: CoachProvider = {
  async createTurn() {
    throw new Error('billing must not call a language model');
  },
};

const gateway: RobokassaGateway = {
  testMode: true,
  recurringApproved: true,
  createCheckout: async (input) => ({
    invoiceId: input.invoiceId,
    paymentUrl: `https://auth.robokassa.ru/Merchant/Invoice/${input.invoiceId}`,
  }),
  createRecurringCharge: async (input) => ({ invoiceId: input.invoiceId, accepted: true }),
  getRecurringChargeStatus: async () => ({
    state: 'pending',
    amountKopecks: null,
    paymentMethod: null,
  }),
  verifyResultSignature: (input) => input.signatureValue === 'valid-signature',
};

async function setup() {
  const directory = mkdtempSync(join(tmpdir(), 'openqareer-purchase-'));
  cleanups.push(() => rmSync(directory, { recursive: true, force: true }));
  const databasePath = join(directory, 'billing.db');
  const encryptionKey = Buffer.alloc(32, 8);
  const candidates = new SqliteCandidateStore({ databasePath, encryptionKey });
  cleanups.push(() => candidates.close());
  const auth = new AuthService({ databasePath, candidateStore: candidates });
  cleanups.push(() => auth.close());
  await auth.seedAccounts(
    [{ username: 'buyer', password: 'candidate-password-for-tests', role: 'candidate' }],
    candidates,
  );
  const login = await auth.login('buyer', 'candidate-password-for-tests');
  if (!login) throw new Error('test candidate could not log in');
  const config: ServerConfig = {
    host: '127.0.0.1',
    port: 3210,
    previewToken: 'preview-token-that-is-at-least-thirty-two-characters',
    dataEncryptionKey: encryptionKey,
    databasePath,
    model: 'gpt-5.6-sol',
    staticRoot: directory,
    release: 'test',
    logLevel: 'fatal',
    secureCookies: false,
    allowedOrigins: ['http://localhost:3000'],
    seedAccounts: [],
    cabinetB640Usernames: ['buyer'],
  };
  const app = await buildApp({
    config,
    coachProvider,
    candidateStore: candidates,
    authService: auth,
    robokassaGateway: gateway,
    serveStatic: false,
  });
  cleanups.push(() => app.close());
  const database = new DatabaseSync(databasePath);
  cleanups.push(() => database.close());
  const candidateId = database
    .prepare("SELECT candidate_id AS id FROM users WHERE username = 'buyer'")
    .get()!.id as string;
  const headers = { authorization: `Bearer ${login.sessionToken}` };

  const checkout = async (planId: string, key: string) =>
    app.inject({
      method: 'POST',
      url: '/api/v1/candidate/billing/checkouts',
      headers: { ...headers, origin: 'http://localhost:3000', 'idempotency-key': key },
      payload: { planId, autoRenew: true },
    });
  const pay = (invoiceId: number, signature = 'valid-signature') =>
    app.inject({
      method: 'POST',
      url: '/api/v1/billing/robokassa/result',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      payload: new URLSearchParams({
        OutSum: '990.00',
        InvId: String(invoiceId),
        SignatureValue: signature,
      }).toString(),
    });
  const notices = async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/candidate/notifications',
      headers,
    });
    return response.json().data.items as Array<Record<string, unknown>>;
  };
  const channels = () =>
    database
      .prepare('SELECT channel FROM candidate_notification_deliveries ORDER BY channel')
      .all()
      .map((row) => row.channel);
  return {
    app,
    candidates,
    candidateId,
    databasePath,
    database,
    checkout,
    pay,
    notices,
    channels,
    headers,
  };
}

describe('B967: уведомление о подключённой подписке', () => {
  it('первая оплата даёт одно уведомление в кабинете с действием «Открыть подписку»', async () => {
    const { checkout, pay, notices, channels } = await setup();
    await checkout('basic', 'purchase-001');
    expect((await pay(1)).body).toBe('OK1');

    expect(await notices()).toEqual([
      expect.objectContaining({
        kind: 'subscription_activated',
        title: 'Подписка Standard подключена',
        action: { label: 'Открыть подписку', href: '/app/account/billing' },
      }),
    ]);
    // Почта включена по умолчанию, Telegram не подключён.
    expect(channels()).toEqual(['email']);
  });

  it('повтор Робокассы дубля не создаёт, а потерянное досоздаёт', async () => {
    const { checkout, pay, notices, database } = await setup();
    await checkout('basic', 'purchase-002');
    await pay(1);
    await pay(1);
    expect(await notices()).toHaveLength(1);

    database.exec(
      'DELETE FROM candidate_notification_deliveries; DELETE FROM candidate_notifications;',
    );
    expect((await pay(1)).body).toBe('OK1');
    expect(await notices()).toHaveLength(1);
  });

  it('неподписанный вызов уведомления не создаёт', async () => {
    const { checkout, pay, notices } = await setup();
    await checkout('basic', 'purchase-003');
    expect((await pay(1, 'bad')).statusCode).toBe(403);
    expect(await notices()).toEqual([]);
  });

  it('сбой записи уведомления не меняет ответ Робокассе и не мешает включить тариф', async () => {
    const { app, checkout, pay, candidates, headers } = await setup();
    await checkout('basic', 'purchase-004');
    vi.spyOn(candidates.notificationRepository, 'recordEvent').mockImplementation(() => {
      throw new Error('disk is full');
    });
    const response = await pay(1);
    expect([response.statusCode, response.body]).toEqual([200, 'OK1']);
    const billing = await app.inject({ method: 'GET', url: '/api/v1/candidate/billing', headers });
    expect(billing.json().data.currentPlan).toBe('basic');
  });

  it('автопродление покупкой не считается', async () => {
    const { checkout, pay, notices, databasePath } = await setup();
    await checkout('basic', 'purchase-005');
    await pay(1);
    const repository = new SqliteBillingRepository({ databasePath });
    cleanups.push(() => repository.close());
    const userId = (await repository.getInvoice(1))!.userId!;
    const chargeAt = repository.getSubscription(userId, new Date().toISOString())!.nextChargeAt!;
    const run = await runDueBillingRenewals({
      repository: sqliteBillingStore(repository),
      gateway,
      now: chargeAt,
    });
    expect(run.initiated).toBe(1);
    expect((await pay(2)).body).toBe('OK2');
    expect(await notices()).toHaveLength(1);
  });

  it('в Telegram уходит, если он подключён и включён хотя бы для одного события', async () => {
    const { checkout, pay, candidates, candidateId, channels } = await setup();
    candidates.notificationRepository.linkTelegramChat(candidateId, '12345');
    await checkout('basic', 'purchase-006');
    await pay(1);
    expect(channels()).toEqual(['email', 'telegram']);
  });

  it('всё выключено — только кабинет', async () => {
    const { checkout, pay, candidates, candidateId, channels, notices } = await setup();
    const repository = candidates.notificationRepository;
    repository.linkTelegramChat(candidateId, '12345');
    for (const preference of repository.getPreferences(candidateId)) {
      repository.setPreference(candidateId, preference.key, {
        app: false,
        email: false,
        telegram: false,
      });
    }
    await checkout('basic', 'purchase-007');
    await pay(1);
    expect(channels()).toEqual([]);
    expect(await notices()).toHaveLength(1);
  });

  it('канал, включённый только для приглашений, тоже считается включённым', async () => {
    const { checkout, pay, candidates, candidateId, channels } = await setup();
    const repository = candidates.notificationRepository;
    repository.linkTelegramChat(candidateId, '12345');
    for (const preference of repository.getPreferences(candidateId)) {
      repository.setPreference(candidateId, preference.key, {
        app: true,
        email: false,
        telegram: false,
      });
    }
    repository.setInvitationPreference(candidateId, { app: true, email: false, telegram: true });
    await checkout('basic', 'purchase-008');
    await pay(1);
    expect(channels()).toEqual(['telegram']);
  });

  it('уходит сразу, даже когда остальное копится в сводку за день', async () => {
    const { checkout, pay, candidates, candidateId } = await setup();
    const repository = candidates.notificationRepository;
    repository.setDeliverySettings(candidateId, {
      ...repository.getDeliverySettings(candidateId),
      frequency: 'daily',
    });
    await checkout('basic', 'purchase-009');
    await pay(1);
    const sendEmail = vi.fn(async () => ({ providerId: 'm-1' }));
    const processor = new NotificationDeliveryProcessor({
      repository,
      publicBaseUrl: 'https://openqareer.com',
      resolveEmail: () => 'buyer@example.test',
      createUnsubscribeUrl: () => 'https://openqareer.com/unsubscribe',
      sendEmail,
    });
    const run = await processor.processDue(new Date(Date.now() + 1_000).toISOString());
    expect(run).toMatchObject({ delivered: 1, deferred: 0 });
    expect(sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        text: expect.stringContaining('Подписка Standard подключена'),
      }),
    );
  });

  it('оплата, не включившая свой тариф (действует старший), не объявляет его подключённым', async () => {
    const { candidates, databasePath, database, notices } = await setup();
    const userId = database.prepare("SELECT id FROM users WHERE username = 'buyer'").get()!
      .id as string;
    const record = vi.spyOn(candidates.notificationRepository, 'recordEvent');
    await notifyPurchase(
      {
        config: { databasePath },
        candidateStore: candidates,
        billingStore: { getSubscription: async () => ({ planId: 'pro' }) },
      } as unknown as Parameters<typeof notifyPurchase>[0],
      { log: { error: vi.fn() } } as unknown as Parameters<typeof notifyPurchase>[1],
      {
        invoiceId: 7,
        userId,
        planId: 'basic',
        recurringParentInvoiceId: null,
        paidAt: null,
      } as Parameters<typeof notifyPurchase>[2],
    );
    expect(record).not.toHaveBeenCalled();
    expect(await notices()).toEqual([]);
  });
});
