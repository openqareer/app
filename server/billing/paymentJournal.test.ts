import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { AuthService } from '../auth/authService';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import type { OwnerTelegramOutcome } from '../notifications/ownerTelegram';
import { createPaymentJournal } from './paymentJournal';
import { SqliteBillingRepository } from './sqliteBillingRepository';

const cleanups: Array<() => void> = [];
afterEach(() => cleanups.splice(0).reverse().forEach((cleanup) => cleanup()));

async function setup() {
  const directory = mkdtempSync(join(tmpdir(), 'oq-pay-journal-'));
  const databasePath = join(directory, 'db.sqlite');
  const candidates = new SqliteCandidateStore({ databasePath, encryptionKey: Buffer.alloc(32, 8) });
  const auth = new AuthService({ databasePath, candidateStore: candidates });
  await auth.seedAccounts([{ username: 'client.one', password: 'client-password-for-tests', role: 'candidate' }], candidates);
  const login = await auth.login('client.one', 'client-password-for-tests');
  if (!login) throw new Error('login failed');
  const billing = new SqliteBillingRepository({ databasePath });
  const sent: string[] = [];
  let outcome: OwnerTelegramOutcome = { status: 'sent', httpStatus: 200, messageId: 1 };
  let clock = Date.parse('2026-11-10T10:00:00.000Z');
  const journal = createPaymentJournal({
    databasePath,
    telegram: {},
    now: () => new Date(clock),
    send: async (_config, text) => {
      sent.push(text);
      return outcome;
    },
  });
  cleanups.push(
    () => rmSync(directory, { recursive: true, force: true }),
    () => candidates.close(),
    () => auth.close(),
    () => billing.close(),
    () => journal.close(),
  );
  const invoice = (key: string) => {
    const reserved = billing.reserveCheckout({
      userId: login.principal.userId, planId: 'basic', amountKopecks: 99_000, idempotencyKey: key,
      autoRenewOptIn: false, testMode: false, now: new Date(clock).toISOString(),
    });
    if (reserved.kind !== 'created') throw new Error(reserved.kind);
    billing.setCheckoutUrl(reserved.invoice.invoiceId, 'https://auth.robokassa.ru/x', new Date(clock).toISOString());
    return reserved.invoice.invoiceId;
  };
  return {
    journal, billing, sent, invoice,
    later: (ms: number) => (clock += ms),
    telegram: (next: OwnerTelegramOutcome) => (outcome = next),
  };
}

describe('B875: журнал оплат и сообщения владельцу', () => {
  it('успех: тариф, сумма, имя входа и номер; повтор второго сообщения не даёт', async () => {
    const { journal, invoice, sent } = await setup();
    const invoiceId = invoice('k1');
    journal.record({ kind: 'created', invoiceId });
    journal.record({ kind: 'paid', invoiceId });
    journal.record({ kind: 'paid', invoiceId });
    await journal.tick();
    expect(sent).toEqual([`Оплата прошла: Standard, 990 ₽, client.one, счёт ${invoiceId}`]);
  });

  it('недоставленное досылается позже, доставленное не повторяется', async () => {
    const { journal, invoice, sent, later, telegram } = await setup();
    telegram({ status: 'failed', reason: 'network' });
    journal.record({ kind: 'gateway_failed', invoiceId: invoice('k1') });
    await journal.tick();
    await journal.tick();
    expect(sent).toHaveLength(1);
    telegram({ status: 'sent', httpStatus: 200, messageId: 2 });
    later(31_000);
    await journal.tick();
    later(3_600_000);
    await journal.tick();
    expect(sent.filter((text) => text.includes('Робокасса отклонила'))).toHaveLength(2);
  });

  it('поддельные уведомления за 10 минут — одно сообщение с числом попыток', async () => {
    const { journal, sent, later } = await setup();
    for (let invoiceId = 1; invoiceId <= 50; invoiceId += 1) {
      journal.record({ kind: 'result_rejected', reason: invoiceId % 2 ? 'bad_signature' : 'unknown_invoice', invoiceId });
    }
    await journal.tick();
    expect(sent).toEqual([]);
    later(11 * 60_000);
    await journal.tick();
    expect(sent).toEqual(['Уведомление об оплате с неверной подписью или неизвестным счётом: 50 за 10 минут']);
  });

  it('неоплаченный 30 минут счёт — одно сообщение; счётчики за 30 дней', async () => {
    const { journal, invoice, sent, later } = await setup();
    const invoiceId = invoice('k1');
    later(29 * 60_000);
    await journal.tick();
    expect(sent).toEqual([]);
    later(2 * 60_000);
    await journal.tick();
    await journal.tick();
    expect(sent).toEqual([
      `Оплата не прошла: Standard, 990 ₽, client.one, счёт ${invoiceId}. Счёт не оплачен дольше 30 минут: человек ушёл или банк отказал`,
    ]);
    expect(journal.overview()).toMatchObject({
      counts: { created: 1, paid: 0, unpaid: 1, errors: 0 },
      items: [{ invoiceId, username: 'client.one', status: 'pending', problem: 'abandoned' }],
    });
  });
});
