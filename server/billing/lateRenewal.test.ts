import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { AuthService } from '../auth/authService';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { BILLING_PLANS } from './billingPlans';
import { sqliteBillingStore } from './billingStore';
import { receiptPeriods } from './receiptPeriods';
import { runDueBillingRenewals } from './renewalRunner';
import type { RobokassaGateway, PaidPlanId } from './robokassaGateway';
import { SqliteBillingRepository } from './sqliteBillingRepository';

const cleanups: Array<() => void> = [];
afterEach(() => cleanups.splice(0).reverse().forEach((cleanup) => cleanup()));

/** Standard с автопродлением оплачен 10.11, срок кончается 10.12. */
const START = '2026-11-10T10:00:00.000Z';
const END = '2026-12-10T10:00:00.000Z';
const before = (minutes: number) => new Date(Date.parse(END) - minutes * 60_000).toISOString();
const after = (minutes: number) => before(-minutes);

function standardSubscriber() {
  const directory = mkdtempSync(join(tmpdir(), 'oq-late-renewal-'));
  const databasePath = join(directory, 'billing.db');
  const candidates = new SqliteCandidateStore({ databasePath, encryptionKey: Buffer.alloc(32, 8) });
  const auth = new AuthService({ databasePath });
  const repository = new SqliteBillingRepository({ databasePath });
  const database = new DatabaseSync(databasePath);
  cleanups.push(() => rmSync(directory, { recursive: true, force: true }), () => candidates.close(), () => auth.close(), () => repository.close(), () => database.close());
  const candidate = candidates.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
  database
    .prepare(
      `INSERT INTO users (id, username, role, password_salt, password_hash, candidate_id, is_test, created_at, updated_at)
       VALUES ('u1', 'u1', 'candidate', 's', 'h', ?, 0, 'now', 'now')`,
    )
    .run(candidate.id);
  const checkout = (planId: PaidPlanId, at: string, autoRenewOptIn = false) => {
    const reserved = repository.reserveCheckout({
      userId: 'u1', planId, amountKopecks: BILLING_PLANS[planId].amountKopecks, idempotencyKey: `${planId}-${at}`,
      autoRenewOptIn, testMode: true, now: at,
    });
    if (reserved.kind !== 'created') throw new Error(reserved.kind);
    return reserved.invoice.invoiceId;
  };
  const pay = (invoiceId: number, at: string) =>
    repository.applySuccessfulInvoice({ invoiceId, paymentMethod: null, paidAt: at });
  const parent = checkout('basic', START, true);
  pay(parent, START);
  const renew = (now: string) =>
    repository.reserveRenewal({
      userId: 'u1', planId: 'basic', amountKopecks: 99_000, parentInvoiceId: parent, periodEnd: END, testMode: true, now,
    });
  const renewalInFlight = () => {
    const reserved = renew(END);
    if (reserved.kind !== 'created') throw new Error(reserved.kind);
    repository.markRenewalProcessing(reserved.invoice.invoiceId, 'provider_operation_created', END);
    return reserved.invoice.invoiceId;
  };
  const subscription = () => repository.getSubscription('u1', after(5))!;
  const receiptEnd = (invoiceId: number) => receiptPeriods(repository.listPaidInvoices('u1')).get(invoiceId)?.end;
  return { repository, database, checkout, pay, renew, renewalInFlight, subscription, receiptEnd };
}

function dollarSubscriber(charges: number[]) {
  const subscriber = standardSubscriber();
  subscriber.database.exec("UPDATE billing_invoices SET price_currency = 'USD', price_minor = 1900");
  const gateway = {
    testMode: true,
    createRecurringCharge: async (input: { invoiceId: number; amountKopecks: number }) => {
      charges.push(input.amountKopecks);
      return { invoiceId: input.invoiceId, accepted: true };
    },
  } as unknown as RobokassaGateway;
  return { ...subscriber, gateway };
}

