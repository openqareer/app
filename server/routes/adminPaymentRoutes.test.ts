import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { timeBudget } from '../../shared/testing/timeBudget';
import { buildApp } from '../app';
import { AuthService } from '../auth/authService';
import { SqliteBillingRepository } from '../billing/sqliteBillingRepository';
import type { ServerConfig } from '../config';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';

const ADMIN = { username: 'admin.test', password: 'admin-password-for-tests' };
const CANDIDATE = { username: 'candidate.test', password: 'candidate-password-for-tests' };
const SECOND_ADMIN = { username: 'second.admin.test', password: 'second-admin-password-for-tests' };
const ORIGIN = 'http://localhost:3000';
const cleanups: Array<() => unknown> = [];

afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

async function setup() {
  const directory = mkdtempSync(join(tmpdir(), 'openqareer-admin-payments-'));
  cleanups.push(() => rmSync(directory, { recursive: true, force: true }));
  const databasePath = join(directory, 'app.db');
  const candidates = new SqliteCandidateStore({ databasePath, encryptionKey: Buffer.alloc(32, 8) });
  const auth = new AuthService({ databasePath });
  await auth.seedAccounts(
    [{ ...ADMIN, role: 'admin' }, { ...SECOND_ADMIN, role: 'admin' }, { ...CANDIDATE, role: 'candidate' }],
    candidates,
  );
  const repository = new SqliteBillingRepository({ databasePath });
  const database = new DatabaseSync(databasePath);
  cleanups.push(() => candidates.close(), () => auth.close(), () => repository.close(), () => database.close());
  const config: ServerConfig = {
    host: '127.0.0.1',
    port: 3210,
    openAIKey: 'not-used-by-test',
    openRouterKey: 'not-used-by-test',
    previewToken: 'preview-token-that-is-at-least-thirty-two-characters',
    dataEncryptionKey: Buffer.alloc(32, 8),
    databasePath,
    model: 'gpt-5.6-sol',
    staticRoot: directory,
    release: 'test',
    logLevel: 'fatal',
    secureCookies: false,
    allowedOrigins: [ORIGIN],
    seedAccounts: [],
  };
  const app = await buildApp({
    config,
    coachProvider: {
      async createTurn() {
        throw new Error('no model in this test');
      },
    },
    candidateStore: candidates,
    authService: auth,
    billingRepository: repository,
    serveStatic: false,
  });
  cleanups.push(() => app.close());
  return { app, database, repository };
}

type App = Awaited<ReturnType<typeof setup>>['app'];

async function signIn(app: App, account: typeof ADMIN) {
  const response = await app.inject({
    method: 'POST', url: '/api/v1/auth/login', headers: { origin: ORIGIN }, payload: account,
  });
  expect(response.statusCode).toBe(200);
  return String(response.headers['set-cookie']).split(';')[0];
}

const idOf = (database: DatabaseSync, username: string) =>
  String(database.prepare('SELECT id FROM users WHERE username = ?').get(username)?.id);

function subscribe({ repository, database }: Awaited<ReturnType<typeof setup>>) {
  const userId = idOf(database, CANDIDATE.username);
  const now = new Date().toISOString();
  const reserved = repository.reserveCheckout({
    userId, planId: 'pro', amountKopecks: 199_000, idempotencyKey: 'k', autoRenewOptIn: true, testMode: true, now,
  });
  if (reserved.kind !== 'created') throw new Error(reserved.kind);
  repository.applySuccessfulInvoice({ invoiceId: reserved.invoice.invoiceId, paymentMethod: 'card', paidAt: now });
  return userId;
}

const cancel = (app: App, userId: string, cookie: string, origin = ORIGIN) =>
  app.inject({
    method: 'POST',
    url: `/api/v1/admin/payments/${userId}/cancel-renewal`,
    headers: { cookie, origin },
  });

const autoRenew = (database: DatabaseSync, userId: string) =>
  database.prepare('SELECT auto_renew FROM billing_subscriptions WHERE user_id = ?').get(userId)?.auto_renew;

describe('B883: администратор отключает автопродление по обращению', () => {
  it('без входа, кандидату и администратору без права на изменение отказано', async () => {
    const context = await setup();
    const { app, database } = context;
    const userId = subscribe(context);
    expect((await cancel(app, userId, '')).statusCode).toBe(401);
    expect((await cancel(app, userId, await signIn(app, CANDIDATE))).statusCode).toBe(403);
    const cookie = await signIn(app, ADMIN);
    const revoked = await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/users/${idOf(database, SECOND_ADMIN.username)}/permissions`,
      headers: { cookie, origin: ORIGIN },
      payload: { permission: 'can_edit_campaigns', enabled: false },
    });
    expect(revoked.statusCode).toBe(200);
    expect((await cancel(app, userId, await signIn(app, SECOND_ADMIN))).statusCode).toBe(403);
    expect(autoRenew(database, userId)).toBe(1);
  }, timeBudget(20_000));

  it('чужой источник страницы отклонён', async () => {
    const context = await setup();
    const userId = subscribe(context);
    const response = await cancel(context.app, userId, await signIn(context.app, ADMIN), 'https://evil.example');
    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe('origin_not_allowed');
    expect(autoRenew(context.database, userId)).toBe(1);
  }, timeBudget(20_000));

  it('отключает, пишет исполнителя в оба журнала; повтор ничего не меняет; без подписки 404', async () => {
    const context = await setup();
    const { app, database } = context;
    const userId = subscribe(context);
    const adminId = idOf(database, ADMIN.username);
    const cookie = await signIn(app, ADMIN);
    const overview = () => app.inject({ method: 'GET', url: '/api/v1/admin/payments', headers: { cookie } });
    expect((await overview()).json().data.items[0]).toMatchObject({ userId, autoRenew: true });

    const first = await cancel(app, userId, cookie);
    expect(first.statusCode).toBe(200);
    expect(first.json().data).toMatchObject({ autoRenew: false });
    expect((await cancel(app, userId, cookie)).statusCode).toBe(200);
    expect(autoRenew(database, userId)).toBe(0);
    expect(database.prepare('SELECT actor_user_id, detail_code FROM billing_events WHERE event_type = ?')
      .all('subscription.auto_renew_disabled').map((row) => ({ ...row })))
      .toEqual([{ actor_user_id: adminId, detail_code: 'operator_request' }]);
    expect(database.prepare("SELECT subject_user_id FROM admin_audit WHERE action = 'billing.cancel_renewal'").get())
      .toMatchObject({ subject_user_id: userId });
    expect((await overview()).json().data.items[0]).toMatchObject({ autoRenew: false });
    expect((await cancel(app, adminId, cookie)).statusCode).toBe(404);
  }, timeBudget(20_000));
});