describe('B882: списание за старый тариф после повышения', () => {
  it('подтверждённое после повышения не возвращает старый тариф и идёт на разбор', () => {
    const { checkout, pay, renewalInFlight, subscription, receiptEnd } = standardSubscriber();
    const upgrade = checkout('max', before(40));
    const renewal = renewalInFlight();
    pay(upgrade, after(1));
    const bought = subscription();
    expect(pay(renewal, after(2))).toBe('applied_overlap');
    expect(subscription()).toEqual(bought);
    expect(receiptEnd(upgrade)).toBe(bought.currentPeriodEndsAt);
  });

  it('тот же тариф, оплаченный вручную, старым списанием не укорачивается', () => {
    const { checkout, pay, renewalInFlight, subscription, receiptEnd } = standardSubscriber();
    const manual = checkout('basic', before(40));
    const renewal = renewalInFlight();
    pay(manual, before(35));
    expect(pay(renewal, after(2))).toBe('applied_overlap');
    expect(subscription()).toMatchObject({ currentPeriodEndsAt: '2027-02-10T10:00:00.000Z', parentInvoiceId: manual });
    expect(receiptEnd(renewal)).toBe('2027-02-10T10:00:00.000Z');
  });

  it('старое списание после конца нового срока не переносит на него согласие на автосписание', () => {
    const { checkout, pay, renewalInFlight, subscription } = standardSubscriber();
    const upgrade = checkout('max', before(40), true);
    const renewal = renewalInFlight();
    pay(upgrade, after(1));
    pay(renewal, '2027-03-01T00:00:00.000Z');
    expect(subscription()).toMatchObject({ planId: 'basic', autoRenew: false, nextChargeAt: null });
  });

  it('отказ старого списания не переводит новый тариф в просроченный', () => {
    const { repository, checkout, pay, renewalInFlight, subscription } = standardSubscriber();
    const upgrade = checkout('max', before(40));
    const renewal = renewalInFlight();
    pay(upgrade, after(1));
    repository.markRenewalFailed(renewal, 'provider_rejected', after(2));
    expect(subscription()).toMatchObject({ planId: 'max', status: 'active', lastFailureCode: null });
  });

  it('тариф сменился после выбора подписки — списание не создаётся', () => {
    const { checkout, pay, renew } = standardSubscriber();
    pay(checkout('max', before(40)), before(39));
    expect(renew(END).kind).toBe('not_due');
  });

  it('пока человек на странице оплаты (30 минут), списание откладывается', () => {
    const { checkout, renew } = standardSubscriber();
    checkout('max', before(10));
    expect(renew(END).kind).toBe('not_due');
    expect(renew(after(21)).kind).toBe('created');
  });

  it('вторую оплату, найденную сверкой списаний, тоже видит владелец', async () => {
    const { repository, checkout, pay, renewalInFlight } = standardSubscriber();
    const upgrade = checkout('max', before(40));
    const renewal = renewalInFlight();
    pay(upgrade, after(1));
    const flagged: number[] = [];
    const gateway = {
      testMode: true,
      getRecurringChargeStatus: async () => ({ state: 'paid', amountKopecks: 99_000, paymentMethod: null }),
    } as unknown as RobokassaGateway;
    await runDueBillingRenewals({ repository: sqliteBillingStore(repository), gateway, now: after(10), onSecondPayment: (id) => flagged.push(id) });
    expect(flagged).toEqual([renewal]);
  });
});

describe('B881: автосписание долларовой подписки', () => {
  const at90 = () => ({
    currency: 'USD' as const, priceMinor: 1_900, amountKopecks: 171_000, fxRate: 90, fxRateDate: '2026-12-10',
  });

  it('курс вернулся через неделю после конца срока — молча не списываем', async () => {
    const charges: number[] = [];
    const { repository, gateway } = dollarSubscriber(charges);

    await runDueBillingRenewals({ repository: sqliteBillingStore(repository), gateway, now: after(8 * 24 * 60), quote: at90 });

    expect(charges).toEqual([]);
  });

  it('без курса долларовые подписки не занимают очередь рублёвых', () => {
    const { repository } = dollarSubscriber([]);

    expect(repository.listDueSubscriptions(END, 100)).toHaveLength(1);
    expect(repository.listDueSubscriptions(END, 100, { dollarsFrom: null })).toEqual([]);
  });

  it('сумма на дату списания по курсу, человеку обещаны те же доллары; нет курса — списание ждёт', async () => {
    const charges: number[] = [];
    const { repository, database, gateway } = dollarSubscriber(charges);
    const quote = (rate: number | null) => () =>
      rate === null
        ? null
        : { currency: 'USD' as const, priceMinor: 1_900, amountKopecks: 1_900 * rate, fxRate: rate, fxRateDate: '2026-12-10' };

    await runDueBillingRenewals({ repository: sqliteBillingStore(repository), gateway, now: END, quote: quote(null) });
    expect(charges).toEqual([]);
    await runDueBillingRenewals({ repository: sqliteBillingStore(repository), gateway, now: END, quote: quote(90) });

    expect(charges).toEqual([171_000]);
    expect(
      database.prepare('SELECT price_currency, price_minor, fx_rate FROM billing_invoices ORDER BY invoice_id DESC').get(),
    ).toMatchObject({ price_currency: 'USD', price_minor: 1_900, fx_rate: 90 });
  });
});

describe('B883: автосписание по согласию', () => {
  function subscriber(paidKopecks: number) {
    const base = standardSubscriber();
    base.database.prepare('UPDATE billing_invoices SET amount_kopecks = ?, price_minor = ?').run(paidKopecks, paidKopecks);
    const charges: Array<{ amountKopecks: number; userEmail: string | null }> = [];
    const gateway = {
      testMode: true,
      createRecurringCharge: async (input: { invoiceId: number; amountKopecks: number; userEmail: string | null }) => {
        charges.push({ amountKopecks: input.amountKopecks, userEmail: input.userEmail });
        return { invoiceId: input.invoiceId, accepted: true };
      },
    } as unknown as RobokassaGateway;
    const run = () =>
      runDueBillingRenewals({
        repository: sqliteBillingStore(base.repository), gateway, now: END, receiptEmail: async () => 'u1@example.test',
      });
    return { ...base, charges, run };
  }

  it('тариф подорожал — списывается согласованная цена, чек уходит на почту', async () => {
    const { charges, run } = subscriber(79_000);
    await run();
    expect(charges).toEqual([{ amountKopecks: 79_000, userEmail: 'u1@example.test' }]);
  });

  it('тариф подешевел — списывается новая, меньшая цена', async () => {
    const { charges, run } = subscriber(149_000);
    await run();
    expect(charges.map((charge) => charge.amountKopecks)).toEqual([BILLING_PLANS.basic.amountKopecks]);
  });

  it('после отключения списаний нет', async () => {
    const { repository, charges, run } = subscriber(99_000);
    repository.cancelRenewal('u1', after(1));
    await run();
    expect(charges).toEqual([]);
  });
});
